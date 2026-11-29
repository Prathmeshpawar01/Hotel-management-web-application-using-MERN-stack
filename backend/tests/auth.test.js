import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearDatabase, createClient, startTestApp, stopTestApp, validCustomer } from './helpers.js';

let app;
let User;

before(async () => {
  app = await startTestApp();
  ({ default: User } = await import('../src/models/User.js'));
  await User.init(); // make sure the unique email index exists
});

after(stopTestApp);
beforeEach(clearDatabase);

describe('Registration', () => {
  it('creates a customer, logs them in, and never returns the password', async () => {
    const client = await createClient(app);
    const res = await client.post('/api/auth/register', validCustomer);

    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.role, 'customer');
    assert.equal(res.body.data.user.password, undefined);
    assert.ok(res.headers['set-cookie'].some((c) => c.startsWith('token=') && c.includes('HttpOnly')));

    const stored = await User.findOne({ email: validCustomer.email }).select('+password');
    assert.notEqual(stored.password, validCustomer.password, 'password must be hashed');
    assert.ok(stored.password.startsWith('$2'), 'password must be a bcrypt hash');
  });

  it('ignores a "role" field so nobody can register as admin', async () => {
    const client = await createClient(app);
    const res = await client.post('/api/auth/register', { ...validCustomer, role: 'admin' });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.role, 'customer');
  });

  it('rejects a duplicate email with 409', async () => {
    const client = await createClient(app);
    await client.post('/api/auth/register', validCustomer);
    const res = await client.post('/api/auth/register', { ...validCustomer, email: 'ASHA@example.com' });

    assert.equal(res.status, 409);
    assert.equal(res.body.code, 'EMAIL_TAKEN');
  });

  it('returns field errors for invalid input', async () => {
    const client = await createClient(app);
    const res = await client.post('/api/auth/register', {
      name: 'A',
      email: 'not-an-email',
      phone: '12345',
      password: 'short',
      confirmPassword: 'different',
    });

    assert.equal(res.status, 400);
    const fields = res.body.errors.map((e) => e.field);
    for (const field of ['name', 'email', 'phone', 'password']) {
      assert.ok(fields.includes(field), `expected an error for ${field}`);
    }
  });

  it('rejects mismatched passwords', async () => {
    const client = await createClient(app);
    const res = await client.post('/api/auth/register', { ...validCustomer, confirmPassword: 'secret999' });

    assert.equal(res.status, 400);
    assert.ok(res.body.errors.some((e) => e.field === 'confirmPassword'));
  });
});

describe('Login and session', () => {
  beforeEach(async () => {
    const client = await createClient(app);
    await client.post('/api/auth/register', validCustomer);
  });

  it('logs in with correct credentials and /me returns the user', async () => {
    const client = await createClient(app);
    const login = await client.post('/api/auth/login', { email: validCustomer.email, password: validCustomer.password });
    assert.equal(login.status, 200);

    const me = await client.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, validCustomer.email);
  });

  it('gives the same message for a wrong password and an unknown email', async () => {
    const client = await createClient(app);
    const wrongPassword = await client.post('/api/auth/login', { email: validCustomer.email, password: 'wrong1234' });
    const unknownEmail = await client.post('/api/auth/login', { email: 'nobody@example.com', password: 'wrong1234' });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPassword.body.message, unknownEmail.body.message);
  });

  it('blocks deactivated accounts', async () => {
    await User.updateOne({ email: validCustomer.email }, { isActive: false });
    const client = await createClient(app);
    const res = await client.post('/api/auth/login', { email: validCustomer.email, password: validCustomer.password });
    assert.equal(res.status, 403);
  });

  it('returns 401 for /me without logging in', async () => {
    const client = await createClient(app);
    const res = await client.get('/api/auth/me');
    assert.equal(res.status, 401);
  });

  it('logs out and the session stops working', async () => {
    const client = await createClient(app);
    await client.post('/api/auth/login', { email: validCustomer.email, password: validCustomer.password });
    await client.post('/api/auth/logout', {});
    const res = await client.get('/api/auth/me');
    assert.equal(res.status, 401);
  });
});

describe('CSRF protection', () => {
  it('rejects a POST without the CSRF header', async () => {
    const client = await createClient(app);
    const res = await client.agent.post('/api/auth/login').send({ email: 'a@b.com', password: 'x' });
    assert.equal(res.status, 403);
    assert.equal(res.body.code, 'CSRF_INVALID');
  });
});

describe('Role-based authorization', () => {
  it('blocks customers from admin routes with 403', async () => {
    const client = await createClient(app);
    await client.post('/api/auth/register', validCustomer);
    const res = await client.get('/api/admin/health');
    assert.equal(res.status, 403);
  });

  it('blocks anonymous users from admin routes with 401', async () => {
    const client = await createClient(app);
    const res = await client.get('/api/admin/health');
    assert.equal(res.status, 401);
  });

  it('allows admins', async () => {
    await User.create({ ...validCustomer, email: 'admin@example.com', role: 'admin' });
    const client = await createClient(app);
    await client.post('/api/auth/login', { email: 'admin@example.com', password: validCustomer.password });
    const res = await client.get('/api/admin/health');
    assert.equal(res.status, 200);
  });
});

describe('Profile', () => {
  it('updates name and phone but never role or email', async () => {
    const client = await createClient(app);
    await client.post('/api/auth/register', validCustomer);
    const res = await client.patch('/api/users/me', {
      name: 'Asha P.',
      phone: '+91 91234 56789',
      role: 'admin',
      email: 'hacker@example.com',
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.name, 'Asha P.');
    assert.equal(res.body.data.user.phone, '9123456789');
    assert.equal(res.body.data.user.role, 'customer');
    assert.equal(res.body.data.user.email, validCustomer.email);
  });

  it('changes the password only with the correct current password', async () => {
    const client = await createClient(app);
    await client.post('/api/auth/register', validCustomer);

    const wrong = await client.patch('/api/users/me/password', {
      currentPassword: 'nope12345',
      newPassword: 'newsecret456',
      confirmPassword: 'newsecret456',
    });
    assert.equal(wrong.status, 400);

    const right = await client.patch('/api/users/me/password', {
      currentPassword: validCustomer.password,
      newPassword: 'newsecret456',
      confirmPassword: 'newsecret456',
    });
    assert.equal(right.status, 200);

    // Still logged in on this device after the change
    assert.equal((await client.get('/api/auth/me')).status, 200);

    // The new password works for a fresh login
    const other = await createClient(app);
    const login = await other.post('/api/auth/login', { email: validCustomer.email, password: 'newsecret456' });
    assert.equal(login.status, 200);
  });
});
