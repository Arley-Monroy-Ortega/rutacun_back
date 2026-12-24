const express = require('express');
const { verificarToken, soloProfesor } = require('../middlewares/auth');
const { listarUsuarios } = require('../controllers/auth.controller');

const router = express.Router();

// Solo los profesores pueden ver la lista de usuarios para asignar tareas
router.get('/', verificarToken, soloProfesor, listarUsuarios);

module.exports = router;
