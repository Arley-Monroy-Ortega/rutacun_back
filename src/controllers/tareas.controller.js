const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');

/**
 * Lista todas las tareas con filtros opcionales (curso_id, estado, prioridad),
 * incluyendo el título del curso y el nombre del responsable.
 */
async function listarTareas(req, res, next) {
  try {
    const { curso_id, responsable_id, estado, prioridad } = req.query;

    const condiciones = [];
    const valores = [];

    if (curso_id !== undefined) {
      valores.push(curso_id);
      condiciones.push(`t.curso_id = $${valores.length}`);
    }

    if (responsable_id !== undefined) {
      valores.push(responsable_id);
      condiciones.push(`t.responsable_id = $${valores.length}`);
    }

    if (estado !== undefined) {
      valores.push(estado);
      condiciones.push(`t.estado = $${valores.length}`);
    }

    if (prioridad !== undefined) {
      valores.push(prioridad);
      condiciones.push(`t.prioridad = $${valores.length}`);
    }

    const whereClause =
      condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

    // Traemos el nombre del responsable con LEFT JOIN para mostrarlo directo en React
    const sql = `
      SELECT
        t.id,
        t.curso_id,
        c.titulo AS curso_titulo,
        t.responsable_id,
        u.nombre AS responsable_nombre,
        t.titulo,
        t.descripcion,
        t.prioridad,
        t.estado,
        t.fecha_entrega,
        t.creado_en,
        t.actualizado_en
      FROM tareas t
      INNER JOIN cursos c ON c.id = t.curso_id
      LEFT JOIN usuarios u ON u.id = t.responsable_id
      ${whereClause}
      ORDER BY t.fecha_entrega ASC NULLS LAST, t.id ASC
    `;

    const { rows } = await db.query(sql, valores);

    return res.status(200).json({
      ok: true,
      datos: rows,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Consulta una tarea puntual por su id.
 */
async function obtenerTareaPorId(req, res, next) {
  try {
    const { id } = req.params;

    const { rows, rowCount } = await db.query(
      `SELECT
        t.id,
        t.curso_id,
        c.titulo AS curso_titulo,
        t.responsable_id,
        u.nombre AS responsable_nombre,
        t.titulo,
        t.descripcion,
        t.prioridad,
        t.estado,
        t.fecha_entrega,
        t.creado_en,
        t.actualizado_en
       FROM tareas t
       INNER JOIN cursos c ON c.id = t.curso_id
       LEFT JOIN usuarios u ON u.id = t.responsable_id
       WHERE t.id = $1`,
      [id]
    );

    if (rowCount === 0) {
      throw new AppError(`No se encontró ninguna tarea con el id ${id}.`, 404);
    }

    return res.status(200).json({
      ok: true,
      datos: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Crea una nueva tarea dentro de un curso existente.
 * Si el curso no existe, devuelve 404.
 */
async function crearTarea(req, res, next) {
  try {
    const { cursoId } = req.params;
    const { titulo, descripcion, prioridad, estado, fecha_entrega, responsable_id } =
      req.body;

    const cursoExiste = await db.query('SELECT id FROM cursos WHERE id = $1', [
      cursoId,
    ]);

    if (cursoExiste.rowCount === 0) {
      throw new AppError(
        `No se puede crear la tarea porque el curso ${cursoId} no existe.`,
        404
      );
    }

    const { rows } = await db.query(
      `INSERT INTO tareas (curso_id, responsable_id, titulo, descripcion, prioridad, estado, fecha_entrega)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, curso_id, responsable_id, titulo, descripcion, prioridad, estado, fecha_entrega, creado_en, actualizado_en`,
      [
        cursoId,
        responsable_id ?? null,
        titulo,
        descripcion,
        prioridad,
        estado,
        fecha_entrega ?? null,
      ]
    );

    return res.status(201).json({
      ok: true,
      mensaje: 'Tarea creada correctamente.',
      datos: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Actualiza los campos de una tarea existente.
 */
async function actualizarTarea(req, res, next) {
  try {
    const { id } = req.params;
    const { titulo, descripcion, prioridad, estado, fecha_entrega, responsable_id } =
      req.body;

    const tieneFechaEntrega = Object.prototype.hasOwnProperty.call(
      req.body,
      'fecha_entrega'
    );
    const tieneResponsable = Object.prototype.hasOwnProperty.call(
      req.body,
      'responsable_id'
    );

    const { rows, rowCount } = await db.query(
      `UPDATE tareas
       SET
         titulo = COALESCE($1, titulo),
         descripcion = COALESCE($2, descripcion),
         prioridad = COALESCE($3, prioridad),
         estado = COALESCE($4, estado),
         fecha_entrega = CASE WHEN $5::boolean THEN $6::date ELSE fecha_entrega END,
         responsable_id = CASE WHEN $7::boolean THEN $8::integer ELSE responsable_id END
       WHERE id = $9
       RETURNING id, curso_id, responsable_id, titulo, descripcion, prioridad, estado, fecha_entrega, creado_en, actualizado_en`,
      [
        titulo ?? null,
        descripcion ?? null,
        prioridad ?? null,
        estado ?? null,
        tieneFechaEntrega,
        fecha_entrega ?? null,
        tieneResponsable,
        responsable_id ?? null,
        id,
      ]
    );

    if (rowCount === 0) {
      throw new AppError(`No se encontró ninguna tarea con el id ${id}.`, 404);
    }

    return res.status(200).json({
      ok: true,
      mensaje: 'Tarea actualizada correctamente.',
      datos: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Cambia únicamente el estado de una tarea (permitido para profesor y estudiante).
 */
async function cambiarEstadoTarea(req, res, next) {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    const { rows, rowCount } = await db.query(
      `UPDATE tareas
       SET estado = $1
       WHERE id = $2
       RETURNING id, curso_id, responsable_id, titulo, descripcion, prioridad, estado, fecha_entrega, creado_en, actualizado_en`,
      [estado, id]
    );

    if (rowCount === 0) {
      throw new AppError(`No se encontró ninguna tarea con el id ${id}.`, 404);
    }

    return res.status(200).json({
      ok: true,
      mensaje: 'Estado de la tarea actualizado correctamente.',
      datos: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Elimina una tarea por su id.
 */
async function eliminarTarea(req, res, next) {
  try {
    const { id } = req.params;

    const { rows, rowCount } = await db.query(
      `DELETE FROM tareas
       WHERE id = $1
       RETURNING id, titulo, curso_id`,
      [id]
    );

    if (rowCount === 0) {
      throw new AppError(`No se encontró ninguna tarea con el id ${id}.`, 404);
    }

    return res.status(200).json({
      ok: true,
      mensaje: 'Tarea eliminada correctamente.',
      datos: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listarTareas,
  obtenerTareaPorId,
  crearTarea,
  actualizarTarea,
  cambiarEstadoTarea,
  eliminarTarea,
};
