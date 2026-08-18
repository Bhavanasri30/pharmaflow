/**
 * PharmaFlow FEFO (First Expired, First Out) Decision Engine
 * Automatically filters and sorts valid batches, selecting the earliest valid expiry date
 * to minimize write-offs and enforce pharmaceutical compliance.
 */

const Batch = require('../models/Batch');
const Inventory = require('../models/Inventory');

const selectFefoBatches = async (sku, requiredQty) => {
  const now = new Date();

  // Find all batches for this SKU that are AVAILABLE, not recalled, and not expired
  const validBatches = await Batch.find({
    sku,
    status: 'AVAILABLE',
    'recallStatus.isRecalled': false,
    expiryDate: { $gt: now },
    quantity: { $gt: 0 }
  }).sort({ expiryDate: 1 }); // Ascending: Earliest expiry first

  if (!validBatches || validBatches.length === 0) {
    return {
      success: false,
      allocatedBatches: [],
      allocatedQuantity: 0,
      shortage: requiredQty,
      reason: `No valid available batches found for SKU ${sku}`
    };
  }

  let remainingQtyToAllocate = requiredQty;
  const allocations = [];

  for (const batch of validBatches) {
    if (remainingQtyToAllocate <= 0) break;

    // Find the inventory bin location for this batch
    const inventoryRecord = await Inventory.findOne({
      sku,
      batchNumber: batch.batchNumber,
      availableQuantity: { $gt: 0 }
    });

    const availableInBatch = Math.min(batch.quantity, inventoryRecord ? inventoryRecord.availableQuantity : batch.quantity);
    if (availableInBatch <= 0) continue;

    const takeQty = Math.min(remainingQtyToAllocate, availableInBatch);
    const daysUntilExpiry = Math.ceil((new Date(batch.expiryDate) - now) / (1000 * 60 * 60 * 24));

    allocations.push({
      batchNumber: batch.batchNumber,
      quantity: takeQty,
      expiryDate: batch.expiryDate,
      daysUntilExpiry,
      bin: inventoryRecord ? inventoryRecord.bin : 'B04',
      aisle: inventoryRecord ? inventoryRecord.aisle : 'B'
    });

    remainingQtyToAllocate -= takeQty;
  }

  const totalAllocated = allocations.reduce((sum, a) => sum + a.quantity, 0);
  const shortage = Math.max(0, requiredQty - totalAllocated);

  return {
    success: totalAllocated > 0,
    isFullyAllocated: shortage === 0,
    allocatedBatches: allocations,
    allocatedQuantity: totalAllocated,
    shortage,
    decisionReason: `FEFO selected ${allocations.length} earliest-expiring valid batch(es) to prevent waste`
  };
};

module.exports = {
  selectFefoBatches
};
