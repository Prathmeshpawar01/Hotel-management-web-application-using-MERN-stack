import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearDatabase, createClient, loginAs, startTestApp, stopTestApp } from './helpers.js';

let app;
let models;

before(async () => {
  app = await startTestApp();
  models = await import('../src/models/index.js');
  await Promise.all(Object.values(models).map((m) => m.init()));
});
after(stopTestApp);
beforeEach(clearDatabase);

const sampleRoom = {
  roomNumber: '201',
  name: 'Deluxe King Room',
  type: 'Deluxe',
  description: 'A quiet room with a king bed.',
  pricePerNight: 4800,
  bedType: 'King bed',
  maxOccupancy: 2,
  facilities: ['Free Wi-Fi'],
  images: ['https://example.com/room.jpg'],
};

async function seedCatalog() {
  const { Room, FoodCategory, FoodItem, Service } = models;
  await Room.create([
    sampleRoom,
    { ...sampleRoom, roomNumber: '301', name: 'Family Suite', type: 'Family', pricePerNight: 7200, maxOccupancy: 4 },
    { ...sampleRoom, roomNumber: '999', name: 'Closed Room', isActive: false },
  ]);
  const veg = await FoodCategory.create({ name: 'Veg', slug: 'veg' });
  const hidden = await FoodCategory.create({ name: 'Hidden', slug: 'hidden', isActive: false });
  await FoodItem.create([
    { name: 'Paneer Tikka', description: 'Grilled paneer', price: 280, category: veg._id, isVeg: true, isPopular: true },
    { name: 'Veg Biryani', description: 'Rice and vegetables', price: 260, category: veg._id, isVeg: true, isAvailable: false },
    { name: 'Secret Dish', description: 'Should be hidden', price: 100, category: hidden._id, isVeg: true },
  ]);
  await Service.create([
    { name: 'Wi-Fi', slug: 'wi-fi', icon: 'wifi', shortDescription: 'Free Wi-Fi', details: 'Fast Wi-Fi everywhere.' },
    { name: 'Spa', slug: 'spa', shortDescription: 'Closed for now', details: 'Not currently offered.', isActive: false },
  ]);
  return { veg };
}

describe('Rooms (public)', () => {
  it('lists only active rooms and supports filters', async () => {
    await seedCatalog();
    const client = await createClient(app);

    const all = await client.get('/api/rooms');
    assert.equal(all.status, 200);
    assert.equal(all.body.data.total, 2, 'inactive room must be hidden');

    const family = await client.get('/api/rooms?guests=4');
    assert.deepEqual(family.body.data.items.map((r) => r.roomNumber), ['301']);

    const cheap = await client.get('/api/rooms?maxPrice=5000');
    assert.deepEqual(cheap.body.data.items.map((r) => r.roomNumber), ['201']);
  });

  it('rejects invalid filters with 400', async () => {
    const client = await createClient(app);
    const res = await client.get('/api/rooms?type=Palace');
    assert.equal(res.status, 400);
  });

  it('returns 404 for an inactive room and 400 for a malformed id', async () => {
    await seedCatalog();
    const closed = await models.Room.findOne({ roomNumber: '999' });
    const client = await createClient(app);
    assert.equal((await client.get(`/api/rooms/${closed._id}`)).status, 404);
    assert.equal((await client.get('/api/rooms/not-an-id')).status, 400);
  });
});

describe('Rooms (admin)', () => {
  it('blocks customers from creating rooms', async () => {
    const customer = await loginAs(app, 'customer');
    const res = await customer.post('/api/rooms', sampleRoom);
    assert.equal(res.status, 403);
    assert.equal(res.body.code, 'FORBIDDEN');
  });

  it('lets admins create, update, list inactive, and delete rooms', async () => {
    const admin = await loginAs(app, 'admin');

    const created = await admin.post('/api/rooms', sampleRoom);
    assert.equal(created.status, 201);
    const id = created.body.data._id;

    const updated = await admin.patch(`/api/rooms/${id}`, { pricePerNight: 5000, isActive: false });
    assert.equal(updated.body.data.pricePerNight, 5000);

    const adminList = await admin.get('/api/rooms?includeInactive=true');
    assert.equal(adminList.body.data.total, 1);

    const publicList = await (await createClient(app)).get('/api/rooms?includeInactive=true');
    assert.equal(publicList.body.data.total, 0, 'includeInactive must be ignored for non-admins');

    const noCsrf = await admin.agent.delete(`/api/rooms/${id}`);
    assert.equal(noCsrf.status, 403, 'CSRF header is still required');

    const deleted = await admin.del(`/api/rooms/${id}`);
    assert.equal(deleted.status, 200);
    assert.equal(await models.Room.countDocuments(), 0);
  });

  it('rejects duplicate room numbers and bad data', async () => {
    const admin = await loginAs(app, 'admin');
    await admin.post('/api/rooms', sampleRoom);
    assert.equal((await admin.post('/api/rooms', sampleRoom)).status, 409);
    assert.equal((await admin.post('/api/rooms', { ...sampleRoom, roomNumber: '5', pricePerNight: -1 })).status, 400);
  });

  it('refuses to delete a room that has bookings', async () => {
    const admin = await loginAs(app, 'admin');
    const room = await models.Room.create(sampleRoom);
    const user = await models.User.findOne();
    await models.RoomBooking.create({
      bookingCode: 'BK-TEST0001',
      user: user._id,
      room: room._id,
      roomSnapshot: { name: room.name, roomNumber: room.roomNumber, type: room.type, pricePerNight: room.pricePerNight },
      checkIn: new Date('2030-01-01'),
      checkOut: new Date('2030-01-02'),
      nights: 1,
      guests: 1,
      pricing: { subtotal: 4800, taxPercent: 12, tax: 576, total: 5376 },
    });

    const res = await admin.del(`/api/rooms/${room._id}`);
    assert.equal(res.status, 409);
  });
});

describe('Menu', () => {
  it('filters by category, veg, popular, and search; hides inactive categories', async () => {
    await seedCatalog();
    const client = await createClient(app);

    const all = await client.get('/api/food-items');
    assert.equal(all.body.data.total, 2, 'items in inactive categories are hidden');
    assert.equal(all.body.data.items[0].category.slug, 'veg', 'category is populated');

    const popular = await client.get('/api/food-items?popular=true&available=true');
    assert.deepEqual(popular.body.data.items.map((i) => i.name), ['Paneer Tikka']);

    const search = await client.get('/api/food-items?search=biry');
    assert.deepEqual(search.body.data.items.map((i) => i.name), ['Veg Biryani']);

    const hiddenCategory = await client.get('/api/food-items?category=hidden');
    assert.equal(hiddenCategory.body.data.total, 0);

    const categories = await client.get('/api/food-categories');
    assert.deepEqual(categories.body.data.map((c) => c.slug), ['veg']);
  });

  it('treats regex characters in search as plain text', async () => {
    await seedCatalog();
    const res = await (await createClient(app)).get(`/api/food-items?search=${encodeURIComponent('.*')}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.total, 0);
  });

  it('will not delete a category that still has items', async () => {
    const { veg } = await seedCatalog();
    const admin = await loginAs(app, 'admin');
    const res = await admin.del(`/api/food-categories/${veg._id}`);
    assert.equal(res.status, 409);
  });

  it('rejects a food item with an unknown category', async () => {
    const admin = await loginAs(app, 'admin');
    const res = await admin.post('/api/food-items', {
      name: 'Ghost Dish',
      description: 'No category',
      price: 100,
      category: '0123456789abcdef01234567',
      isVeg: true,
    });
    assert.equal(res.status, 400);
  });
});

describe('Services and hotel information', () => {
  it('lists only active services', async () => {
    await seedCatalog();
    const client = await createClient(app);
    const res = await client.get('/api/services');
    assert.deepEqual(res.body.data.map((s) => s.slug), ['wi-fi']);
    assert.equal((await client.get('/api/services/spa')).status, 404);
  });

  it('returns 404 before setup, and lets only admins update hotel info', async () => {
    const client = await createClient(app);
    assert.equal((await client.get('/api/hotel')).status, 404);

    const customer = await loginAs(app, 'customer');
    const denied = await customer.put('/api/hotel', { name: 'X' });
    assert.equal(denied.status, 403);
    assert.equal(denied.body.code, 'FORBIDDEN', 'blocked by role, not by CSRF');

    const admin = await loginAs(app, 'admin');
    const updated = await admin.put('/api/hotel', {
      name: 'Test Hotel',
      charges: { roomTaxPercent: 12, foodTaxPercent: 5, roomDeliveryCharge: 0 },
    });
    assert.equal(updated.status, 200);
    assert.equal((await client.get('/api/hotel')).body.data.name, 'Test Hotel');
  });
});

describe('Reviews', () => {
  it('keeps new reviews hidden until an admin approves them', async () => {
    const customer = await loginAs(app, 'customer');
    const created = await customer.post('/api/reviews', { rating: 5, comment: 'Lovely stay and great food.' });
    assert.equal(created.status, 201);

    const publicBefore = await (await createClient(app)).get('/api/reviews');
    assert.equal(publicBefore.body.data.total, 0);

    const admin = await loginAs(app, 'admin');
    const pending = await admin.get('/api/reviews/admin?status=pending');
    assert.equal(pending.body.data.total, 1);

    await admin.patch(`/api/reviews/${created.body.data._id}`, { isApproved: true });
    const publicAfter = await (await createClient(app)).get('/api/reviews');
    assert.equal(publicAfter.body.data.total, 1);
    assert.equal(publicAfter.body.data.averageRating, 5);
    assert.equal(publicAfter.body.data.items[0].authorName, 'Asha P.', 'only first name and initial are public');
    assert.equal(publicAfter.body.data.items[0].user, undefined, 'no user id or email is exposed');
  });

  it('rejects invalid ratings and blocks customers from moderating', async () => {
    const customer = await loginAs(app, 'customer');
    assert.equal((await customer.post('/api/reviews', { rating: 9, comment: 'Too many stars here.' })).status, 400);
    assert.equal((await customer.get('/api/reviews/admin')).status, 403);
  });
});
