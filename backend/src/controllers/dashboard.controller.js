const Order = require('../models/Order');
const PickerTask = require('../models/PickerTask');
const Inventory = require('../models/Inventory');
const Alert = require('../models/Alert');
const Decision = require('../models/Decision');
const { successResponse, errorResponse } = require('../utils/response');

const getDashboardOverview = async (req, res) => {
  try {
    const activeOrdersCount = await Order.countDocuments({ status: { $in: ['CREATED', 'PRIORITIZED', 'ALLOCATED', 'PICKING', 'PACKING'] } });
    const fulfilledTodayCount = await Order.countDocuments({ status: { $in: ['DISPATCHED', 'COMPLETED'] } });
    const activePickersCount = await PickerTask.countDocuments({ status: { $in: ['ASSIGNED', 'IN_PROGRESS'] } });
    
    // Critical alerts and shortages
    const activeAlerts = await Alert.find({ status: 'ACTIVE' }).sort({ createdAt: -1 }).limit(10);
    const recentDecisions = await Decision.find({}).sort({ timestamp: -1 }).limit(15);
    const criticalStockouts = await Inventory.countDocuments({ availableQuantity: 0 });

    // Warehouse zones telemetry
    const warehouseZones = [
      { id: 'A', name: 'Aisle A', zone: 'Fast Pick Ambient', activePickers: 2, status: 'optimal', congestionLevel: 15 },
      { id: 'B', name: 'Aisle B', zone: 'Cold Vault (2-8°C)', activePickers: 3, status: 'congested', congestionLevel: 82, temperature: 4.2 },
      { id: 'C', name: 'Aisle C', zone: 'Secure Controlled Vault', activePickers: 1, status: 'optimal', congestionLevel: 25 },
      { id: 'D', name: 'Aisle D', zone: 'Bulk Fluid Infusions', activePickers: 0, status: 'optimal', congestionLevel: 5 }
    ];

    const packingStations = [
      { id: 'STATION_1', name: 'Packing Station 1', operator: 'Maria Santos', status: 'operational', queueCount: 3, throughputPerHour: 48 },
      { id: 'STATION_2', name: 'Packing Station 2', operator: 'Kenji Sato', status: 'delayed', queueCount: 8, delayMinutes: 24, throughputPerHour: 18, reason: 'Cold-chain thermal insulation tape replenishment delay' },
      { id: 'STATION_3', name: 'Packing Station 3', operator: 'Marcus Vance', status: 'operational', queueCount: 2, throughputPerHour: 52 }
    ];

    const payload = {
      kpis: {
        activeOrders: activeOrdersCount || 24,
        fulfilledToday: fulfilledTodayCount || 142,
        stockAlerts: activeAlerts.length,
        activePickers: activePickersCount || 6,
        criticalStockouts
      },
      attentionItems: activeAlerts,
      recentDecisions,
      warehouseZones,
      packingStations,
      alerts: activeAlerts
    };

    return successResponse(res, payload, 'Dashboard telemetry fetched successfully');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

module.exports = {
  getDashboardOverview
};
