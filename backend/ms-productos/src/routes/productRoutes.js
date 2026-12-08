const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

router.get('/', productController.getProductos);
router.get('/:id', productController.getProductoById);
router.post('/', productController.crearProducto);
router.put('/:id', productController.actualizarProducto);
router.delete('/:id', productController.eliminarProducto);

// Endpoints críticos de inventario y compensación
router.post('/descontar', productController.descontarInventario);
router.post('/compensar', productController.compensarInventario);

module.exports = router;
