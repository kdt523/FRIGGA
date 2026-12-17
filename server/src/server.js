import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { loadEnv } from './config/env.js';

async function start() {
  const env = loadEnv();
  const app = createApp({
    jwtSecret: env.JWT_SECRET,
    production: env.NODE_ENV === 'production',
  });
  await connectDatabase(env.MONGODB_URI);

  const server = app.listen(env.PORT, (error) => {
    if (error) {
      console.error(`Could not listen on port ${env.PORT}: ${error.message}`);
      process.exit(1);
    }
    console.log(`API listening on http://localhost:${env.PORT}`);
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    });
  }
}

start().catch((error) => {
  console.error(`Startup failed. ${error.message}`);
  process.exit(1);
});
