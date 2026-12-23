/**
 * Error controlado para responder con un código HTTP específico desde los controladores.
 */
class AppError extends Error {
  constructor(mensaje, statusCode = 500, errores = null) {
    super(mensaje);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errores = errores;
  }
}

/**
 * Responde 404 cuando piden un endpoint que no existe.
 */
function notFoundHandler(req, res) {
  return res.status(404).json({
    ok: false,
    mensaje: `La ruta ${req.method} ${req.originalUrl} no existe en este servidor.`,
  });
}

/**
 * Captura cualquier error de la aplicación, JSON dañado y códigos comunes de PostgreSQL.
 */
function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      ok: false,
      mensaje: 'El cuerpo de la petición no es un JSON válido.',
    });
  }

  if (err instanceof AppError) {
    const respuesta = {
      ok: false,
      mensaje: err.message,
    };
    if (err.errores) {
      respuesta.errores = err.errores;
    }
    return res.status(err.statusCode).json(respuesta);
  }

  if (err.code === '22P02') {
    return res.status(400).json({
      ok: false,
      mensaje: 'Uno de los parámetros o identificadores enviados tiene un formato inválido.',
    });
  }

  if (err.code === '23503') {
    return res.status(404).json({
      ok: false,
      mensaje: 'El recurso relacionado (curso o usuario) no existe.',
    });
  }

  if (err.code === '23505') {
    return res.status(400).json({
      ok: false,
      mensaje: 'Ya existe un registro con ese dato único (por ejemplo, el correo).',
    });
  }

  if (err.code === '23514') {
    return res.status(422).json({
      ok: false,
      mensaje: 'Los datos no cumplen con las restricciones permitidas en la base de datos.',
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Error no controlado:', err);
  }

  return res.status(500).json({
    ok: false,
    mensaje: 'Ocurrió un error interno en el servidor. Intenta de nuevo más tarde.',
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
