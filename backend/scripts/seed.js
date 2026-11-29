/**
 * Adds sample hotel data to MongoDB.
 *
 *   npm run seed         Adds any sample records that are missing. Safe to run more than once.
 *   npm run seed:reset   Removes sample records (isSeed: true), then adds them again.
 *
 * Real records (created by customers or admins) are never removed.
 * Sample records are marked isSeed: true so they are easy to tell apart.
 */
import crypto from 'node:crypto';
import { env } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import * as models from '../src/models/index.js';
import * as data from './seedData.js';

const { CateringRequest, FoodCategory, FoodItem, FoodOrder, HotelInformation, Review, Room, RoomBooking, Service, User } = models;
const RESET = process.argv.includes('--reset');

async function removeSeedData() {
  const seedRoomIds = await Room.find({ isSeed: true }).distinct('_id');
  const seedItemIds = await FoodItem.find({ isSeed: true }).distinct('_id');

  const inUse =
    (await RoomBooking.exists({ room: { $in: seedRoomIds } })) ||
    (await FoodOrder.exists({ 'items.foodItem': { $in: seedItemIds } })) ||
    (await CateringRequest.exists({ 'selectedItems.foodItem': { $in: seedItemIds } }));
  if (inUse) {
    throw new Error(
      'Sample rooms or menu items are used by real bookings or orders, so nothing was removed. ' +
        'Edit them from the admin dashboard instead, or run "npm run seed" without --reset.'
    );
  }

  const seedUserIds = await User.find({ isSeed: true }).distinct('_id');
  await Review.deleteMany({ $or: [{ isSeed: true }, { user: { $in: seedUserIds } }] });
  await Room.deleteMany({ isSeed: true });
  await FoodItem.deleteMany({ isSeed: true });
  await Service.deleteMany({ isSeed: true });
  await HotelInformation.deleteMany({ isSeed: true }); // kept if an admin has edited it
  // Keep sample categories that real (non-sample) menu items still use.
  const usedCategoryIds = await FoodItem.distinct('category');
  await FoodCategory.deleteMany({ isSeed: true, _id: { $nin: usedCategoryIds } });
  await User.deleteMany({ isSeed: true });
  console.log('Removed existing sample records.');
}

async function seed() {
  const report = {};

  if (await HotelInformation.exists({ key: 'main' })) {
    report['Hotel information'] = 'kept existing';
  } else {
    await HotelInformation.create({ ...data.hotel, isSeed: true });
    report['Hotel information'] = 'created';
  }

  // Categories are matched by slug, so an existing category with the same name is reused.
  const categoryIds = {};
  for (const [index, category] of data.categories.entries()) {
    const doc = await FoodCategory.findOneAndUpdate(
      { slug: category.slug },
      { $setOnInsert: { ...category, sortOrder: index, isActive: true, isSeed: true } },
      { upsert: true, new: true }
    );
    categoryIds[category.slug] = doc._id;
  }
  report['Food categories'] = `${data.categories.length} ready`;

  let added = 0;
  for (const item of data.foodItems) {
    const category = categoryIds[item.category];
    if (await FoodItem.exists({ name: item.name, category })) continue;
    await FoodItem.create({ ...item, category, isSeed: true });
    added += 1;
  }
  report['Menu items added'] = added;

  added = 0;
  for (const room of data.rooms) {
    if (await Room.exists({ roomNumber: room.roomNumber })) continue;
    await Room.create({ ...room, isSeed: true });
    added += 1;
  }
  report['Rooms added'] = added;

  added = 0;
  for (const service of data.services) {
    if (await Service.exists({ slug: service.slug })) continue;
    await Service.create({ ...service, isSeed: true });
    added += 1;
  }
  report['Services added'] = added;

  added = 0;
  for (const review of data.reviews) {
    if (await User.exists({ email: review.reviewer.email })) continue;
    const reviewer = await User.create({
      ...review.reviewer,
      password: `${crypto.randomBytes(24).toString('hex')}A1`, // random; nobody can log in as this user
      role: 'customer',
      isSeed: true,
    });
    await Review.create({
      user: reviewer._id,
      rating: review.rating,
      comment: review.comment,
      isApproved: true,
      isSeed: true,
      createdAt: new Date(review.createdAt),
    });
    added += 1;
  }
  report['Reviews added'] = added;

  return report;
}

async function main() {
  await connectDB(env.MONGODB_URI);
  // Make sure every index (including the unique ones) exists before inserting.
  await Promise.all(Object.values(models).map((model) => model.init()));

  if (RESET) await removeSeedData();
  const report = await seed();

  console.log('\nSample data ready:');
  for (const [label, value] of Object.entries(report)) console.log(`  ${label}: ${value}`);
  console.log('\nSample records are marked isSeed: true. Run "npm run seed:reset" to restore them.\n');
  await disconnectDB();
}

main().catch(async (error) => {
  console.error('Seeding failed:', error.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
