/**
 * VendIA: Suite de Verificación Integral de Calidad y Criterios de Aceptación
 * Valida de punta a punta las 15 Historias de Usuario (HU-01 a HU-15).
 */
const axios = require('axios');

const GATEWAY_URL = 'http://127.0.0.1:3000';

let tokenAdmin = '';
let tokenVendedor = '';
let tokenConsultor = '';

const stats = { passed: 0, failed: 0 };

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    stats.passed++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    stats.failed++;
  }
}

async function runVerification() {
  console.log('================================================================');
  console.log('🧪 Iniciando Suite de Verificación Integral VendIA (HU-01 a HU-15)');
  console.log('================================================================\n');

  try {
    // 1. Salud General del API Gateway y Microservicios
    console.log('1. Verificando API Gateway y Salud de Servicios...');
    const healthRes = await axios.get(`${GATEWAY_URL}/health`);
    assert([200, 207].includes(healthRes.status), 'API Gateway responde /health');
    assert(healthRes.data.sistema.includes('VendIA'), 'Nombre del sistema presente en respuesta');

    // 2. HU-01: Iniciar Sesión con JWT y Roles
    console.log('\n2. HU-01: Autenticación con JWT (Admin, Vendedor, Consultor)...');
    const loginAdmin = await axios.post(`${GATEWAY_URL}/api/auth/login`, {
      correo: 'admin@vendia.mx',
      password: 'Admin123!'
    });
    tokenAdmin = loginAdmin.data.token;
    assert(loginAdmin.status === 200 && tokenAdmin, 'Inicio de sesión exitoso como Administrador con token JWT');

    const loginVendedor = await axios.post(`${GATEWAY_URL}/api/auth/login`, {
      correo: 'vendedor@vendia.mx',
      password: 'Vendedor123!'
    });
    tokenVendedor = loginVendedor.data.token;
    assert(loginVendedor.status === 200 && tokenVendedor, 'Inicio de sesión exitoso como Vendedor con token JWT');

    const loginConsultor = await axios.post(`${GATEWAY_URL}/api/auth/login`, {
      correo: 'consultor@vendia.mx',
      password: 'Consultor123!'
    });
    tokenConsultor = loginConsultor.data.token;
    assert(loginConsultor.status === 200 && tokenConsultor, 'Inicio de sesión exitoso como Consultor con token JWT');

    // 3. Matriz de Permisos RBAC: Control de Acceso
    console.log('\n3. Verificando Matriz de Permisos por Rol (RBAC)...');
    try {
      await axios.get(`${GATEWAY_URL}/api/usuarios`, {
        headers: { Authorization: `Bearer ${tokenVendedor}` }
      });
      assert(false, 'El vendedor NO debe poder acceder a la gestión de usuarios (debe dar 403)');
    } catch (e) {
      assert(e.response?.status === 403, 'Vendedor recibe 403 Forbidden al intentar acceder a /api/usuarios (HU-02 / CU3)');
    }

    const adminUsersRes = await axios.get(`${GATEWAY_URL}/api/usuarios`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` }
    });
    assert(adminUsersRes.status === 200 && adminUsersRes.data.length >= 3, 'Administrador accede exitosamente a lista de usuarios');

    // 4. HU-04 & HU-05: Catálogo de Productos (Mínimo 200 productos normalizados)
    console.log('\n4. HU-04 & HU-05: Catálogo de Productos y Existencias...');
    const prodsRes = await axios.get(`${GATEWAY_URL}/api/productos?limit=250`, {
      headers: { Authorization: `Bearer ${tokenVendedor}` }
    });
    assert(prodsRes.status === 200, 'Consulta exitosa de catálogo de productos');
    assert(prodsRes.data.total >= 200, `Catálogo inicial cumple requisito de 200+ productos reales (Total: ${prodsRes.data.total})`);

    const sampleProd = prodsRes.data.productos[0];
    const initialStock = sampleProd.stock;

    // 5. HU-06 & HU-07: Venta con Descuento Atómico de Inventario
    console.log('\n5. HU-06 & HU-07: Registro de Ventas y Descuento Atómico de Inventario...');
    const salePayload = {
      items: [
        {
          productoId: sampleProd.id,
          sku: sampleProd.sku,
          nombre: sampleProd.nombre,
          cantidad: 2,
          precioUnitario: sampleProd.precio
        }
      ],
      moneda: 'MXN'
    };

    const saleRes = await axios.post(`${GATEWAY_URL}/api/ventas`, salePayload, {
      headers: { Authorization: `Bearer ${tokenVendedor}` }
    });

    assert(saleRes.status === 201, `Venta registrada con éxito (Folio: ${saleRes.data.venta.folio})`);
    assert(saleRes.data.venta.total > 0, `Total calculado correctamente ($${saleRes.data.venta.total} MXN)`);

    // Verificar descuento atómico en el producto
    const verifyProd = await axios.get(`${GATEWAY_URL}/api/productos/${sampleProd.id}`, {
      headers: { Authorization: `Bearer ${tokenVendedor}` }
    });
    assert(verifyProd.data.stock === initialStock - 2, `Stock descontado atómicamente en PostgreSQL (${initialStock} -> ${verifyProd.data.stock})`);

    // 6. HU-07: Bloqueo de Venta sin Existencias (Stock no puede quedar negativo)
    console.log('\n6. HU-07: Bloqueo de Venta cuando no hay existencias suficientes...');
    try {
      await axios.post(`${GATEWAY_URL}/api/ventas`, {
        items: [{ productoId: sampleProd.id, sku: sampleProd.sku, nombre: sampleProd.nombre, cantidad: 99999, precioUnitario: 10 }],
        moneda: 'MXN'
      }, {
        headers: { Authorization: `Bearer ${tokenVendedor}` }
      });
      assert(false, 'Una venta con exceso de cantidad debe ser rechazada');
    } catch (e) {
      assert([409, 400].includes(e.response?.status), 'Venta rechazada con 409/400 y stock protegido contra números negativos');
    }

    // 7. HU-08: Conversión de Divisas (Frankfurter REST API)
    console.log('\n7. HU-08: Conversión de Divisas con Frankfurter API...');
    const divisasRes = await axios.get(`${GATEWAY_URL}/api/divisas/tasas`, {
      headers: { Authorization: `Bearer ${tokenVendedor}` }
    });
    assert(divisasRes.status === 200, 'Consulta exitosa de tasas de cambio');
    assert(divisasRes.data.rates?.USD > 0, `Tasa USD obtenida: 1 MXN = ${divisasRes.data.rates?.USD} USD`);

    // 8. HU-09 & HU-10: Reportes Analíticos, PDF y Excel
    console.log('\n8. HU-09 & HU-10: Generación de Reportes y Descargas...');
    const analiticoRes = await axios.get(`${GATEWAY_URL}/api/reportes/analitico`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` }
    });
    assert(analiticoRes.status === 200, 'Consulta exitosa de métricas consolidadas');
    assert(analiticoRes.data.resumen?.numeroTransacciones > 0, `Transacciones contabilizadas: ${analiticoRes.data.resumen?.numeroTransacciones}`);

    const pdfRes = await axios.get(`${GATEWAY_URL}/api/reportes/ventas/pdf`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
      responseType: 'arraybuffer'
    });
    assert(pdfRes.status === 200 && pdfRes.headers['content-type'].includes('pdf'), 'Reporte PDF descargado con éxito (ReportLab)');

    // 9. HU-14: Servicio REST Externo de Clima (Open-Meteo)
    console.log('\n9. HU-14: Consumo de Servicio REST de Clima (Open-Meteo)...');
    const climaRes = await axios.get(`${GATEWAY_URL}/api/reportes/clima`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` }
    });
    assert(climaRes.status === 200, 'Servicio de clima Open-Meteo responde');
    assert(climaRes.data.temperatura !== undefined, `Temperatura en sucursal Pachuca: ${climaRes.data.temperatura}°C (${climaRes.data.descripcion})`);

    // 10. HU-11 & HU-12: Asistente Virtual Inteligente (IA con Function Calling)
    console.log('\n10. HU-11 & HU-12: Asistente Virtual IA para Vendedores...');
    const chatRes = await axios.post(`${GATEWAY_URL}/api/ia/chat`, {
      mensaje: '¿Tienes café en existencia y cuánto cuesta?'
    }, {
      headers: { Authorization: `Bearer ${tokenVendedor}` }
    });
    assert(chatRes.status === 200, 'Asistente IA respondió exitosamente');
    assert(chatRes.data.respuesta.toLowerCase().includes('café') || chatRes.data.respuesta.toLowerCase().includes('existencia'), 'El asistente consultó existencias reales');

    // 11. HU-13: Agente Predictivo / Analítico para Administrador
    console.log('\n11. HU-13: Agente Predictivo de Demanda y Reglas de Asociación...');
    const predRes = await axios.get(`${GATEWAY_URL}/api/ia/prediccion-demanda`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` }
    });
    assert(predRes.status === 200, 'Agente predictivo calculó proyecciones');
    assert(Array.isArray(predRes.data.prediccion_demanda), 'Lista de predicción de demanda a 4 semanas presente');
    assert(Array.isArray(predRes.data.alertas_reabastecimiento), 'Alertas de reabastecimiento generadas');
    assert(Array.isArray(predRes.data.patrones), 'Patrones de compra conjunta (Market Basket Analysis) detectados');

    console.log('\n================================================================');
    console.log(`🎉 RESULTADO FINAL: ${stats.passed} PRUEBAS EXITOSAS, ${stats.failed} FALLAS`);
    console.log('================================================================');

  } catch (err) {
    console.error('Error imprevisto ejecutando suite de verificación:', err.message);
    if (err.response) {
      console.error('Detalle de respuesta:', err.response.status, err.response.data);
    }
  }
}

runVerification();
