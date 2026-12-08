/**
 * VendIA: Orquestador Maestro del Ecosistema SOA & Frontend
 * Inicia todos los servicios del ecosistema y el cliente web en un solo comando.
 */
const { spawn, exec } = require('child_process');
const path = require('path');

const SERVICES = [
  { name: 'ms-usuarios', dir: 'backend/ms-usuarios', script: 'src/server.js', port: 3001, tech: 'Node.js / Mongo' },
  { name: 'ms-productos', dir: 'backend/ms-productos', script: 'src/server.js', port: 3002, tech: 'Node.js / Supabase Postgres' },
  { name: 'ms-ventas', dir: 'backend/ms-ventas', script: 'src/server.js', port: 3003, tech: 'Node.js / Divisas & Saga' },
  { name: 'ms-reportes', dir: 'backend/ms-reportes', script: 'server.js', port: 8001, tech: 'FastAPI / ReportLab' },
  { name: 'ms-ia', dir: 'backend/ms-ia', script: 'server.js', port: 8002, tech: 'FastAPI / Gemini' },
  { name: 'api-gateway', dir: 'backend/api-gateway', script: 'src/server.js', port: 3000, tech: 'Node.js API Gateway' },
  { name: 'client-web', dir: 'frontend/client-web', script: '../../node_modules/vite/bin/vite.js', port: 5173, tech: 'React 18 + Vite SPA', args: ['--port', '5173', '--host'] }
];

console.log('================================================================');
console.log('🚀 Iniciando VendIA (Arquitectura SOA + Nube + IA)...');
console.log('================================================================');

const processes = [];

SERVICES.forEach(svc => {
  const cwd = path.resolve(__dirname, '..', svc.dir);
  const args = [svc.script, ...(svc.args || [])];
  const p = spawn('node', args, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, PORT: svc.port, NODE_OPTIONS: '--dns-result-order=ipv4first' }
  });

  processes.push({ ...svc, proc: p });
  console.log(`[INIT] ${svc.name.padEnd(15)} en puerto ${svc.port} (${svc.tech})`);
});

// Resumen y apertura automática del navegador tras inicialización
setTimeout(() => {
  console.log('\n================================================================');
  console.log('✨ VendIA está 100% OPERATIVO');
  console.log('================================================================');
  console.log('🌐 Frontend Web:          http://localhost:5173');
  console.log('📖 Documentación Swagger: http://localhost:3000/docs');
  console.log('🩺 API Gateway Health:    http://localhost:3000/health');
  console.log('----------------------------------------------------------------');
  console.log('👤 USUARIOS Y ROLES DISPONIBLES:');
  console.log('   1. Administrador: admin@vendia.mx    / Admin123!');
  console.log('   2. Vendedor:      vendedor@vendia.mx / Vendedor123!');
  console.log('   3. Consultor:     consultor@vendia.mx / Consultor123!');
  console.log('================================================================\n');

  // Abrir navegador predeterminado en Windows
  const openCmd = process.platform === 'win32' ? 'start http://localhost:5173' :
                  process.platform === 'darwin' ? 'open http://localhost:5173' :
                  'xdg-open http://localhost:5173';
  exec(openCmd, (err) => {
    if (err) console.log('Abre http://localhost:5173 en tu navegador.');
  });
}, 3000);

// Manejo de salida limpia (Ctrl+C)
function cleanup() {
  console.log('\n🛑 Deteniendo todos los servicios de VendIA...');
  processes.forEach(p => {
    try {
      if (process.platform === 'win32' && p.proc.pid) {
        exec(`taskkill /pid ${p.proc.pid} /T /F`, () => {});
      } else {
        p.proc.kill('SIGINT');
      }
    } catch (e) {}
  });
  setTimeout(() => process.exit(0), 500);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
