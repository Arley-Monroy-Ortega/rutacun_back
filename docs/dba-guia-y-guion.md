# Proyecto DBA - Administración de Base de Datos PostgreSQL en la Nube (Render)

**Proyecto:** Sistema de Gestión de Tareas y Rutas de Aprendizaje (`RutaCUN`)  
**Motor SGBD:** PostgreSQL (instancia administrada en **Render** + entorno local de pruebas)  
**Equipo (4 integrantes):** Camila, Juan Esteban, Arley y Andres

---

## 1. Cobertura de temáticas de la asignatura (7 de 8 unidades)

1. **Rol del DBA y arquitectura del entorno (`01_arquitectura_y_recursos.sql`):**
   - Arquitectura **híbrida/nube**: base de datos PostgreSQL alojada en **Render** (`rutacun-db`), administrada desde terminal (`psql`), DBeaver/pgAdmin y conectada vía SSL a nuestra API REST.
2. **Instalación y configuración (`schema.sql`, `01_arquitectura_y_recursos.sql`):**
   - Verificación de versión del motor, conexiones (`max_connections`), buffers de memoria (`shared_buffers`, `work_mem`) y conexión segura con `sslmode=require`.
3. **Gestión de recursos físicos y lógicos (`01_arquitectura_y_recursos.sql`):**
   - Inspección de `pg_tablespace`, tamaño de base de datos (`pg_database_size`), tamaño de tablas e índices (`pg_total_relation_size`) y separación lógica por esquemas (`public`, `auditoria`, `reportes`).
4. **Automatización de tareas (`04_mantenimiento_y_limpieza.sql`, `backup_y_restore.sh`):**
   - Script bash de respaldos automáticos con sello de fecha y log, limpieza programada de logs de auditoría (`auditoria.limpiar_registros_antiguos`), vista de reportes y `VACUUM (ANALYZE)`.
5. **Seguridad y auditoría (`02_seguridad_y_auditoria.sql`):**
   - Contraseñas hasheadas con `bcrypt`, creación de rol de solo lectura (`rol_consulta_cun`) con `GRANT`/`REVOKE` (ocultando `password_hash`), y auditoría automática mediante triggers en `auditoria.registro_cambios` (guardando operación, usuario, fecha y JSON anterior/nuevo).
6. **Respaldo y recuperación (`backup_y_restore.sh`):**
   - Estrategia de backup lógico completo con `pg_dump` (formato custom `.dump` comprimido + `.sql` plano) y prueba de recuperación ante borrado accidental usando `pg_restore` / `psql`.
7. **Optimización y monitoreo continuo (`03_optimizacion_y_monitoreo.sql`):**
   - Índices simples y compuestos (`idx_tareas_curso_estado_fecha`), análisis de rendimiento con `EXPLAIN (ANALYZE, BUFFERS)`, monitoreo de escaneos en `pg_stat_user_tables`, uso de índices en `pg_stat_user_indexes` y sesiones en `pg_stat_activity`.

---

## 2. Cómo ejecutar los scripts contra la BD de Render

1. En Render → entra a tu base de datos **`rutacun-db`** → **Connect** → copia la **External Database URL** (termina en `?sslmode=require` o agrégaselo si no lo trae).
2. Ejecuta los 4 scripts en orden desde la carpeta `Back/`:
   ```bash
   export RENDER_DB_URL="postgresql://cun_user:TU_CLAVE@TU_HOST.render.com/cun?sslmode=require"

   psql "$RENDER_DB_URL" -f dba/01_arquitectura_y_recursos.sql
   psql "$RENDER_DB_URL" -f dba/02_seguridad_y_auditoria.sql
   psql "$RENDER_DB_URL" -f dba/03_optimizacion_y_monitoreo.sql
   psql "$RENDER_DB_URL" -f dba/04_mantenimiento_y_limpieza.sql
   ```
3. Para generar el respaldo y ver la prueba de restauración:
   ```bash
   DATABASE_URL="$RENDER_DB_URL" ./dba/backup_y_restore.sh
   ```

*(Nota para no subir backups pesados a GitHub: `Back/dba/backups/` se ignora en `.gitignore`).*

---

## 3. Guion de Exposición en Video (4 minutos · 4 integrantes)

> **Regla:** Grabar pantalla en vivo mostrando `psql` / DBeaver / Render y la aplicación funcionando. Nada de solo diapositivas.

- **Minuto 0:00 – 1:00 | Integrante 1 (Arley) — Arquitectura, Instancia y Recursos:**
  - Muestra la base `rutacun-db` en Render y la conexión externa en `psql`/DBeaver.
  - Ejecuta `01_arquitectura_y_recursos.sql` mostrando versión, memoria (`shared_buffers`), tamaño de tablas y los esquemas `public`, `auditoria` y `reportes`.

- **Minuto 1:00 – 2:00 | Integrante 2 (Camila) — Seguridad, Roles y Auditoría:**
  - Muestra `02_seguridad_y_auditoria.sql` (`rol_consulta_cun`, `GRANT` y `REVOKE` sobre `password_hash`).
  - Hace un cambio real (ej. crea o actualiza una tarea) y hace `SELECT * FROM auditoria.registro_cambios ORDER BY id DESC LIMIT 5;` para demostrar que el trigger registró el `OLD` y `NEW` en JSONB automáticamente.

- **Minuto 2:00 – 3:00 | Integrante 3 (Juan Esteban) — Optimización, Índices y Monitoreo:**
  - Ejecuta `03_optimizacion_y_monitoreo.sql` mostrando el índice compuesto `idx_tareas_curso_estado_fecha`, el resultado de `EXPLAIN (ANALYZE, BUFFERS)` y las métricas de `pg_stat_user_tables` y `pg_stat_activity`.

- **Minuto 3:00 – 4:00 | Integrante 4 (Andres) — Automatización, Backup y Recuperación:**
  - Ejecuta `./dba/backup_y_restore.sh` contra Render mostrando el `.dump` generado y `historial_backups.log`.
  - Muestra `04_mantenimiento_y_limpieza.sql` (vista `reportes.resumen_cursos`, limpieza de logs y `VACUUM ANALYZE`) y explica cómo se restaura con `pg_restore --clean` ante un fallo.
