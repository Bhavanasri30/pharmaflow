const analyticsService = require('../services/analytics.service');
const { successResponse, errorResponse } = require('../utils/response');

const getAnalytics = async (req, res) => {
  try {
    const data = await analyticsService.getWarehouseAnalytics();
    return successResponse(res, data, 'Operational analytics data computed');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

module.exports = {
  getAnalytics
};
