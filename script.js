// --- AUDIO SYSTEM (Web Audio API) ---
class SoundFX {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.3;
        this.masterGain.connect(this.ctx.destination);
    }

    playTone(freq, type, duration) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

        gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playSuccess() {
        this.playTone(440, 'sine', 0.1);
        setTimeout(() => this.playTone(660, 'sine', 0.1), 100);
        setTimeout(() => this.playTone(880, 'sine', 0.2), 200);
    }

    playError() {
        this.playTone(150, 'sawtooth', 0.3);
        this.playTone(100, 'square', 0.4);
    }

    playClick() {
        this.playTone(800, 'triangle', 0.05);
    }
}

// --- CORE ENGINE LOGIC (DFA) ---
class AntigravityEngineDFA {
    constructor() {
        this.states = ['OFF', 'CHARGING', 'HOVERING', 'ERROR'];
        this.currentState = 'OFF';

        this.statusMessages = {
            'OFF': 'System Standby',
            'CHARGING': 'Capacitor Charge...',
            'HOVERING': 'Antigravity Field Active',
            'ERROR': 'CRITICAL FAILURE - SAFETY LOCK'
        };

        this.transitionFunction = {
            'OFF': { 'switch_on': 'CHARGING', 'switch_off': 'OFF', 'turbulence': 'OFF', 'charge_complete': 'OFF' },
            'CHARGING': { 'charge_complete': 'HOVERING', 'switch_off': 'OFF', 'turbulence': 'ERROR', 'switch_on': 'CHARGING' },
            'HOVERING': { 'switch_off': 'OFF', 'turbulence': 'ERROR', 'charge_complete': 'HOVERING', 'switch_on': 'HOVERING' },
            'ERROR': { 'switch_off': 'OFF', 'switch_on': 'ERROR', 'turbulence': 'ERROR', 'charge_complete': 'ERROR' }
        };
    }

    processInput(inputSymbol) {
        const nextState = this.transitionFunction[this.currentState][inputSymbol];
        const changed = this.currentState !== nextState;
        const previousState = this.currentState;
        this.currentState = nextState;

        return {
            prev: previousState,
            input: inputSymbol,
            current: nextState,
            changed: changed
        };
    }
}

// --- 3D PARALLAX CONTROLLER ---
class ParallaxController {
    constructor(container) {
        this.container = container;
        this.enabled = true;
        this.init();
    }

    init() {
        document.addEventListener('mousemove', (e) => {
            if (!this.enabled) return;
            // Calibrate to center of screen
            const x = (window.innerWidth / 2 - e.pageX) / 50;
            const y = (window.innerHeight / 2 - e.pageY) / 50;
            const clampX = Math.max(-10, Math.min(10, x));
            const clampY = Math.max(-10, Math.min(10, y));

            this.container.style.transform = `rotateY(${clampX}deg) rotateX(${-clampY}deg)`;
        });
    }
}

// --- GAME LEVEL MANAGER ---
class GameLevelManager {
    constructor() {
        this.currentLevel = 0;
        this.levelData = [
            { id: 1, title: 'LEVEL 1: IGNITION', desc: 'Initialize Power Systems', target: 'CHARGING' },
            { id: 2, title: 'LEVEL 2: LIFTOFF', desc: 'Stabilize Antigravity Field', target: 'HOVERING' },
            { id: 3, title: 'LEVEL 3: TURBULENCE', desc: 'Recover from Critical Failure!', target: 'HOVERING' }
        ];

        this.banner = document.getElementById('level-banner');
        this.title = document.getElementById('level-title');
        this.desc = document.getElementById('level-desc');
        this.initGame();
    }

    initGame() {
        // Delay slightly to allow loading
        setTimeout(() => this.startLevel(1), 500);
    }

    startLevel(levelId) {
        this.currentLevel = levelId;
        const data = this.levelData[levelId - 1];

        // Level Setup Logic
        if (levelId === 1) {
            engine.currentState = 'OFF';
        } else if (levelId === 3) {
            // Force Crash Sequence for final level
            logOutput.innerHTML += `<div class="log-line active">Simulating Stable Flight...</div>`;
            engine.currentState = 'HOVERING';
            updateUI({ changed: true, current: 'HOVERING' });

            setTimeout(() => {
                this.triggerTurbulence();
            }, 2000);
        }

        updateUI({ changed: true, current: engine.currentState });

        // Display Banner
        this.title.innerText = data.title;
        this.desc.innerText = data.desc;
        this.banner.classList.add('active');
        sfx.playSuccess();

        setTimeout(() => {
            this.banner.classList.remove('active');
        }, 3000);
    }

    triggerTurbulence() {
        UI_sendInput('turbulence');
        logOutput.innerHTML += `<div class="log-line error">!!! UNEXPECTED TURBULENCE !!!</div>`;
    }

    checkProgress() {
        const data = this.levelData[this.currentLevel - 1];

        if (engine.currentState === data.target) {
            // Level 3 requires recovering FROM Error, so we just check target.
            // If Level < 3, proceed. If Level 3, Win Game.
            if (this.currentLevel < 3) {
                // Ensure we don't skip prematurely (e.g. if we start at target)
                // But for simplicty, hitting target triggers next.
                this.levelComplete();
            } else {
                this.gameWin();
            }
        }
    }

    levelComplete() {
        sfx.playSuccess();
        setTimeout(() => {
            this.startLevel(this.currentLevel + 1);
        }, 1500);
    }

    gameWin() {
        sfx.playSuccess();
        setTimeout(() => {
            document.getElementById('win-screen').classList.remove('hidden');
        }, 1000);
    }
}

// --- VOICE COMMAND CONTROLLER ---
class VoiceCommander {
    constructor(onCommand) {
        this.onCommand = onCommand;
        this.recognition = null;
        this.isListening = false;
        this.micBtn = document.getElementById('btn-mic-toggle');
        this.ui = document.getElementById('voice-overlay');
        this.textDisplay = document.getElementById('voice-text');
        this.init();
    }

    init() {
        if ('webkitSpeechRecognition' in window) {
            this.recognition = new webkitSpeechRecognition();
            this.recognition.continuous = true;
            this.recognition.interimResults = false;

            this.recognition.onresult = (event) => {
                const last = event.results.length - 1;
                const command = event.results[last][0].transcript.trim().toLowerCase();
                this.textDisplay.innerText = `"${command.toUpperCase()}"`;
                this.process(command);
                setTimeout(() => this.textDisplay.innerText = "LISTENING...", 2000);
            };

            this.recognition.onerror = (e) => { this.toggle(false); };
            this.micBtn.addEventListener('click', () => this.toggle(!this.isListening));
        } else {
            this.micBtn.style.display = 'none';
        }
    }

    toggle(state) {
        this.isListening = state;
        if (state) {
            this.recognition.start();
            this.micBtn.classList.add('active');
            this.ui.classList.remove('hidden');
        } else {
            this.recognition.stop();
            this.micBtn.classList.remove('active');
            this.ui.classList.add('hidden');
        }
    }

    process(cmd) {
        if (cmd.includes('on') || cmd.includes('start')) this.onCommand('switch_on');
        else if (cmd.includes('off') || cmd.includes('stop')) this.onCommand('switch_off');
        else if (cmd.includes('charge') || cmd.includes('hover')) this.onCommand('charge_complete');
        else if (cmd.includes('reset')) this.onCommand('switch_off');
        else if (cmd.includes('turbulence') || cmd.includes('shake')) this.onCommand('turbulence');
    }
}

// --- GLOBAL INIT & UI ---
const engine = new AntigravityEngineDFA();
const sfx = new SoundFX();
let gameManager = null; // Will start on load

// DOM
const statusDisplay = document.getElementById('status-display');
const systemMsg = document.getElementById('system-msg');
const engineVisual = document.querySelector('.engine-visual');
const logOutput = document.getElementById('log-output');
const particlesContainer = document.getElementById('particles');
const body = document.body;
const nodes = {
    'OFF': document.getElementById('node-off'),
    'CHARGING': document.getElementById('node-charging'),
    'HOVERING': document.getElementById('node-hovering'),
    'ERROR': document.getElementById('node-error')
};

// Start
updateUI({ current: 'OFF' });
const parallax = new ParallaxController(document.querySelector('.container'));
const voice = new VoiceCommander(UI_sendInput);

// Wait a moment then start game
setTimeout(() => {
    gameManager = new GameLevelManager();
}, 500);


// GLOBAL INPUT FUNCTION
function UI_sendInput(input) {
    sfx.playClick();
    const feedback = engine.processInput(input);

    handleVisuals(feedback);
    updateUI(feedback);
    logTransaction(feedback);

    if (gameManager) gameManager.checkProgress();
}

// Expose to HTML for buttons
window.sendInput = UI_sendInput;

function handleVisuals(feedback) {
    if (feedback.input === 'turbulence' || feedback.current === 'ERROR') {
        body.classList.add('shake-hard');
        sfx.playError();
        spawnParticles('EXPLOSION');
        setTimeout(() => body.classList.remove('shake-hard'), 500);
    }
    else if (feedback.current === 'HOVERING' && feedback.changed) {
        sfx.playSuccess();
        spawnParticles('FLOW');
    }
}

function updateUI(feedback) {
    const state = engine.currentState;

    // Text
    statusDisplay.innerText = state;
    systemMsg.innerText = engine.statusMessages[state];

    // Classes
    ['state-off', 'state-charging', 'state-hovering', 'state-error'].forEach(c => statusDisplay.classList.remove(c));
    statusDisplay.classList.add(`state-${state.toLowerCase()}`);
    engineVisual.setAttribute('data-state', state);

    // Graph
    Object.values(nodes).forEach(n => n?.setAttribute('data-active', 'false'));
    if (nodes[state]) nodes[state].setAttribute('data-active', 'true');

    if (feedback?.changed) animatePath(feedback.prev, feedback.current);
}

function animatePath(from, to) {
    const id = `path-${from.toLowerCase()}-${to.toLowerCase()}`;
    const path = document.getElementById(id);
    if (path) {
        path.classList.add('active-trace');
        setTimeout(() => path.classList.remove('active-trace'), 500);
    }
}

function spawnParticles(mode) {
    const count = mode === 'EXPLOSION' ? 20 : 5;
    const color = mode === 'EXPLOSION' ? '#ff2a6d' : '#00ff9d';

    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.classList.add('particle');
        p.style.backgroundColor = color;
        p.style.left = '50%';
        p.style.top = '50%';

        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 120 + 50;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;

        p.animate([
            { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
            { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
        ], { duration: 1000, easing: 'ease-out' });

        particlesContainer.appendChild(p);
        setTimeout(() => p.remove(), 1000);
    }
}

function logTransaction(feedback) {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
    const div = document.createElement('div');
    div.classList.add('log-line');

    if (feedback.changed) {
        div.classList.add('active');
        if (feedback.current === 'ERROR') div.classList.add('error');
        div.innerHTML = `<span style="opacity:0.5">[${timestamp}]</span> ${feedback.input} >> <b>${feedback.current}</b>`;
    } else {
        div.innerHTML = `<span style="opacity:0.5">[${timestamp}]</span> ${feedback.input} >> IGNORED`;
    }

    logOutput.appendChild(div);
    logOutput.scrollTop = logOutput.scrollHeight;
}

// Terminal Hack Input
const cmdInput = document.getElementById('cmd-input');
if (cmdInput) {
    cmdInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const cmd = cmdInput.value.trim();
            logOutput.innerHTML += `<div class="log-line">> ${cmd}</div>`;

            if (cmd === 'sudo reset' || cmd === 'reset') {
                UI_sendInput('switch_off');
                logOutput.innerHTML += `<div class="log-line active">COMMAND ACCEPTED. RESETTING...</div>`;
            } else {
                logOutput.innerHTML += `<div class="log-line error">COMMAND NOT RECOGNIZED</div>`;
            }
            cmdInput.value = '';
            logOutput.scrollTop = logOutput.scrollHeight;
        }
    });
}
