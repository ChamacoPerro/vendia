const dns = require('dns');
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 VendIA API Gateway corriendo en el puerto ${PORT}`);
  console.log(`📖 Documentación Swagger disponible en: http://localhost:${PORT}/docs`);
  console.log(`🩺 Health check disponible en: http://localhost:${PORT}/health`);
  console.log(`=======================================================`);
});
