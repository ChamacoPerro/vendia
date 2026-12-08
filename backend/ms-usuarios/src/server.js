const app = require('./app');
const { connectDB } = require('./db/connection');

const PORT = process.env.PORT || 3001;

async function start() {
  app.listen(PORT, () => {
    console.log(`[ms-usuarios] Corriendo en puerto ${PORT}`);
  });
  connectDB().catch(e => console.warn('[ms-usuarios] Error conectando a DB:', e.message));
}

start();
