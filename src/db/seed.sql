-- Datos iniciales de prueba: usuarios (clave: 123456), cursos con profesor y tareas
-- Hash bcrypt real correspondiente a la contraseña de prueba "123456"

DO $$
DECLARE
    v_profesor_id INTEGER;
    v_estudiante_id INTEGER;
    v_curso_web INTEGER;
    v_curso_bd INTEGER;
    v_curso_cloud INTEGER;
BEGIN
    -- Creamos el profesor y el estudiante de prueba si todavía no existen
    INSERT INTO usuarios (nombre, correo, password_hash, rol)
    VALUES ('Prof. Andrés Morales', 'profe@cun.edu.co', '$2b$10$XjytvND8fX/7Dl5g03bq5.ui9DM9wULkKOfCKvsIR/he28e40bGky', 'PROFESOR')
    ON CONFLICT (correo) DO NOTHING;

    INSERT INTO usuarios (nombre, correo, password_hash, rol)
    VALUES ('Laura Martínez', 'estudiante@cun.edu.co', '$2b$10$XjytvND8fX/7Dl5g03bq5.ui9DM9wULkKOfCKvsIR/he28e40bGky', 'ESTUDIANTE')
    ON CONFLICT (correo) DO NOTHING;

    SELECT id INTO v_profesor_id FROM usuarios WHERE correo = 'profe@cun.edu.co';
    SELECT id INTO v_estudiante_id FROM usuarios WHERE correo = 'estudiante@cun.edu.co';

    -- Si ya había cursos de antes sin profesor asignado, se los asociamos al profe de prueba
    UPDATE cursos SET profesor_id = v_profesor_id WHERE profesor_id IS NULL;

    IF NOT EXISTS (SELECT 1 FROM cursos LIMIT 1) THEN
        INSERT INTO cursos (titulo, descripcion, categoria, color, profesor_id)
        VALUES
            ('Ingeniería Web con Node.js', 'Ruta para dominar Express, APIs REST, middlewares y pruebas de integración.', 'Backend', '#2563eb', v_profesor_id)
        RETURNING id INTO v_curso_web;

        INSERT INTO cursos (titulo, descripcion, categoria, color, profesor_id)
        VALUES
            ('Bases de Datos PostgreSQL', 'Modelado relacional, consultas SQL, índices y normalización.', 'Datos', '#059669', v_profesor_id)
        RETURNING id INTO v_curso_bd;

        INSERT INTO cursos (titulo, descripcion, categoria, color, profesor_id)
        VALUES
            ('Despliegue en la Nube AWS', 'Conceptos de EC2, RDS, variables de entorno y monitoreo básico.', 'Cloud', '#d97706', v_profesor_id)
        RETURNING id INTO v_curso_cloud;

        INSERT INTO tareas (curso_id, responsable_id, titulo, descripcion, prioridad, estado, fecha_entrega)
        VALUES
            (v_curso_web, v_estudiante_id, 'Diseñar MER y esquema SQL', 'Definir tablas usuarios, cursos y tareas con llaves foráneas.', 'ALTA', 'COMPLETADA', CURRENT_DATE - INTERVAL '2 days'),
            (v_curso_web, v_estudiante_id, 'Implementar endpoints con JWT', 'Proteger rutas de cursos y tareas según el rol.', 'ALTA', 'EN_PROCESO', CURRENT_DATE + INTERVAL '2 days'),
            (v_curso_web, v_estudiante_id, 'Escribir pruebas con Supertest', 'Probar casos felices, 401, 403, 404 y validaciones.', 'MEDIA', 'PENDIENTE', CURRENT_DATE + INTERVAL '5 days'),

            (v_curso_bd, v_estudiante_id, 'Repasar JOINs y agregaciones', 'Practicar COUNT y CASE WHEN para calcular el avance por curso.', 'MEDIA', 'COMPLETADA', CURRENT_DATE - INTERVAL '1 day'),
            (v_curso_bd, NULL, 'Configurar índices de búsqueda', 'Crear índices sobre estado, prioridad y fecha_entrega.', 'BAJA', 'PENDIENTE', CURRENT_DATE + INTERVAL '7 days'),

            (v_curso_cloud, v_estudiante_id, 'Preparar archivo .env.example', 'Documentar las variables necesarias para producción sin subir secretos.', 'ALTA', 'PENDIENTE', CURRENT_DATE + INTERVAL '3 days');
    ELSE
        -- Si ya había tareas sin responsable, asignamos algunas al estudiante de prueba
        UPDATE tareas SET responsable_id = v_estudiante_id WHERE responsable_id IS NULL;
    END IF;
END $$;
