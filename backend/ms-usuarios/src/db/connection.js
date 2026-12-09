const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

let isConnectedToMongo = false;

// Almacén en memoria de respaldo para desarrollo inicial o sin conexión Atlas inmediata
const memoryStore = {
  roles: [
    {
      _id: "673900000000000000000001",
      nombre: "Administrador",
      descripcion: "Control total del sistema, catálogo, usuarios, reportes e IA",
      permisos: ["usuarios:gestionar", "roles:gestionar", "productos:crear", "productos:editar", "productos:eliminar", "productos:leer", "ventas:crear", "ventas:leer", "reportes:avanzados", "reportes:exportar", "ia:chat", "ia:predicciones"]
    },
    {
      _id: "673900000000000000000002",
      nombre: "Vendedor",
      descripcion: "Registro de ventas, consulta de inventario y asistente virtual",
      permisos: ["productos:leer", "ventas:crear", "ventas:leer_propias", "ia:chat"]
    },
    {
      _id: "673900000000000000000003",
      nombre: "Consultor",
      descripcion: "Acceso de lectura a catálogos, reportes analíticos y predicciones",
      permisos: ["productos:leer", "ventas:leer", "reportes:avanzados", "ia:predicciones_lectura"]
    },
    {
      _id: "673900000000000000000004",
      nombre: "Comprador",
      descripcion: "Cliente final: consulta de catálogo, compras y asistente virtual",
      permisos: ["productos:leer", "ventas:crear", "ia:chat"]
    }
  ],
  usuarios: []
};

// Inicializar contraseñas por defecto en memoria
const salt = bcrypt.genSaltSync(10);
memoryStore.usuarios.push(
  {
    _id: "673900000000000000000010",
    nombre: "Kenneth Morán Gómez (Admin)",
    correo: "admin@vendia.mx",
    passwordHash: bcrypt.hashSync("Admin123!", salt),
    rolId: "673900000000000000000001",
    rolNombre: "Administrador",
    activo: true,
    createdAt: new Date("2026-10-01T08:00:00Z")
  },
  {
    _id: "673900000000000000000020",
    nombre: "Ana López (Vendedora)",
    correo: "vendedor@vendia.mx",
    passwordHash: bcrypt.hashSync("Vendedor123!", salt),
    rolId: "673900000000000000000002",
    rolNombre: "Vendedor",
    activo: true,
    createdAt: new Date("2026-10-05T09:30:00Z")
  },
  {
    _id: "673900000000000000000030",
    nombre: "Carlos Ramírez (Consultor)",
    correo: "consultor@vendia.mx",
    passwordHash: bcrypt.hashSync("Consultor123!", salt),
    rolId: "673900000000000000000003",
    rolNombre: "Consultor",
    activo: true,
    createdAt: new Date("2026-10-10T11:00:00Z")
  }
);

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('example') || uri.includes('localhost:27017')) {
    console.log('[ms-usuarios] Usando almacenamiento en memoria resiliente (Seeded con Admin, Vendedor y Consultor).');
    isConnectedToMongo = false;
    return;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000
    });
    isConnectedToMongo = true;
    console.log('[ms-usuarios] Conectado exitosamente a MongoDB Atlas.');
    await seedMongoAtlasIfEmpty();
  } catch (err) {
    console.warn(`[ms-usuarios] Aviso: No se pudo conectar a MongoDB Atlas (${err.message}).`);
    console.log('[ms-usuarios] Activando modo resiliente en memoria con datos completos de prueba.');
    isConnectedToMongo = false;
  }
}

async function seedMongoAtlasIfEmpty() {
  try {
    const Role = require('../models/Role');
    const User = require('../models/User');
    const roleCount = await Role.countDocuments();
    if (roleCount === 0) {
      console.log('[ms-usuarios] Sembrando roles iniciales en MongoDB Atlas...');
      await Role.insertMany(memoryStore.roles);
    }
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('[ms-usuarios] Sembrando usuarios iniciales en MongoDB Atlas...');
      await User.insertMany(memoryStore.usuarios);
    }
  } catch (e) {
    console.error('[ms-usuarios] Error sembrando datos en Atlas:', e.message);
  }
}

function getDatabaseStatus() {
  return {
    engine: isConnectedToMongo ? 'MongoDB Atlas Cloud' : 'In-Memory Resilient Store',
    connected: isConnectedToMongo,
    rolesCount: isConnectedToMongo ? null : memoryStore.roles.length,
    usuariosCount: isConnectedToMongo ? null : memoryStore.usuarios.length
  };
}

module.exports = {
  connectDB,
  memoryStore,
  getDatabaseStatus,
  isConnected: () => isConnectedToMongo
};
