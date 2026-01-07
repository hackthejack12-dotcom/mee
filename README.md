# Attendance System — Full Example

This repository shows a full attendance system with:
- QR-based attendance (JWT-protected QR codes)
- Face recognition support (Python microservice using `face_recognition`)
- Email and SMS notifications (nodemailer + Twilio)
- CSV export and simple analytics
- Frontend pages for registration and dashboard

Prerequisites
- Node.js 16+
- Python 3.8+
- MongoDB (local or hosted)
- pip packages for face-recognition
- Twilio account (for SMS) — optional
- SMTP credentials (for emails) — optional

Setup

1. Clone repo and install backend
   - cd backend
   - npm install

2. Environment variables (backend/.env)
   - MONGODB_URI (e.g. mongodb://localhost:27017/attendance)
   - JWT_SECRET
   - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS (for email)
   - TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM (for SMS)
   - FACE_SERVER_URL (e.g. http://localhost:5000)

3. Start backend
   - npm run start

4. Face recognition service
   - cd face-recognition
   - python3 -m venv venv && source venv/bin/activate
   - pip install -r requirements.txt
   - Start: python face_server.py

5. Frontend
   - Serve `frontend/` with any static server (or open index.html directly)
   - For QR scanning, we include cdn library instructions in `index.html`.

Notes
- Face recognition uses the `face_recognition` package (dlib). See its installation docs for platform-specific steps.
- In production, secure the face server and backend with HTTPS.
- This example stores face encodings (arrays of floats) in MongoDB. For large-scale systems consider a specialized vector DB.

Files included
- backend/server.js
- backend/package.json
- backend/models/User.js
- backend/models/Attendance.js
- backend/routes/auth.js
- backend/routes/attendance.js
- backend/routes/notifications.js
- frontend/index.html
- frontend/dashboard.html
- frontend/style.css
- frontend/script.js
- face-recognition/face_server.py
- face-recognition/requirements.txt

Usage examples and endpoints are in `backend/server.js` and explained in comments in the route files.
