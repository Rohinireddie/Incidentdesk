// Test database helper.
// Default: an in-memory MongoDB (mongodb-memory-server, downloaded once on first run).
// Alternative: set TEST_MONGODB_URI to use an existing MongoDB instead.
const mongoose = require('mongoose');

let mem;

async function connect() {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mem = await MongoMemoryServer.create();
    uri = mem.getUri();
  }
  await mongoose.connect(uri, { dbName: `incidentdesk_test_${process.pid}` });
}

async function clear() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

async function disconnect() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mem) await mem.stop();
}

module.exports = { connect, clear, disconnect };
