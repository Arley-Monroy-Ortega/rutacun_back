const express = require('express');
const { z } = require('zod');
const { validar, validarIdParam } = require('../middlewares/validate');
const { verificarToken, soloProfesor } = require('../middlewares/auth');
const cursosController = require('../controllers/cursos.controller');
const tareasController = require('../controllers/tareas.controller');

const router = express.Router();

const esquemaCrearCurso = z.object({
  titulo: z
    .string({ required_error: 'El título del curso es obligatorio.' })
    .trim()
    .min(4, 'El título del curso debe tener al menos 4 caracteres.')
    .max(150, 'El título del curso no puede superar los 150 caracteres.'),
  descripcion: z.string().trim().optional().default(''),
  categoria: z
    .string()
    .trim()
    .min(2, 'La categoría debe tener al menos 2 caracteres.')
    .max(80, 'La categoría no puede superar los 80 caracteres.')
    .optional()
    .default('General'),
  color: z
    .string()
    .trim()
    .regex(
      /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/,
      'El color debe ser un código hexadecimal válido (ej. #2563eb).'
    )
    .optional()
    .default('#2563eb'),
});

const esquemaActualizarCurso = z
  .object({
    titulo: z
      .string()
      .trim()
      .min(4, 'El título del curso debe tener al menos 4 caracteres.')
      .max(150, 'El título del curso no puede superar los 150 caracteres.')
      .optional(),
    descripcion: z.string().trim().optional(),
    categoria: z
      .string()
      .trim()
      .min(2, 'La categoría debe tener al menos 2 caracteres.')
      .max(80, 'La categoría no puede superar los 80 caracteres.')
      .optional(),
    color: z
      .string()
      .trim()
      .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'El color debe ser un código hexadecimal válido.')
      .optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar el curso.',
  });

const esquemaCrearTarea = z.object({
  titulo: z
    .string({ required_error: 'El título de la tarea es obligatorio.' })
    .trim()
    .min(3, 'El título de la tarea debe tener al menos 3 caracteres.')
    .max(150, 'El título de la tarea no puede superar los 150 caracteres.'),
  descripcion: z.string().trim().optional().default(''),
  prioridad: z
    .enum(['BAJA', 'MEDIA', 'ALTA'], {
      errorMap: () => ({ message: 'La prioridad debe ser BAJA, MEDIA o ALTA.' }),
    })
    .optional()
    .default('MEDIA'),
  estado: z
    .enum(['PENDIENTE', 'EN_PROCESO', 'COMPLETADA'], {
      errorMap: () => ({
        message: 'El estado debe ser PENDIENTE, EN_PROCESO o COMPLETADA.',
      }),
    })
    .optional()
    .default('PENDIENTE'),
  fecha_entrega: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha de entrega debe tener el formato YYYY-MM-DD.')
    .nullable()
    .optional(),
  responsable_id: z.number().int().positive().nullable().optional(),
});

// Rutas de lectura: cualquier usuario autenticado (PROFESOR o ESTUDIANTE)
router.get('/', verificarToken, cursosController.listarCursos);
router.get('/:id', verificarToken, validarIdParam('id'), cursosController.obtenerCursoPorId);

// Rutas de escritura: solo profesores
router.post(
  '/',
  verificarToken,
  soloProfesor,
  validar(esquemaCrearCurso),
  cursosController.crearCurso
);
router.put(
  '/:id',
  verificarToken,
  soloProfesor,
  validarIdParam('id'),
  validar(esquemaActualizarCurso),
  cursosController.actualizarCurso
);
router.delete(
  '/:id',
  verificarToken,
  soloProfesor,
  validarIdParam('id'),
  cursosController.eliminarCurso
);

// Crear tarea dentro de un curso también es exclusivo de profesores
router.post(
  '/:cursoId/tareas',
  verificarToken,
  soloProfesor,
  validarIdParam('cursoId'),
  validar(esquemaCrearTarea),
  tareasController.crearTarea
);

module.exports = router;
