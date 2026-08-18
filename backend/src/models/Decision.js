const mongoose = require('mongoose');

const DecisionSchema = new mongoose.Schema(
  {
    decisionType: {
      type: String,
      required: true,
      enum: [
        'PRIORITY_BOOST',
        'FEFO_ALLOCATION',
        'STOCK_ALLOCATED',
        'ROUTE_OPTIMIZATION',
        'ALTERNATIVE_REROUTE',
        'STOCK_QUARANTINE',
        'RECALL_LOCKOUT',
        'REORDER_RECOMMENDATION',
        'BOTTLENECK_REDIRECT',
        'COLD_CHAIN_FLAG'
      ],
      index: true
    },
    entityType: {
      type: String,
      required: true,
      enum: ['ORDER', 'BATCH', 'MEDICINE', 'INVENTORY', 'PICKER_TASK', 'STATION', 'AISLE']
    },
    entityId: {
      type: String,
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true
    },
    what: {
      type: String,
      required: true
    },
    why: {
      type: String,
      required: true
    },
    impact: {
      type: String,
      required: true
    },
    badge: {
      type: String,
      default: 'AUTONOMOUS'
    },
    automatic: {
      type: Boolean,
      default: true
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

module.exports = mongoose.model('Decision', DecisionSchema);
