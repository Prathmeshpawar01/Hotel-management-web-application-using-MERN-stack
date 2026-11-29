import mongoose from 'mongoose';

let cachedSupport;

/**
 * MongoDB transactions only work on a replica set (MongoDB Atlas always is one).
 * A plain local MongoDB install is usually standalone, so we check once and remember.
 */
export async function supportsTransactions() {
  if (cachedSupport !== undefined) return cachedSupport;
  try {
    const info = await mongoose.connection.db.admin().command({ hello: 1 });
    cachedSupport = Boolean(info.setName) || info.msg === 'isdbgrid';
  } catch {
    cachedSupport = false;
  }
  return cachedSupport;
}

/**
 * Runs `work(session)` inside a transaction when available; otherwise runs it
 * without one (session is undefined). The callback must be safe to retry,
 * because the driver retries it after temporary write conflicts.
 */
export async function runInTransaction(work) {
  if (!(await supportsTransactions())) return work(undefined);

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/** True for MongoDB duplicate-key errors, including those inside insertMany. */
export function isDuplicateKeyError(error) {
  return error?.code === 11000 || error?.writeErrors?.some?.((e) => e.code === 11000) || false;
}
