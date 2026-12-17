import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import request from 'supertest';
import { Movement } from '../src/models/Movement.js';
import { Product } from '../src/models/Product.js';
import { DEMO_LOGIN, seedDemoData } from '../src/scripts/seedData.js';
import { recordMovement } from '../src/services/stockService.js';
import { addProduct, app, signUp, useDatabase } from './helpers.js';

useDatabase();

async function ledgerTotal(productId) {
  const movements = await Movement.find({ product: productId });
  return movements.reduce((sum, movement) => sum + movement.delta, 0);
}

test('applies each movement type and records the running balance', async () => {
  const agent = await signUp();
  const { _id } = await addProduct(agent);
  const move = async (type, quantity) => {
    const response = await agent
      .post(`/api/products/${_id}/movements`)
      .send({ type, quantity })
      .expect(201);
    const { delta, balanceAfter } = response.body.movement;
    return [delta, balanceAfter];
  };

  assert.deepEqual(await move('purchase', 5), [5, 15]);
  assert.deepEqual(await move('sale', 4), [-4, 11]);
  assert.deepEqual(await move('damage', 1), [-1, 10]);
  assert.deepEqual(await move('count', 7), [-3, 7]);
  assert.deepEqual(await move('count', 0), [-7, 0]);

  const { body } = await agent.get(`/api/products/${_id}`);
  assert.equal(body.product.quantity, 0);
});

test('refuses to sell more than is in stock', async () => {
  const agent = await signUp();
  const { _id } = await addProduct(agent);
  const response = await agent
    .post(`/api/products/${_id}/movements`)
    .send({ type: 'sale', quantity: 11 })
    .expect(409);
  assert.equal(response.body.error.code, 'INSUFFICIENT_STOCK');
  assert.equal(response.body.error.message, 'Only 10 in stock');
  assert.equal(await Movement.countDocuments({ type: 'sale' }), 0);
});

test('rejects invalid movements', async () => {
  const agent = await signUp();
  const { _id } = await addProduct(agent);
  const invalid = [
    { type: 'sale', quantity: 0 },
    { type: 'sale', quantity: -3 },
    { type: 'purchase', quantity: 1.5 },
    { type: 'opening', quantity: 5 },
    { quantity: 5 },
  ];
  for (const body of invalid) {
    await agent.post(`/api/products/${_id}/movements`).send(body).expect(400);
  }
});

test('simultaneous sales never oversell', async () => {
  const agent = await signUp();
  const { _id, owner } = await addProduct(agent);
  const results = await Promise.allSettled(
    Array.from({ length: 25 }, () => recordMovement(owner, _id, { type: 'sale', quantity: 1 })),
  );
  const rejected = results.filter((result) => result.status === 'rejected');
  assert.equal(results.length - rejected.length, 10);
  assert.ok(rejected.every((result) => result.reason.code === 'INSUFFICIENT_STOCK'));
  assert.equal((await Product.findById(_id)).quantity, 0);
  assert.equal(await ledgerTotal(_id), 0);
});

test('restores the quantity if the ledger entry cannot be saved', async () => {
  const agent = await signUp();
  const { _id, owner } = await addProduct(agent);
  const create = mock.method(Movement, 'create', async () => {
    throw new Error('write failed');
  });
  try {
    await assert.rejects(recordMovement(owner, _id, { type: 'sale', quantity: 4 }), /write failed/);
  } finally {
    create.mock.restore();
  }
  assert.equal((await Product.findById(_id)).quantity, 10);
});

test('dashboard totals and reorder list match the data', async () => {
  const agent = await signUp();
  const beans = await addProduct(agent, { sku: 'B', costCents: 100, openingQuantity: 20 });
  await addProduct(agent, { sku: 'C', costCents: 250, openingQuantity: 4 });
  await addProduct(agent, { sku: 'D', openingQuantity: 0 });
  await agent.post(`/api/products/${beans._id}/movements`).send({ type: 'sale', quantity: 17 });
  await addProduct(await signUp('other@example.com'), { openingQuantity: 1 });

  const { body } = await agent.get('/api/dashboard').expect(200);
  assert.deepEqual(body.totals, {
    products: 3,
    units: 7,
    stockValueCents: 1300,
    outOfStock: 1,
    lowStock: 2,
  });
  assert.deepEqual(
    body.reorder.map((item) => item.sku),
    ['D', 'B', 'C'],
  );
  // 17 sold over the 7-day minimum window: ceil(17 * 30 / 7) = 73, minus 3 on hand.
  assert.equal(body.reorder[1].suggestedQuantity, 70);
  assert.equal(body.reorder[1].estimatedCostCents, 7000);
});

test('seeding twice leaves one consistent demo account', async () => {
  await seedDemoData();
  await seedDemoData();
  await request(app).post('/api/auth/login').send(DEMO_LOGIN).expect(200);
  const products = await Product.find();
  assert.equal(products.length, 12);
  for (const product of products) {
    assert.equal(await ledgerTotal(product._id), product.quantity, product.sku);
  }
});
