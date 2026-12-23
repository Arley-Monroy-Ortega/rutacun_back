-- Esquema de la base de datos para el Sistema de Gestión de Tareas y Rutas de Aprendizaje
-- Incluye usuarios con roles (PROFESOR / ESTUDIANTE), cursos y tareas

CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL CHECK (char_length(trim(nombre)) >= 3),
    correo VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'ESTUDIANTE'
        CHECK (rol IN ('ESTUDIANTE', 'PROFESOR')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cursos (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL CHECK (char_length(trim(titulo)) >= 4),
    descripcion TEXT DEFAULT '',
    categoria VARCHAR(80) NOT NULL DEFAULT 'General',
    color VARCHAR(20) NOT NULL DEFAULT '#2563eb',
    profesor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    creado_en TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Por si la tabla cursos ya existía antes de agregar autenticación, añadimos profesor_id sin romper nada
ALTER TABLE cursos
    ADD COLUMN IF NOT EXISTS profesor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS tareas (
    id SERIAL PRIMARY KEY,
    curso_id INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
    responsable_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    titulo VARCHAR(150) NOT NULL CHECK (char_length(trim(titulo)) >= 3),
    descripcion TEXT DEFAULT '',
    prioridad VARCHAR(10) NOT NULL DEFAULT 'MEDIA'
        CHECK (prioridad IN ('BAJA', 'MEDIA', 'ALTA')),
    estado VARCHAR(15) NOT NULL DEFAULT 'PENDIENTE'
        CHECK (estado IN ('PENDIENTE', 'EN_PROCESO', 'COMPLETADA')),
    fecha_entrega DATE,
    creado_en TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Igual para tareas: agregamos responsable_id si la tabla ya estaba creada
ALTER TABLE tareas
    ADD COLUMN IF NOT EXISTS responsable_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL;

-- Índices para acelerar las consultas y filtros más comunes
CREATE INDEX IF NOT EXISTS idx_usuarios_correo ON usuarios(correo);
CREATE INDEX IF NOT EXISTS idx_cursos_profesor_id ON cursos(profesor_id);
CREATE INDEX IF NOT EXISTS idx_tareas_curso_id ON tareas(curso_id);
CREATE INDEX IF NOT EXISTS idx_tareas_responsable_id ON tareas(responsable_id);
CREATE INDEX IF NOT EXISTS idx_tareas_estado ON tareas(estado);
CREATE INDEX IF NOT EXISTS idx_tareas_prioridad ON tareas(prioridad);
CREATE INDEX IF NOT EXISTS idx_tareas_fecha_entrega ON tareas(fecha_entrega);

-- Función y triggers para actualizar la columna actualizado_en automáticamente
CREATE OR REPLACE FUNCTION actualizar_timestamp_modificacion()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cursos_actualizado ON cursos;
CREATE TRIGGER trg_cursos_actualizado
BEFORE UPDATE ON cursos
FOR EACH ROW
EXECUTE FUNCTION actualizar_timestamp_modificacion();

DROP TRIGGER IF EXISTS trg_tareas_actualizado ON tareas;
CREATE TRIGGER trg_tareas_actualizado
BEFORE UPDATE ON tareas
FOR EACH ROW
EXECUTE FUNCTION actualizar_timestamp_modificacion();
