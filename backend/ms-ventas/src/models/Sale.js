const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema({
  productoId: { type: Number, required: true },
  sku: { type: String, required: true },
  nombre: { type: String, required: true },
  cantidad: { type: Number, required: true, min: 0.001 },
  unidadMedida: { type: String, default: 'pzas' },
  precioUnitario: { type: Number, required: true, min: 0 },
  subtotal: { type: Number, required: true }
}, { _id: false });

const saleSchema = new mongoose.Schema({
  folio: {
    type: String,
    required: true,
    unique: true
  },
  vendedorId: {
    type: String,
    required: true
  },
  vendedorNombre: {
    type: String,
    default: 'Vendedor VendIA'
  },
  fecha: {
    type: Date,
    default: Date.now
  },
  items: {
    type: [saleItemSchema],
    required: true,
    validate: [v => Array.isArray(v) && v.length > 0, 'La venta debe contener al menos un producto']
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  moneda: {
    type: String,
    default: 'MXN'
  },
  tipoCambioUSD: {
    type: Number,
    default: 0.052
  },
  totalUSD: {
    type: Number,
    default: 0
  },
  estado: {
    type: String,
    enum: ['completada', 'cancelada', 'reembolsada'],
    default: 'completada'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Sale', saleSchema);
