/**
 * PharmaFlow Order Service
 * Coordinates automated triage, allocation, picker task creation, and event dispatch.
 */

const Order = require('../models/Order');
const PickerTask = require('../models/PickerTask');
const Medicine = require('../models/Medicine');
const WarehouseEvent = require('../models/WarehouseEvent');
const { calculateOrderPriority } = require('../decision-engine/priority.engine');
const { allocateOrderStock } = require('../decision-engine/allocation.engine');
const { optimizePickerRoute } = require('../decision-engine/routing.engine');
const { emitOrderNew, emitOrderUpdated, emitPickerTaskCreated } = require('../socket/socket');
const logger = require('../utils/logger');

const createOrder = async (orderInput) => {
  const orderId = orderInput.orderId || `ORD-${Date.now().toString().slice(-6)}`;

  // Populate medicine names & units if not provided
  const items = await Promise.all(
    (orderInput.items || []).map(async (item) => {
      const med = await Medicine.findOne({ sku: item.sku });
      return {
        sku: item.sku,
        medicineName: item.medicineName || (med ? med.name : item.sku),
        requestedQuantity: item.requestedQuantity || item.quantity || 10,
        allocatedQuantity: 0,
        unit: item.unit || (med ? med.unit : 'vials'),
        status: 'PENDING'
      };
    })
  );

  const slaMinutes = orderInput.slaMinutes || (orderInput.customerType === 'ICU' ? 30 : 120);
  const slaDeadline = new Date(Date.now() + slaMinutes * 60 * 1000);

  // 1. Run Priority Engine
  const priorityResult = calculateOrderPriority({
    customerType: orderInput.customerType,
    facilityTier: orderInput.facilityTier,
    slaMinutes,
    items
  });

  // 2. Instantiate Order
  const order = new Order({
    orderId,
    customerName: orderInput.customerName || 'Central City General Hospital',
    customerType: orderInput.customerType || 'HOSPITAL',
    facilityTier: orderInput.facilityTier || 'TIER_2_URGENT',
    destinationAddress: orderInput.destinationAddress || 'Trauma Bay 4, 100 Medical Center Way',
    contactPhone: orderInput.contactPhone || '+1 (555) 019-2834',
    priorityLevel: priorityResult.priorityLevel,
    priorityScore: priorityResult.priorityScore,
    priorityReason: priorityResult.priorityReason,
    slaMinutes,
    slaDeadline,
    status: 'CREATED',
    allocationStatus: 'UNALLOCATED',
    items,
    notes: orderInput.notes || ''
  });

  await order.save();
  logger.info(`Order ${order.orderId} created (Priority: ${order.priorityLevel} - ${order.priorityScore})`);

  // Log Event
  await WarehouseEvent.create({
    eventType: 'ORDER_CREATED',
    entityId: order.orderId,
    payload: { customer: order.customerName, priority: order.priorityLevel }
  });

  // 3. Run Autonomous Stock Allocation & FEFO Engine
  const allocationResult = await allocateOrderStock(order);

  // 4. If allocation succeeded, automatically create Picker Task & Route
  let pickerTask = null;
  if (allocationResult.fullyAllocated || order.items.some((i) => i.allocatedQuantity > 0)) {
    const pickItems = order.items
      .filter((i) => i.allocatedQuantity > 0)
      .map((i) => {
        const [aisle, bin] = (i.binLocation || 'A • A01').split(' • ');
        return {
          sku: i.sku,
          medicineName: i.medicineName,
          quantity: i.allocatedQuantity,
          unit: i.unit,
          batchNumber: i.batchNumber || 'BATCH-01',
          expiryDate: i.expiryDate,
          daysUntilExpiry: i.expiryDate ? Math.ceil((new Date(i.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)) : 90,
          bin: bin || 'A01',
          aisle: aisle || 'A',
          completed: false
        };
      });

    const { route, estimatedDistance, estimatedTime } = optimizePickerRoute(pickItems);

    const taskId = `TASK-${order.orderId.replace('ORD-', '')}`;
    pickerTask = await PickerTask.create({
      taskId,
      orderId: order.orderId,
      pickerId: 'PICKER_01',
      pickerName: 'Alex Rivera (Terminal Zebra-01)',
      items: pickItems,
      route,
      estimatedDistance,
      estimatedTime,
      status: 'ASSIGNED'
    });

    order.status = 'PICKING';
    order.assignedPickerId = pickerTask.pickerId;
    await order.save();

    await WarehouseEvent.create({
      eventType: 'PICK_TASK_CREATED',
      entityId: taskId,
      payload: { orderId: order.orderId, itemsCount: pickItems.length, estimatedDistance }
    });

    emitPickerTaskCreated(pickerTask);
  }

  emitOrderNew(order);

  return {
    order,
    allocationResult,
    pickerTask
  };
};

const getOrders = async (query = {}) => {
  const { status, priority, search, limit = 50, page = 1 } = query;
  const filter = {};

  if (status && status !== 'all') {
    filter.status = status;
  }
  if (priority && priority !== 'all') {
    filter.priorityLevel = priority.toUpperCase();
  }
  if (search) {
    filter.$or = [
      { orderId: { $regex: search, $options: 'i' } },
      { customerName: { $regex: search, $options: 'i' } },
      { 'items.medicineName': { $regex: search, $options: 'i' } }
    ];
  }

  const skip = (page - 1) * limit;
  const orders = await Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit, 10));
  const total = await Order.countDocuments(filter);

  return {
    orders,
    total,
    page: parseInt(page, 10),
    pages: Math.ceil(total / limit)
  };
};

const getOrderById = async (orderId) => {
  const order = await Order.findOne({ $or: [{ orderId }, { _id: orderId.match(/^[0-9a-fA-F]{24}$/) ? orderId : null }] });
  if (!order) throw new Error(`Order ${orderId} not found`);

  const pickerTask = await PickerTask.findOne({ orderId: order.orderId });

  return {
    order,
    pickerTask
  };
};

const overrideOrderAllocation = async (orderId, newBatchNumber, notes = '') => {
  const order = await Order.findOne({ orderId });
  if (!order) throw new Error(`Order ${orderId} not found`);

  order.allocationStatus = 'OVERRIDDEN';
  order.notes = notes || `Manager manual override to Batch ${newBatchNumber}`;

  if (order.items.length > 0) {
    order.items[0].batchNumber = newBatchNumber;
  }

  await order.save();
  emitOrderUpdated(order);

  return order;
};

const dispatchOrder = async (orderId) => {
  const order = await Order.findOne({ orderId });
  if (!order) throw new Error(`Order ${orderId} not found`);

  order.status = 'DISPATCHED';
  await order.save();

  await WarehouseEvent.create({
    eventType: 'ORDER_DISPATCHED',
    entityId: order.orderId,
    payload: { customer: order.customerName, dispatchedAt: new Date() }
  });

  emitOrderUpdated(order);
  return order;
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  overrideOrderAllocation,
  dispatchOrder
};
