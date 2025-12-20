const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const mime = require('mime-types');
const QRCode = require('qrcode');

require('dotenv').config();

const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random()*1E9);
    const ext = path.extname(file.originalname) || '.' + mime.extension(file.mimetype) || '';
    cb(null, unique + ext);
  }
});

const upload = multer({ storage: storage, limits: { fileSize: 200 * 1024 * 1024 } });

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/', express.static(path.join(__dirname, 'public')));

const ACCESS_CODE = process.env.ACCESS_CODE || 'XV2025';
function checkAccess(req, res, next) {
  const code = req.headers['x-access-code'] || req.body?.accessCode || req.query?.accessCode;
  if (!code || code !== ACCESS_CODE) {
    return res.status(401).json({ ok: false, message: 'Código de acceso inválido' });
  }
  next();
}

app.post('/api/upload', checkAccess, upload.array('files', 30), (req, res) => {
  const saved = req.files.map(f => ({ filename: f.filename, originalname: f.originalname, size: f.size }));
  res.json({ ok: true, files: saved });
});

app.get('/api/files', (req, res) => {
  fs.readdir(UPLOAD_DIR, (err, files) => {
    if (err) return res.status(500).json({ ok: false, err });
    const list = files.map(fn => {
      const stat = fs.statSync(path.join(UPLOAD_DIR, fn));
      const kind = fn.toLowerCase().match(/\.(mp4|mov|webm|ogg)$/) ? 'video' : 'image';
      return { filename: fn, url: '/uploads/' + fn, size: stat.size, kind };
    }).reverse();
    res.json({ ok: true, files: list });
  });
});

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d' }));

app.get('/api/qr', async (req, res) => {
  const url = req.query.url || (req.protocol + '://' + req.get('host'));
  try {
    const dataUrl = await QRCode.toDataURL(url);
    const base64 = dataUrl.split(',')[1];
    const buffer = Buffer.from(base64, 'base64');
    res.type('png');
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ ok: false, e: e.message });
  }
});

app.get('/api/ping', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Servidor iniciado en puerto', PORT));
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: 'dxf17gidn',
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET
});

module.exports = cloudinary;

