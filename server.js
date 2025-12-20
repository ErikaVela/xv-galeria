const express = require('express');
const multer = require('multer');
const cors = require('cors');
const helmet = require('helmet');
const QRCode = require('qrcode');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/', express.static('public'));

// 🔹 Multer en MEMORIA (OBLIGATORIO para Cloudinary)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// 🔹 Cloudinary config
cloudinary.config({
  cloud_name: 'dxf17gidn', // ✔️ revisa que sea EXACTOconst multer = require('multer');
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET
});

// 🔹 Subir imagen a Cloudinary
app.post('/upload', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ ok: false, message: 'No se envió archivo' });
    }

    const result = await cloudinary.uploader.upload(
      `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`,
      { folder: 'xv-galeria' }
    );

    res.json({
      ok: true,
      url: result.secure_url
    });

  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// 🔹 QR
app.get('/api/qr', async (req, res) => {
  const url = req.query.url || (req.protocol + '://' + req.get('host'));
  try {
    const dataUrl = await QRCode.toDataURL(url);
    const base64 = dataUrl.split(',')[1];
    res.type('png').send(Buffer.from(base64, 'base64'));
  } catch (e) {
    res.status(500).json({ ok: false, e: e.message });
  }
});

app.get('/api/ping', (req, res) => res.json({ ok: true }));
// 🔹 Obtener imágenes de Cloudinary (galería)
app.get('/gallery', async (req, res) => {
  try {
    const result = await cloudinary.search
      .expression('folder:xv-galeria')
      .sort_by('created_at', 'desc')
      .max_results(50)
      .execute();

    const images = result.resources.map(file => ({
      url: file.secure_url
    }));

    res.json(images);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Servidor iniciado en puerto', PORT));
