const axios = require('axios');
const Sale = require('../models/Sale');
const { getExchangeRates } = require('../services/currencyService');
const { isConnected, memorySales } = require('../db/connection');

const rawProdUrl = (process.env.MS_PRODUCTOS_URL || 'http://localhost:3002').trim().replace(/\/+$/, '');
const rawProdHost = rawProdUrl.split(':')[0];
const MS_PRODUCTOS_URL = /^https?:\/\//i.test(rawProdUrl)
  ? rawProdUrl
  : (rawProdHost.includes('.') ? `https://${rawProdUrl}` : `https://${rawProdHost}.onrender.com`);

// -----------------------------------------------------------------------------
// FLUJO CRÍTICO: REGISTRAR UNA VENTA CON ORQUESTACIÓN Y COMPENSACIÓN (Page 5, 3.4)
// -----------------------------------------------------------------------------
exports.crearVenta = async (req, res) => {
  const { items, moneda = 'MXN' } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: 'Venta vacía',
      mensaje: 'La venta debe contener al menos un producto'
    });
  }

  // 1. Obtener identidad del vendedor inyectada por el Gateway
  const vendedorId = req.headers['x-user-id'] || '673900000000000000000020';
  const vendedorNombre = req.headers['x-user-name']
    ? decodeURIComponent(req.headers['x-user-name'])
    : 'Ana López (Vendedora)';

  // 2. Calcular subtotales y total (soporta enteros para piezas y decimales para kg / L)
  let totalMXN = 0;
  const processedItems = items.map(item => {
    const cantRaw = parseFloat(item.cantidad);
    const cant = Number.isNaN(cantRaw) ? 0 : Math.round(cantRaw * 1000) / 1000;
    const precio = parseFloat(item.precioUnitario);
    const subtotal = parseFloat((cant * precio).toFixed(2));
    totalMXN += subtotal;
    return {
      productoId: parseInt(item.productoId, 10),
      sku: item.sku || `PROD-${item.productoId}`,
      nombre: item.nombre || 'Producto VendIA',
      cantidad: cant,
      unidadMedida: item.unidadMedida || 'pzas',
      precioUnitario: precio,
      subtotal
    };
  });
  if (processedItems.some(i => i.cantidad <= 0)) {
    return res.status(400).json({
      error: 'Cantidad inválida',
      mensaje: 'Todas las cantidades de venta deben ser mayores a 0'
    });
  }
  totalMXN = parseFloat(totalMXN.toFixed(2));

  // 3. Generar Folio único de venta
  let nextSeq = 116;
  if (isConnected()) {
    const count = await Sale.countDocuments();
    nextSeq = count + 101;
  } else {
    nextSeq = memorySales.length + 101;
  }
  const folio = `V-${String(nextSeq).padStart(6, '0')}`;

  // 4. Consultar servicio REST externo (Frankfurter API) para conversión de divisas
  const fxData = await getExchangeRates();
  const rateUSD = fxData.rates.USD || 0.052;
  const totalUSD = parseFloat((totalMXN * rateUSD).toFixed(2));

  // 5. Paso Crítico: Solicitar a ms-productos el descuento atómico de inventario
  let deduccionExitosa = false;
  try {
    const respDescuento = await axios.post(`${MS_PRODUCTOS_URL}/productos/descontar`, {
      items: processedItems.map(i => ({ productoId: i.productoId, cantidad: i.cantidad })),
      venta_ref: folio,
      usuario_ref: vendedorNombre
    }, { timeout: 45000 });

    if (respDescuento.status === 200) {
      deduccionExitosa = true;
    }
  } catch (err) {
    // Si ms-productos rechaza por falta de existencias (409) o error
    const status = err.response ? err.response.status : 503;
    const msg = err.response && err.response.data
      ? err.response.data.mensaje || err.response.data.error
      : 'Error al comunicarse con ms-productos';

    return res.status(status).json({
      error: 'Venta rechazada por inventario',
      mensaje: msg,
      folio
    });
  }

  // 6. Si el descuento fue exitoso, guardar la venta en MongoDB Atlas
  try {
    const ventaData = {
      folio,
      vendedorId,
      vendedorNombre,
      fecha: new Date(),
      items: processedItems,
      total: totalMXN,
      moneda: 'MXN',
      tipoCambioUSD: rateUSD,
      totalUSD: totalUSD,
      estado: 'completada'
    };

    if (isConnected()) {
      const nuevaVenta = new Sale(ventaData);
      await nuevaVenta.save();
      return res.status(201).json({
        mensaje: 'Venta registrada exitosamente en MongoDB Atlas',
        venta: nuevaVenta,
        divisas: { monedaBase: 'MXN', totalMXN, totalUSD, tasaAplicada: rateUSD, fuente: fxData.fuente }
      });
    } else {
      const nuevaVenta = {
        _id: `673910000000000000000${nextSeq}`,
        ...ventaData,
        createdAt: new Date()
      };
      memorySales.push(nuevaVenta);
      return res.status(201).json({
        mensaje: 'Venta registrada exitosamente (resiliente)',
        venta: nuevaVenta,
        divisas: { monedaBase: 'MXN', totalMXN, totalUSD, tasaAplicada: rateUSD, fuente: fxData.fuente }
      });
    }
  } catch (errGuardado) {
    console.error(`[ms-ventas] ¡FALLO CRÍTICO al guardar venta ${folio} en MongoDB! Ejecutando compensación...`, errGuardado.message);

    // 7. PATRÓN DE COMPENSACIÓN (SAGA): Restaurar unidades al inventario en PostgreSQL
    if (deduccionExitosa) {
      try {
        await axios.post(`${MS_PRODUCTOS_URL}/productos/compensar`, {
          items: processedItems.map(i => ({ productoId: i.productoId, cantidad: i.cantidad })),
          venta_ref: folio,
          motivo: `Compensación automática por fallo en MongoDB: ${errGuardado.message}`
        }, { timeout: 45000 });
        console.log(`[ms-ventas] Compensación completada con éxito para ${folio}`);
      } catch (errCompensacion) {
        console.error(`[ms-ventas] ERROR GRAVE: Falló la compensación para ${folio}:`, errCompensacion.message);
      }
    }

    return res.status(500).json({
      error: 'Error al registrar venta',
      mensaje: 'Ocurrió un error al guardar la venta. Se aplicó compensación automática de inventario para mantener consistencia.',
      detalle: errGuardado.message
    });
  }
};

// -----------------------------------------------------------------------------
// Consultar historial de ventas (con filtros por fecha y vendedor)
// -----------------------------------------------------------------------------
exports.getVentas = async (req, res) => {
  try {
    const { vendedorId, fechaInicio, fechaFin, folio, page = 1, limit = 50 } = req.query;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    if (isConnected()) {
      const query = {};
      if (vendedorId) query.vendedorId = vendedorId;
      if (folio) query.folio = { $regex: folio, $options: 'i' };
      if (fechaInicio || fechaFin) {
        query.fecha = {};
        if (fechaInicio) query.fecha.$gte = new Date(fechaInicio);
        if (fechaFin) query.fecha.$lte = new Date(fechaFin);
      }

      const total = await Sale.countDocuments(query);
      const ventas = await Sale.find(query).sort({ fecha: -1 }).skip(skip).limit(limitNum);

      return res.status(200).json({
        total,
        pagina: pageNum,
        limite: limitNum,
        totalPaginas: Math.ceil(total / limitNum),
        ventas
      });
    } else {
      let list = [...memorySales];
      if (vendedorId) list = list.filter(v => String(v.vendedorId) === String(vendedorId));
      if (folio) list = list.filter(v => v.folio.toLowerCase().includes(folio.toLowerCase()));
      if (fechaInicio) list = list.filter(v => new Date(v.fecha) >= new Date(fechaInicio));
      if (fechaFin) list = list.filter(v => new Date(v.fecha) <= new Date(fechaFin));

      list.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

      const total = list.length;
      const paginated = list.slice(skip, skip + limitNum);

      return res.status(200).json({
        total,
        pagina: pageNum,
        limite: limitNum,
        totalPaginas: Math.ceil(total / limitNum),
        ventas: paginated
      });
    }
  } catch (err) {
    console.error('[ms-ventas] Error getVentas:', err);
    return res.status(500).json({ error: 'Error al consultar historial de ventas' });
  }
};

// -----------------------------------------------------------------------------
// Obtener venta por ID
// -----------------------------------------------------------------------------
exports.getVentaById = async (req, res) => {
  try {
    const { id } = req.params;
    if (isConnected()) {
      const venta = await Sale.findById(id);
      if (!venta) return res.status(404).json({ error: 'Venta no encontrada' });
      return res.status(200).json(venta);
    } else {
      const venta = memorySales.find(v => String(v._id) === String(id) || v.folio === id);
      if (!venta) return res.status(404).json({ error: 'Venta no encontrada' });
      return res.status(200).json(venta);
    }
  } catch (err) {
    return res.status(500).json({ error: 'Error al buscar venta' });
  }
};

// -----------------------------------------------------------------------------
// Obtener tasas de cambio actuales (Frankfurter API)
// -----------------------------------------------------------------------------
exports.getTasasDivisas = async (req, res) => {
  try {
    const rates = await getExchangeRates();
    return res.status(200).json(rates);
  } catch (err) {
    return res.status(500).json({ error: 'Error al consultar tasas de divisas' });
  }
};
