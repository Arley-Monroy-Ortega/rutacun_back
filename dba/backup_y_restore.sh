#!/usr/bin/env bash
# Script de respaldo y prueba de recuperación para PostgreSQL (Render o Local)
# Uso:
#   DATABASE_URL="postgresql://usuario:clave@host.render.com/cun?sslmode=require" ./dba/backup_y_restore.sh

set -euo pipefail

FECHA=$(date +"%Y%m%d_%H%M%S")
CARPETA_BACKUPS="$(dirname "$0")/backups"
mkdir -p "$CARPETA_BACKUPS"

ARCHIVO_DUMP="$CARPETA_BACKUPS/cun_backup_${FECHA}.dump"
ARCHIVO_SQL="$CARPETA_BACKUPS/cun_backup_${FECHA}.sql"
LOG_FILE="$CARPETA_BACKUPS/historial_backups.log"

# Si no pasan DATABASE_URL por variable, armamos la URL local por defecto
CONN_URL="${DATABASE_URL:-postgresql://postgres:790803@localhost:5432/cun}"

echo "[$(date)] Iniciando respaldo completo de la base de datos..." | tee -a "$LOG_FILE"

# 1. Backup completo en formato comprimido (.dump) ideal para pg_restore
pg_dump "$CONN_URL" -Fc -f "$ARCHIVO_DUMP"

# 2. Backup en SQL plano (.sql) legible para inspección o restauración con psql
pg_dump "$CONN_URL" --clean --if-exists -f "$ARCHIVO_SQL"

TAMANO=$(du -h "$ARCHIVO_DUMP" | cut -f1)
echo "[$(date)] Respaldo completado: $ARCHIVO_DUMP ($TAMANO)" | tee -a "$LOG_FILE"

# ----------------------------------------------------------------------------
# PRUEBA DE RECUPERACIÓN ANTE FALLOS (ejecutar en BD de pruebas o tras incidente)
# ----------------------------------------------------------------------------
# Ejemplo 1 (con archivo .dump):
#   pg_restore --clean --if-exists -d "$CONN_URL" "$ARCHIVO_DUMP"
#
# Ejemplo 2 (con archivo .sql):
#   psql "$CONN_URL" -f "$ARCHIVO_SQL"
