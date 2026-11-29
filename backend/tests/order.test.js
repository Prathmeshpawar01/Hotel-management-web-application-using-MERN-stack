import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearDatabase, createClient, loginAs, startTestApp, stopTestApp } from './helpers.js';

let app;
let models;
let dates;
let dish; // ids by name

const day = (n) => dates.toDateOnlyString(dates.addDays(dates.hotelToday(), n));

before(async () => {
  app = await startTestApp();
  models = await import('../src/models/index.js');
  dates = await import('../src/utils/dates.js');
  await Promise.all(Object.values(models).map((m) => m.init()));
});
after(stopTestApp);

beforeEach(async () => {
  await clearDatabase();
  const { FoodCategory, FoodItem, HotelInformation } = models;
  await HotelInformation.create({ name: 'Test Hotel', charges: { roomTaxPercent: 12, foodTaxPercent: 5, roomDeliveryCharge: 30 } });

  const veg = await FoodCategory.create({ name: 'Veg', slug: 'veg' });
  const nonVeg = await FoodCategory.create({ name: 'Non-Veg', slug: 'non-veg' });
  const party = await FoodCategory.create({ name: 'Party Kitchen', slug: 'party-kitchen' });
  const hidden = await FoodCategory.create({ name: 'Hidden', slug: 'hidden', isActive: false });

  const make = (name, price, category, extra = {}) =>
    FoodItem.create({ name, description: `${name} description`, price, category: category._id, isVeg: true, ...extra });

  dish = {
    paneer: String((await make('Paneer Tikka', 280, veg))._id),
    biryani: String((await make('Veg Biryani', 300, veg, { isAvailable: false }))._id),
    chicken: String((await make('Chicken Curry', 340, nonVeg, { isVeg: false }))._id),
    platter: String((await make('Veg Platter', 2400, party))._id),
    secret: String((await make('Secret Dish', 100, hidden))._id),
  };
});

const line = (foodItem, quantity = 1) => ({ foodItem, quantity });

async function createStayToday(userEmailPrefix = 'customer') {
  const user = await models.User.findOne({ email: new RegExp(`^${userEmailPrefix}`) }).sort({ createdAt: -1 });
  const room = await models.Room.create({
    roomNumber: '204', name: 'Deluxe', type: 'Deluxe', description: 'A test room.', pricePerNight: 4000, bedType: 'King', maxOccupancy: 2,
  });
  return models.RoomBooking.create({
    bookingCode: 'BK-STAYTODY',
    user: user._id,
    room: room._id,
    roomSnapshot: { name: room.name, roomNumber: room.roomNumber, type: room.type, pricePerNight: room.pricePerNight },
    checkIn: dates.parseDateOnly(day(0)),
    checkOut: dates.parseDateOnly(day(2)),
    nights: 2,
    guests: 2,
    pricing: { subtotal: 8000, taxPercent: 12, tax: 960, total: 8960 },
    status: 'Confirmed',
  });
}

describe('Cart quote', () => {
  it('prices with database prices, merges repeated dishes, and ignores browser prices', async () => {
    const anon = await createClient(app);
    const res = await anon.post('/api/orders/quote', {
      items: [{ ...line(dish.paneer, 2), price: 1 }, line(dish.paneer, 1), line(dish.chicken, 1)],
      serviceType: 'Dine-in',
      total: 1,
    });

    assert.equal(res.status, 200);
    const { lines, problems, pricing, roomDelivery } = res.body.data;
    assert.equal(problems.length, 0);
    assert.deepEqual(lines.map((l) => [l.name, l.quantity, l.lineTotal]), [['Paneer Tikka', 3, 840], ['Chicken Curry', 1, 340]]);
    assert.deepEqual(pricing, { subtotal: 1180, taxPercent: 5, tax: 59, deliveryCharge: 0, total: 1239 });
    assert.equal(roomDelivery.reason, 'LOGIN_REQUIRED');
  });

  it('adds the delivery charge only for room delivery', async () => {
    const anon = await createClient(app);
    const res = await anon.post('/api/orders/quote', { items: [line(dish.paneer)], serviceType: 'Room Delivery' });
    assert.equal(res.body.data.pricing.deliveryCharge, 30);
    assert.equal(res.body.data.pricing.total, 280 + 14 + 30);
  });

  it('reports unavailable, Party Kitchen, hidden, and unknown dishes', async () => {
    const anon = await createClient(app);
    const res = await anon.post('/api/orders/quote', {
      items: [line(dish.biryani), line(dish.platter), line(dish.secret), line('0123456789abcdef01234567')],
    });
    const codes = res.body.data.problems.map((p) => p.code).sort();
    assert.deepEqual(codes, ['CATERING_ONLY', 'NOT_FOUND', 'NOT_FOUND', 'UNAVAILABLE']);
    assert.equal(res.body.data.lines.length, 0);
    assert.equal(res.body.data.pricing.total, 0);
  });

  it('rejects malformed carts', async () => {
    const anon = await createClient(app);
    assert.equal((await anon.post('/api/orders/quote', { items: [] })).status, 400);
    assert.equal((await anon.post('/api/orders/quote', { items: [line('not-an-id')] })).status, 400);
    assert.equal((await anon.post('/api/orders/quote', { items: [line(dish.paneer, 0)] })).status, 400);
    assert.equal((await anon.post('/api/orders/quote', { items: [line(dish.paneer, 99)] })).status, 400);
  });
});

describe('Placing orders', () => {
  it('creates a Placed order with a price snapshot and contact details from the profile', async () => {
    const customer = await loginAs(app);
    const res = await customer.post('/api/orders', { items: [line(dish.paneer, 2)], serviceType: 'Dine-in', paymentMethod: 'Pay at Hotel' });

    assert.equal(res.status, 201);
    const order = res.body.data;
    assert.equal(order.status, 'Placed');
    assert.match(order.orderCode, /^OD-[A-Z2-9]{8}$/);
    assert.equal(order.pricing.total, 588);
    assert.equal(order.contact.name, 'Asha Patil');
    assert.equal(order.statusHistory.length, 1);

    // Changing the menu price later does not change the old order.
    await models.FoodItem.updateOne({ _id: dish.paneer }, { price: 999 });
    const again = await customer.get(`/api/orders/${order._id}`);
    assert.equal(again.body.data.items[0].unitPrice, 280);
  });

  it('refuses carts with problems and unusual payment choices', async () => {
    const customer = await loginAs(app);
    const withProblem = await customer.post('/api/orders', {
      items: [line(dish.paneer), line(dish.biryani)], serviceType: 'Dine-in', paymentMethod: 'Pay at Hotel',
    });
    assert.equal(withProblem.status, 400);
    assert.equal(withProblem.body.code, 'CART_PROBLEMS');

    const cod = await customer.post('/api/orders', { items: [line(dish.paneer)], serviceType: 'Takeaway', paymentMethod: 'Cash on Delivery' });
    assert.equal(cod.status, 400);
    assert.equal(await models.FoodOrder.countDocuments(), 0);
  });

  it('allows room delivery only for guests staying today, using the booked room number', async () => {
    const customer = await loginAs(app);
    const body = { items: [line(dish.paneer)], serviceType: 'Room Delivery', paymentMethod: 'Cash on Delivery' };

    const notStaying = await customer.post('/api/orders', body);
    assert.equal(notStaying.status, 400);
    assert.equal(notStaying.body.code, 'NOT_STAYING');

    await createStayToday();
    const quote = await customer.post('/api/orders/quote', { items: [line(dish.paneer)], serviceType: 'Room Delivery' });
    assert.deepEqual(quote.body.data.roomDelivery, { eligible: true, roomNumber: '204' });

    const placed = await customer.post('/api/orders', body);
    assert.equal(placed.status, 201);
    assert.equal(placed.body.data.contact.roomNumber, '204');
  });

  it('does not let admins place orders', async () => {
    const admin = await loginAs(app, 'admin');
    const res = await admin.post('/api/orders', { items: [line(dish.paneer)], serviceType: 'Dine-in', paymentMethod: 'Pay at Hotel' });
    assert.equal(res.status, 403);
  });
});

describe('Order tracking and status', () => {
  async function placeOne(client) {
    const res = await client.post('/api/orders', { items: [line(dish.paneer)], serviceType: 'Takeaway', paymentMethod: 'Pay at Hotel' });
    return res.body.data._id;
  }

  it('lets customers cancel only before preparation starts', async () => {
    const customer = await loginAs(app);
    const admin = await loginAs(app, 'admin');

    const first = await placeOne(customer);
    const cancelled = await customer.post(`/api/orders/${first}/cancel`, {});
    assert.equal(cancelled.body.data.status, 'Cancelled');

    const second = await placeOne(customer);
    await admin.patch(`/api/orders/${second}/status`, { status: 'Preparing' });
    assert.equal((await customer.post(`/api/orders/${second}/cancel`, {})).status, 400);
  });

  it('follows the kitchen flow and records history', async () => {
    const customer = await loginAs(app);
    const admin = await loginAs(app, 'admin');
    const id = await placeOne(customer);

    assert.equal((await customer.patch(`/api/orders/${id}/status`, { status: 'Preparing' })).status, 403);
    assert.equal((await admin.patch(`/api/orders/${id}/status`, { status: 'Delivered' })).status, 400, 'cannot skip steps');

    for (const status of ['Preparing', 'Ready', 'Delivered']) {
      const res = await admin.patch(`/api/orders/${id}/status`, { status });
      assert.equal(res.status, 200, `moving to ${status}`);
    }
    const final = await customer.get(`/api/orders/${id}`);
    assert.deepEqual(final.body.data.statusHistory.map((h) => h.status), ['Placed', 'Preparing', 'Ready', 'Delivered']);
    assert.equal((await admin.patch(`/api/orders/${id}/status`, { status: 'Cancelled' })).status, 400, 'delivered is final');

    const active = await admin.get('/api/orders?view=active');
    assert.equal(active.body.data.total, 0);
  });

  it('keeps orders private', async () => {
    const owner = await loginAs(app);
    const stranger = await loginAs(app);
    const id = await placeOne(owner);

    assert.equal((await stranger.get(`/api/orders/${id}`)).status, 404);
    assert.equal((await stranger.post(`/api/orders/${id}/cancel`, {})).status, 404);
    assert.equal((await stranger.get('/api/orders/mine')).body.data.total, 0);
    assert.equal((await owner.get('/api/orders/mine?view=active')).body.data.total, 1);
    assert.equal((await stranger.get('/api/orders')).status, 403);
  });
});

describe('Catering requests', () => {
  const validRequest = () => ({
    eventDate: day(10),
    eventType: 'Birthday',
    guestCount: 50,
    foodPreference: 'Veg',
    selectedItems: [dish.platter, dish.paneer],
    estimatedBudget: 40000,
    specialRequests: 'Less spicy for kids',
  });

  it('creates a Submitted request with a snapshot of selected dishes', async () => {
    const customer = await loginAs(app);
    const res = await customer.post('/api/catering', validRequest());
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, 'Submitted');
    assert.match(res.body.data.requestCode, /^CT-/);
    assert.deepEqual(res.body.data.selectedItems.map((i) => i.name).sort(), ['Paneer Tikka', 'Veg Platter']);
    assert.equal(res.body.data.contactPhone, '9876543210');
  });

  it('validates notice period, guest count, dishes, and veg preference', async () => {
    const customer = await loginAs(app);
    const cases = [
      { eventDate: day(1) },
      { eventDate: day(-5) },
      { guestCount: 5 },
      { selectedItems: [dish.chicken] }, // non-veg dish for a Veg event
      { selectedItems: [dish.biryani] }, // unavailable
      { selectedItems: ['0123456789abcdef01234567'] },
      { eventType: 'Concert' },
    ];
    for (const change of cases) {
      const res = await customer.post('/api/catering', { ...validRequest(), ...change });
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(change)}`);
    }
  });

  it('lets staff review, quote, and confirm; customers cancel only open requests', async () => {
    const customer = await loginAs(app);
    const stranger = await loginAs(app);
    const admin = await loginAs(app, 'admin');
    const id = (await customer.post('/api/catering', validRequest())).body.data._id;

    assert.equal((await stranger.get(`/api/catering/${id}`)).status, 404);
    assert.equal((await customer.patch(`/api/catering/${id}`, { status: 'Quoted' })).status, 403);

    assert.equal((await admin.patch(`/api/catering/${id}`, { status: 'Quoted' })).status, 400, 'a quote needs an amount');
    const quoted = await admin.patch(`/api/catering/${id}`, { status: 'Quoted', quotedAmount: 45000, adminNotes: 'Includes service staff' });
    assert.equal(quoted.body.data.status, 'Quoted');
    assert.equal(quoted.body.data.quotedAmount, 45000);

    const confirmed = await admin.patch(`/api/catering/${id}`, { status: 'Confirmed' });
    assert.equal(confirmed.body.data.status, 'Confirmed');
    assert.equal((await admin.patch(`/api/catering/${id}`, { status: 'Quoted' })).status, 400);
    assert.equal((await customer.post(`/api/catering/${id}/cancel`, {})).status, 400, 'confirmed events are cancelled by phone');

    const second = (await customer.post('/api/catering', validRequest())).body.data._id;
    const cancelled = await customer.post(`/api/catering/${second}/cancel`, {});
    assert.equal(cancelled.body.data.status, 'Cancelled');

    assert.equal((await customer.get('/api/catering/mine')).body.data.total, 2);
    assert.equal((await admin.get('/api/catering?status=Confirmed')).body.data.total, 1);
  });
});
