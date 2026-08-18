const mongoose = require('mongoose');

const InventorySchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      ref: 'Medicine',
      index: true
    },
    batchNumber: {
      type: String,
      required: true,
      ref: 'Batch',
      index: true
    },
    aisle: {
      type: String,
      required: true,
      enum: ['A', 'B', 'C', 'D'],
      index: true
    },
    bin: {
      type: String,
      required: true,
      uppercase: true,
      index: true
    },
    coordinates: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      z: { type: Number, default: 1 }
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    allocatedQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    quarantinedQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    temperature: {
      type: Number,
      default: 20.0
    },
    capacity: {
      type: Number,
      required: true,
      default: 200
    },
    zoneDescription: {
      type: String,
      default: 'Fast Pick'
    }
  },
  {
    timestamps: true
  }
);

// Compound index on bin and batch
InventorySchema.index({ bin: 1, batchNumber: 1 });

module.exports = mongoose.model('Inventory', InventorySchema);
