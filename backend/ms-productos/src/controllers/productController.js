const db = require('../db');
const { memoryDb } = db;
const isConnected = () => db.isConnected();

// Proxy dinámico para pool que garantiza el pool activo tras initDB()
const pool = new Proxy({}, {
  get: (target, prop) => {
    const p = db.getPool();
    if (!p) throw new Error('PostgreSQL Pool no inicializado');
    const val = p[prop];
    return typeof val === 'function' ? val.bind(p) : val;
  }
});

const UNIDADES_VALIDAS = new Set(['pzas', 'kg', 'L']);

function normalizarUnidad(u) {
  if (!u || typeof u !== 'string') return 'pzas';
  const clean = u.trim();
  if (clean.toLowerCase() === 'l' || clean.toLowerCase() === 'litro' || clean.toLowerCase() === 'litros') return 'L';
  if (clean.toLowerCase() === 'kg' || clean.toLowerCase() === 'kilo' || clean.toLowerCase() === 'kilos') return 'kg';
  return UNIDADES_VALIDAS.has(clean) ? clean : 'pzas';
}

function roundQty(val) {
  const num = parseFloat(val);
  if (Number.isNaN(num)) return 0;
  return Math.round(num * 1000) / 1000;
}

// -----------------------------------------------------------------------------
// Consultar productos con filtros y paginación
// -----------------------------------------------------------------------------
exports.getProductos = async (req, res) => {
  try {
    const { busqueda, categoria_id, activo, page = 1, limit = 50 } = req.query;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const offset = (pageNum - 1) * limitNum;

    if (isConnected()) {
      let query = `
        SELECT p.*, c.nombre as categoria_nombre, pr.nombre as proveedor_nombre
        FROM productos p
        LEFT JOIN categorias c ON p.categoria_id = c.id
        LEFT JOIN proveedores pr ON p.proveedor_id = pr.id
        WHERE 1=1
      `;
      const params = [];
      let paramIdx = 1;

      if (activo !== undefined) {
        query += ` AND p.activo = $${paramIdx++}`;
        params.push(activo === 'true');
      } else {
        query += ` AND p.activo = TRUE`;
      }

      const catId = Array.isArray(categoria_id) ? categoria_id[0] : categoria_id;
      if (catId && !isNaN(parseInt(catId, 10))) {
        query += ` AND p.categoria_id = $${paramIdx++}`;
        params.push(parseInt(catId, 10));
      }

      const searchStr = Array.isArray(busqueda) ? busqueda[0] : busqueda;
      if (searchStr && typeof searchStr === 'string' && searchStr.trim()) {
        const cleanSearch = searchStr.trim();
        query += ` AND (
          p.nombre ILIKE $${paramIdx} 
          OR p.sku ILIKE $${paramIdx}
          OR translate(lower(p.nombre), 'áéíóúüñ', 'aeiouun') ILIKE translate(lower($${paramIdx}), 'áéíóúüñ', 'aeiouun')
        )`;
        params.push(`%${cleanSearch}%`);
        paramIdx++;
      }

      const countResult = await pool.query(`SELECT COUNT(*) FROM (${query}) AS total_sub`, params);
      const total = parseInt(countResult.rows[0].count, 10);

      const sortOrder = req.query.orden === 'asc' ? 'ASC' : 'DESC';
      query += ` ORDER BY p.id ${sortOrder} LIMIT $${paramIdx++} OFFSET $${paramIdx++}`;
      params.push(limitNum, offset);

      const result = await pool.query(query, params);

      return res.status(200).json({
        total,
        pagina: pageNum,
        limite: limitNum,
        totalPaginas: Math.ceil(total / limitNum),
        productos: result.rows
      });
    } else {
      // Modo memoria resiliente
      let prods = [...memoryDb.productos];

      if (activo !== undefined) {
        const boolActivo = activo === 'true';
        prods = prods.filter(p => p.activo === boolActivo);
      } else {
        prods = prods.filter(p => p.activo === true);
      }

      const catIdMem = Array.isArray(categoria_id) ? categoria_id[0] : categoria_id;
      if (catIdMem && !isNaN(parseInt(catIdMem, 10))) {
        prods = prods.filter(p => String(p.categoria_id) === String(catIdMem));
      }

      const searchStrMem = Array.isArray(busqueda) ? busqueda[0] : busqueda;
      const sortDir = req.query.orden === 'asc' ? 1 : -1;
      if (searchStrMem && typeof searchStrMem === 'string' && searchStrMem.trim()) {
        const stripAccents = (str) => (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const sNorm = stripAccents(searchStrMem.trim());
        const escaped = sNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const wordExactRe = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`);
        const wordPrefixRe = new RegExp(`(?:^|[^a-z0-9])${escaped}`);

        prods = prods
          .map(p => {
            const nameNorm = stripAccents(p.nombre);
            const skuNorm = stripAccents(p.sku);
            let score = 0;
            if (skuNorm === sNorm || wordExactRe.test(nameNorm)) score = 3;
            else if (skuNorm.includes(sNorm) || wordPrefixRe.test(nameNorm)) score = 2;
            else if (sNorm.length >= 4 && nameNorm.includes(sNorm)) score = 1;
            return { prod: p, score };
          })
          .filter(x => x.score > 0)
          .sort((a, b) => (b.score - a.score) || ((a.prod.id - b.prod.id) * sortDir))
          .map(x => x.prod);
      } else {
        prods.sort((a, b) => (a.id - b.id) * sortDir);
      }

      const total = prods.length;
      const paginated = prods.slice(offset, offset + limitNum).map(p => {
        const cat = memoryDb.categorias.find(c => c.id === p.categoria_id);
        const prov = memoryDb.proveedores.find(pr => pr.id === p.proveedor_id);
        return {
          ...p,
          unidad_medida: p.unidad_medida || 'pzas',
          categoria_nombre: cat ? cat.nombre : 'General',
          proveedor_nombre: prov ? prov.nombre : 'Distribuidor'
        };
      });

      return res.status(200).json({
        total,
        pagina: pageNum,
        limite: limitNum,
        totalPaginas: Math.ceil(total / limitNum),
        productos: paginated
      });
    }
  } catch (err) {
    console.error('[ms-productos] Error getProductos:', err);
    return res.status(500).json({ error: 'Error al consultar catálogo de productos' });
  }
};

// -----------------------------------------------------------------------------
// Obtener producto por ID
// -----------------------------------------------------------------------------
exports.getProductoById = async (req, res) => {
  try {
    const { id } = req.params;
    const prodId = parseInt(id, 10);

    if (isConnected()) {
      const q = `
        SELECT p.*, c.nombre as categoria_nombre, pr.nombre as proveedor_nombre
        FROM productos p
        LEFT JOIN categorias c ON p.categoria_id = c.id
        LEFT JOIN proveedores pr ON p.proveedor_id = pr.id
        WHERE p.id = $1
      `;
      const result = await pool.query(q, [prodId]);
      if (result.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
      return res.status(200).json(result.rows[0]);
    } else {
      const p = memoryDb.productos.find(x => x.id === prodId);
      if (!p) return res.status(404).json({ error: 'Producto no encontrado' });
      const cat = memoryDb.categorias.find(c => c.id === p.categoria_id);
      const prov = memoryDb.proveedores.find(pr => pr.id === p.proveedor_id);
      return res.status(200).json({
        ...p,
        unidad_medida: p.unidad_medida || 'pzas',
        categoria_nombre: cat ? cat.nombre : 'General',
        proveedor_nombre: prov ? prov.nombre : 'Distribuidor'
      });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Error al obtener producto' });
  }
};

// -----------------------------------------------------------------------------
// Crear producto (Administrador)
// -----------------------------------------------------------------------------
exports.crearProducto = async (req, res) => {
  try {
    const { sku, nombre, descripcion, precio, stock, stock_minimo, categoria_id, proveedor_id, unidad_medida } = req.body;
    const unidad = normalizarUnidad(unidad_medida);

    if (!sku || !nombre || precio === undefined || stock === undefined) {
      return res.status(400).json({ error: 'Campos requeridos: sku, nombre, precio, stock' });
    }

    if (precio <= 0) return res.status(400).json({ error: 'El precio debe ser mayor a 0 (CHECK precio > 0)' });
    if (stock < 0) return res.status(400).json({ error: 'El stock no puede ser negativo (CHECK stock >= 0)' });

    if (isConnected()) {
      const q = `
        INSERT INTO productos (sku, nombre, descripcion, precio, stock, stock_minimo, categoria_id, proveedor_id, unidad_medida, activo)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
        RETURNING *
      `;
      const result = await pool.query(q, [sku, nombre, descripcion || '', precio, roundQty(stock), roundQty(stock_minimo || 5), categoria_id || 1, proveedor_id || 1, unidad]);
      return res.status(201).json({ mensaje: 'Producto creado exitosamente', producto: result.rows[0] });
    } else {
      if (memoryDb.productos.some(p => p.sku === sku)) {
        return res.status(409).json({ error: 'Ya existe un producto con el SKU proporcionado' });
      }

      const newId = memoryDb.productos.length > 0 ? Math.max(...memoryDb.productos.map(p => p.id)) + 1 : 1;
      const nuevo = {
        id: newId,
        sku,
        nombre,
        descripcion: descripcion || '',
        precio: parseFloat(precio),
        stock: roundQty(stock),
        stock_minimo: roundQty(stock_minimo !== undefined ? stock_minimo : 5),
        categoria_id: parseInt(categoria_id || 1, 10),
        proveedor_id: parseInt(proveedor_id || 1, 10),
        unidad_medida: unidad,
        activo: true,
        created_at: new Date()
      };
      memoryDb.productos.push(nuevo);
      return res.status(201).json({ mensaje: 'Producto creado exitosamente (resiliente)', producto: nuevo });
    }
  } catch (err) {
    console.error('[ms-productos] Error crearProducto:', err);
    return res.status(500).json({ error: 'Error al crear producto', detalle: err.message });
  }
};

// -----------------------------------------------------------------------------
// Actualizar producto
// -----------------------------------------------------------------------------
exports.actualizarProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const prodId = parseInt(id, 10);
    const { nombre, descripcion, precio, stock, stock_minimo, categoria_id, proveedor_id, activo, unidad_medida } = req.body;
    const unidad = unidad_medida !== undefined ? normalizarUnidad(unidad_medida) : undefined;

    if (precio !== undefined && precio <= 0) {
      return res.status(400).json({ error: 'El precio debe ser mayor a 0' });
    }
    if (stock !== undefined && stock < 0) {
      return res.status(400).json({ error: 'El stock no puede ser negativo' });
    }

    if (isConnected()) {
      const q = `
        UPDATE productos
        SET nombre = COALESCE($1, nombre),
            descripcion = COALESCE($2, descripcion),
            precio = COALESCE($3, precio),
            stock = COALESCE($4, stock),
            stock_minimo = COALESCE($5, stock_minimo),
            categoria_id = COALESCE($6, categoria_id),
            proveedor_id = COALESCE($7, proveedor_id),
            unidad_medida = COALESCE($8, unidad_medida),
            activo = COALESCE($9, activo)
        WHERE id = $10
        RETURNING *
      `;
      const result = await pool.query(q, [nombre, descripcion, precio, stock, stock_minimo, categoria_id, proveedor_id, unidad, activo, prodId]);
      if (result.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
      return res.status(200).json({ mensaje: 'Producto actualizado exitosamente', producto: result.rows[0] });
    } else {
      const idx = memoryDb.productos.findIndex(p => p.id === prodId);
      if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado' });

      if (nombre !== undefined) memoryDb.productos[idx].nombre = nombre;
      if (descripcion !== undefined) memoryDb.productos[idx].descripcion = descripcion;
      if (precio !== undefined) memoryDb.productos[idx].precio = parseFloat(precio);
      if (stock !== undefined) memoryDb.productos[idx].stock = roundQty(stock);
      if (stock_minimo !== undefined) memoryDb.productos[idx].stock_minimo = roundQty(stock_minimo);
      if (categoria_id !== undefined) memoryDb.productos[idx].categoria_id = parseInt(categoria_id, 10);
      if (proveedor_id !== undefined) memoryDb.productos[idx].proveedor_id = parseInt(proveedor_id, 10);
      if (unidad !== undefined) memoryDb.productos[idx].unidad_medida = unidad;
      if (activo !== undefined) memoryDb.productos[idx].activo = activo;

      return res.status(200).json({ mensaje: 'Producto actualizado exitosamente (resiliente)', producto: memoryDb.productos[idx] });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Error al actualizar producto' });
  }
};

// -----------------------------------------------------------------------------
// Eliminar producto (Baja lógica)
// -----------------------------------------------------------------------------
exports.eliminarProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const prodId = parseInt(id, 10);

    if (isConnected()) {
      const q = `UPDATE productos SET activo = FALSE WHERE id = $1 RETURNING id, nombre, activo`;
      const result = await pool.query(q, [prodId]);
      if (result.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
      return res.status(200).json({ mensaje: 'Producto desactivado (baja lógica)', producto: result.rows[0] });
    } else {
      const idx = memoryDb.productos.findIndex(p => p.id === prodId);
      if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado' });
      memoryDb.productos[idx].activo = false;
      return res.status(200).json({ mensaje: 'Producto desactivado (baja lógica en memoria)' });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Error al eliminar producto' });
  }
};

// -----------------------------------------------------------------------------
// CONTROL ESTRICTO DE INVENTARIO: Descuento Atómico (Page 6 del PDF)
// UPDATE productos SET stock = stock - :cantidad WHERE id = :id AND stock >= :cantidad;
// -----------------------------------------------------------------------------
exports.descontarInventario = async (req, res) => {
  const { items, venta_ref, usuario_ref } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Se requiere una lista de items con productoId y cantidad' });
  }

  if (isConnected()) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const actualizados = [];

      for (const item of items) {
        const prodId = parseInt(item.productoId, 10);
        const cant = roundQty(item.cantidad);

        if (cant <= 0) {
          throw new Error(`Cantidad inválida para producto ID ${prodId}`);
        }

        // Instrucción atómica especificada en el documento (Página 6)
        const updateQ = `
          UPDATE productos
          SET stock = stock - $1
          WHERE id = $2 AND stock >= $1 AND activo = TRUE
          RETURNING id, sku, nombre, stock, stock_minimo
        `;
        const resUpdate = await client.query(updateQ, [cant, prodId]);

        if (resUpdate.rowCount === 0) {
          // Obtener existencias actuales para informar al usuario
          const checkQ = await client.query('SELECT id, nombre, stock FROM productos WHERE id = $1', [prodId]);
          const actualStock = checkQ.rows[0] ? checkQ.rows[0].stock : 0;
          throw new Error(`Stock insuficiente para el producto '${checkQ.rows[0]?.nombre || prodId}'. Solicitado: ${cant}, Disponible: ${actualStock}`);
        }

        const prodActualizado = resUpdate.rows[0];
        actualizados.push(prodActualizado);

        // Registrar en bitácora de movimientos_inventario
        const logQ = `
          INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, stock_anterior, stock_posterior, venta_ref, usuario_ref)
          VALUES ($1, 'venta', $2, $3, $4, $5, $6)
        `;
        await client.query(logQ, [
          prodId,
          cant,
          prodActualizado.stock + cant,
          prodActualizado.stock,
          venta_ref || 'V-PENDING',
          usuario_ref || 'vendedor'
        ]);
      }

      await client.query('COMMIT');
      return res.status(200).json({
        status: 'OK',
        mensaje: 'Inventario descontado exitosamente',
        productosActualizados: actualizados
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.warn('[ms-productos] Fallo en descuento de inventario:', err.message);
      return res.status(409).json({
        error: 'Conflicto de inventario',
        mensaje: err.message
      });
    } finally {
      client.release();
    }
  } else {
    // Transacción atómica simulada en memoria
    const stagedChanges = [];

    for (const item of items) {
      const prodId = parseInt(item.productoId, 10);
      const cant = roundQty(item.cantidad);
      const prod = memoryDb.productos.find(p => p.id === prodId && p.activo);

      if (!prod) {
        return res.status(404).json({ error: `Producto ID ${prodId} no encontrado o inactivo` });
      }

      if (cant <= 0) {
        return res.status(400).json({ error: `Cantidad inválida para '${prod.nombre}'` });
      }

      if (prod.stock + 1e-6 < cant) {
        return res.status(409).json({
          error: 'Conflicto de inventario',
          mensaje: `Stock insuficiente para '${prod.nombre}'. Solicitado: ${cant} ${prod.unidad_medida || 'pzas'}, Disponible: ${prod.stock} ${prod.unidad_medida || 'pzas'}`,
          productoId: prod.id,
          disponible: prod.stock,
          solicitado: cant
        });
      }

      stagedChanges.push({ prod, cant, stockAnterior: prod.stock, stockPosterior: roundQty(prod.stock - cant) });
    }

    // Aplicar todos los cambios si no hubo error
    const actualizados = stagedChanges.map(({ prod, cant, stockAnterior, stockPosterior }) => {
      prod.stock = stockPosterior;
      memoryDb.movimientos.push({
        id: memoryDb.movimientos.length + 1,
        producto_id: prod.id,
        tipo: 'venta',
        cantidad: cant,
        stock_anterior: stockAnterior,
        stock_posterior: stockPosterior,
        venta_ref: venta_ref || 'V-PENDING',
        fecha: new Date()
      });
      return { id: prod.id, sku: prod.sku, nombre: prod.nombre, stock: prod.stock };
    });

    return res.status(200).json({
      status: 'OK',
      mensaje: 'Inventario descontado exitosamente (modo resiliente)',
      productosActualizados: actualizados
    });
  }
};

// -----------------------------------------------------------------------------
// PATRÓN DE COMPENSACIÓN (SAGA / ROLLBACK DISTRIBUIDO) (Page 5, 3.4 del PDF)
// Si el guardado de la venta falla en MongoDB, se devuelve el stock a PostgreSQL
// -----------------------------------------------------------------------------
exports.compensarInventario = async (req, res) => {
  const { items, venta_ref, motivo } = req.body;

  if (!items || !Array.isArray(items)) {
    return res.status(400).json({ error: 'Se requiere la lista de items a compensar' });
  }

  try {
    if (isConnected()) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        for (const item of items) {
          const prodId = parseInt(item.productoId, 10);
          const cant = roundQty(item.cantidad);

          const resUpdate = await client.query(
            `UPDATE productos SET stock = stock + $1 WHERE id = $2 RETURNING id, stock`,
            [cant, prodId]
          );

          if (resUpdate.rows.length > 0) {
            const row = resUpdate.rows[0];
            await client.query(
              `INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, stock_anterior, stock_posterior, venta_ref, motivo)
               VALUES ($1, 'compensacion', $2, $3, $4, $5, $6)`,
              [prodId, cant, row.stock - cant, row.stock, venta_ref, motivo || 'Fallo al persistir venta en MongoDB']
            );
          }
        }
        await client.query('COMMIT');
        return res.status(200).json({ mensaje: 'Compensación de inventario ejecutada con éxito en PostgreSQL' });
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    } else {
      for (const item of items) {
        const prod = memoryDb.productos.find(p => p.id === parseInt(item.productoId, 10));
        if (prod) {
          const anterior = prod.stock;
          const cant = roundQty(item.cantidad);
          prod.stock = roundQty(prod.stock + cant);
          memoryDb.movimientos.push({
            id: memoryDb.movimientos.length + 1,
            producto_id: prod.id,
            tipo: 'compensacion',
            cantidad: cant,
            stock_anterior: anterior,
            stock_posterior: prod.stock,
            venta_ref,
            motivo: motivo || 'Fallo de orquestación',
            fecha: new Date()
          });
        }
      }
      return res.status(200).json({ mensaje: 'Compensación de inventario ejecutada con éxito (resiliente)' });
    }
  } catch (err) {
    console.error('[ms-productos] Error en compensarInventario:', err);
    return res.status(500).json({ error: 'Error al ejecutar compensación de inventario' });
  }
};

// -----------------------------------------------------------------------------
// Categorías, Proveedores y Auditoría
// -----------------------------------------------------------------------------
exports.getCategorias = async (req, res) => {
  try {
    if (isConnected()) {
      const r = await pool.query('SELECT * FROM categorias WHERE activo = TRUE ORDER BY nombre ASC');
      return res.status(200).json(r.rows);
    } else {
      return res.status(200).json(memoryDb.categorias);
    }
  } catch (e) {
    return res.status(500).json({ error: 'Error al obtener categorías' });
  }
};

exports.getProveedores = async (req, res) => {
  try {
    if (isConnected()) {
      const r = await pool.query('SELECT * FROM proveedores WHERE activo = TRUE ORDER BY nombre ASC');
      return res.status(200).json(r.rows);
    } else {
      return res.status(200).json(memoryDb.proveedores);
    }
  } catch (e) {
    return res.status(500).json({ error: 'Error al obtener proveedores' });
  }
};

exports.getMovimientos = async (req, res) => {
  try {
    const { producto_id, limit = 50 } = req.query;
    if (isConnected()) {
      let q = `
        SELECT m.*, p.nombre as producto_nombre, p.sku
        FROM movimientos_inventario m
        JOIN productos p ON m.producto_id = p.id
      `;
      const params = [];
      if (producto_id) {
        q += ' WHERE m.producto_id = $1';
        params.push(parseInt(producto_id, 10));
      }
      q += ` ORDER BY m.fecha DESC LIMIT ${parseInt(limit, 10)}`;
      const r = await pool.query(q, params);
      return res.status(200).json(r.rows);
    } else {
      let movs = [...memoryDb.movimientos];
      if (producto_id) {
        movs = movs.filter(m => m.producto_id === parseInt(producto_id, 10));
      }
      return res.status(200).json(movs.slice(-parseInt(limit, 10)).reverse());
    }
  } catch (e) {
    return res.status(500).json({ error: 'Error al obtener auditoría de movimientos' });
  }
};
