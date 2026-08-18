const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventory.controller');

router.get('/', inventoryController.getInventory);
router.get('/:sku', inventoryController.getInventoryBySku);
router.post('/quarantine', inventoryController.quarantineBatch);
router.post('/release', inventoryController.releaseBatch);
router.post('/reorder', inventoryController.reorderStock);
router.post('/temperature', inventoryController.updateTemperature);

module.exports = router;
