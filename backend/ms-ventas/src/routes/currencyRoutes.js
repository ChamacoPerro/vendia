const express = require('express');
const router = express.Router();
const saleController = require('../controllers/saleController');

router.get('/tasas', saleController.getTasasDivisas);

module.exports = router;
