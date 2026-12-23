const bcrypt = require('bcrypt');
const { pool } = require('./db');
const { password } = require('./util');
(async () => {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: raw } = process.env;
  const pw = raw && password(raw);
  if (!email || !pw || pw.length < 8) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ chars) in .env');
  const [[found]] = await pool.query('SELECT role FROM users WHERE email=?', [email.toLowerCase()]);
  if (found) { console.log(found.role === 'admin' ? 'Admin already exists' : 'Email belongs to a normal user; choose another'); return pool.end(); }
  await pool.query("INSERT INTO users (name,email,password_hash,role) VALUES ('Admin',?,?,'admin')", [email.toLowerCase(), await bcrypt.hash(pw, 10)]);
  console.log('Admin created'); await pool.end();
})().catch(e => { console.error(e.message); process.exit(1); });
