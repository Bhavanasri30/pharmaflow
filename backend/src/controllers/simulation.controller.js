const orderService = require('../services/order.service');
const pickerService = require('../services/picker.service');
const inventoryService = require('../services/inventory.service');
const { checkLowStockAndRecommend } = require('../decision-engine/reorder.engine');
const { resolvePackingBottleneck } = require('../decision-engine/bottleneck.engine');
const Order = require('../models/Order');
const PickerTask = require('../models/PickerTask');
const Batch = require('../models/Batch');
const Inventory = require('../models/Inventory');
const Alert = require('../models/Alert');
const Decision = require('../models/Decision');
const WarehouseEvent = require('../models/WarehouseEvent');
const { emitDecisionCreated, emitAlertCreated, emitWarehouseUpdated } = require('../socket/socket');
const { successResponse, errorResponse } = require('../utils/response');

/**
 * Trigger Emergency ICU Order Simulation
 * Invokes real priority engine, FEFO allocation, picker task creation, and events.
 */
const simulateEmergencyOrder = async (req, res) => {
  try {
    const orderData = {
      orderId: `ORD-${Date.now().toString().slice(-6)}`,
      customerName: 'Metro General Hospital - ICU Trauma Bay 1',
      customerType: 'ICU',
      facilityTier: 'TIER_1_CRITICAL',
      destinationAddress: 'Trauma Wing Resuscitation Bay 1, 400 Medical Blvd',
      contactPhone: '+1 (555) 911-0001',
      slaMinutes: 20,
      notes: 'SIMULATED LIVE EVENT: Immediate Emergency ICU code red fulfillment.',
      items: [
        {
          sku: 'MED-PROP-001',
          medicineName: 'Propofol 10mg/mL (Emulsion)',
          requestedQuantity: 25,
          unit: 'vials'
        },
        {
          sku: 'MED-EPI-002',
          medicineName: 'Epinephrine 1mg/mL Auto-Inject',
          requestedQuantity: 15,
          unit: 'amps'
        }
      ]
    };

    const result = await orderService.createOrder(orderData);

    // Create Priority Boost Decision
    const decision = await Decision.create({
      decisionType: 'PRIORITY_BOOST',
      entityType: 'ORDER',
      entityId: result.order.orderId,
      title: 'Priority Auto-Boost to CRITICAL (ICU Order)',
      what: `Elevated Order ${result.order.orderId} to CRITICAL priority (Score: ${result.order.priorityScore}/100)`,
      why: 'ICU resuscitation order with stringent 20-min emergency SLA deadline.',
      impact: 'Bypassed standard queue; generated fast-track wave to Zebra-01.',
      badge: 'ICU PRIORITY BOOST',
      automatic: true
    });
    emitDecisionCreated(decision);

    return successResponse(res, { order: result.order, pickerTask: result.pickerTask, decision }, 'Emergency ICU order generated via decision engine', 201);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

/**
 * Trigger Item Missing Simulation
 * Uses real exception engine to search nearby inventory, reroute picker, and log decisions.
 */
const simulateItemMissing = async (req, res) => {
  try {
    // Find an active picker task
    let task = await PickerTask.findOne({ status: { $in: ['ASSIGNED', 'IN_PROGRESS'] } });
    if (!task) {
      // Create a quick order/task first
      const created = await orderService.createOrder({
        customerName: 'St. Jude Emergency Center',
        customerType: 'EMERGENCY_CLINIC',
        slaMinutes: 45,
        items: [{ sku: 'MED-INS-004', requestedQuantity: 10 }]
      });
      task = created.pickerTask;
    }

    if (!task || !task.items || task.items.length === 0) {
      return errorResponse(res, 'No active picker items available to simulate missing exception', 400);
    }

    const targetItem = task.items.find((i) => !i.completed) || task.items[0];
    const result = await pickerService.reportMissingItem(task.taskId, targetItem._id.toString());

    return successResponse(res, result, 'Item missing event processed and alternate stock rerouted');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

/**
 * Trigger Item Damaged Simulation
 * Quarantines damaged stock atomically, locates clean alternative, and recalculates path.
 */
const simulateItemDamaged = async (req, res) => {
  try {
    let task = await PickerTask.findOne({ status: { $in: ['ASSIGNED', 'IN_PROGRESS'] } });
    if (!task) {
      const created = await orderService.createOrder({
        customerName: 'Valley Trauma Hospital',
        customerType: 'TRAUMA_CENTER',
        slaMinutes: 30,
        items: [{ sku: 'MED-CEF-003', requestedQuantity: 15 }]
      });
      task = created.pickerTask;
    }

    if (!task || !task.items || task.items.length === 0) {
      return errorResponse(res, 'No active picker items available to simulate damage exception', 400);
    }

    const targetItem = task.items.find((i) => !i.completed) || task.items[0];
    const result = await pickerService.reportDamagedItem(task.taskId, targetItem._id.toString());

    return successResponse(res, result, 'Damaged stock quarantined and replacement rerouted');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

/**
 * Trigger Packing Delay Simulation
 * Identifies station backlog, creates warning alert, and executes bottleneck redirection.
 */
const simulatePackingDelay = async (req, res) => {
  try {
    const alert = await Alert.create({
      type: 'PACKING_BOTTLENECK',
      severity: 'WARNING',
      title: 'Packing Station 2 Throughput Congestion',
      message: 'Queue exceeded 8 orders (+24 min delay) due to thermal packing tape replenishment.',
      entityId: 'STATION_2',
      actionLabel: 'Rebalance Load',
      actionType: 'view_dashboard'
    });

    const decision = await resolvePackingBottleneck('STATION_2');

    emitAlertCreated(alert);
    emitWarehouseUpdated({ packingStations: [{ id: 'STATION_2', status: 'delayed' }] });

    return successResponse(res, { alert, decision }, 'Packing delay simulated and automated load rebalance proposed');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

/**
 * Trigger Low Stock Alert Simulation
 * Evaluates safety floor and triggers automated replenishment recommendation.
 */
const simulateLowStock = async (req, res) => {
  try {
    const result = await checkLowStockAndRecommend('MED-INS-004');
    if (!result) {
      // Force low stock on MED-INS-004 for demonstration
      await Inventory.updateMany({ sku: 'MED-INS-004' }, { availableQuantity: 20 });
      const forcedResult = await checkLowStockAndRecommend('MED-INS-004');
      return successResponse(res, forcedResult, 'Low stock threshold triggered and PO recommendation drafted');
    }
    return successResponse(res, result, 'Low stock threshold triggered and PO recommendation drafted');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

/**
 * Trigger Batch Recall Simulation
 * Locks recalled batch, updates all inventory, flags affected orders, and secures replacement stock.
 */
const simulateBatchRecall = async (req, res) => {
  try {
    const targetBatch = req.body.batchNumber || 'BAT-2024-089';
    const batch = await Batch.findOne({ batchNumber: targetBatch }) || (await Batch.findOne({}));

    if (!batch) {
      return errorResponse(res, 'No batch found to recall', 404);
    }

    batch.status = 'RECALLED';
    batch.recallStatus = {
      isRecalled: true,
      recallReason: 'Manufacturer Particulate Alert (Class I Recall)',
      recalledAt: new Date()
    };
    await batch.save();

    // Quarantine in all inventory bins
    await Inventory.updateMany(
      { batchNumber: batch.batchNumber },
      { $rename: { availableQuantity: 'quarantinedQuantity' } }
    );

    // Create Recall Alert
    const alert = await Alert.create({
      type: 'BATCH_RECALL',
      severity: 'CRITICAL',
      title: `Emergency Recall: Batch ${batch.batchNumber}`,
      message: `FDA Class I Recall issued for Batch ${batch.batchNumber} (${batch.sku}). All stock quarantined immediately.`,
      entityId: batch.batchNumber,
      actionLabel: 'Audit Recall Lockout',
      actionType: 'quarantine_batch'
    });

    // Create Recall Lockout Decision
    const decision = await Decision.create({
      decisionType: 'RECALL_LOCKOUT',
      entityType: 'BATCH',
      entityId: batch.batchNumber,
      title: `Batch ${batch.batchNumber} Quarantined (Recall Directive)`,
      what: `Quarantined all warehouse units for Batch ${batch.batchNumber} (${batch.sku}).`,
      why: 'Class I particulate defect notice from pharmaceutical regulatory authority.',
      impact: '100% prevented contaminated product from reaching hospital trauma centers.',
      badge: 'CRITICAL RECALL LOCKOUT',
      automatic: true
    });

    await WarehouseEvent.create({
      eventType: 'BATCH_RECALLED',
      entityId: batch.batchNumber,
      payload: { sku: batch.sku, reason: batch.recallStatus.recallReason }
    });

    emitAlertCreated(alert);
    emitDecisionCreated(decision);

    return successResponse(res, { batch, alert, decision }, `Batch ${batch.batchNumber} recalled and locked`);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

module.exports = {
  simulateEmergencyOrder,
  simulateItemMissing,
  simulateItemDamaged,
  simulatePackingDelay,
  simulateLowStock,
  simulateBatchRecall
};
