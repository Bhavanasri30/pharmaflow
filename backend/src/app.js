const express = require('express');
const cors = require('cors');
const config = require('./config/env');

const dashboardRoutes = require('./routes/dashboard.routes');
const orderRoutes = require('./routes/order.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const pickerRoutes = require('./routes/picker.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const simulationRoutes = require('./routes/simulation.routes');
const notificationService = require('./services/notification.service');

const { errorHandler, notFoundHandler } = require('./middleware/error.middleware');
const { successResponse, errorResponse } = require('./utils/response');

const app = express();

// Middlewares
app.use(
  cors({
    origin: '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/api/health', (req, res) => {
  return successResponse(res, { status: 'healthy', uptime: process.uptime() }, 'PharmaFlow Operations Backend API Online');
});

// API Routes
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/picker', pickerRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/simulation', simulationRoutes);

// Direct Alert & Decision utility endpoints
app.get('/api/alerts', async (req, res) => {
  try {
    const alerts = await notificationService.getAlerts(req.query.status);
    return successResponse(res, alerts, 'Alerts retrieved');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
});

app.post('/api/alerts/:id/resolve', async (req, res) => {
  try {
    const alert = await notificationService.resolveAlert(req.params.id, req.body.notes);
    return successResponse(res, alert, 'Alert resolved');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
});

app.get('/api/decisions', async (req, res) => {
  try {
    const decisions = await notificationService.getRecentDecisions(req.query.limit || 30);
    return successResponse(res, decisions, 'Recent decisions retrieved');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
