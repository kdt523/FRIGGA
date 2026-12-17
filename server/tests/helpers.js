import { after, before, beforeEach } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';

export const JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
export const app = createApp({ jwtSecret: JWT_SECRET, authRateLimit: 1000 });

/** Runs a test file against a real, temporary MongoDB that is emptied before each test. */
export function useDatabase() {
  let mongo;
  before(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri());
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
  });
  after(async () => {
    await disconnectDatabase();
    await mongo?.stop();
  });
}

export async function signUp(email = 'owner@example.com') {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/register')
    .send({ name: 'Owner', email, password: 'correct-horse' })
    .expect(201);
  return agent;
}

export const PRODUCT = {
  name: 'Oat Milk 1L',
  sku: 'MLK-1',
  category: 'Milk',
  costCents: 150,
  priceCents: 300,
  reorderLevel: 5,
  openingQuantity: 10,
};

export async function addProduct(agent, overrides = {}) {
  const response = await agent
    .post('/api/products')
    .send({ ...PRODUCT, ...overrides })
    .expect(201);
  return response.body.product;
}
