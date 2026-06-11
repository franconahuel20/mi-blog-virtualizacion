require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function initDb() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Base de datos inicializada correctamente.');
  await pool.end();
}

initDb().catch((error) => {
  console.error('Error inicializando la base de datos:', error.message);
  process.exit(1);
});
