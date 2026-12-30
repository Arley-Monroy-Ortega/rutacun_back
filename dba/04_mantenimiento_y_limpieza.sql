-- ============================================================================
-- 04. AUTOMATIZACIÓN DE MANTENIMIENTO, REPORTES Y LIMPIEZA DE LOGS
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS reportes;
CREATE SCHEMA IF NOT EXISTS auditoria;

-- Vista de reporte para revisar el rendimiento y avance de todos los cursos
CREATE OR REPLACE VIEW reportes.resumen_cursos AS
SELECT
    c.id AS curso_id,
    c.titulo AS curso,
    c.categoria,
    u.nombre AS profesor,
    COUNT(t.id)::int AS total_tareas,
    COUNT(t.id) FILTER (WHERE t.estado = 'COMPLETADA')::int AS completadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'PENDIENTE')::int AS pendientes,
    CASE
        WHEN COUNT(t.id) = 0 THEN 0
        ELSE ROUND((COUNT(t.id) FILTER (WHERE t.estado = 'COMPLETADA')::numeric / COUNT(t.id)) * 100)::int
    END AS porcentaje_avance
FROM public.cursos c
LEFT JOIN public.usuarios u ON u.id = c.profesor_id
LEFT JOIN public.tareas t ON t.curso_id = c.id
GROUP BY c.id, c.titulo, c.categoria, u.nombre
ORDER BY c.id;

-- Función de limpieza para borrar logs de auditoría viejos (por defecto mayores a 90 días)
CREATE OR REPLACE FUNCTION auditoria.limpiar_registros_antiguos(dias_retencion INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
    eliminados INTEGER;
BEGIN
    DELETE FROM auditoria.registro_cambios
    WHERE fecha < CURRENT_TIMESTAMP - make_interval(days => dias_retencion);

    GET DIAGNOSTICS eliminados = ROW_COUNT;
    RETURN eliminados;
END;
$$ LANGUAGE plpgsql;

-- Ejemplo de consulta del reporte y ejecución de limpieza
SELECT * FROM reportes.resumen_cursos;
SELECT auditoria.limpiar_registros_antiguos(90) AS logs_eliminados;

-- Mantenimiento de estadísticas y recuperación de espacio muerto (correr fuera de bloque BEGIN/COMMIT)
VACUUM (ANALYZE) public.usuarios;
VACUUM (ANALYZE) public.cursos;
VACUUM (ANALYZE) public.tareas;
