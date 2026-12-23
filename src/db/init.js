const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

/**
 * Script sencillo para crear las tablas (schema.sql) y cargar los datos de prueba (seed.sql).
 * Se ejecuta con: npm run db:init
 */
async function inicializarBaseDatos() {
  try {
    const rutaSchema = path.join(__dirname, 'schema.sql');
    const rutaSeed = path.join(__dirname, 'seed.sql');

    const sqlSchema = fs.readFileSync(rutaSchema, 'utf8');
    const sqlSeed = fs.readFileSync(rutaSeed, 'utf8');

    console.log('Ejecutando schema.sql...');
    await pool.query(sqlSchema);

    console.log('Ejecutando seed.sql...');
    await pool.query(sqlSeed);

    console.log('Base de datos inicializada correctamente.');
  } catch (error) {
    console.error('No se pudo inicializar la base de datos:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

inicializarBaseDatos();
