const fs = require('fs');
const path = require('path');

const seedData = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed_data.json'), 'utf-8'));
const { categorias, proveedores, productos } = seedData;

// Paso 1: Categorias y Proveedores
let sql1 = `-- =============================================================================
-- PASO 1: Categorías y Proveedores
-- =============================================================================
TRUNCATE TABLE movimientos_inventario, productos, categorias, proveedores RESTART IDENTITY CASCADE;

INSERT INTO categorias (id, nombre, descripcion) VALUES
` + categorias.map(c => `(${c.id}, '${c.nombre.replace(/'/g, "''")}', '${c.descripcion.replace(/'/g, "''")}')`).join(',\n') + ';\n\n'
+ `INSERT INTO proveedores (id, nombre, contacto, telefono, correo, direccion) VALUES\n`
+ proveedores.map(p => `(${p.id}, '${p.nombre.replace(/'/g, "''")}', '${p.contacto.replace(/'/g, "''")}', '${p.telefono}', '${p.correo}', '${p.direccion.replace(/'/g, "''")}')`).join(',\n') + ';\n';

fs.writeFileSync(path.join(__dirname, 'seed_paso1_categorias_proveedores.sql'), sql1, 'utf-8');

// Paso 2: Productos 1 a 100
const prods1 = productos.slice(0, 100);
let sql2 = `-- =============================================================================
-- PASO 2: Productos 1 al 100 (Abarrotes, Bebidas y Limpieza)
-- =============================================================================
INSERT INTO productos (id, sku, nombre, descripcion, precio, stock, stock_minimo, categoria_id, proveedor_id, activo) VALUES
` + prods1.map(p => `(${p.id}, '${p.sku}', '${p.nombre.replace(/'/g, "''")}', '${p.descripcion.replace(/'/g, "''")}', ${p.precio.toFixed(2)}, ${p.stock}, ${p.stock_minimo}, ${p.categoria_id}, ${p.proveedor_id}, TRUE)`).join(',\n') + ';\n';

fs.writeFileSync(path.join(__dirname, 'seed_paso2_productos_1_a_100.sql'), sql2, 'utf-8');

// Paso 3: Productos 101 a 215 + Secuencias
const prods2 = productos.slice(100);
let sql3 = `-- =============================================================================
-- PASO 3: Productos 101 al 215 (Papelería, Cuidado Personal, Snacks, Electrónica)
-- =============================================================================
INSERT INTO productos (id, sku, nombre, descripcion, precio, stock, stock_minimo, categoria_id, proveedor_id, activo) VALUES
` + prods2.map(p => `(${p.id}, '${p.sku}', '${p.nombre.replace(/'/g, "''")}', '${p.descripcion.replace(/'/g, "''")}', ${p.precio.toFixed(2)}, ${p.stock}, ${p.stock_minimo}, ${p.categoria_id}, ${p.proveedor_id}, TRUE)`).join(',\n') + ';\n\n'
+ `SELECT setval('categorias_id_seq', (SELECT MAX(id) FROM categorias));\n`
+ `SELECT setval('proveedores_id_seq', (SELECT MAX(id) FROM proveedores));\n`
+ `SELECT setval('productos_id_seq', (SELECT MAX(id) FROM productos));\n\n`
+ `INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, stock_anterior, stock_posterior, motivo, usuario_ref)\n`
+ `SELECT id, 'entrada', stock, 0, stock, 'Carga inicial de inventario VendIA', 'sistema'\n`
+ `FROM productos;\n`;

fs.writeFileSync(path.join(__dirname, 'seed_paso3_productos_101_a_215.sql'), sql3, 'utf-8');

console.log('Archivos en partes creados exitosamente');
