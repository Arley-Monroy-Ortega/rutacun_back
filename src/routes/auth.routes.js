const express = require('express');
const { z } = require('zod');
const { validar } = require('../middlewares/validate');
const { verificarToken } = require('../middlewares/auth');
const authController = require('../controllers/auth.controller');

const router = express.Router();

// Aceptamos "correo" o "email" por si el cliente manda cualquiera de los dos nombres
const esquemaRegistro = z
  .object({
    nombre: z
      .string({ required_error: 'El nombre es obligatorio.' })
      .trim()
      .min(3, 'El nombre debe tener al menos 3 caracteres.')
      .max(120, 'El nombre no puede superar los 120 caracteres.'),
    correo: z.string().trim().email('Ingresa un correo electrónico válido.').optional(),
    email: z.string().trim().email('Ingresa un correo electrónico válido.').optional(),
    password: z
      .string({ required_error: 'La contraseña es obligatoria.' })
      .min(6, 'La contraseña debe tener al menos 6 caracteres.'),
    rol: z
      .enum(['ESTUDIANTE', 'PROFESOR'], {
        errorMap: () => ({ message: 'El rol debe ser ESTUDIANTE o PROFESOR.' }),
      })
      .optional()
      .default('ESTUDIANTE'),
  })
  .refine((data) => Boolean(data.correo || data.email), {
    message: 'El correo electrónico es obligatorio.',
    path: ['correo'],
  });

const esquemaLogin = z
  .object({
    correo: z.string().trim().email('Ingresa un correo electrónico válido.').optional(),
    email: z.string().trim().email('Ingresa un correo electrónico válido.').optional(),
    password: z
      .string({ required_error: 'La contraseña es obligatoria.' })
      .min(1, 'La contraseña es obligatoria.'),
  })
  .refine((data) => Boolean(data.correo || data.email), {
    message: 'El correo electrónico es obligatorio.',
    path: ['correo'],
  });

router.post('/register', validar(esquemaRegistro), authController.registrar);
router.post('/login', validar(esquemaLogin), authController.login);
router.get('/me', verificarToken, authController.obtenerPerfil);

module.exports = router;
