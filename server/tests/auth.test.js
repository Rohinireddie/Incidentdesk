const request = require('supertest');
const db = require('./db');
const { app, registerUser, authed } = require('./helpers');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.disconnect);

describe('auth', () => {
  test('register returns token + public user, never the password', async () => {
    const { res } = await registerUser({ email: 'Rohini@Example.com' });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('rohini@example.com');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|Password1/);
  });

  test('duplicate email -> 409', async () => {
    const { body } = await registerUser();
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(409);
  });

  test('login success and failure share a generic message', async () => {
    const { body } = await registerUser();
    const ok = await request(app).post('/api/auth/login').send({ email: body.email, password: body.password });
    expect(ok.status).toBe(200);
    const badPw = await request(app).post('/api/auth/login').send({ email: body.email, password: 'Wrong123' });
    const noUser = await request(app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Wrong123' });
    expect(badPw.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(badPw.body.error.message).toBe(noUser.body.error.message);
  });

  test('GET /me returns the current user', async () => {
    const { token, user } = await registerUser();
    const res = await request(app).get('/api/auth/me').set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
  });

  test('token of a deleted user is rejected', async () => {
    const { token, user } = await registerUser();
    await require('../src/models/User').deleteOne({ _id: user.id });
    const res = await request(app).get('/api/auth/me').set(authed(token));
    expect(res.status).toBe(401);
  });
});
