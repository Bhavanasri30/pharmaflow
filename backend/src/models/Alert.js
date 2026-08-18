const mongoose = require('mongoose');

const AlertSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
        'BLOCKED_ORDER',
        'STOCKOUT_RISK',
        'FEFO_EXPIRY_WARN',
        'BATCH_RECALL',
        'COLD_CHAIN_DEVIATION',
        'PACKING_BOTTLENECK',
        'AISLE_CONGESTION',
        'PICKER_EXCEPTION'
      ],
      index: true
    },
    severity: {
      type: String,
      required: true,
      enum: ['INFO', 'WARNING', 'CRITICAL'],
      default: 'WARNING',
      index: true
    },
    title: {
      type: String,
      required: true
    },
    message: {
      type: String,
      required: true
    },
    entityId: {
      type: String,
      default: ''
    },
    actionLabel: {
      type: String,
      default: 'Investigate'
    },
    actionType: {
      type: String,
      default: 'review_order'
    },
    status: {
      type: String,
      required: true,
      enum: ['ACTIVE', 'RESOLVED', 'DISMISSED'],
      default: 'ACTIVE',
      index: true
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    resolutionNotes: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Alert', AlertSchema);
