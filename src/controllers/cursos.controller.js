const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');
const {
  formatearCursoConProgreso,
  resumirProgresoCurso,
} = require('../services/progreso.service');

/**
 * Lista todos los cursos con el nombre del profesor, conteo de tareas y porcentaje de avance.
 */
async function listarCursos(req, res, next) {
  try {
    // Traemos el nombre del profesor con LEFT JOIN para mostrarlo directo en React
    const sql = `
      SELECT
        c.id,
        c.titulo,
        c.descripcion,
        c.categoria,
        c.color,
        c.profesor_id,
        u.nombre AS profesor_nombre,
        c.creado_en,
        c.actualizado_en,
        COUNT(t.id)::int AS total_tareas,
        COUNT(t.id) FILTER (WHERE t.estado = 'COMPLETADA')::int AS tareas_completadas
      FROM cursos c
      LEFT JOIN usuarios u ON u.id = c.profesor_id
      LEFT JOIN tareas t ON t.curso_id = c.id
      GROUP BY c.id, u.nombre
      ORDER BY c.creado_en DESC, c.id DESC
    `;

    const { rows } = await db.query(sql);
    const cursos = rows.map(formatearCursoConProgreso);

    return res.status(200).json({
      ok: true,
      datos: cursos,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Obtiene el detalle de un curso específico junto con su profesor, tareas y avance.
 */
async function obtenerCursoPorId(req, res, next) {
  try {
    const { id } = req.params;

    const cursoResult = await db.query(
      `SELECT
        c.id,
        c.titulo,
        c.descripcion,
        c.categoria,
        c.color,
        c.profesor_id,
        u.nombre AS profesor_nombre,
        c.creado_en,
        c.actualizado_en
       FROM cursos c
       LEFT JOIN usuarios u ON u.id = c.profesor_id
       WHERE c.id = $1`,
      [id]
    );

    if (cursoResult.rowCount === 0) {
      throw new AppError(`No se encontró ningún curso con el id ${id}.`, 404);
    }

    const tareasResult = await db.query(
      `SELECT
        t.id,
        t.curso_id,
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
       LEFT JOIN usuarios u ON u.id = t.responsable_id
       WHERE t.curso_id = $1
       ORDER BY t.fecha_entrega ASC NULLS LAST, t.id ASC`,
      [id]
    );

    const progreso = resumirProgresoCurso(tareasResult.rows);

    return res.status(200).json({
      ok: true,
      datos: {
        ...cursoResult.rows[0],
        ...progreso,
        tareas: tareasResult.rows,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Crea un nuevo curso asignándolo al profesor que tiene la sesión iniciada.
 */
async function crearCurso(req, res, next) {
  try {
    const { titulo, descripcion, categoria, color } = req.body;
    const profesorId = req.user.id;

    const { rows } = await db.query(
      `INSERT INTO cursos (titulo, descripcion, categoria, color, profesor_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, titulo, descripcion, categoria, color, profesor_id, creado_en, actualizado_en`,
      [titulo, descripcion, categoria, color, profesorId]
    );

    return res.status(201).json({
      ok: true,
      mensaje: 'Curso creado correctamente.',
      datos: {
        ...rows[0],
        profesor_nombre: req.user.nombre,
        total_tareas: 0,
        tareas_completadas: 0,
        porcentaje_avance: 0,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Actualiza los datos de un curso existente.
 */
async function actualizarCurso(req, res, next) {
  try {
    const { id } = req.params;
    const { titulo, descripcion, categoria, color } = req.body;

    const { rows, rowCount } = await db.query(
      `UPDATE cursos
       SET
         titulo = COALESCE($1, titulo),
         descripcion = COALESCE($2, descripcion),
         categoria = COALESCE($3, categoria),
         color = COALESCE($4, color)
       WHERE id = $5
       RETURNING id, titulo, descripcion, categoria, color, profesor_id, creado_en, actualizado_en`,
      [titulo ?? null, descripcion ?? null, categoria ?? null, color ?? null, id]
    );

    if (rowCount === 0) {
      throw new AppError(`No se encontró ningún curso con el id ${id}.`, 404);
    }

    return res.status(200).json({
      ok: true,
      mensaje: 'Curso actualizado correctamente.',
      datos: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Elimina un curso por su id. Sus tareas asociadas se borran en cascada en PostgreSQL.
 */
async function eliminarCurso(req, res, next) {
  try {
    const { id } = req.params;

    const { rows, rowCount } = await db.query(
      `DELETE FROM cursos
       WHERE id = $1
       RETURNING id, titulo`,
      [id]
    );

    if (rowCount === 0) {
      throw new AppError(`No se encontró ningún curso con el id ${id}.`, 404);
    }

    return res.status(200).json({
      ok: true,
      mensaje: 'Curso eliminado correctamente junto con sus tareas asociadas.',
      datos: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listarCursos,
  obtenerCursoPorId,
  crearCurso,
  actualizarCurso,
  eliminarCurso,
};
