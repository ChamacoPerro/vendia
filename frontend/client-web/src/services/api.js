import axios from 'axios';

const rawEnvUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_ROOT = rawEnvUrl
  ? (rawEnvUrl.endsWith('/api') ? rawEnvUrl.slice(0, -4) : rawEnvUrl)
  : 'http://localhost:3000';
const API_BASE = `${API_ROOT}/api`;

const client = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor para inyectar token JWT automáticamente
client.interceptors.request.use(config => {
  const token = localStorage.getItem('vendia_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, error => Promise.reject(error));

// Interceptor de respuestas para manejar sesión expirada
client.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status;
    const errMsg = error.response?.data?.error || '';
    if (status === 401 || (status === 403 && errMsg === 'Token inválido o expirado')) {
      localStorage.removeItem('vendia_token');
      localStorage.removeItem('vendia_user');
      window.dispatchEvent(new CustomEvent('vendia:auth-expired'));
    }
    return Promise.reject(error);
  }
);

export const api = {
  auth: {
    login: (correo, password) => client.post('/auth/login', { correo, password }),
    register: (userData) => client.post('/auth/register', userData)
  },
  usuarios: {
    getAll: (params) => client.get('/usuarios', { params }),
    getById: (id) => client.get(`/usuarios/${id}`),
    create: (data) => client.post('/usuarios', data),
    update: (id, data) => client.put(`/usuarios/${id}`, data),
    delete: (id) => client.delete(`/usuarios/${id}`),
    getRoles: () => client.get('/roles')
  },
  productos: {
    getAll: (params) => client.get('/productos', { params }),
    getById: (id) => client.get(`/productos/${id}`),
    create: (data) => client.post('/productos', data),
    update: (id, data) => client.put(`/productos/${id}`, data),
    delete: (id) => client.delete(`/productos/${id}`),
    getCategorias: () => client.get('/categorias'),
    getProveedores: () => client.get('/proveedores'),
    getMovimientos: (params) => client.get('/movimientos', { params })
  },
  ventas: {
    create: (data) => client.post('/ventas', data),
    getAll: (params) => client.get('/ventas', { params }),
    getById: (id) => client.get(`/ventas/${id}`),
    getDivisas: () => client.get('/divisas/tasas')
  },
  reportes: {
    getAnalitico: () => client.get('/reportes/analitico'),
    getClima: () => client.get('/reportes/clima'),
    downloadPdf: async () => {
      const resp = await client.get('/reportes/ventas/pdf', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([resp.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'reporte_ventas_vendia.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
    },
    downloadExcel: async () => {
      const resp = await client.get('/reportes/ventas/excel', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([resp.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'reporte_ventas_vendia.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  },
  ia: {
    chat: (mensaje, historial) => client.post('/ia/chat', { mensaje, historial }, { timeout: 35000 }),
    getPredicciones: () => client.get('/ia/prediccion-demanda'),
    getResumenEjecutivo: () => client.get('/ia/resumen-ejecutivo')
  },
  health: {
    check: () => axios.get(`${API_ROOT}/health`)
  }
};
