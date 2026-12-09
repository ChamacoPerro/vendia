const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const axios = require('axios');

const { authenticateToken } = require('./middleware/auth');
const { authorizeRoles } = require('./middleware/rbac');
const { forwardRequest } = require('./utils/proxy');
const swaggerSpec = require('./swagger.json');

const app = express();

// 1. Configuración de CORS amplia para desarrollo y clientes (Web y Móvil)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id', 'X-User-Role']
}));

// 2. Registro de peticiones (Logging)
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// 3. Rate Limiting general para proteger la infraestructura
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 1000, // Límite generoso para desarrollo y pruebas
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Límite de peticiones excedido',
    mensaje: 'Demasiadas solicitudes desde esta IP, intente de nuevo más tarde.'
  }
});
app.use(generalLimiter);

// 4. Parseo de JSON
app.use(express.json());

// 5. Documentación Interactiva Swagger / OpenAPI
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'VendIA API Gateway Documentation'
}));

// URLs de microservicios desde variables de entorno (soporta slug interno de Render "https://<slug>.onrender.com" o URL completa)
const normalizeUrl = (u, fallback) => {
  const val = (u || fallback || '').trim().replace(/\/+$/, '');
  if (!val) return fallback;
  if (/^https?:\/\//i.test(val)) return val;
  const hostOnly = val.split(':')[0];
  return hostOnly.includes('.') ? `https://${val}` : `https://${hostOnly}.onrender.com`;
};
const MS_USUARIOS = normalizeUrl(process.env.MS_USUARIOS_URL, 'http://localhost:3001');
const MS_PRODUCTOS = normalizeUrl(process.env.MS_PRODUCTOS_URL, 'http://localhost:3002');
const MS_VENTAS = normalizeUrl(process.env.MS_VENTAS_URL, 'http://localhost:3003');
const MS_REPORTES = normalizeUrl(process.env.MS_REPORTES_URL, 'http://localhost:8001');
const MS_IA = normalizeUrl(process.env.MS_IA_URL, 'http://localhost:8002');

// -----------------------------------------------------------------------------
// Health Check del Gateway y Diagnóstico de Microservicios
// -----------------------------------------------------------------------------
app.get('/health', async (req, res) => {
  const servicios = {
    gateway: { status: 'OK', uptime: process.uptime(), timestamp: new Date().toISOString() },
    ms_usuarios: { url: MS_USUARIOS, status: 'desconocido' },
    ms_productos: { url: MS_PRODUCTOS, status: 'desconocido' },
    ms_ventas: { url: MS_VENTAS, status: 'desconocido' },
    ms_reportes: { url: MS_REPORTES, status: 'desconocido' },
    ms_ia: { url: MS_IA, status: 'desconocido' }
  };

  // Sondeo rápido no bloqueante de servicios
  const checkService = async (key, url) => {
    try {
      const resp = await axios.get(`${url}/health`, { timeout: 1500 });
      servicios[key].status = resp.status === 200 ? 'OK' : 'DEGRADED';
      servicios[key].detalle = resp.data;
    } catch (e) {
      servicios[key].status = 'OFFLINE';
      servicios[key].error = e.message;
    }
  };

  await Promise.allSettled([
    checkService('ms_usuarios', MS_USUARIOS),
    checkService('ms_productos', MS_PRODUCTOS),
    checkService('ms_ventas', MS_VENTAS),
    checkService('ms_reportes', MS_REPORTES),
    checkService('ms_ia', MS_IA)
  ]);

  const allUp = Object.values(servicios).every(s => s.status === 'OK');
  return res.status(allUp ? 200 : 207).json({
    sistema: 'VendIA API Gateway',
    estadoGeneral: allUp ? 'TODOS_EN_LINEA' : 'PARCIALMENTE_DISPONIBLE',
    servicios
  });
});

// -----------------------------------------------------------------------------
// Rutas de Autenticación (Públicas)
// -----------------------------------------------------------------------------
app.use('/api/auth', forwardRequest(MS_USUARIOS, '/api'));

// -----------------------------------------------------------------------------
// Rutas de Gestión de Usuarios y Roles (Solo Administrador - CU3 / HU-02 / HU-03)
// -----------------------------------------------------------------------------
app.use('/api/usuarios', authenticateToken, authorizeRoles('Administrador'), forwardRequest(MS_USUARIOS, '/api'));
app.use('/api/roles', authenticateToken, authorizeRoles('Administrador'), forwardRequest(MS_USUARIOS, '/api'));

// -----------------------------------------------------------------------------
// Rutas de Catálogo de Productos e Inventario (CU2 / HU-04 / HU-05)
// - GET: Todos los roles autenticados (Admin, Vendedor, Consultor)
// - POST / PUT / DELETE: Solo Administrador
// -----------------------------------------------------------------------------
app.get('/api/productos*', authenticateToken, authorizeRoles('Administrador', 'Vendedor', 'Consultor', 'Comprador'), forwardRequest(MS_PRODUCTOS, '/api'));
app.post('/api/productos*', authenticateToken, authorizeRoles('Administrador'), forwardRequest(MS_PRODUCTOS, '/api'));
app.put('/api/productos*', authenticateToken, authorizeRoles('Administrador'), forwardRequest(MS_PRODUCTOS, '/api'));
app.delete('/api/productos*', authenticateToken, authorizeRoles('Administrador'), forwardRequest(MS_PRODUCTOS, '/api'));

app.use('/api/categorias', authenticateToken, authorizeRoles('Administrador', 'Vendedor', 'Consultor', 'Comprador'), forwardRequest(MS_PRODUCTOS, '/api'));
app.use('/api/proveedores', authenticateToken, authorizeRoles('Administrador'), forwardRequest(MS_PRODUCTOS, '/api'));
app.use('/api/movimientos', authenticateToken, authorizeRoles('Administrador'), forwardRequest(MS_PRODUCTOS, '/api'));

// -----------------------------------------------------------------------------
// Rutas de Gestión de Ventas (CU4 / HU-06 / HU-07 / HU-08)
// - POST: Administrador y Vendedor (Consultor no puede registrar ventas)
// - GET: Administrador, Vendedor y Consultor
// -----------------------------------------------------------------------------
app.post('/api/ventas*', authenticateToken, authorizeRoles('Administrador', 'Vendedor', 'Comprador'), forwardRequest(MS_VENTAS, '/api'));
app.get('/api/ventas*', authenticateToken, authorizeRoles('Administrador', 'Vendedor', 'Consultor', 'Comprador'), forwardRequest(MS_VENTAS, '/api'));
app.use('/api/divisas', authenticateToken, forwardRequest(MS_VENTAS, '/api'));

// -----------------------------------------------------------------------------
// Rutas de Reportes (CU5 / HU-10)
// - Administrador y Consultor: acceso completo a PDF, Excel y analíticas
// - Vendedor: solo puede ver sus propias ventas
// -----------------------------------------------------------------------------
app.use('/api/reportes', authenticateToken, authorizeRoles('Administrador', 'Consultor', 'Vendedor'), forwardRequest(MS_REPORTES, '/api'));

// -----------------------------------------------------------------------------
// Rutas de Inteligencia Artificial
// - Asistente virtual (Chatbot con function calling) (CU6 / HU-11): Admin y Vendedor
// - Agente predictivo / analítico (CU7 / HU-13): Admin y Consultor
// -----------------------------------------------------------------------------
app.post('/api/ia/chat', authenticateToken, authorizeRoles('Administrador', 'Vendedor', 'Comprador'), forwardRequest(MS_IA, '/api'));
app.get('/api/ia/prediccion-demanda', authenticateToken, authorizeRoles('Administrador', 'Consultor'), forwardRequest(MS_IA, '/api'));
app.get('/api/ia/resumen-ejecutivo', authenticateToken, authorizeRoles('Administrador', 'Consultor'), forwardRequest(MS_IA, '/api'));
app.use('/api/ia', authenticateToken, authorizeRoles('Administrador', 'Consultor', 'Vendedor', 'Comprador'), forwardRequest(MS_IA, '/api'));

// -----------------------------------------------------------------------------
// Manejador de rutas no encontradas (404)
// -----------------------------------------------------------------------------
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    mensaje: `El endpoint ${req.method} ${req.originalUrl} no existe en VendIA Gateway`,
    documentacion: '/docs'
  });
});

module.exports = app;
