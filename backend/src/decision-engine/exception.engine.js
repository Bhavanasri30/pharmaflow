/**
 * PharmaFlow Picker Exception Decision Engine
 * Autonomously resolves missing and damaged inventory events during pick waves.
 */

const PickerTask = require('../models/PickerTask');
const Inventory = require('../models/Inventory');
const Batch = require('../models/Batch');
const Order = require('../models/Order');
const Decision = require('../models/Decision');
const Alert = require('../models/Alert');
const WarehouseEvent = require('../models/WarehouseEvent');
const { optimizePickerRoute } = require('./routing.engine');
const {
  emitDecisionCreated,
  emitAlertCreated,
  emitPickerTaskUpdated,
  emitOrderUpdated,
  emitInventoryUpdated
} = require('../socket/socket');
const logger = require('../utils/logger');

const handleMissingItem = async (taskId, itemId) => {
  const task = await PickerTask.findOne({ taskId });
  if (!task) throw new Error(`Picker Task ${taskId} not found`);

  const item = task.items.id(itemId) || task.items.find((i) => i._id.toString() === itemId || i.sku === itemId);
  if (!item) throw new Error(`Item ${itemId} not found in Picker Task`);

  const originalBin = item.bin;
  const originalBatch = item.batchNumber;

  // Search adjacent valid inventory bins for this SKU
  const alternativeInventory = await Inventory.findOne({
    sku: item.sku,
    availableQuantity: { $gte: item.quantity },
    bin: { $ne: originalBin }
  });

  const alternativeBatch = alternativeInventory
    ? await Batch.findOne({
        batchNumber: alternativeInventory.batchNumber,
        status: 'AVAILABLE',
        'recallStatus.isRecalled': false
      })
    : null;

  if (alternativeInventory && alternativeBatch) {
    // Found alternate valid stock!
    const replacementBin = `${alternativeInventory.aisle} • ${alternativeInventory.bin}`;
    const replacementBatch = alternativeBatch.batchNumber;

    // Update item exception details
    item.exception = {
      reported: true,
      type: 'MISSING',
      originalBin,
      replacementBin,
      replacementBatch,
      reportedAt: new Date(),
      resolved: true
    };

    item.bin = alternativeInventory.bin;
    item.aisle = alternativeInventory.aisle;
    item.batchNumber = replacementBatch;

    // Recalculate route
    const { route, estimatedDistance, estimatedTime } = optimizePickerRoute(task.items);
    task.route = route;
    task.estimatedDistance = estimatedDistance;
    task.estimatedTime = estimatedTime;
    await task.save();

    // Log Autonomous Decision
    const decision = await Decision.create({
      decisionType: 'ALTERNATIVE_REROUTE',
      entityType: 'PICKER_TASK',
      entityId: task.taskId,
      title: `Alternative Stock Located for ${item.medicineName}`,
      what: `Rerouted picker from ${originalBin} to ${replacementBin} (Batch ${replacementBatch})`,
      why: `Item was flagged missing in ${originalBin}. Adjacent reserve bin had ${alternativeInventory.availableQuantity} units verified.`,
      impact: `Prevented order cancellation and recovered SLA fulfillment (+${Math.round(estimatedDistance)}m route adjustment).`,
      badge: 'AUTONOMOUS REROUTE',
      automatic: true
    });

    // Record Event
    await WarehouseEvent.create({
      eventType: 'ITEM_MISSING',
      entityId: task.taskId,
      payload: {
        originalBin,
        replacementBin,
        sku: item.sku
      }
    });

    emitDecisionCreated(decision);
    emitPickerTaskUpdated(task);

    return {
      resolved: true,
      alternativeFound: true,
      alternativeBin: replacementBin,
      alternativeBatch: replacementBatch,
      availableQuantity: alternativeInventory.availableQuantity,
      task
    };
  } else {
    // No alternative stock found
    item.exception = {
      reported: true,
      type: 'MISSING',
      originalBin,
      reportedAt: new Date(),
      resolved: false
    };
    await task.save();

    const alert = await Alert.create({
      type: 'PICKER_EXCEPTION',
      severity: 'CRITICAL',
      title: `Item Missing - No Alternative: ${item.medicineName}`,
      message: `Picker reported missing item in ${originalBin} for Order ${task.orderId}. No alternative inventory available.`,
      entityId: task.orderId,
      actionLabel: 'Review Order Shortage',
      actionType: 'review_order'
    });

    emitAlertCreated(alert);
    emitPickerTaskUpdated(task);

    return {
      resolved: false,
      alternativeFound: false,
      message: 'No alternative stock available. Manager escalated.',
      task
    };
  }
};

const handleDamagedItem = async (taskId, itemId) => {
  const task = await PickerTask.findOne({ taskId });
  if (!task) throw new Error(`Picker Task ${taskId} not found`);

  const item = task.items.id(itemId) || task.items.find((i) => i._id.toString() === itemId || i.sku === itemId);
  if (!item) throw new Error(`Item ${itemId} not found in Picker Task`);

  const originalBin = item.bin;
  const originalBatch = item.batchNumber;

  // 1. Move damaged units in inventory to quarantinedQuantity atomically
  await Inventory.findOneAndUpdate(
    { sku: item.sku, batchNumber: originalBatch, bin: originalBin },
    {
      $inc: {
        allocatedQuantity: -item.quantity,
        quarantinedQuantity: item.quantity
      }
    }
  );

  // 2. Quarantine the batch if severe or create event
  await WarehouseEvent.create({
    eventType: 'ITEM_DAMAGED',
    entityId: task.taskId,
    payload: {
      sku: item.sku,
      batchNumber: originalBatch,
      bin: originalBin,
      quantity: item.quantity
    }
  });

  // 3. Search alternative clean stock
  const alternativeInventory = await Inventory.findOne({
    sku: item.sku,
    availableQuantity: { $gte: item.quantity },
    bin: { $ne: originalBin }
  });

  if (alternativeInventory) {
    const replacementBin = `${alternativeInventory.aisle} • ${alternativeInventory.bin}`;
    const replacementBatch = alternativeInventory.batchNumber;

    item.exception = {
      reported: true,
      type: 'DAMAGED',
      originalBin,
      replacementBin,
      replacementBatch,
      reportedAt: new Date(),
      resolved: true
    };

    item.bin = alternativeInventory.bin;
    item.aisle = alternativeInventory.aisle;
    item.batchNumber = replacementBatch;

    const { route, estimatedDistance, estimatedTime } = optimizePickerRoute(task.items);
    task.route = route;
    task.estimatedDistance = estimatedDistance;
    task.estimatedTime = estimatedTime;
    await task.save();

    const decision = await Decision.create({
      decisionType: 'STOCK_QUARANTINE',
      entityType: 'INVENTORY',
      entityId: `${originalBin}-${originalBatch}`,
      title: `Damaged Stock Quarantined & Replaced: ${item.medicineName}`,
      what: `Quarantined ${item.quantity} damaged units in ${originalBin}. Auto-rerouted picker to ${replacementBin}.`,
      why: `Damaged vial packaging reported during pick wave. Safety protocol locked damaged stock from distribution.`,
      impact: `Zero compromised vials dispatched to hospital. Clean replacement secured.`,
      badge: 'SAFETY QUARANTINE',
      automatic: true
    });

    emitDecisionCreated(decision);
    emitPickerTaskUpdated(task);

    return {
      resolved: true,
      quarantined: true,
      alternativeBin: replacementBin,
      alternativeBatch: replacementBatch,
      availableQuantity: alternativeInventory.availableQuantity,
      task
    };
  } else {
    item.exception = {
      reported: true,
      type: 'DAMAGED',
      originalBin,
      reportedAt: new Date(),
      resolved: false
    };
    await task.save();

    const alert = await Alert.create({
      type: 'STOCKOUT_RISK',
      severity: 'CRITICAL',
      title: `Damaged Stock Quarantined - Zero Reserves: ${item.medicineName}`,
      message: `${item.quantity} units in ${originalBin} quarantined. No alternate stock available for Order ${task.orderId}.`,
      entityId: task.orderId,
      actionLabel: 'Emergency Restock',
      actionType: 'view_stock'
    });

    emitAlertCreated(alert);
    emitPickerTaskUpdated(task);

    return {
      resolved: false,
      quarantined: true,
      alternativeFound: false,
      task
    };
  }
};

module.exports = {
  handleMissingItem,
  handleDamagedItem
};
