const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Mockeamos el pool de PostgreSQL para no tocar datos reales al correr las pruebas
jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  pool: {
    query: jest.fn(),
    end: jest.fn(),
  },
}));

const db = require('../src/config/db');
const app = require('../src/app');

const JWT_SECRET = process.env.JWT_SECRET || 'cambia_esta_clave_en_produccion';

function crearTokenPrueba(usuario) {
  return jwt.sign(usuario, JWT_SECRET, { expiresIn: '1h' });
}

const tokenProfesor = crearTokenPrueba({
  id: 1,
  nombre: 'Prof. Andrés Morales',
  correo: 'profe@cun.edu.co',
  rol: 'PROFESOR',
});

const tokenEstudiante = crearTokenPrueba({
  id: 2,
  nombre: 'Laura Martínez',
  correo: 'estudiante@cun.edu.co',
  rol: 'ESTUDIANTE',
});

describe('API Sistema de Gestión de Tareas y Rutas de Aprendizaje (con JWT y Roles)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/health debe ser público y responder 200', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ '?column?': 1 }], rowCount: 1 });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.base_datos).toBe('conectada');
  });

  test('POST /api/auth/register debe crear usuario con password hasheada y responder 201', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // correo no existe
      .mockResolvedValueOnce({
        rows: [
          {
            id: 10,
            nombre: 'Camila Rojas',
            correo: 'camila@cun.edu.co',
            rol: 'ESTUDIANTE',
            created_at: '2026-12-27T19:00:00.000Z',
          },
        ],
        rowCount: 1,
      });

    const res = await request(app).post('/api/auth/register').send({
      nombre: 'Camila Rojas',
      correo: 'camila@cun.edu.co',
      password: 'clave123',
      rol: 'ESTUDIANTE',
    });

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test('POST /api/auth/login debe responder 200 con token si las credenciales son válidas', async () => {
    const hash = await bcrypt.hash('123456', 10);
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          nombre: 'Prof. Andrés Morales',
          correo: 'profe@cun.edu.co',
          password_hash: hash,
          rol: 'PROFESOR',
        },
      ],
      rowCount: 1,
    });

    const res = await request(app).post('/api/auth/login').send({
      correo: 'profe@cun.edu.co',
      password: '123456',
    });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.rol).toBe('PROFESOR');
  });

  test('GET /api/cursos sin token debe responder 401', async () => {
    const res = await request(app).get('/api/cursos');

    expect(res.status).toBe(401);
    expect(res.body.ok).toBe(false);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('POST /api/cursos con rol ESTUDIANTE debe responder 403', async () => {
    const res = await request(app)
      .post('/api/cursos')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({
        titulo: 'Curso no permitido',
        categoria: 'Backend',
      });

    expect(res.status).toBe(403);
    expect(res.body.ok).toBe(false);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('DELETE /api/cursos/1 con rol ESTUDIANTE debe responder 403', async () => {
    const res = await request(app)
      .delete('/api/cursos/1')
      .set('Authorization', `Bearer ${tokenEstudiante}`);

    expect(res.status).toBe(403);
    expect(res.body.ok).toBe(false);
  });

  test('POST /api/cursos con rol PROFESOR debe crear curso válido y responder 201', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          titulo: 'Arquitectura de Software',
          descripcion: 'Patrones y buenas prácticas',
          categoria: 'Backend',
          color: '#2563eb',
          profesor_id: 1,
        },
      ],
      rowCount: 1,
    });

    const res = await request(app)
      .post('/api/cursos')
      .set('Authorization', `Bearer ${tokenProfesor}`)
      .send({
        titulo: 'Arquitectura de Software',
        descripcion: 'Patrones y buenas prácticas',
        categoria: 'Backend',
        color: '#2563eb',
      });

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.datos.profesor_nombre).toBe('Prof. Andrés Morales');
  });

  test('POST /api/cursos con título menor a 4 caracteres debe responder 422', async () => {
    const res = await request(app)
      .post('/api/cursos')
      .set('Authorization', `Bearer ${tokenProfesor}`)
      .send({ titulo: 'SQL' });

    expect(res.status).toBe(422);
    expect(res.body.ok).toBe(false);
  });

  test('POST /api/cursos/:cursoId/tareas debe responder 404 si el curso no existe', async () => {
    db.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

    const res = await request(app)
      .post('/api/cursos/99/tareas')
      .set('Authorization', `Bearer ${tokenProfesor}`)
      .send({ titulo: 'Configurar JWT', prioridad: 'ALTA' });

    expect(res.status).toBe(404);
    expect(res.body.ok).toBe(false);
  });

  test('PATCH /api/tareas/:id/estado debe permitir a un ESTUDIANTE cambiar el estado (200)', async () => {
    db.query.mockResolvedValueOnce({
      rows: [{ id: 5, titulo: 'Repasar JOINs', estado: 'COMPLETADA' }],
      rowCount: 1,
    });

    const res = await request(app)
      .patch('/api/tareas/5/estado')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({ estado: 'COMPLETADA' });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.datos.estado).toBe('COMPLETADA');
  });

  test('GET /api/tareas debe filtrar correctamente por curso_id, estado y prioridad', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 10,
          curso_id: 1,
          curso_titulo: 'Ingeniería Web',
          responsable_nombre: 'Laura Martínez',
          titulo: 'Subir proyecto a AWS',
          prioridad: 'ALTA',
          estado: 'PENDIENTE',
        },
      ],
      rowCount: 1,
    });

    const res = await request(app)
      .get('/api/tareas?curso_id=1&estado=PENDIENTE&prioridad=ALTA')
      .set('Authorization', `Bearer ${tokenEstudiante}`);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.datos[0].responsable_nombre).toBe('Laura Martínez');
  });
});
