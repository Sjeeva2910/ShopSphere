const router = require('express').Router(), multer = require('multer'), crypto = require('crypto');
const { pool, transaction } = require('../db');
const { fail, wrap, text, int, auth, admin } = require('../util');
const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.diskStorage({ destination: __dirname + '/../uploads',
    filename: (req, f, cb) => cb(null, crypto.randomUUID() + types[f.mimetype]) }),
  limits: { fileSize: 2e6 },
  fileFilter: (req, f, cb) => types[f.mimetype] ? cb(null, true) : cb(fail(400, 'Only JPG, PNG or WEBP'))
}).single('image');
const fs = require('fs'), sharp = require('sharp');
const formats = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' };
sharp.cache(false); // releases files at once, so they can be deleted on Windows
// Decodes every pixel; truncated, corrupt or mislabelled files are rejected.
async function checkImage(req, res, next) {
  if (!req.file) return next();
  try {
    const image = sharp(req.file.path, { failOn: 'warning', limitInputPixels: 25e6 });
    if ((await image.metadata()).format !== formats[req.file.mimetype]) throw new Error('format mismatch');
    await image.stats();
    next();
  } catch {
    next(fail(400, 'File is not a valid image')); // the error handler deletes the file
  }
}
const SELECT = 'SELECT p.*, c.name AS category FROM products p JOIN categories c ON c.id=p.category_id WHERE p.is_active';

router.get('/products', wrap(async (req, res) => {
  const { search, category, sort } = req.query;
  let sql = SELECT; const args = [];
  if (search) { sql += ' AND p.name LIKE ?'; args.push(`%${search}%`); }
  if (category) { sql += ' AND p.category_id=?'; args.push(int(category, 'category')); }
  sql += ' ORDER BY ' + ({ price_asc: 'p.price', price_desc: 'p.price DESC' }[sort] || 'p.id DESC');
  res.json((await pool.query(sql, args))[0]);
}));
router.get('/products/:id', wrap(async (req, res) => {
  const [[p]] = await pool.query(SELECT + ' AND p.id=?', [int(req.params.id, 'id')]);
  if (!p) throw fail(404, 'Product not found');
  res.json(p);
}));
function fields(req) {
  const b = req.body || {}, price = Number(b.price);
  if (!(price > 0 && price < 1e7)) throw fail(400, 'Invalid price');
  const data = { name: text(b.name, 'name'), description: text(b.description, 'description', 2000), price,
    stock: int(b.stock, 'stock', 0), category_id: int(b.category_id, 'category') };
  if (req.file) data.image_url = '/uploads/' + req.file.filename;
  return data;
}
router.post('/products', auth, admin, upload, checkImage, wrap(async (req, res) => {
  const [r] = await pool.query('INSERT INTO products SET ?', [fields(req)]);
  res.status(201).json({ id: r.insertId });
}));
router.put('/products/:id', auth, admin, upload, checkImage, wrap(async (req, res) => {
  const id = int(req.params.id, 'id');
  const data = fields(req);
  const [[old]] = await pool.query('SELECT image_url FROM products WHERE id=? AND is_active', [id]);
  if (!old) throw fail(404, 'Product not found');
  await pool.query('UPDATE products SET ? WHERE id=? AND is_active', [data, id]);
  if (req.file && old.image_url) fs.unlink(__dirname + '/..' + old.image_url, () => {});
  res.json({ message: 'Updated' });
}));
router.delete('/products/:id', auth, admin, wrap(async (req, res) => {
  const id = int(req.params.id, 'id');
  const [r] = await pool.query('UPDATE products SET is_active=FALSE WHERE id=? AND is_active', [id]);
  if (!r.affectedRows) throw fail(404, 'Product not found');
  await pool.query('DELETE FROM cart_items WHERE product_id=?', [id]);
  res.json({ message: 'Deleted' });
}));

router.get('/categories', wrap(async (req, res) => res.json((await pool.query('SELECT * FROM categories ORDER BY name'))[0])));
router.post('/categories', auth, admin, wrap(async (req, res) => {
  const [r] = await pool.query('INSERT INTO categories (name) VALUES (?)', [text(req.body.name, 'name', 80)]);
  res.status(201).json({ id: r.insertId });
}));
router.put('/categories/:id', auth, admin, wrap(async (req, res) => {
  const name = text(req.body.name, 'name', 80), id = int(req.params.id, 'id');
  const [[found]] = await pool.query('SELECT id FROM categories WHERE id=?', [id]);
  if (!found) throw fail(404, 'Category not found');
  await pool.query('UPDATE categories SET name=? WHERE id=?', [name, id]);
  res.json({ message: 'Updated' });
}));
router.delete('/categories/:id', auth, admin, wrap(async (req, res) => {
  const [r] = await pool.query('DELETE FROM categories WHERE id=?', [int(req.params.id, 'id')]);
  if (!r.affectedRows) throw fail(404, 'Category not found');
  res.json({ message: 'Deleted' });
}));

router.get('/cart', auth, wrap(async (req, res) => {
  const [items] = await pool.query(`SELECT p.id AS product_id, p.name, p.price, p.stock, p.image_url, c.quantity, p.price*c.quantity AS subtotal
    FROM cart_items c JOIN products p ON p.id=c.product_id WHERE c.user_id=?`, [req.user.id]);
  res.json({ items, total: Number(items.reduce((s, i) => s + i.subtotal, 0).toFixed(2)) });
}));
async function setQuantity(req, productId, add) {
  const id = int(productId, 'product'), qty = int(req.body.quantity, 'quantity');
  await transaction(async c => {
  const [[p]] = await c.query('SELECT p.stock, COALESCE(c.quantity,0) AS have FROM products p LEFT JOIN cart_items c ON c.product_id=p.id AND c.user_id=? WHERE p.id=? AND p.is_active FOR UPDATE', [req.user.id, id]);
  if (!p) throw fail(404, 'Product not found');
  const next = add ? p.have + qty : qty;
  if (next > p.stock) throw fail(409, `Only ${p.stock} in stock`);
  await c.query('INSERT INTO cart_items (user_id,product_id,quantity) VALUES (?,?,?) ON DUPLICATE KEY UPDATE quantity=?', [req.user.id, id, next, next]);
  });
}
router.post('/cart', auth, wrap(async (req, res) => { await setQuantity(req, req.body.product_id, true); res.status(201).json({ message: 'Added' }); }));
router.put('/cart/:productId', auth, wrap(async (req, res) => { await setQuantity(req, req.params.productId, false); res.json({ message: 'Updated' }); }));
router.delete('/cart/:productId', auth, wrap(async (req, res) => {
  await pool.query('DELETE FROM cart_items WHERE user_id=? AND product_id=?', [req.user.id, int(req.params.productId, 'product')]);
  res.json({ message: 'Removed' });
}));
module.exports = router;
