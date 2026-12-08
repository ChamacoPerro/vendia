require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

let pool = null;
let isConnectedToPostgres = false;

// Cargar catálogo de 215 productos del seed
let seedData = { categorias: [], proveedores: [], productos: [] };
try {
  const seedPath = path.resolve(__dirname, '../../../../database/postgresql/seed_data.json');
  if (fs.existsSync(seedPath)) {
    seedData = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));
  }
} catch (e) {
  console.warn('[ms-productos] No se pudo leer seed_data.json directo, inicializando vacío');
}

// Almacén en memoria estructurado (Copia de trabajo de los 215 productos)
const memoryDb = {
  categorias: [...seedData.categorias],
  proveedores: [...seedData.proveedores],
  productos: seedData.productos.map(p => ({ unidad_medida: 'pzas', ...p })),
  movimientos: []
};

async function initDB() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || connectionString.includes('localhost:5432')) {
    console.log(`[ms-productos] Usando catálogo en memoria (${memoryDb.productos.length} productos inicializados).`);
    isConnectedToPostgres = false;
    return;
  }

  try {
    pool = new Pool({
      connectionString,
      ssl: connectionString.includes('supabase') ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: 4000
    });

    const client = await pool.connect();
    await client.query("ALTER TABLE productos ADD COLUMN IF NOT EXISTS unidad_medida VARCHAR(10) DEFAULT 'pzas'").catch(() => {});
    await client.query("ALTER TABLE productos ALTER COLUMN stock TYPE NUMERIC(10,3), ALTER COLUMN stock_minimo TYPE NUMERIC(10,3)").catch(() => {});
    await client.query("ALTER TABLE movimientos_inventario ALTER COLUMN cantidad TYPE NUMERIC(10,3), ALTER COLUMN stock_anterior TYPE NUMERIC(10,3), ALTER COLUMN stock_posterior TYPE NUMERIC(10,3)").catch(() => {});
    const res = await client.query('SELECT COUNT(*) FROM productos');
    client.release();
    isConnectedToPostgres = true;
    console.log(`[ms-productos] Conectado exitosamente a PostgreSQL (Supabase). Productos en BD: ${res.rows[0].count}`);
  } catch (err) {
    console.warn(`[ms-productos] Aviso: No se pudo conectar a PostgreSQL (${err.message}).`);
    console.log(`[ms-productos] Modo resiliente activado: ${memoryDb.productos.length} productos listos en memoria.`);
    isConnectedToPostgres = false;
  }
}

function getDatabaseStatus() {
  return {
    engine: isConnectedToPostgres ? 'PostgreSQL Supabase Cloud' : 'In-Memory Resilient Store',
    connected: isConnectedToPostgres,
    totalProductos: isConnectedToPostgres ? 'En nube' : memoryDb.productos.length,
    totalCategorias: isConnectedToPostgres ? 'En nube' : memoryDb.categorias.length
  };
}

const db = {
  initDB,
  get pool() {
    return pool;
  },
  getPool: () => pool,
  memoryDb,
  getDatabaseStatus,
  isConnected: () => isConnectedToPostgres
};

module.exports = db;
