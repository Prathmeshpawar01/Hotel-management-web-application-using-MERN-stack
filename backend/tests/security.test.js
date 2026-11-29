import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearDatabase, createClient, loginAs, startTestApp, stopTestApp, validCustomer } from './helpers.js';

let app;
let models;

before(async () => {
  app = await startTestApp();
  models = await import('../src/models/index.js');
  await Promise.all(Object.values(models).map((m) => m.init()));
});
after(stopTestApp);
beforeEach(clearDatabase);

describe('HTTP hardening', () => {
  it('sends security headers and never lets API responses be cached', async () => {
    const res = await (await createClient(app)).get('/api/health');
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-powered-by'], undefined, 'framework is not advertised');
  });

  it('returns clean JSON errors for unknown routes, bad JSON, and huge bodies', async () => {
    const client = await createClient(app);
    const missing = await client.get('/api/does-not-exist');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);

    const badJson = await client.agent.post('/api/auth/login').set('X-CSRF-Token', client.csrf).set('Content-Type', 'application/json').send('{"email":');
    assert.equal(badJson.status, 400);
    assert.equal(badJson.body.code, 'INVALID_JSON');

    const huge = await client.post('/api/auth/login', { email: 'a@b.com', password: 'x'.repeat(200 * 1024) });
    assert.equal(huge.status, 413);
    assert.equal(huge.body.stack, undefined, 'no stack traces outside development');
  });
});

describe('Injection attempts', () => {
  it('rejects MongoDB operators instead of credentials', async () => {
    await models.User.create({ ...validCustomer });
    const client = await createClient(app);
    const res = await client.post('/api/auth/login', { email: { $ne: null }, password: { $ne: null } });
    assert.equal(res.status, 400);
    assert.equal((await client.get('/api/auth/me')).status, 401, 'no session was created');
  });

  it('ignores operator-looking query strings', async () => {
    const res = await (await createClient(app)).get('/api/rooms?type[$ne]=Standard');
    assert.notEqual(res.status, 500);
  });

  it('cannot read another user through a malformed id', async () => {
    const customer = await loginAs(app);
    assert.equal((await customer.get('/api/bookings/{"$ne":null}')).status, 400);
  });
});

describe('Abuse limits', () => {
  it('caps reviews waiting for approval per customer', async () => {
    const customer = await loginAs(app);
    for (let i = 1; i <= 3; i += 1) {
      assert.equal((await customer.post('/api/reviews', { rating: 4, comment: `Pleasant stay number ${i}.` })).status, 201);
    }
    const fourth = await customer.post('/api/reviews', { rating: 4, comment: 'One review too many here.' });
    assert.equal(fourth.status, 429);
    assert.equal(fourth.body.code, 'TOO_MANY_PENDING');
  });
});

describe('AI fact sheet freshness', () => {
  it('is rebuilt after an admin changes a price', async () => {
    const { buildHotelContext } = await import('../src/services/ai/hotelContext.js');
    const room = await models.Room.create({
      roomNumber: '101', name: 'Fresh Room', type: 'Standard', description: 'Test room.', pricePerNight: 3000, bedType: 'Queen', maxOccupancy: 2,
    });
    assert.match(await buildHotelContext(), /Fresh Room .*Rs 3,000/);

    const admin = await loginAs(app, 'admin');
    assert.equal((await admin.patch(`/api/rooms/${room._id}`, { pricePerNight: 3500 })).status, 200);
    assert.match(await buildHotelContext(), /Fresh Room .*Rs 3,500/);
  });
});
