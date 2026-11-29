import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createClient, startTestApp, stopTestApp } from './helpers.js';

let app;

before(async () => {
  // A pretend "built website" folder, like frontend/dist after npm run build.
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'hotel-dist-'));
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><div id="root"></div>');
  fs.mkdirSync(path.join(dist, 'assets'));
  fs.writeFileSync(path.join(dist, 'assets', 'app-abc123.js'), 'console.log(1)');
  process.env.SERVE_FRONTEND = 'true';
  process.env.FRONTEND_DIST = dist;
  app = await startTestApp();
});
after(stopTestApp);

describe('Production: one server for the website and the API', () => {
  it('serves the React app for page addresses', async () => {
    const client = await createClient(app);
    const page = await client.get('/rooms/some-room');
    assert.equal(page.status, 200);
    assert.match(page.text, /id="root"/);
    assert.match(page.headers['content-security-policy'], /fonts\.gstatic\.com/);
  });

  it('caches built files for a long time', async () => {
    const asset = await (await createClient(app)).get('/assets/app-abc123.js');
    assert.equal(asset.status, 200);
    assert.match(asset.headers['cache-control'], /immutable/);
  });

  it('still answers unknown API addresses with JSON, not the website', async () => {
    const res = await (await createClient(app)).get('/api/nothing-here');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
