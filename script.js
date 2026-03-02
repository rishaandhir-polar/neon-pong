console.log("Script Starting...");

// 2. Canvas Init
let canvas, ctx;
try {
    canvas = document.getElementById('pongCanvas');
    if (!canvas) throw new Error("Canvas element not found");
    ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("2D Context not created");
} catch (e) {
    alert("Canvas Init Failed: " + e.message);
}

// Game State
const STATE = {
    MENU: 0,
    PLAYING: 1,
    GAMEOVER: 2,
    RESPAWNING: 3,
    COUNTDOWN: 4
};

const MODE = {
    SINGLE: 0,
    MULTI: 1,
    PARTY: 2,
    AI_PARTY: 3,
    TEAM: 4,
    GRAVITY: 5,
    INVERTED: 6,
    WIND: 7,
    SPLIT: 8,
    TIME: 9,
    PORTAL: 10,
    PINBALL: 11,
    CURVE: 12,

    LASER: 13,
    ICE: 15,
    MULTI_CHAOS: 16,
    RHYTHM: 17,
    STICKY: 18,
    MINEFIELD: 19,
    TETRIS: 20,
    DODGEBALL: 21,
    BOSS: 22,
    ZOMBIE: 23,
    TRACE: 27,
    WATER: 28,
    IMPOSSIBLE: 29
};

let currentState = STATE.MENU;
let gameMode = MODE.SINGLE;

// Constants - GRID SYSTEM
const GRID_SIZE = 20;
const GRID_COLS = 40;
const GRID_ROWS = 30;

// Dimensions
const PADDLE_HEIGHT_GRID = 5;
const PADDLE_WIDTH_GRID = 1;
const PADDLE_WIDTH_HORIZ = 5;
const PADDLE_HEIGHT_HORIZ = 1;

const GAME_SPEED_MS = 60; // Retro Grid Ticks
const WINNING_SCORE = 5;

// Global Game Objects
const player = { x: 0, y: 0, score: 0, color: '#0066ff' };
const ai = { x: 0, y: 0, score: 0, color: '#ff00cc' };
const topPaddle = { x: 0, y: 0, score: 0, color: '#0f0' };
const bottomPaddle = { x: 0, y: 0, score: 0, color: '#f00' };

let balls = []; // Array of {x, y, dx, dy, color, inZone}

// State Variables
let lastHitBy = null;
let rallyStartTime = 0;
let teamStreak = 0;
let teamHighScore = localStorage.getItem('pongTeamHighScore') || 0;
let powerUp = null;
let activePowerUp = null;
let lastTime = 0;
let accumulator = 0;
let lastChipTime = 0;

// New Mode Variables
let portals = [];
let bumpers = [];
let lasers = []; // {x, y, dx, dy, owner, color}
let bricks = []; // {x, y, color}
let playerIceVel = 0;
let aiIceVel = 0;
let rhythmBeat = 0;
let rhythmTimer = 0;
let multiChaosSpawnTimer = 0;

// Mode Specific State
let lastInvertTime = 0;
let invertedControls = false;
let showInvertWarning = false;
let mobileMode = localStorage.getItem('pongMobileMode') === 'true';
let playerControlledPaddle = localStorage.getItem('pongSelectedPaddle') || 'p1';

let windSpeed = 0;
let windTimer = 0;
let windParticles = [];

// New Mode States
let stickyBall = null; // { owner: 'p1'/'ai', offset: 0 }
let mines = []; // {x, y, active}
let tetrisBlocks = []; // {x, y, color}
let tetrisTimer = 0;
let bossPlayer = null; // 'p1' or 'ai'
let zombieBalls = [];
let glitchTimer = 0;
let glitchActive = false;
let traceTimer = 0;
let tracePath = []; // {x, y, age}
let waterTimer = 0;

let timeScale = 1.0;
let timeWarpTimer = 0;
let timePhase = 0; // 0: Normal, 1: Slow, 2: Fast

const POWERUP_TYPES = {
    BIG_PADDLE: 0,
    SLOW_BALL: 1,
    TINY_PADDLE: 2,
    CHAOS_BALL: 3
};

// UI Elements
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const winnerText = document.getElementById('winnerText');
const playerScoreEl = document.getElementById('playerScore');
const aiScoreEl = document.getElementById('aiScore');
const countdownEl = document.getElementById('countdownDisplay');
const streakDisplay = document.getElementById('streakDisplay');
const mobileLaserBtn = document.getElementById('mobileLaserBtn');
const partyScoreBoard = document.getElementById('partyScoreBoard');
const mainScoreBoard = document.querySelector('.score-board');
const scorePink = document.getElementById('scorePink');
const scoreGreen = document.getElementById('scoreGreen');
const scoreBlue = document.getElementById('scoreBlue');
const scoreRed = document.getElementById('scoreRed');

// Buttons
const btnSingle = document.getElementById('btnSingle');
const btnMulti = document.getElementById('btnMulti');
const btnParty = document.getElementById('btnParty');
const btnAiParty = document.getElementById('btnAiParty');
const btnTeam = document.getElementById('btnTeam');
const btnInverted = document.getElementById('btnInverted');
const btnWind = document.getElementById('btnWind');
const btnGravity = document.getElementById('btnGravity');
const btnSplit = document.getElementById('btnSplit');
const btnTime = document.getElementById('btnTime');
const btnPortal = document.getElementById('btnPortal');
const btnPinball = document.getElementById('btnPinball');
const btnCurve = document.getElementById('btnCurve');
const btnLaser = document.getElementById('btnLaser');
const btnSticky = document.getElementById('btnSticky');
const btnMinefield = document.getElementById('btnMinefield');
const btnTetris = document.getElementById('btnTetris');
const btnDodgeball = document.getElementById('btnDodgeball');
const btnBoss = document.getElementById('btnBoss');
const btnZombie = document.getElementById('btnZombie');
const btnShape = document.getElementById('btnShape');
const btnGlitch = document.getElementById('btnGlitch');
const btnTrace = document.getElementById('btnTrace');
const btnWater = document.getElementById('btnWater');
const btnIce = document.getElementById('btnIce');
const btnMultiChaos = document.getElementById('btnMultiChaos');
const btnRhythm = document.getElementById('btnRhythm');
const muteBtn = document.getElementById('muteBtn');

// Sound System
let audioCtx;
try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
} catch (e) {
    console.log("Audio Context Failed: " + e.message);
    // Mock audioCtx to prevent crash
    audioCtx = {
        state: 'suspended',
        resume: () => Promise.resolve(),
        createOscillator: () => ({ connect: () => { }, start: () => { }, stop: () => { }, frequency: { setValueAtTime: () => { }, exponentialRampToValueAtTime: () => { } }, type: '' }),
        createGain: () => ({ connect: () => { }, gain: { setValueAtTime: () => { }, exponentialRampToValueAtTime: () => { } } }),
        createBufferSource: () => ({ connect: () => { }, start: () => { }, stop: () => { }, loop: false, buffer: null }),
        createBuffer: () => ({ getChannelData: () => [] }),
        createBiquadFilter: () => ({ connect: () => { }, type: '', Q: { setValueAtTime: () => { } }, frequency: { setTargetAtTime: () => { } } }),
        currentTime: 0,
        destination: {}
    };
}

const SoundManager = {
    isMuted: false,
    isPlaying: false,
    intervalId: null,
    tempo: 120,
    currentNote: 0,
    melody: [261.63, 329.63, 392.00, 440.00, 523.25, 440.00, 392.00, 329.63, 261.63, 261.63, 392.00, 392.00, 329.63, 329.63, 261.63, 0],
    introMelody: [220, 0, 0, 0, 220, 0, 0, 0, 220, 0, 0, 0, 196, 0, 0, 0],
    buildMelody: [220, 261, 329, 440, 261, 329, 440, 523, 329, 440, 523, 587, 440, 523, 587, 659],
    dropMelody: [880, 440, 880, 440, 523, 261, 523, 261, 659, 329, 659, 329, 587, 293, 587, 293],

    playTone(freq, duration) {
        if (this.isMuted || !freq) return;
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    },

    playDrum(isKick) {
        if (this.isMuted) return;
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        if (isKick) {
            osc.frequency.setValueAtTime(150, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
            gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
            osc.type = 'triangle';
        } else {
            osc.frequency.setValueAtTime(800, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        }
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    },

    playMenuMusic() {
        console.log("Attempting to play menu music");
        if (this.isMuted) return;
        this.stopMusic();
        this.isPlaying = true;
        this.currentNote = 0;
        this.tempo = 120;
        const noteDuration = 60 / this.tempo / 2;
        if (audioCtx.state === 'suspended') {
            console.log("Resuming audioCtx for menu music");
            audioCtx.resume();
        }

        this.intervalId = setInterval(() => {
            if (!this.isPlaying) return;
            const freq = this.melody[this.currentNote % this.melody.length];
            this.playTone(freq, noteDuration);
            const step = this.currentNote % 4;
            if (step === 0) this.playDrum(true);
            else if (step === 2) this.playDrum(false);
            this.currentNote++;
        }, noteDuration * 1000);
    },

    stopMusic() {
        this.isPlaying = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    },

    playGameMusic() {
        if (this.isMuted) return;
        this.stopMusic();
        this.isPlaying = true;
        this.currentNote = 0;
        this.tempo = 170;
        let section = 'intro';
        let measures = 0;
        const noteDuration = 60 / this.tempo / 4;
        if (audioCtx.state === 'suspended') audioCtx.resume();

        this.intervalId = setInterval(() => {
            if (!this.isPlaying) return;
            const step = this.currentNote % 16;
            if (step === 0 && this.currentNote > 0) {
                if (this.currentNote % 16 === 0) measures++;
                if (section === 'intro' && measures >= 2) { section = 'build'; measures = 0; }
                else if (section === 'build' && measures >= 2) { section = 'drop'; measures = 0; }
                else if (section === 'drop' && measures >= 4) { section = 'intro'; measures = 0; }
            }
            let freq = 0;
            if (section === 'intro') freq = this.introMelody[step] || 0;
            else if (section === 'build') freq = this.buildMelody[step] || 0;
            else if (section === 'drop') freq = this.dropMelody[step] || 0;
            this.playTone(freq, noteDuration);

            if (section === 'intro') {
                if (step === 0 || step === 8) this.playDrum(true);
                if (step === 4 || step === 12) this.playDrum(false);
            } else if (section === 'build') {
                if (step % 2 === 0) this.playDrum(false);
            } else if (section === 'drop') {
                if (step % 4 === 0) this.playDrum(true);
                if (step % 4 === 2) this.playDrum(false);
            }
            this.currentNote++;
        }, noteDuration * 1000);
    },

    playVictorySound() {
        if (this.isMuted) return;
        this.stopMusic();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'square';
        const now = audioCtx.currentTime;
        osc.frequency.setValueAtTime(466.16, now);
        osc.frequency.setValueAtTime(587.33, now + 0.1);
        osc.frequency.setValueAtTime(698.46, now + 0.2);
        osc.frequency.setValueAtTime(932.33, now + 0.3);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 5.0);
        osc.start(now);
        osc.stop(now + 5.0);
        setTimeout(() => { if (currentState === STATE.GAMEOVER) this.playMenuMusic(); }, 5000);
    },

    playPowerUpSound() {
        if (this.isMuted) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'sine';
        const now = audioCtx.currentTime;
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
    },

    playInvertAlert() {
        this.playTone(880, 0.2);
        setTimeout(() => this.playTone(880, 0.2), 250);
    },

    toggleMute() {
        console.log("Toggling mute, current state:", this.isMuted);
        this.isMuted = !this.isMuted;
        if (muteBtn) muteBtn.textContent = this.isMuted ? "MUSIC: OFF" : "MUSIC: ON";
        if (this.isMuted) {
            console.log("Stopping music");
            this.stopMusic();
            this.stopWind();
            if (audioCtx && audioCtx.state === 'running') audioCtx.suspend();
        } else {
            console.log("Resuming music");
            if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
            if (currentState === STATE.MENU) this.playMenuMusic();
            else if (currentState === STATE.PLAYING) this.playGameMusic();
        }
    },

    // Wind
    windOsc: null,
    windGain: null,
    windFilter: null,
    updateWind(speed) {
        if (this.isMuted) return;
        const intensity = Math.abs(speed);
        if (intensity < 0.001) { this.stopWind(); return; }
        if (!this.windOsc) {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const bufferSize = 2 * audioCtx.sampleRate;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

            this.windOsc = audioCtx.createBufferSource();
            this.windOsc.buffer = buffer;
            this.windOsc.loop = true;
            this.windFilter = audioCtx.createBiquadFilter();
            this.windFilter.type = 'lowpass';
            this.windGain = audioCtx.createGain();
            this.windOsc.connect(this.windFilter);
            this.windFilter.connect(this.windGain);
            this.windGain.connect(audioCtx.destination);
            this.windOsc.start();
        }
        const now = audioCtx.currentTime;
        this.windGain.gain.setTargetAtTime(Math.min(0.2, intensity * 4), now, 0.1);
        this.windFilter.frequency.setTargetAtTime(200 + intensity * 20000, now, 0.1);
    },
    stopWind() {
        if (this.windOsc) {
            try { this.windOsc.stop(); } catch (e) { }
            this.windOsc = null;
        }
    }
};

// --- CORE FUNCTIONS ---

function initAudio() {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => {
            if (currentState === STATE.MENU && !SoundManager.isPlaying) SoundManager.playMenuMusic();
        });
    }
}
window.addEventListener('click', initAudio, { once: true });
window.addEventListener('keydown', initAudio, { once: true });

function playLaserSound() {
    if (SoundManager.isMuted) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
}


function spawnMine() {
    mines.push({
        x: Math.floor(Math.random() * (GRID_COLS - 10)) + 5,
        y: Math.floor(Math.random() * (GRID_ROWS - 6)) + 3,
        active: true
    });
}
function spawnZombieBall() {
    zombieBalls.push({
        x: Math.floor(Math.random() * (GRID_COLS - 4)) + 2,
        y: Math.floor(Math.random() * (GRID_ROWS - 4)) + 2,
        dx: (Math.random() < 0.5 ? 1 : -1) * 0.5,
        dy: (Math.random() < 0.5 ? 1 : -1) * 0.5,
        color: 'lime',
        radius: 0.5
    });
}

// Helpers
function createBall(x, y, dx, dy) {
    return {
        x: x || Math.floor(GRID_COLS / 2),
        y: y || Math.floor(GRID_ROWS / 2),
        dx: dx,
        dy: dy,
        speedTimer: 0,
        color: '#fff',
        inZone: false,
        spin: 0,
        justTeleported: false
    };
}

const checkRect = (px, py, pw, ph, b) => {
    // Ball has width 1 and height 1
    return b.x + 1 >= px && b.x <= px + pw && b.y + 1 >= py && b.y <= py + ph;
};
const checkRectForCircle = (px, py, pw, ph, circle) => {
    // Simple AABB expansion for better hit detection
    return circle.x + circle.radius >= px && circle.x - circle.radius <= px + pw &&
        circle.y + circle.radius >= py && circle.y - circle.radius <= py + ph;
};

function getPaddleHeight(isAi = false) {
    if (gameMode === MODE.TEAM && activePowerUp) {
        if (activePowerUp.type === POWERUP_TYPES.BIG_PADDLE) return Math.floor(PADDLE_HEIGHT_GRID * 1.5);
        if (activePowerUp.type === POWERUP_TYPES.TINY_PADDLE) return Math.floor(PADDLE_HEIGHT_GRID * 0.5);
    }
    if (gameMode === MODE.DODGEBALL) return Math.floor(GRID_ROWS / 3.5);
    if (gameMode === MODE.BOSS) {
        // Correctly assign boss paddle
        if (isAi) return (bossPlayer === 'ai') ? Math.floor(PADDLE_HEIGHT_GRID * 3) : PADDLE_HEIGHT_GRID;
        return (bossPlayer === 'p1') ? Math.floor(PADDLE_HEIGHT_GRID * 3) : PADDLE_HEIGHT_GRID;
    }
    return PADDLE_HEIGHT_GRID;
}

function resize() {
    canvas.width = GRID_COLS * GRID_SIZE;
    canvas.height = GRID_ROWS * GRID_SIZE;
    resetPositions();
}

function resetPositions(frozen = false) {
    player.x = 1;
    player.y = Math.floor(GRID_ROWS / 2 - PADDLE_HEIGHT_GRID / 2);
    ai.x = GRID_COLS - 2;
    ai.y = Math.floor(GRID_ROWS / 2 - PADDLE_HEIGHT_GRID / 2);
    topPaddle.x = Math.floor(GRID_COLS / 2 - PADDLE_WIDTH_HORIZ / 2);
    topPaddle.y = 1;
    bottomPaddle.x = Math.floor(GRID_COLS / 2 - PADDLE_WIDTH_HORIZ / 2);
    bottomPaddle.y = GRID_ROWS - 2;

    // Reset Mode Specifics
    portals = [];
    bumpers = [];
    lasers = [];
    bricks = [];
    windParticles = [];
    playerIceVel = 0;
    aiIceVel = 0;

    // Reset specific player states
    player.stunned = 0;
    ai.stunned = 0;
    topPaddle.stunned = 0;
    bottomPaddle.stunned = 0;
    player.laserCooldown = 0;
    ai.laserCooldown = 0;
    topPaddle.laserCooldown = 0;
    bottomPaddle.laserCooldown = 0;

    // Reset Timers
    rhythmTimer = 0;
    multiChaosSpawnTimer = 0;
    tetrisTimer = 0;
    zombieBalls = [];
    bossPlayer = null;
    glitchActive = false;
    powerUp = null;
    activePowerUp = null;
    mines = [];
    tracePath = [];
    traceTimer = 0;
    glitchTimer = 0;

    if (gameMode === MODE.PORTAL) {
        // Create 2 paired portals
        portals.push({ x: 10, y: Math.floor(GRID_ROWS / 4), id: 0, link: 1, color: 'orange' });
        portals.push({ x: GRID_COLS - 10, y: Math.floor(GRID_ROWS * 0.75), id: 1, link: 0, color: 'cyan' });
    }
    else if (gameMode === MODE.PINBALL) {
        // Random bumpers
        for (let i = 0; i < 5; i++) {
            bumpers.push({
                x: Math.floor(Math.random() * (GRID_COLS - 10)) + 5,
                y: Math.floor(Math.random() * (GRID_ROWS - 4)) + 2,
                radius: 1.5,
                color: 'yellow'
            });
        }
    }


    // Universal Bricks (Protecting both sides in ALL modes)
    for (let r = 0; r < GRID_ROWS; r++) {
        bricks.push({ x: 0, y: r, color: '#444' });
        bricks.push({ x: GRID_COLS - 1, y: r, color: '#444' });
    }

    // Party Mode Bricks (Top/Bottom)
    if (gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) {
        for (let c = 0; c < GRID_COLS; c++) {
            bricks.push({ x: c, y: 0, color: '#444' });
            bricks.push({ x: c, y: GRID_ROWS - 1, color: '#444' });
        }
    }

    if (gameMode === MODE.ICE) {
        player.y = GRID_ROWS / 2;
        ai.y = GRID_ROWS / 2;
    }

    else if (gameMode === MODE.MINEFIELD) {
        for (let i = 0; i < 3; i++) spawnMine();
    }
    else if (gameMode === MODE.TETRIS) {
        for (let c = 5; c < GRID_COLS - 5; c += 2) tetrisBlocks.push({ x: c, y: 0, color: 'cyan' });
    }
    else if (gameMode === MODE.BOSS) {
        bossPlayer = Math.random() < 0.5 ? 'p1' : 'ai';
    }
    else if (gameMode === MODE.ZOMBIE) {
        zombieBalls.push({ x: Math.floor(GRID_COLS / 2), y: Math.floor(GRID_ROWS / 2), dx: 0.5, dy: 0.5, color: 'lime', radius: 0.5 });
    }
    else if (gameMode === MODE.IMPOSSIBLE) {
        for (let i = 0; i < 3; i++) spawnMine();
        for (let c = 5; c < GRID_COLS - 5; c += 10) tetrisBlocks.push({ x: c, y: 0, color: 'cyan' });
        zombieBalls.push({ x: Math.floor(GRID_COLS / 2), y: Math.floor(GRID_ROWS / 2), dx: 0.5, dy: 0.5, color: 'lime', radius: 0.5 });
        portals.push({ x: 10, y: Math.floor(GRID_ROWS / 4), id: 0, link: 1, color: 'orange' });
        portals.push({ x: GRID_COLS - 10, y: Math.floor(GRID_ROWS * 0.75), id: 1, link: 0, color: 'cyan' });
        for (let i = 0; i < 3; i++) {
            bumpers.push({
                x: Math.floor(Math.random() * (GRID_COLS - 10)) + 5,
                y: Math.floor(Math.random() * (GRID_ROWS - 4)) + 2,
                radius: 1.2,
                color: 'yellow'
            });
        }
    }

    resetBall(frozen);
}

function resetBall(frozen = false) {
    lastHitBy = null;
    balls = [];
    let speed = 1.0;
    let dx = (Math.random() < 0.5 ? 1 : -1) * speed;
    let dy = (Math.random() < 0.5 ? 1 : -1) * speed;

    if (frozen) {
        dx = 0; dy = 0;
    }

    // MultiBall Chaos starts with 3 balls
    if (gameMode === MODE.MULTI_CHAOS) {
        balls.push(createBall(null, null, dx, dy));
        balls.push(createBall(null, null, -dx, -dy));
        balls.push(createBall(null, null, dx, -dy));
    } else if (gameMode === MODE.GRAVITY || gameMode === MODE.IMPOSSIBLE) {
        // Spawn AWAY from the black hole
        let x1 = Math.random() < 0.5 ? 5 : GRID_COLS - 5;
        let x2 = Math.random() < 0.5 ? 5 : GRID_COLS - 5;
        let x3 = Math.random() < 0.5 ? 5 : GRID_COLS - 5;

        if (gameMode === MODE.IMPOSSIBLE) {
            balls.push(createBall(x1, Math.floor(GRID_ROWS / 4), dx, dy));
            balls.push(createBall(x2, Math.floor(GRID_ROWS / 2), -dx, -dy));
            balls.push(createBall(x3, Math.floor(GRID_ROWS * 0.75), dx, -dy));
        } else {
            balls.push(createBall(x1, Math.floor(GRID_ROWS / 2), dx, dy));
        }
    } else {
        balls.push(createBall(null, null, dx, dy));
    }
}

function releaseBalls() {
    console.log("Releasing balls");
    let speed = 1.0;
    balls.forEach((b, i) => {
        // MultiBall Chaos logic for release
        if (gameMode === MODE.MULTI_CHAOS) {
            let dx = (Math.random() < 0.5 ? 1 : -1) * speed;
            let dy = (Math.random() < 0.5 ? 1 : -1) * speed;
            if (i === 0) { b.dx = dx; b.dy = dy; }
            else if (i === 1) { b.dx = -dx; b.dy = -dy; }
            else { b.dx = dx; b.dy = -dy; }
        } else {
            b.dx = (Math.random() < 0.5 ? 1 : -1) * speed;
            b.dy = (Math.random() < 0.5 ? 1 : -1) * speed;
        }
    });
}

// INPUT
let keys = {};
let touchY = null, touchX = null;
window.addEventListener('touchstart', (e) => {
    if (mobileMode && currentState === STATE.PLAYING) {
        const rect = canvas.getBoundingClientRect();
        touchX = (e.touches[0].clientX - rect.left) / rect.width * GRID_COLS;
        touchY = (e.touches[0].clientY - rect.top) / rect.height * GRID_ROWS;
        e.preventDefault();
    }
}, { passive: false });

window.addEventListener('touchmove', (e) => {
    if (mobileMode && currentState === STATE.PLAYING) {
        const rect = canvas.getBoundingClientRect();
        touchX = (e.touches[0].clientX - rect.left) / rect.width * GRID_COLS;
        touchY = (e.touches[0].clientY - rect.top) / rect.height * GRID_ROWS;
        e.preventDefault();
    }
}, { passive: false });

window.addEventListener('touchend', () => { touchX = null; touchY = null; });

window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === 'q' || e.key === 'Q') goToMenu();
    else if (currentState === STATE.GAMEOVER && e.code === 'Space') startGame(gameMode);
});
window.addEventListener('keyup', (e) => keys[e.key] = false);



// UI Logic
if (btnSingle) btnSingle.addEventListener('click', () => { playLaserSound(); startGame(MODE.SINGLE); });
if (btnMulti) btnMulti.addEventListener('click', () => { playLaserSound(); startGame(MODE.MULTI); });
if (btnParty) btnParty.addEventListener('click', () => { playLaserSound(); startGame(MODE.PARTY); });
if (btnAiParty) btnAiParty.addEventListener('click', () => { playLaserSound(); startGame(MODE.AI_PARTY); });
if (btnTeam) btnTeam.addEventListener('click', () => { playLaserSound(); startGame(MODE.TEAM); });
if (btnInverted) btnInverted.addEventListener('click', () => { playLaserSound(); startGame(MODE.INVERTED); });
if (btnWind) btnWind.addEventListener('click', () => { playLaserSound(); startGame(MODE.WIND); });
if (btnGravity) btnGravity.addEventListener('click', () => { playLaserSound(); startGame(MODE.GRAVITY); });
if (btnSplit) btnSplit.addEventListener('click', () => { playLaserSound(); startGame(MODE.SPLIT); });
if (btnTime) btnTime.addEventListener('click', () => { playLaserSound(); startGame(MODE.TIME); });
if (btnPortal) btnPortal.addEventListener('click', () => { playLaserSound(); startGame(MODE.PORTAL); });
if (btnPinball) btnPinball.addEventListener('click', () => { playLaserSound(); startGame(MODE.PINBALL); });
if (btnCurve) btnCurve.addEventListener('click', () => { playLaserSound(); startGame(MODE.CURVE); });
if (btnLaser) btnLaser.addEventListener('click', () => { playLaserSound(); startGame(MODE.LASER); });
if (btnSticky) btnSticky.addEventListener('click', () => { playLaserSound(); startGame(MODE.STICKY); });
if (btnMinefield) btnMinefield.addEventListener('click', () => { playLaserSound(); startGame(MODE.MINEFIELD); });
if (btnTetris) btnTetris.addEventListener('click', () => { playLaserSound(); startGame(MODE.TETRIS); });
if (btnDodgeball) btnDodgeball.addEventListener('click', () => { playLaserSound(); startGame(MODE.DODGEBALL); });
if (btnBoss) btnBoss.addEventListener('click', () => { playLaserSound(); startGame(MODE.BOSS); });
if (btnZombie) btnZombie.addEventListener('click', () => { playLaserSound(); startGame(MODE.ZOMBIE); });
if (btnShape) btnShape.addEventListener('click', () => { playLaserSound(); startGame(MODE.SHAPE); });
if (btnGlitch) btnGlitch.addEventListener('click', () => { playLaserSound(); startGame(MODE.GLITCH); });
if (btnTrace) btnTrace.addEventListener('click', () => { playLaserSound(); startGame(MODE.TRACE); });
if (btnWater) btnWater.addEventListener('click', () => { playLaserSound(); startGame(MODE.WATER); });
if (btnIce) btnIce.addEventListener('click', () => { playLaserSound(); startGame(MODE.ICE); });
if (btnMultiChaos) btnMultiChaos.addEventListener('click', () => { playLaserSound(); startGame(MODE.MULTI_CHAOS); });
if (btnRhythm) btnRhythm.addEventListener('click', () => { playLaserSound(); startGame(MODE.RHYTHM); });
if (btnImpossible) btnImpossible.addEventListener('click', () => { playLaserSound(); startGame(MODE.IMPOSSIBLE); });
if (muteBtn) muteBtn.addEventListener('click', (e) => { e.stopPropagation(); SoundManager.toggleMute(); });

function updateMenuUI() {
    const controlsEl = document.querySelector('.controls');
    const mobileToggle = document.getElementById('mobileModeToggle');
    if (mobileToggle) mobileToggle.checked = mobileMode;

    if (mobileMode) {
        if (btnMulti) btnMulti.style.display = 'none';
        if (btnParty) btnParty.style.display = 'none';
        if (controlsEl) controlsEl.textContent = "Controls: W/S or Touch/Slide to move (VS AI)";
    } else {
        if (btnMulti) btnMulti.style.display = 'block';
        if (btnParty) btnParty.style.display = 'block';
        if (controlsEl) controlsEl.textContent = "P1 (Blue): W/S | P2 (Pink): Arrows | Party: Z/X (Red Bottom) O/P (Green Top)";
    }

    const boxes = document.querySelectorAll('.color-box');
    boxes.forEach(box => {
        if (box.dataset.paddle === playerControlledPaddle) box.classList.add('selected');
        else box.classList.remove('selected');
    });
}

document.querySelectorAll('.color-box').forEach(box => {
    box.addEventListener('click', () => {
        playerControlledPaddle = box.dataset.paddle;
        localStorage.setItem('pongSelectedPaddle', playerControlledPaddle);
        updateMenuUI();
        playLaserSound();
    });
});

document.getElementById('mobileModeToggle')?.addEventListener('change', (e) => {
    mobileMode = e.target.checked;
    localStorage.setItem('pongMobileMode', mobileMode);
    updateMenuUI();
});

// Initialize UI
updateMenuUI();

function fireLaser() {
    if ((gameMode !== MODE.LASER && gameMode !== MODE.IMPOSSIBLE) || currentState !== STATE.PLAYING) return;

    let p = null;
    let dx = 7;
    let owner = 'p1';

    if (playerControlledPaddle === 'p1') { p = player; dx = 7; owner = 'p1'; }
    else if (playerControlledPaddle === 'p2') { p = ai; dx = -7; owner = 'ai'; }
    else if (playerControlledPaddle === 'pTop') { p = topPaddle; dx = 0; owner = 'top'; } // Needs vertical logic? 
    else if (playerControlledPaddle === 'pBottom') { p = bottomPaddle; dx = 0; owner = 'bottom'; }

    if (p && !p.laserCooldown && p.stunned <= 0) {
        if (owner === 'p1') lasers.push({ x: p.x + 1, y: p.y + 2, dx: 7, dy: 0, owner: 'p1', color: p.color });
        else if (owner === 'ai') lasers.push({ x: p.x - 1, y: p.y + 2, dx: -7, dy: 0, owner: 'ai', color: p.color });
        // Top/Bottom lasers not yet implemented for vertical travel, but fire for completeness
        else if (owner === 'top') lasers.push({ x: p.x + 2, y: p.y + 1, dx: 0, dy: 7, owner: 'top', color: p.color });
        else if (owner === 'bottom') lasers.push({ x: p.x + 2, y: p.y - 1, dx: 0, dy: -7, owner: 'bottom', color: p.color });

        p.laserCooldown = 300;
        SoundManager.playTone(880, 0.1);
    }
}

mobileLaserBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    fireLaser();
});

// For touch devices specifically
mobileLaserBtn?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    fireLaser();
}, { passive: false });

function goToMenu() {
    console.log("Going to Menu");
    currentState = STATE.MENU;
    SoundManager.playMenuMusic();
    SoundManager.stopWind();

    if (respawnTimer) {
        clearInterval(respawnTimer);
        respawnTimer = null;
    }

    resetPositions();

    // UI Visibility
    startScreen.classList.remove('hidden');
    gameOverScreen.classList.add('hidden');
    countdownEl.classList.add('hidden');
    countdownEl.textContent = ""; // Clear text
    streakDisplay.classList.add('hidden');
    mainScoreBoard.classList.remove('hidden');
    partyScoreBoard.classList.add('hidden');
    if (muteBtn) muteBtn.style.display = 'block';
    if (mobileLaserBtn) mobileLaserBtn.classList.add('hidden');
}

let respawnTimer = null;
function startGame(mode) {
    SoundManager.playGameMusic();
    gameMode = mode;
    currentState = STATE.COUNTDOWN;
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    if (muteBtn) muteBtn.style.display = 'none';

    player.score = 0; ai.score = 0; topPaddle.score = 0; bottomPaddle.score = 0;
    rallyStartTime = Date.now(); // Initial value
    updateScoreBoard();

    if (gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) {
        mainScoreBoard.classList.add('hidden');
        partyScoreBoard.classList.remove('hidden');
    } else {
        mainScoreBoard.classList.remove('hidden');
        partyScoreBoard.classList.add('hidden');
    }

    if (gameMode === MODE.TEAM) {
        mainScoreBoard.classList.add('hidden');
        streakDisplay.classList.remove('hidden');
        streakDisplay.textContent = "0";
        teamStreak = 0;
        powerUp = null;
        activePowerUp = null;
        setTimeout(spawnPowerUp, 5000);
    } else {
        streakDisplay.classList.add('hidden');
    }

    if (mobileMode && (gameMode === MODE.LASER || gameMode === MODE.IMPOSSIBLE)) {
        if (mobileLaserBtn) mobileLaserBtn.classList.remove('hidden');
    } else {
        if (mobileLaserBtn) mobileLaserBtn.classList.add('hidden');
    }

    resetPositions(true); // Reset with frozen balls
    startRespawn(5); // 5 Seconds for game start

    // Mode Resets
    windParticles = [];
    if (gameMode === MODE.WIND) {
        for (let i = 0; i < 50; i++) windParticles.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, speed: Math.random() * 2 + 1, len: 20 });
    }
}

function startRespawn(seconds) {
    console.log("Starting respawn countdown for", seconds, "seconds");
    currentState = STATE.RESPAWNING;

    // Stop all movement
    balls.forEach(b => { b.dx = 0; b.dy = 0; });

    let count = seconds;
    countdownEl.textContent = count;
    countdownEl.classList.remove('hidden');

    if (respawnTimer) clearInterval(respawnTimer);

    respawnTimer = setInterval(() => {
        count--;
        console.log("Countdown:", count);

        if (count > 0) {
            countdownEl.textContent = count;
        } else {
            console.log("Countdown complete, starting game");
            clearInterval(respawnTimer);
            respawnTimer = null;
            countdownEl.classList.add('hidden');
            countdownEl.textContent = "";
            currentState = STATE.PLAYING;
            releaseBalls(); // Release the frozen balls
            rallyStartTime = Date.now();
            lastChipTime = Date.now();
        }
    }, 1000);
}

function spawnPowerUp() {
    if (gameMode !== MODE.TEAM) return;
    if (currentState === STATE.GAMEOVER || currentState === STATE.MENU) return;

    if (currentState !== STATE.PLAYING) {
        setTimeout(spawnPowerUp, 1000);
        return;
    }

    let r = Math.random();
    let type = 0;
    if (r < 0.4) type = 2; else if (r < 0.6) type = 0; else if (r < 0.8) type = 1; else type = 3;

    powerUp = {
        x: Math.floor(Math.random() * (GRID_COLS - 6)) + 3,
        y: Math.floor(Math.random() * (GRID_ROWS - 6)) + 3,
        type: type,
        spawnTime: Date.now()
    };
    setTimeout(() => {
        if (powerUp && Date.now() - powerUp.spawnTime >= 10000) {
            powerUp = null;
            setTimeout(spawnPowerUp, 5000);
        }
    }, 10000);
}

function activatePowerUp(type) {
    activePowerUp = { type: type, endTime: Date.now() + 5000 };
    if (type === POWERUP_TYPES.SLOW_BALL) {
        balls.forEach(b => { b.dx *= 0.5; b.dy *= 0.5; });
    } else if (type === POWERUP_TYPES.CHAOS_BALL) {
        // Spawn 2 extra balls at the center
        for (let i = 0; i < 2; i++) {
            let speed = 1.0;
            let b = createBall(GRID_COLS / 2, GRID_ROWS / 2, (Math.random() - 0.5) * 2 * speed, (Math.random() - 0.5) * 2 * speed);
            balls.push(b);
        }
    }
}

function updateScoreBoard() {
    if (gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) {
        scoreBlue.textContent = player.score;
        scorePink.textContent = ai.score;
        scoreGreen.textContent = topPaddle.score;
        scoreRed.textContent = bottomPaddle.score;
    } else {
        playerScoreEl.textContent = player.score;
        aiScoreEl.textContent = ai.score;
    }
}

function checkWinCondition() {
    let w = null;
    if (player.score >= WINNING_SCORE) w = 'PLAYER';
    else if (ai.score >= WINNING_SCORE) w = 'AI';

    if (gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) {
        if (topPaddle.score >= WINNING_SCORE) w = 'TOP';
        if (bottomPaddle.score >= WINNING_SCORE) w = 'BOTTOM';
    }

    if (w) gameOver(w);
}

function gameOver(winner) {
    currentState = STATE.GAMEOVER;
    SoundManager.playVictorySound();
    gameOverScreen.classList.remove('hidden');

    let text = "GAME OVER";
    let color = "#fff";
    if (winner === 'PLAYER') { text = "BLUE WINS!"; color = player.color; }
    if (winner === 'AI') { text = "PINK WINS!"; color = ai.color; }
    if (winner === 'TOP') { text = "GREEN WINS!"; color = topPaddle.color; }
    if (winner === 'BOTTOM') { text = "RED WINS!"; color = bottomPaddle.color; }

    winnerText.textContent = text;
    winnerText.style.color = color;
}

// MAIN LOOP
function update() {
    if (currentState !== STATE.PLAYING) return;

    // Sudden Death Chipping (if point > 30s)
    let pointDuration = Date.now() - rallyStartTime;
    if (rallyStartTime > 0 && pointDuration > (gameMode === MODE.IMPOSSIBLE ? 5000 : 30000)) {
        if (Date.now() - lastChipTime > 1000) { // Every 1 second
            lastChipTime = Date.now();
            let goalBricks = bricks.filter(b => b.x === 0 || b.x === GRID_COLS - 1);
            if (goalBricks.length > 0) {
                // Remove one random brick from each side to keep it fair
                let lefts = goalBricks.filter(b => b.x === 0);
                let rights = goalBricks.filter(b => b.x === GRID_COLS - 1);
                if (lefts.length > 0) {
                    let b = lefts[Math.floor(Math.random() * lefts.length)];
                    bricks = bricks.filter(br => br !== b);
                }
                if (rights.length > 0) {
                    let b = rights[Math.floor(Math.random() * rights.length)];
                    bricks = bricks.filter(br => br !== b);
                }
                SoundManager.playTone(50, 0.05);
            }
        }
    }

    let timeMod = 1.0;
    if (gameMode === MODE.TIME) {
        timeWarpTimer += GAME_SPEED_MS;
        if (timeWarpTimer > 5000) {
            timeWarpTimer = 0;
            timePhase = (timePhase + 1) % 3;
            // Visual
            const label = timePhase === 1 ? "SLOW MO" : (timePhase === 2 ? "HYPER SPEED" : "NORMAL");
            countdownEl.textContent = label;
            countdownEl.classList.remove('hidden');
            setTimeout(() => { if (currentState === STATE.PLAYING) countdownEl.classList.add('hidden'); }, 1000);
        }
        if (timePhase === 1) timeMod = 0.5;
        if (timePhase === 2) timeMod = 2.0;
    }
    timeScale = timeMod;

    const baseSpeed = 1.0;
    const moveSpeed = baseSpeed * timeScale;

    // Control Flags
    let isP1Human = (gameMode !== MODE.MULTI_CHAOS && gameMode !== MODE.AI_PARTY && !mobileMode);
    let isP2Human = (gameMode === MODE.MULTI || gameMode === MODE.PARTY || gameMode === MODE.TEAM ||
        gameMode === MODE.PORTAL || gameMode === MODE.PINBALL || gameMode === MODE.CURVE ||
        gameMode === MODE.LASER || gameMode === MODE.ICE ||
        gameMode === MODE.MULTI_CHAOS || gameMode === MODE.RHYTHM ||
        gameMode === MODE.INVERTED || gameMode === MODE.WIND || gameMode === MODE.GRAVITY ||
        gameMode === MODE.SPLIT || gameMode === MODE.TIME ||
        gameMode === MODE.STICKY || gameMode === MODE.MINEFIELD || gameMode === MODE.TETRIS ||
        gameMode === MODE.DODGEBALL || gameMode === MODE.BOSS || gameMode === MODE.ZOMBIE ||
        gameMode === MODE.RAIN || gameMode === MODE.SHAPE || gameMode === MODE.GLITCH ||
        gameMode === MODE.TRACE || gameMode === MODE.WATER) && !mobileMode;
    let isTopHuman = (gameMode === MODE.PARTY) && !mobileMode;
    let isBotHuman = (gameMode === MODE.PARTY) && !mobileMode;

    // Mobile/AI Selection Overrides
    const isAiGame = (gameMode === MODE.SINGLE || gameMode === MODE.IMPOSSIBLE || gameMode === MODE.AI_PARTY || gameMode === MODE.MULTI_CHAOS);
    const supportsFourPaddles = (gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY);

    if (mobileMode || isAiGame) {
        let selected = playerControlledPaddle;
        // If the mode only has 2 paddles but they picked Top/Bottom, force P1
        if (!supportsFourPaddles && (selected === 'pTop' || selected === 'pBottom')) {
            selected = 'p1';
        }

        isP1Human = (selected === 'p1');
        isP2Human = (selected === 'p2');
        isTopHuman = (selected === 'pTop');
        isBotHuman = (selected === 'pBottom');

        // Final safety fallback
        if (!isP1Human && !isP2Human && !isTopHuman && !isBotHuman) isP1Human = true;
    }

    // P1 (Blue - Left)
    if (isP1Human) {
        let pUp = keys['w'] || keys['W'];
        let pDown = keys['s'] || keys['S'];
        if ((gameMode === MODE.INVERTED || gameMode === MODE.IMPOSSIBLE) && invertedControls) { [pUp, pDown] = [pDown, pUp]; }
        if (mobileMode && touchY !== null && playerControlledPaddle === 'p1') {
            player.y = touchY - getPaddleHeight() / 2;
        } else if (gameMode === MODE.ICE || gameMode === MODE.IMPOSSIBLE) {
            if (pUp) playerIceVel -= 0.3;
            if (pDown) playerIceVel += 0.3;
            playerIceVel *= 0.95;
            player.y += playerIceVel * timeScale;
        } else {
            if (pUp && player.stunned <= 0) player.y -= moveSpeed;
            if (pDown && player.stunned <= 0) player.y += moveSpeed;
        }
    } else {
        // AI for P1
        let target = null; let minDist = Infinity;
        balls.forEach(b => { if (Math.abs(b.x - player.x) < minDist) { minDist = Math.abs(b.x - player.x); target = b; } });
        if (target && player.stunned <= 0) {
            let diff = target.y - (player.y + getPaddleHeight() / 2);
            if (Math.abs(diff) > 0.5) player.y += Math.sign(diff) * moveSpeed;
        }
    }
    player.y = Math.max(0, Math.min(GRID_ROWS - getPaddleHeight(), player.y));

    // P2 (Pink - Right)
    if (isP2Human) {
        let pUp = keys['ArrowUp'];
        let pDown = keys['ArrowDown'];
        if ((gameMode === MODE.INVERTED || gameMode === MODE.IMPOSSIBLE) && invertedControls) { [pUp, pDown] = [pDown, pUp]; }
        if (mobileMode && touchY !== null && playerControlledPaddle === 'p2') {
            ai.y = touchY - getPaddleHeight(true) / 2;
        } else if (gameMode === MODE.ICE || gameMode === MODE.IMPOSSIBLE) {
            if (pUp) aiIceVel -= 0.3;
            if (pDown) aiIceVel += 0.3;
            aiIceVel *= 0.95;
            ai.y += aiIceVel * timeScale;
        } else {
            if (pUp && ai.stunned <= 0) ai.y -= moveSpeed;
            if (pDown && ai.stunned <= 0) ai.y += moveSpeed;
        }
    } else {
        // AI for P2
        let target = null; let minDist = Infinity;
        balls.forEach(b => { if (Math.abs(b.x - ai.x) < minDist) { minDist = Math.abs(b.x - ai.x); target = b; } });
        if (target && ai.stunned <= 0) {
            let diff = target.y - (ai.y + getPaddleHeight(true) / 2);
            if (Math.abs(diff) > 0.5 && (gameMode === MODE.IMPOSSIBLE || Math.random() < 0.85)) ai.y += Math.sign(diff) * moveSpeed;
        }
    }
    ai.y = Math.max(0, Math.min(GRID_ROWS - getPaddleHeight(true), ai.y));

    // Laser Logic
    if (gameMode === MODE.LASER || gameMode === MODE.IMPOSSIBLE) {
        // AI Auto-fire logic for all AI paddles
        const fireChance = (gameMode === MODE.IMPOSSIBLE ? 0.01 : 0.005);
        if (!isP1Human && Math.random() < fireChance && !player.laserCooldown && player.stunned <= 0) {
            lasers.push({ x: player.x + 1, y: player.y + 2, dx: 7, dy: 0, owner: 'p1', color: player.color });
            player.laserCooldown = (gameMode === MODE.IMPOSSIBLE ? 120 : 300);
            SoundManager.playTone(880, 0.1);
        }
        if (!isP2Human && Math.random() < fireChance && !ai.laserCooldown && ai.stunned <= 0) {
            lasers.push({ x: ai.x - 1, y: ai.y + 2, dx: -7, dy: 0, owner: 'ai', color: ai.color });
            ai.laserCooldown = (gameMode === MODE.IMPOSSIBLE ? 120 : 300);
            SoundManager.playTone(880, 0.1);
        }

        // P1 Manual Shoot (if human)
        if (isP1Human && (keys['d'] || keys['D']) && !player.laserCooldown && player.stunned <= 0) {
            lasers.push({ x: player.x + 1, y: player.y + 2, dx: 7, dy: 0, owner: 'p1', color: player.color });
            player.laserCooldown = 300;
            SoundManager.playTone(880, 0.1);
        }
        // P2 Manual Shoot (if human)
        if (isP2Human && (keys['ArrowLeft']) && !ai.laserCooldown && ai.stunned <= 0) {
            lasers.push({ x: ai.x - 1, y: ai.y + 2, dx: -7, dy: 0, owner: 'ai', color: ai.color });
            ai.laserCooldown = 300;
            SoundManager.playTone(880, 0.1);
        }

        if (player.laserCooldown > 0) player.laserCooldown--;
        if (ai.laserCooldown > 0) ai.laserCooldown--;
        if (topPaddle.laserCooldown > 0) topPaddle.laserCooldown--;
        if (bottomPaddle.laserCooldown > 0) bottomPaddle.laserCooldown--;

        // Update Lasers
        for (let l = lasers.length - 1; l >= 0; l--) {
            let laser = lasers[l];
            laser.x += laser.dx * timeScale;
            laser.y += (laser.dy || 0) * timeScale;
            // Check Hit Paddle
            if (laser.owner !== 'p1' && laser.x <= player.x + 1 && laser.x >= player.x && laser.y >= player.y && laser.y <= player.y + getPaddleHeight()) {
                player.stunned = 120; lasers.splice(l, 1); continue;
            }
            if (laser.owner !== 'ai' && laser.x >= ai.x && laser.x <= ai.x + 1 && laser.y >= ai.y && laser.y <= ai.y + getPaddleHeight(true)) {
                ai.stunned = 120; lasers.splice(l, 1); continue;
            }
            // Simple bound check
            if (laser.x < 0 || laser.x > GRID_COLS || laser.y < 0 || laser.y > GRID_ROWS) lasers.splice(l, 1);
        }
    }

    // Global Stun Logic
    if (player.stunned > 0) player.stunned--;
    if (ai.stunned > 0) ai.stunned--;
    if (topPaddle.stunned > 0) topPaddle.stunned--;
    if (bottomPaddle.stunned > 0) bottomPaddle.stunned--;

    // Rhythm Update
    if (gameMode === MODE.RHYTHM) {
        // Pulse speed based on mock beat
        rhythmTimer += GAME_SPEED_MS;
        if (rhythmTimer % 500 < 100) timeScale = 2.0; // Beat hit
        else timeScale = 0.8;
    }

    // Party Controls
    if (gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) {
        // Top Paddle
        if (isTopHuman) {
            if (keys['o'] || keys['O']) topPaddle.x -= 3;
            if (keys['p'] || keys['P']) topPaddle.x += 3;
            if (mobileMode && touchX !== null && playerControlledPaddle === 'pTop') {
                topPaddle.x = touchX - PADDLE_WIDTH_HORIZ / 2;
            }
        } else {
            // AI for Top
            if (balls.length > 0) {
                let center = topPaddle.x + PADDLE_WIDTH_HORIZ / 2;
                let target = balls[0]; // Simplification for AI Party
                if (Math.abs(target.x - center) > 2) topPaddle.x += Math.sign(target.x - center) * 1.5;
            }
        }
        // Bottom Paddle
        if (isBotHuman) {
            if (keys['z'] || keys['Z']) bottomPaddle.x -= 3;
            if (keys['x'] || keys['X']) bottomPaddle.x += 3;
            if (mobileMode && touchX !== null && playerControlledPaddle === 'pBottom') {
                bottomPaddle.x = touchX - PADDLE_WIDTH_HORIZ / 2;
            }
        } else {
            // AI for Bottom
            if (balls.length > 0) {
                let center = bottomPaddle.x + PADDLE_WIDTH_HORIZ / 2;
                let target = balls[0];
                if (Math.abs(target.x - center) > 2) bottomPaddle.x += Math.sign(target.x - center) * 1.5;
            }
        }
        topPaddle.x = Math.max(0, Math.min(GRID_COLS - PADDLE_WIDTH_HORIZ, topPaddle.x));
        bottomPaddle.x = Math.max(0, Math.min(GRID_COLS - PADDLE_WIDTH_HORIZ, bottomPaddle.x));
    }

    const speedIncrease = gameMode === MODE.IMPOSSIBLE ? 0.005 : 0.002;

    // Update Wind
    if (gameMode === MODE.WIND || gameMode === MODE.IMPOSSIBLE) {
        windSpeed = Math.sin(Date.now() / 800) * 0.08;
    }
    // Update Water
    if (gameMode === MODE.WATER || gameMode === MODE.IMPOSSIBLE) {
        waterTimer++;
        if (waterTimer > 50) { waterTimer = 0; }
    }

    // Update Tetris
    if (gameMode === MODE.TETRIS || gameMode === MODE.IMPOSSIBLE) {
        tetrisTimer += GAME_SPEED_MS;
        if (tetrisTimer > 2000) {
            tetrisTimer = 0;
            // Drop all
            tetrisBlocks.forEach(b => b.y++);
            // Spawn new row
            if (Math.random() < 0.5) {
                let x = Math.floor(Math.random() * (GRID_COLS - 4)) + 2;
                tetrisBlocks.push({ x: x, y: 0, color: 'cyan' });
            }
        }
        // Remove if hit bottom
        for (let i = tetrisBlocks.length - 1; i >= 0; i--) {
            if (tetrisBlocks[i].y >= GRID_ROWS) tetrisBlocks.splice(i, 1);
        }
    }
    // Update Zombie
    if (gameMode === MODE.ZOMBIE || gameMode === MODE.IMPOSSIBLE) {
        zombieBalls.forEach(zb => {
            zb.x += zb.dx * timeScale;
            zb.y += zb.dy * timeScale;
            // Bounce off walls
            if (zb.x < 0) { zb.x = 1; zb.dx = Math.abs(zb.dx); }
            if (zb.x > GRID_COLS) { zb.x = GRID_COLS - 2; zb.dx = -Math.abs(zb.dx); }
            if (zb.y < 0) { zb.y = 1; zb.dy = Math.abs(zb.dy); }
            if (zb.y > GRID_ROWS) { zb.y = GRID_ROWS - 2; zb.dy = -Math.abs(zb.dy); }

            // Bounce off paddles
            let phP = getPaddleHeight(false);
            if (checkRectForCircle(player.x, player.y, PADDLE_WIDTH_GRID, phP, zb)) {
                zb.x = player.x + PADDLE_WIDTH_GRID + zb.radius;
                zb.dx = Math.abs(zb.dx);
                player.stunned = 20; // Brief slow/stun
                SoundManager.playTone(100, 0.1);
            }
            let phA = getPaddleHeight(true);
            if (checkRectForCircle(ai.x, ai.y, PADDLE_WIDTH_GRID, phA, zb)) {
                zb.x = ai.x - zb.radius;
                zb.dx = -Math.abs(zb.dx);
                ai.stunned = 20;
                SoundManager.playTone(100, 0.1);
            }
        });
    }


    // Update Trace
    if (gameMode === MODE.TRACE || gameMode === MODE.IMPOSSIBLE) {
        traceTimer += GAME_SPEED_MS;
        // Cycle: 3s ON, 5s OFF (Total 8s)
        let cycle = traceTimer % 8000;
        if (cycle < 3000) {
            // Add trail
            balls.forEach(b => {
                tracePath.push({ x: b.x, y: b.y, age: 0, color: b.color });
            });
        }
        // Decay
        for (let i = tracePath.length - 1; i >= 0; i--) {
            tracePath[i].age += GAME_SPEED_MS;
            if (tracePath[i].age > 2000) tracePath.splice(i, 1); // Trail lasts 2s
        }
    }


    // Physics Loop
    for (let i = balls.length - 1; i >= 0; i--) {
        let b = balls[i];


        // Sticky Logic (Hold Ball)
        if (gameMode === MODE.STICKY && stickyBall && stickyBall.ball === b) {
            if (stickyBall.owner === 'p1') {
                b.x = player.x + 1.5;
                b.y = player.y + stickyBall.offset;
                if (keys['d'] || keys['D']) { stickyBall = null; b.dx = 1; SoundManager.playTone(400, 0.1); }
            } else {
                b.x = ai.x - 0.5;
                b.y = ai.y + stickyBall.offset;
                if (keys['ArrowLeft']) { stickyBall = null; b.dx = -1; SoundManager.playTone(400, 0.1); }
            }
            continue; // Skip physics
        }

        // Water Gravity
        if (gameMode === MODE.WATER && waterTimer % 2 === 0) {
            b.dy += 0.05;
        }

        if (gameMode === MODE.GRAVITY || gameMode === MODE.IMPOSSIBLE) {
            const centerX = GRID_COLS / 2;
            const centerY = GRID_ROWS / 2;
            const dx = centerX - b.x;
            const dy = centerY - b.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            b.dx += dx * 0.0025 * timeScale;
            b.dy += dy * 0.0025 * timeScale;
            let speed = Math.sqrt(b.dx * b.dx + b.dy * b.dy);
            if (speed > 1.5) { b.dx *= 1.5 / speed; b.dy *= 1.5 / speed; }

            // Black Hole Collision
            if (dist < 1.5) {
                if (lastHitBy === 'PLAYER') ai.score++;
                else if (lastHitBy === 'AI') player.score++;

                SoundManager.playDrum(true);
                balls.splice(i, 1);
                updateScoreBoard();
                checkWinCondition();
                if (currentState !== STATE.GAMEOVER && balls.length === 0) {
                    resetPositions(true);
                    startRespawn(3);
                }
                continue;
            }
        }
        if (gameMode === MODE.WIND || gameMode === MODE.IMPOSSIBLE) {
            b.dy += windSpeed * timeScale;
            if (Math.abs(b.dy) > 1.3) b.dy = 1.3 * Math.sign(b.dy);
            SoundManager.updateWind(windSpeed);
        }

        // Curveball Physics
        if (gameMode === MODE.CURVE) {
            // If ball has spin
            if (b.spin) {
                b.dy += b.spin * 0.1 * timeScale;
                b.spin *= 0.98; // decay
            }
        }


        b.x += b.dx * timeScale;
        b.y += b.dy * timeScale;

        // ABSOLUTE SAFETY CLAMP (Placed here to run before any 'continue')
        if (gameMode !== MODE.PARTY && gameMode !== MODE.AI_PARTY) {
            if (b.y < 0) { b.y = 1; b.dy = Math.abs(b.dy); }
            if (b.y > GRID_ROWS - 1) { b.y = GRID_ROWS - 2; b.dy = -Math.abs(b.dy); }
        }

        // Minefield Collision
        if (gameMode === MODE.MINEFIELD || gameMode === MODE.IMPOSSIBLE) {
            for (let m = mines.length - 1; m >= 0; m--) {
                let mine = mines[m];
                let dist = Math.hypot(b.x - mine.x, b.y - mine.y);
                if (dist < 2) { // Hit Mine
                    mines.splice(m, 1);
                    b.dx *= 1.2; b.dy *= 1.2; // Speed up moderately
                    SoundManager.playDrum(true);
                    // Visual explosion
                    ctx.fillStyle = 'rgba(255, 100, 0, 0.8)';
                    ctx.beginPath();
                    ctx.arc(mine.x * GRID_SIZE, mine.y * GRID_SIZE, 40, 0, Math.PI * 2);
                    ctx.fill();
                    setTimeout(spawnMine, 3000); // Respawn
                }
            }
        }

        // Tetris Collision
        if (gameMode === MODE.TETRIS || gameMode === MODE.IMPOSSIBLE) {
            for (let t = tetrisBlocks.length - 1; t >= 0; t--) {
                let tb = tetrisBlocks[t];
                if (Math.abs(b.x - tb.x) < 1 && Math.abs(b.y - tb.y) < 1) {
                    tetrisBlocks.splice(t, 1);
                    b.dy *= -1; // Simple bounce
                    SoundManager.playTone(200, 0.1);
                }
            }
        }





        // Glitch Teleport
        if ((gameMode === MODE.GLITCH || gameMode === MODE.IMPOSSIBLE) && glitchActive && Math.random() < 0.05) {
            b.x += (Math.random() - 0.5) * 6;
            b.y += (Math.random() - 0.5) * 6;
        }

        // Trace Collision
        if (gameMode === MODE.TRACE || gameMode === MODE.IMPOSSIBLE) {
            // Check if hitting ANY trail point
            for (let t = 0; t < tracePath.length; t++) {
                let tp = tracePath[t];
                if (Math.abs(b.x - tp.x) < 1 && Math.abs(b.y - tp.y) < 1 && tp.age > 200) { // Grace period
                    // Hit trail -> Bounce? or Reset?
                    b.dx *= -1;
                    b.dy *= -1;
                    SoundManager.playTone(100, 0.1);
                    tracePath.splice(t, 5); // Break loop hole
                    break;
                }
            }
        }

        // Portals
        if (gameMode === MODE.PORTAL || gameMode === MODE.IMPOSSIBLE) {
            portals.forEach(p => {
                if (Math.abs(b.x - p.x) < 2 && Math.abs(b.y - p.y) < 2 && !b.justTeleported) {
                    let dest = portals[p.link];
                    b.x = dest.x;
                    b.y = dest.y;
                    b.justTeleported = true;
                    // eject
                    if (b.x < GRID_COLS / 2) b.dx = Math.abs(b.dx); else b.dx = -Math.abs(b.dx);
                    setTimeout(() => b.justTeleported = false, 500);
                    SoundManager.playTone(600, 0.1);
                }
            });
        }

        // Pinball Bumpers
        if (gameMode === MODE.PINBALL || gameMode === MODE.IMPOSSIBLE) {
            bumpers.forEach(bump => {
                let dist = Math.sqrt((b.x - bump.x) ** 2 + (b.y - bump.y) ** 2);
                if (dist < bump.radius + 0.5) {
                    // Bounce
                    b.dx = -b.dx * 1.1; // Reduced Boost
                    b.dy = -b.dy * 1.1;
                    // Cap speed
                    if (Math.abs(b.dx) > 2.0) b.dx *= 0.9;
                    if (Math.abs(b.dy) > 2.0) b.dy *= 0.9;
                    SoundManager.playTone(1000, 0.05);
                }
            });
        }

        // Walls
        if (gameMode !== MODE.PARTY && gameMode !== MODE.AI_PARTY) {
            if (b.y <= 0) {
                b.y = 1; // Force well inside
                b.dy = Math.abs(b.dy);
                SoundManager.playTone(100, 0.05);
            }
            if (b.y >= GRID_ROWS - 1) {
                b.y = GRID_ROWS - 2; // Force well inside
                b.dy = -Math.abs(b.dy);
                SoundManager.playTone(100, 0.05);
            }
        }

        // Paddles

        let ph = getPaddleHeight(false);
        // Left Paddle Sweep/Hit Check
        let playerHit = checkRect(player.x, player.y, PADDLE_WIDTH_GRID, ph, b);
        if (!playerHit && b.dx < 0) {
            let prevX = b.x - b.dx * timeScale;
            let prevY = b.y - b.dy * timeScale;
            let minX = player.x - 1, maxX = player.x + PADDLE_WIDTH_GRID;
            let minY = player.y - 1, maxY = player.y + ph;
            let dxL = b.x - prevX || -0.001;
            let dyL = b.y - prevY || 0.001;

            let t = (maxX - prevX) / dxL;
            if (t >= 0 && t <= 1) { let iy = prevY + t * dyL; if (iy >= minY && iy <= maxY) playerHit = true; }
            if (!playerHit) { t = (minY - prevY) / dyL; if (t >= 0 && t <= 1) { let ix = prevX + t * dxL; if (ix >= minX && ix <= maxX) playerHit = true; } }
            if (!playerHit) { t = (maxY - prevY) / dyL; if (t >= 0 && t <= 1) { let ix = prevX + t * dxL; if (ix >= minX && ix <= maxX) playerHit = true; } }
        }

        if (playerHit) {
            if (gameMode === MODE.DODGEBALL) {
                // Hit Player -> AI Score
                ai.score++;
                SoundManager.playDrum(true);
                resetPositions(true);
                startRespawn(3);
                return;
            }
            if (gameMode === MODE.STICKY && !stickyBall) {
                stickyBall = { ball: b, owner: 'p1', offset: b.y - player.y };
            }

            b.x = player.x + PADDLE_WIDTH_GRID;
            SoundManager.playTone(440, 0.05);

            b.dx = Math.abs(b.dx) + speedIncrease;
            b.dy = (Math.abs(b.dy) + speedIncrease) * Math.sign(b.dy);
            if (gameMode === MODE.CURVE) {
                // Apply spin based on paddle movement
                let pVel = 0; if (keys['w']) pVel = -1; if (keys['s']) pVel = 1;
                b.spin = pVel * 2;
            }
            if (gameMode === MODE.SHAPE) {
                // Chaotic bounce
                b.dy += (Math.random() - 0.5) * 1.5;
            }
            lastHitBy = 'PLAYER';
            if (gameMode === MODE.TEAM) { teamStreak++; streakDisplay.textContent = teamStreak; }
            trySplit(b);
        }

        // CLAMP BRICK CHECK (Left)
        if (b.x < 1) {
            for (let k = bricks.length - 1; k >= 0; k--) {
                let br = bricks[k];
                // Check if this specific brick is blocking us
                if (br.x === 0 && Math.abs(b.y - br.y) < 1.0) {
                    let hitY = br.y;
                    // Shockwave: hit 3 blocks
                    bricks = bricks.filter(brk => !(brk.x === 0 && Math.abs(brk.y - hitY) <= 1.1));
                    b.x = 1;                 // CLAMP (Force out)
                    b.dx = Math.abs(b.dx);   // Bounce Right
                    SoundManager.playTone(150, 0.1);
                    break; // Handled
                }
            }
        }

        // CLAMP BRICK CHECK (Right)
        if (b.x > GRID_COLS - 2) {
            for (let k = bricks.length - 1; k >= 0; k--) {
                let br = bricks[k];
                if (br.x === GRID_COLS - 1 && Math.abs(b.y - br.y) < 1.0) {
                    let hitY = br.y;
                    bricks = bricks.filter(brk => !(brk.x === GRID_COLS - 1 && Math.abs(brk.y - hitY) <= 1.1));
                    b.x = GRID_COLS - 2;      // CLAMP (Force out)
                    b.dx = -Math.abs(b.dx);   // Bounce Left
                    SoundManager.playTone(150, 0.1);
                    break;
                }
            }
        }

        // Party Brick Check (Top)
        if ((gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) && b.y < topPaddle.y) {
            for (let k = bricks.length - 1; k >= 0; k--) {
                let br = bricks[k];
                if (Math.abs(b.y - br.y) < 1 && Math.abs(b.x - br.x) < 1) {
                    let hitX = br.x;
                    bricks = bricks.filter(brk => !(brk.y === 0 && Math.abs(brk.x - hitX) <= 1.1));
                    b.dy = Math.abs(b.dy); // Bounce Down
                    SoundManager.playTone(150, 0.1);
                    break;
                }
            }
        }

        // Party Brick Check (Bottom)
        if ((gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) && b.y > bottomPaddle.y) {
            for (let k = bricks.length - 1; k >= 0; k--) {
                let br = bricks[k];
                if (Math.abs(b.y - br.y) < 1 && Math.abs(b.x - br.x) < 1) {
                    let hitX = br.x;
                    bricks = bricks.filter(brk => !(brk.y === GRID_ROWS - 1 && Math.abs(brk.x - hitX) <= 1.1));
                    b.dy = -Math.abs(b.dy); // Bounce Up
                    SoundManager.playTone(150, 0.1);
                    break;
                }
            }
        }

        // Right Paddle Sweep/Hit Check
        let aiPh = getPaddleHeight(true);
        let aiHit = checkRect(ai.x, ai.y, PADDLE_WIDTH_GRID, aiPh, b);
        if (!aiHit && b.dx > 0) {
            let prevX = b.x - b.dx * timeScale;
            let prevY = b.y - b.dy * timeScale;
            let minX = ai.x - 1, maxX = ai.x + PADDLE_WIDTH_GRID;
            let minY = ai.y - 1, maxY = ai.y + aiPh;
            let dxL = b.x - prevX || 0.001;
            let dyL = b.y - prevY || 0.001;

            let t = (minX - prevX) / dxL;
            if (t >= 0 && t <= 1) { let iy = prevY + t * dyL; if (iy >= minY && iy <= maxY) aiHit = true; }
            if (!aiHit) { t = (minY - prevY) / dyL; if (t >= 0 && t <= 1) { let ix = prevX + t * dxL; if (ix >= minX && ix <= maxX) aiHit = true; } }
            if (!aiHit) { t = (maxY - prevY) / dyL; if (t >= 0 && t <= 1) { let ix = prevX + t * dxL; if (ix >= minX && ix <= maxX) aiHit = true; } }
        }

        if (aiHit) {
            if (gameMode === MODE.DODGEBALL) {
                // Hit AI -> Player Score
                player.score++;
                SoundManager.playDrum(true);
                resetPositions(true);
                startRespawn(3);
                return;
            }
            if (gameMode === MODE.STICKY && !stickyBall) {
                stickyBall = { ball: b, owner: 'ai', offset: b.y - ai.y };
            }

            b.x = ai.x - 1;
            SoundManager.playTone(440, 0.05);

            b.dx = -(Math.abs(b.dx) + speedIncrease);
            b.dy = (Math.abs(b.dy) + speedIncrease) * Math.sign(b.dy);
            if (gameMode === MODE.CURVE) {
                let pVel = 0; if (keys['ArrowUp']) pVel = -1; if (keys['ArrowDown']) pVel = 1;
                b.spin = pVel * 2;
            }
            lastHitBy = 'AI';
            if (gameMode === MODE.TEAM) { teamStreak++; streakDisplay.textContent = teamStreak; }
            trySplit(b);
        }
        // Top/Bottom

        if (gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) {
            let topHit = checkRect(topPaddle.x, topPaddle.y, PADDLE_WIDTH_HORIZ, PADDLE_HEIGHT_HORIZ, b);
            if (!topHit && b.dy < 0) {
                let prevX = b.x - b.dx * timeScale;
                let prevY = b.y - b.dy * timeScale;
                let minX = topPaddle.x - 1, maxX = topPaddle.x + PADDLE_WIDTH_HORIZ;
                let minY = topPaddle.y - 1, maxY = topPaddle.y + PADDLE_HEIGHT_HORIZ;
                let dxL = b.x - prevX || 0.001;
                let dyL = b.y - prevY || -0.001;

                let t = (maxY - prevY) / dyL;
                if (t >= 0 && t <= 1) { let ix = prevX + t * dxL; if (ix >= minX && ix <= maxX) topHit = true; }
                if (!topHit) { t = (minX - prevX) / dxL; if (t >= 0 && t <= 1) { let iy = prevY + t * dyL; if (iy >= minY && iy <= maxY) topHit = true; } }
                if (!topHit) { t = (maxX - prevX) / dxL; if (t >= 0 && t <= 1) { let iy = prevY + t * dyL; if (iy >= minY && iy <= maxY) topHit = true; } }
            }
            if (topHit) {
                b.y = topPaddle.y + PADDLE_HEIGHT_HORIZ;
                SoundManager.playTone(440, 0.05);
                b.dy = Math.abs(b.dy) + speedIncrease;
                lastHitBy = 'TOP';
            }

            let botHit = checkRect(bottomPaddle.x, bottomPaddle.y, PADDLE_WIDTH_HORIZ, PADDLE_HEIGHT_HORIZ, b);
            if (!botHit && b.dy > 0) {
                let prevX = b.x - b.dx * timeScale;
                let prevY = b.y - b.dy * timeScale;
                let minX = bottomPaddle.x - 1, maxX = bottomPaddle.x + PADDLE_WIDTH_HORIZ;
                let minY = bottomPaddle.y - 1, maxY = bottomPaddle.y + PADDLE_HEIGHT_HORIZ;
                let dxL = b.x - prevX || 0.001;
                let dyL = b.y - prevY || 0.001;

                let t = (minY - prevY) / dyL;
                if (t >= 0 && t <= 1) { let ix = prevX + t * dxL; if (ix >= minX && ix <= maxX) botHit = true; }
                if (!botHit) { t = (minX - prevX) / dxL; if (t >= 0 && t <= 1) { let iy = prevY + t * dyL; if (iy >= minY && iy <= maxY) botHit = true; } }
                if (!botHit) { t = (maxX - prevX) / dxL; if (t >= 0 && t <= 1) { let iy = prevY + t * dyL; if (iy >= minY && iy <= maxY) botHit = true; } }
            }
            if (botHit) {
                b.y = bottomPaddle.y - 1;
                SoundManager.playTone(440, 0.05);
                b.dy = -(Math.abs(b.dy) + speedIncrease);
                lastHitBy = 'BOTTOM';
            }
        }

        // PowerUps
        if (gameMode === MODE.TEAM && powerUp) {
            if (checkRect(powerUp.x - 1, powerUp.y - 1, 3, 3, b)) {
                activatePowerUp(powerUp.type);
                powerUp = null;
                SoundManager.playPowerUpSound();
                setTimeout(spawnPowerUp, 5000);
            }
        }



        // Scoring
        let remove = false;
        if (b.x < 0) {
            if (gameMode === MODE.TEAM) {
                b.x = 1; // Force inside
                b.dx = Math.abs(b.dx); // Bounce Right
                teamStreak = 0;
                streakDisplay.textContent = "0";
                SoundManager.playTone(150, 0.2);
                remove = false;
            } else if (gameMode !== MODE.PARTY && gameMode !== MODE.AI_PARTY) {
                // Easy Mode: If bricks remain, logic usually handled above, but if it pass bricks, point AI
                ai.score++;
                remove = true;
            }
            else { remove = true; }
        } else if (b.x >= GRID_COLS) {
            if (gameMode === MODE.TEAM) {
                b.x = GRID_COLS - 2; // Force inside
                b.dx = -Math.abs(b.dx); // Bounce Left
                teamStreak = 0;
                streakDisplay.textContent = "0";
                SoundManager.playTone(150, 0.2);
                remove = false;
            } else if (gameMode !== MODE.PARTY && gameMode !== MODE.AI_PARTY) {
                player.score++;
                remove = true;
            }
            else { remove = true; }
        } else if ((gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) && (b.y < 0 || b.y >= GRID_ROWS)) {
            if (lastHitBy === 'PLAYER') player.score++;
            else if (lastHitBy === 'AI') ai.score++;
            else if (lastHitBy === 'TOP') topPaddle.score++;
            else if (lastHitBy === 'BOTTOM') bottomPaddle.score++;
            remove = true;
        }

        if (remove) {

            balls.splice(i, 1);
            updateScoreBoard();
            checkWinCondition();
            if (currentState !== STATE.GAMEOVER && balls.length === 0) {
                resetPositions(true); // Prepare frozen balls in center
                if (gameMode === MODE.SPLIT) startRespawn(2);
                else startRespawn(3);
            }
            // Multiball Chaos Logic: Respawn immediately if < 3
            // Multiball Chaos Logic: Individual respawns removed to follow universal countdown rules

        }





        // Ensure Multiball always has balls
        /*
        if (gameMode === MODE.MULTI_CHAOS && balls.length < 3 && currentState === STATE.PLAYING) {
            multiChaosSpawnTimer++;
            if (multiChaosSpawnTimer > 50) { // Safety spawn
                balls.push(createBall(GRID_COLS / 2, GRID_ROWS / 2, 1, 1));
                multiChaosSpawnTimer = 0;
            }
        }
        */



        // Inverted Mode Logic Loop
        if ((gameMode === MODE.INVERTED || gameMode === MODE.IMPOSSIBLE) && Date.now() - lastInvertTime > 10000) {
            lastInvertTime = Date.now();
            invertedControls = !invertedControls;
            showInvertWarning = true;
            SoundManager.playInvertAlert();
            setTimeout(() => showInvertWarning = false, 2000);
        }

        // PowerUp Expiry
        if (activePowerUp && Date.now() > activePowerUp.endTime) activePowerUp = null;







    }

}

function trySplit(parentBall) {
    if ((gameMode === MODE.SPLIT || gameMode === MODE.IMPOSSIBLE) && balls.length < 20 && Math.random() < 0.2) {
        balls.push(createBall(parentBall.x, parentBall.y, -parentBall.dx, -parentBall.dy + (Math.random() - 0.5)));
        SoundManager.playPowerUpSound();
        streakDisplay.classList.remove('hidden');
        streakDisplay.textContent = "SPLIT!";
        setTimeout(() => streakDisplay.classList.add('hidden'), 500);
    }
}

function draw() {
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (gameMode === MODE.GRAVITY || gameMode === MODE.IMPOSSIBLE) {
        ctx.fillStyle = gameMode === MODE.IMPOSSIBLE ? 'rgba(255, 0, 0, 0.2)' : 'rgba(75, 0, 130, 0.3)';
        ctx.beginPath(); ctx.arc(canvas.width / 2, canvas.height / 2, 40, 0, Math.PI * 2); ctx.fill();
    }
    if ((gameMode === MODE.INVERTED || gameMode === MODE.IMPOSSIBLE) && showInvertWarning) {
        ctx.fillStyle = 'red'; ctx.font = '100px Arial'; ctx.fillText('!', canvas.width / 2 - 20, canvas.height / 2 + 30);
    }
    if (gameMode === MODE.WIND || gameMode === MODE.IMPOSSIBLE) {
        ctx.strokeStyle = 'rgba(200, 200, 255, 0.3)';
        windParticles.forEach(p => {
            p.x += p.speed * windSpeed * 20;
            if (p.x > canvas.width) p.x = 0; if (p.x < 0) p.x = canvas.width;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len, p.y); ctx.stroke();
        });
    }

    if (currentState !== STATE.GAMEOVER) {
        const drawRect = (x, y, w, h, c) => {
            ctx.fillStyle = c; ctx.shadowBlur = 10; ctx.shadowColor = c;
            ctx.fillRect(x * GRID_SIZE, y * GRID_SIZE, w * GRID_SIZE - 2, h * GRID_SIZE - 2);
            ctx.shadowBlur = 0;
        };

        drawRect(player.x, player.y, PADDLE_WIDTH_GRID, getPaddleHeight(false), player.color);
        drawRect(ai.x, ai.y, PADDLE_WIDTH_GRID, getPaddleHeight(true), ai.color);
        if (gameMode === MODE.PARTY || gameMode === MODE.AI_PARTY) {
            drawRect(topPaddle.x, topPaddle.y, PADDLE_WIDTH_HORIZ, PADDLE_HEIGHT_HORIZ, topPaddle.color);
            drawRect(bottomPaddle.x, bottomPaddle.y, PADDLE_WIDTH_HORIZ, PADDLE_HEIGHT_HORIZ, bottomPaddle.color);
        }

        balls.forEach(b => {
            if (gameMode === MODE.SHAPE) {
                // Draw Hexagon
                ctx.fillStyle = b.color;
                ctx.beginPath();
                let size = 0.6 * GRID_SIZE;
                let cx = b.x * GRID_SIZE + GRID_SIZE / 2;
                let cy = b.y * GRID_SIZE + GRID_SIZE / 2;
                for (let i = 0; i < 6; i++) {
                    let angle = (i * 2 * Math.PI / 6);
                    ctx.lineTo(cx + size * Math.cos(angle), cy + size * Math.sin(angle));
                }
                ctx.closePath();
                ctx.fill();
            } else {
                drawRect(b.x, b.y, 1, 1, b.color)
            }
        });

        if (gameMode === MODE.TEAM && powerUp) {
            let c = '#fff';
            if (powerUp.type === POWERUP_TYPES.BIG_PADDLE) c = '#00ff00';
            else if (powerUp.type === POWERUP_TYPES.SLOW_BALL) c = '#ffaa00';
            else if (powerUp.type === POWERUP_TYPES.TINY_PADDLE) c = '#ff00ff';
            else if (powerUp.type === POWERUP_TYPES.CHAOS_BALL) c = '#00ffff';
            drawRect(powerUp.x, powerUp.y, 3, 3, c);
        }

        // Draw Portals
        if (gameMode === MODE.PORTAL || gameMode === MODE.IMPOSSIBLE) {
            portals.forEach(p => {
                ctx.fillStyle = p.color;
                ctx.beginPath(); ctx.arc(p.x * GRID_SIZE, p.y * GRID_SIZE, 15, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fff'; ctx.stroke();
            });
        }

        // Draw Bumpers
        if (gameMode === MODE.PINBALL || gameMode === MODE.IMPOSSIBLE) {
            bumpers.forEach(b => {
                ctx.fillStyle = b.color;
                ctx.beginPath(); ctx.arc(b.x * GRID_SIZE, b.y * GRID_SIZE, b.radius * GRID_SIZE, 0, Math.PI * 2); ctx.fill();
            });
        }

        // Draw Lasers (Beam Style)
        if (gameMode === MODE.LASER || gameMode === MODE.IMPOSSIBLE) {
            lasers.forEach(l => {
                ctx.fillStyle = l.color;
                // Draw beam from wall to current head
                if (l.owner === 'p1') {
                    // From Left Wall (0) to Arrow Head (l.x)
                    const width = Math.max(0, l.x * GRID_SIZE);
                    ctx.fillRect(0, l.y * GRID_SIZE + (GRID_SIZE / 2) - 2, width, 4);
                } else {
                    // From Arrow Head (l.x) to Right Wall (GRID_COLS)
                    const startX = l.x * GRID_SIZE;
                    const width = (GRID_COLS * GRID_SIZE) - startX;
                    ctx.fillRect(startX, l.y * GRID_SIZE + (GRID_SIZE / 2) - 2, width, 4);
                }
            });
        }

        // Draw Mines
        if (gameMode === MODE.MINEFIELD || gameMode === MODE.IMPOSSIBLE) {
            mines.forEach(m => {
                ctx.fillStyle = 'red';
                ctx.beginPath();
                ctx.arc(m.x * GRID_SIZE, m.y * GRID_SIZE, GRID_SIZE, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        // Draw Tetris
        if (gameMode === MODE.TETRIS || gameMode === MODE.IMPOSSIBLE) {
            tetrisBlocks.forEach(b => drawRect(b.x, b.y, 2, 2, b.color));
        }
        // Draw Zombie Balls
        if (gameMode === MODE.ZOMBIE || gameMode === MODE.IMPOSSIBLE) {
            zombieBalls.forEach(b => {
                ctx.fillStyle = b.color;
                ctx.beginPath();
                ctx.arc(b.x * GRID_SIZE, b.y * GRID_SIZE, GRID_SIZE / 2, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // Draw Glitch
        if (gameMode === MODE.GLITCH || gameMode === MODE.IMPOSSIBLE) {
            glitchTimer++;
            if (glitchTimer > 180) { // 3 seconds
                glitchActive = true;
                if (glitchTimer > 480) glitchTimer = 0; // 5s total cycle
            } else { glitchActive = false; }

            if (glitchActive) {
                ctx.fillStyle = gameMode === MODE.IMPOSSIBLE ? `rgba(255, 0, 0, 0.4)` : `rgba(${Math.random() * 255},${Math.random() * 255},${Math.random() * 255}, 0.2)`;
                ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 100, 10);

                // Screen Shake Effect for Impossible Mode
                if (gameMode === MODE.IMPOSSIBLE && Math.random() < 0.2) {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                }
            }
        }
        // Draw Trace
        if (gameMode === MODE.TRACE || gameMode === MODE.IMPOSSIBLE) {
            tracePath.forEach(p => {
                ctx.fillStyle = p.color;
                ctx.globalAlpha = 1 - (p.age / 2000);
                ctx.fillRect(p.x * GRID_SIZE, p.y * GRID_SIZE, GRID_SIZE, GRID_SIZE);
                ctx.globalAlpha = 1.0;
            });
        }

        // Draw Bricks (All Modes)
        bricks.forEach(br => {
            drawRect(br.x, br.y, 1, 1, br.color);
        });
    }
    // Center Line
    ctx.fillStyle = '#222';
    for (let i = 0; i < GRID_ROWS; i += 2) ctx.fillRect(canvas.width / 2 - 1, i * GRID_SIZE, 2, GRID_SIZE);
}

function loop(ts) {
    if (!lastTime) lastTime = ts;
    const dt = ts - lastTime;
    lastTime = ts;
    accumulator += dt;
    while (accumulator > GAME_SPEED_MS) {
        try { update(); } catch (e) { alert(e); console.error(e); }
        accumulator -= GAME_SPEED_MS;
    }
    draw();
    requestAnimationFrame(loop);
}

// Load
const paddleImg = new Image();
paddleImg.src = 'fist.png';
paddleImg.onload = () => { resize(); requestAnimationFrame(loop); };
// Fallback if image fails or takes too long (game logic doesnt strictly need it for these rects)
setTimeout(() => { if (!lastTime) { resize(); requestAnimationFrame(loop); } }, 500);



