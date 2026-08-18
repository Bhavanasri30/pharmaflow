const express = require('express');
const router = express.Router();
const pickerController = require('../controllers/picker.controller');

router.get('/tasks', pickerController.getPickerTasks);
router.get('/tasks/:id', pickerController.getPickerTaskById);
router.post('/tasks/:id/pick', pickerController.confirmPick);
router.post('/tasks/:id/missing', pickerController.reportMissing);
router.post('/tasks/:id/damaged', pickerController.reportDamaged);

module.exports = router;
