const router = require('express').Router();
const { pool, transaction } = require('../db');
const { fail, wrap, text, int, auth, admin } = require('../util');

router.post('/orders', auth, wrap(async (req, res) => {
  const name = text(req.body.customer_name, 'name', 100), address = text(req.body.address, 'address', 500);
  const phone = text(req.body.phone, 'phone', 10);
  if (!/^\d{10}$/.test(phone)) throw fail(400, 'Phone must be 10 digits');
  const order = await transaction(async c => {
    const [items] = await c.query(`SELECT p.id, p.name, p.price, p.stock, c.quantity FROM cart_items c
      JOIN products p ON p.id=c.product_id WHERE c.user_id=? AND p.is_active ORDER BY p.id FOR UPDATE`, [req.user.id]);
    if (!items.length) throw fail(400, 'Cart is empty');
    const short = items.find(i => i.quantity > i.stock);
    if (short) throw fail(409, `Only ${short.stock} of ${short.name} in stock`);
    const total = Number(items.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2));
    const [r] = await c.query('INSERT INTO orders (user_id,customer_name,address,phone,total) VALUES (?,?,?,?,?)', [req.user.id, name, address, phone, total]);
    for (const i of items) {
      await c.query('INSERT INTO order_items (order_id,product_id,product_name,price,quantity) VALUES (?,?,?,?,?)', [r.insertId, i.id, i.name, i.price, i.quantity]);
      await c.query('UPDATE products SET stock=stock-? WHERE id=?', [i.quantity, i.id]);
    }
    await c.query('DELETE FROM cart_items WHERE user_id=?', [req.user.id]);
    return { id: r.insertId, total };
  });
  res.status(201).json(order);
}));
router.get('/orders', auth, wrap(async (req, res) =>
  res.json((await pool.query('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC', [req.user.id]))[0])));
router.get('/orders/:id', auth, wrap(async (req, res) => {
  const [[order]] = await pool.query('SELECT * FROM orders WHERE id=?', [int(req.params.id, 'id')]);
  if (!order || (order.user_id !== req.user.id && req.user.role !== 'admin')) throw fail(404, 'Order not found');
  [order.items] = await pool.query('SELECT * FROM order_items WHERE order_id=?', [order.id]);
  res.json(order);
}));
router.get('/admin/orders', auth, admin, wrap(async (req, res) =>
  res.json((await pool.query('SELECT o.*, u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC'))[0])));
router.put('/admin/orders/:id/status', auth, admin, wrap(async (req, res) => {
  const { status } = req.body, id = int(req.params.id, 'id');
  if (!['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) throw fail(400, 'Invalid status');
  await transaction(async c => {
    const [[o]] = await c.query('SELECT status FROM orders WHERE id=? FOR UPDATE', [id]);
    if (!o) throw fail(404, 'Order not found');
    const next = { Pending: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered'] };
    if (!next[o.status]?.includes(status)) throw fail(409, `Cannot change ${o.status} to ${status}`);
    if (status === 'Cancelled')
      await c.query('UPDATE products p JOIN order_items i ON i.product_id=p.id SET p.stock=p.stock+i.quantity WHERE i.order_id=?', [id]);
    await c.query('UPDATE orders SET status=? WHERE id=?', [status, id]);
  });
  res.json({ message: 'Status updated' });
}));
router.get('/admin/stats', auth, admin, wrap(async (req, res) => {
  const [[stats]] = await pool.query(`SELECT (SELECT COUNT(*) FROM products WHERE is_active) AS products,
    (SELECT COUNT(*) FROM users WHERE role='user') AS users, (SELECT COUNT(*) FROM orders) AS orders,
    (SELECT COALESCE(SUM(total),0) FROM orders WHERE status<>'Cancelled') AS revenue`);
  [stats.recent] = await pool.query('SELECT * FROM orders ORDER BY id DESC LIMIT 5');
  res.json(stats);
}));
router.get('/admin/users', auth, admin, wrap(async (req, res) =>
  res.json((await pool.query('SELECT id,name,email,role,created_at FROM users'))[0])));
module.exports = router;
