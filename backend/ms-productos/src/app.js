const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const providerRoutes = require('./routes/providerRoutes');
const movementRoutes = require('./routes/movementRoutes');
const { getDatabaseStatus } = require('./db');

const app = express();

app.use(cors());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use(express.json());

// Health check con diagnóstico de PostgreSQL Supabase
app.get('/health', (req, res) => {
  res.status(200).json({
    servicio: 'ms-productos',
    status: 'OK',
    uptime: process.uptime(),
    database: getDatabaseStatus()
  });
});

app.use('/productos', productRoutes);
app.use('/categorias', categoryRoutes);
app.use('/proveedores', providerRoutes);
app.use('/movimientos', movementRoutes);

app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado en ms-productos' });
});

module.exports = app;
