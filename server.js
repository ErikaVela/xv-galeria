const express = require('express');
const multer = require('multer');
const cors = require('cors');
const helmet = require('helmet');
const QRCode = require('qrcode');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

/* =======================
   CONFIGURACIÓN CLOUDINARY
======================= */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

/* =======================
   APP
======================= */
const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/', express.static('public'));

/* =======================
   MULTER (MEMORIA)
======================= */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 } // 200MB
});

/* =======================
   CÓDIGO DE ACCESO
======================= */
const ACCESS_CODE = process.env.ACCESS_CODE || 'XV2025';

function checkAccess(req, res, next) {
  const code =
    req.headers['x-access-code'] ||
    req.body?.accessCode ||
    req.query?.accessCode;

  if (!code || code !== ACCESS_CODE) {
    return res
      .status(401)
      .json({ ok: false, message: 'Código de acceso inválido' });
  }
  next();
}

/* =======================
   SUBIR ARCHIVOS A LA NUBE
======================= */
app.post('/api/upload', checkAccess, upload.array('files', 30), async (req, res) => {
  try {
    if (!req.files || !req.files.length) {
      return res.status(400).json({ ok: false, message: 'No se recibieron archivos' });
    }

    const uploaded = [];

    for (const file of req.files) {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            folder: 'xv_galeria',
            resource_type: 'auto'
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(file.buffer);
      });

      uploaded.push({
        url: result.secure_url,
        kind: result.resource_type,
        public_id: result.public_id
      });
    }

    res.json({ ok: true, files: uploaded });

  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Error al subir archivos' });
  }
});

/* =======================
   LISTAR ARCHIVOS (GALERÍA)
======================= */
app.get('/api/files', async (req, res) => {
  try {
    const result = await cloudinary.search
      .expression('folder:xv-galeria')
      .sort_by('created_at', 'desc')
      .max_results(100)
      .execute();

    const files = result.resources.map(f => ({
      url: f.secure_url,
      kind: f.resource_type === 'video' ? 'video' : 'image'
    }));

    res.json({ ok: true, files });

  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

/* =======================
   QR
======================= */
app.get('/api/qr', async (req, res) => {
  const url = req.query.url || (req.protocol + '://' + req.get('host'));
  try {
    const
