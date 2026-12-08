const request = require('supertest');
const app = require('../src/app');

describe('ms-ventas - Orquestación de Ventas y Divisas', () => {

  test('GET /health debe retornar OK', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.servicio).toBe('ms-ventas');
  });

  test('GET /divisas/tasas debe consultar o respaldar tasas de Frankfurter API', async () => {
    const res = await request(app).get('/divisas/tasas');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('rates');
    expect(res.body.rates).toHaveProperty('USD');
  });

  test('GET /ventas debe retornar listado histórico de transacciones', async () => {
    const res = await request(app).get('/ventas');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('ventas');
    expect(res.body.ventas.length).toBeGreaterThan(0);
  });

  test('POST /ventas sin items debe responder 400 Bad Request', async () => {
    const res = await request(app)
      .post('/ventas')
      .send({ items: [] });
    expect(res.statusCode).toBe(400);
  });

});
