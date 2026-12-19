// Fills the database with a demo user and sample incidents (handy for screenshots).
// Usage: npm run seed      (WARNING: wipes users and incidents in the configured database)
const mongoose = require('mongoose');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Incident = require('../src/models/Incident');

const DEMO = { name: 'Demo Engineer', email: 'demo@incidentdesk.dev', password: 'Demo@1234' };

const SAMPLES = [
  ['Checkout API returning 502 errors', 'checkout-api', 'critical', 'investigating', 'Load balancer health checks failing after the 14:05 deploy.'],
  ['Database connection pool exhausted', 'orders-db', 'high', 'open', 'Connections stay idle after timeouts; pool maxes out within minutes.'],
  ['Slow image uploads in EU region', 'media-service', 'medium', 'open', 'Uploads take 8-10s instead of ~1s.'],
  ['CI pipeline stuck on test stage', 'ci-runners', 'low', 'resolved', 'Runner autoscaler had hit its quota.'],
  ['Elevated 4xx rate on auth service', 'auth-service', 'medium', 'resolved', 'Expired signing key on one node.'],
  ['Kubernetes node NotReady', 'k8s-prod', 'high', 'investigating', 'Node memory pressure, pods being evicted.'],
  ['Disk usage above 90% on log server', 'logging', 'medium', 'open', 'Log rotation misconfigured.'],
  ['SSL certificate expiring in 3 days', 'edge-proxy', 'high', 'open', 'Auto-renewal failed, manual renewal needed.'],
];

(async () => {
  await mongoose.connect(env.mongoUri);
  await Promise.all([User.deleteMany({}), Incident.deleteMany({})]);

  const demo = await User.create({ name: DEMO.name, email: DEMO.email, passwordHash: await User.hashPassword(DEMO.password) });
  const teammate = await User.create({ name: 'Priya Nair', email: 'priya@incidentdesk.dev', passwordHash: await User.hashPassword(DEMO.password) });

  for (const [i, [title, service, severity, status, description]] of SAMPLES.entries()) {
    const createdAt = new Date(Date.now() - (i + 1) * 3 * 3600 * 1000);
    const timeline = [{ type: 'created', message: `Incident opened with ${severity} severity`, author: demo._id, authorName: demo.name, createdAt }];
    let resolvedAt = null;
    if (status !== 'open') {
      timeline.push({ type: 'status_change', message: 'Status changed from open to investigating', author: teammate._id, authorName: teammate.name, createdAt: new Date(+createdAt + 600000) });
    }
    if (status === 'resolved') {
      resolvedAt = new Date(+createdAt + 90 * 60000);
      timeline.push({ type: 'note', message: 'Root cause identified and fix deployed.', author: teammate._id, authorName: teammate.name, createdAt: new Date(+createdAt + 80 * 60000) });
      timeline.push({ type: 'status_change', message: 'Status changed from investigating to resolved', author: teammate._id, authorName: teammate.name, createdAt: resolvedAt });
    }
    await Incident.collection.insertOne({
      title, description, service, severity, status, resolvedAt,
      timeline: timeline.map((t) => ({ _id: new mongoose.Types.ObjectId(), ...t })),
      createdBy: demo._id, assignee: i % 2 ? teammate._id : demo._id, createdAt, updatedAt: new Date(),
    });
  }

  console.log(`Seeded ${SAMPLES.length} incidents.`);
  console.log(`Login with  ${DEMO.email}  /  ${DEMO.password}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
