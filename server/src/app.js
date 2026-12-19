const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const { notFound, errorHandler } = require('./middleware/error');
const requireAuth = require('./middleware/auth');
const { listUsers } = require('./controllers/auth');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientOrigin }));
app.use(express.json({ limit: '100kb' }));
if (env.nodeEnv !== 'test') app.use(morgan('dev'));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.get('/api/users', requireAuth, listUsers);
app.use('/api/incidents', require('./routes/incidents'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
