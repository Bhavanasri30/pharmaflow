const inventoryService = require('../services/inventory.service');
const { successResponse, errorResponse } = require('../utils/response');

const getInventory = async (req, res) => {
  try {
    const summary = await inventoryService.getInventorySummary(req.query);
    return successResponse(res, summary, 'Inventory summary fetched');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

const getInventoryBySku = async (req, res) => {
  try {
    const result = await inventoryService.getInventoryBySku(req.params.sku);
    return successResponse(res, result, 'SKU inventory details retrieved');
  } catch (error) {
    return errorResponse(res, error.message, 404);
  }
};

const quarantineBatch = async (req, res) => {
  try {
    const { batchNumber, reason } = req.body;
    if (!batchNumber) {
      return errorResponse(res, 'batchNumber is required', 400);
    }
    const result = await inventoryService.quarantineBatch(batchNumber, reason);
    return successResponse(res, result, `Batch ${batchNumber} quarantined`);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const releaseBatch = async (req, res) => {
  try {
    const { batchNumber } = req.body;
    if (!batchNumber) {
      return errorResponse(res, 'batchNumber is required', 400);
    }
    const result = await inventoryService.releaseBatch(batchNumber);
    return successResponse(res, result, `Batch ${batchNumber} released`);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const reorderStock = async (req, res) => {
  try {
    const { sku, quantity } = req.body;
    if (!sku) {
      return errorResponse(res, 'sku is required', 400);
    }
    const result = await inventoryService.reorderStock(sku, quantity);
    return successResponse(res, result, `Reorder for ${sku} processed`);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const updateTemperature = async (req, res) => {
  try {
    const { bin, temperature } = req.body;
    if (!bin || temperature === undefined) {
      return errorResponse(res, 'bin and temperature are required', 400);
    }
    const result = await inventoryService.updateBinTemperature(bin, Number(temperature));
    return successResponse(res, result, 'Telemetry updated');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

module.exports = {
  getInventory,
  getInventoryBySku,
  quarantineBatch,
  releaseBatch,
  reorderStock,
  updateTemperature
};
