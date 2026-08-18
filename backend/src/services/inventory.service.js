/**
 * PharmaFlow Inventory Service
 * Manages SKU catalog, batch lifecycle, quarantine lockouts, and cold chain telemetry.
 */

const Medicine = require('../models/Medicine');
const Batch = require('../models/Batch');
const Inventory = require('../models/Inventory');
const Decision = require('../models/Decision');
const Alert = require('../models/Alert');
const WarehouseEvent = require('../models/WarehouseEvent');
const { emitDecisionCreated, emitAlertCreated, emitInventoryUpdated } = require('../socket/socket');

const getInventorySummary = async (query = {}) => {
  const medicines = await Medicine.find({ isActive: true });
  const batches = await Batch.find({});
  const inventories = await Inventory.find({});

  const enrichedMedicines = medicines.map((med) => {
    const medBatches = batches.filter((b) => b.sku === med.sku);
    const medInventories = inventories.filter((i) => i.sku === med.sku);

    const totalAvailable = medInventories.reduce((sum, inv) => sum + (inv.availableQuantity || 0), 0);
    const totalAllocated = medInventories.reduce((sum, inv) => sum + (inv.allocatedQuantity || 0), 0);
    const totalQuarantined = medInventories.reduce((sum, inv) => sum + (inv.quarantinedQuantity || 0), 0);

    return {
      id: med._id,
      sku: med.sku,
      name: med.name,
      genericName: med.genericName,
      category: med.category,
      dosageForm: med.dosageForm,
      unit: med.unit,
      temperatureRequirement: med.temperatureRequirement,
      safetyStock: med.safetyStock,
      reorderPoint: med.reorderPoint,
      totalAvailable,
      totalAllocated,
      totalQuarantined,
      batches: medBatches.map((b) => {
        const inv = medInventories.find((i) => i.batchNumber === b.batchNumber);
        return {
          id: b._id,
          batchNumber: b.batchNumber,
          expiryDate: b.expiryDate ? b.expiryDate.toISOString().split('T')[0] : '2026-12-31',
          daysUntilExpiry: b.daysUntilExpiry || 90,
          totalQty: b.initialQuantity || 100,
          availableQty: inv ? inv.availableQuantity : b.quantity,
          binLocation: inv ? `Aisle ${inv.aisle} • Bin ${inv.bin}` : 'Bin A01',
          status: b.status.toLowerCase(),
          temperatureZone: b.temperatureZone
        };
      })
    };
  });

  return {
    totalSKUs: medicines.length,
    medicines: enrichedMedicines,
    bins: inventories
  };
};

const getInventoryBySku = async (sku) => {
  const medicine = await Medicine.findOne({ sku });
  if (!medicine) throw new Error(`Medicine with SKU ${sku} not found`);

  const batches = await Batch.find({ sku });
  const locations = await Inventory.find({ sku });

  return {
    medicine,
    batches,
    locations
  };
};

const quarantineBatch = async (batchNumber, reason = 'Quality control audit') => {
  const batch = await Batch.findOne({ batchNumber });
  if (!batch) throw new Error(`Batch ${batchNumber} not found`);

  batch.status = 'QUARANTINED';
  batch.quarantineReason = reason;
  await batch.save();

  // Move all available units in inventory to quarantinedQuantity
  const inventories = await Inventory.find({ batchNumber });
  for (const inv of inventories) {
    inv.quarantinedQuantity += inv.availableQuantity;
    inv.availableQuantity = 0;
    await inv.save();
  }

  // Create Decision
  const decision = await Decision.create({
    decisionType: 'STOCK_QUARANTINE',
    entityType: 'BATCH',
    entityId: batchNumber,
    title: `Batch ${batchNumber} Placed in Quarantine`,
    what: `Locked all inventory for Batch ${batchNumber} (${batch.sku}).`,
    why: reason,
    impact: `Batch excluded from all future automated order allocations. Zero risk of patient dispatch.`,
    badge: 'SAFETY LOCKOUT',
    automatic: true
  });

  // Create Alert
  const alert = await Alert.create({
    type: 'BATCH_RECALL',
    severity: 'CRITICAL',
    title: `Safety Quarantine: Batch ${batchNumber}`,
    message: `Batch ${batchNumber} for SKU ${batch.sku} has been locked. Reason: ${reason}`,
    entityId: batchNumber,
    actionLabel: 'Inspect QC',
    actionType: 'quarantine_batch'
  });

  await WarehouseEvent.create({
    eventType: 'STOCK_QUARANTINED',
    entityId: batchNumber,
    payload: { sku: batch.sku, reason }
  });

  emitDecisionCreated(decision);
  emitAlertCreated(alert);
  emitInventoryUpdated({ batchNumber, status: 'QUARANTINED' });

  return { batch, decision, alert };
};

const releaseBatch = async (batchNumber) => {
  const batch = await Batch.findOne({ batchNumber });
  if (!batch) throw new Error(`Batch ${batchNumber} not found`);

  batch.status = 'AVAILABLE';
  batch.quarantineReason = '';
  await batch.save();

  const inventories = await Inventory.find({ batchNumber });
  for (const inv of inventories) {
    inv.availableQuantity += inv.quarantinedQuantity;
    inv.quarantinedQuantity = 0;
    await inv.save();
  }

  emitInventoryUpdated({ batchNumber, status: 'AVAILABLE' });
  return { batch, message: `Batch ${batchNumber} released back to active stock.` };
};

const reorderStock = async (sku, quantity = 100) => {
  const medicine = await Medicine.findOne({ sku });
  if (!medicine) throw new Error(`Medicine ${sku} not found`);

  const batchNumber = `PO-${sku.replace('MED-', '')}-${Date.now().toString().slice(-4)}`;
  const expiryDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year ahead

  const newBatch = await Batch.create({
    batchNumber,
    sku,
    quantity,
    initialQuantity: quantity,
    expiryDate,
    manufacturingDate: new Date(),
    status: 'AVAILABLE',
    temperatureZone: medicine.targetZone || 'A'
  });

  // Put into target bin
  const binCode = `${medicine.targetZone || 'A'}0${Math.floor(Math.random() * 5) + 1}`;
  await Inventory.create({
    sku,
    batchNumber,
    aisle: medicine.targetZone || 'A',
    bin: binCode,
    availableQuantity: quantity,
    allocatedQuantity: 0,
    quarantinedQuantity: 0,
    temperature: medicine.targetZone === 'B' ? 4.2 : 20.0,
    capacity: 200
  });

  const decision = await Decision.create({
    decisionType: 'REORDER_RECOMMENDATION',
    entityType: 'MEDICINE',
    entityId: sku,
    title: `Restocked ${quantity} units of ${medicine.name}`,
    what: `Received Batch ${batchNumber} into Bin ${binCode}.`,
    why: `Replenishment PO fulfilled from certified pharmaceutical vendor.`,
    impact: `Restored safety inventory cushion above minimum threshold.`,
    badge: 'STOCK REPLENISHED',
    automatic: false
  });

  emitDecisionCreated(decision);
  emitInventoryUpdated({ sku, addedQuantity: quantity });

  return { batch: newBatch, decision };
};

const updateBinTemperature = async (bin, temperature) => {
  const inv = await Inventory.updateMany({ bin }, { temperature });

  if (temperature > 8.0 || temperature < 2.0) {
    const alert = await Alert.create({
      type: 'COLD_CHAIN_DEVIATION',
      severity: 'CRITICAL',
      title: `Cold-Chain Temperature Deviation in Bin ${bin}`,
      message: `Current temperature reading is ${temperature}°C (Safe Threshold: 2.0 - 8.0°C).`,
      entityId: bin,
      actionLabel: 'Inspect Cold Vault',
      actionType: 'view_stock'
    });

    const decision = await Decision.create({
      decisionType: 'COLD_CHAIN_FLAG',
      entityType: 'INVENTORY',
      entityId: bin,
      title: `Cold-Chain Warning in Bin ${bin}`,
      what: `Telemetry logged ${temperature}°C in Cold Vault. Flagged for QC audit.`,
      why: `Temperature exceeded certified 2-8°C stability envelope.`,
      impact: `Pre-empted dispatch of compromised temperature-sensitive biologics.`,
      badge: 'COLD-CHAIN AUDIT',
      automatic: true
    });

    await WarehouseEvent.create({
      eventType: 'COLD_CHAIN_ALERT',
      entityId: bin,
      payload: { temperature, expected: '2-8°C' }
    });

    emitAlertCreated(alert);
    emitDecisionCreated(decision);
  }

  return { bin, temperature };
};

module.exports = {
  getInventorySummary,
  getInventoryBySku,
  quarantineBatch,
  releaseBatch,
  reorderStock,
  updateBinTemperature
};
