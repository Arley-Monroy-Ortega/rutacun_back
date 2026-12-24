const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'cambia_esta_clave_en_produccion';

/**
 * Revisa el header Authorization: Bearer <token>, valida el JWT
 * y deja los datos del usuario en req.user.
 */
function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;

  // Si no mandan token o no empieza por Bearer, devolvemos 401 de una vez
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Acceso no autorizado. Debes iniciar sesión para continuar.',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: payload.id,
      nombre: payload.nombre,
      correo: payload.correo,
      rol: payload.rol,
    };
    return next();
  } catch (error) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Tu sesión expiró o el token no es válido.',
    });
  }
}

/**
 * Aquí validamos que sea PROFESOR para dejarlo crear, editar o borrar cursos y tareas.
 */
function soloProfesor(req, res, next) {
  if (!req.user || req.user.rol !== 'PROFESOR') {
    return res.status(403).json({
      ok: false,
      mensaje: 'No tienes permisos suficientes. Esta acción es solo para profesores.',
    });
  }
  return next();
}

module.exports = {
  verificarToken,
  soloProfesor,
};
