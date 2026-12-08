const app = require('./app');
const { connectDB } = require('./db/connection');

const PORT = process.env.PORT || 3003;

async function start() {
  app.listen(PORT, () => {
    console.log(`[ms-ventas] Corriendo en puerto ${PORT}`);
  });
  connectDB().catch(e => console.warn('[ms-ventas] Error conectando a DB:', e.message));
}

start();
