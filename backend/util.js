const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const text = (v, field, max = 150) => {
  if (typeof v !== 'string' || !v.trim() || v.trim().length > max) throw fail(400, `Invalid ${field}`);
  return v.trim();
};
// bcrypt only reads the first 72 bytes, so longer passwords are rejected, not cut.
const password = v => {
  const p = text(v, 'password', 1000);
  if (Buffer.byteLength(p, 'utf8') > 72) throw fail(400, 'Password is too long (maximum 72 bytes)');
  return p;
};
const int = (v, field, min = 1) => {
  const n = Number(v);
  if (!['number', 'string'].includes(typeof v) || v === '' || !Number.isInteger(n) || n < min || n > 1000000) throw fail(400, `Invalid ${field}`);
  return n;
};
const auth = wrap(async (req, res, next) => {
  let id;
  try { id = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET, { algorithms: ['HS256'] }).id; }
  catch { throw fail(401, 'Please log in'); }
  const [[user]] = await pool.query('SELECT id,name,email,role FROM users WHERE id=?', [id]);
  if (!user) throw fail(401, 'Please log in');
  req.user = user; next();
});
const admin = (req, res, next) => req.user.role === 'admin' ? next() : next(fail(403, 'Admin only'));
module.exports = { fail, wrap, text, password, int, auth, admin };
