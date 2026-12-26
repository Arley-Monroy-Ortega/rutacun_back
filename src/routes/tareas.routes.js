const express = require('express');
const { z } = require('zod');
const { validar, validarIdParam } = require('../middlewares/validate');
const { verificarToken, soloProfesor } = require('../middlewares/auth');
const tareasController = require('../controllers/tareas.controller');

const router = express.Router();

const PRIORIDADES = ['BAJA', 'MEDIA', 'ALTA'];
const ESTADOS = ['PENDIENTE', 'EN_PROCESO', 'COMPLETADA'];

const esquemaFiltrosTareas = z.object({
  curso_id: z
    .string()
    .regex(/^\d+$/, 'El filtro curso_id debe ser un número entero positivo.')
    .transform((val) => Number(val))
    .refine((num) => num > 0, 'El filtro curso_id debe ser mayor que cero.')
    .optional(),
  responsable_id: z
    .string()
    .regex(/^\d+$/, 'El filtro responsable_id debe ser un número entero positivo.')
    .transform((val) => Number(val))
    .refine((num) => num > 0, 'El filtro responsable_id debe ser mayor que cero.')
    .optional(),
  estado: z
    .enum(ESTADOS, {
      errorMap: () => ({
        message: 'El filtro estado debe ser PENDIENTE, EN_PROCESO o COMPLETADA.',
      }),
    })
    .optional(),
  prioridad: z
    .enum(PRIORIDADES, {
      errorMap: () => ({
        message: 'El filtro prioridad debe ser BAJA, MEDIA o ALTA.',
      }),
    })
    .optional(),
});

const esquemaActualizarTarea = z
  .object({
    titulo: z
      .string()
      .trim()
      .min(3, 'El título de la tarea debe tener al menos 3 caracteres.')
      .max(150, 'El título de la tarea no puede superar los 150 caracteres.')
      .optional(),
    descripcion: z.string().trim().optional(),
    prioridad: z
      .enum(PRIORIDADES, {
        errorMap: () => ({ message: 'La prioridad debe ser BAJA, MEDIA o ALTA.' }),
      })
      .optional(),
    estado: z
      .enum(ESTADOS, {
        errorMap: () => ({
          message: 'El estado debe ser PENDIENTE, EN_PROCESO o COMPLETADA.',
        }),
      })
      .optional(),
    fecha_entrega: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha de entrega debe tener el formato YYYY-MM-DD.')
      .nullable()
      .optional(),
    responsable_id: z.number().int().positive().nullable().optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar la tarea.',
  });

const esquemaCambiarEstado = z.object({
  estado: z.enum(ESTADOS, {
    errorMap: () => ({
      message: 'El estado debe ser PENDIENTE, EN_PROCESO o COMPLETADA.',
    }),
  }),
});

// Consulta y cambio de estado: permitidos para profesores y estudiantes autenticados
router.get(
  '/',
  verificarToken,
  validar(esquemaFiltrosTareas, 'query'),
  tareasController.listarTareas
);
router.get('/:id', verificarToken, validarIdParam('id'), tareasController.obtenerTareaPorId);
router.patch(
  '/:id/estado',
  verificarToken,
  validarIdParam('id'),
  validar(esquemaCambiarEstado),
  tareasController.cambiarEstadoTarea
);

// Edición completa y eliminación: solo para profesores
router.put(
  '/:id',
  verificarToken,
  soloProfesor,
  validarIdParam('id'),
  validar(esquemaActualizarTarea),
  tareasController.actualizarTarea
);
router.delete(
  '/:id',
  verificarToken,
  soloProfesor,
  validarIdParam('id'),
  tareasController.eliminarTarea
);

module.exports = router;
