const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: [true, 'El nombre completo es obligatorio'],
    trim: true
  },
  correo: {
    type: String,
    required: [true, 'El correo electrónico es obligatorio'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Por favor proporcione un correo válido']
  },
  passwordHash: {
    type: String,
    required: true
  },
  rolId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    required: true
  },
  rolNombre: {
    type: String,
    required: true,
    enum: ['Administrador', 'Vendedor', 'Consultor', 'Comprador']
  },
  activo: {
    type: Boolean,
    default: true // Baja lógica (Page 7)
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('User', userSchema);
