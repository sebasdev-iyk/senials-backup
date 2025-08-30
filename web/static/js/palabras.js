const video = document.getElementById('video');
const predictionEl = document.getElementById('current-prediction');
const wordEl = document.getElementById('current-word');
const clearButton = document.getElementById('clear-button');
const progressBar = document.getElementById('progress');

let currentWord = '';
let lastPrediction = '';
let stablePrediction = '';
let stableCount = 0;
const STABLE_THRESHOLD = 10; // Número de detecciones consistentes necesarias
let addLetterTimeout = null;

const hands = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

hands.onResults(async (results) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        const landmarkArray = [];
        
        for (const landmark of landmarks) {
            landmarkArray.push(landmark.x, landmark.y, landmark.z);
        }

        try {
            const response = await fetch('http://localhost:5000/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ landmarks: landmarkArray })
            });
            const data = await response.json();
            
            // Actualizar la visualización de la predicción actual
            predictionEl.textContent = data.prediction;
            
            // Verificar si la predicción es estable
            if (data.prediction === lastPrediction) {
                stableCount++;
            } else {
                stableCount = 0;
                stablePrediction = data.prediction;
                resetAddLetterTimer();
            }
            
            lastPrediction = data.prediction;
            
            // Actualizar barra de progreso
            const progressPercentage = Math.min((stableCount / STABLE_THRESHOLD) * 100, 100);
            progressBar.style.width = `${progressPercentage}%`;
            
            // Si la predicción es estable durante el umbral definido, agregar la letra
            if (stableCount >= STABLE_THRESHOLD && stablePrediction !== '-') {
                addLetter(stablePrediction);
                stableCount = 0;
                resetAddLetterTimer();
            }
        } catch (error) {
            console.error('Error:', error);
            predictionEl.textContent = '!';
        }
    } else {
        predictionEl.textContent = '-';
        stableCount = 0;
        resetAddLetterTimer();
        progressBar.style.width = '0%';
    }
});

function addLetter(letter) {
    currentWord += letter;
    wordEl.textContent = currentWord;
}

function resetAddLetterTimer() {
    if (addLetterTimeout) {
        clearTimeout(addLetterTimeout);
        addLetterTimeout = null;
    }
}

// Configurar botón de borrar
clearButton.addEventListener('click', () => {
    currentWord = '';
    wordEl.textContent = currentWord;
});

const camera = new Camera(video, {
    onFrame: async () => {
        await hands.send({image: video});
    },
    width: 640,
    height: 480
});
camera.start();