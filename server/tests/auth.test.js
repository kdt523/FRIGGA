import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { JWT_SECRET, app, signUp, useDatabase } from './helpers.js';

useDatabase();

test('registers, restores the session and signs out', async () => {
  const agent = await signUp('Owner@Example.com');
  const me = await agent.get('/api/auth/me').expect(200);
  assert.deepEqual(Object.keys(me.body.user).sort(), ['email', 'id', 'name']);
  assert.equal(me.body.user.email, 'owner@example.com');

  await agent.post('/api/auth/logout').expect(204);
  await agent.get('/api/auth/me').expect(401);
});

test('stores a password hash and sends an httpOnly cookie', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email: 'a@example.com', password: 'correct-horse' })
    .expect(201);
  assert.match(response.headers['set-cookie'][0], /HttpOnly; SameSite=Lax/);
  const user = await User.findOne().select('+passwordHash');
  assert.match(user.passwordHash, /^\$2/);
});

test('rejects invalid details with a message per field', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: ' ', email: 'nope', password: 'short' })
    .expect(400);
  assert.deepEqual(Object.keys(response.body.error.fields).sort(), ['email', 'name', 'password']);
});

test('rejects a duplicate email', async () => {
  await signUp();
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'B', email: 'OWNER@example.com', password: 'correct-horse' })
    .expect(409);
  assert.ok(response.body.error.fields.email);
});

test('gives the same answer for a wrong password and an unknown email', async () => {
  await signUp();
  const signIn = (email) =>
    request(app).post('/api/auth/login').send({ email, password: 'wrong-password' }).expect(401);
  const wrongPassword = await signIn('owner@example.com');
  const unknownEmail = await signIn('ghost@example.com');
  assert.deepEqual(wrongPassword.body, unknownEmail.body);
});

test('rejects query objects in place of strings', async () => {
  await signUp();
  await request(app)
    .post('/api/auth/login')
    .send({ email: { $gt: '' }, password: { $gt: '' } })
    .expect(400);
});

test('rejects forged and expired tokens', async () => {
  const subject = '0123456789abcdef01234567';
  const forged = jwt.sign({}, 'some-other-secret-of-sufficient-length', { subject });
  const expired = jwt.sign({}, JWT_SECRET, { subject, expiresIn: -1 });
  for (const token of [forged, expired]) {
    await request(app).get('/api/products').set('Cookie', `stockroom_session=${token}`).expect(401);
  }
});

test('limits repeated sign-in attempts', async () => {
  const limitedApp = createApp({ jwtSecret: JWT_SECRET, authRateLimit: 2 });
  const attempt = () => request(limitedApp).post('/api/auth/login').send({});
  await attempt().expect(400);
  await attempt().expect(400);
  const response = await attempt().expect(429);
  assert.equal(response.body.error.code, 'RATE_LIMITED');
});
