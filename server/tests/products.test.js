import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { Movement } from '../src/models/Movement.js';
import { PRODUCT, addProduct, app, signUp, useDatabase } from './helpers.js';

useDatabase();

test('requires a signed-in user', async () => {
  await request(app).get('/api/products').expect(401);
  await request(app).get('/api/dashboard').expect(401);
});

test('creates a product and records its opening stock', async () => {
  const agent = await signUp();
  const product = await addProduct(agent, { sku: 'mlk-9' });
  assert.equal(product.sku, 'MLK-9');
  assert.equal(product.quantity, 10);

  const history = await agent.get(`/api/products/${product._id}/movements`).expect(200);
  assert.equal(history.body.total, 1);
  assert.equal(history.body.items[0].type, 'opening');
  assert.equal(history.body.items[0].balanceAfter, 10);
});

test('validates product fields', async () => {
  const agent = await signUp();
  const response = await agent
    .post('/api/products')
    .send({ name: '', sku: 'a b', category: 'X', costCents: -1, priceCents: 1.5, reorderLevel: '5' })
    .expect(400);
  assert.deepEqual(Object.keys(response.body.error.fields).sort(), [
    'costCents',
    'name',
    'priceCents',
    'reorderLevel',
    'sku',
  ]);
});

test('keeps SKUs unique per owner until the product is archived', async () => {
  const agent = await signUp();
  const product = await addProduct(agent);
  const response = await agent.post('/api/products').send(PRODUCT).expect(409);
  assert.ok(response.body.error.fields.sku);

  await addProduct(await signUp('second@example.com'));
  await agent.delete(`/api/products/${product._id}`).expect(204);
  await addProduct(agent);
});

test('updates details but refuses direct quantity changes', async () => {
  const agent = await signUp();
  const product = await addProduct(agent);
  const url = `/api/products/${product._id}`;

  const updated = await agent.patch(url).send({ name: 'Oat Drink' }).expect(200);
  assert.equal(updated.body.product.name, 'Oat Drink');
  assert.equal(updated.body.product.quantity, 10);

  await agent.patch(url).send({ quantity: 999 }).expect(400);
  await agent.patch(url).send({}).expect(400);
});

test('archives a product but keeps its history', async () => {
  const agent = await signUp();
  const product = await addProduct(agent);
  await agent.delete(`/api/products/${product._id}`).expect(204);
  await agent.get(`/api/products/${product._id}`).expect(404);
  assert.equal(await Movement.countDocuments({ product: product._id }), 1);
});

test("never exposes or changes another owner's product", async () => {
  const product = await addProduct(await signUp());
  const stranger = await signUp('stranger@example.com');
  const url = `/api/products/${product._id}`;

  await stranger.get(url).expect(404);
  await stranger.patch(url).send({ name: 'Mine' }).expect(404);
  await stranger.delete(url).expect(404);
  await stranger.get(`${url}/movements`).expect(404);
  await stranger.post(`${url}/movements`).send({ type: 'sale', quantity: 1 }).expect(404);
  assert.equal((await stranger.get('/api/products')).body.total, 0);
});

test('searches, filters, sorts and paginates', async () => {
  const agent = await signUp();
  await addProduct(agent, { name: 'Beans (dark)', sku: 'B1', category: 'Coffee', openingQuantity: 50 });
  await addProduct(agent, { name: 'Cups', sku: 'C1', category: 'Packaging', openingQuantity: 5 });
  await addProduct(agent, { name: 'Syrup', sku: 'S1', category: 'Syrups', openingQuantity: 0 });

  const names = async (query) => {
    const response = await agent.get('/api/products').query(query).expect(200);
    return response.body.items.map((item) => item.name);
  };
  assert.deepEqual(await names({ search: '(DARK' }), ['Beans (dark)']);
  assert.deepEqual(await names({ search: '.*' }), []);
  assert.deepEqual(await names({ category: 'Packaging' }), ['Cups']);
  assert.deepEqual(await names({ status: 'ok' }), ['Beans (dark)']);
  assert.deepEqual(await names({ status: 'low' }), ['Cups']);
  assert.deepEqual(await names({ status: 'out' }), ['Syrup']);
  assert.deepEqual(await names({ sort: 'quantity' }), ['Syrup', 'Cups', 'Beans (dark)']);
  assert.deepEqual(await names({ limit: 2, page: 2 }), ['Syrup']);
  await agent.get('/api/products').query({ status: 'bogus' }).expect(400);
});

test('returns clear errors for bad ids, bad JSON and unknown routes', async () => {
  const agent = await signUp();
  await agent.get('/api/products/not-an-id').expect(404);
  await agent.get('/api/nope').expect(404);
  const response = await agent
    .post('/api/products')
    .set('Content-Type', 'application/json')
    .send('{"name":')
    .expect(400);
  assert.equal(response.body.error.code, 'INVALID_JSON');
});
