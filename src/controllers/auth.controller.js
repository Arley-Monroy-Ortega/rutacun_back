const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');

const JWT_SECRET = process.env.JWT_SECRET || 'cambia_esta_clave_en_produccion';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

function generarToken(usuario) {
  return jwt.sign(
    {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Registra un usuario nuevo (ESTUDIANTE o PROFESOR), guarda la clave encriptada
 * y devuelve el token JWT junto con el perfil sin password_hash.
 */
async function registrar(req, res, next) {
  try {
    const { nombre, correo, email, password, rol } = req.body;
    const correoNormalizado = (correo || email).toLowerCase().trim();

    const yaExiste = await db.query(
      'SELECT id FROM usuarios WHERE correo = $1',
      [correoNormalizado]
    );

    if (yaExiste.rowCount > 0) {
      throw new AppError('Ya existe una cuenta registrada con ese correo.', 400);
    }

    // Encriptamos la clave antes de guardarla en la base de datos
    const passwordHash = await bcrypt.hash(password, 10);

    const { rows } = await db.query(
      `INSERT INTO usuarios (nombre, correo, password_hash, rol)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nombre, correo, rol, created_at`,
      [nombre, correoNormalizado, passwordHash, rol]
    );

    const user = rows[0];
    const token = generarToken(user);

    return res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado correctamente.',
      token,
      user,
      datos: { token, user },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Inicia sesión validando correo y contraseña contra el hash guardado.
 */
async function login(req, res, next) {
  try {
    const { correo, email, password } = req.body;
    const correoNormalizado = (correo || email).toLowerCase().trim();

    const { rows, rowCount } = await db.query(
      `SELECT id, nombre, correo, password_hash, rol, created_at
       FROM usuarios
       WHERE correo = $1`,
      [correoNormalizado]
    );

    if (rowCount === 0) {
      throw new AppError('Correo o contraseña incorrectos.', 401);
    }

    const registro = rows[0];
    const claveValida = await bcrypt.compare(password, registro.password_hash);

    if (!claveValida) {
      throw new AppError('Correo o contraseña incorrectos.', 401);
    }

    // Armamos el objeto limpio para no mandar nunca el password_hash
    const user = {
      id: registro.id,
      nombre: registro.nombre,
      correo: registro.correo,
      rol: registro.rol,
      created_at: registro.created_at,
    };

    const token = generarToken(user);

    return res.status(200).json({
      ok: true,
      mensaje: 'Sesión iniciada correctamente.',
      token,
      user,
      datos: { token, user },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Devuelve los datos actualizados del usuario que tiene la sesión activa.
 */
async function obtenerPerfil(req, res, next) {
  try {
    const { rows, rowCount } = await db.query(
      `SELECT id, nombre, correo, rol, created_at
       FROM usuarios
       WHERE id = $1`,
      [req.user.id]
    );

    if (rowCount === 0) {
      throw new AppError('El usuario de esta sesión ya no existe.', 401);
    }

    return res.status(200).json({
      ok: true,
      user: rows[0],
      datos: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lista básica de usuarios (solo para profesores) para asignar responsables en tareas.
 */
async function listarUsuarios(req, res, next) {
  try {
    const { rows } = await db.query(
      `SELECT id, nombre, correo, rol
       FROM usuarios
       ORDER BY nombre ASC`
    );

    return res.status(200).json({
      ok: true,
      datos: rows,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  registrar,
  login,
  obtenerPerfil,
  listarUsuarios,
};
