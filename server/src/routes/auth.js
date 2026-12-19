const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const c = require('../controllers/auth');
const requireAuth = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const v = require('../validators/auth');
const env = require('../config/env');

// Slow down brute-force attempts on login/register (disabled in tests).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: { error: { message: 'Too many attempts, try again later' } },
});

router.post('/register', authLimiter, validate(v.register), c.register);
router.post('/login', authLimiter, validate(v.login), c.login);
router.get('/me', requireAuth, c.me);

module.exports = router;
