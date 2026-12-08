const request = require('supertest');
const app = require('../src/app');
const { generateToken } = require('../src/middleware/auth');

describe('API Gateway - Pruebas Unitarias y de Integración', () => {

  test('GET /health debe responder status 200 o 207 con información del sistema', async () => {
    const res = await request(app).get('/health');
    expect([200, 207]).toContain(res.statusCode);
    expect(res.body).toHaveProperty('sistema');
    expect(res.body).toHaveProperty('servicios');
  });

  test('Petición protegida sin token debe responder 401 Unauthorized', async () => {
    const res = await request(app).get('/api/usuarios');
    expect(res.statusCode).toBe(401);
    expect(res.body.error).toMatch(/no autorizado/i);
  });

  test('Vendedor intentando acceder a gestión de usuarios debe recibir 403 Forbidden (RBAC)', async () => {
    const tokenVendedor = generateToken({
      id: '673900000000000000000020',
      correo: 'vendedor@vendia.mx',
      rol: 'Vendedor',
      nombre: 'Ana López'
    });

    const res = await request(app)
      .get('/api/usuarios')
      .set('Authorization', `Bearer ${tokenVendedor}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.error).toMatch(/403/i);
  });

  test('Ruta inexistente debe responder 404 con formato JSON estándar', async () => {
    const res = await request(app).get('/api/ruta-que-no-existe-xyz');
    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/no encontrada/i);
  });

});
