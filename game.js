(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI elements
  const hudPhaseBadge = document.getElementById("hud-phase-badge");
  const hudCheckpoints = document.getElementById("hud-checkpoints");
  const hudTime = document.getElementById("hud-time");
  const hudRespawns = document.getElementById("hud-respawns");
  const hudCollectorWrap = document.getElementById("hud-collector-wrap");
  const hudCollector = document.getElementById("hud-collector");
  const hudPolarityWrap = document.getElementById("hud-polarity-wrap");
  const hudPolarity = document.getElementById("hud-polarity");
  const btnPhase = document.getElementById("btn-phase");
  const btnMute = document.getElementById("btn-mute");
  const btnCheckpoint = document.getElementById("btn-checkpoint");
  const btnRestart = document.getElementById("btn-restart");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnNextPhase = document.getElementById("btn-next-phase");
  const overlayComplete = document.getElementById("overlay-complete");
  const completeTitle = document.getElementById("complete-title");
  const completeSubtitle = document.getElementById("complete-subtitle");
  const sumTime = document.getElementById("sum-time");
  const sumCheckpoints = document.getElementById("sum-checkpoints");
  const sumRespawns = document.getElementById("sum-respawns");
  const toastEl = document.getElementById("toast");
  const envLabel = document.getElementById("env-label");

  const VIEW_W = 1280;
  const VIEW_H = 720;
  const WORLD_W = 3600;
  const WORLD_H = 820;

  // Physics constants
  const GRAVITY = 1950;
  const MOVE_SPEED = 320;
  const GROUND_ACCEL = 2600;
  const AIR_ACCEL = 1800;
  const GROUND_FRICTION = 2400;
  const AIR_FRICTION = 500;
  const JUMP_VELOCITY = -670;
  const JUMP_CUT_MULT = 0.5;
  const COYOTE_TIME = 0.12;
  const JUMP_BUFFER_TIME = 0.12;
  const MAX_FALL_SPEED = 980;

  // Sound synthesis (Web Audio API, no external files)
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => { });
    }
  }

  function playTone(freq, endFreq, duration, type = "sine", volume = 0.12) {
    if (muted) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function sfxJump() {
    playTone(230, 460, 0.13, "triangle", 0.1);
  }
  function sfxLand() {
    playTone(120, 55, 0.08, "sine", 0.08);
  }
  function sfxCheckpoint() {
    playTone(523.25, 523.25, 0.14, "triangle", 0.12);
    setTimeout(() => playTone(659.25, 659.25, 0.16, "triangle", 0.12), 70);
    setTimeout(() => playTone(783.99, 1046.5, 0.28, "sine", 0.11), 150);
  }
  function sfxHurt() {
    playTone(210, 75, 0.22, "sawtooth", 0.09);
  }
  function sfxComplete() {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      setTimeout(() => playTone(f, f * 1.02, 0.35, "triangle", 0.11), i * 110);
    });
  }

  // Toast helper
  let toastTimer = null;
  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1900);
  }

  // Input state
  const keys = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressed: false,
    rotLeft: false,
    rotRight: false,
  };

  function handleKeyDown(e) {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      e.preventDefault();
    }
    ensureAudio();

    if (code === "KeyA" || code === "ArrowLeft") keys.left = true;
    if (code === "KeyD" || code === "ArrowRight") keys.right = true;
    if (code === "KeyQ") keys.rotLeft = true;
    if (code === "KeyE") keys.rotRight = true;
    if (code === "KeyW" || code === "ArrowUp" || code === "Space") {
      if (!keys.jumpHeld) {
        keys.jumpPressed = true;
      }
      keys.jumpHeld = true;
    }
    if (code === "KeyR" && !e.repeat) {
      respawnAtCheckpoint(false);
    }
  }

  function handleKeyUp(e) {
    const code = e.code;
    if (code === "KeyA" || code === "ArrowLeft") keys.left = false;
    if (code === "KeyD" || code === "ArrowRight") keys.right = false;
    if (code === "KeyQ") keys.rotLeft = false;
    if (code === "KeyE") keys.rotRight = false;
    if (code === "KeyW" || code === "ArrowUp" || code === "Space") {
      keys.jumpHeld = false;
      if (player.vy < -120) {
        player.vy *= JUMP_CUT_MULT;
      }
    }
  }

  window.addEventListener("keydown", handleKeyDown, { passive: false });
  window.addEventListener("keyup", handleKeyUp);

  // Active phase data
  let currentPhase = 1;
  let platforms = [];
  let obstacles = [];
  let hazards = [];
  let pendulums = [];
  let initialCheckpoints = [];
  let checkpoints = [];
  let goal = { x: 3440, y: 340, w: 84, h: 130, locked: false };
  let bgPots = [];
  let mirrors = [];
  let sunTargets = [];
  let pathwayGates = [];
  let polarityBlocks = [];
  let polarityBridges = [];
  let dynamicSunActive = false;
  let sunDir = { x: 0, y: 1, label: "MIDDAY" };
  let activeWorldW = WORLD_W;

  const PHASE_1 = {
    worldW: 3600,
    envLabel: "Ancient Pottery Workshop · Sunlit Kiln Wing",
    badge: "LVL 1 · PHASE 1",
    startSpawn: { x: 140, y: 500 },
    platforms: [
      { x: 0, y: 580, w: 520, h: 240, style: "stone" },
      { x: 600, y: 540, w: 170, h: 44, style: "slab" },
      { x: 840, y: 490, w: 170, h: 44, style: "slab" },
      { x: 1080, y: 520, w: 380, h: 300, style: "stone" },
      { x: 1210, y: 390, w: 150, h: 32, style: "wood" },
      { x: 1540, y: 560, w: 290, h: 260, style: "stone" },
      { x: 1900, y: 490, w: 210, h: 44, style: "slab" },
      { x: 2180, y: 530, w: 360, h: 290, style: "stone" },
      { x: 2620, y: 460, w: 150, h: 38, style: "slab" },
      { x: 2840, y: 410, w: 150, h: 38, style: "slab" },
      { x: 3060, y: 470, w: 190, h: 350, style: "stone" },
      { x: 3250, y: 470, w: 350, h: 350, style: "stone" },
    ],
    obstacles: [
      { x: 330, y: 536, w: 46, h: 44, kind: "crate" },
      { x: 1585, y: 516, w: 44, h: 44, kind: "crate" },
      { x: 1710, y: 500, w: 48, h: 60, kind: "amphora" },
      { x: 2300, y: 486, w: 46, h: 44, kind: "crate" },
      { x: 2440, y: 486, w: 46, h: 44, kind: "crate" },
    ],
    hazards: [
      { x: 520, y: 690, w: 560, h: 130, kind: "embers" },
      { x: 1460, y: 690, w: 80, h: 130, kind: "embers" },
      { x: 1830, y: 690, w: 350, h: 130, kind: "embers" },
      { x: 2540, y: 690, w: 520, h: 130, kind: "embers" },
      { x: 1645, y: 540, w: 52, h: 20, kind: "shards" },
      { x: 2365, y: 510, w: 56, h: 20, kind: "shards" },
    ],
    pendulums: [
      { anchorX: 1995, anchorY: 160, length: 240, angle: 0, speed: 1.9, maxAngle: 0.62, radius: 22 },
      { anchorX: 2770, anchorY: 120, length: 225, angle: 0.5, speed: 2.2, maxAngle: 0.68, radius: 22 },
    ],
    checkpoints: [
      { id: 1, x: 1185, y: 520, activated: false, pulse: 0 },
      { id: 2, x: 2245, y: 530, activated: false, pulse: 0 },
      { id: 3, x: 3120, y: 470, activated: false, pulse: 0 },
    ],
    goal: { x: 3440, y: 340, w: 84, h: 130, locked: false },
    bgPots: [
      { x: 120, y: 580, s: 1.0, c: "#b55232" },
      { x: 250, y: 580, s: 0.78, c: "#c97442" },
      { x: 1340, y: 520, s: 1.05, c: "#9d4b31" },
      { x: 1390, y: 520, s: 0.7, c: "#4ca39c" },
      { x: 2495, y: 530, s: 0.9, c: "#b9643d" },
      { x: 3320, y: 470, s: 1.1, c: "#a95031" },
    ],
    mirrors: [],
    sunTargets: [],
  };

  // Phase 2 — Sunlit Mirror Hall (Rotatable Heliostat Mirror + Solar Target)
  const PHASE_2 = {
    worldW: 2100,
    envLabel: "Ancient Pottery Workshop · Sunlit Mirror Hall",
    badge: "LVL 1 · PHASE 2",
    startSpawn: { x: 120, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 720, h: 260, style: "stone" },
      { x: 800, y: 520, w: 220, h: 40, style: "slab" },
      { x: 1090, y: 490, w: 500, h: 330, style: "stone" },
      { x: 1650, y: 490, w: 450, h: 330, style: "stone" },
      // Elevated target terrace
      { x: 1210, y: 310, w: 220, h: 34, style: "wood" },
    ],
    obstacles: [
      { x: 260, y: 516, w: 44, h: 44, kind: "crate" },
      { x: 1500, y: 446, w: 46, h: 44, kind: "amphora" },
    ],
    hazards: [
      { x: 720, y: 690, w: 370, h: 130, kind: "embers" },
      { x: 1590, y: 690, w: 60, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1140, y: 490, activated: false, pulse: 0 },
    ],
    goal: { x: 1890, y: 360, w: 84, h: 130, locked: true },
    bgPots: [
      { x: 90, y: 560, s: 1.0, c: "#b55232" },
      { x: 640, y: 560, s: 0.85, c: "#4ca39c" },
      { x: 1740, y: 490, s: 1.0, c: "#a95031" },
    ],
    // Mirror mounted on pedestal; skylight beam shines straight down from y=0
    mirrors: [
      {
        id: 1,
        x: 520,
        y: 465,
        baseY: 560,
        // Normal angle in radians (starts pointing slightly too steep, rotate with Q/E to hit target)
        angle: -Math.PI * 0.68,
        length: 78,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 1320,
        y: 262,
        r: 28,
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [],
  };

  // Phase 3 — Activate the First Collector (Energy Collector + Unlocking Pathway Gate)
  const PHASE_3 = {
    worldW: 2450,
    envLabel: "Ancient Pottery Workshop · Collector Atrium",
    badge: "LVL 1 · PHASE 3",
    startSpawn: { x: 110, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 760, h: 260, style: "stone" },
      { x: 830, y: 520, w: 200, h: 40, style: "slab" },
      { x: 1090, y: 520, w: 560, h: 300, style: "stone" },
      // Elevated alcove hosting the First Energy Collector
      { x: 1180, y: 340, w: 240, h: 34, style: "wood" },
      // Unlocked inner pathway after the stone seal gate
      { x: 1710, y: 520, w: 740, h: 300, style: "stone" },
      // Ceiling lip above the stone seal gate
      { x: 1580, y: 0, w: 68, h: 290, style: "stone" },
    ],
    obstacles: [
      { x: 250, y: 516, w: 46, h: 44, kind: "crate" },
      { x: 1470, y: 476, w: 46, h: 44, kind: "amphora" },
    ],
    hazards: [
      { x: 760, y: 690, w: 330, h: 130, kind: "embers" },
      { x: 1650, y: 690, w: 60, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1140, y: 520, activated: false, pulse: 0 },
    ],
    goal: { x: 2260, y: 390, w: 84, h: 130, locked: false },
    bgPots: [
      { x: 95, y: 560, s: 1.0, c: "#b55232" },
      { x: 680, y: 560, s: 0.85, c: "#4ca39c" },
      { x: 1860, y: 520, s: 1.05, c: "#c97442" },
      { x: 2150, y: 520, s: 0.9, c: "#4ca39c" },
    ],
    mirrors: [
      {
        id: 1,
        x: 490,
        y: 465,
        baseY: 560,
        angle: -Math.PI * 0.72,
        length: 80,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 1300,
        y: 288,
        r: 32,
        isCollector: true,
        label: "FIRST COLLECTOR",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [
      {
        x: 1588,
        y: 290,
        baseY: 290,
        w: 52,
        h: 230,
        open: false,
        openProgress: 0,
      },
    ],
    polarityBlocks: [],
    polarityBridges: [],
  };

  // Phase 4 — Discover Polarity Blocks (Red + and Blue - movable blocks that connect)
  const PHASE_4 = {
    worldW: 2250,
    envLabel: "Ancient Pottery Workshop · Polarity Kiln Chamber",
    badge: "LVL 1 · PHASE 4",
    startSpawn: { x: 110, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 690, h: 260, style: "stone" },
      // Gap between 690 and 970 bridged when red (+) and blue (-) blocks connect!
      { x: 970, y: 560, w: 540, h: 260, style: "stone" },
      { x: 1580, y: 520, w: 670, h: 300, style: "stone" },
    ],
    obstacles: [
      { x: 240, y: 516, w: 46, h: 44, kind: "crate" },
    ],
    hazards: [
      { x: 690, y: 690, w: 280, h: 130, kind: "embers" },
      { x: 1510, y: 690, w: 70, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1030, y: 560, activated: false, pulse: 0 },
    ],
    goal: { x: 2040, y: 390, w: 84, h: 130, locked: false },
    bgPots: [
      { x: 90, y: 560, s: 1.0, c: "#b55232" },
      { x: 1460, y: 560, s: 0.9, c: "#4ca39c" },
      { x: 1920, y: 520, s: 1.05, c: "#c97442" },
    ],
    mirrors: [],
    sunTargets: [],
    pathwayGates: [],
    // Pushable red (+) and blue (-) polarity blocks
    polarityBlocks: [
      { id: "r1", x: 380, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "+", connected: false },
      { id: "b1", x: 560, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "-", connected: false },
    ],
    // Stable bridge platform created when opposite polarity blocks connect
    polarityBridges: [
      { x: 690, y: 548, w: 280, h: 28, active: false },
    ],
  };

  // Phase 5 — First Kiln Activation (Polarity Bridge + Mirror Alignment + Sunlight Collector)
  const PHASE_5 = {
    worldW: 2650,
    envLabel: "Ancient Pottery Workshop · Grand First Kiln",
    badge: "LVL 1 · PHASE 5",
    startSpawn: { x: 100, y: 490 },
    platforms: [
      // Entry terrace with pushable polarity blocks
      { x: 0, y: 560, w: 680, h: 260, style: "stone" },
      // Gap 680..940 bridged by connecting red (+) and blue (-) blocks
      { x: 940, y: 560, w: 720, h: 260, style: "stone" },
      // Elevated shelf holding the Kiln Energy Collector
      { x: 1350, y: 340, w: 240, h: 34, style: "wood" },
      // Ceiling lip above the stone seal gate
      { x: 1680, y: 0, w: 68, h: 300, style: "stone" },
      // Final Grand Kiln terrace
      { x: 1740, y: 520, w: 910, h: 300, style: "stone" },
    ],
    obstacles: [
      { x: 200, y: 516, w: 46, h: 44, kind: "crate" },
      { x: 1920, y: 476, w: 46, h: 44, kind: "amphora" },
    ],
    hazards: [
      { x: 680, y: 690, w: 260, h: 130, kind: "embers" },
      { x: 1660, y: 690, w: 80, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1000, y: 560, activated: false, pulse: 0 },
    ],
    goal: { x: 2440, y: 390, w: 84, h: 130, locked: true },
    bgPots: [
      { x: 80, y: 560, s: 1.0, c: "#b55232" },
      { x: 1070, y: 560, s: 0.9, c: "#4ca39c" },
      { x: 2180, y: 520, s: 1.15, c: "#c97442" },
      { x: 2260, y: 520, s: 0.85, c: "#4ca39c" },
    ],
    mirrors: [
      {
        id: 1,
        x: 1180,
        y: 465,
        baseY: 560,
        angle: -Math.PI * 0.76,
        length: 80,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 1470,
        y: 288,
        r: 32,
        isCollector: true,
        label: "KILN COLLECTOR",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [
      {
        x: 1688,
        y: 300,
        baseY: 300,
        w: 52,
        h: 220,
        open: false,
        openProgress: 0,
      },
    ],
    polarityBlocks: [
      { id: "r5", x: 340, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "+", connected: false },
      { id: "b5", x: 520, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "-", connected: false },
    ],
    polarityBridges: [
      { x: 680, y: 548, w: 260, h: 28, active: false },
    ],
  };

  // LVL 2 Phase 1 — Multiple Mirror Mounts (Sequential 2-mirror reflection)
  const LVL2_PHASE_1 = {
    worldW: 2300,
    envLabel: "Upper Sun Observatory · Twin Mirror Gallery",
    badge: "LVL 2 · PHASE 1",
    startSpawn: { x: 100, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 1120, h: 260, style: "stone" },
      // Mid-air stone bridge to exit terrace
      { x: 1190, y: 520, w: 240, h: 40, style: "slab" },
      { x: 1500, y: 500, w: 800, h: 320, style: "stone" },
      // Elevated shelf for Mirror 2
      { x: 860, y: 310, w: 200, h: 34, style: "wood" },
      // Elevated shelf for the final Solar Target
      { x: 1560, y: 360, w: 200, h: 34, style: "wood" },
    ],
    obstacles: [
      { x: 220, y: 516, w: 46, h: 44, kind: "crate" },
    ],
    hazards: [
      { x: 1120, y: 690, w: 380, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1540, y: 500, activated: false, pulse: 0 },
    ],
    goal: { x: 2080, y: 370, w: 84, h: 130, locked: true },
    bgPots: [
      { x: 80, y: 560, s: 1.0, c: "#4ca39c" },
      { x: 1900, y: 500, s: 1.05, c: "#c97442" },
    ],
    // Mirror 1 receives vertical skylight; Mirror 2 receives Mirror 1's reflected beam!
    mirrors: [
      {
        id: 1,
        x: 420,
        y: 465,
        baseY: 560,
        angle: -Math.PI * 0.72,
        length: 80,
        hasSkylight: true,
        beamHit: null,
        near: false,
      },
      {
        id: 2,
        x: 960,
        y: 230,
        baseY: 310,
        angle: -Math.PI * 0.25,
        length: 80,
        hasSkylight: false,
        incomingDir: null,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 1660,
        y: 308,
        r: 30,
        isCollector: true,
        label: "OBSERVATORY TARGET",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [],
    polarityBlocks: [],
    polarityBridges: [],
  };

  // LVL 2 Phase 2 — Blocked Sunlight (Stone pillars block direct beam; route over them)
  const LVL2_PHASE_2 = {
    worldW: 2450,
    envLabel: "Upper Sun Observatory · Pillar Courtyard",
    badge: "LVL 2 · PHASE 2",
    startSpawn: { x: 100, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 1280, h: 260, style: "stone" },
      // Tall stone pillar blocking direct sunlight between Mirror 1 and Target
      { x: 760, y: 310, w: 72, h: 250, style: "stone" },
      // Second stone pillar forcing a high arc down to the target
      { x: 1420, y: 200, w: 72, h: 200, style: "stone" },
      // Stepping slab across ember pit
      { x: 1350, y: 520, w: 220, h: 40, style: "slab" },
      // Exit terrace
      { x: 1640, y: 500, w: 810, h: 320, style: "stone" },
      // High wooden balcony for Mirror 2 (above pillar 1)
      { x: 960, y: 230, w: 220, h: 34, style: "wood" },
      // Elevated shelf for the Target
      { x: 1680, y: 410, w: 190, h: 34, style: "wood" },
    ],
    obstacles: [
      { x: 240, y: 516, w: 46, h: 44, kind: "crate" },
      { x: 1940, y: 456, w: 46, h: 44, kind: "amphora" },
    ],
    hazards: [
      { x: 1280, y: 690, w: 360, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1680, y: 500, activated: false, pulse: 0 },
    ],
    goal: { x: 2240, y: 370, w: 84, h: 130, locked: true },
    bgPots: [
      { x: 80, y: 560, s: 1.0, c: "#b55232" },
      { x: 640, y: 560, s: 0.85, c: "#4ca39c" },
      { x: 2090, y: 500, s: 1.05, c: "#c97442" },
    ],
    mirrors: [
      {
        id: 1,
        x: 420,
        y: 465,
        baseY: 560,
        // Initially aims straight into the blocking stone pillar
        angle: -Math.PI * 0.75,
        length: 80,
        hasSkylight: true,
        beamHit: null,
        near: false,
      },
      {
        id: 2,
        x: 1070,
        y: 160,
        baseY: 230,
        angle: -Math.PI * 0.18,
        length: 80,
        hasSkylight: false,
        incomingDir: null,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 1775,
        y: 358,
        r: 30,
        isCollector: true,
        label: "SUN TARGET",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [],
    polarityBlocks: [],
    polarityBridges: [],
  };

  // LVL 2 Phase 3 — Twin Collectors (Two independent sunlight collectors & separate paths)
  const LVL2_PHASE_3 = {
    worldW: 2550,
    envLabel: "Upper Sun Observatory · Twin Collector Sanctum",
    badge: "LVL 2 · PHASE 3",
    startSpawn: { x: 100, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 1180, h: 260, style: "stone" },
      // Elevated shelf for Collector A (left zone)
      { x: 760, y: 310, w: 200, h: 34, style: "wood" },
      // Stepping slab across ember pit
      { x: 1250, y: 520, w: 200, h: 40, style: "slab" },
      // Second terrace with Mirror 2 & Collector B (right zone)
      { x: 1520, y: 500, w: 1030, h: 320, style: "stone" },
      // Low stone pillar in the right zone for extra reflection challenge
      { x: 1860, y: 390, w: 56, h: 110, style: "stone" },
      { x: 1960, y: 310, w: 200, h: 34, style: "wood" },
    ],
    obstacles: [
      { x: 220, y: 516, w: 46, h: 44, kind: "crate" },
      { x: 1620, y: 456, w: 46, h: 44, kind: "amphora" },
    ],
    hazards: [
      { x: 1180, y: 690, w: 340, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1560, y: 500, activated: false, pulse: 0 },
    ],
    goal: { x: 2340, y: 370, w: 84, h: 130, locked: true },
    bgPots: [
      { x: 80, y: 560, s: 1.0, c: "#b55232" },
      { x: 1060, y: 560, s: 0.9, c: "#4ca39c" },
      { x: 2220, y: 500, s: 1.05, c: "#c97442" },
    ],
    mirrors: [
      {
        id: 1,
        x: 420,
        y: 465,
        baseY: 560,
        angle: -Math.PI * 0.72,
        length: 80,
        hasSkylight: true,
        beamHit: null,
        near: false,
      },
      {
        id: 2,
        x: 1740,
        y: 410,
        baseY: 500,
        angle: -Math.PI * 0.78,
        length: 80,
        hasSkylight: true,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 860,
        y: 258,
        r: 30,
        isCollector: true,
        label: "COLLECTOR A",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
      {
        id: 2,
        x: 2060,
        y: 258,
        r: 30,
        isCollector: true,
        label: "COLLECTOR B",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [],
    polarityBlocks: [],
    polarityBridges: [],
  };

  // LVL 2 Phase 4 — Stable Bridge Formation (Two wider gaps, 2 pairs of + and - blocks)
  const LVL2_PHASE_4 = {
    worldW: 2950,
    envLabel: "Upper Sun Observatory · Twin Polarity Chasm",
    badge: "LVL 2 · PHASE 4",
    startSpawn: { x: 100, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 690, h: 260, style: "stone" },
      // Wide Gap 1 (690..1050) bridged by connecting Pair 1
      { x: 1050, y: 560, w: 720, h: 260, style: "stone" },
      // Wide Gap 2 (1770..2130) bridged by connecting Pair 2
      { x: 2130, y: 520, w: 820, h: 300, style: "stone" },
    ],
    obstacles: [
      { x: 210, y: 516, w: 46, h: 44, kind: "crate" },
    ],
    hazards: [
      { x: 690, y: 690, w: 360, h: 130, kind: "embers" },
      { x: 1770, y: 690, w: 360, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1120, y: 560, activated: false, pulse: 0 },
    ],
    goal: { x: 2740, y: 390, w: 84, h: 130, locked: false },
    bgPots: [
      { x: 80, y: 560, s: 1.0, c: "#b55232" },
      { x: 1410, y: 560, s: 0.9, c: "#4ca39c" },
      { x: 2560, y: 520, s: 1.1, c: "#c97442" },
    ],
    mirrors: [],
    sunTargets: [],
    pathwayGates: [],
    polarityBlocks: [
      { id: "p1r", pairId: 1, x: 340, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "+", connected: false },
      { id: "p1b", pairId: 1, x: 540, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "-", connected: false },
      { id: "p2r", pairId: 2, x: 1320, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "+", connected: false },
      { id: "p2b", pairId: 2, x: 1580, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "-", connected: false },
    ],
    polarityBridges: [
      { pairId: 1, x: 690, y: 548, w: 360, h: 28, active: false },
      { pairId: 2, x: 1770, y: 528, w: 360, h: 28, active: false },
    ],
  };

  // LVL 2 Phase 5 — The Mirror Gate (Multiple mirrors + Twin collectors + Polarity bridge)
  const LVL2_PHASE_5 = {
    worldW: 2800,
    envLabel: "Upper Sun Observatory · The Mirror Gate",
    badge: "LVL 2 · PHASE 5",
    startSpawn: { x: 100, y: 490 },
    platforms: [
      // Terrace 1: Polarity blocks + Mirror 1 + Collector A
      { x: 0, y: 560, w: 1020, h: 260, style: "stone" },
      { x: 620, y: 310, w: 200, h: 34, style: "wood" },
      // Wide gap (1020..1360) bridged by connecting the polarity blocks
      // Terrace 2: Mirror 2 + Collector B + Main Mirror Gate
      { x: 1360, y: 540, w: 1440, h: 280, style: "stone" },
      // Stone pillar partially blocking direct line to Collector B
      { x: 1920, y: 390, w: 60, h: 150, style: "stone" },
      { x: 2060, y: 310, w: 200, h: 34, style: "wood" },
    ],
    obstacles: [
      { x: 180, y: 516, w: 46, h: 44, kind: "crate" },
      { x: 2420, y: 496, w: 46, h: 44, kind: "amphora" },
    ],
    hazards: [
      { x: 1020, y: 690, w: 340, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1420, y: 540, activated: false, pulse: 0 },
    ],
    goal: { x: 2580, y: 410, w: 84, h: 130, locked: true },
    bgPots: [
      { x: 75, y: 560, s: 1.0, c: "#b55232" },
      { x: 960, y: 560, s: 0.9, c: "#4ca39c" },
      { x: 2340, y: 540, s: 1.15, c: "#c97442" },
    ],
    mirrors: [
      {
        id: 1,
        x: 360,
        y: 465,
        baseY: 560,
        angle: -Math.PI * 0.72,
        length: 80,
        hasSkylight: true,
        beamHit: null,
        near: false,
      },
      {
        id: 2,
        x: 1700,
        y: 445,
        baseY: 540,
        angle: -Math.PI * 0.76,
        length: 80,
        hasSkylight: true,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 720,
        y: 258,
        r: 30,
        isCollector: true,
        label: "COLLECTOR A",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
      {
        id: 2,
        x: 2160,
        y: 258,
        r: 30,
        isCollector: true,
        label: "COLLECTOR B",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [],
    polarityBlocks: [
      { id: "mg_r", pairId: 1, x: 540, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "+", connected: false },
      { id: "mg_b", pairId: 1, x: 760, y: 504, w: 56, h: 56, vx: 0, vy: 0, polarity: "-", connected: false },
    ],
    polarityBridges: [
      { pairId: 1, x: 1020, y: 536, w: 340, h: 28, active: false },
    ],
  };

  // LVL 3 Phase 1 — Changing Sun Positions (Morning -> Midday -> Evening)
  const LVL3_PHASE_1 = {
    worldW: 2150,
    envLabel: "Solar Zenith Courtyard · Changing Sun",
    badge: "LVL 3 · PHASE 1",
    dynamicSun: true,
    startSpawn: { x: 110, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 1200, h: 260, style: "stone" },
      { x: 860, y: 310, w: 220, h: 34, style: "wood" },
      { x: 1270, y: 520, w: 220, h: 40, style: "slab" },
      { x: 1550, y: 500, w: 600, h: 320, style: "stone" },
    ],
    obstacles: [
      { x: 240, y: 516, w: 46, h: 44, kind: "crate" },
    ],
    hazards: [
      { x: 1200, y: 690, w: 350, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1600, y: 500, activated: false, pulse: 0 },
    ],
    goal: { x: 1960, y: 370, w: 84, h: 130, locked: true },
    bgPots: [
      { x: 80, y: 560, s: 1.0, c: "#b55232" },
      { x: 1120, y: 560, s: 0.9, c: "#4ca39c" },
      { x: 1840, y: 500, s: 1.1, c: "#c97442" },
    ],
    mirrors: [
      {
        id: 1,
        x: 520,
        y: 465,
        baseY: 560,
        angle: -Math.PI * 0.7,
        length: 84,
        hasSkylight: true,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 970,
        y: 258,
        r: 32,
        isCollector: true,
        label: "ZENITH COLLECTOR",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [],
    polarityBlocks: [],
    polarityBridges: [],
  };

  // LVL 3 Phase 2 — Moving Collector Target (Track a gliding solar collector)
  const LVL3_PHASE_2 = {
    worldW: 2250,
    envLabel: "Solar Zenith Courtyard · Moving Collector Track",
    badge: "LVL 3 · PHASE 2",
    dynamicSun: false,
    startSpawn: { x: 110, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 1220, h: 260, style: "stone" },
      { x: 1290, y: 520, w: 220, h: 40, style: "slab" },
      { x: 1570, y: 500, w: 680, h: 320, style: "stone" },
    ],
    obstacles: [
      { x: 240, y: 516, w: 46, h: 44, kind: "crate" },
    ],
    hazards: [
      { x: 1220, y: 690, w: 350, h: 130, kind: "embers" },
    ],
    pendulums: [],
    checkpoints: [
      { id: 1, x: 1620, y: 500, activated: false, pulse: 0 },
    ],
    goal: { x: 2040, y: 370, w: 84, h: 130, locked: true },
    bgPots: [
      { x: 80, y: 560, s: 1.0, c: "#b55232" },
      { x: 1140, y: 560, s: 0.9, c: "#4ca39c" },
      { x: 1920, y: 500, s: 1.1, c: "#c97442" },
    ],
    mirrors: [
      {
        id: 1,
        x: 520,
        y: 465,
        baseY: 560,
        angle: -Math.PI * 0.72,
        length: 84,
        hasSkylight: true,
        beamHit: null,
        near: false,
      },
    ],
    sunTargets: [
      {
        id: 1,
        x: 980,
        y: 260,
        baseY: 260,
        moveAmpY: 105,
        moveSpeed: 0.95,
        r: 32,
        isCollector: true,
        label: "MOVING COLLECTOR",
        lit: false,
        charge: 0,
        activatedOnce: false,
      },
    ],
    pathwayGates: [],
    polarityBlocks: [],
    polarityBridges: [],
  };

  // Floating dust motes in sunbeams
  const motes = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 97) % WORLD_W,
    y: 80 + ((i * 131) % 520),
    r: 1.4 + (i % 3) * 0.9,
    speedY: -8 - (i % 5) * 3,
    drift: (i % 7) * 0.25,
    phase: i * 1.1,
  }));

  // Particles
  let particles = [];
  function spawnParticles(x, y, count, color, speed = 150, life = 0.45, gravity = 320) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.8);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        size: 2.5 + Math.random() * 3.5,
        color,
        life,
        maxLife: life,
        gravity,
      });
    }
  }

  // Player state
  const startSpawn = { x: 140, y: 500 };
  let activeSpawn = { ...startSpawn };
  const player = {
    x: startSpawn.x,
    y: startSpawn.y,
    w: 32,
    h: 48,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    animTime: 0,
    squashX: 1,
    squashY: 1,
    invulnTimer: 0,
    scarfPoints: [],
  };

  // Camera & game state
  const cam = { x: 0, y: 0, shake: 0 };
  let elapsed = 0;
  let respawns = 0;
  let phaseComplete = false;
  let lastTime = 0;

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function updateHUD() {
    const lit = checkpoints.filter((c) => c.activated).length;
    hudCheckpoints.textContent = `${lit} / ${checkpoints.length}`;
    hudTime.textContent = formatTime(elapsed);
    hudRespawns.textContent = String(respawns);

    const collector = sunTargets.find((t) => t.isCollector);
    if (collector) {
      hudCollectorWrap.style.display = "flex";
      if (collector.activatedOnce) {
        hudCollector.textContent = "ACTIVE";
        hudCollector.style.color = "#ffe07d";
      } else if (collector.lit) {
        hudCollector.textContent = `${Math.round(collector.charge * 100)}%`;
        hudCollector.style.color = "#6be5d8";
      } else {
        hudCollector.textContent = "DORMANT";
        hudCollector.style.color = "#b59d82";
      }
    } else {
      hudCollectorWrap.style.display = "none";
    }

    if (polarityBridges.length > 0) {
      hudPolarityWrap.style.display = "flex";
      const linked = polarityBridges.filter((b) => b.active).length;
      hudPolarity.textContent = `${linked} / ${polarityBridges.length}`;
      hudPolarity.style.color = linked === polarityBridges.length ? "#ffe07d" : "#7ec8ff";
    } else {
      hudPolarityWrap.style.display = "none";
    }
  }

  function loadPhase(phaseNum) {
    currentPhase = phaseNum;
    const data =
      phaseNum === 12
        ? LVL3_PHASE_2
        : phaseNum === 11
        ? LVL3_PHASE_1
        : phaseNum === 10
        ? LVL2_PHASE_5
        : phaseNum === 9
        ? LVL2_PHASE_4
        : phaseNum === 8
        ? LVL2_PHASE_3
        : phaseNum === 7
        ? LVL2_PHASE_2
        : phaseNum === 6
          ? LVL2_PHASE_1
          : phaseNum === 5
            ? PHASE_5
            : phaseNum === 4
              ? PHASE_4
              : phaseNum === 3
                ? PHASE_3
                : phaseNum === 2
                  ? PHASE_2
                  : PHASE_1;
    activeWorldW = data.worldW;
    platforms = data.platforms.map((p) => ({ ...p }));
    obstacles = data.obstacles.map((o) => ({ ...o }));
    hazards = data.hazards.map((h) => ({ ...h }));
    pendulums = data.pendulums.map((p) => ({ ...p }));
    initialCheckpoints = data.checkpoints.map((c) => ({ ...c }));
    checkpoints = initialCheckpoints.map((c) => ({ ...c, activated: false, pulse: 0 }));
    goal = { ...data.goal };
    bgPots = data.bgPots.map((p) => ({ ...p }));
    mirrors = data.mirrors.map((m) => ({
      ...m,
      hasSkylight: m.hasSkylight !== false,
      incomingDir: null,
      beamHit: null,
      near: false,
    }));
    sunTargets = data.sunTargets.map((t) => ({ ...t, lit: false, charge: 0, activatedOnce: false }));
    pathwayGates = (data.pathwayGates || []).map((g) => ({ ...g }));
    polarityBlocks = (data.polarityBlocks || []).map((b) => ({ ...b, vx: 0, vy: 0, connected: false }));
    polarityBridges = (data.polarityBridges || []).map((b) => ({ ...b, active: false }));
    dynamicSunActive = Boolean(data.dynamicSun);
    sunDir = { x: 0, y: 1, label: "MIDDAY" };
    activeSpawn = { ...data.startSpawn };
    hudPhaseBadge.textContent = data.badge;
    envLabel.textContent = data.envLabel;
    btnPhase.textContent =
      phaseNum < 5
        ? `Phase ${phaseNum + 1}`
        : phaseNum === 5
          ? "LVL 2 P1"
          : phaseNum === 6
            ? "LVL 2 P2"
            : phaseNum === 7
              ? "LVL 2 P3"
              : phaseNum === 8
                ? "LVL 2 P4"
                : phaseNum === 9
                  ? "LVL 2 P5"
                  : phaseNum === 10
                    ? "LVL 3 P1"
                    : phaseNum === 11
                      ? "LVL 3 P2"
                      : "Phase 1";
    btnNextPhase.style.display = phaseNum < 12 ? "inline-block" : "none";
    btnNextPhase.textContent =
      phaseNum < 5
        ? `Next: Phase ${phaseNum + 1} →`
        : phaseNum === 5
          ? "Next: LVL 2 Phase 1 →"
          : phaseNum === 6
            ? "Next: LVL 2 Phase 2 →"
            : phaseNum === 7
              ? "Next: LVL 2 Phase 3 →"
              : phaseNum === 8
                ? "Next: LVL 2 Phase 4 →"
                : phaseNum === 9
                  ? "Next: LVL 2 Phase 5 →"
                  : phaseNum === 10
                    ? "Next: LVL 3 Phase 1 →"
                    : "Next: LVL 3 Phase 2 →";
    elapsed = 0;
    respawns = 0;
    phaseComplete = false;
    particles = [];
    overlayComplete.classList.add("hidden");
    respawnAtCheckpoint(true);
    updateHUD();
    showToast(
      phaseNum === 12
        ? "LVL 3 Phase 2 — Track the Moving Collector with the Mirror!"
        : phaseNum === 11
        ? "LVL 3 Phase 1 — Track the Moving Sun (Morning → Midday → Evening)!"
        : phaseNum === 10
        ? "LVL 2 Phase 5 — Activate Both Collectors & Complete the Bridge!"
        : phaseNum === 9
        ? "LVL 2 Phase 4 — Connect Both Pairs of Polarity Blocks to Bridge the Chasm!"
        : phaseNum === 8
        ? "LVL 2 Phase 3 — Activate Both Twin Collectors!"
        : phaseNum === 7
        ? "LVL 2 Phase 2 — Route Sunlight Over the Stone Pillars!"
        : phaseNum === 6
          ? "LVL 2 Phase 1 — Bounce Sunlight Through Both Mirrors!"
          : phaseNum === 5
            ? "Phase 5 — Connect Polarity, Align Mirror & Activate the First Kiln!"
            : phaseNum === 4
              ? "Phase 4 — Push Red (+) & Blue (-) Blocks Together!"
              : phaseNum === 3
                ? "Phase 3 — Illuminate the First Collector to Open the Pathway"
                : phaseNum === 2
                  ? "Phase 2 — Rotate the Mirror (Q/E) to Hit the Solar Target"
                  : "Workshop Phase 1 — Reach the Heliostat Gate"
    );
    canvas.focus();
  }

  function resetLevel() {
    loadPhase(currentPhase);
  }

  function respawnAtCheckpoint(silent = false) {
    player.x = activeSpawn.x;
    player.y = activeSpawn.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.squashX = 1;
    player.squashY = 1;
    player.invulnTimer = silent ? 0 : 0.45;
    player.scarfPoints = Array.from({ length: 6 }, () => ({
      x: player.x + player.w / 2,
      y: player.y + 18,
    }));

    if (!silent) {
      respawns++;
      cam.shake = 7;
      sfxHurt();
      spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 16, "#f0b84c", 180, 0.4, 240);
      showToast("Returned to Checkpoint");
      updateHUD();
    }
  }

  // AABB helper
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function getSolids() {
    const activeGates = pathwayGates.filter((g) => g.openProgress < 0.85);
    const activeBridges = polarityBridges.filter((b) => b.active);
    return platforms.concat(obstacles, activeGates, activeBridges, polarityBlocks);
  }

  function update(dt) {
    if (phaseComplete) return;

    elapsed += dt;
    if (player.invulnTimer > 0) player.invulnTimer -= dt;

    // Update swinging pendulums
    for (const p of pendulums) {
      p.angle = Math.sin(elapsed * p.speed + p.length * 0.01) * p.maxAngle;
    }

    // Update floating dust motes
    for (const m of motes) {
      m.y += m.speedY * dt;
      m.x += Math.sin(elapsed * 0.9 + m.phase) * m.drift * 20 * dt;
      if (m.y < 60) {
        m.y = 620;
      }
    }

    // Horizontal input & acceleration
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (moveDir !== 0) {
      player.facing = moveDir;
      const accel = player.grounded ? GROUND_ACCEL : AIR_ACCEL;
      player.vx += moveDir * accel * dt;
      if (Math.abs(player.vx) > MOVE_SPEED) {
        player.vx = moveDir * MOVE_SPEED;
      }
    } else {
      const fric = player.grounded ? GROUND_FRICTION : AIR_FRICTION;
      if (Math.abs(player.vx) <= fric * dt) {
        player.vx = 0;
      } else {
        player.vx -= Math.sign(player.vx) * fric * dt;
      }
    }

    // Coyote time & jump buffering
    if (player.grounded) {
      player.coyoteTimer = COYOTE_TIME;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (keys.jumpPressed) {
      player.jumpBufferTimer = JUMP_BUFFER_TIME;
      keys.jumpPressed = false;
    } else {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }

    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VELOCITY;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.squashX = 0.78;
      player.squashY = 1.24;
      sfxJump();
      spawnParticles(player.x + player.w / 2, player.y + player.h, 7, "#dcc4a4", 90, 0.28, 120);
    }

    // Gravity
    player.vy = Math.min(MAX_FALL_SPEED, player.vy + GRAVITY * dt);

    const solids = getSolids();
    const wasGrounded = player.grounded;
    const prevVy = player.vy;

    // Move X and resolve collisions
    player.x += player.vx * dt;
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    }
    if (player.x + player.w > activeWorldW) {
      player.x = activeWorldW - player.w;
      player.vx = 0;
    }
    for (const s of solids) {
      if (rectsOverlap(player, s)) {
        // Pushable polarity blocks move horizontally when player pushes them
        if (s.polarity && !s.connected && player.grounded) {
          const pushSpeed = 145;
          if (player.vx > 0) {
            s.x += pushSpeed * dt;
            player.x = s.x - player.w;
          } else if (player.vx < 0) {
            s.x -= pushSpeed * dt;
            player.x = s.x + s.w;
          }
          s.x = Math.max(0, Math.min(activeWorldW - s.w, s.x));
        } else {
          if (player.vx > 0) {
            player.x = s.x - player.w;
            player.vx = 0;
          } else if (player.vx < 0) {
            player.x = s.x + s.w;
            player.vx = 0;
          }
        }
      }
    }

    // Update polarity block gravity & check opposite polarity connections
    for (const b of polarityBlocks) {
      b.vy = Math.min(MAX_FALL_SPEED, b.vy + GRAVITY * dt);
      b.y += b.vy * dt;
      for (const p of platforms) {
        if (rectsOverlap(b, p) && b.vy > 0) {
          b.y = p.y - b.h;
          b.vy = 0;
        }
      }
    }
    for (let i = 0; i < polarityBlocks.length; i++) {
      for (let j = i + 1; j < polarityBlocks.length; j++) {
        const a = polarityBlocks[i];
        const b = polarityBlocks[j];
        if (a.polarity !== b.polarity && (!a.connected || !b.connected)) {
          const cxA = a.x + a.w / 2;
          const cyA = a.y + a.h / 2;
          const cxB = b.x + b.w / 2;
          const cyB = b.y + b.h / 2;
          const dist = Math.hypot(cxA - cxB, cyA - cyB);
          if (dist < 76) {
            a.connected = true;
            b.connected = true;
            // Snap neatly side by side
            const midX = (cxA + cxB) / 2;
            if (cxA <= cxB) {
              a.x = midX - a.w;
              b.x = midX;
            } else {
              b.x = midX - b.w;
              a.x = midX;
            }
            for (const br of polarityBridges) {
              if (!br.pairId || br.pairId === a.pairId) br.active = true;
            }
            sfxCheckpoint();
            spawnParticles(midX, Math.min(cyA, cyB), 26, "#a8e6ff", 190, 0.75, 110);
            showToast("Polarity Connected! Stable Platform Formed!");
          }
        }
      }
    }

    // Move Y and resolve collisions
    player.y += player.vy * dt;
    player.grounded = false;
    for (const s of solids) {
      if (rectsOverlap(player, s)) {
        if (player.vy > 0) {
          player.y = s.y - player.h;
          player.vy = 0;
          player.grounded = true;
        } else if (player.vy < 0) {
          player.y = s.y + s.h;
          player.vy = 0;
        }
      }
    }

    if (!wasGrounded && player.grounded && prevVy > 180) {
      player.squashX = 1.22;
      player.squashY = 0.8;
      sfxLand();
      spawnParticles(player.x + player.w / 2, player.y + player.h, 6, "#d9c2a2", 80, 0.26, 180);
    }

    // Recover squash & stretch smoothly
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

    if (player.grounded && Math.abs(player.vx) > 20) {
      player.animTime += dt * (Math.abs(player.vx) / 60);
    }

    // Scarf trail update
    const anchorX = player.x + player.w / 2 - player.facing * 4;
    const anchorY = player.y + 18;
    if (player.scarfPoints.length > 0) {
      player.scarfPoints[0].x = anchorX;
      player.scarfPoints[0].y = anchorY;
      for (let i = 1; i < player.scarfPoints.length; i++) {
        const prev = player.scarfPoints[i - 1];
        const cur = player.scarfPoints[i];
        cur.x += (prev.x - player.facing * 6 - cur.x) * Math.min(1, dt * 20);
        cur.y += (prev.y + Math.sin(elapsed * 8 + i) * 1.6 - cur.y) * Math.min(1, dt * 16);
      }
    }

    // Checkpoints activation
    for (const cp of checkpoints) {
      cp.pulse += dt * 3;
      const box = { x: cp.x - 24, y: cp.y - 78, w: 48, h: 78 };
      if (!cp.activated && rectsOverlap(player, box)) {
        cp.activated = true;
        activeSpawn = { x: cp.x - player.w / 2, y: cp.y - player.h - 4 };
        sfxCheckpoint();
        spawnParticles(cp.x, cp.y - 54, 22, "#f0b84c", 190, 0.65, 160);
        showToast(`Checkpoint ${cp.id} Lit!`);
        updateHUD();
      }
    }

    // Hazard collisions
    if (player.y > WORLD_H + 60) {
      respawnAtCheckpoint(false);
    } else if (player.invulnTimer <= 0) {
      for (const h of hazards) {
        if (rectsOverlap(player, h)) {
          respawnAtCheckpoint(false);
          break;
        }
      }
      // Pendulum lantern collision
      for (const p of pendulums) {
        const bx = p.anchorX + Math.sin(p.angle) * p.length;
        const by = p.anchorY + Math.cos(p.angle) * p.length;
        const nearX = Math.max(player.x, Math.min(bx, player.x + player.w));
        const nearY = Math.max(player.y, Math.min(by, player.y + player.h));
        const dist = Math.hypot(bx - nearX, by - nearY);
        if (dist < p.radius - 3) {
          respawnAtCheckpoint(false);
          break;
        }
      }
    }

    // Update moving solar collectors
    for (const t of sunTargets) {
      if (t.moveAmpY) {
        t.y = t.baseY + Math.sin(elapsed * t.moveSpeed) * t.moveAmpY;
      }
      if (t.moveAmpX) {
        t.x = t.baseX + Math.sin(elapsed * t.moveSpeed) * t.moveAmpX;
      }
    }

    // Update dynamic sun direction for Level 3 (Morning -> Midday -> Evening)
    if (dynamicSunActive) {
      const cycle = Math.sin(elapsed * 0.28); // -1 to +1
      const tilt = cycle * 0.55; // radians from vertical
      sunDir = {
        x: Math.sin(tilt),
        y: Math.cos(tilt),
        label: cycle < -0.35 ? "MORNING" : cycle > 0.35 ? "EVENING" : "MIDDAY",
      };
    } else {
      sunDir = { x: 0, y: 1, label: "MIDDAY" };
    }

    // Update rotatable heliostat mirrors & sequential raycast reflection
    for (const t of sunTargets) t.lit = false;
    for (const m of mirrors) {
      const dist = Math.hypot(player.x + player.w / 2 - m.x, player.y + player.h / 2 - m.y);
      m.near = dist < 110;
      if (m.near) {
        const rotDir = (keys.rotRight ? 1 : 0) - (keys.rotLeft ? 1 : 0);
        if (rotDir !== 0) {
          m.angle += rotDir * 1.15 * dt;
          m.angle = Math.max(-Math.PI * 0.96, Math.min(Math.PI * 0.96, m.angle));
        }
      }
      m.beamHit = null;
      m.incomingDir = m.hasSkylight ? { x: sunDir.x, y: sunDir.y } : null;
    }

    // Sequential passes so Mirror 1 can feed Mirror 2, which feeds the Target
    for (let pass = 0; pass < mirrors.length; pass++) {
      for (const m of mirrors) {
        if (!m.incomingDir || m.beamHit) continue;
        const ix = m.incomingDir.x;
        const iy = m.incomingDir.y;
        const nx = Math.cos(m.angle);
        const ny = Math.sin(m.angle);
        const dot = ix * nx + iy * ny;
        const rx = ix - 2 * dot * nx;
        const ry = iy - 2 * dot * ny;
        const len = Math.hypot(rx, ry) || 1;
        const drx = rx / len;
        const dry = ry / len;

        const maxLen = 1500;
        let hitX = m.x + drx * maxLen;
        let hitY = m.y + dry * maxLen;
        let hitTarget = null;
        let hitMirror = null;

        const steps = 160;
        const stepLen = maxLen / steps;
        for (let i = 2; i <= steps; i++) {
          const px = m.x + drx * (i * stepLen);
          const py = m.y + dry * (i * stepLen);
          if (px < 0 || px > activeWorldW || py < 0 || py > WORLD_H) {
            hitX = px;
            hitY = py;
            break;
          }
          let stopped = false;
          // Check other mirrors
          for (const other of mirrors) {
            if (other.id !== m.id && Math.hypot(px - other.x, py - other.y) <= other.length * 0.52) {
              hitX = other.x;
              hitY = other.y;
              hitMirror = other;
              other.incomingDir = { x: drx, y: dry };
              stopped = true;
              break;
            }
          }
          if (stopped) break;
          // Check solar targets
          for (const t of sunTargets) {
            if (Math.hypot(px - t.x, py - t.y) <= t.r + 4) {
              hitX = px;
              hitY = py;
              hitTarget = t;
              t.lit = true;
              stopped = true;
              break;
            }
          }
          if (stopped) break;
          // Check solid geometry
          for (const s of solids) {
            if (px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h) {
              hitX = px;
              hitY = py;
              stopped = true;
              break;
            }
          }
          if (stopped) break;
        }
        m.beamHit = { x: hitX, y: hitY, hitTarget, hitMirror };
      }
    }

    // Charge solar targets / collectors & unlock goal gate or pathway gate
    for (const t of sunTargets) {
      if (t.lit) {
        t.charge = Math.min(1, t.charge + dt * 1.15);
        if (t.charge >= 1 && !t.activatedOnce) {
          t.activatedOnce = true;
          sfxCheckpoint();
          spawnParticles(t.x, t.y, 32, "#ffe07d", 220, 0.8, 120);
          if (t.isCollector) {
            if (pathwayGates.length > 0) {
              for (const g of pathwayGates) g.open = true;
              showToast("First Collector Activated! Pathway Unlocked!");
            } else {
              goal.locked = false;
              showToast("Observatory Target Lit! Exit Gate Unlocked!");
            }
          } else {
            goal.locked = false;
            showToast("Target Aligned! Heliostat Gate Unlocked!");
          }
        }
      } else if (!t.activatedOnce) {
        t.charge = Math.max(0, t.charge - dt * 0.65);
      }
    }

    // Animate pathway seal gates sliding upward
    for (const g of pathwayGates) {
      if (g.open && g.openProgress < 1) {
        g.openProgress = Math.min(1, g.openProgress + dt * 0.85);
        g.y = g.baseY - g.h * g.openProgress;
      }
    }

    // In Phase 5 (LVL 1) and LVL 2 Phase 5 (phase 10), unlock the main gate only after ALL objectives are completed
    if ((currentPhase === 5 || currentPhase === 10) && goal.locked) {
      const polarityDone = polarityBridges.every((b) => b.active);
      const collectorDone = sunTargets.every((t) => t.activatedOnce);
      if (polarityDone && collectorDone) {
        goal.locked = false;
        sfxCheckpoint();
        spawnParticles(goal.x + goal.w / 2, goal.y + 50, 34, "#ffe07d", 220, 0.9, 120);
        showToast(
          currentPhase === 10
            ? "All Objectives Complete! The Mirror Gate Is Unlocked!"
            : "All Objectives Complete! First Kiln Gate Activated!"
        );
      }
    }

    // Goal check
    if (!goal.locked && rectsOverlap(player, goal)) {
      phaseComplete = true;
      sfxComplete();
      spawnParticles(goal.x + goal.w / 2, goal.y + 40, 42, "#ffd97d", 240, 1.1, 140);
      completeTitle.textContent =
        currentPhase === 12
          ? "LVL 3 Phase 2 Complete!"
          : currentPhase === 11
          ? "LVL 3 Phase 1 Complete!"
          : currentPhase === 10
          ? "The Mirror Gate Unlocked!"
          : currentPhase === 9
          ? "LVL 2 Phase 4 Complete!"
          : currentPhase === 8
          ? "LVL 2 Phase 3 Complete!"
          : currentPhase === 7
          ? "LVL 2 Phase 2 Complete!"
          : currentPhase === 6
            ? "LVL 2 Phase 1 Complete!"
            : currentPhase === 5
              ? "First Kiln Activated!"
              : currentPhase === 4
                ? "Phase 4 Complete"
                : currentPhase === 3
                  ? "Phase 3 Complete"
                  : currentPhase === 2
                    ? "Phase 2 Complete"
                    : "Phase 1 Complete";
      completeSubtitle.textContent =
        currentPhase === 12
          ? "You tracked the moving collector and unlocked the gate."
          : currentPhase === 11
          ? "You tracked the shifting sun from morning to evening."
          : currentPhase === 10
          ? "Level 2 Complete! Both collectors and the polarity bridge opened the Mirror Gate."
          : currentPhase === 9
          ? "Both wide chasms were bridged by opposite polarity pairs."
          : currentPhase === 8
          ? "Both twin collectors are lit and humming with solar power."
          : currentPhase === 7
          ? "You routed the sunbeam around the stone pillars to unlock the gate."
          : currentPhase === 6
            ? "Sunlight bounced sequentially through both mirrors to power the observatory."
            : currentPhase === 5
              ? "Level 1 Complete! The ancient workshop kiln burns with sunlight."
              : currentPhase === 4
                ? "Opposite polarity blocks fused into a stable bridge across the kiln."
                : currentPhase === 3
                  ? "The first energy collector is lit and the inner pathway stands open."
                  : currentPhase === 2
                    ? "You aligned the heliostat beam and unlocked the inner sanctum."
                    : "The workshop heliostat mirror catches the morning sun.";
      sumTime.textContent = formatTime(elapsed);
      sumCheckpoints.textContent = `${checkpoints.filter((c) => c.activated).length} / ${checkpoints.length}`;
      sumRespawns.textContent = String(respawns);
      overlayComplete.classList.remove("hidden");
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }

    // Smooth camera follow with look-ahead
    const targetCamX = player.x + player.w / 2 + player.facing * 95 - VIEW_W / 2;
    const clampedX = Math.max(0, Math.min(Math.max(0, activeWorldW - VIEW_W), targetCamX));
    cam.x += (clampedX - cam.x) * Math.min(1, dt * 6.5);
    cam.y = 0;
    if (cam.shake > 0) {
      cam.shake = Math.max(0, cam.shake - dt * 22);
    }

    updateHUD();
  }

  // Drawing functions
  function drawBackground() {
    // Warm sunlit vaulted workshop wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    wallGrad.addColorStop(0, "#432c1d");
    wallGrad.addColorStop(0.55, "#2f1f15");
    wallGrad.addColorStop(1, "#1b110b");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Distant stone arches (parallax 0.35)
    const archSpan = 340;
    const archOffset = -(cam.x * 0.35) % archSpan;
    ctx.save();
    for (let x = archOffset - archSpan; x < VIEW_W + archSpan; x += archSpan) {
      // Recessed warm arch bay
      ctx.fillStyle = "rgba(25, 16, 10, 0.55)";
      ctx.beginPath();
      ctx.moveTo(x + 40, VIEW_H);
      ctx.lineTo(x + 40, 210);
      ctx.arc(x + archSpan / 2, 210, archSpan / 2 - 40, Math.PI, 0);
      ctx.lineTo(x + archSpan - 40, VIEW_H);
      ctx.closePath();
      ctx.fill();

      // Pillar edge highlights
      ctx.fillStyle = "#4d3525";
      ctx.fillRect(x, 0, 40, VIEW_H);
      ctx.fillStyle = "rgba(240, 195, 130, 0.08)";
      ctx.fillRect(x + 34, 0, 6, VIEW_H);

      // Shelves of ancient pottery inside arches
      const shelfY = [320, 420];
      for (const sy of shelfY) {
        ctx.fillStyle = "#3c281b";
        ctx.fillRect(x + 62, sy, archSpan - 124, 10);
        // Silhouetted vases
        for (let k = 0; k < 4; k++) {
          const vx = x + 88 + k * 54;
          const vh = 24 + ((k * 7) % 14);
          ctx.fillStyle = k % 2 === 0 ? "#6b3a26" : "#4b5d5a";
          ctx.beginPath();
          ctx.ellipse(vx, sy - vh * 0.45, 10, vh * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(vx - 4, sy - vh, 8, vh * 0.35);
        }
      }
    }
    ctx.restore();

    // Diagonal golden sunbeams from ceiling skylights (parallax 0.5)
    const beamSpan = 560;
    const beamOffset = -(cam.x * 0.5) % beamSpan;
    ctx.save();
    for (let bx = beamOffset - 200; bx < VIEW_W + 400; bx += beamSpan) {
      const grad = ctx.createLinearGradient(bx, 0, bx + 200, VIEW_H);
      grad.addColorStop(0, "rgba(255, 224, 150, 0.16)");
      grad.addColorStop(0.7, "rgba(240, 184, 76, 0.05)");
      grad.addColorStop(1, "rgba(240, 184, 76, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 150, 0);
      ctx.lineTo(bx + 360, VIEW_H);
      ctx.lineTo(bx + 140, VIEW_H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlatform(p) {
    if (p.style === "wood") {
      // Wooden potter's shelf
      ctx.fillStyle = "#6c4328";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#8a5a38";
      ctx.fillRect(p.x, p.y, p.w, 8);
      ctx.strokeStyle = "#3a2112";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      return;
    }

    // Carved limestone/sandstone platform
    const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    grad.addColorStop(0, "#a88b6b");
    grad.addColorStop(0.22, "#7f654c");
    grad.addColorStop(1, "#4e3c2c");
    ctx.fillStyle = grad;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Top beveled stone slab
    ctx.fillStyle = "#cbb08c";
    ctx.fillRect(p.x, p.y, p.w, 12);
    // Terracotta trim strip
    ctx.fillStyle = "#b85c38";
    ctx.fillRect(p.x, p.y + 12, p.w, 5);

    // Masonry block lines
    ctx.strokeStyle = "rgba(40, 26, 18, 0.35)";
    ctx.lineWidth = 2;
    const blockW = 64;
    for (let y = p.y + 40; y < p.y + p.h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(p.x, y);
      ctx.lineTo(p.x + p.w, y);
      ctx.stroke();
      const rowOffset = Math.floor((y - p.y) / 36) % 2 === 0 ? 0 : blockW / 2;
      for (let x = p.x + rowOffset; x < p.x + p.w; x += blockW) {
        ctx.beginPath();
        ctx.moveTo(x, y - 36);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = "#3a291e";
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
  }

  function drawObstacle(o) {
    if (o.kind === "crate") {
      ctx.fillStyle = "#8d5836";
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = "#4b2c19";
      ctx.lineWidth = 3;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
      // Cross brace
      ctx.beginPath();
      ctx.moveTo(o.x + 4, o.y + 4);
      ctx.lineTo(o.x + o.w - 4, o.y + o.h - 4);
      ctx.moveTo(o.x + o.w - 4, o.y + 4);
      ctx.lineTo(o.x + 4, o.y + o.h - 4);
      ctx.stroke();
    } else if (o.kind === "amphora") {
      const cx = o.x + o.w / 2;
      ctx.fillStyle = "#c4623a";
      ctx.beginPath();
      ctx.ellipse(cx, o.y + o.h * 0.62, o.w * 0.44, o.h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 10, o.y + 6, 20, 22);
      ctx.fillStyle = "#e08e5a";
      ctx.fillRect(cx - 13, o.y + 2, 26, 6);
      // Decorative teal glaze band
      ctx.fillStyle = "#4ca39c";
      ctx.fillRect(cx - o.w * 0.4, o.y + o.h * 0.54, o.w * 0.8, 7);
    }
  }

  function drawHazard(h) {
    if (h.kind === "embers") {
      const pulse = 0.85 + Math.sin(elapsed * 6 + h.x * 0.02) * 0.15;
      const grad = ctx.createLinearGradient(0, h.y, 0, h.y + h.h);
      grad.addColorStop(0, `rgba(255, 118, 38, ${0.9 * pulse})`);
      grad.addColorStop(0.35, "#c43818");
      grad.addColorStop(1, "#3b0f08");
      ctx.fillStyle = grad;
      ctx.fillRect(h.x, h.y, h.w, h.h);

      // Flickering flame crests
      ctx.fillStyle = "#ffd166";
      for (let x = h.x + 12; x < h.x + h.w - 12; x += 36) {
        const fh = 10 + Math.sin(elapsed * 9 + x * 0.1) * 6;
        ctx.beginPath();
        ctx.moveTo(x - 10, h.y + 2);
        ctx.quadraticCurveTo(x, h.y - fh, x + 10, h.y + 2);
        ctx.fill();
      }
    } else if (h.kind === "shards") {
      const count = Math.floor(h.w / 14);
      const sw = h.w / count;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#b84a2d" : "#d96c45";
        ctx.beginPath();
        ctx.moveTo(h.x + i * sw, h.y + h.h);
        ctx.lineTo(h.x + (i + 0.5) * sw, h.y);
        ctx.lineTo(h.x + (i + 1) * sw, h.y + h.h);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawPendulum(p) {
    const bx = p.anchorX + Math.sin(p.angle) * p.length;
    const by = p.anchorY + Math.cos(p.angle) * p.length;

    // Ceiling mount
    ctx.fillStyle = "#4d3525";
    ctx.fillRect(p.anchorX - 16, p.anchorY - 12, 32, 16);

    // Chain
    ctx.strokeStyle = "#8f7a62";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.anchorX, p.anchorY);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Glowing bronze kiln lantern
    const glow = ctx.createRadialGradient(bx, by, 4, bx, by, p.radius * 2.1);
    glow.addColorStop(0, "rgba(255, 195, 76, 0.7)");
    glow.addColorStop(1, "rgba(255, 110, 30, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by, p.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#5c3b20";
    ctx.beginPath();
    ctx.arc(bx, by, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffae36";
    ctx.beginPath();
    ctx.arc(bx, by, p.radius * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2b190d";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawCheckpoint(cp) {
    // Stone pedestal
    ctx.fillStyle = "#8e7358";
    ctx.fillRect(cp.x - 16, cp.y - 34, 32, 34);
    ctx.fillStyle = "#c9b08e";
    ctx.fillRect(cp.x - 20, cp.y - 40, 40, 8);

    // Brass heliostat mirror disc
    const cy = cp.y - 62;
    if (cp.activated) {
      const r = 34 + Math.sin(cp.pulse) * 6;
      const glow = ctx.createRadialGradient(cp.x, cy, 4, cp.x, cy, r);
      glow.addColorStop(0, "rgba(255, 224, 120, 0.95)");
      glow.addColorStop(0.5, "rgba(240, 184, 76, 0.38)");
      glow.addColorStop(1, "rgba(240, 184, 76, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cp.x, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Vertical sunbeam pillar
      ctx.fillStyle = "rgba(255, 228, 150, 0.14)";
      ctx.fillRect(cp.x - 14, 0, 28, cy);
    }

    ctx.fillStyle = cp.activated ? "#ffe07d" : "#6c5d4c";
    ctx.beginPath();
    ctx.arc(cp.x, cy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cp.activated ? "#d48824" : "#3a2d22";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Support fork
    ctx.strokeStyle = "#5c4330";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cp.x, cp.y - 40);
    ctx.lineTo(cp.x, cp.y - 48);
    ctx.stroke();
  }

  function drawMirrorsAndTargets() {
    for (const m of mirrors) {
      // Incoming sunlight shaft from ceiling skylight (follows sunDir in Level 3)
      ctx.save();
      if (m.hasSkylight) {
        const sx = m.x - sunDir.x * 580;
        const sy = m.y - sunDir.y * 580;
        ctx.strokeStyle = "rgba(255, 226, 130, 0.35)";
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 245, 195, 0.9)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();

        if (dynamicSunActive) {
          ctx.fillStyle = "#ffe9a3";
          ctx.font = "bold 12px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`SUN: ${sunDir.label}`, m.x - sunDir.x * 160, m.y - sunDir.y * 160 - 12);
        }
      }

      // Reflected beam
      if (m.beamHit) {
        ctx.strokeStyle = m.beamHit.hitTarget || m.beamHit.hitMirror
          ? "rgba(255, 232, 120, 0.65)"
          : "rgba(255, 215, 110, 0.38)";
        ctx.lineWidth = m.beamHit.hitTarget || m.beamHit.hitMirror ? 20 : 14;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.beamHit.x, m.beamHit.y);
        ctx.stroke();

        ctx.strokeStyle = "#fff8d6";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.beamHit.x, m.beamHit.y);
        ctx.stroke();

        // Impact sparkle
        ctx.fillStyle = "rgba(255, 240, 170, 0.85)";
        ctx.beginPath();
        ctx.arc(m.beamHit.x, m.beamHit.y, 8 + Math.sin(elapsed * 12) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Stone pedestal
      ctx.fillStyle = "#8e7358";
      ctx.fillRect(m.x - 20, m.y + 8, 40, m.baseY - (m.y + 8));
      ctx.fillStyle = "#c9b08e";
      ctx.fillRect(m.x - 26, m.baseY - 12, 52, 12);

      // Proximity ring
      if (m.near) {
        ctx.strokeStyle = "rgba(240, 184, 76, 0.65)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(m.x, m.y, 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "#ffe9b8";
        ctx.font = "bold 13px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[Q] / [E] Rotate Mirror", m.x, m.y - 68);
      }

      // Rotatable mirror disc (tangent to normal angle)
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle + Math.PI / 2);
      ctx.fillStyle = "#5c3b20";
      ctx.fillRect(-m.length / 2 - 4, -8, m.length + 8, 16);
      ctx.fillStyle = "#bfe8e4";
      ctx.fillRect(-m.length / 2, -5, m.length, 6);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-m.length / 2 + 4, -4, m.length - 8, 2);
      ctx.restore();

      // Pivot bolt
      ctx.fillStyle = "#f0b84c";
      ctx.beginPath();
      ctx.arc(m.x, m.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const t of sunTargets) {
      // Draw vertical guide rail for moving collectors
      if (t.moveAmpY) {
        ctx.strokeStyle = "rgba(180, 145, 105, 0.5)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(t.x, t.baseY - t.moveAmpY);
        ctx.lineTo(t.x, t.baseY + t.moveAmpY);
        ctx.stroke();
      }
      // Target mount
      ctx.fillStyle = "#6c523c";
      ctx.fillRect(t.x - 8, t.y + t.r, 16, 22);

      // Outer ceramic sun ring
      ctx.fillStyle = t.activatedOnce ? "#f0b84c" : "#8b5a3c";
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r + 6, 0, Math.PI * 2);
      ctx.fill();

      // Inner crystal receptor
      ctx.fillStyle = t.activatedOnce
        ? "#fff2a6"
        : t.lit
          ? "#ffd261"
          : "#3f7d78";
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r - 4, 0, Math.PI * 2);
      ctx.fill();

      // Charge arc indicator
      if (t.charge > 0 && t.charge < 1) {
        ctx.strokeStyle = "#fff4bd";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r + 12, -Math.PI / 2, -Math.PI / 2 + t.charge * Math.PI * 2);
        ctx.stroke();
      }
      if (t.activatedOnce) {
        const glow = ctx.createRadialGradient(t.x, t.y, 6, t.x, t.y, 62);
        glow.addColorStop(0, "rgba(255, 232, 130, 0.78)");
        glow.addColorStop(1, "rgba(255, 232, 130, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 62, 0, Math.PI * 2);
        ctx.fill();
      }

      // In-world activation status label for Energy Collector
      if (t.isCollector) {
        const statusText = t.activatedOnce
          ? "COLLECTOR: ACTIVE"
          : t.lit
            ? `CHARGING ${Math.round(t.charge * 100)}%`
            : "COLLECTOR: DORMANT";
        ctx.font = "bold 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = t.activatedOnce ? "#ffe07d" : t.lit ? "#6be5d8" : "#d8c3a8";
        ctx.fillText(statusText, t.x, t.y - t.r - 18);
      }
    }

    // Draw energy conduit & sliding stone seal gates
    for (const g of pathwayGates) {
      // Conduit line from collector to gate
      const col = sunTargets.find((t) => t.isCollector);
      if (col) {
        ctx.save();
        ctx.strokeStyle = col.activatedOnce ? "#ffe07d" : "rgba(120, 96, 76, 0.55)";
        ctx.lineWidth = col.activatedOnce ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(col.x, col.y + col.r + 22);
        ctx.lineTo(g.x + g.w / 2, col.y + col.r + 22);
        ctx.lineTo(g.x + g.w / 2, g.baseY);
        ctx.stroke();
        ctx.restore();
      }

      if (g.openProgress < 1) {
        ctx.fillStyle = "#5d4736";
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = g.open ? "#ffe07d" : "#2f2118";
        ctx.lineWidth = 3;
        ctx.strokeRect(g.x, g.y, g.w, g.h);

        // Carved seal emblem
        ctx.strokeStyle = g.open ? "#ffe07d" : "#b85c38";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(g.x + g.w / 2, g.y + g.h / 2, 13, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawGoal() {
    const cx = goal.x + goal.w / 2;
    const baseY = goal.y + goal.h;

    // Archway pillars
    ctx.fillStyle = "#c9b08e";
    ctx.fillRect(goal.x, goal.y, 16, goal.h);
    ctx.fillRect(goal.x + goal.w - 16, goal.y, 16, goal.h);
    ctx.fillRect(goal.x - 10, goal.y - 16, goal.w + 20, 20);

    // Radiant portal glow (dimmed if locked)
    const portalGrad = ctx.createRadialGradient(cx, goal.y + 62, 6, cx, goal.y + 62, 68);
    if (goal.locked) {
      portalGrad.addColorStop(0, "rgba(120, 90, 75, 0.55)");
      portalGrad.addColorStop(1, "rgba(40, 26, 20, 0)");
    } else {
      portalGrad.addColorStop(0, "rgba(255, 240, 175, 0.92)");
      portalGrad.addColorStop(0.55, "rgba(76, 163, 156, 0.48)");
      portalGrad.addColorStop(1, "rgba(76, 163, 156, 0)");
    }
    ctx.fillStyle = portalGrad;
    ctx.fillRect(goal.x + 14, goal.y + 4, goal.w - 28, goal.h - 4);

    if (goal.locked) {
      ctx.fillStyle = "rgba(35, 22, 16, 0.72)";
      ctx.fillRect(goal.x + 16, goal.y + 4, goal.w - 32, goal.h - 4);
      ctx.fillStyle = "#d99f59";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("LOCKED", cx, goal.y + 70);
    }

    // Rotating sun disc crest
    ctx.save();
    ctx.translate(cx, goal.y - 26);
    ctx.rotate(elapsed * 0.6);
    ctx.fillStyle = "#f0b84c";
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-2, -24, 4, 7);
    }
    ctx.restore();

    // Base step
    ctx.fillStyle = "#a88b6b";
    ctx.fillRect(goal.x - 8, baseY - 6, goal.w + 16, 8);
  }

  function drawBgPots() {
    for (const pot of bgPots) {
      ctx.save();
      ctx.translate(pot.x, pot.y);
      ctx.scale(pot.s, pot.s);
      ctx.fillStyle = pot.c;
      ctx.beginPath();
      ctx.ellipse(0, -18, 15, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-7, -40, 14, 12);
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.fillRect(-14, -22, 28, 4);
      ctx.restore();
    }
  }

  function drawPlayer() {
    // Scarf trail
    if (player.scarfPoints.length > 1) {
      ctx.strokeStyle = "#4ca39c";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(player.scarfPoints[0].x, player.scarfPoints[0].y);
      for (let i = 1; i < player.scarfPoints.length; i++) {
        ctx.lineTo(player.scarfPoints[i].x, player.scarfPoints[i].y);
      }
      ctx.stroke();
    }

    const blink = player.invulnTimer > 0 && Math.floor(elapsed * 18) % 2 === 0;
    if (blink) return;

    const footX = player.x + player.w / 2;
    const footY = player.y + player.h;

    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(player.squashX, player.squashY);

    // Legs (animated run cycle)
    const swing = player.grounded && Math.abs(player.vx) > 20 ? Math.sin(player.animTime * 2) * 7 : 0;
    ctx.fillStyle = "#3a261a";
    ctx.fillRect(-9 + swing * 0.5, -14, 7, 14);
    ctx.fillRect(2 - swing * 0.5, -14, 7, 14);

    // Terracotta tunic body
    ctx.fillStyle = "#d46a3f";
    ctx.beginPath();
    ctx.roundRect(-13, -34, 26, 23, 5);
    ctx.fill();
    // Woven gold belt
    ctx.fillStyle = "#f0b84c";
    ctx.fillRect(-13, -18, 26, 4);

    // Head
    ctx.fillStyle = "#f0c9a2";
    ctx.beginPath();
    ctx.arc(0, -40, 10, 0, Math.PI * 2);
    ctx.fill();

    // Headband / clay artisan cap
    ctx.fillStyle = "#4ca39c";
    ctx.fillRect(-10, -47, 20, 5);

    // Eye facing direction
    ctx.fillStyle = "#2b1b12";
    ctx.fillRect(player.facing > 0 ? 3 : -6, -42, 3, 4);

    ctx.restore();
  }

  function drawPolarity() {
    // Draw bridge outline or active stable platform
    for (const br of polarityBridges) {
      if (br.active) {
        const grad = ctx.createLinearGradient(br.x, br.y, br.x + br.w, br.y);
        grad.addColorStop(0, "#d94f4f");
        grad.addColorStop(0.5, "#f0e6ff");
        grad.addColorStop(1, "#3b82d6");
        ctx.fillStyle = grad;
        ctx.fillRect(br.x, br.y, br.w, br.h);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.strokeRect(br.x, br.y, br.w, br.h);
      } else {
        ctx.save();
        ctx.strokeStyle = "rgba(180, 210, 255, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.strokeRect(br.x, br.y, br.w, br.h);
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(215, 225, 240, 0.55)";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("CONNECT (+) & (-)", br.x + br.w / 2, br.y + 18);
        ctx.restore();
      }
    }

    // Draw polarity blocks
    for (const b of polarityBlocks) {
      const isPos = b.polarity === "+";
      ctx.fillStyle = isPos ? "#c8433a" : "#326fc2";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.connected ? "#ffe07d" : isPos ? "#ff9e96" : "#9ecbff";
      ctx.lineWidth = b.connected ? 4 : 3;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      // Polarity symbol
      ctx.fillStyle = "#fff8f0";
      ctx.font = "bold 30px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.polarity, b.x + b.w / 2, b.y + b.h / 2 + 2);
      ctx.textBaseline = "alphabetic";
    }
  }

  function draw() {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    drawBackground();

    const shakeX = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 2 : 0;
    const shakeY = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 2 : 0;

    ctx.save();
    ctx.translate(-Math.round(cam.x) + shakeX, -Math.round(cam.y) + shakeY);

    drawBgPots();
    platforms.forEach(drawPlatform);
    obstacles.forEach(drawObstacle);
    hazards.forEach(drawHazard);
    pendulums.forEach(drawPendulum);
    checkpoints.forEach(drawCheckpoint);
    drawMirrorsAndTargets();
    drawPolarity();
    drawGoal();
    drawPlayer();

    // Dust motes
    ctx.fillStyle = "rgba(255, 232, 175, 0.45)";
    for (const m of motes) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function loop(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // UI buttons
  btnMute.addEventListener("click", () => {
    muted = !muted;
    btnMute.textContent = muted ? "🔇" : "🔊";
    canvas.focus();
  });

  btnCheckpoint.addEventListener("click", () => {
    respawnAtCheckpoint(false);
    canvas.focus();
  });

  btnPhase.addEventListener("click", () => {
    const next = currentPhase === 12 ? 1 : currentPhase + 1;
    loadPhase(next);
  });

  btnNextPhase.addEventListener("click", () => {
    if (currentPhase < 12) loadPhase(currentPhase + 1);
  });

  btnRestart.addEventListener("click", resetLevel);
  btnPlayAgain.addEventListener("click", resetLevel);

  // Start
  loadPhase(1);
  requestAnimationFrame(loop);
})();
