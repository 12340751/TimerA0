document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide icons
    lucide.createIcons();

    // Elements
    const displayTime = document.getElementById('display-time');
    const bgContainer = document.getElementById('bg-container');
    const timerInputs = document.getElementById('timer-inputs');
    const alarmInputs = document.getElementById('alarm-inputs');
    const alarmStatus = document.getElementById('alarm-status');

    const btnStart = document.getElementById('btn-start');
    const btnPause = document.getElementById('btn-pause');
    const btnReset = document.getElementById('btn-reset');
    const btnTheme = document.getElementById('btn-theme');

    const modeBtns = document.querySelectorAll('.mode-btn');

    const inputH = document.getElementById('input-h');
    const inputM = document.getElementById('input-m');
    const inputS = document.getElementById('input-s');
    const inputAlarmTime = document.getElementById('input-alarm-time');
    const alarmSound = document.getElementById('alarm-sound');

    // State
    let currentMode = 'timer'; // timer, stopwatch, alarm
    let timerId = null;
    let startTime = 0;
    let elapsedTime = 0; // for stopwatch
    let remainingTime = 0; // for timer
    let isRunning = false;
    let alarmTime = null;
    let currentThemeIndex = 0;

    const themes = [
        'var(--bg-gradient-1)',
        'var(--bg-gradient-2)',
        'var(--bg-gradient-3)',
        'var(--bg-gradient-4)',
        'var(--bg-gradient-5)',
        'var(--bg-gradient-6)',
        'var(--bg-gradient-7)',
        'url("https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80")',
        'url("https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=80")',
        'url("https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1920&q=80")'
    ];

    // Formatter
    function formatTime(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        if (currentMode === 'stopwatch') {
            const centiseconds = Math.floor((ms % 1000) / 10);
            return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}<span style="font-size: 0.6em; margin-left: 5px;">${String(centiseconds).padStart(2, '0')}</span>`;
        }

        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    // UI Updates
    function updateDisplay() {
        let titleText = 'Aura Timer';
        if (currentMode === 'timer') {
            const formatted = formatTime(remainingTime);
            displayTime.innerHTML = formatted;
            if (isRunning) titleText = `(${formatted.replace(/<[^>]*>/g, '')}) Aura Timer`;
        } else if (currentMode === 'stopwatch') {
            const formatted = formatTime(elapsedTime);
            displayTime.innerHTML = formatted;
            if (isRunning) titleText = `(${formatted.replace(/<[^>]*>/g, '')}) Aura Timer`;
        } else if (currentMode === 'alarm') {
            const now = new Date();
            const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
            displayTime.innerHTML = timeStr;
            checkAlarm();
        }
        document.title = titleText;
    }

    // Core Logic
    function start() {
        if (isRunning) return;

        if (currentMode === 'timer') {
            if (remainingTime <= 0) {
                const h = parseInt(inputH.value) || 0;
                const m = parseInt(inputM.value) || 0;
                const s = parseInt(inputS.value) || 0;
                remainingTime = (h * 3600 + m * 60 + s) * 1000;
            }
            if (remainingTime <= 0) return;

            startTime = Date.now();
            timerId = setInterval(() => {
                const now = Date.now();
                const delta = now - startTime;
                startTime = now;
                remainingTime -= delta;

                if (remainingTime <= 0) {
                    remainingTime = 0;
                    stop();
                    ringAlarm();
                }
                updateDisplay();
            }, 100);
        } else if (currentMode === 'stopwatch') {
            startTime = Date.now() - elapsedTime;
            timerId = setInterval(() => {
                elapsedTime = Date.now() - startTime;
                updateDisplay();
            }, 50);
        } else if (currentMode === 'alarm') {
            if (inputAlarmTime.value) {
                alarmTime = inputAlarmTime.value;
                alarmStatus.classList.remove('hidden');
                alarmStatus.textContent = `Будильник на ${alarmTime}`;
                isRunning = true;
                btnStart.classList.add('hidden');
                btnPause.classList.remove('hidden');
            }
        }

        if (currentMode !== 'alarm') {
            isRunning = true;
            btnStart.classList.add('hidden');
            btnPause.classList.remove('hidden');
            timerInputs.classList.add('hidden');
        }
    }

    function stop() {
        clearInterval(timerId);
        isRunning = false;
        btnPause.classList.add('hidden');
        btnStart.classList.remove('hidden');

        if (currentMode === 'alarm') {
            alarmTime = null;
            alarmStatus.classList.add('hidden');
            alarmSound.pause();
            alarmSound.currentTime = 0;
            document.querySelector('.glass-card').classList.remove('alarm-ringing');
        }
    }

    function reset() {
        stop();
        if (currentMode === 'timer') {
            remainingTime = 0;
            timerInputs.classList.remove('hidden');
        } else if (currentMode === 'stopwatch') {
            elapsedTime = 0;
        } else if (currentMode === 'alarm') {
            alarmTime = null;
            alarmStatus.classList.add('hidden');
            inputAlarmTime.value = '';
        }
        updateDisplay();
    }

    function checkAlarm() {
        if (!alarmTime) return;

        const now = new Date();
        const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        if (currentTime === alarmTime) {
            ringAlarm();
            alarmTime = null; // Prevent double ring in the same minute
            alarmStatus.textContent = 'Подъем!';
        }
    }

    function ringAlarm() {
        try {
            alarmSound.play().catch(e => {
                console.log('Audio file play failed, using oscillator');
                playBeep();
            });
        } catch (e) {
            playBeep();
        }

        document.querySelector('.glass-card').classList.add('alarm-ringing');
        if (navigator.vibrate) {
            navigator.vibrate([500, 200, 500, 200, 500]);
        }
    }

    function playBeep() {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.1);

        oscillator.start();

        // Pulse the beep
        let count = 0;
        const beepInterval = setInterval(() => {
            if (count % 2 === 0) {
                gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.1);
            } else {
                gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);
            }
            count++;
            if (!document.querySelector('.glass-card').classList.contains('alarm-ringing')) {
                clearInterval(beepInterval);
                oscillator.stop();
                audioCtx.close();
            }
        }, 500);
    }

    // Switch Mode
    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isRunning && currentMode !== 'alarm') {
                if (!confirm('Текущий процесс будет остановлен. Продолжить?')) return;
            }

            reset();
            currentMode = btn.dataset.mode;

            // Update UI
            modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            timerInputs.classList.add('hidden');
            alarmInputs.classList.add('hidden');

            if (currentMode === 'timer') {
                timerInputs.classList.remove('hidden');
                remainingTime = 0;
                displayTime.innerHTML = '00:25:00';
            } else if (currentMode === 'stopwatch') {
                elapsedTime = 0;
                displayTime.innerHTML = '00:00<span style="font-size: 0.6em; margin-left: 5px;">00</span>';
            } else if (currentMode === 'alarm') {
                alarmInputs.classList.remove('hidden');
                updateDisplay();
                // We keep clock running for alarm mode
                timerId = setInterval(updateDisplay, 1000);
                isRunning = false; // Start button is for "Set Alarm"
            }
        });
    });

    // Theme Switcher
    btnTheme.addEventListener('click', () => {
        currentThemeIndex = (currentThemeIndex + 1) % themes.length;
        const theme = themes[currentThemeIndex];
        if (theme.startsWith('url')) {
            bgContainer.style.backgroundImage = theme;
            bgContainer.style.backgroundSize = 'cover';
            bgContainer.style.backgroundPosition = 'center';
        } else {
            bgContainer.style.backgroundImage = theme;
        }
    });

    // Event Listeners
    btnStart.addEventListener('click', start);
    btnPause.addEventListener('click', stop);
    btnReset.addEventListener('click', reset);

    // Initial Display
    updateDisplay();
});
