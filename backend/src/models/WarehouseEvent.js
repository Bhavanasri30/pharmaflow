const mongoose = require('mongoose');

const WarehouseEventSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      required: true,
      enum: [
        'ORDER_CREATED',
        'ORDER_PRIORITIZED',
        'STOCK_ALLOCATED',
        'FEFO_SELECTED',
        'PICK_TASK_CREATED',
        'PICK_ITEM_CONFIRMED',
        'PICK_COMPLETED',
        'ITEM_MISSING',
        'ITEM_DAMAGED',
        'STOCK_QUARANTINED',
        'BATCH_RECALLED',
        'LOW_STOCK_DETECTED',
        'REPLENISHMENT_RECOMMENDED',
        'PACKING_DELAY',
        'ORDER_DISPATCHED',
        'COLD_CHAIN_ALERT',
        'BOTTLENECK_DETECTED'
      ],
      index: true
    },
    entityId: {
      type: String,
      required: true
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('WarehouseEvent', WarehouseEventSchema);
