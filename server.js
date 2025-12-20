const express = require('express');
const multer = require('multer');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = 3000;

// Seguridad y middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Archivos públicos
app.use('/', express.static('public'));

// Servir archivos subidos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 📌 Configuración de Multer (DISCO LOCAL)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, 'uploads/photos');
    } else if (file.mimetype.startsWith('video/')) {
      cb(null, 'uploads/videos');
    } else {
      cb(new Error('Tipo de archivo no permitido'), false);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

// 📤 Subir archivo
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No se subió ningún archivo' });
  }

  res.json({
    message: 'Archivo subido correctamente',
    file: `/uploads/${req.file.filename}`,
    type: req.file.mimetype
  });
});

// 📥 Listar fotos y videos
app.get('/files', (req, res) => {
  const fs = require('fs');

  const photos = fs.readdirSync('./uploads/photos');
  const videos = fs.readdirSync('./uploads/videos');

  res.json({ photos, videos });
});

// 🚀 Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
