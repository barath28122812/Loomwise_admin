const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./pool');

function isConnectionError(err) {
  if (!err) return false;
  const code = err.code || '';
  if (code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'ETIMEDOUT') return true;
  if (Array.isArray(err.errors)) return err.errors.some(isConnectionError);
  return false;
}

async function seedSuperAdmin() {
  const email = (process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.warn('SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD not set; skipping super admin seed.');
    return;
  }

  const existing = await db.query(
    'SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
    [email]
  );

  if (existing.rows.length === 0) {
    const passwordHash = await bcrypt.hash(password, 12);
    await db.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, 'superadmin')`,
      [email, passwordHash]
    );
    console.log('Super admin user seeded.');
  }
}

async function initDb() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  try {
    await db.query(schemaSql);
    await seedSuperAdmin();
    console.log('Connected to PostgreSQL.');
    return;
  } catch (err) {
    const reason = err && err.message ? err.message : String(err);
    console.warn('PostgreSQL unavailable (' + reason + '). Falling back to in-memory database for local run.');
    console.warn('To use real PostgreSQL, start Postgres and ensure DATABASE_URL in server/.env is correct.');

    const { newDb } = require('pg-mem');
    const mem = newDb({ autoCreateForeignKeyIndices: true });
    // pg-mem doesn't support TIMESTAMPTZ/default now() the same way in all cases; adapt schema.
    mem.public.none(`
      CREATE TABLE users (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'superadmin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const adapter = mem.adapters.createPg();
    const { Pool: MemPool } = adapter;
    db.setPool(new MemPool());

    await seedSuperAdmin();
    console.log('In-memory database ready (data will not persist).');
  }
}

module.exports = { initDb };
