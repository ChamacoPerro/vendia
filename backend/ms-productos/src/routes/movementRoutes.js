const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

router.get('/', productController.getMovimientos);

module.exports = router;
