const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/token');

exports.register = async (req, res) => {
  const { name, email, password } = req.valid.body;
  if (await User.exists({ email })) throw ApiError.conflict('Email is already registered');
  const user = await User.create({ name, email, passwordHash: await User.hashPassword(password) });
  res.status(201).json({ token: signToken(user._id), user: user.toPublic() });
};

exports.login = async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for unknown email and wrong password: do not reveal which accounts exist.
  if (!user || !(await user.verifyPassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  res.json({ token: signToken(user._id), user: user.toPublic() });
};

exports.me = (req, res) => res.json({ user: req.user.toPublic() });

exports.listUsers = async (_req, res) => {
  const users = await User.find().select('name email').sort('name');
  res.json({ users: users.map((u) => u.toPublic()) });
};
