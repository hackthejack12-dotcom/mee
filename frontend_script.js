// Minimal frontend script:
// - Access webcam for face capture
// - Register user by sending base64 image + form to /api/auth/register
// - Capture face and send to /api/attendance/check-face
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const captureBtn = document.getElementById('capture');
const registerStatus = document.getElementById('registerStatus');
const captureForFace = document.getElementById('captureForFace');
const status = document.getElementById('status');

async function startCamera(){
  const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  video.srcObject = stream;
}
startCamera();

function snapBase64(){
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
}

captureBtn.onclick = async () => {
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const phone = document.getElementById('phone').value;
  const password = document.getElementById('password').value;
  if (!name || !email || !password) { registerStatus.innerText = 'Fill required fields'; return; }
  const image = snapBase64();
  registerStatus.innerText = 'Registering...';
  const resp = await fetch('/api/auth/register', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ name, email, phone, password, faceImage: image })
  });
  const j = await resp.json();
  if (j.token) {
    registerStatus.innerText = 'Registered successfully';
    // store token locally
    localStorage.setItem('token', j.token);
  } else {
    registerStatus.innerText = JSON.stringify(j);
  }
};

captureForFace.onclick = async () => {
  const image = snapBase64();
  status.innerText = 'Checking face...';
  const r = await fetch('/api/attendance/check-face', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ image })
  });
  const j = await r.json();
  if (j.ok) status.innerText = `Checked in as ${j.user.name}`;
  else status.innerText = JSON.stringify(j);
};

// QR scanning is left as an exercise: include a library like html5-qrcode and call /api/attendance/check-qr with the token from scanned QR.