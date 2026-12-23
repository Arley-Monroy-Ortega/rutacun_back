const { z } = require('zod');

/**
 * Middleware genérico que valida req.body, req.query o req.params usando un esquema de Zod.
 * Si falla, responde con 422 y el detalle de cada campo.
 *
 * @param {import('zod').ZodSchema} esquema - Esquema de Zod a validar.
 * @param {'body'|'query'|'params'} [fuente='body'] - Parte de la petición a revisar.
 */
function validar(esquema, fuente = 'body') {
  return (req, res, next) => {
    const resultado = esquema.safeParse(req[fuente]);

    if (!resultado.success) {
      const errores = resultado.error.issues.map((issue) => ({
        campo: issue.path.length > 0 ? issue.path.join('.') : fuente,
        mensaje: issue.message,
      }));

      return res.status(422).json({
        ok: false,
        mensaje: 'Los datos enviados no son válidos.',
        errores,
      });
    }

    req[fuente] = resultado.data;
    return next();
  };
}

/**
 * Valida que un parámetro de ruta (como :id o :cursoId) sea un entero positivo.
 *
 * @param {string} [nombreParam='id'] - Nombre del parámetro en req.params.
 */
function validarIdParam(nombreParam = 'id') {
  const esquemaId = z
    .string()
    .regex(/^\d+$/, `El parámetro ${nombreParam} debe ser un número entero positivo.`)
    .transform((val) => Number(val))
    .refine((num) => num > 0, `El parámetro ${nombreParam} debe ser mayor que cero.`);

  return (req, res, next) => {
    const resultado = esquemaId.safeParse(req.params[nombreParam]);

    if (!resultado.success) {
      return res.status(400).json({
        ok: false,
        mensaje: resultado.error.issues[0].message,
      });
    }

    req.params[nombreParam] = resultado.data;
    return next();
  };
}

module.exports = {
  validar,
  validarIdParam,
};
