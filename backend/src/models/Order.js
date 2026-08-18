const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema({
  sku: { type: String, required: true },
  medicineName: { type: String, required: true },
  requestedQuantity: { type: Number, required: true, min: 1 },
  allocatedQuantity: { type: Number, default: 0, min: 0 },
  unit: { type: String, default: 'vials' },
  batchNumber: { type: String, default: null },
  binLocation: { type: String, default: null },
  expiryDate: { type: Date, default: null },
  status: {
    type: String,
    enum: ['PENDING', 'ALLOCATED', 'PARTIAL', 'SHORTAGE', 'QUARANTINE_REPLACED'],
    default: 'PENDING'
  }
});

const OrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    customerName: {
      type: String,
      required: true
    },
    customerType: {
      type: String,
      required: true,
      enum: ['ICU', 'TRAUMA_CENTER', 'HOSPITAL', 'EMERGENCY_CLINIC', 'PHARMACY', 'NORMAL'],
      default: 'HOSPITAL',
      index: true
    },
    facilityTier: {
      type: String,
      enum: ['TIER_1_CRITICAL', 'TIER_2_URGENT', 'TIER_3_ROUTINE'],
      default: 'TIER_2_URGENT'
    },
    destinationAddress: {
      type: String,
      default: ''
    },
    contactPhone: {
      type: String,
      default: ''
    },
    priorityLevel: {
      type: String,
      required: true,
      enum: ['CRITICAL', 'HIGH', 'NORMAL', 'LOW'],
      default: 'NORMAL',
      index: true
    },
    priorityScore: {
      type: Number,
      default: 50,
      min: 0,
      max: 100
    },
    priorityReason: {
      type: String,
      default: 'Standard triage'
    },
    items: [OrderItemSchema],
    slaMinutes: {
      type: Number,
      required: true,
      default: 120
    },
    slaDeadline: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      required: true,
      enum: [
        'CREATED',
        'PRIORITIZED',
        'ALLOCATED',
        'PICKING',
        'PACKING',
        'QUALITY_CHECK',
        'DISPATCHED',
        'COMPLETED',
        'BLOCKED'
      ],
      default: 'CREATED',
      index: true
    },
    allocationStatus: {
      type: String,
      enum: ['UNALLOCATED', 'FULLY_ALLOCATED', 'PARTIALLY_ALLOCATED', 'SHORTAGE', 'OVERRIDDEN'],
      default: 'UNALLOCATED'
    },
    assignedPickerId: {
      type: String,
      default: null
    },
    assignedStationId: {
      type: String,
      default: 'STATION_1'
    },
    recommendation: {
      action: { type: String, default: '' },
      reasons: [{ type: String }],
      suggestedBatches: [
        {
          sku: String,
          batchNumber: String,
          bin: String,
          quantity: Number,
          expiryDays: Number
        }
      ]
    },
    notes: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

// Virtual for calculating remaining SLA in minutes
OrderSchema.virtual('slaMinutesRemaining').get(function () {
  if (!this.slaDeadline) return 0;
  const now = new Date();
  const diffTime = this.slaDeadline.getTime() - now.getTime();
  return Math.max(0, Math.round(diffTime / (1000 * 60)));
});

OrderSchema.set('toJSON', { virtuals: true });
OrderSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Order', OrderSchema);
