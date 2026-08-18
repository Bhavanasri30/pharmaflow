/**
 * PharmaFlow Notification & Alert Service
 */

const Alert = require('../models/Alert');
const Decision = require('../models/Decision');
const { emitAlertResolved } = require('../socket/socket');

const getAlerts = async (status = 'ACTIVE') => {
  const filter = status === 'all' ? {} : { status };
  return await Alert.find(filter).sort({ createdAt: -1 });
};

const resolveAlert = async (alertId, resolutionNotes = 'Resolved by operator') => {
  const alert = await Alert.findById(alertId);
  if (!alert) throw new Error(`Alert ${alertId} not found`);

  alert.status = 'RESOLVED';
  alert.resolvedAt = new Date();
  alert.resolutionNotes = resolutionNotes;
  await alert.save();

  emitAlertResolved(alert);
  return alert;
};

const getRecentDecisions = async (limit = 20) => {
  return await Decision.find({}).sort({ timestamp: -1 }).limit(parseInt(limit, 10));
};

module.exports = {
  getAlerts,
  resolveAlert,
  getRecentDecisions
};
