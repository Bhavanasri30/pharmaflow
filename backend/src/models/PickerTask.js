const mongoose = require('mongoose');

const PickItemSchema = new mongoose.Schema({
  sku: { type: String, required: true },
  medicineName: { type: String, required: true },
  dosageForm: { type: String, default: 'Vial' },
  quantity: { type: Number, required: true },
  unit: { type: String, default: 'vials' },
  batchNumber: { type: String, required: true },
  expiryDate: { type: Date },
  daysUntilExpiry: { type: Number },
  bin: { type: String, required: true },
  aisle: { type: String, required: true },
  completed: { type: Boolean, default: false },
  pickedAt: { type: Date },
  exception: {
    reported: { type: Boolean, default: false },
    type: { type: String, enum: ['MISSING', 'DAMAGED', null], default: null },
    originalBin: { type: String },
    replacementBin: { type: String },
    replacementBatch: { type: String },
    reportedAt: { type: Date },
    resolved: { type: Boolean, default: false }
  }
});

const RouteNodeSchema = new mongoose.Schema({
  step: { type: Number, required: true },
  bin: { type: String, required: true },
  aisle: { type: String, required: true },
  sku: { type: String },
  action: { type: String, default: 'PICK' }
});

const PickerTaskSchema = new mongoose.Schema(
  {
    taskId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    orderId: {
      type: String,
      required: true,
      ref: 'Order',
      index: true
    },
    pickerId: {
      type: String,
      required: true,
      default: 'PICKER_01'
    },
    pickerName: {
      type: String,
      default: 'Alex Rivera (Terminal Zebra-01)'
    },
    items: [PickItemSchema],
    route: [RouteNodeSchema],
    estimatedDistance: {
      type: Number, // in meters
      default: 45
    },
    estimatedTime: {
      type: Number, // in minutes
      default: 4.5
    },
    status: {
      type: String,
      required: true,
      enum: ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXCEPTION_HOLD'],
      default: 'ASSIGNED',
      index: true
    },
    currentStepIndex: {
      type: Number,
      default: 0
    },
    startedAt: {
      type: Date
    },
    completedAt: {
      type: Date
    },
    accuracyRate: {
      type: Number,
      default: 100
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('PickerTask', PickerTaskSchema);
