-- ============================================================================
-- 02. SEGURIDAD, ROLES, PRIVILEGIOS (GRANT / REVOKE) Y AUDITORÍA AUTOMÁTICA
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS auditoria;

-- Tabla donde queda registrada cada inserción, edición o borrado importante
CREATE TABLE IF NOT EXISTS auditoria.registro_cambios (
    id SERIAL PRIMARY KEY,
    tabla VARCHAR(60) NOT NULL,
    operacion VARCHAR(10) NOT NULL CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE')),
    usuario_bd VARCHAR(80) NOT NULL DEFAULT current_user,
    registro_id INTEGER,
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    fecha TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Función trigger reutilizable para auditar nuestras tablas principales
CREATE OR REPLACE FUNCTION auditoria.registrar_evento()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO auditoria.registro_cambios (tabla, operacion, registro_id, datos_nuevos)
        VALUES (TG_TABLE_NAME, TG_OP, NEW.id, to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO auditoria.registro_cambios (tabla, operacion, registro_id, datos_anteriores, datos_nuevos)
        VALUES (TG_TABLE_NAME, TG_OP, NEW.id, to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO auditoria.registro_cambios (tabla, operacion, registro_id, datos_anteriores)
        VALUES (TG_TABLE_NAME, TG_OP, OLD.id, to_jsonb(OLD));
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Activamos los triggers de auditoría sobre usuarios, cursos y tareas
DROP TRIGGER IF EXISTS trg_auditoria_cursos ON public.cursos;
CREATE TRIGGER trg_auditoria_cursos
AFTER INSERT OR UPDATE OR DELETE ON public.cursos
FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_evento();

DROP TRIGGER IF EXISTS trg_auditoria_tareas ON public.tareas;
CREATE TRIGGER trg_auditoria_tareas
AFTER INSERT OR UPDATE OR DELETE ON public.tareas
FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_evento();

DROP TRIGGER IF EXISTS trg_auditoria_usuarios ON public.usuarios;
CREATE TRIGGER trg_auditoria_usuarios
AFTER INSERT OR UPDATE OR DELETE ON public.usuarios
FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_evento();

-- Ejemplo práctico de creación de roles y asignación/revocación de permisos (GRANT / REVOKE)
-- En Render Free el usuario administrado no siempre tiene CREATEROLE; por eso lo envolvemos con manejo de excepción
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_consulta_cun') THEN
        CREATE ROLE rol_consulta_cun NOLOGIN;
    END IF;

    GRANT USAGE ON SCHEMA public, reportes TO rol_consulta_cun;
    GRANT SELECT ON ALL TABLES IN SCHEMA public TO rol_consulta_cun;
    -- Principio de menor privilegio: quitamos acceso de lectura al hash de contraseñas si fuera un usuario de reportes
    REVOKE SELECT (password_hash) ON public.usuarios FROM rol_consulta_cun;
EXCEPTION
    WHEN insufficient_privilege THEN
        RAISE NOTICE 'Nota: El usuario administrado en la nube no tiene permiso CREATEROLE; en instancia local/superuser este bloque crea rol_consulta_cun y aplica GRANT/REVOKE.';
END $$;
