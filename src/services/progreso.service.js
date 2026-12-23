/**
 * Calcula el porcentaje de avance de un curso a partir de sus tareas.
 * Si el curso todavía no tiene tareas, devuelve 0 para evitar divisiones por cero.
 *
 * @param {number} tareasCompletadas - Cantidad de tareas en estado COMPLETADA.
 * @param {number} totalTareas - Total de tareas del curso.
 * @returns {number} Porcentaje entero entre 0 y 100.
 */
function calcularPorcentajeAvance(tareasCompletadas, totalTareas) {
  const total = Number(totalTareas) || 0;
  const completadas = Number(tareasCompletadas) || 0;

  if (total <= 0) {
    return 0;
  }

  const porcentaje = Math.round((completadas / total) * 100);
  return Math.min(100, Math.max(0, porcentaje));
}

/**
 * Arma el resumen de progreso a partir de una lista de tareas.
 *
 * @param {Array<{estado: string}>} tareas - Lista de tareas del curso.
 * @returns {{ total_tareas: number, tareas_completadas: number, porcentaje_avance: number }}
 */
function resumirProgresoCurso(tareas = []) {
  const total_tareas = tareas.length;
  const tareas_completadas = tareas.filter(
    (tarea) => tarea.estado === 'COMPLETADA'
  ).length;

  return {
    total_tareas,
    tareas_completadas,
    porcentaje_avance: calcularPorcentajeAvance(tareas_completadas, total_tareas),
  };
}

/**
 * Normaliza una fila de curso que viene de SQL con conteos agregados
 * y le añade el porcentaje de avance calculado.
 *
 * @param {object} filaCurso - Registro devuelto por PostgreSQL.
 * @returns {object} Curso con los campos numéricos limpios.
 */
function formatearCursoConProgreso(filaCurso) {
  const total_tareas = Number(filaCurso.total_tareas) || 0;
  const tareas_completadas = Number(filaCurso.tareas_completadas) || 0;

  return {
    ...filaCurso,
    total_tareas,
    tareas_completadas,
    porcentaje_avance: calcularPorcentajeAvance(tareas_completadas, total_tareas),
  };
}

module.exports = {
  calcularPorcentajeAvance,
  resumirProgresoCurso,
  formatearCursoConProgreso,
};
