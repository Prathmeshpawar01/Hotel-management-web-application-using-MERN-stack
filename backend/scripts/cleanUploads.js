/**
 * Finds uploaded images that no room, dish, service, or hotel page uses any more.
 *
 *   npm run uploads:clean              Lists unused files (changes nothing)
 *   npm run uploads:clean -- --delete  Deletes them
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { FoodItem, HotelInformation, Room, Service } from '../src/models/index.js';

const DELETE = process.argv.includes('--delete');
const fileOf = (url) => (typeof url === 'string' && url.startsWith('/uploads/') ? url.slice('/uploads/'.length) : null);

async function main() {
  await connectDB(env.MONGODB_URI);

  const [rooms, items, services, hotel] = await Promise.all([
    Room.find().select('images').lean(),
    FoodItem.find().select('image').lean(),
    Service.find().select('image').lean(),
    HotelInformation.findOne({ key: 'main' }).select('heroImage photos').lean(),
  ]);
  const used = new Set(
    [
      ...rooms.flatMap((r) => r.images || []),
      ...items.map((i) => i.image),
      ...services.map((s) => s.image),
      hotel?.heroImage,
      ...(hotel?.photos || []).map((p) => p.url),
    ]
      .map(fileOf)
      .filter(Boolean)
  );

  const files = (await fs.readdir(env.UPLOAD_DIR).catch(() => [])).filter((f) => !f.startsWith('.'));
  const unused = files.filter((f) => !used.has(f));

  console.log(`${files.length} uploaded files, ${used.size} in use, ${unused.length} unused.`);
  for (const file of unused) {
    if (DELETE) await fs.unlink(path.join(env.UPLOAD_DIR, file));
    console.log(`  ${DELETE ? 'deleted' : 'unused'}: ${file}`);
  }
  if (unused.length && !DELETE) console.log('\nRun "npm run uploads:clean -- --delete" to delete them.');
  await disconnectDB();
}

main().catch(async (error) => {
  console.error('Cleanup failed:', error.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
