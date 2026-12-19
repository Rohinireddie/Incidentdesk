const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

// validate(schema, 'body' | 'query') -> stores the parsed (and defaulted) data on req.valid[source]
const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    return next(ApiError.badRequest('Validation failed', details));
  }
  req.valid = req.valid || {};
  req.valid[source] = result.data;
  next();
};

const validateObjectId = (param = 'id') => (req, _res, next) => {
  if (!mongoose.isValidObjectId(req.params[param])) {
    return next(ApiError.badRequest(`Invalid ${param}`));
  }
  next();
};

module.exports = { validate, validateObjectId };
