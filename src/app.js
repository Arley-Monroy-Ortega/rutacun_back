const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const db = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const cursosRoutes = require('./routes/cursos.routes');
const tareasRoutes = require('./routes/tareas.routes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Cabeceras de seguridad básicas con Helmet
app.use(helmet());

// Configuración de CORS usando la variable FRONTEND_URL (quitamos "/" final si lo ponen por error)
const origenesPermitidos = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map((url) => url.trim().replace(/\/$/, ''))
  : [];

app.use(
  cors({
    origin(origin, callback) {
      const esCloudflare =
        origin &&
        (origin.endsWith('.workers.dev') || origin.endsWith('.pages.dev'));

      if (
        !origin ||
        origenesPermitidos.length === 0 ||
        origenesPermitidos.includes(origin) ||
        esCloudflare
      ) {
        return callback(null, true);
      }
      return callback(new Error('Origen no permitido por la política de CORS.'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

// Página de bienvenida en la raíz para no mostrar 404 al abrir localhost:3000 en el navegador
app.get('/', (req, res) => {
  return res.status(200).send(`<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>API RutaCUN - Ingeniería Web</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; display: grid; place-items: center; min-height: 100vh; padding: 1rem; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 2rem; max-width: 540px; width: 100%; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.06); }
      .badge { display: inline-block; background: #eef2ff; color: #4f46e5; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
      h1 { margin: 12px 0 8px; font-size: 1.5rem; }
      p { color: #475569; line-height: 1.6; font-size: 0.95rem; margin: 0 0 1.5rem; }
      .actions { display: flex; flex-wrap: wrap; gap: 10px; }
      a { text-decoration: none; font-weight: 600; font-size: 0.9rem; padding: 10px 16px; border-radius: 10px; }
      .btn-primary { background: #4f46e5; color: #fff; }
      .btn-primary:hover { background: #4338ca; }
      .btn-secondary { background: #f1f5f9; color: #0f172a; border: 1px solid #e2e8f0; }
      .btn-secondary:hover { background: #e2e8f0; }
      code { background: #f1f5f9; padding: 2px 6px; border-radius: 6px; font-size: 0.85rem; }
    </style>
  </head>
  <body>
    <main class="card">
      <span class="badge">API REST · ACA Ingeniería Web (CUN)</span>
      <h1>Sistema de Gestión de Tareas y Rutas de Aprendizaje</h1>
      <p>El servidor está activo. Todas las rutas de la API viven bajo <code>/api</code>. Desde aquí puedes ir directo a la documentación o revisar la salud del servidor.</p>
      <div class="actions">
        <a class="btn-primary" href="/docs">Ver documentación (Endpoints y JWT)</a>
        <a class="btn-secondary" href="/api/health">Estado de la API (/api/health)</a>
      </div>
    </main>
  </body>
</html>`);
});

// Vista HTML sencilla con la documentación de rutas, JWT y usuarios de prueba
app.get('/docs', (req, res) => {
  return res.status(200).send(`<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Documentación API - RutaCUN</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 2rem 1rem; }
      .container { max-width: 960px; margin: 0 auto; }
      .top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 1.5rem; }
      a.back { text-decoration: none; color: #4f46e5; font-weight: 600; font-size: 0.9rem; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 1.5rem; margin-bottom: 1.5rem; }
      h1 { margin: 0; font-size: 1.6rem; }
      h2 { margin: 0 0 0.75rem; font-size: 1.15rem; color: #0f172a; }
      p, li { color: #475569; font-size: 0.92rem; line-height: 1.6; }
      table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
      th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; }
      th { color: #475569; font-size: 0.78rem; text-transform: uppercase; }
      code { background: #f1f5f9; padding: 2px 6px; border-radius: 6px; font-size: 0.84rem; }
      pre { background: #0f172a; color: #e2e8f0; padding: 1rem; border-radius: 12px; overflow-x: auto; font-size: 0.84rem; }
      .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; }
      .pub { background: #ecfdf5; color: #059669; }
      .auth { background: #eff6ff; color: #2563eb; }
      .prof { background: #eef2ff; color: #4f46e5; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="top">
        <h1>Documentación de la API — RutaCUN</h1>
        <a class="back" href="/">← Volver al inicio</a>
      </div>

      <section class="card">
        <h2>Autenticación JWT y Usuarios de Prueba</h2>
        <p>Envía el token recibido en <code>POST /api/auth/login</code> dentro del header <code>Authorization: Bearer &lt;token&gt;</code>.</p>
        <ul>
          <li><strong>Profesor:</strong> <code>profe@cun.edu.co</code> / clave <code>123456</code> (puede crear, editar y borrar cursos y tareas).</li>
          <li><strong>Estudiante:</strong> <code>estudiante@cun.edu.co</code> / clave <code>123456</code> (consulta cursos/tareas y cambia el estado de tareas).</li>
        </ul>
        <pre>curl -X POST http://localhost:3000/api/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{"correo":"profe@cun.edu.co","password":"123456"}'</pre>
      </section>

      <section class="card">
        <h2>Tabla de Endpoints (Base: <code>/api</code>)</h2>
        <table>
          <thead>
            <tr><th>Método</th><th>Ruta</th><th>Permiso</th><th>Descripción</th></tr>
          </thead>
          <tbody>
            <tr><td><code>GET</code></td><td><code>/api/health</code></td><td><span class="pill pub">Público</span></td><td>Estado del servidor y PostgreSQL</td></tr>
            <tr><td><code>POST</code></td><td><code>/api/auth/register</code></td><td><span class="pill pub">Público</span></td><td>Registrar usuario y obtener JWT</td></tr>
            <tr><td><code>POST</code></td><td><code>/api/auth/login</code></td><td><span class="pill pub">Público</span></td><td>Iniciar sesión y obtener JWT</td></tr>
            <tr><td><code>GET</code></td><td><code>/api/auth/me</code></td><td><span class="pill auth">Autenticado</span></td><td>Perfil del usuario actual</td></tr>
            <tr><td><code>GET</code></td><td><code>/api/usuarios</code></td><td><span class="pill prof">PROFESOR</span></td><td>Lista de usuarios para asignar tareas</td></tr>
            <tr><td><code>GET</code></td><td><code>/api/cursos</code></td><td><span class="pill auth">Autenticado</span></td><td>Listar cursos con docente y avance</td></tr>
            <tr><td><code>GET</code></td><td><code>/api/cursos/:id</code></td><td><span class="pill auth">Autenticado</span></td><td>Detalle del curso y sus tareas</td></tr>
            <tr><td><code>POST</code></td><td><code>/api/cursos</code></td><td><span class="pill prof">PROFESOR</span></td><td>Crear curso</td></tr>
            <tr><td><code>PUT</code></td><td><code>/api/cursos/:id</code></td><td><span class="pill prof">PROFESOR</span></td><td>Actualizar curso</td></tr>
            <tr><td><code>DELETE</code></td><td><code>/api/cursos/:id</code></td><td><span class="pill prof">PROFESOR</span></td><td>Eliminar curso y sus tareas</td></tr>
            <tr><td><code>GET</code></td><td><code>/api/tareas</code></td><td><span class="pill auth">Autenticado</span></td><td>Listar tareas con filtros (<code>curso_id</code>, <code>responsable_id</code>, <code>estado</code>, <code>prioridad</code>)</td></tr>
            <tr><td><code>POST</code></td><td><code>/api/cursos/:cursoId/tareas</code></td><td><span class="pill prof">PROFESOR</span></td><td>Crear tarea en un curso</td></tr>
            <tr><td><code>PUT</code></td><td><code>/api/tareas/:id</code></td><td><span class="pill prof">PROFESOR</span></td><td>Editar tarea</td></tr>
            <tr><td><code>PATCH</code></td><td><code>/api/tareas/:id/estado</code></td><td><span class="pill auth">Autenticado</span></td><td>Cambiar estado de tarea</td></tr>
            <tr><td><code>DELETE</code></td><td><code>/api/tareas/:id</code></td><td><span class="pill prof">PROFESOR</span></td><td>Eliminar tarea</td></tr>
          </tbody>
        </table>
      </section>
    </div>
  </body>
</html>`);
});

// Ruta pública de monitoreo para AWS o Docker
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    return res.status(200).json({
      ok: true,
      servicio: 'api-tareas-rutas-cun',
      base_datos: 'conectada',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(503).json({
      ok: false,
      servicio: 'api-tareas-rutas-cun',
      base_datos: 'desconectada',
      mensaje: 'No fue posible conectar con PostgreSQL.',
    });
  }
});

// Rutas de autenticación y API protegida
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/cursos', cursosRoutes);
app.use('/api/tareas', tareasRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
