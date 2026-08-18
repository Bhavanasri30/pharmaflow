/**
 * PharmaFlow Allocation Decision Engine
 * Orchestrates multi-item stock check, FEFO allocation, atomic inventory reservations,
 * and automated decision logging.
 */

const Inventory = require('../models/Inventory');
const Batch = require('../models/Batch');
const Decision = require('../models/Decision');
const Alert = require('../models/Alert');
const WarehouseEvent = require('../models/WarehouseEvent');
const { selectFefoBatches } = require('./fefo.engine');
const { emitDecisionCreated, emitAlertCreated, emitInventoryUpdated } = require('../socket/socket');
const logger = require('../utils/logger');

const allocateOrderStock = async (order) => {
  const allocationResults = [];
  let fullyAllocated = true;
  const decisionsToLog = [];
  const alertsToLog = [];

  for (const item of order.items) {
    const fefoResult = await selectFefoBatches(item.sku, item.requestedQuantity);

    if (!fefoResult.success || fefoResult.shortage > 0) {
      fullyAllocated = false;
    }

    if (fefoResult.allocatedBatches.length > 0) {
      // Primary allocated batch
      const primary = fefoResult.allocatedBatches[0];
      item.allocatedQuantity = fefoResult.allocatedQuantity;
      item.batchNumber = primary.batchNumber;
      item.binLocation = `${primary.aisle} • ${primary.bin}`;
      item.expiryDate = primary.expiryDate;
      item.status = fefoResult.shortage > 0 ? 'PARTIAL' : 'ALLOCATED';

      // Reserve stock in database atomically
      for (const alloc of fefoResult.allocatedBatches) {
        await Inventory.findOneAndUpdate(
          {
            sku: item.sku,
            batchNumber: alloc.batchNumber,
            bin: alloc.bin,
            availableQuantity: { $gte: alloc.quantity }
          },
          {
            $inc: {
              availableQuantity: -alloc.quantity,
              allocatedQuantity: alloc.quantity
            }
          }
        );

        // Also update Batch record
        await Batch.findOneAndUpdate(
          { batchNumber: alloc.batchNumber },
          { $inc: { quantity: -alloc.quantity } }
        );

        emitInventoryUpdated({
          sku: item.sku,
          batchNumber: alloc.batchNumber,
          bin: alloc.bin,
          deducted: alloc.quantity
        });
      }

      // Record FEFO Allocation Decision
      const decisionData = {
        decisionType: 'FEFO_ALLOCATION',
        entityType: 'ORDER',
        entityId: order.orderId,
        title: `Auto-Allocated ${item.medicineName}`,
        what: `Allocated ${fefoResult.allocatedQuantity} ${item.unit} from Batch ${primary.batchNumber} (${primary.bin})`,
        why: `Earliest valid expiring batch (${primary.daysUntilExpiry} days remaining). Optimal FEFO selection.`,
        impact: `Dispensed nearest-to-expiry stock first, eliminating spoilage risk for ${item.medicineName}.`,
        badge: 'FEFO AUTO-ALLOCATED',
        automatic: true
      };

      const decision = await Decision.create(decisionData);
      decisionsToLog.push(decision);
      emitDecisionCreated(decision);
      logger.decision(decision.what, decision.why, decision.impact);
    } else {
      item.status = 'SHORTAGE';
      item.allocatedQuantity = 0;

      // Create Shortage Alert
      const alertData = {
        type: 'STOCKOUT_RISK',
        severity: order.priorityLevel === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
        title: `Stock Shortage: ${item.medicineName}`,
        message: `Order ${order.orderId} requested ${item.requestedQuantity} ${item.unit}, but 0 available in warehouse.`,
        entityId: order.orderId,
        actionLabel: 'Trigger Replenishment',
        actionType: 'view_stock',
        status: 'ACTIVE'
      };

      const alert = await Alert.create(alertData);
      alertsToLog.push(alert);
      emitAlertCreated(alert);
    }

    allocationResults.push({
      sku: item.sku,
      allocatedQuantity: item.allocatedQuantity,
      shortage: Math.max(0, item.requestedQuantity - item.allocatedQuantity)
    });
  }

  // Update order status
  order.allocationStatus = fullyAllocated ? 'FULLY_ALLOCATED' : 'PARTIALLY_ALLOCATED';
  order.status = fullyAllocated ? 'ALLOCATED' : 'BLOCKED';

  // PharmaFlow Recommendation details
  order.recommendation = {
    action: fullyAllocated
      ? `Allocated ${order.items.reduce((s, i) => s + i.allocatedQuantity, 0)} units using FEFO stock rotation`
      : `Stock shortage detected. Allocated partial available stock; recommend supplier reorder.`,
    reasons: [
      `Hospital SLA compliance prioritized`,
      `FEFO batches automatically selected from optimal pick zones`,
      `Zero manual manager intervention required`
    ],
    suggestedBatches: order.items.map((i) => ({
      sku: i.sku,
      batchNumber: i.batchNumber || 'PENDING',
      bin: i.binLocation || 'PENDING',
      quantity: i.allocatedQuantity,
      expiryDays: i.expiryDate ? Math.ceil((new Date(i.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)) : 0
    }))
  };

  await order.save();

  // Log Warehouse Event
  await WarehouseEvent.create({
    eventType: 'STOCK_ALLOCATED',
    entityId: order.orderId,
    payload: {
      fullyAllocated,
      items: allocationResults
    }
  });

  return {
    fullyAllocated,
    allocationResults,
    decisions: decisionsToLog,
    alerts: alertsToLog
  };
};

module.exports = {
  allocateOrderStock
};
