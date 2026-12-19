const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const toJSON = require('./toJSON');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true, toJSON }
);

userSchema.statics.hashPassword = (plain) => bcrypt.hash(plain, env.bcryptRounds);
userSchema.methods.verifyPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};
userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email };
};

module.exports = mongoose.model('User', userSchema);
