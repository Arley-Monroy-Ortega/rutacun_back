const { Pool } = require('pg');
require('dotenv').config();

// Si estamos en la nube (por ejemplo Render, Railway o AWS RDS) normalmente nos dan DATABASE_URL
// y toca activar SSL para que no rechace la conexión.
const usarSSL =
  process.env.DB_SSL === 'true' ||
  (Boolean(process.env.DATABASE_URL) && process.env.NODE_ENV === 'production');

const configuracionPool = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: usarSSL ? { rejectUnauthorized: false } : false,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'cun',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD ?? '',
      ssl: usarSSL ? { rejectUnauthorized: false } : false,
    };

/**
 * Pool compartido de conexiones a PostgreSQL.
 * Lo exportamos para reutilizarlo en los controladores y en el script de inicialización.
 */
const pool = new Pool(configuracionPool);

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de PostgreSQL:', err.message);
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
};
