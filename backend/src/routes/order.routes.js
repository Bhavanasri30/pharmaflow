const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');

router.post('/', orderController.createOrder);
router.get('/', orderController.getOrders);
router.get('/:id', orderController.getOrderById);
router.post('/:id/override', orderController.overrideOrderAllocation);
router.post('/:id/dispatch', orderController.dispatchOrder);

module.exports = router;
