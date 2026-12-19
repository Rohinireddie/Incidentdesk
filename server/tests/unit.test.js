// Tests that need NO database: validators, middleware, error handler, request guards.
const request = require('supertest');
const app = require('../src/app');
const v = require('../src/validators/incidents');
const a = require('../src/validators/auth');
const escapeRegex = require('../src/utils/escapeRegex');
const { signToken, verifyToken } = require('../src/utils/token');
const { TRANSITIONS } = require('../src/models/Incident');

describe('validators', () => {
  test('register rejects weak passwords and bad email', () => {
    expect(a.register.safeParse({ name: 'Al', email: 'x', password: 'short' }).success).toBe(false);
    expect(a.register.safeParse({ name: 'Al', email: 'a@b.co', password: 'longpassword' }).success).toBe(false); // no digit
    expect(a.register.safeParse({ name: 'Al', email: 'A@B.co', password: 'Password1' }).data.email).toBe('a@b.co');
  });

  test('incident create applies defaults and trims', () => {
    const r = v.create.safeParse({ title: '  Disk full  ', service: ' db ' });
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ title: 'Disk full', service: 'db', severity: 'medium', description: '' });
  });

  test('incident create rejects bad severity / short title', () => {
    expect(v.create.safeParse({ title: 'ab', service: 's' }).success).toBe(false);
    expect(v.create.safeParse({ title: 'abc', service: 's', severity: 'urgent' }).success).toBe(false);
  });

  test('update requires at least one field', () => {
    expect(v.update.safeParse({}).success).toBe(false);
    expect(v.update.safeParse({ severity: 'low' }).success).toBe(true);
  });

  test('list query coerces and bounds pagination', () => {
    const ok = v.listQuery.parse({ page: '2', limit: '5' });
    expect(ok).toMatchObject({ page: 2, limit: 5, sort: 'newest' });
    expect(v.listQuery.safeParse({ limit: '500' }).success).toBe(false);
    expect(v.listQuery.safeParse({ page: '0' }).success).toBe(false);
  });
});

describe('helpers', () => {
  test('escapeRegex neutralises regex metacharacters', () => {
    expect(new RegExp(escapeRegex('a.b*(c)')).test('a.b*(c)')).toBe(true);
    expect(new RegExp(escapeRegex('a.b')).test('axb')).toBe(false);
  });

  test('token round trip', () => {
    expect(verifyToken(signToken('abc123')).sub).toBe('abc123');
    expect(() => verifyToken('garbage')).toThrow();
  });

  test('status workflow only allows valid transitions', () => {
    expect(TRANSITIONS.open).toContain('investigating');
    expect(TRANSITIONS.resolved).toEqual(['open']);
  });
});

describe('HTTP guards (no database touched)', () => {
  test('GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('unknown route -> 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/not found/i);
  });

  test('register with invalid body -> 400 with field details', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '1' });
    expect(res.status).toBe(400);
    expect([...new Set(res.body.error.details.map((d) => d.field))].sort()).toEqual(['email', 'name', 'password']);
  });

  test('malformed JSON -> 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/malformed/i);
  });

  test('incidents require a token', async () => {
    expect((await request(app).get('/api/incidents')).status).toBe(401);
    expect((await request(app).get('/api/incidents').set('Authorization', 'Bearer nope')).status).toBe(401);
  });
});
