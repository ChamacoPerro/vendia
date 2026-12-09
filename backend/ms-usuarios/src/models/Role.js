const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: true,
    unique: true,
    enum: ['Administrador', 'Vendedor', 'Consultor', 'Comprador']
  },
  descripcion: {
    type: String,
    default: ''
  },
  permisos: {
    type: [String],
    default: []
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Role', roleSchema);
