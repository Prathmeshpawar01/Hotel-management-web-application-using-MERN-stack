import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearDatabase, createClient, loginAs, startTestApp, stopTestApp } from './helpers.js';

let app;
let models;
let dates;

// A real 1x1 pixel PNG image
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

before(async () => {
  app = await startTestApp();
  models = await import('../src/models/index.js');
  dates = await import('../src/utils/dates.js');
  await Promise.all(Object.values(models).map((m) => m.init()));
});
after(stopTestApp);
beforeEach(clearDatabase);

async function makeBooking(userId, status = 'Pending') {
  const room = await models.Room.create({
    roomNumber: String(Math.floor(Math.random() * 100000)),
    name: 'Room',
    type: 'Standard',
    description: 'Test room.',
    pricePerNight: 1000,
    bedType: 'Queen',
    maxOccupancy: 2,
  });
  return models.RoomBooking.create({
    bookingCode: `BK-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
    user: userId,
    room: room._id,
    roomSnapshot: { name: room.name, roomNumber: room.roomNumber, type: room.type, pricePerNight: 1000 },
    checkIn: dates.addDays(dates.hotelToday(), 5),
    checkOut: dates.addDays(dates.hotelToday(), 7),
    nights: 2,
    guests: 1,
    pricing: { subtotal: 2000, taxPercent: 12, tax: 240, total: 2240 },
    status,
  });
}

const customerId = async () => (await models.User.findOne({ role: 'customer' }).sort({ createdAt: -1 }))._id;

describe('Payments and verified revenue', () => {
  it('counts only recorded, paid payments as revenue, using the server amount', async () => {
    const admin = await loginAs(app, 'admin');
    await loginAs(app, 'customer');
    const userId = await customerId();

    const pending = await makeBooking(userId, 'Pending');
    const confirmed = await makeBooking(userId, 'Confirmed');
    await makeBooking(userId, 'Cancelled');

    const notPayable = await admin.post('/api/payments', { refType: 'RoomBooking', refId: String(pending._id), method: 'Cash' });
    assert.equal(notPayable.status, 400, 'pending bookings cannot be paid');

    const statsBefore = await admin.get('/api/admin/stats');
    assert.equal(statsBefore.body.data.revenue.total, 0, 'unpaid bookings are not revenue');

    const paid = await admin.post('/api/payments', {
      refType: 'RoomBooking', refId: String(confirmed._id), method: 'UPI at Hotel', amount: 1,
    });
    assert.equal(paid.status, 201);
    assert.equal(paid.body.data.amount, 2240, 'amount comes from the booking, not the request');

    const twice = await admin.post('/api/payments', { refType: 'RoomBooking', refId: String(confirmed._id), method: 'Cash' });
    assert.equal(twice.status, 409);

    const online = await admin.post('/api/payments', { refType: 'RoomBooking', refId: String(confirmed._id), method: 'Online' });
    assert.equal(online.status, 400, 'staff cannot claim an online payment');

    const stats = await admin.get('/api/admin/stats');
    assert.equal(stats.body.data.revenue.total, 2240);
    assert.equal(stats.body.data.revenue.byType.RoomBooking, 2240);
    assert.equal(stats.body.data.bookings.pending, 1);
    assert.equal((await models.RoomBooking.findById(confirmed._id)).paymentStatus, 'Paid');

    const refunded = await admin.post(`/api/payments/${paid.body.data._id}/refund`, { notes: 'Guest left early' });
    assert.equal(refunded.body.data.status, 'refunded');
    assert.equal((await admin.get('/api/admin/stats')).body.data.revenue.total, 0, 'refunds are not revenue');
    assert.equal((await models.RoomBooking.findById(confirmed._id)).paymentStatus, 'Refunded');
  });

  it('requires a quote before a catering payment and blocks customers', async () => {
    const admin = await loginAs(app, 'admin');
    const customer = await loginAs(app, 'customer');
    const request = await models.CateringRequest.create({
      requestCode: 'CT-TEST0001', user: await customerId(), eventDate: dates.addDays(dates.hotelToday(), 10),
      eventType: 'Birthday', guestCount: 20, foodPreference: 'Veg', status: 'Confirmed',
    });

    assert.equal((await customer.post('/api/payments', { refType: 'CateringRequest', refId: String(request._id), method: 'Cash' })).status, 403);
    assert.equal((await admin.post('/api/payments', { refType: 'CateringRequest', refId: String(request._id), method: 'Cash' })).status, 400);

    await models.CateringRequest.updateOne({ _id: request._id }, { quotedAmount: 15000 });
    const paid = await admin.post('/api/payments', { refType: 'CateringRequest', refId: String(request._id), method: 'Card at Hotel' });
    assert.equal(paid.status, 201);
    assert.equal(paid.body.data.amount, 15000);
    assert.equal((await admin.get('/api/payments')).body.data.revenue.total, 15000);
  });
});

describe('Dashboard access', () => {
  it('is admin-only', async () => {
    const customer = await loginAs(app, 'customer');
    assert.equal((await customer.get('/api/admin/stats')).status, 403);
    assert.equal((await customer.get('/api/users')).status, 403);
    assert.equal((await customer.get('/api/payments')).status, 403);
    assert.equal((await (await createClient(app)).get('/api/admin/stats')).status, 401);
  });
});

describe('Customer management', () => {
  it('lists, searches, and deactivates customers; deactivated customers are logged out', async () => {
    const admin = await loginAs(app, 'admin');
    const customer = await loginAs(app, 'customer');
    const id = String(await customerId());

    const list = await admin.get('/api/users?search=asha');
    assert.equal(list.body.data.total, 1);
    assert.equal(list.body.data.items[0].password, undefined);

    const off = await admin.patch(`/api/users/${id}/status`, { isActive: false });
    assert.equal(off.status, 200);
    assert.equal((await customer.get('/api/auth/me')).status, 401, 'existing session stops working');

    const detail = await admin.get(`/api/users/${id}`);
    assert.deepEqual(detail.body.data.activity, { bookings: 0, orders: 0, catering: 0 });
  });

  it('refuses to deactivate yourself or other admins', async () => {
    const admin = await loginAs(app, 'admin');
    const me = await admin.get('/api/auth/me');
    assert.equal((await admin.patch(`/api/users/${me.body.data.user._id}/status`, { isActive: false })).status, 400);

    await loginAs(app, 'admin');
    const other = await models.User.findOne({ role: 'admin', _id: { $ne: me.body.data.user._id } });
    assert.equal((await admin.patch(`/api/users/${other._id}/status`, { isActive: false })).status, 400);
  });
});

describe('Image upload', () => {
  const upload = (client, buffer, filename, contentType) =>
    client.agent.post('/api/uploads').set('X-CSRF-Token', client.csrf).attach('image', buffer, { filename, contentType });

  it('accepts a real image and serves it', async () => {
    const admin = await loginAs(app, 'admin');
    const res = await upload(admin, PNG, 'pixel.png', 'image/png');
    assert.equal(res.status, 201);
    assert.match(res.body.data.url, /^\/uploads\/[a-f0-9]{32}\.png$/);

    const served = await admin.get(res.body.data.url);
    assert.equal(served.status, 200);
  });

  it('rejects files that only pretend to be images, and blocks customers', async () => {
    const admin = await loginAs(app, 'admin');
    const fake = await upload(admin, Buffer.from('MZ this is not really a png file'), 'evil.png', 'image/png');
    assert.equal(fake.status, 400);

    const text = await upload(admin, Buffer.from('hello'), 'notes.txt', 'text/plain');
    assert.equal(text.status, 400);

    const customer = await loginAs(app, 'customer');
    assert.equal((await upload(customer, PNG, 'pixel.png', 'image/png')).status, 403);
  });
});

describe('My reviews', () => {
  it('shows customers their own reviews including pending ones', async () => {
    const customer = await loginAs(app, 'customer');
    await customer.post('/api/reviews', { rating: 4, comment: 'Comfortable bed and quiet room.' });
    const mine = await customer.get('/api/reviews/mine');
    assert.equal(mine.status, 200);
    assert.equal(mine.body.data.length, 1);
    assert.equal(mine.body.data[0].isApproved, false);
  });
});
