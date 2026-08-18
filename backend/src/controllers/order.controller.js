const orderService = require('../services/order.service');
const { successResponse, errorResponse } = require('../utils/response');

const createOrder = async (req, res) => {
  try {
    const result = await orderService.createOrder(req.body);
    return successResponse(res, result, 'Order created and decision engine executed', 201);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const getOrders = async (req, res) => {
  try {
    const result = await orderService.getOrders(req.query);
    return successResponse(res, result, 'Orders retrieved');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

const getOrderById = async (req, res) => {
  try {
    const result = await orderService.getOrderById(req.params.id);
    return successResponse(res, result, 'Order details retrieved');
  } catch (error) {
    return errorResponse(res, error.message, 404);
  }
};

const overrideOrderAllocation = async (req, res) => {
  try {
    const { batchNumber, notes } = req.body;
    if (!batchNumber) {
      return errorResponse(res, 'batchNumber is required for allocation override', 400);
    }
    const order = await orderService.overrideOrderAllocation(req.params.id, batchNumber, notes);
    return successResponse(res, order, 'Allocation manually overridden');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const dispatchOrder = async (req, res) => {
  try {
    const order = await orderService.dispatchOrder(req.params.id);
    return successResponse(res, order, 'Order dispatched');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  overrideOrderAllocation,
  dispatchOrder
};
