const request = require('supertest');
const db = require('./db');
const { app, registerUser, authed, sampleIncident } = require('./helpers');

let alice;
let bob;

beforeAll(db.connect);
beforeEach(async () => {
  alice = await registerUser({ name: 'Alice' });
  bob = await registerUser({ name: 'Bob' });
});
afterEach(db.clear);
afterAll(db.disconnect);

const create = (token, body = sampleIncident()) =>
  request(app).post('/api/incidents').set(authed(token)).send(body);

describe('create + read', () => {
  test('creates an incident with a "created" timeline entry', async () => {
    const res = await create(alice.token);
    expect(res.status).toBe(201);
    expect(res.body.incident).toMatchObject({ title: 'API latency spike', status: 'open', severity: 'high' });
    expect(res.body.incident.createdBy.name).toBe('Alice');
    expect(res.body.incident.timeline).toHaveLength(1);
    expect(res.body.incident.timeline[0].type).toBe('created');
  });

  test('validation errors -> 400 with details', async () => {
    const res = await create(alice.token, { title: 'x', service: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  test('assigning a non-existent user -> 400', async () => {
    const res = await create(alice.token, sampleIncident({ assignee: '64b7f0f0f0f0f0f0f0f0f0f0' }));
    expect(res.status).toBe(400);
  });

  test('get by id, invalid id -> 400, unknown id -> 404', async () => {
    const { body } = await create(alice.token);
    const id = body.incident.id;
    expect((await request(app).get(`/api/incidents/${id}`).set(authed(bob.token))).status).toBe(200);
    expect((await request(app).get('/api/incidents/not-an-id').set(authed(bob.token))).status).toBe(400);
    expect((await request(app).get('/api/incidents/64b7f0f0f0f0f0f0f0f0f0f0').set(authed(bob.token))).status).toBe(404);
  });
});

describe('list: filters, search, pagination', () => {
  beforeEach(async () => {
    await create(alice.token, sampleIncident({ title: 'Database connection pool exhausted', service: 'orders-db', severity: 'critical' }));
    await create(alice.token, sampleIncident({ title: 'Slow image uploads', service: 'media', severity: 'low' }));
    await create(alice.token, sampleIncident({ title: 'Checkout 500 errors', service: 'checkout-api', severity: 'high' }));
  });

  const list = (qs = '') => request(app).get(`/api/incidents${qs}`).set(authed(alice.token));

  test('returns all with pagination metadata', async () => {
    const res = await list();
    expect(res.body).toMatchObject({ total: 3, page: 1, limit: 10, totalPages: 1 });
    expect(res.body.items[0].timeline).toBeUndefined();
    expect(res.body.items[0].timelineCount).toBe(1);
  });

  test('filters by severity and service', async () => {
    expect((await list('?severity=critical')).body.total).toBe(1);
    expect((await list('?service=MEDIA')).body.total).toBe(1);
  });

  test('search is case-insensitive and regex-safe', async () => {
    expect((await list('?q=POOL')).body.total).toBe(1); // matches the title, any case
    expect((await list('?q=orders-db')).body.total).toBe(1); // matches the service
    expect((await list('?q=.*')).body.total).toBe(0);
  });

  test('paginates', async () => {
    const res = await list('?limit=2&page=2');
    expect(res.body.items).toHaveLength(1);
    expect(res.body.totalPages).toBe(2);
  });

  test('sort by severity puts critical first', async () => {
    const res = await list('?sort=severity');
    expect(res.body.items.map((i) => i.severity)).toEqual(['critical', 'high', 'low']);
  });

  test('bad query values -> 400', async () => {
    expect((await list('?status=weird')).status).toBe(400);
    expect((await list('?limit=1000')).status).toBe(400);
  });
});

describe('update, workflow, notes, delete', () => {
  let id;
  beforeEach(async () => { id = (await create(alice.token)).body.incident.id; });

  test('PATCH updates fields and assignee', async () => {
    const res = await request(app).patch(`/api/incidents/${id}`).set(authed(bob.token))
      .send({ severity: 'critical', assignee: bob.user.id });
    expect(res.status).toBe(200);
    expect(res.body.incident.severity).toBe('critical');
    expect(res.body.incident.assignee.name).toBe('Bob');
    // can be un-assigned
    const un = await request(app).patch(`/api/incidents/${id}`).set(authed(bob.token)).send({ assignee: null });
    expect(un.body.incident.assignee).toBeNull();
  });

  test('empty PATCH -> 400', async () => {
    const res = await request(app).patch(`/api/incidents/${id}`).set(authed(bob.token)).send({});
    expect(res.status).toBe(400);
  });

  test('status workflow: open -> investigating -> resolved -> open', async () => {
    const set = (status) => request(app).patch(`/api/incidents/${id}/status`).set(authed(bob.token)).send({ status });
    expect((await set('investigating')).body.incident.status).toBe('investigating');
    const resolved = await set('resolved');
    expect(resolved.body.incident.resolvedAt).toBeTruthy();
    const reopened = await set('open');
    expect(reopened.body.incident.resolvedAt).toBeNull();
    const types = reopened.body.incident.timeline.map((t) => t.type);
    expect(types).toEqual(['created', 'status_change', 'status_change', 'status_change']);
  });

  test('invalid transitions are rejected', async () => {
    const set = (status) => request(app).patch(`/api/incidents/${id}/status`).set(authed(bob.token)).send({ status });
    expect((await set('open')).status).toBe(400); // already open
    await set('resolved');
    expect((await set('investigating')).status).toBe(400); // resolved can only be reopened
  });

  test('add note appends to the timeline; empty note -> 400', async () => {
    const ok = await request(app).post(`/api/incidents/${id}/notes`).set(authed(bob.token)).send({ message: 'Rolled back deploy 42' });
    expect(ok.status).toBe(201);
    expect(ok.body.incident.timeline.at(-1)).toMatchObject({ type: 'note', authorName: 'Bob', message: 'Rolled back deploy 42' });
    const bad = await request(app).post(`/api/incidents/${id}/notes`).set(authed(bob.token)).send({ message: '   ' });
    expect(bad.status).toBe(400);
  });

  test('only the reporter can delete', async () => {
    expect((await request(app).delete(`/api/incidents/${id}`).set(authed(bob.token))).status).toBe(403);
    expect((await request(app).delete(`/api/incidents/${id}`).set(authed(alice.token))).status).toBe(204);
    expect((await request(app).get(`/api/incidents/${id}`).set(authed(alice.token))).status).toBe(404);
  });
});

describe('stats', () => {
  test('counts by status/severity and average resolution time', async () => {
    const a = (await create(alice.token, sampleIncident({ severity: 'critical' }))).body.incident.id;
    await create(alice.token, sampleIncident({ severity: 'low' }));
    await request(app).patch(`/api/incidents/${a}/status`).set(authed(alice.token)).send({ status: 'resolved' });

    const res = await request(app).get('/api/incidents/stats').set(authed(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.byStatus).toEqual({ open: 1, investigating: 0, resolved: 1 });
    expect(res.body.activeBySeverity).toMatchObject({ low: 1, critical: 0 });
    expect(typeof res.body.avgResolutionMinutes).toBe('number');
  });

  test('empty database -> zeros and null average', async () => {
    const res = await request(app).get('/api/incidents/stats').set(authed(alice.token));
    expect(res.body.total).toBe(0);
    expect(res.body.avgResolutionMinutes).toBeNull();
  });
});
