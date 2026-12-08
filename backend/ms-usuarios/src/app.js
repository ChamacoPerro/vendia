const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const roleRoutes = require('./routes/roleRoutes');
const { getDatabaseStatus } = require('./db/connection');

const app = express();

app.use(cors());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use(express.json());

// Ruta obligatoria /health
app.get('/health', (req, res) => {
  res.status(200).json({
    servicio: 'ms-usuarios',
    status: 'OK',
    uptime: process.uptime(),
    database: getDatabaseStatus()
  });
});

// Rutas de autenticación y recursos
app.use('/auth', authRoutes);
app.use('/usuarios', userRoutes);
app.use('/roles', roleRoutes);

// Manejo 404
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado en ms-usuarios' });
});

module.exports = app;
