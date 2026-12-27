# Backend - Sistema de Gestión de Tareas y Rutas de Aprendizaje (ACA Ingeniería Web - CUN)

API REST desarrollada con **Node.js**, **Express**, **PostgreSQL** y **JWT** para administrar usuarios con roles (`PROFESOR` y `ESTUDIANTE`), cursos y tareas, calculando automáticamente el porcentaje de avance de cada curso.

## Requisitos previos

- Node.js 18 o superior (probado en Node 24)
- PostgreSQL 14 o superior

## Instalación y puesta en marcha

1. Instalar dependencias:
   ```bash
   npm install
   ```

2. Configurar variables de entorno copiando `.env.example` a `.env`:
   ```bash
   cp .env.example .env
   ```
   Asegúrate de configurar `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` y `JWT_EXPIRES_IN`.

3. Crear las tablas y cargar los usuarios, cursos y tareas de prueba:
   ```bash
   npm run db:init
   ```
   Usuarios iniciales cargados por `seed.sql` (contraseña `123456`):
   - **Profesor**: `profe@cun.edu.co`
   - **Estudiante**: `estudiante@cun.edu.co`

4. Levantar el servidor:
   ```bash
   npm run dev
   ```

## Pruebas automatizadas

Las pruebas usan **Jest** y **Supertest** con mock del pool de PostgreSQL para validar login, registro, errores `401`/`403`, permisos por rol y CRUD sin tocar la base de datos real:

```bash
npm test
```

## Documentación de la API

- Consulta [docs/endpoints.md](./docs/endpoints.md) para ver la tabla de rutas, roles requeridos, ejemplos JSON y códigos HTTP.
- Consulta [docs/jwt.md](./docs/jwt.md) para ver cómo funciona el flujo de autenticación JWT, variables de entorno y permisos por rol.
