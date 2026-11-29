import { env } from './src/config/env.js';
import { connectDB, disconnectDB } from './src/config/db.js';
import { createApp } from './src/app.js';

// Log unexpected errors that escape a request, instead of failing silently.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

async function start() {
  try {
    await connectDB(env.MONGODB_URI);
  } catch (error) {
    console.error('Could not connect to MongoDB:', error.message);
    console.error('Check MONGODB_URI in backend/.env and make sure MongoDB is running.');
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`API running at http://localhost:${env.PORT}/api`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${env.PORT} is already in use. Stop the other program or change PORT in backend/.env.`);
    } else {
      console.error(error);
    }
    process.exit(1);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down...`);
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
