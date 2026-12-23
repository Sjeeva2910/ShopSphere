require('dotenv').config();
const mysql = require('mysql2/promise');
const pool = mysql.createPool({ host: process.env.DB_HOST, user: process.env.DB_USER,
  password: process.env.DB_PASSWORD, database: process.env.DB_NAME, decimalNumbers: true });
async function transaction(work, tries = 3) {
  const c = await pool.getConnection();
  try { await c.beginTransaction(); const r = await work(c); await c.commit(); return r; }
  catch (e) {
    await c.rollback();
    if (e.code === 'ER_LOCK_DEADLOCK' && tries > 1) return transaction(work, tries - 1);
    throw e;
  }
  finally { c.release(); }
}
module.exports = { pool, transaction };
