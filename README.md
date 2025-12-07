# XV - Galería tipo Kululu (Proyecto listo para Visual Studio Code)

## Qué contiene
- Backend: `server.js` (Node.js + Express). Maneja uploads con `multer`, sirve la carpeta `public` y la carpeta `uploads`.
- Frontend: archivos estáticos en `public/` (index.html, styles.css, app.js). Tema Rapunzel y soporte para fotos/videos.
- Ruta protegida `/api/upload` que requiere el código de acceso (por defecto `XV2025`). Cambia en `.env` o exporta `ACCESS_CODE` antes de iniciar.
- Generador de QR en `/api/qr` para compartir la URL del evento.
- Carpeta `uploads/` se crea automáticamente al iniciar y contiene los archivos subidos.

## Cómo ejecutar (local)
1. Abre una terminal en la carpeta del proyecto.
2. Ejecuta `npm install`.
3. Crea un archivo `.env` con este contenido o usa las variables de entorno:
   ```
   ACCESS_CODE=TU_CODIGO_PERSONALIZADO
   PORT=3000
   ```
4. `npm start`
5. Abre `http://localhost:3000` en tu navegador.
6. Para subir: usa el botón *Subir fotos y videos* y el código de acceso.

## Notas y personalización
- Reemplaza `public/cover.jpg` con la imagen de portada del evento.
- Reemplaza `public/music/fiesta.mp3` con la canción que quieras.
- Si quieres subir muchos archivos o archivos muy pesados, ajusta `limits` en `server.js` y configura almacenamiento en la nube (S3, etc.).
