const express = require('express');
const multer = require('multer');
const cors = require('cors');
const helmet = require('helmet');
const QRCode = require('qrcode');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

/* =======================
   CLOUDINARY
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
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "https://cdnjs.cloudflare.com"
        ],
        imgSrc: [
          "'self'",
          "data:",
          "https://res.cloudinary.com"
        ],
        mediaSrc: [
          "'self'",
          "https://res.cloudinary.com"
        ],
        connectSrc: [
          "'self'",
          "https://api.cloudinary.com"
        ]
      }
    }
  })
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/', express.static('public'));

/* =======================
   MULTER (MEMORIA)
======================= */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 }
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
    return res.status(401).json({
      ok: false,
      message: 'Código de acceso inválido'
    });
  }
  next();
}

/* =======================
   SUBIR A CLOUDINARY
======================= */
app.post('/api/upload', checkAccess, upload.array('files', 30), async (req, res) => {
  try {
    if (!req.files || !req.files.length) {
      return res.status(400).json({
        ok: false,
        message: 'No se recibieron archivos'
      });
    }

    const uploaded = [];

    for (const file of req.files) {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            folder: 'xv_galeria', // ✅ MISMO NOMBRE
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
  console.error('CLOUDINARY ERROR:', err);
  res.status(500).json({
    ok: false,
    error: err.message || err
  });
}

});

/* =======================
   LISTAR GALERÍA
======================= */
app.get('/api/files', async (req, res) => {
  try {
    const result = await cloudinary.search
      .expression('folder:xv_galeria') // ✅ MISMO NOMBRE
      .sort_by('created_at', 'desc')
      .max_results(100)
      .execute();

    const files = result.resources.map(f => ({
      url: f.secure_url,
      kind: f.resource_type === 'video' ? 'video' : 'image'
    }));

    res.json({ ok: true, files });

  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err.message
    });
  }
});

/* =======================
   QR
======================= */
app.get('/api/qr', async (req, res) => {
  const url = req.query.url || (req.protocol + '://' + req.get('host'));
  try {
    const dataUrl = await QRCode.toDataURL(url);
    const base64 = dataUrl.split(',')[1];
    const buffer = Buffer.from(base64, 'base64');
    res.type('png');
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

/* =======================
   PING
======================= */
app.get('/api/ping', (req, res) => res.json({ ok: true }));

/* =======================
   SERVER
======================= */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
});
