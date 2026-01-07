"""
Face recognition microservice (Flask) using face_recognition.
- /encode : POST { image: base64 } -> { encoding: [floats] }
- /match  : POST { image: base64 } -> tries to match against known encodings stored in a simple file or DB
For this example the service keeps a small in-memory store. In production, store encodings in DB.
"""
import base64
import io
import json
from flask import Flask, request, jsonify
from PIL import Image
import numpy as np
import face_recognition

app = Flask(__name__)

# In-memory store: mapping userId -> encoding
# In a production deployment, this service should read encodings from the main DB or a vector DB.
KNOWN_ENCODINGS = {}  # e.g. {'606...': [0.1, -0.2, ...]}

def b64_to_image(b64):
    header, data = b64.split(',', 1) if ',' in b64 else (None, b64)
    img_bytes = base64.b64decode(data)
    return Image.open(io.BytesIO(img_bytes)).convert('RGB')

@app.route('/encode', methods=['POST'])
def encode():
    data = request.get_json()
    image_b64 = data.get('image')
    if not image_b64:
        return jsonify({'error':'no image'}), 400
    img = b64_to_image(image_b64)
    arr = np.array(img)
    # find face encodings
    encs = face_recognition.face_encodings(arr)
    if not encs:
        return jsonify({'error':'no face found'}), 400
    encoding = encs[0].tolist()
    return jsonify({'encoding': encoding})

@app.route('/match', methods=['POST'])
def match():
    data = request.get_json()
    image_b64 = data.get('image')
    if not image_b64:
        return jsonify({'error':'no image'}), 400
    img = b64_to_image(image_b64)
    arr = np.array(img)
    encs = face_recognition.face_encodings(arr)
    if not encs:
        return jsonify({'matched': False, 'error': 'no face found'})
    probe = encs[0]
    # naive matching: compute distances to each known encoding and return best if below threshold
    if not KNOWN_ENCODINGS:
        return jsonify({'matched': False})
    best = None
    best_user = None
    for userId, enc in KNOWN_ENCODINGS.items():
        dist = np.linalg.norm(probe - np.array(enc))
        if best is None or dist < best:
            best = float(dist); best_user = userId
    # threshold: 0.6 typical for face_recognition
    if best is not None and best < 0.6:
        return jsonify({'matched': True, 'userId': best_user, 'distance': best})
    return jsonify({'matched': False, 'bestDistance': best})

# Helper to update known encodings via HTTP (in practice: sync with DB)
@app.route('/register-encoding', methods=['POST'])
def register_encoding():
    data = request.get_json()
    userId = data.get('userId'); encoding = data.get('encoding')
    if not userId or not encoding:
        return jsonify({'error':'missing fields'}), 400
    KNOWN_ENCODINGS[userId] = encoding
    return jsonify({'ok':True})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)