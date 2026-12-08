const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'vendia_super_secret_jwt_key_2026_up_pachuca_awos';

/**
 * Middleware para validar el token JWT enviado en el header Authorization
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer <token>"

  if (!token) {
    return res.status(401).json({
      error: 'Acceso no autorizado',
      mensaje: 'Falta token de autenticación Bearer en el encabezado Authorization'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        error: 'Token inválido o expirado',
        mensaje: err.message
      });
    }

    req.user = decoded; // { id, correo, rol, nombre }
    next();
  });
}

/**
 * Genera un token JWT firmado para un usuario autenticado
 */
function generateToken(payload, expiresIn = '8h') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

module.exports = {
  authenticateToken,
  generateToken,
  JWT_SECRET
};
