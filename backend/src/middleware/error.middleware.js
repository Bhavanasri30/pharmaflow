const logger = require('../utils/logger');
const { errorResponse } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  logger.error(`Unhandled Error: ${err.message}`, err.stack);

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((el) => el.message);
    return errorResponse(res, 'Validation Error', 400, errors);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return errorResponse(res, `Duplicate field value entered: ${field}`, 400);
  }

  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  return errorResponse(res, err.message || 'Internal Server Error', statusCode);
};

const notFoundHandler = (req, res, next) => {
  return errorResponse(res, `Endpoint Not Found: ${req.originalUrl}`, 404);
};

module.exports = {
  errorHandler,
  notFoundHandler
};
