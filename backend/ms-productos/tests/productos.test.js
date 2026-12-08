const request = require('supertest');
const app = require('../src/app');

describe('ms-productos - Control Estricto de Inventario y Descuento Atómico', () => {

  test('GET /health debe retornar OK', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.servicio).toBe('ms-productos');
  });

  test('GET /productos debe retornar catálogo con paginación', async () => {
    const res = await request(app).get('/productos?limit=10');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('productos');
    expect(res.body.productos.length).toBeGreaterThan(0);
  });

  test('POST /productos/descontar con existencias suficientes descuenta atómicamente el stock', async () => {
    // Obtener un producto con stock
    const prodsRes = await request(app).get('/productos?limit=1');
    const prod = prodsRes.body.productos[0];
    const initialStock = prod.stock;

    const res = await request(app)
      .post('/productos/descontar')
      .send({
        items: [{ productoId: prod.id, cantidad: 2 }],
        venta_ref: 'TEST-V-001'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('OK');

    // Verificar que el stock disminuyó exactamente en 2 unidades
    const verifyRes = await request(app).get(`/productos/${prod.id}`);
    expect(verifyRes.body.stock).toBe(initialStock - 2);
  });

  test('POST /productos/descontar con cantidad mayor al stock debe ser RECHAZADA (409)', async () => {
    const prodsRes = await request(app).get('/productos?limit=1');
    const prod = prodsRes.body.productos[0];

    // Intentar descontar 999,999 unidades
    const res = await request(app)
      .post('/productos/descontar')
      .send({
        items: [{ productoId: prod.id, cantidad: 999999 }],
        venta_ref: 'TEST-V-FAIL'
      });

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/conflicto de inventario/i);
  });

  test('POST /productos/compensar restaura el inventario correctamente (Patrón Saga)', async () => {
    const prodsRes = await request(app).get('/productos?limit=1');
    const prod = prodsRes.body.productos[0];
    const currentStock = prod.stock;

    const res = await request(app)
      .post('/productos/compensar')
      .send({
        items: [{ productoId: prod.id, cantidad: 2 }],
        venta_ref: 'TEST-V-001',
        motivo: 'Rollback de prueba'
      });

    expect(res.statusCode).toBe(200);

    const verifyRes = await request(app).get(`/productos/${prod.id}`);
    expect(verifyRes.body.stock).toBe(currentStock + 2);
  });

});
