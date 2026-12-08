const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const saleRoutes = require('./routes/saleRoutes');
const currencyRoutes = require('./routes/currencyRoutes');
const { getDatabaseStatus } = require('./db/connection');

const app = express();

app.use(cors());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    servicio: 'ms-ventas',
    status: 'OK',
    uptime: process.uptime(),
    database: getDatabaseStatus(),
    externalApi: {
      servicio: 'Frankfurter (Divisas)',
      endpoint: process.env.FRANKFURTER_API_URL || 'https://api.frankfurter.app/latest'
    }
  });
});

app.use('/ventas', saleRoutes);
app.use('/divisas', currencyRoutes);

app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado en ms-ventas' });
});

module.exports = app;
