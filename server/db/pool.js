const { Pool } = require('pg');

let activePool = null;

function getPool() {
  if (!activePool) {
    activePool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
    activePool.on('error', (err) => {
      console.error('Unexpected PostgreSQL pool error:', err.message);
    });
  }
  return activePool;
}

async function query(text, params) {
  return getPool().query(text, params);
}

function setPool(pool) {
  activePool = pool;
}

module.exports = { getPool, query, setPool };
