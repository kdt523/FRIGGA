// Runs the API against a temporary MongoDB with sample data. No setup needed.
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { DEMO_LOGIN, seedDemoData } from './seedData.js';

const port = Number(process.env.PORT ?? 5000);

console.log('Starting a temporary MongoDB (the first run downloads it)...');
const mongo = await MongoMemoryServer.create();
await connectDatabase(mongo.getUri('stockroom'));
await seedDemoData();

const app = createApp({ jwtSecret: randomBytes(48).toString('hex') });
const server = app.listen(port, (error) => {
  if (error) {
    console.error(`Could not listen on port ${port}: ${error.message}`);
    process.exit(1);
  }
  console.log(`API listening on http://localhost:${port}. Data is discarded when you stop it.`);
  console.log(`Sign in with ${DEMO_LOGIN.email} / ${DEMO_LOGIN.password}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    server.close();
    await disconnectDatabase();
    await mongo.stop();
    process.exit(0);
  });
}
