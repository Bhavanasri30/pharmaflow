/**
 * PharmaFlow Replenishment & Reorder Decision Engine
 * Automatically evaluates warehouse stock levels against safety floors and lead times.
 */

const Medicine = require('../models/Medicine');
const Inventory = require('../models/Inventory');
const Decision = require('../models/Decision');
const Alert = require('../models/Alert');
const WarehouseEvent = require('../models/WarehouseEvent');
const { emitDecisionCreated, emitAlertCreated } = require('../socket/socket');
const logger = require('../utils/logger');

const checkLowStockAndRecommend = async (sku) => {
  const medicine = await Medicine.findOne({ sku });
  if (!medicine) return null;

  // Aggregate total available quantity across all bins
  const inventories = await Inventory.find({ sku });
  const totalAvailable = inventories.reduce((sum, inv) => sum + (inv.availableQuantity || 0), 0);

  if (totalAvailable <= medicine.reorderPoint) {
    const recommendedQuantity = Math.max(
      medicine.targetStock - totalAvailable,
      medicine.safetyStock * 2
    );

    const isCritical = totalAvailable <= medicine.safetyStock;

    // 1. Create Decision
    const decision = await Decision.create({
      decisionType: 'REORDER_RECOMMENDATION',
      entityType: 'MEDICINE',
      entityId: medicine.sku,
      title: `Replenishment Drafted for ${medicine.name}`,
      what: `Recommended purchase order of +${recommendedQuantity} ${medicine.unit}`,
      why: `Current stock (${totalAvailable} ${medicine.unit}) fell below safety reorder threshold (${medicine.reorderPoint} ${medicine.unit}).`,
      impact: `Pre-empts hospital backorders with 36-hour vendor delivery window.`,
      badge: 'AUTO-REORDER PROPOSAL',
      automatic: true
    });

    // 2. Create Alert
    const alert = await Alert.create({
      type: 'STOCKOUT_RISK',
      severity: isCritical ? 'CRITICAL' : 'WARNING',
      title: `Low Stock: ${medicine.name} (${medicine.sku})`,
      message: `Available inventory is ${totalAvailable} ${medicine.unit} (Safety Floor: ${medicine.safetyStock} ${medicine.unit}).`,
      entityId: medicine.sku,
      actionLabel: `Approve PO (+${recommendedQuantity})`,
      actionType: 'view_stock'
    });

    // 3. Log Event
    await WarehouseEvent.create({
      eventType: 'LOW_STOCK_DETECTED',
      entityId: medicine.sku,
      payload: {
        totalAvailable,
        reorderPoint: medicine.reorderPoint,
        recommendedQuantity
      }
    });

    emitDecisionCreated(decision);
    emitAlertCreated(alert);

    return {
      sku: medicine.sku,
      name: medicine.name,
      totalAvailable,
      safetyStock: medicine.safetyStock,
      reorderPoint: medicine.reorderPoint,
      recommendedQuantity,
      decision,
      alert
    };
  }

  return null;
};

module.exports = {
  checkLowStockAndRecommend
};
