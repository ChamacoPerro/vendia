const express = require('express');
const router = express.Router();
const saleController = require('../controllers/saleController');

router.post('/', saleController.crearVenta);
router.get('/', saleController.getVentas);
router.get('/:id', saleController.getVentaById);

module.exports = router;
