import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { loadEnv } from '../config/env.js';
import { DEMO_LOGIN, seedDemoData } from './seedData.js';

try {
  const env = loadEnv();
  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to create a demo account with a public password in production.');
  }
  await connectDatabase(env.MONGODB_URI);
  const { products } = await seedDemoData();
  console.log(`Seeded ${products} products.`);
  console.log(`Sign in with ${DEMO_LOGIN.email} / ${DEMO_LOGIN.password}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
