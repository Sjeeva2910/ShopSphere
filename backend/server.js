require('dotenv').config();
const express = require('express'), cors = require('cors');
if ((process.env.JWT_SECRET || '').length < 32) throw new Error('Set JWT_SECRET (32+ characters) in backend/.env');
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use('/uploads', express.static(__dirname + '/uploads'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/shop'));
app.use('/api', require('./routes/orders'));
app.use((req, res) => res.status(404).json({ message: 'Not found' }));
app.use((err, req, res, next) => {
  if (req.file) require('fs').unlink(req.file.path, () => {});
  if (err.type === 'entity.parse.failed') err.message = 'Invalid JSON';
  if (err.code === 'ER_LOCK_DEADLOCK') Object.assign(err, { status: 409, message: 'Busy, please try again' });
  const status = err.code === 'ER_DUP_ENTRY' || err.code === 'ER_ROW_IS_REFERENCED_2' ? 409
    : err.code === 'ER_NO_REFERENCED_ROW_2' || err.name === 'MulterError' ? 400 : err.status || 500;
  if (status === 500) console.error(err);
  const message = status === 409 ? 'Already exists or still in use' : status === 500 ? 'Server error' : err.message;
  res.status(status).json({ message });
});
app.listen(process.env.PORT || 5000, () => console.log('API running'));
