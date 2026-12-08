const app = require('./app');
const { initDB } = require('./db');

const PORT = process.env.PORT || 3002;

async function start() {
  app.listen(PORT, () => {
    console.log(`[ms-productos] Corriendo en puerto ${PORT}`);
  });
  initDB().catch(e => console.warn('[ms-productos] Error conectando a DB:', e.message));
}

start();
