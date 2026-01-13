const MODES = {
    focus: { label: "Focus", minutes: 25 },
    short: { label: "Short Break", minutes: 5 },
    long: { label: "Long Break", minutes: 10 }
};

let audio = new Audio('/static/notify.mp3'); 
let currentMode = "focus";
let timer = null;
let timeLeft = MODES[currentMode].minutes * 60;
let isRunning = false;
let focusCount = 0;
let lastSessionDate = new Date().toDateString();
let paused = false;
let pausedTime = 0;

const timerEl = document.getElementById('timer');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
// const skipBtn = document.getElementById('skipBtn');
const focusBtn = document.getElementById('focusBtn');
const shortBreakBtn = document.getElementById('shortBreakBtn');
const longBreakBtn = document.getElementById('longBreakBtn');
const dotsEl = document.getElementById('dots');

function notifySessionDone() {
    audio.play();
    if (Notification.permission === "granted") {
        new Notification("Session Complete!", { body: "Time for a break or next session." });
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                new Notification("Session Complete!", { body: "Time for a break or next session." });
            }
        });
    }
}

function updateTimerDisplay() {
    let min = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    let sec = (timeLeft % 60).toString().padStart(2, '0');
    timerEl.textContent = `${min}:${sec}`;
    document.title = `${timerEl.textContent} - ${MODES[currentMode].label}`;
}

function setMode(mode) {
    currentMode = mode;
    timeLeft = MODES[mode].minutes * 60;
    updateTimerDisplay();
    [focusBtn, shortBreakBtn, longBreakBtn].forEach(btn => btn.classList.remove('active'));
    if (mode === "focus") focusBtn.classList.add('active');
    if (mode === "short") shortBreakBtn.classList.add('active');
    if (mode === "long") longBreakBtn.classList.add('active');
    stopTimer();
    // notifySessionDone(); // REMOVE this line if present
}

function startTimer() {
    if (isRunning) return;
    isRunning = true;
    paused = false;
    timer = setInterval(() => {
        if (timeLeft > 0) {
            timeLeft--;
            updateTimerDisplay();
        } else {
            stopTimer(false); // Don't set paused=true on auto-stop
            addSessionDot();
            notifySessionDone();
            // Pomodoro auto-switch logic
            let today = new Date().toDateString();
            if (typeof focusCount === 'undefined') {
                focusCount = 0;
                lastSessionDate = today;
            }
            if (today !== lastSessionDate) {
                focusCount = 0;
                lastSessionDate = today;
            }
            if (currentMode === "focus") {
                focusCount++;
                if (focusCount % 4 === 0) {
                    setMode("long");
                    setTimeout(() => startTimer(), 500); // Start long break automatically
                } else {
                    setMode("short");
                    setTimeout(() => startTimer(), 500); // Start short break automatically
                }
            } else {
                setMode("focus");
                setTimeout(() => startTimer(), 500); // Start focus automatically
            }
        }
    }, 1000);
    pauseBtn.textContent = 'Pause';
}

function stopTimer(setPaused = true) {
    isRunning = false;
    if (timer) clearInterval(timer);
    if (setPaused) {
        paused = true;
        pausedTime = timeLeft;
        pauseBtn.textContent = 'Resume';
    }
}

pauseBtn.onclick = function() {
    if (isRunning) {
        stopTimer();
    } else if (paused) {
        isRunning = false;
        timeLeft = pausedTime;
        paused = false;
        startTimer();
    }
};

function resetTimer() {
    stopTimer();
    timeLeft = MODES[currentMode].minutes * 60;
    updateTimerDisplay();
}

function skipTimer() {
    stopTimer();
    timeLeft = 0;
    updateTimerDisplay();
    addSessionDot();
}

function addSessionDot() {
    fetch('/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: currentMode })
    }).then(() => {
        loadSessions();
    });
}

function loadSessions() {
    fetch('/sessions')
        .then(res => res.json())
        .then(data => {
            dotsEl.innerHTML = '';
            const today = new Date().toISOString().slice(0, 10);
            const sessions = data.sessions[today] || [];
            const row = document.createElement('div');
            row.className = 'dot-row';
            sessions.forEach(type => {
                const dot = document.createElement('span');
                dot.className = 'dot ' + (type === 'focus' ? 'focus' : (type === 'short' ? 'short' : 'long'));
                row.appendChild(dot);
            });
            dotsEl.appendChild(row);
        });
}

focusBtn.onclick = () => setMode('focus');
shortBreakBtn.onclick = () => setMode('short');
longBreakBtn.onclick = () => setMode('long');
startBtn.onclick = startTimer;
pauseBtn.onclick = stopTimer;
resetBtn.onclick = resetTimer;
// skipBtn.onclick = skipTimer;

updateTimerDisplay();
loadSessions();