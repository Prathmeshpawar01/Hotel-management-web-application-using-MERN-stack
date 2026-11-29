import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet, MongoMemoryServer } from 'mongodb-memory-server';

let mongo;

/**
 * Starts a throwaway in-memory MongoDB and builds the Express app against it.
 * Your real database is never touched by tests.
 * Note: the first run downloads a MongoDB binary (about 100 MB), so it needs internet.
 */
export async function startTestApp({ replSet = false } = {}) {
  // replSet: true starts a one-node replica set, so MongoDB transactions are available (like Atlas).
  mongo = replSet ? await MongoMemoryReplSet.create({ replSet: { count: 1 } }) : await MongoMemoryServer.create();

  // Must be set BEFORE the app (and src/config/env.js) is imported.
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = mongo.getUri();
  process.env.JWT_SECRET = 'test-secret-that-is-definitely-at-least-32-characters';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.COOKIE_SECURE = 'false';
  process.env.ANTHROPIC_API_KEY = '';
  process.env.SERVE_FRONTEND ??= 'false'; // only production.test.js turns this on // tests never call the real AI provider, even if backend/.env has a key
  process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hotel-uploads-')); // never the real uploads folder

  const { createApp } = await import('../src/app.js');
  await mongoose.connect(mongo.getUri());
  return createApp();
}

export async function stopTestApp() {
  await mongoose.disconnect();
  await mongo?.stop();
}

export async function clearDatabase() {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
}

/**
 * A test "browser": keeps cookies between requests and sends the CSRF header automatically.
 */
export async function createClient(app) {
  const agent = request.agent(app);
  const response = await agent.get('/api/auth/csrf');
  const csrf = response.body.data.csrfToken;

  return {
    agent,
    csrf,
    get: (url) => agent.get(url),
    post: (url, body) => agent.post(url).set('X-CSRF-Token', csrf).send(body),
    patch: (url, body) => agent.patch(url).set('X-CSRF-Token', csrf).send(body),
    put: (url, body) => agent.put(url).set('X-CSRF-Token', csrf).send(body),
    del: (url) => agent.delete(url).set('X-CSRF-Token', csrf),
  };
}

export const validCustomer = {
  name: 'Asha Patil',
  email: 'asha@example.com',
  phone: '9876543210',
  password: 'secret123',
  confirmPassword: 'secret123',
};

/**
 * Creates a user directly in the database and returns a client logged in as them.
 * role: 'customer' or 'admin'
 */
export async function loginAs(app, role = 'customer') {
  const { default: User } = await import('../src/models/User.js');
  const email = `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  await User.create({ ...validCustomer, email, role });
  const client = await createClient(app);
  const res = await client.post('/api/auth/login', { email, password: validCustomer.password });
  if (res.status !== 200) throw new Error(`Test login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return client;
}
