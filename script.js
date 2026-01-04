/**
 * Lunch Roulette Logic
 */

// Initial Menu Data
const defaultMenu = [
    "김치찌개", "된장찌개", "돈까스", "제육볶음", "짜장면",
    "짬뽕", "햄버거", "샌드위치", "초밥", "떡볶이"
];

let menuItems = [...defaultMenu];

// DOM Elements
const canvas = document.getElementById('roulette-canvas');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spin-btn');
const menuInput = document.getElementById('menu-input');
const addBtn = document.getElementById('add-btn');
const menuList = document.getElementById('menu-list');
const resultDisplay = document.getElementById('result-display');

// Roulette Configuration
let startAngle = 0;
let arc = Math.PI * 2 / menuItems.length;
let spinTimeout = null;
let spinTime = 0;
let spinTimeTotal = 0;
let isSpinning = false;
let currentRotation = 0; // To keep track of rotation

// Colors for the wheel (PREMIUM PALETTE)
const colors = [
    "#FF5252", "#E040FB", "#7C4DFF", "#536DFE", "#448AFF",
    "#40C4FF", "#18FFFF", "#64FFDA", "#69F0AE", "#B2FF59"
];

// Sound Manager using Web Audio API
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

const SoundManager = {
    playTick: function () {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, audioCtx.currentTime); // High pitch tick
        oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.1);
    },

    playWin: function () {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;

        // Simple fanfare chord (C Major)
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.type = 'triangle';
            oscillator.frequency.value = freq;

            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(0.2, now + 0.1 + i * 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 2);

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.start(now);
            oscillator.stop(now + 2.5);
        });
    }
};

/**
 * Initialize the application
 */
function init() {
    renderMenu();
    drawRouletteWheel();
    addEventListeners();

    // Unlock AudioContext on first user interaction
    document.addEventListener('click', () => {
        if (audioCtx.state === 'suspended') audioCtx.resume();
    }, { once: true });
}

/**
 * Add Event Listeners
 */
function addEventListeners() {
    spinBtn.addEventListener('click', rotateWheel);
    addBtn.addEventListener('click', addItem);
    menuInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addItem();
    });
}

/**
 * Render the menu list in the DOM
 */
function renderMenu() {
    menuList.innerHTML = '';
    menuItems.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'menu-item';
        li.innerHTML = `
            <span>${item}</span>
            <button class="remove-btn" onclick="removeItem(${index})">&times;</button>
        `;
        menuList.appendChild(li);
    });
    // Update arc size based on new count
    arc = Math.PI * 2 / menuItems.length;
}

/**
 * Add a new item to the menu
 */
function addItem() {
    const value = menuInput.value.trim();
    if (value) {
        if (menuItems.length >= 20) {
            alert("메뉴는 최대 20개까지만 등록 가능합니다.");
            return;
        }
        menuItems.push(value);
        menuInput.value = '';
        renderMenu();
        drawRouletteWheel();
    }
}

/**
 * Remove an item from the menu
 */
window.removeItem = function (index) {
    if (isSpinning) return;
    if (menuItems.length <= 2) {
        alert("최소 2개의 메뉴가 필요합니다.");
        return;
    }
    menuItems.splice(index, 1);
    renderMenu();
    drawRouletteWheel();
};

/**
 * Draw the Roulette Wheel
 */
function drawRouletteWheel() {
    if (canvas.getContext) {
        const outsideRadius = 380; // Scaled for 800x800 canvas
        const textRadius = 300;
        const insideRadius = 50;

        ctx.clearRect(0, 0, 800, 800);

        ctx.strokeStyle = "#1c1c24";
        ctx.lineWidth = 10;

        ctx.font = 'bold 32px Outfit, sans-serif'; // Bigger font for high res

        for (let i = 0; i < menuItems.length; i++) {
            const angle = startAngle + i * arc;

            // Fill Segment
            ctx.fillStyle = colors[i % colors.length];
            ctx.beginPath();
            ctx.arc(400, 400, outsideRadius, angle, angle + arc, false);
            ctx.arc(400, 400, insideRadius, angle + arc, angle, true);
            ctx.stroke();
            ctx.fill();

            // Save context for text rotation
            ctx.save();

            // Text Color
            ctx.fillStyle = "#1c1c24"; // Dark text on bright colors

            // Translate to center, rotate to angle, translate to radius
            ctx.translate(400 + Math.cos(angle + arc / 2) * textRadius,
                400 + Math.sin(angle + arc / 2) * textRadius);
            ctx.rotate(angle + arc / 2 + Math.PI / 2);

            const text = menuItems[i];
            // Simple truncation if too long
            const displayText = text.length > 8 ? text.substring(0, 8) + '..' : text;

            ctx.fillText(displayText, -ctx.measureText(displayText).width / 2, 0);
            ctx.restore();
        }

        // Draw Arrow (Static arrow is in CSS, but we can draw a center circle)
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(400, 400, insideRadius - 10, 0, Math.PI * 2, true);
        ctx.fill();
    }
}

/**
 * Start spinning
 */
function rotateWheel() {
    if (isSpinning) return;
    isSpinning = true;
    spinBtn.disabled = true;
    resultDisplay.innerText = "Spinning...";
    resultDisplay.style.color = "#b0b0b0";
    resultDisplay.classList.remove('result-pop');

    spinTime = 0;
    // Random spin time between 8 and 13 seconds
    spinTimeTotal = (Math.random() * 5000) + 8000;

    rotate();
}

/**
 * Animation Loop
 */
let lastIndex = -1;

function rotate() {
    spinTime += 30;
    if (spinTime >= spinTimeTotal) {
        stopRotateWheel();
        return;
    }

    const spinAngleStart = (Math.random() * 10 + 20); // Initial speed
    const spinAngle = spinAngleStart - easeOut(spinTime, 0, spinAngleStart, spinTimeTotal);

    startAngle += (spinAngle * Math.PI / 180);
    drawRouletteWheel();

    // Calculate current index for audio tick
    const degrees = startAngle * 180 / Math.PI + 90;
    const arcd = arc * 180 / Math.PI;
    const currentIndex = Math.floor((360 - degrees % 360) / arcd);

    if (lastIndex !== currentIndex) {
        SoundManager.playTick();
        lastIndex = currentIndex;
    }

    spinTimeout = requestAnimationFrame(rotate);
}

/**
 * Easing function for smooth stop
 */
function easeOut(t, b, c, d) {
    const ts = (t /= d) * t;
    const tc = ts * t;
    return b + c * (tc + -3 * ts + 3 * t);
}

/**
 * Stop and Determine Winner
 */
function stopRotateWheel() {
    cancelAnimationFrame(spinTimeout);

    // Calculate degree
    const degrees = startAngle * 180 / Math.PI + 90;
    const arcd = arc * 180 / Math.PI;
    const index = Math.floor((360 - degrees % 360) / arcd);

    ctx.save();
    const text = menuItems[index];
    resultDisplay.innerText = `오늘의 점심: ${text} !!!`;
    resultDisplay.classList.add('result-pop'); // Visual Pop
    ctx.restore();

    // Effects
    SoundManager.playWin();
    confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FF5252', '#7C4DFF', '#00e5ff', '#f50057']
    });

    isSpinning = false;
    spinBtn.disabled = false;
}

// Start immediately
init();
