const api = {
  upload: '/api/upload',
  files: '/api/files',
  qr: '/api/qr?url=' + encodeURIComponent(location.href)
};

document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('grid');
  const uploadBtn = document.getElementById('uploadBtn');
  const filesInput = document.getElementById('files');
  const accessInput = document.getElementById('accessCode');
  const uploadResult = document.getElementById('uploadResult');
  const uploader = document.getElementById('uploader');
  const openUploader = document.getElementById('openUploader');
  const showInvite = document.getElementById('showInvite');
  const invite = document.getElementById('invite');
  const qrImg = document.getElementById('qrImg');
  const bgMusic = document.getElementById('bgMusic');

  openUploader.onclick = () => {
    uploader.hidden = !uploader.hidden;
    invite.hidden = true;
  };
  showInvite.onclick = async () => {
    invite.hidden = !invite.hidden;
    uploader.hidden = true;
    if (!qrImg.src) {
      qrImg.src = api.qr;
    }
  };

  uploadBtn.onclick = async () => {
    const files = filesInput.files;
    if (!files.length) return alert('Selecciona archivos antes');
    const code = accessInput.value.trim();
    if (!code) return alert('Introduce el código de acceso');
    const fd = new FormData();
    for (let i=0;i<files.length;i++) fd.append('files', files[i]);
    try {
      uploadResult.textContent = 'Subiendo...';
      const res = await fetch(api.upload, {
  method: 'POST',
  headers: { 'x-access-code': code },
  body: fd
});

if (!res.ok) {
  const text = await res.text();
  throw new Error(`HTTP ${res.status}: ${text}`);
}

const j = await res.json();
if (!j.ok) throw new Error(j.message || 'Error al subir');

      uploadResult.textContent = 'Subida completa';
      filesInput.value = '';
      loadGallery();
    } catch (e) {
      uploadResult.textContent = 'Error: ' + e.message;
    }
  };

  async function loadGallery() {
    grid.innerHTML = '<p>Cargando...</p>';
    try {
      const r = await fetch(api.files);
      const j = await r.json();
      if (!j.ok) throw new Error('No se pudo cargar');
      grid.innerHTML = '';
      j.files.forEach(f => {
        const div = document.createElement('div'); div.className = 'card';
        if (f.kind === 'video') {
          const v = document.createElement('video'); v.src = f.url; v.controls = true;
          div.appendChild(v);
        } else {
          const img = document.createElement('img'); img.src = f.url; img.alt = 'imagen';
          div.appendChild(img);
        }
        grid.appendChild(div);
      });
    } catch(e) {
      grid.innerHTML = '<p>Error cargando galería</p>';
    }
  }

  loadGallery();
});
