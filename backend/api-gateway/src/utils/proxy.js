const axios = require('axios');

/**
 * Reenvía una petición HTTP hacia un microservicio destino
 * Preserva headers de usuario inyectados por el Gateway, query parameters y el cuerpo
 */
function forwardRequest(targetBaseUrl, pathPrefix = '') {
  return async (req, res) => {
    try {
      // Usar req.originalUrl sin query string para soportar app.use y evitar duplicar query params
      const fullPath = req.originalUrl.split('?')[0];
      const targetPath = fullPath.replace(pathPrefix, '');
      const url = `${targetBaseUrl}${targetPath}`;

      // Configurar encabezados hacia el microservicio
      const headers = {
        'Content-Type': req.headers['content-type'] || 'application/json',
        'Accept': req.headers['accept'] || '*/*'
      };

      // Si el usuario ya fue autenticado por el Gateway, propagar su identidad
      if (req.user) {
        headers['x-user-id'] = String(req.user.id || '');
        headers['x-user-email'] = String(req.user.correo || '');
        headers['x-user-role'] = String(req.user.rol || '');
        headers['x-user-name'] = encodeURIComponent(String(req.user.nombre || ''));
      }

      const isBinary = req.path.includes('/pdf') || req.path.includes('/excel');

      const response = await axios({
        method: req.method,
        url: url,
        data: ['POST', 'PUT', 'PATCH'].includes(req.method) ? req.body : undefined,
        params: req.query,
        headers: headers,
        responseType: isBinary ? 'arraybuffer' : 'json',
        timeout: 60000,
        validateStatus: () => true // No lanzar excepción para manejar códigos 4xx y 5xx fielmente
      });

      // Propagar content-type y headers relevantes (ej: nombres de archivo para descargas)
      if (response.headers['content-type']) {
        res.setHeader('content-type', response.headers['content-type']);
      }
      if (response.headers['content-disposition']) {
        res.setHeader('content-disposition', response.headers['content-disposition']);
      }

      return res.status(response.status).send(response.data);
    } catch (err) {
      console.error(`[API Gateway Error] Error al contactar servicio ${targetBaseUrl}:`, err.message);
      return res.status(503).json({
        error: 'Servicio no disponible',
        mensaje: `No fue posible comunicarse con el microservicio correspondiente (${targetBaseUrl})`,
        detalle: err.message
      });
    }
  };
}

module.exports = {
  forwardRequest
};
