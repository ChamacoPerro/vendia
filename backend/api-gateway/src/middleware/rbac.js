/**
 * Middleware para Control de Acceso Basado en Roles (RBAC)
 * Roles definidos en la matriz de permisos de VendIA:
 * - Administrador: Acceso total
 * - Vendedor: Ventas, consulta de productos, asistente IA, reportes propios
 * - Consultor: Consulta de productos, consulta de ventas, reportes avanzados, predicciones (lectura)
 */

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.rol) {
      return res.status(401).json({
        error: 'No autenticado',
        mensaje: 'Información de rol no disponible en la petición'
      });
    }

    const userRole = req.user.rol;
    
    // Normalizar para comparación sin distinguir mayúsculas
    const normalizedUserRole = String(userRole).toLowerCase();
    const normalizedAllowed = allowedRoles.map(r => String(r).toLowerCase());

    if (!normalizedAllowed.includes(normalizedUserRole)) {
      return res.status(403).json({
        error: 'Acceso denegado (403 Forbidden)',
        mensaje: `El rol '${userRole}' no tiene permisos para acceder a este recurso. Roles requeridos: ${allowedRoles.join(', ')}`,
        rolActual: userRole,
        rolesPermitidos: allowedRoles
      });
    }

    next();
  };
}

module.exports = {
  authorizeRoles
};
