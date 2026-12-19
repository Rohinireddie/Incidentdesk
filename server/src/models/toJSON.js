// Shared JSON shape: expose `id` instead of `_id`, hide internals.
module.exports = {
  versionKey: false,
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.passwordHash;
    return ret;
  },
};
