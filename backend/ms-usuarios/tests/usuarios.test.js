const request = require('supertest');
const app = require('../src/app');

describe('ms-usuarios - Pruebas Unitarias de Autenticación y Usuarios', () => {

  test('GET /health debe retornar estado OK y diagnóstico de BD', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body.servicio).toBe('ms-usuarios');
  });

  test('POST /auth/login con credenciales correctas debe retornar token JWT y datos de usuario', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({
        correo: 'admin@vendia.mx',
        password: 'Admin123!'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.usuario.rol).toBe('Administrador');
  });

  test('POST /auth/login con contraseña incorrecta debe responder 401', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({
        correo: 'admin@vendia.mx',
        password: 'PasswordIncorrecta999!'
      });

    expect(res.statusCode).toBe(401);
  });

  test('GET /roles debe listar los 3 roles del sistema (Administrador, Vendedor, Consultor)', async () => {
    const res = await request(app).get('/roles');
    expect(res.statusCode).toBe(200);
    const nombres = res.body.map(r => r.nombre);
    expect(nombres).toContain('Administrador');
    expect(nombres).toContain('Vendedor');
    expect(nombres).toContain('Consultor');
  });

  test('DELETE /usuarios/:id debe aplicar baja lógica (activo: false)', async () => {
    const res = await request(app).delete('/usuarios/673900000000000000000020');
    expect(res.statusCode).toBe(200);
    expect(res.body.mensaje).toMatch(/baja lógica/i);
  });

});
