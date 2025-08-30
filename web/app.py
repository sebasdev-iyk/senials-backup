from flask import Flask, request, jsonify, render_template
import numpy as np
import keras
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Cargar el modelo pre-entrenado
model = keras.models.load_model('model.keras')
unique_labels = ['A', 'B', 'C']  # Ajusta según tus etiquetas

def normalize_landmarks(X):
    X_norm = X.reshape(-1, 21, 3)
    centroides = np.mean(X_norm, axis=1, keepdims=True)
    X_centered = X_norm - centroides
    max_dists = np.max(np.linalg.norm(X_centered, axis=2), axis=1)
    X_scaled = X_centered / max_dists[:, None, None]
    return X_scaled.reshape(-1, 63)

@app.route('/')
def main():
    return render_template('main.html')


@app.route('/aprender')
def aprender():
    return render_template('aprender.html')

@app.route('/menu_aprender')
def menu_aprender():
    return render_template('menu_aprender.html')


@app.route('/palabras')
def palabras():
    return render_template('palabras.html')

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json()
    landmarks = np.array(data['landmarks']).astype(float)
    landmarks_normalized = normalize_landmarks(landmarks.reshape(1, -1))
    prediction = model.predict(landmarks_normalized, verbose=0)
    predicted_class = unique_labels[np.argmax(prediction)]
    return jsonify({'prediction': predicted_class})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)