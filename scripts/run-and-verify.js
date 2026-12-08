const { spawn } = require('child_process');
const path = require('path');
const axios = require('axios');

const SERVICES = [
  { name: 'ms-usuarios', dir: 'backend/ms-usuarios', script: 'src/server.js', port: 3001 },
  { name: 'ms-productos', dir: 'backend/ms-productos', script: 'src/server.js', port: 3002 },
  { name: 'ms-ventas', dir: 'backend/ms-ventas', script: 'src/server.js', port: 3003 },
  { name: 'ms-reportes', dir: 'backend/ms-reportes', script: 'server.js', port: 8001 },
  { name: 'ms-ia', dir: 'backend/ms-ia', script: 'server.js', port: 8002 },
  { name: 'api-gateway', dir: 'backend/api-gateway', script: 'src/server.js', port: 3000 }
];

async function run() {
  const procs = [];
  console.log('Levantando servicios para verificación...');

  for (const svc of SERVICES) {
    const cwd = path.resolve(__dirname, '..', svc.dir);
    const p = spawn('node', [svc.script], {
      cwd,
      stdio: 'pipe',
      shell: true,
      env: { ...process.env, PORT: svc.port, NODE_OPTIONS: '--dns-result-order=ipv4first' }
    });
    procs.push(p);
  }

  // Esperar a que el gateway y los microservicios estén listos
  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      const gRes = await axios.get('http://127.0.0.1:3000/health', { timeout: 1000 });
      const uRes = await axios.get('http://127.0.0.1:3001/health', { timeout: 1000 });
      if ((gRes.status === 200 || gRes.status === 207) && uRes.status === 200) {
        ready = true;
        break;
      }
    } catch (e) {
      await new Promise(r => setTimeout(r, 600));
    }
  }

  if (!ready) {
    console.error('El API Gateway no estuvo listo a tiempo.');
    procs.forEach(p => p.kill());
    process.exit(1);
  }

  console.log('Todos los servicios listos. Ejecutando suite de pruebas...');
  const testProc = spawn('node', ['scripts/test-all.js'], {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    shell: true
  });

  testProc.on('exit', (code) => {
    console.log('\nFinalizando servicios de prueba...');
    procs.forEach(p => {
      try { p.kill(); } catch (e) {}
    });
    process.exit(code);
  });
}

run();
