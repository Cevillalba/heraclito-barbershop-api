const jwt = require('jsonwebtoken');

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('Falta la variable de entorno JWT_SECRET en producción');
}
// Solo para desarrollo local: en producción se exige JWT_SECRET.
const JWT_SECRET = process.env.JWT_SECRET || 'dev_only_secret_cambiar_en_produccion';

function authRequired(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ ok: false, message: 'Acceso no autorizado: Token requerido' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (err) {
    return res.status(401).json({ ok: false, message: 'Token inválido o expirado' });
  }
}

function allowRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.user || !rolesPermitidos.includes(req.user.rol)) {
      return res.status(403).json({
        ok: false,
        message: `Acceso denegado (403): Se requiere rol ${rolesPermitidos.join(' o ')}`
      });
    }
    return next();
  };
}

module.exports = { authRequired, allowRoles, JWT_SECRET };
