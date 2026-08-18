/**
 * PharmaFlow Picker Service
 * Manages handheld picker tasks, step progress, confirmation scans, and exception handling.
 */

const PickerTask = require('../models/PickerTask');
const Order = require('../models/Order');
const Inventory = require('../models/Inventory');
const WarehouseEvent = require('../models/WarehouseEvent');
const { handleMissingItem, handleDamagedItem } = require('../decision-engine/exception.engine');
const { emitPickerTaskUpdated, emitOrderUpdated } = require('../socket/socket');

const getPickerTasks = async (query = {}) => {
  const { status = 'ASSIGNED' } = query;
  const filter = status === 'all' ? {} : { status };
  const tasks = await PickerTask.find(filter).sort({ createdAt: -1 });
  return tasks;
};

const getPickerTaskById = async (taskId) => {
  const task = await PickerTask.findOne({ taskId });
  if (!task) throw new Error(`Picker Task ${taskId} not found`);
  return task;
};

const confirmPick = async (taskId, itemId) => {
  const task = await PickerTask.findOne({ taskId });
  if (!task) throw new Error(`Picker Task ${taskId} not found`);

  const item = task.items.id(itemId) || task.items.find((i) => i._id.toString() === itemId || i.sku === itemId);
  if (!item) throw new Error(`Item ${itemId} not found in task`);

  if (!item.completed) {
    item.completed = true;
    item.pickedAt = new Date();

    // Deduct allocatedQuantity from inventory (item has now been physically picked)
    await Inventory.findOneAndUpdate(
      { sku: item.sku, batchNumber: item.batchNumber, bin: item.bin },
      { $inc: { allocatedQuantity: -item.quantity } }
    );

    // Advance step index
    const nextIncompleteIndex = task.items.findIndex((i) => !i.completed);
    task.currentStepIndex = nextIncompleteIndex === -1 ? task.items.length : nextIncompleteIndex;

    // Check if entire task is completed
    const allCompleted = task.items.every((i) => i.completed);
    if (allCompleted) {
      task.status = 'COMPLETED';
      task.completedAt = new Date();

      // Update Order to PACKING
      const order = await Order.findOne({ orderId: task.orderId });
      if (order) {
        order.status = 'PACKING';
        await order.save();
        emitOrderUpdated(order);
      }

      await WarehouseEvent.create({
        eventType: 'PICK_COMPLETED',
        entityId: task.taskId,
        payload: { orderId: task.orderId, completedAt: task.completedAt }
      });
    } else {
      task.status = 'IN_PROGRESS';
      await WarehouseEvent.create({
        eventType: 'PICK_ITEM_CONFIRMED',
        entityId: task.taskId,
        payload: { sku: item.sku, bin: item.bin, quantity: item.quantity }
      });
    }

    await task.save();
    emitPickerTaskUpdated(task);
  }

  return task;
};

const reportMissingItem = async (taskId, itemId) => {
  return await handleMissingItem(taskId, itemId);
};

const reportDamagedItem = async (taskId, itemId) => {
  return await handleDamagedItem(taskId, itemId);
};

module.exports = {
  getPickerTasks,
  getPickerTaskById,
  confirmPick,
  reportMissingItem,
  reportDamagedItem
};
