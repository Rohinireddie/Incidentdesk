const request = require('supertest');
const app = require('../src/app');

async function registerUser(overrides = {}) {
  const body = {
    name: 'Test User',
    email: `user${Math.random().toString(36).slice(2, 8)}@example.com`,
    password: 'Password1',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user, body, res };
}

const authed = (token) => ({ Authorization: `Bearer ${token}` });

const sampleIncident = (overrides = {}) => ({
  title: 'API latency spike',
  description: 'p95 latency above 2s on checkout',
  service: 'checkout-api',
  severity: 'high',
  ...overrides,
});

module.exports = { app, registerUser, authed, sampleIncident };
