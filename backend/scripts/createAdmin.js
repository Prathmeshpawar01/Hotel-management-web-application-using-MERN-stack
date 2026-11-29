/**
 * Creates the first admin account from values in backend/.env:
 *   ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD
 *
 * Run from the backend folder:  npm run create-admin
 *
 * Public registration can never create an admin, so this script (which needs
 * access to the server and its .env file) is the only way to make one.
 */
import { env } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import { registerSchema } from '../src/validators/auth.validators.js';

async function main() {
  const result = registerSchema.safeParse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    phone: process.env.ADMIN_PHONE,
    password: process.env.ADMIN_PASSWORD,
    confirmPassword: process.env.ADMIN_PASSWORD,
  });

  if (!result.success) {
    console.error('Cannot create admin. Fix these values in backend/.env:');
    for (const issue of result.error.issues) {
      console.error(`  - ADMIN_${issue.path.join('.').toUpperCase()}: ${issue.message}`);
    }
    process.exit(1);
  }

  if (result.data.password.length < 12) {
    console.error('ADMIN_PASSWORD must be at least 12 characters for an admin account.');
    process.exit(1);
  }

  await connectDB(env.MONGODB_URI);

  const existing = await User.findOne({ email: result.data.email });
  if (existing) {
    if (existing.role === 'admin') {
      console.log(`An admin with the email ${existing.email} already exists. Nothing was changed.`);
      await disconnectDB();
      process.exit(0);
    }
    console.error(`A customer account already uses ${existing.email}. Choose a different ADMIN_EMAIL.`);
    await disconnectDB();
    process.exit(1);
  }

  await User.create({ ...result.data, role: 'admin' });
  console.log(`Admin account created for ${result.data.email}.`);
  console.log('Now remove ADMIN_PASSWORD from backend/.env. The account is stored in MongoDB.');
  await disconnectDB();
}

main().catch(async (error) => {
  console.error('Could not create admin:', error.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
