import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearDatabase, createClient, loginAs, startTestApp, stopTestApp } from './helpers.js';

/**
 * The booking tests. Run by booking.test.js (standalone MongoDB, no transactions)
 * and booking.replset.test.js (replica set, with transactions).
 */
export function registerBookingTests({ replSet }) {
  let app;
  let models;
  let dates;
  let room;

  /** A date n days from today at the hotel, as "YYYY-MM-DD". */
  const day = (n) => dates.toDateOnlyString(dates.addDays(dates.hotelToday(), n));

  before(async () => {
    app = await startTestApp({ replSet });
    models = await import('../src/models/index.js');
    dates = await import('../src/utils/dates.js');
    await Promise.all(Object.values(models).map((m) => m.init()));
  });
  after(stopTestApp);

  beforeEach(async () => {
    await clearDatabase();
    await models.HotelInformation.create({
      name: 'Test Hotel',
      checkInTime: '12:00 PM',
      cancellationFreeHours: 24,
      charges: { roomTaxPercent: 10, foodTaxPercent: 5, roomDeliveryCharge: 0 },
    });
    room = await models.Room.create({
      roomNumber: '101',
      name: 'Test Room',
      type: 'Standard',
      description: 'A room used in tests.',
      pricePerNight: 1000,
      bedType: 'Queen bed',
      maxOccupancy: 2,
    });
  });

  const booking = (overrides = {}) => ({ room: String(room._id), checkIn: day(10), checkOut: day(13), guests: 2, ...overrides });

  describe(`Booking (${replSet ? 'replica set, with transactions' : 'standalone, no transactions'})`, () => {
    it('creates a Pending booking with the price calculated on the server', async () => {
      const customer = await loginAs(app);
      const res = await customer.post('/api/bookings', { ...booking(), total: 1, pricing: { total: 1 } });

      assert.equal(res.status, 201);
      const data = res.body.data;
      assert.equal(data.status, 'Pending');
      assert.equal(data.nights, 3);
      assert.deepEqual(data.pricing, { subtotal: 3000, taxPercent: 10, tax: 300, total: 3300 });
      assert.match(data.bookingCode, /^BK-[A-Z2-9]{8}$/);
      assert.equal(await models.RoomNightLock.countDocuments(), 3);
    });

    it('rejects past, reversed, too-long, and malformed dates', async () => {
      const customer = await loginAs(app);
      const cases = [
        booking({ checkIn: day(-1), checkOut: day(1) }),
        booking({ checkIn: day(5), checkOut: day(5) }),
        booking({ checkIn: day(5), checkOut: day(3) }),
        booking({ checkIn: day(5), checkOut: day(40) }),
        booking({ checkIn: '2026-02-30', checkOut: '2026-03-02' }),
        booking({ checkIn: 'tomorrow' }),
      ];
      for (const body of cases) {
        const res = await customer.post('/api/bookings', body);
        assert.equal(res.status, 400, `expected 400 for ${body.checkIn} -> ${body.checkOut}`);
      }
      assert.equal(await models.RoomBooking.countDocuments(), 0);
    });

    it('rejects more guests than the room allows', async () => {
      const customer = await loginAs(app);
      const res = await customer.post('/api/bookings', booking({ guests: 3 }));
      assert.equal(res.status, 400);
      assert.equal(res.body.code, 'TOO_MANY_GUESTS');
    });

    it('rejects overlapping dates but allows back-to-back stays', async () => {
      const first = await loginAs(app);
      const second = await loginAs(app);
      assert.equal((await first.post('/api/bookings', booking({ checkIn: day(10), checkOut: day(12) }))).status, 201);

      const overlap = await second.post('/api/bookings', booking({ checkIn: day(11), checkOut: day(14) }));
      assert.equal(overlap.status, 409);
      assert.equal(overlap.body.code, 'ROOM_UNAVAILABLE');
      assert.equal(await models.RoomNightLock.countDocuments(), 2, 'a failed booking leaves no locks behind');

      const backToBack = await second.post('/api/bookings', booking({ checkIn: day(12), checkOut: day(14) }));
      assert.equal(backToBack.status, 201, 'check-out day is free for the next guest');
    });

    it('lets only one of many simultaneous requests book the same room', async () => {
      const customers = [];
      for (let i = 0; i < 8; i += 1) customers.push(await loginAs(app));

      const results = await Promise.all(customers.map((c) => c.post('/api/bookings', booking())));
      const statuses = results.map((r) => r.status).sort();

      assert.equal(statuses.filter((s) => s === 201).length, 1, `exactly one booking must succeed, got ${statuses}`);
      assert.equal(statuses.filter((s) => s === 409).length, 7);
      assert.equal(await models.RoomBooking.countDocuments(), 1);
      assert.equal(await models.RoomNightLock.countDocuments(), 3);
    });

    it('rejects bookings for inactive rooms and from admins', async () => {
      await models.Room.updateOne({ _id: room._id }, { isActive: false });
      const customer = await loginAs(app);
      assert.equal((await customer.post('/api/bookings', booking())).status, 404);

      const admin = await loginAs(app, 'admin');
      assert.equal((await admin.post('/api/bookings', booking())).status, 403);
    });
  });

  describe(`Availability (${replSet ? 'replica set' : 'standalone'})`, () => {
    it('reports Not Available while booked and Available after cancellation', async () => {
      const customer = await loginAs(app);
      const anon = await createClient(app);
      const query = `checkIn=${day(10)}&checkOut=${day(12)}&guests=2`;

      const beforeBooking = await anon.get(`/api/rooms/${room._id}/availability?${query}`);
      assert.equal(beforeBooking.body.data.available, true);
      assert.equal(beforeBooking.body.data.pricing.total, 2200);

      const created = await customer.post('/api/bookings', booking());
      const during = await anon.get(`/api/availability?${query}`);
      assert.equal(during.body.data.items[0].available, false);
      assert.equal(during.body.data.availableCount, 0);

      const single = await anon.get(`/api/rooms/${room._id}/availability?${query}`);
      assert.equal(single.body.data.reason, 'BOOKED');

      await customer.post(`/api/bookings/${created.body.data._id}/cancel`, { reason: 'Plans changed' });
      const afterCancel = await anon.get(`/api/availability?${query}`);
      assert.equal(afterCancel.body.data.items[0].available, true);
    });

    it('reports TOO_MANY_GUESTS and validates the query', async () => {
      const anon = await createClient(app);
      const tooMany = await anon.get(`/api/rooms/${room._id}/availability?checkIn=${day(3)}&checkOut=${day(4)}&guests=5`);
      assert.equal(tooMany.body.data.reason, 'TOO_MANY_GUESTS');
      assert.equal((await anon.get('/api/availability?checkIn=bad&checkOut=worse')).status, 400);
      assert.equal((await anon.get(`/api/availability?checkIn=${day(-2)}&checkOut=${day(1)}`)).status, 400);
    });
  });

  describe(`Booking privacy and cancellation (${replSet ? 'replica set' : 'standalone'})`, () => {
    it('shows customers only their own bookings', async () => {
      const owner = await loginAs(app);
      const stranger = await loginAs(app);
      const created = await owner.post('/api/bookings', booking());
      const id = created.body.data._id;

      assert.equal((await stranger.get(`/api/bookings/${id}`)).status, 404);
      assert.equal((await stranger.post(`/api/bookings/${id}/cancel`, {})).status, 404);
      assert.equal((await stranger.get('/api/bookings/mine')).body.data.total, 0);
      assert.equal((await owner.get('/api/bookings/mine?view=upcoming')).body.data.total, 1);
      assert.equal((await stranger.get('/api/bookings')).status, 403, 'customers cannot list all bookings');
    });

    it('cancels immediately before the free-cancellation deadline', async () => {
      const customer = await loginAs(app);
      const created = await customer.post('/api/bookings', booking());
      assert.equal(created.body.data.policy.canCancelNow, true);

      const res = await customer.post(`/api/bookings/${created.body.data._id}/cancel`, { reason: 'Plans changed' });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.outcome, 'CANCELLED');
      assert.equal(res.body.data.booking.status, 'Cancelled');
      assert.equal(await models.RoomNightLock.countDocuments(), 0, 'nights are released');

      const again = await customer.post(`/api/bookings/${created.body.data._id}/cancel`, {});
      assert.equal(again.status, 400);
    });

    it('records a request instead of cancelling after the deadline', async () => {
      await models.HotelInformation.updateOne({ key: 'main' }, { cancellationFreeHours: 168 });
      const customer = await loginAs(app);
      const created = await customer.post('/api/bookings', booking({ checkIn: day(2), checkOut: day(3) }));

      const res = await customer.post(`/api/bookings/${created.body.data._id}/cancel`, { reason: 'Flight cancelled' });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.outcome, 'REQUESTED');
      assert.equal(res.body.data.booking.status, 'Pending', 'status does not change until the hotel decides');
      assert.equal(await models.RoomNightLock.countDocuments(), 1, 'room stays held');

      assert.equal((await customer.post(`/api/bookings/${created.body.data._id}/cancel`, {})).status, 409);

      const admin = await loginAs(app, 'admin');
      const requests = await admin.get('/api/bookings?view=cancellation-requests');
      assert.equal(requests.body.data.total, 1);
    });
  });

  describe(`Admin booking management (${replSet ? 'replica set' : 'standalone'})`, () => {
    it('follows the allowed status changes', async () => {
      const customer = await loginAs(app);
      const admin = await loginAs(app, 'admin');
      const created = await customer.post('/api/bookings', booking());
      const id = created.body.data._id;

      assert.equal((await customer.patch(`/api/bookings/${id}/status`, { status: 'Confirmed' })).status, 403);

      const confirmed = await admin.patch(`/api/bookings/${id}/status`, { status: 'Confirmed' });
      assert.equal(confirmed.status, 200);
      assert.equal(confirmed.body.data.status, 'Confirmed');

      const tooEarly = await admin.patch(`/api/bookings/${id}/status`, { status: 'Completed' });
      assert.equal(tooEarly.status, 400, 'cannot complete before check-in');

      const cancelled = await admin.patch(`/api/bookings/${id}/status`, { status: 'Cancelled' });
      assert.equal(cancelled.body.data.status, 'Cancelled');
      assert.equal(await models.RoomNightLock.countDocuments(), 0);

      const reopen = await admin.patch(`/api/bookings/${id}/status`, { status: 'Confirmed' });
      assert.equal(reopen.status, 400, 'cancelled bookings are final');
    });

    it('lists and searches bookings for admins', async () => {
      const customer = await loginAs(app);
      const admin = await loginAs(app, 'admin');
      const created = await customer.post('/api/bookings', booking());

      const byCode = await admin.get(`/api/bookings?search=${created.body.data.bookingCode}`);
      assert.equal(byCode.body.data.total, 1);
      assert.ok(byCode.body.data.items[0].user.email, 'guest contact details are included for staff');

      const pending = await admin.get('/api/bookings?status=Pending');
      assert.equal(pending.body.data.total, 1);
    });
  });
}
