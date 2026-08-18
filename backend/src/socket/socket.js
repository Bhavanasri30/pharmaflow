const { Server } = require('socket.io');
const logger = require('../utils/logger');

let io = null;

const initSocket = (httpServer, clientUrl) => {
  io = new Server(httpServer, {
    cors: {
      origin: '*', // Allow all origins for local dev / preview iframe
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket client connected: ${socket.id}`);

    socket.on('disconnect', () => {
      logger.info(`Socket client disconnected: ${socket.id}`);
    });

    socket.on('subscribe:warehouse', () => {
      socket.join('warehouse-operations');
      logger.info(`Client ${socket.id} subscribed to live warehouse telemetry`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    logger.warn('Socket.IO not initialized yet');
  }
  return io;
};

// Real-time broadcast helpers
const emitEvent = (eventName, data) => {
  if (io) {
    io.emit(eventName, {
      ...data,
      timestamp: new Date().toISOString()
    });
    logger.info(`[Socket Broadcast] -> ${eventName}`);
  }
};

const emitOrderNew = (order) => emitEvent('order:new', { order });
const emitOrderUpdated = (order) => emitEvent('order:updated', { order });
const emitInventoryUpdated = (inventory) => emitEvent('inventory:updated', { inventory });
const emitDecisionCreated = (decision) => emitEvent('decision:created', { decision });
const emitAlertCreated = (alert) => emitEvent('alert:created', { alert });
const emitAlertResolved = (alert) => emitEvent('alert:resolved', { alert });
const emitPickerTaskCreated = (task) => emitEvent('picker:task-created', { task });
const emitPickerTaskUpdated = (task) => emitEvent('picker:task-updated', { task });
const emitWarehouseUpdated = (warehouse) => emitEvent('warehouse:updated', { warehouse });
const emitAnalyticsUpdated = (analytics) => emitEvent('analytics:updated', { analytics });

module.exports = {
  initSocket,
  getIO,
  emitEvent,
  emitOrderNew,
  emitOrderUpdated,
  emitInventoryUpdated,
  emitDecisionCreated,
  emitAlertCreated,
  emitAlertResolved,
  emitPickerTaskCreated,
  emitPickerTaskUpdated,
  emitWarehouseUpdated,
  emitAnalyticsUpdated
};
