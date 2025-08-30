document.addEventListener('DOMContentLoaded', () => {
    const alphabetGrid = document.getElementById('alphabetGrid');
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;

    alphabet.forEach((letter, index) => {
        const button = document.createElement('a');
        button.href = `letras/letras.html?letra=${letter}`;
        button.className = 'letter-btn';
        button.textContent = letter;
        
        // Agregar delay aleatorio para la animación
        const randomDelay = Math.random() * 2;
        button.style.animationDelay = `${randomDelay}s`;
        
        alphabetGrid.appendChild(button);
        
        // Efectos de mouse solo en dispositivos no táctiles
        if (!isTouchDevice) {
            button.addEventListener("mousemove", (e) => {
                const rect = button.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;

                button.style.setProperty("--x", `${(x / rect.width) * 100}%`);
                button.style.setProperty("--y", `${(y / rect.height) * 100}%`);
            });
        }
    });
});