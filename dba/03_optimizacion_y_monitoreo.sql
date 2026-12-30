-- ============================================================================
-- 03. OPTIMIZACIÓN DE CONSULTAS, ÍNDICES Y MONITOREO CONTINUO
-- ============================================================================

-- Índice compuesto para acelerar la consulta principal de tareas filtradas por curso y estado ordenadas por fecha
CREATE INDEX IF NOT EXISTS idx_tareas_curso_estado_fecha
ON public.tareas (curso_id, estado, fecha_entrega);

-- Análisis del plan de ejecución real (cuánto tarda y si usa los índices)
EXPLAIN (ANALYZE, BUFFERS)
SELECT
    t.id,
    t.titulo,
    t.prioridad,
    t.estado,
    t.fecha_entrega,
    u.nombre AS responsable
FROM public.tareas t
LEFT JOIN public.usuarios u ON u.id = t.responsable_id
WHERE t.curso_id = 1 AND t.estado = 'PENDIENTE'
ORDER BY t.fecha_entrega ASC NULLS LAST;

-- Monitoreo de uso de tablas (escaneos secuenciales vs escaneos por índice y tuplas vivas/muertas)
SELECT
    relname AS tabla,
    seq_scan AS lecturas_secuenciales,
    idx_scan AS lecturas_por_indice,
    n_live_tup AS filas_activas,
    n_dead_tup AS filas_muertas,
    last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_live_tup DESC;

-- Monitoreo de índices creados y cuántas veces se han usado
SELECT
    relname AS tabla,
    indexrelname AS indice,
    idx_scan AS veces_usado,
    pg_size_pretty(pg_relation_size(indexrelid)) AS tamano
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Conexiones activas en este momento sobre la base de datos
SELECT
    pid,
    usename AS usuario,
    state AS estado,
    client_addr AS ip_cliente,
    query_start,
    left(query, 80) AS consulta_resumen
FROM pg_stat_activity
WHERE datname = current_database();
