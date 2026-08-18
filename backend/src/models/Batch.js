const mongoose = require('mongoose');

const BatchSchema = new mongoose.Schema(
  {
    batchNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    sku: {
      type: String,
      required: true,
      ref: 'Medicine',
      index: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    initialQuantity: {
      type: Number,
      required: true,
      min: 0
    },
    expiryDate: {
      type: Date,
      required: true,
      index: true
    },
    manufacturingDate: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      required: true,
      enum: ['AVAILABLE', 'QUARANTINED', 'RECALLED', 'EXPIRED'],
      default: 'AVAILABLE',
      index: true
    },
    temperatureZone: {
      type: String,
      enum: ['A', 'B', 'C', 'D'],
      default: 'A'
    },
    recallStatus: {
      isRecalled: { type: Boolean, default: false },
      recallReason: { type: String, default: '' },
      recalledAt: { type: Date }
    },
    quarantineReason: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

// Virtual for calculating remaining shelf life in days
BatchSchema.virtual('daysUntilExpiry').get(function () {
  if (!this.expiryDate) return 0;
  const now = new Date();
  const diffTime = this.expiryDate.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

BatchSchema.set('toJSON', { virtuals: true });
BatchSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Batch', BatchSchema);
