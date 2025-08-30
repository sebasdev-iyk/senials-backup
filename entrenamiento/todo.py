import cv2
import mediapipe as mp
import numpy as np
import os
import keras

mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=True, 
    max_num_hands=1, 
    min_detection_confidence=0.5
)

folders = {
    "A": "/home/sebastian/senials/manos/A",
    "B": "/home/sebastian/senials/manos/B",
    "C": "/home/sebastian/senials/manos/C"
}

def extract_landmarks(image_path):
    imagen = cv2.imread(image_path)
    imagen_rgb = cv2.cvtColor(imagen, cv2.COLOR_BGR2RGB)
    result = hands.process(imagen_rgb)

    if result.multi_hand_landmarks:
        for hand_landmarks in result.multi_hand_landmarks:
            return np.array([[lm.x, lm.y, lm.z] for lm in hand_landmarks.landmark]).flatten()
    return None

data = []
labels = []

for label, folder in folders.items():
    for filename in os.listdir(folder):
        if filename.endswith(".jpg"):
            landmarks = extract_landmarks(os.path.join(folder, filename))
            if landmarks is not None:
                data.append(landmarks)
                labels.append(label)

X = np.array(data)
y = np.array(labels)

def normalize_landmarks(X):
    X_norm = X.reshape(-1, 21, 3)
    centroides = np.mean(X_norm, axis=1, keepdims=True)
    X_centered = X_norm - centroides
    max_dists = np.max(np.linalg.norm(X_centered, axis=2), axis=1)
    X_scaled = X_centered / max_dists[:, None, None]
    return X_scaled.reshape(-1, 63)

X_normalized = normalize_landmarks(X)

unique_labels = np.unique(y)
y_encoded = np.array([np.where(unique_labels == label)[0][0] for label in y])

model = keras.Sequential([
    keras.layers.Dense(128, activation='relu', input_shape=(63,)),
    keras.layers.Dropout(0.3),
    keras.layers.Dense(64, activation='relu'),
    keras.layers.Dropout(0.3),
    keras.layers.Dense(len(unique_labels), activation='softmax')
])

model.compile(optimizer='adam',
              loss='sparse_categorical_crossentropy',
              metrics=['accuracy'])

model.fit(X_normalized, y_encoded, epochs=50, validation_split=0.2, verbose=1)
model.save('hand_gesture_model.keras')

cap = cv2.VideoCapture(0)

while cap.isOpened():
    ret, frame = cap.read()
    if not ret:
        break
        
    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = hands.process(frame_rgb)
    
    if results.multi_hand_landmarks:
        for hand_landmarks in results.multi_hand_landmarks:
            mp.solutions.drawing_utils.draw_landmarks(
                frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)
            
            landmarks = np.array([[lm.x, lm.y, lm.z] for lm in hand_landmarks.landmark]).flatten()
            landmarks_normalized = normalize_landmarks(landmarks.reshape(1, -1))
            
            prediction = model.predict(landmarks_normalized, verbose=0)
            predicted_class = unique_labels[np.argmax(prediction)]
            
            cv2.putText(frame, f'Pred: {predicted_class}', (10, 30),
                        cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
    
    cv2.imshow('Hand Gesture Recognition', frame)
    
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows() 