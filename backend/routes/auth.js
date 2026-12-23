const router = require('express').Router(), bcrypt = require('bcrypt'), jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { fail, wrap, text, password: secret, auth } = require('../util');
const token = id => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1d' });

router.post('/register', wrap(async (req, res) => {
  const name = text(req.body.name, 'name', 100), email = text(req.body.email, 'email').toLowerCase();
  const password = secret(req.body.password);
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) throw fail(400, 'Valid email and 8+ character password required');
  const [r] = await pool.query('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)', [name, email, await bcrypt.hash(password, 10)]);
  res.status(201).json({ token: token(r.insertId), user: { id: r.insertId, name, email, role: 'user' } });
}));
router.post('/login', wrap(async (req, res) => {
  const [[u]] = await pool.query('SELECT * FROM users WHERE email=?', [text(req.body.email, 'email').toLowerCase()]);
  if (!u || !await bcrypt.compare(secret(req.body.password), u.password_hash)) throw fail(401, 'Wrong email or password');
  const { password_hash, ...user } = u;
  res.json({ token: token(u.id), user });
}));
router.get('/me', auth, (req, res) => res.json(req.user));
module.exports = router;
