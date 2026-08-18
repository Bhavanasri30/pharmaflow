const { errorResponse } = require('../utils/response');

const validateOrderCreation = (req, res, next) => {
  const { items } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return errorResponse(res, 'Order must contain an items array with at least one item', 400);
  }

  for (const item of items) {
    if (!item.sku) {
      return errorResponse(res, 'Each item must specify a sku', 400);
    }
  }

  next();
};

module.exports = {
  validateOrderCreation
};
