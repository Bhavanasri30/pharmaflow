const express = require('express');
const router = express.Router();
const simulationController = require('../controllers/simulation.controller');

router.post('/emergency-order', simulationController.simulateEmergencyOrder);
router.post('/item-missing', simulationController.simulateItemMissing);
router.post('/item-damaged', simulationController.simulateItemDamaged);
router.post('/packing-delay', simulationController.simulatePackingDelay);
router.post('/low-stock', simulationController.simulateLowStock);
router.post('/batch-recall', simulationController.simulateBatchRecall);

module.exports = router;
