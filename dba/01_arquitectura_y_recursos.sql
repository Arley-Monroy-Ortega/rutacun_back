-- ============================================================================
-- 01. ROL DEL DBA, CONFIGURACIÓN DE INSTANCIA Y RECURSOS FÍSICOS / LÓGICOS
-- Base de datos: cun (PostgreSQL en Render / Local)
-- ============================================================================

-- 1. Información general de la instancia, versión y usuario conectado
SELECT
    version() AS version_postgresql,
    current_database() AS base_datos_actual,
    current_user AS usuario_conectado,
    inet_server_addr() AS ip_servidor,
    inet_server_port() AS puerto;

-- 2. Parámetros clave de memoria y conexiones configurados en el motor
SHOW shared_buffers;
SHOW work_mem;
SHOW maintenance_work_mem;
SHOW max_connections;

-- 3. Revisión de tablespaces disponibles y tamaño total de la BD
-- Nota: en la nube (Render) pg_tablespace_size('pg_global') exige superusuario, por eso listamos spcname y consultamos el tamaño de nuestra BD
SELECT
    spcname AS tablespace
FROM pg_tablespace;

SELECT
    pg_database.datname AS base_datos,
    pg_size_pretty(pg_database_size(pg_database.datname)) AS tamano_total
FROM pg_database
WHERE datname = current_database();

-- 4. Tamaño lógico por tabla (datos + índices) para controlar el crecimiento
SELECT
    relname AS tabla,
    pg_size_pretty(pg_relation_size(relid)) AS tamano_datos,
    pg_size_pretty(pg_indexes_size(relid)) AS tamano_indices,
    pg_size_pretty(pg_total_relation_size(relid)) AS tamano_total
FROM pg_catalog.pg_statio_user_tables
ORDER BY pg_total_relation_size(relid) DESC;

-- 5. Organización lógica por esquemas (separamos auditoría y reportes del esquema public)
CREATE SCHEMA IF NOT EXISTS auditoria;
CREATE SCHEMA IF NOT EXISTS reportes;
