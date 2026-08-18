const mongoose = require('mongoose');

const MedicineSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    genericName: {
      type: String,
      default: ''
    },
    category: {
      type: String,
      required: true,
      enum: ['Injectables', 'Antibiotics', 'Anesthetics', 'Analgesics', 'IV Fluids', 'Cardiovascular', 'Emergency'],
      default: 'Emergency'
    },
    dosageForm: {
      type: String,
      default: 'Vial'
    },
    unit: {
      type: String,
      required: true,
      default: 'vials'
    },
    temperatureRequirement: {
      type: String,
      required: true,
      enum: ['2-8°C (Cold Chain)', '15-25°C (Controlled Room)', 'Below -20°C (Deep Freeze)'],
      default: '15-25°C (Controlled Room)'
    },
    targetZone: {
      type: String,
      enum: ['A', 'B', 'C', 'D'],
      default: 'A'
    },
    safetyStock: {
      type: Number,
      required: true,
      default: 50,
      min: 0
    },
    reorderPoint: {
      type: Number,
      required: true,
      default: 80,
      min: 0
    },
    targetStock: {
      type: Number,
      required: true,
      default: 200,
      min: 0
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Medicine', MedicineSchema);
