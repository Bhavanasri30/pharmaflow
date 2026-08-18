const pickerService = require('../services/picker.service');
const { successResponse, errorResponse } = require('../utils/response');

const getPickerTasks = async (req, res) => {
  try {
    const tasks = await pickerService.getPickerTasks(req.query);
    return successResponse(res, tasks, 'Picker tasks retrieved');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

const getPickerTaskById = async (req, res) => {
  try {
    const task = await pickerService.getPickerTaskById(req.params.id);
    return successResponse(res, task, 'Picker task retrieved');
  } catch (error) {
    return errorResponse(res, error.message, 404);
  }
};

const confirmPick = async (req, res) => {
  try {
    const { itemId } = req.body;
    if (!itemId) {
      return errorResponse(res, 'itemId is required', 400);
    }
    const task = await pickerService.confirmPick(req.params.id, itemId);
    return successResponse(res, task, 'Pick confirmed & inventory updated');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const reportMissing = async (req, res) => {
  try {
    const { itemId } = req.body;
    if (!itemId) {
      return errorResponse(res, 'itemId is required', 400);
    }
    const result = await pickerService.reportMissingItem(req.params.id, itemId);
    return successResponse(res, result, 'Missing item reported & exception engine executed');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const reportDamaged = async (req, res) => {
  try {
    const { itemId } = req.body;
    if (!itemId) {
      return errorResponse(res, 'itemId is required', 400);
    }
    const result = await pickerService.reportDamagedItem(req.params.id, itemId);
    return successResponse(res, result, 'Damaged item reported, quarantined & replacement found');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

module.exports = {
  getPickerTasks,
  getPickerTaskById,
  confirmPick,
  reportMissing,
  reportDamaged
};
