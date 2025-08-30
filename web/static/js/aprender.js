// Variables globales
const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const predictionDisplay = document.getElementById('predictionDisplay');
const practiceStatusElement = document.getElementById('practiceStatus');
const currentLetterElement = document.getElementById('currentLetter');
const letterProgressElement = document.getElementById('letterProgress');
const referenceLetterElement = document.getElementById('referenceLetter');
const progressFillElement = document.getElementById('progressFill');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const cameraContainer = document.getElementById('cameraContainer');
const backButton = document.getElementById('backButton');

let cameraActive = false, lastPredictionTime = 0;
let letterCompleted = false; // Para mantener el estado de éxito
const aslLabels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
let currentLetterIndex = 0;

// Función para agregar estado
function addStatus(element, message, type = 'info') {
    const item = '<div class="status-item ' + type + '">' + message + '</div>';
    element.innerHTML = item;
}

// Actualizar la interfaz con la letra actual
function updateLetterDisplay() {
    const currentLetter = aslLabels[currentLetterIndex];
    letterCompleted = false; // Resetear estado al cambiar de letra
    
    // Animación de cambio de letra
    currentLetterElement.style.animation = 'letterChange 0.5s ease';
    
    setTimeout(() => {
        currentLetterElement.textContent = currentLetter;
        referenceLetterElement.textContent = currentLetter;
        letterProgressElement.textContent = currentLetterIndex + 1;
        
        // Actualizar texto de instrucción
        predictionDisplay.innerHTML = `Haz con la mano como se ve en la figura para hacer la letra <strong>${currentLetter}</strong>`;
        
        // Actualizar barra de progreso
        const progressPercent = ((currentLetterIndex + 1) / aslLabels.length) * 100;
        progressFillElement.style.width = progressPercent + '%';
        
        // Actualizar estado de botones
        prevBtn.disabled = currentLetterIndex === 0;
        nextBtn.disabled = currentLetterIndex === aslLabels.length - 1;
        
        currentLetterElement.style.animation = '';
    }, 250);
}

// Navegar a letra anterior
function previousLetter() {
    if (currentLetterIndex > 0) {
        currentLetterIndex--;
        updateLetterDisplay();
        addStatus(practiceStatusElement, ' Letra cambiada. ¡Practica la nueva seña!', 'info');
    }
}

// Navegar a letra siguiente
function nextLetter() {
    if (currentLetterIndex < aslLabels.length - 1) {
        currentLetterIndex++;
        updateLetterDisplay();
        addStatus(practiceStatusElement, ' Letra cambiada. ¡Practica la nueva seña!', 'info');
    }
}

// Hacer predicción
async function makePrediction(landmarks) {
    if (!cameraActive || Date.now() - lastPredictionTime < 500) return;
    lastPredictionTime = Date.now();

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
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        const predictedLabel = data.prediction;
        const targetLetter = aslLabels[currentLetterIndex];

        if (predictedLabel === targetLetter && !letterCompleted) {
            letterCompleted = true;
            addStatus(practiceStatusElement, ` ¡Excelente! Letra "${targetLetter}" completada correctamente`, 'success');
        } else if (predictedLabel !== targetLetter && !letterCompleted) {
            addStatus(practiceStatusElement, ` Intenta hacer la letra "${targetLetter}" como se muestra en la imagen`, 'warning');
        }
    } catch (error) {
        console.error('Error:', error);
        if (!letterCompleted) {
            addStatus(practiceStatusElement, ' Error de conexión con el servidor', 'error');
        }
    }
}

// Configurar MediaPipe Hands
const hands = new Hands({ 
    locateFile: (file) => "https://cdn.jsdelivr.net/npm/@mediapipe/hands/" + file 
});

hands.setOptions({ 
    maxNumHands: 1, 
    modelComplexity: 1, 
    minDetectionConfidence: 0.7, 
    minTrackingConfidence: 0.5 
});

hands.onResults(async (results) => {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        
        // Cambiar marco a verde cuando se detecta mano
        cameraContainer.classList.remove('no-hand');
        cameraContainer.classList.add('hand-detected');
        
        await makePrediction(landmarks);
    } else {
        // Cambiar marco a rojo cuando no se detecta mano
        cameraContainer.classList.remove('hand-detected');
        cameraContainer.classList.add('no-hand');
        
        if (!letterCompleted) {
            addStatus(practiceStatusElement, '🚫 No se detecta mano. Coloca tu mano frente a la cámara', 'warning');
        }
    }
    
    canvasCtx.restore();
});

// Inicializar cámara
async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 720 }, 
                height: { ideal: 480 } 
            } 
        });
        
        videoElement.srcObject = stream;
        await videoElement.play();
        
        const camera = new window.Camera(videoElement, {
            onFrame: async () => await hands.send({ image: videoElement }),
            width: 720, 
            height: 480
        });
        
        await camera.start();
        cameraActive = true;
        addStatus(practiceStatusElement, ' ¡Listo para practicar!', 'success');
    } catch (error) {
        addStatus(practiceStatusElement, " Error al iniciar cámara: " + error.message, 'error');
    }
}

// Event listeners para navegación
prevBtn.addEventListener('click', previousLetter);
nextBtn.addEventListener('click', nextLetter);
backButton.addEventListener('click', () => {
    window.location.href = '/';
});

// Navegación con teclado
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        previousLetter();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        nextLetter();
    }
});

// Efectos interactivos
document.addEventListener("DOMContentLoaded", () => {
    const cards = document.querySelectorAll(".video-container, .controls-container");
    const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;

    cards.forEach((card) => {
        if (!isTouchDevice) {
            card.addEventListener("mousemove", (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;

                card.style.setProperty("--x", `${(x / rect.width) * 100}%`);
                card.style.setProperty("--y", `${(y / rect.height) * 100}%`);
            });
        }
    });

    const buttons = document.querySelectorAll(".nav-btn, .back-button");
    buttons.forEach((button) => {
        button.addEventListener("click", (e) => {
            if (button.disabled) return;

            const ripple = document.createElement("span");
            ripple.classList.add("ripple");
            button.appendChild(ripple);

            const rect = button.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height) * 2;

            ripple.style.width = ripple.style.height = `${size}px`;
            ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
            ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

            setTimeout(() => {
                ripple.remove();
            }, 500);
        });
    });
});

// Inicialización
window.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const startLetter = urlParams.get('letra');
    
    if (startLetter) {
        const initialIndex = aslLabels.indexOf(startLetter.toUpperCase());
        if (initialIndex !== -1) {
            currentLetterIndex = initialIndex;
        }
    }
    
    updateLetterDisplay();
    await initCamera();
});

// Ajustar canvas al redimensionar ventana
window.addEventListener('resize', async () => {
    if (cameraActive) {
        const container = document.querySelector('.camera-container');
        const rect = container.getBoundingClientRect();
        // Mantener relación de aspecto
        const aspectRatio = 720 / 480;
        let newWidth = rect.width;
        let newHeight = rect.height;
        
        if (newWidth / newHeight > aspectRatio) {
            newWidth = newHeight * aspectRatio;
        } else {
            newHeight = newWidth / aspectRatio;
        }
    }
});