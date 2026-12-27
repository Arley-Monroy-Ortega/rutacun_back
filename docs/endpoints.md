# Documentación de Endpoints - API REST

Base URL local por defecto: `http://localhost:3000/api`

Todas las rutas protegidas esperan el header:
`Authorization: Bearer <token>`

---

## Tabla de rutas

| Método | Ruta | Rol requerido | Descripción | Códigos HTTP |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Público | Verifica que el servidor y PostgreSQL respondan | `200`, `503` |
| `POST` | `/api/auth/register` | Público | Registra un usuario (`ESTUDIANTE` o `PROFESOR`) y entrega JWT | `201`, `400`, `422`, `500` |
| `POST` | `/api/auth/login` | Público | Valida credenciales y devuelve `{ token, user }` | `200`, `401`, `422`, `500` |
| `GET` | `/api/auth/me` | Autenticado | Devuelve los datos del usuario en sesión | `200`, `401`, `500` |
| `GET` | `/api/usuarios` | `PROFESOR` | Lista básica de usuarios (`id`, `nombre`, `correo`, `rol`) | `200`, `401`, `403`, `500` |
| `GET` | `/api/cursos` | Autenticado | Lista cursos con `profesor_nombre`, conteo de tareas y `%` avance | `200`, `401`, `500` |
| `GET` | `/api/cursos/:id` | Autenticado | Detalle del curso con docente, avance y sus tareas | `200`, `400`, `401`, `404`, `500` |
| `POST` | `/api/cursos` | `PROFESOR` | Crea un curso asignando `profesor_id = req.user.id` | `201`, `400`, `401`, `403`, `422`, `500` |
| `PUT` | `/api/cursos/:id` | `PROFESOR` | Actualiza un curso existente | `200`, `400`, `401`, `403`, `404`, `422`, `500` |
| `DELETE` | `/api/cursos/:id` | `PROFESOR` | Elimina un curso y en cascada sus tareas | `200`, `400`, `401`, `403`, `404`, `500` |
| `GET` | `/api/tareas` | Autenticado | Lista tareas con filtros (`curso_id`, `responsable_id`, `estado`, `prioridad`) y `responsable_nombre` | `200`, `401`, `422`, `500` |
| `GET` | `/api/tareas/:id` | Autenticado | Consulta una tarea por su id | `200`, `400`, `401`, `404`, `500` |
| `POST` | `/api/cursos/:cursoId/tareas` | `PROFESOR` | Crea una tarea dentro de un curso existente | `201`, `400`, `401`, `403`, `404`, `422`, `500` |
| `PUT` | `/api/tareas/:id` | `PROFESOR` | Actualiza los campos de una tarea | `200`, `400`, `401`, `403`, `404`, `422`, `500` |
| `PATCH` | `/api/tareas/:id/estado` | Autenticado (`PROFESOR` o `ESTUDIANTE`) | Cambia el estado de una tarea | `200`, `400`, `401`, `404`, `422`, `500` |
| `DELETE` | `/api/tareas/:id` | `PROFESOR` | Elimina una tarea por su id | `200`, `400`, `401`, `403`, `404`, `500` |

---

## Ejemplos de autenticación y errores de permisos

### Registro (`POST /api/auth/register`)
Body JSON:
```json
{
  "nombre": "Laura Martínez",
  "correo": "laura@cun.edu.co",
  "password": "secreto123",
  "rol": "ESTUDIANTE"
}
```

Respuesta `201 Created`:
```json
{
  "ok": true,
  "mensaje": "Usuario registrado correctamente.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 2,
    "nombre": "Laura Martínez",
    "correo": "laura@cun.edu.co",
    "rol": "ESTUDIANTE"
  }
}
```

### Login (`POST /api/auth/login`)
Body JSON:
```json
{
  "correo": "profe@cun.edu.co",
  "password": "123456"
}
```

### Error `401 Unauthorized` (sin token o token expirado)
```json
{
  "ok": false,
  "mensaje": "Acceso no autorizado. Debes iniciar sesión para continuar."
}
```

### Error `403 Forbidden` (estudiante intentando crear o borrar cursos/tareas)
```json
{
  "ok": false,
  "mensaje": "No tienes permisos suficientes. Esta acción es solo para profesores."
}
```
