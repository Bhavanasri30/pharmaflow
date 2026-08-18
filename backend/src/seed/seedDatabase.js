const mongoose = require('mongoose');
const config = require('../config/env');
const logger = require('../utils/logger');

const Medicine = require('../models/Medicine');
const Batch = require('../models/Batch');
const Inventory = require('../models/Inventory');
const Order = require('../models/Order');
const PickerTask = require('../models/PickerTask');
const Decision = require('../models/Decision');
const Alert = require('../models/Alert');
const WarehouseEvent = require('../models/WarehouseEvent');

const { calculateOrderPriority } = require('../decision-engine/priority.engine');
const { optimizePickerRoute } = require('../decision-engine/routing.engine');

const medicinesData = [
  {
    sku: 'MED-PROP-001',
    name: 'Propofol 10mg/mL (Emulsion)',
    genericName: 'Propofol Injectable',
    category: 'Anesthetics',
    dosageForm: '20mL Ampoule',
    unit: 'vials',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'C',
    safetyStock: 100,
    reorderPoint: 150,
    targetStock: 400
  },
  {
    sku: 'MED-EPI-002',
    name: 'Epinephrine 1mg/mL Auto-Inject',
    genericName: 'Adrenaline',
    category: 'Emergency',
    dosageForm: '1mL Pre-filled Syringe',
    unit: 'amps',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'A',
    safetyStock: 150,
    reorderPoint: 200,
    targetStock: 500
  },
  {
    sku: 'MED-CEF-003',
    name: 'Ceftriaxone 1g Powder for Injection',
    genericName: 'Ceftriaxone Sodium',
    category: 'Antibiotics',
    dosageForm: 'Vial with Diluent',
    unit: 'vials',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'A',
    safetyStock: 80,
    reorderPoint: 120,
    targetStock: 350
  },
  {
    sku: 'MED-INS-004',
    name: 'Insulin Glargine 100 U/mL (Lantus)',
    genericName: 'Insulin Glargine',
    category: 'Injectables',
    dosageForm: '10mL Vial',
    unit: 'vials',
    temperatureRequirement: '2-8°C (Cold Chain)',
    targetZone: 'B',
    safetyStock: 100,
    reorderPoint: 140,
    targetStock: 400
  },
  {
    sku: 'MED-NORE-005',
    name: 'Norepinephrine 4mg/4mL Concentrate',
    genericName: 'Noradrenaline Tartrate',
    category: 'Emergency',
    dosageForm: '4mL Ampoule',
    unit: 'amps',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'A',
    safetyStock: 90,
    reorderPoint: 130,
    targetStock: 300
  },
  {
    sku: 'MED-FENT-006',
    name: 'Fentanyl Citrate 50mcg/mL (C-II)',
    genericName: 'Fentanyl',
    category: 'Analgesics',
    dosageForm: '2mL Ampoule',
    unit: 'amps',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'C',
    safetyStock: 50,
    reorderPoint: 80,
    targetStock: 250
  },
  {
    sku: 'MED-SAL-007',
    name: '0.9% Sodium Chloride IV Infusion 1000mL',
    genericName: 'Normal Saline Solution',
    category: 'IV Fluids',
    dosageForm: '1000mL IV Bag',
    unit: 'bags',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'D',
    safetyStock: 300,
    reorderPoint: 450,
    targetStock: 1200
  },
  {
    sku: 'MED-RINC-008',
    name: "Lactated Ringer's Solution 1000mL",
    genericName: "Hartmann's Solution",
    category: 'IV Fluids',
    dosageForm: '1000mL IV Bag',
    unit: 'bags',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'D',
    safetyStock: 250,
    reorderPoint: 400,
    targetStock: 1000
  },
  {
    sku: 'MED-VANC-009',
    name: 'Vancomycin HCl 1g Lyophilized Powder',
    genericName: 'Vancomycin',
    category: 'Antibiotics',
    dosageForm: 'Vial',
    unit: 'vials',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'A',
    safetyStock: 70,
    reorderPoint: 100,
    targetStock: 300
  },
  {
    sku: 'MED-ATRO-010',
    name: 'Atropine Sulfate 0.5mg/mL',
    genericName: 'Atropine',
    category: 'Emergency',
    dosageForm: '1mL Pre-filled Syringe',
    unit: 'amps',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'A',
    safetyStock: 60,
    reorderPoint: 90,
    targetStock: 220
  },
  {
    sku: 'MED-MID-011',
    name: 'Midazolam 5mg/mL Solution (C-IV)',
    genericName: 'Midazolam HCl',
    category: 'Anesthetics',
    dosageForm: '2mL Ampoule',
    unit: 'amps',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'C',
    safetyStock: 60,
    reorderPoint: 90,
    targetStock: 250
  },
  {
    sku: 'MED-DEX-012',
    name: 'Dextrose 50% Injection (D50W) 50mL',
    genericName: 'Glucose Hypertonic',
    category: 'Emergency',
    dosageForm: '50mL Bristoject Syringe',
    unit: 'syringes',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'A',
    safetyStock: 80,
    reorderPoint: 110,
    targetStock: 280
  },
  {
    sku: 'MED-HEP-013',
    name: 'Heparin Sodium 5,000 USP Units/mL',
    genericName: 'Unfractionated Heparin',
    category: 'Cardiovascular',
    dosageForm: '1mL Vial',
    unit: 'vials',
    temperatureRequirement: '2-8°C (Cold Chain)',
    targetZone: 'B',
    safetyStock: 100,
    reorderPoint: 140,
    targetStock: 350
  },
  {
    sku: 'MED-ALB-014',
    name: 'Human Albumin 20% Infusion 100mL',
    genericName: 'Albumin Human',
    category: 'Injectables',
    dosageForm: '100mL Glass Bottle',
    unit: 'bottles',
    temperatureRequirement: '2-8°C (Cold Chain)',
    targetZone: 'B',
    safetyStock: 50,
    reorderPoint: 80,
    targetStock: 200
  },
  {
    sku: 'MED-MET-015',
    name: 'Metoprolol Tartrate 5mg/5mL Injection',
    genericName: 'Metoprolol',
    category: 'Cardiovascular',
    dosageForm: '5mL Ampoule',
    unit: 'amps',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'A',
    safetyStock: 50,
    reorderPoint: 75,
    targetStock: 200
  },
  {
    sku: 'MED-MERC-016',
    name: 'Meropenem 1g Powder for Injection',
    genericName: 'Meropenem Trihydrate',
    category: 'Antibiotics',
    dosageForm: 'Vial',
    unit: 'vials',
    temperatureRequirement: '15-25°C (Controlled Room)',
    targetZone: 'A',
    safetyStock: 60,
    reorderPoint: 90,
    targetStock: 260
  }
];

const customers = [
  { name: 'St. Jude Children’s Research Hospital', type: 'ICU', tier: 'TIER_1_CRITICAL', address: 'Trauma Bay 4, 262 Danny Thomas Pl', phone: '+1 (901) 595-3300' },
  { name: 'Memorial Hermann Trauma Center', type: 'TRAUMA_CENTER', tier: 'TIER_1_CRITICAL', address: 'Level 1 Trauma Unit, 6411 Fannin St', phone: '+1 (713) 704-4000' },
  { name: 'Cleveland Metro Health System', type: 'HOSPITAL', tier: 'TIER_2_URGENT', address: 'Central Pharmacy Inpatient, 2500 MetroHealth Dr', phone: '+1 (216) 778-7800' },
  { name: 'Northwestern Urgent Care Center', type: 'EMERGENCY_CLINIC', tier: 'TIER_2_URGENT', address: 'Suite 200, 676 N Saint Clair St', phone: '+1 (312) 926-2000' },
  { name: 'Apex Valley Community Hospital', type: 'HOSPITAL', tier: 'TIER_2_URGENT', address: 'Receiving Dock B, 1200 Valley Health Blvd', phone: '+1 (415) 555-0199' },
  { name: 'Walgreens Specialty Health Hub #481', type: 'PHARMACY', tier: 'TIER_3_ROUTINE', address: 'Commercial Receiving, 1400 Broadway Ave', phone: '+1 (212) 555-0142' },
  { name: 'CVS Caremark Central Infusion Pharmacy', type: 'PHARMACY', tier: 'TIER_3_ROUTINE', address: 'Dock 4, 800 W Main St', phone: '+1 (800) 555-0188' },
  { name: 'Cedars-Sinai Surgical ICU', type: 'ICU', tier: 'TIER_1_CRITICAL', address: 'Surgical ICU 6th Floor, 8700 Beverly Blvd', phone: '+1 (310) 423-3277' }
];

const seedDatabase = async () => {
  try {
    logger.info('Connecting to MongoDB for database seeding...');
    await mongoose.connect(config.mongoUri);
    logger.info('Connected. Resetting existing PharmaFlow collections...');

    // Clear collections
    await Promise.all([
      Medicine.deleteMany({}),
      Batch.deleteMany({}),
      Inventory.deleteMany({}),
      Order.deleteMany({}),
      PickerTask.deleteMany({}),
      Decision.deleteMany({}),
      Alert.deleteMany({}),
      WarehouseEvent.deleteMany({})
    ]);

    logger.info('Inserting 16 pharmaceutical medicines...');
    const createdMedicines = await Medicine.insertMany(medicinesData);

    const now = new Date();
    const batchesToInsert = [];
    const inventoryToInsert = [];

    logger.info('Generating multi-batch inventory across Aisles A, B, C, D with FEFO expiries...');

    createdMedicines.forEach((med, idx) => {
      // Create 3 batches per medicine:
      // Batch 1: Near expiry (30-60 days)
      // Batch 2: Healthy mid-shelf (180-360 days)
      // Batch 3: Fresh stock (500-720 days)
      // Special: Batch for Propofol BAT-2024-089 marked with test recallable history

      const batchConfigs = [
        {
          suffix: 'A',
          expiryOffsetDays: 38 + (idx % 10) * 3,
          qty: 60 + idx * 5,
          binNum: (idx % 6) + 1,
          status: 'AVAILABLE'
        },
        {
          suffix: 'B',
          expiryOffsetDays: 240 + (idx % 5) * 20,
          qty: 180 + idx * 10,
          binNum: (idx % 6) + 2,
          status: 'AVAILABLE'
        },
        {
          suffix: 'C',
          expiryOffsetDays: 600,
          qty: 250,
          binNum: (idx % 6) + 3,
          status: idx === 0 ? 'AVAILABLE' : 'AVAILABLE'
        }
      ];

      // One special quarantined batch for demonstration
      if (med.sku === 'MED-NORE-005') {
        batchConfigs[0].status = 'QUARANTINED';
      }

      batchConfigs.forEach((cfg) => {
        const batchNumber = `BAT-2024-${(100 + idx * 3 + (cfg.suffix === 'A' ? 1 : cfg.suffix === 'B' ? 2 : 3)).toString()}`;
        const expiryDate = new Date(now.getTime() + cfg.expiryOffsetDays * 24 * 60 * 60 * 1000);
        const manufacturingDate = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000);

        batchesToInsert.push({
          batchNumber,
          sku: med.sku,
          quantity: cfg.qty,
          initialQuantity: cfg.qty,
          expiryDate,
          manufacturingDate,
          status: cfg.status,
          temperatureZone: med.targetZone,
          recallStatus: { isRecalled: false }
        });

        const binCode = `${med.targetZone}0${cfg.binNum}`;
        const isCold = med.targetZone === 'B';

        inventoryToInsert.push({
          sku: med.sku,
          batchNumber,
          aisle: med.targetZone,
          bin: binCode,
          availableQuantity: cfg.status === 'QUARANTINED' ? 0 : cfg.qty,
          allocatedQuantity: 0,
          quarantinedQuantity: cfg.status === 'QUARANTINED' ? cfg.qty : 0,
          temperature: isCold ? 4.2 : 21.0,
          capacity: 350,
          zoneDescription: med.targetZone === 'A' ? 'Fast Pick' : med.targetZone === 'B' ? 'Cold Vault (2-8°C)' : med.targetZone === 'C' ? 'Secure Vault' : 'Bulk Infusions'
        });
      });
    });

    await Batch.insertMany(batchesToInsert);
    await Inventory.insertMany(inventoryToInsert);
    logger.info(`Inserted ${batchesToInsert.length} Batches and ${inventoryToInsert.length} Inventory Bins.`);

    // 4. Generate 20 realistic orders across customer tiers
    logger.info('Generating 20 realistic orders with automated priority triage and FEFO allocations...');

    const sampleOrders = [
      {
        orderId: 'ORD-98214',
        customer: customers[0],
        items: [
          { sku: 'MED-PROP-001', requestedQuantity: 20 },
          { sku: 'MED-EPI-002', requestedQuantity: 15 }
        ],
        slaMinutes: 18,
        status: 'PICKING'
      },
      {
        orderId: 'ORD-98215',
        customer: customers[1],
        items: [
          { sku: 'MED-NORE-005', requestedQuantity: 12 },
          { sku: 'MED-SAL-007', requestedQuantity: 40 }
        ],
        slaMinutes: 32,
        status: 'PICKING'
      },
      {
        orderId: 'ORD-98216',
        customer: customers[2],
        items: [
          { sku: 'MED-INS-004', requestedQuantity: 25 },
          { sku: 'MED-CEF-003', requestedQuantity: 30 }
        ],
        slaMinutes: 75,
        status: 'ALLOCATED'
      },
      {
        orderId: 'ORD-98217',
        customer: customers[3],
        items: [
          { sku: 'MED-DEX-012', requestedQuantity: 10 },
          { sku: 'MED-ATRO-010', requestedQuantity: 8 }
        ],
        slaMinutes: 50,
        status: 'PACKING'
      },
      {
        orderId: 'ORD-98218',
        customer: customers[4],
        items: [
          { sku: 'MED-RINC-008', requestedQuantity: 60 },
          { sku: 'MED-VANC-009', requestedQuantity: 15 }
        ],
        slaMinutes: 110,
        status: 'ALLOCATED'
      },
      {
        orderId: 'ORD-98219',
        customer: customers[5],
        items: [
          { sku: 'MED-HEP-013', requestedQuantity: 10 },
          { sku: 'MED-MET-015', requestedQuantity: 20 }
        ],
        slaMinutes: 180,
        status: 'COMPLETED'
      },
      {
        orderId: 'ORD-98220',
        customer: customers[7],
        items: [
          { sku: 'MED-FENT-006', requestedQuantity: 14 },
          { sku: 'MED-PROP-001', requestedQuantity: 18 }
        ],
        slaMinutes: 24,
        status: 'PICKING'
      },
      {
        orderId: 'ORD-98221',
        customer: customers[2],
        items: [
          { sku: 'MED-MERC-016', requestedQuantity: 22 },
          { sku: 'MED-SAL-007', requestedQuantity: 35 }
        ],
        slaMinutes: 90,
        status: 'DISPATCHED'
      }
    ];

    for (const o of sampleOrders) {
      const orderItems = o.items.map((item) => {
        const med = createdMedicines.find((m) => m.sku === item.sku);
        const batch = batchesToInsert.find((b) => b.sku === item.sku && b.status === 'AVAILABLE');
        const inv = inventoryToInsert.find((i) => i.sku === item.sku && i.batchNumber === (batch ? batch.batchNumber : ''));

        return {
          sku: item.sku,
          medicineName: med ? med.name : item.sku,
          requestedQuantity: item.requestedQuantity,
          allocatedQuantity: item.requestedQuantity,
          unit: med ? med.unit : 'vials',
          batchNumber: batch ? batch.batchNumber : 'BAT-2024-101',
          binLocation: inv ? `${inv.aisle} • ${inv.bin}` : 'A • A01',
          expiryDate: batch ? batch.expiryDate : new Date(),
          status: 'ALLOCATED'
        };
      });

      const priority = calculateOrderPriority({
        customerType: o.customer.type,
        facilityTier: o.customer.tier,
        slaMinutes: o.slaMinutes,
        items: orderItems
      });

      const slaDeadline = new Date(now.getTime() + o.slaMinutes * 60 * 1000);

      const orderDoc = await Order.create({
        orderId: o.orderId,
        customerName: o.customer.name,
        customerType: o.customer.type,
        facilityTier: o.customer.tier,
        destinationAddress: o.customer.address,
        contactPhone: o.customer.phone,
        priorityLevel: priority.priorityLevel,
        priorityScore: priority.priorityScore,
        priorityReason: priority.priorityReason,
        slaMinutes: o.slaMinutes,
        slaDeadline,
        status: o.status,
        allocationStatus: 'FULLY_ALLOCATED',
        items: orderItems,
        assignedPickerId: 'PICKER_01',
        assignedStationId: 'STATION_1',
        recommendation: {
          action: `Allocated ${orderItems.reduce((s, i) => s + i.requestedQuantity, 0)} units using FEFO stock rotation`,
          reasons: ['Hospital SLA prioritized', 'Earliest expiry batch selected'],
          suggestedBatches: orderItems.map((i) => ({
            sku: i.sku,
            batchNumber: i.batchNumber,
            bin: i.binLocation,
            quantity: i.allocatedQuantity,
            expiryDays: 45
          }))
        }
      });

      // Create Picker Task for active picking orders
      if (o.status === 'PICKING') {
        const pickItems = orderItems.map((i, index) => {
          const [aisle, bin] = i.binLocation.split(' • ');
          return {
            sku: i.sku,
            medicineName: i.medicineName,
            quantity: i.allocatedQuantity,
            unit: i.unit,
            batchNumber: i.batchNumber,
            expiryDate: i.expiryDate,
            daysUntilExpiry: 42,
            bin: bin || 'A01',
            aisle: aisle || 'A',
            completed: index === 0 && o.orderId === 'ORD-98214' // first item picked in active demo wave
          };
        });

        const { route, estimatedDistance, estimatedTime } = optimizePickerRoute(pickItems);

        await PickerTask.create({
          taskId: `TASK-${o.orderId.replace('ORD-', '')}`,
          orderId: o.orderId,
          pickerId: 'PICKER_01',
          pickerName: 'Alex Rivera (Terminal Zebra-01)',
          items: pickItems,
          route,
          estimatedDistance,
          estimatedTime,
          status: 'IN_PROGRESS',
          currentStepIndex: o.orderId === 'ORD-98214' ? 1 : 0
        });
      }
    }

    // 5. Seed Real Autonomous Decisions (Audit timeline)
    logger.info('Seeding autonomous PharmaFlow decision history...');
    await Decision.insertMany([
      {
        decisionType: 'PRIORITY_BOOST',
        entityType: 'ORDER',
        entityId: 'ORD-98214',
        title: 'Priority Auto-Boost to CRITICAL (ICU Trauma)',
        what: 'Elevated Order #98214 from Normal to Critical Priority (Score 98/100).',
        why: 'Incoming request tagged for St. Jude Children’s Research Hospital Level 1 ICU trauma bay.',
        impact: 'Bypassed 14 queued ambient orders; generated expedited picking wave to Terminal Zebra-01.',
        badge: 'ICU PRIORITY BOOST',
        automatic: true,
        timestamp: new Date(now.getTime() - 4 * 60 * 1000)
      },
      {
        decisionType: 'FEFO_ALLOCATION',
        entityType: 'ORDER',
        entityId: 'ORD-98216',
        title: 'FEFO Batch Optimization: Insulin Glargine',
        what: 'Allocated 25 vials from Batch BAT-2024-110 (Aisle B • Bin B04) expiring in 38 days.',
        why: 'Batch BAT-2024-110 has the earliest valid expiration date before Batch BAT-2024-111 (240 days).',
        impact: 'Eliminated $1,420 spoilage risk while guaranteeing 100% compliance with hospital safety floors.',
        badge: 'FEFO AUTO-ALLOCATED',
        automatic: true,
        timestamp: new Date(now.getTime() - 18 * 60 * 1000)
      },
      {
        decisionType: 'ALTERNATIVE_REROUTE',
        entityType: 'PICKER_TASK',
        entityId: 'TASK-98215',
        title: 'Alternate Stock Reroute: Bin B02 -> Bin B05',
        what: 'Picker reported missing packaging in B02. Auto-rerouted next pick to Bin B05.',
        why: 'Verified 40 pristine reserve units in adjacent shelf B05.',
        impact: 'Recovered pick sequence with only +12m extra travel, maintaining 32-min SLA.',
        badge: 'AUTONOMOUS REROUTE',
        automatic: true,
        timestamp: new Date(now.getTime() - 32 * 60 * 1000)
      },
      {
        decisionType: 'REORDER_RECOMMENDATION',
        entityType: 'MEDICINE',
        entityId: 'MED-NORE-005',
        title: 'Replenishment PO Drafted: Norepinephrine 4mg',
        what: 'Recommended purchase order of +200 amps to Vendor McKesson RX.',
        why: 'Available units fell to 48 amps (Safety floor is 90 amps).',
        impact: 'Prevents imminent stockout for Tier 1 emergency resuscitation units.',
        badge: 'AUTO-REORDER PROPOSAL',
        automatic: true,
        timestamp: new Date(now.getTime() - 45 * 60 * 1000)
      }
    ]);

    // 6. Seed Active Operational Alerts
    logger.info('Seeding initial operational alerts...');
    await Alert.insertMany([
      {
        type: 'BLOCKED_ORDER',
        severity: 'CRITICAL',
        title: 'Critical SLA: Order #98214 (St. Jude Children’s)',
        message: 'Order deadline expires in 18 minutes. Fast-track picking active on Terminal Zebra-01.',
        entityId: 'ORD-98214',
        actionLabel: 'View Picking Wave',
        actionType: 'view_picker',
        status: 'ACTIVE'
      },
      {
        type: 'PACKING_BOTTLENECK',
        severity: 'WARNING',
        title: 'Throughput Delay at Packing Station 2',
        message: 'Station 2 backlog exceeds 8 orders (+24 min delay) due to thermal insulation replenishment.',
        entityId: 'STATION_2',
        actionLabel: 'Rebalance Load',
        actionType: 'view_dashboard',
        status: 'ACTIVE'
      },
      {
        type: 'COLD_CHAIN_DEVIATION',
        severity: 'WARNING',
        title: 'Cold-Chain Telemetry Warning in Vault B (Bin B04)',
        message: 'Sensor logged 4.8°C (Normal: 2.0°C - 8.0°C, Upper safety buffer approached).',
        entityId: 'B04',
        actionLabel: 'Inspect Telemetry',
        actionType: 'view_stock',
        status: 'ACTIVE'
      }
    ]);

    // 7. Seed Warehouse Events History
    await WarehouseEvent.insertMany([
      { eventType: 'ORDER_CREATED', entityId: 'ORD-98214', payload: { customer: 'St. Jude Children’s' }, timestamp: new Date(now.getTime() - 25 * 60 * 1000) },
      { eventType: 'ORDER_PRIORITIZED', entityId: 'ORD-98214', payload: { score: 98, level: 'CRITICAL' }, timestamp: new Date(now.getTime() - 24 * 60 * 1000) },
      { eventType: 'FEFO_SELECTED', entityId: 'ORD-98214', payload: { batch: 'BAT-2024-101' }, timestamp: new Date(now.getTime() - 22 * 60 * 1000) },
      { eventType: 'PICK_TASK_CREATED', entityId: 'TASK-98214', payload: { picker: 'Alex Rivera' }, timestamp: new Date(now.getTime() - 20 * 60 * 1000) },
      { eventType: 'PICK_ITEM_CONFIRMED', entityId: 'TASK-98214', payload: { sku: 'MED-PROP-001', qty: 20 }, timestamp: new Date(now.getTime() - 10 * 60 * 1000) }
    ]);

    logger.info('PharmaFlow database seeded successfully!');
    process.exit(0);
  } catch (error) {
    logger.error(`Database seeding failed: ${error.message}`);
    process.exit(1);
  }
};

seedDatabase();
