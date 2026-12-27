# Guía rápida de JWT y roles en el Backend

Este documento explica cómo funciona la autenticación con **JSON Web Tokens (JWT)** y el control de roles (`PROFESOR` y `ESTUDIANTE`) en nuestra API para la ACA de Ingeniería Web.

---

## 1. ¿Cómo funciona el flujo en el proyecto?

1. El usuario se registra (`POST /api/auth/register`) o inicia sesión (`POST /api/auth/login`) enviando su correo y contraseña.
2. En el backend comparamos la contraseña contra `password_hash` usando `bcryptjs` (nunca guardamos claves en texto plano).
3. Si todo coincide, firmamos un token JWT con `jsonwebtoken` usando `JWT_SECRET` y el tiempo de expiración `JWT_EXPIRES_IN` del archivo `.env`.
4. El frontend (o Postman) guarda ese token y lo envía en cada petición protegida dentro del header:
   ```http
   Authorization: Bearer <tu_token_aqui>
   ```
5. El middleware `verificarToken` revisa el token, saca los datos del usuario y los deja en `req.user`. Si falta el token, está mal escrito o ya venció, responde **`401 Unauthorized`**.
6. En las rutas exclusivas de docente, el middleware `soloProfesor` valida `req.user.rol === 'PROFESOR'`. Si entra un estudiante, responde **`403 Forbidden`**.

---

## 2. Qué lleva el token por dentro (Payload)

Cuando generamos el token solo metemos los datos básicos necesarios para identificar al usuario en cada petición (jamás metemos `password_hash`):

```json
{
  "id": 1,
  "nombre": "Prof. Andrés Morales",
  "correo": "profe@cun.edu.co",
  "rol": "PROFESOR",
  "iat": 1766860000,
  "exp": 1766888800
}
```

---

## 3. Variables de entorno necesarias

En `Back/.env` (y documentadas en `.env.example`):

```env
JWT_SECRET=cambia_esta_clave_en_produccion
JWT_EXPIRES_IN=8h
```

- `JWT_SECRET`: clave privada con la que el servidor firma y verifica los tokens. En producción (AWS/Render) debe ser una cadena larga y secreta.
- `JWT_EXPIRES_IN`: cuánto dura la sesión antes de pedir login otra vez (por defecto `8h`).

---

## 4. Permisos por rol (`PROFESOR` vs `ESTUDIANTE`)

| Acción / Endpoint | Público | `ESTUDIANTE` | `PROFESOR` |
| --- | :---: | :---: | :---: |
| `GET /api/health` | Sí | Sí | Sí |
| `POST /api/auth/register` y `/login` | Sí | Sí | Sí |
| `GET /api/auth/me` | No (`401`) | Sí | Sí |
| Ver cursos (`GET /api/cursos`, `/api/cursos/:id`) | No (`401`) | Sí | Sí |
| Crear, editar o borrar cursos | No (`401`) | No (`403`) | Sí |
| Ver tareas (`GET /api/tareas`, `/api/tareas/:id`) | No (`401`) | Sí | Sí |
| Cambiar estado de una tarea (`PATCH /api/tareas/:id/estado`) | No (`401`) | Sí | Sí |
| Crear, editar o borrar tareas | No (`401`) | No (`403`) | Sí |
| Listar usuarios (`GET /api/usuarios`) | No (`401`) | No (`403`) | Sí |

---

## 5. Cómo probarlo rápido con `curl` o Postman

Con `npm run db:init` quedan creados dos usuarios de prueba (clave `123456` para ambos):
- **Profesor**: `profe@cun.edu.co`
- **Estudiante**: `estudiante@cun.edu.co`

Ejemplo de login en terminal:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"correo":"profe@cun.edu.co","password":"123456"}'
```

Con el `token` que te devuelve, ya puedes consultar los cursos:
```bash
curl http://localhost:3000/api/cursos \
  -H "Authorization: Bearer PEGA_AQUI_TU_TOKEN"
```

### Respuestas de error comunes
- **`401 Unauthorized`**: No enviaste el header `Authorization: Bearer ...`, el token está dañado o ya expiró.
- **`403 Forbidden`**: Tu token es válido, pero eres `ESTUDIANTE` e intentaste crear, editar o borrar un curso o tarea.
