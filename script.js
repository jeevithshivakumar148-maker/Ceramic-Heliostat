(function () {
  "use strict";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.stepCooldown = 0;
      this.mirrorCooldown = 0;
      this.repelCooldown = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.08, delay = 0 }) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
      }

      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(gain, now + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(amp);
      amp.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    tick(dt) {
      if (this.stepCooldown > 0) this.stepCooldown = Math.max(0, this.stepCooldown - dt);
      if (this.mirrorCooldown > 0) this.mirrorCooldown = Math.max(0, this.mirrorCooldown - dt);
      if (this.repelCooldown > 0) this.repelCooldown = Math.max(0, this.repelCooldown - dt);
    }

    playStep() {
      if (this.stepCooldown > 0) return;
      this.stepCooldown = 0.24;
      const jitter = 115 + Math.random() * 25;
      this.playTone({ freq: jitter, endFreq: 65, duration: 0.055, type: "triangle", gain: 0.035 });
    }

    playMirrorTurn() {
      if (this.mirrorCooldown > 0) return;
      this.mirrorCooldown = 0.12;
      this.playTone({ freq: 290, endFreq: 240, duration: 0.04, type: "triangle", gain: 0.03 });
    }

    playJump() {
      this.playTone({ freq: 210, endFreq: 420, duration: 0.13, type: "triangle", gain: 0.07 });
    }

    playLand() {
      this.playTone({ freq: 140, endFreq: 58, duration: 0.09, type: "sine", gain: 0.065 });
    }

    playShard() {
      this.playTone({ freq: 587.33, endFreq: 880, duration: 0.14, type: "sine", gain: 0.08 });
      this.playTone({ freq: 880, endFreq: 1174.66, duration: 0.18, type: "triangle", gain: 0.06, delay: 0.07 });
    }

    playRelic() {
      this.playTone({ freq: 392, duration: 0.16, type: "triangle", gain: 0.07 });
      this.playTone({ freq: 493.88, duration: 0.18, type: "triangle", gain: 0.07, delay: 0.09 });
      this.playTone({ freq: 587.33, duration: 0.24, type: "sine", gain: 0.08, delay: 0.18 });
    }

    playPotBreak() {
      this.playTone({ freq: 310, endFreq: 95, duration: 0.11, type: "sawtooth", gain: 0.045 });
    }

    playGateOpen() {
      this.playTone({ freq: 130, endFreq: 95, duration: 0.35, type: "sawtooth", gain: 0.05 });
      this.playTone({ freq: 523.25, duration: 0.22, type: "sine", gain: 0.07, delay: 0.06 });
      this.playTone({ freq: 659.25, duration: 0.28, type: "sine", gain: 0.07, delay: 0.16 });
    }

    playCollectorActivate() {
      const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
      chord.forEach((n, idx) => {
        this.playTone({ freq: n, duration: 0.42, type: "triangle", gain: 0.075, delay: idx * 0.08 });
      });
    }

    playPolarityConnect() {
      this.playTone({ freq: 349.23, duration: 0.16, type: "sine", gain: 0.07 });
      this.playTone({ freq: 523.25, duration: 0.22, type: "triangle", gain: 0.075, delay: 0.06 });
    }

    playPolarityRepel() {
      if (this.repelCooldown > 0) return;
      this.repelCooldown = 0.35;
      this.playTone({ freq: 185, endFreq: 110, duration: 0.12, type: "sawtooth", gain: 0.04 });
    }

    playComplete() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, idx) => {
        this.playTone({ freq: n, duration: 0.28, type: "triangle", gain: 0.08, delay: idx * 0.1 });
      });
    }
  }

  function createPhase1Level() {
    const platforms = [
      { x: 0, y: 520, w: 1760, h: 120, type: "solid", style: "stone" },
      { x: 1760, y: 572, w: 500, h: 68, type: "solid", style: "claypit" },
      { x: 2260, y: 520, w: 1140, h: 120, type: "solid", style: "stone" },

      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 3384, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      { x: 340, y: 478, w: 110, h: 42, type: "solid", style: "terracotta" },
      { x: 450, y: 440, w: 110, h: 80, type: "solid", style: "terracotta" },
      { x: 640, y: 446, w: 130, h: 18, type: "shelf", style: "wood" },

      { x: 960, y: 442, w: 165, h: 18, type: "shelf", style: "wood" },
      { x: 1150, y: 362, w: 170, h: 18, type: "shelf", style: "wood" },
      { x: 1355, y: 442, w: 160, h: 18, type: "shelf", style: "wood" },
      { x: 1185, y: 278, w: 140, h: 18, type: "shelf", style: "wood" },

      { x: 1760, y: 492, w: 72, h: 80, type: "solid", style: "terracotta" },
      { x: 1895, y: 474, w: 84, h: 98, type: "solid", style: "pillar" },
      { x: 2050, y: 446, w: 84, h: 126, type: "solid", style: "pillar" },
      { x: 2195, y: 486, w: 65, h: 86, type: "solid", style: "terracotta" },
      { x: 1965, y: 375, w: 145, h: 16, type: "shelf", style: "wood" },

      { x: 2345, y: 438, w: 130, h: 18, type: "shelf", style: "wood" },
      { x: 2365, y: 350, w: 140, h: 18, type: "shelf", style: "wood" },

      { x: 2680, y: 465, w: 110, h: 55, type: "solid", style: "terracotta" },
      { x: 2790, y: 418, w: 235, h: 102, type: "solid", style: "stone" },
      { x: 2700, y: 332, w: 150, h: 18, type: "shelf", style: "wood" },
      { x: 3025, y: 468, w: 95, h: 52, type: "solid", style: "terracotta" }
    ];

    const tablets = [
      {
        id: "move",
        x: 215,
        y: 520,
        tag: "Workshop Sign · Movement",
        title: "Awaken Your Footing",
        body: "Use A / D or Left / Right Arrows to walk across the dust-covered workshop floor."
      },
      {
        id: "jump",
        x: 895,
        y: 520,
        tag: "Workshop Sign · Jumping",
        title: "Climbing the Drying Shelves",
        body: "Press Space, W, or Up Arrow to jump. Hold the key slightly longer for a higher arc onto wooden shelves."
      },
      {
        id: "drop",
        x: 1380,
        y: 442,
        tag: "Workshop Sign · Navigation",
        title: "Dropping Through Shelves",
        body: "Standing on a wooden drying shelf? Press S or Down Arrow to drop smoothly back down."
      },
      {
        id: "kiln",
        x: 2610,
        y: 520,
        tag: "Workshop Sign · Ahead",
        title: "The Sealed Kiln Threshold",
        body: "Inspect the Heliostat Blueprint ahead with E, then step into the glowing archway to complete Phase 1."
      }
    ];

    const shards = [
      { id: "s1", x: 705, y: 404, collected: false, locked: false },
      { id: "s2", x: 1255, y: 236, collected: false, locked: false },
      { id: "s3", x: 2038, y: 335, collected: false, locked: false },
      { id: "s4", x: 2435, y: 306, collected: false, locked: false },
      { id: "s5", x: 2775, y: 290, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "wheel",
        x: 595,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Dormant Potter's Wheel",
        body: "Its limestone flywheel still carries dried ochre slip. Apprentices once spun mirror-dishes here before firing."
      },
      {
        id: "ledger",
        x: 1575,
        y: 520,
        kind: "amphorae",
        examined: false,
        title: "Cracked Amphorae Rack",
        body: "Stamped clay jars filled with crushed quartz glaze—used to coat ceramic dishes into solar reflectors."
      },
      {
        id: "blueprint",
        x: 2905,
        y: 418,
        kind: "blueprint",
        examined: false,
        title: "Heliostat Mirror Blueprint",
        body: "Ochre diagrams reveal the guild's secret: curved ceramic mirrors redirect desert sunlight to ignite the Ancient Kiln."
      }
    ];

    const pots = [
      { x: 292, y: 520, variant: 0, broken: false },
      { x: 318, y: 520, variant: 1, broken: false },
      { x: 782, y: 520, variant: 2, broken: false },
      { x: 1095, y: 442, variant: 0, broken: false },
      { x: 1690, y: 520, variant: 1, broken: false },
      { x: 2310, y: 520, variant: 2, broken: false },
      { x: 2545, y: 520, variant: 0, broken: false },
      { x: 3110, y: 520, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 190, w: 145, skew: 130, alpha: 0.14 },
      { x: 740, w: 170, skew: 145, alpha: 0.12 },
      { x: 1240, w: 185, skew: 155, alpha: 0.15 },
      { x: 1960, w: 205, skew: 160, alpha: 0.14 },
      { x: 2560, w: 165, skew: 135, alpha: 0.12 },
      { x: 3150, w: 210, skew: 120, alpha: 0.19 }
    ];

    const lanterns = [
      { x: 420, y: 120, len: 74 },
      { x: 1120, y: 95, len: 85 },
      { x: 1820, y: 105, len: 78 },
      { x: 2490, y: 98, len: 82 },
      { x: 2940, y: 108, len: 72 }
    ];

    return {
      phase: 1,
      title: "Phase 1 — Enter the Ancient Workshop",
      startHeading: "Enter the Ancient Workshop",
      startDesc:
        "Step inside the sun-bleached ruins of the forgotten pottery guild. Learn your footing across weathered drying shelves, examine dusty relics, and reach the sealed threshold of the Ancient Kiln.",
      completeKicker: "Phase 1 Complete",
      completeHeading: "Threshold of the Ancient Kiln",
      completeDesc:
        "You have navigated the abandoned workshop and awakened the kiln entrance with your sun-lantern.",
      width: 3400,
      height: 620,
      spawn: { x: 96, y: 468 },
      goal: { x: 3215, y: 372, w: 96, h: 148 },
      platforms,
      gates: [],
      lifts: [],
      mirrors: [],
      skylights: [],
      receptors: [],
      braziers: [],
      polarityBlocks: [],
      polarityLinks: [],
      polarityRepels: [],
      energyBridges: [],
      collectorActive: false,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createPhase2Level() {
    const gates = [
      { id: "gateA", x: 1030, y: 315, w: 34, h: 205, open: false, slide: 0 },
      { id: "gateB", x: 2625, y: 372, w: 28, h: 148, open: false, slide: 0 }
    ];

    const platforms = [
      { x: 0, y: 520, w: 1220, h: 120, type: "solid", style: "stone" },
      { x: 1220, y: 574, w: 460, h: 66, type: "solid", style: "claypit" },
      { x: 1680, y: 520, w: 1170, h: 120, type: "solid", style: "stone" },

      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 2834, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      { x: 255, y: 440, w: 130, h: 18, type: "shelf", style: "wood" },
      { x: 155, y: 358, w: 135, h: 18, type: "shelf", style: "wood" },
      { x: 485, y: 488, w: 110, h: 32, type: "solid", style: "terracotta" },

      { x: 1015, y: 46, w: 64, h: 269, type: "solid", style: "stone" },
      { x: 1030, y: 315, w: 34, h: 205, type: "solid", style: "gate", gateId: "gateA" },

      { x: 1220, y: 490, w: 70, h: 84, type: "solid", style: "terracotta" },
      { x: 1355, y: 462, w: 80, h: 112, type: "solid", style: "pillar" },
      { x: 1500, y: 448, w: 80, h: 126, type: "solid", style: "pillar" },
      { x: 1625, y: 486, w: 55, h: 88, type: "solid", style: "terracotta" },
      { x: 1345, y: 356, w: 155, h: 18, type: "shelf", style: "wood" },
      { x: 1765, y: 432, w: 135, h: 18, type: "shelf", style: "wood" },
      { x: 1795, y: 344, w: 140, h: 18, type: "shelf", style: "wood" },

      { x: 2060, y: 452, w: 130, h: 68, type: "solid", style: "terracotta" },
      { x: 2230, y: 318, w: 145, h: 18, type: "shelf", style: "wood" },
      { x: 2610, y: 46, w: 58, h: 326, type: "solid", style: "stone" },
      { x: 2625, y: 372, w: 28, h: 148, type: "solid", style: "gate", gateId: "gateB" }
    ];

    const mirrors = [
      {
        id: "m1",
        x: 540,
        baseY: 488,
        pivotY: 452,
        radius: 32,
        angle: 0.0,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Bronze Heliostat #1"
      },
      {
        id: "m2",
        x: 2125,
        baseY: 452,
        pivotY: 416,
        radius: 32,
        angle: 0.12,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Bronze Heliostat #2"
      }
    ];

    const sky2Dx = 2125 - 2260;
    const sky2Dy = 416 - 46;
    const sky2Len = Math.hypot(sky2Dx, sky2Dy);

    const skylights = [
      {
        id: "sky1",
        originX: 540,
        originY: 46,
        dx: 0,
        dy: 1,
        segments: [],
        hitMirror: null
      },
      {
        id: "sky2",
        originX: 2260,
        originY: 46,
        dx: sky2Dx / sky2Len,
        dy: sky2Dy / sky2Len,
        segments: [],
        hitMirror: null
      }
    ];

    const receptors = [
      {
        id: "recBloom",
        x: 290,
        y: 295,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "p2_s1",
        conduitPoints: [
          [290, 295],
          [222, 295],
          [222, 316]
        ],
        label: "Sun-Bloom Cage"
      },
      {
        id: "recGateA",
        x: 890,
        y: 372,
        radius: 23,
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "gateA",
        conduitPoints: [
          [890, 372],
          [970, 372],
          [1030, 330]
        ],
        label: "Atrium Gate Seal"
      },
      {
        id: "recGateB",
        x: 2535,
        y: 325,
        radius: 24,
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "gateB",
        conduitPoints: [
          [2535, 325],
          [2585, 325],
          [2625, 382]
        ],
        label: "Kiln Ignition Lens"
      }
    ];

    const tablets = [
      {
        id: "mirrorIntro",
        x: 455,
        y: 520,
        tag: "Heliostat Guide · Rotation",
        title: "Discover the Bronze Sun Mirror",
        body: "Stand by the bronze mirror and press Q (counter-clockwise) or E (clockwise) to steer the vertical sunbeam."
      },
      {
        id: "aiming",
        x: 685,
        y: 520,
        tag: "Heliostat Guide · Reflection",
        title: "Open Seals & Sun-Blooms",
        body: "Aim the beam right onto the Atrium Seal to raise the stone gate—or aim left to bloom the hidden Sun-Glaze Shard!"
      },
      {
        id: "angledSky",
        x: 1995,
        y: 520,
        tag: "Heliostat Guide · Angled Light",
        title: "Redirecting Slanted Sunlight",
        body: "Notice the afternoon sunbeam enters at an angle here. Rotate Bronze Mirror #2 to align its reflection onto the Kiln Lens."
      }
    ];

    const shards = [
      { id: "p2_s1", x: 222, y: 316, collected: false, locked: true },
      { id: "p2_s2", x: 1422, y: 312, collected: false, locked: false },
      { id: "p2_s3", x: 1865, y: 300, collected: false, locked: false },
      { id: "p2_s4", x: 2302, y: 274, collected: false, locked: false },
      { id: "p2_s5", x: 2410, y: 478, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "trunnion",
        x: 365,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "Heliostat Mounting Plinth",
        body: "Bronze trunnions and an engraved degree ring let apprentices angle sunlight cleanly toward distant kiln seals."
      },
      {
        id: "basin",
        x: 1715,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Mirror-Polishing Basin",
        body: "Fine quartz river sand was ground here to buff bronze dishes until afternoon sunbeams bounced without scatter."
      },
      {
        id: "lens",
        x: 2540,
        y: 520,
        kind: "amphorae",
        examined: false,
        title: "Solar Ignition Conduit",
        body: "Focused light entering the quartz lens heats copper coils inside the doorway, sliding open the inner kiln gate."
      }
    ];

    const pots = [
      { x: 230, y: 520, variant: 1, broken: false },
      { x: 645, y: 520, variant: 0, broken: false },
      { x: 1150, y: 520, variant: 2, broken: false },
      { x: 1830, y: 432, variant: 0, broken: false },
      { x: 2295, y: 520, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 470, w: 140, skew: 0, alpha: 0.11 },
      { x: 1390, w: 180, skew: 120, alpha: 0.1 },
      { x: 2180, w: 150, skew: -135, alpha: 0.11 }
    ];

    const lanterns = [
      { x: 320, y: 100, len: 76 },
      { x: 930, y: 95, len: 82 },
      { x: 1580, y: 105, len: 75 },
      { x: 2450, y: 98, len: 80 }
    ];

    return {
      phase: 2,
      title: "Phase 2 — Discover the Sun Mirror",
      startHeading: "Discover the Sun Mirror",
      startDesc:
        "Beyond the workshop lies the Sunlit Atrium. Rotate the bronze heliostat mirrors with Q and E to steer beams of desert sunlight onto ancient solar seals.",
      completeKicker: "Phase 2 Complete",
      completeHeading: "Sunlight Mastered",
      completeDesc:
        "You redirected the afternoon sunbeams through the atrium and unsealed the inner Collector Hall.",
      width: 2850,
      height: 620,
      spawn: { x: 88, y: 468 },
      goal: { x: 2700, y: 372, w: 96, h: 148 },
      platforms,
      gates,
      lifts: [],
      mirrors,
      skylights,
      receptors,
      braziers: [],
      polarityBlocks: [],
      polarityLinks: [],
      polarityRepels: [],
      energyBridges: [],
      collectorActive: false,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createPhase3Level() {
    const gates = [
      { id: "gateKiln", x: 2530, y: 372, w: 30, h: 148, open: false, slide: 0 }
    ];

    const lifts = [
      { id: "lift1", minY: 318, maxY: 492, active: false, phase: 0, dy: 0 }
    ];

    const platforms = [
      // Floors + sunken bellows lift trough
      { x: 0, y: 520, w: 920, h: 120, type: "solid", style: "stone" },
      { x: 920, y: 565, w: 320, h: 75, type: "solid", style: "claypit" },
      { x: 1240, y: 520, w: 1560, h: 120, type: "solid", style: "stone" },

      // Walls
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 2784, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // Stage 1: Left Sun-Bloom shelves & Mirror #1 plinth
      { x: 240, y: 438, w: 125, h: 18, type: "shelf", style: "wood" },
      { x: 130, y: 356, w: 130, h: 18, type: "shelf", style: "wood" },
      { x: 375, y: 488, w: 110, h: 32, type: "solid", style: "terracotta" },

      // Solar-powered lift + right step out of trough
      { x: 960, y: 492, w: 120, h: 20, type: "solid", style: "lift", liftId: "lift1" },
      { x: 1150, y: 448, w: 90, h: 72, type: "solid", style: "terracotta" },
      { x: 1095, y: 375, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 1245, y: 345, w: 100, h: 18, type: "shelf", style: "wood" },

      // Stage 2: Upper Mirror #2 Balcony (ends at x=1485 so downward-right beam clears cleanly)
      { x: 1330, y: 276, w: 155, h: 24, type: "solid", style: "terracotta" },

      // Floor Mirror #3 plinth
      { x: 1705, y: 488, w: 110, h: 32, type: "solid", style: "terracotta" },

      // Optional upper shelves for Shard #3 & #4 (wood slats allow light through)
      { x: 1935, y: 425, w: 135, h: 18, type: "shelf", style: "wood" },
      { x: 2015, y: 335, w: 140, h: 18, type: "shelf", style: "wood" },

      // Collector Altar plinth (sits below collector y=315)
      { x: 2265, y: 365, w: 100, h: 155, type: "solid", style: "terracotta" },

      // Kiln Furnace Gateway & Exit Archway
      { x: 2515, y: 46, w: 60, h: 326, type: "solid", style: "stone" },
      { x: 2530, y: 372, w: 30, h: 148, type: "solid", style: "gate", gateId: "gateKiln" }
    ];

    const mirrors = [
      {
        id: "p3_m1",
        x: 430,
        baseY: 488,
        pivotY: 452,
        radius: 34,
        angle: 0.0,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Atrium Mirror #1"
      },
      {
        id: "p3_m2",
        x: 1440,
        baseY: 276,
        pivotY: 240,
        radius: 34,
        angle: 0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Upper Relay Mirror #2"
      },
      {
        id: "p3_m3",
        x: 1760,
        baseY: 488,
        pivotY: 452,
        radius: 34,
        angle: -0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Collector Mirror #3"
      }
    ];

    const skylights = [
      {
        id: "p3_sky1",
        originX: 430,
        originY: 46,
        dx: 0,
        dy: 1,
        segments: [],
        hitMirror: null
      },
      {
        id: "p3_sky2",
        originX: 1440,
        originY: 46,
        dx: 0,
        dy: 1,
        segments: [],
        hitMirror: null
      }
    ];

    const receptors = [
      {
        id: "recBloom3",
        x: 255,
        y: 290,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "p3_s1",
        conduitPoints: [
          [255, 290],
          [195, 290],
          [195, 314]
        ],
        label: "Sun-Bloom Cage"
      },
      {
        id: "recLift",
        x: 740,
        y: 385,
        radius: 24,
        charge: 0,
        activated: false,
        lit: false,
        activatesLiftId: "lift1",
        conduitPoints: [
          [740, 385],
          [855, 385],
          [855, 508],
          [960, 508]
        ],
        label: "Solar Lift Conduit"
      },
      {
        id: "recCollector",
        x: 2315,
        y: 315,
        radius: 32,
        kind: "collector",
        charge: 0,
        activated: false,
        lit: false,
        isCollector: true,
        opensGateId: "gateKiln",
        conduitPoints: [
          [2315, 315],
          [2315, 440],
          [2450, 440],
          [2530, 390]
        ],
        label: "First Kiln Solar Collector"
      }
    ];

    const braziers = [
      { x: 1620, y: 520 },
      { x: 1920, y: 520 },
      { x: 2210, y: 520 },
      { x: 2445, y: 520 }
    ];

    const tablets = [
      {
        id: "p3_lift",
        x: 325,
        y: 520,
        tag: "Kiln Hall · Solar Machinery",
        title: "Power the Solar Lift",
        body: "Rotate Mirror #1 with E to shine sunlight onto the Lift Conduit—awakening the terracotta lift ahead."
      },
      {
        id: "p3_relay",
        x: 1385,
        y: 276,
        tag: "Kiln Hall · Relay Alignment",
        title: "Bounce Light Downward",
        body: "Angle Upper Mirror #2 steeply clockwise (Q/E) so the vertical beam bounces down-right onto Floor Mirror #3."
      },
      {
        id: "p3_collector",
        x: 1660,
        y: 520,
        tag: "Kiln Hall · First Collector",
        title: "Activate the First Collector",
        body: "Once Mirror #3 catches the beam, rotate it to align reflected sunlight into the First Kiln Collector to power the energy system!"
      }
    ];

    const shards = [
      { id: "p3_s1", x: 195, y: 314, collected: false, locked: true },
      { id: "p3_s2", x: 1152, y: 332, collected: false, locked: false },
      { id: "p3_s3", x: 1605, y: 472, collected: false, locked: false },
      { id: "p3_s4", x: 2085, y: 292, collected: false, locked: false },
      { id: "p3_s5", x: 2435, y: 476, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "bellows",
        x: 615,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Solar Counterweight Winch",
        body: "Heated air inside copper bellows lifts heavy terracotta platforms whenever sunlight energizes the wall conduit."
      },
      {
        id: "relayPedestal",
        x: 1560,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "Two-Stage Relay Sketch",
        body: "Guild engineers paired an upper balcony mirror with a floor mirror to direct high skylight straight into the parabolic collector."
      },
      {
        id: "collectorCore",
        x: 2395,
        y: 520,
        kind: "amphorae",
        examined: false,
        title: "Ceramic Collector Hearth",
        body: "Curved white-glazed ceramic petals concentrate scattered light onto a central quartz core, igniting the kiln's primary energy grid."
      }
    ];

    const pots = [
      { x: 195, y: 520, variant: 0, broken: false },
      { x: 525, y: 520, variant: 2, broken: false },
      { x: 1300, y: 520, variant: 1, broken: false },
      { x: 1875, y: 520, variant: 0, broken: false },
      { x: 2490, y: 520, variant: 2, broken: false }
    ];

    const sunbeams = [
      { x: 365, w: 130, skew: 0, alpha: 0.1 },
      { x: 1375, w: 130, skew: 0, alpha: 0.1 },
      { x: 2245, w: 150, skew: 75, alpha: 0.08 }
    ];

    const lanterns = [
      { x: 280, y: 105, len: 76 },
      { x: 850, y: 95, len: 84 },
      { x: 1620, y: 105, len: 76 },
      { x: 2150, y: 98, len: 82 }
    ];

    return {
      phase: 3,
      title: "Phase 3 — Activate the First Collector",
      startHeading: "Activate the First Collector",
      startDesc:
        "Enter the Primary Collector Hall. Align multi-mirror reflections to power the solar lift and ignite the Ancient Kiln's First Solar Collector.",
      completeKicker: "Level 1 Complete",
      completeHeading: "First Energy System Awakened",
      completeDesc:
        "Sunlight surges through the ceramic collector and copper conduits—the Ancient Kiln's first energy system is alive!",
      width: 2800,
      height: 620,
      spawn: { x: 88, y: 468 },
      goal: { x: 2635, y: 372, w: 96, h: 148 },
      platforms,
      gates,
      lifts,
      mirrors,
      skylights,
      receptors,
      braziers,
      collectorActive: false,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createPhase4Level() {
    const gates = [
      { id: "gate4A", x: 985, y: 372, w: 30, h: 148, open: false, slide: 0 },
      { id: "gate4B", x: 2635, y: 372, w: 30, h: 148, open: false, slide: 0, requiresGroup: "twinLock" }
    ];

    const platforms = [
      // Main workshop floor + chasm floor + right hall
      { x: 0, y: 520, w: 1185, h: 120, type: "solid", style: "stone" },
      { x: 1185, y: 576, w: 455, h: 64, type: "solid", style: "claypit" },
      { x: 1640, y: 520, w: 1260, h: 120, type: "solid", style: "stone" },

      // Walls
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 2884, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // Zone 1: Shelves for Blue (-) block & Upper Red (+) socket
      { x: 525, y: 424, w: 120, h: 18, type: "shelf", style: "wood" },
      { x: 695, y: 402, w: 92, h: 18, type: "shelf", style: "wood" },

      // Gate 4A lintel + movable gate
      { x: 970, y: 46, w: 60, h: 326, type: "solid", style: "stone" },
      { x: 985, y: 372, w: 30, h: 148, type: "solid", style: "gate", gateId: "gate4A" },

      // Zone 2: Chasm central pillar & safe step shelves
      { x: 1010, y: 382, w: 92, h: 18, type: "shelf", style: "wood" },
      { x: 1245, y: 484, w: 72, h: 18, type: "shelf", style: "wood" },
      { x: 1370, y: 460, w: 86, h: 116, type: "solid", style: "pillar" },
      { x: 1515, y: 484, w: 72, h: 18, type: "shelf", style: "wood" },

      // Zone 3: Twin Polarity Lock shelves & upper terrace
      { x: 2040, y: 368, w: 130, h: 18, type: "shelf", style: "wood" },
      { x: 2295, y: 456, w: 95, h: 18, type: "shelf", style: "wood" },
      { x: 2425, y: 424, w: 145, h: 96, type: "solid", style: "terracotta" },

      // Final Kiln Gate 4B
      { x: 2620, y: 46, w: 60, h: 326, type: "solid", style: "stone" },
      { x: 2635, y: 372, w: 30, h: 148, type: "solid", style: "gate", gateId: "gate4B" }
    ];

    const polarityBlocks = [
      // Zone 1: Portable Red (+) and Blue (-) blocks + two opposite fixed sockets
      { id: "p4_r1", x: 350, y: 480, w: 40, h: 40, vx: 0, vy: 0, polarity: "+", portable: true, held: false },
      { id: "p4_b1", x: 565, y: 384, w: 40, h: 40, vx: 0, vy: 0, polarity: "-", portable: true, held: false },
      {
        id: "sockBloom4",
        x: 720,
        y: 360,
        w: 42,
        h: 42,
        polarity: "+",
        portable: false,
        fixed: true,
        connected: false,
        unlocksShardId: "p4_s1",
        conduitPoints: [
          [741, 381],
          [675, 315]
        ],
        label: "Positive (+) Bloom Socket"
      },
      {
        id: "sockGate4A",
        x: 845,
        y: 478,
        w: 42,
        h: 42,
        polarity: "-",
        portable: false,
        fixed: true,
        connected: false,
        opensGateId: "gate4A",
        conduitPoints: [
          [866, 499],
          [940, 499],
          [985, 440]
        ],
        label: "Negative (-) Gate Socket"
      },

      // Zone 2: Chasm Magnetic Energy Bridge nodes
      {
        id: "brLeft",
        x: 1125,
        y: 478,
        w: 42,
        h: 42,
        polarity: "+",
        portable: false,
        fixed: true,
        bridgeAnchor: true,
        connected: false,
        label: "Positive (+) Bridge Pillar"
      },
      { id: "p4_b2", x: 1036, y: 342, w: 40, h: 40, vx: 0, vy: 0, polarity: "-", portable: true, held: false },
      {
        id: "brRight",
        x: 1655,
        y: 478,
        w: 42,
        h: 42,
        polarity: "+",
        portable: false,
        fixed: true,
        bridgeAnchor: true,
        connected: false,
        unlocksShardId: "p4_s3",
        label: "Positive (+) Bridge Pillar"
      },

      // Zone 3: Twin Polarity Lock blocks & sockets
      { id: "p4_b3", x: 2020, y: 480, w: 40, h: 40, vx: 0, vy: 0, polarity: "-", portable: true, held: false },
      { id: "p4_r2", x: 2085, y: 328, w: 40, h: 40, vx: 0, vy: 0, polarity: "+", portable: true, held: false },
      {
        id: "sockTwin1",
        x: 2235,
        y: 478,
        w: 42,
        h: 42,
        polarity: "+",
        portable: false,
        fixed: true,
        connected: false,
        groupId: "twinLock",
        conduitPoints: [
          [2256, 499],
          [2380, 499],
          [2635, 445]
        ],
        label: "Positive (+) Lock Socket"
      },
      {
        id: "sockTwin2",
        x: 2500,
        y: 382,
        w: 42,
        h: 42,
        polarity: "-",
        portable: false,
        fixed: true,
        connected: false,
        groupId: "twinLock",
        conduitPoints: [
          [2521, 403],
          [2635, 403]
        ],
        label: "Negative (-) Lock Socket"
      }
    ];

    const tablets = [
      {
        id: "p4_intro",
        x: 215,
        y: 520,
        tag: "Polarity Guide · Discovery",
        title: "Red Positive (+) & Blue Negative (-)",
        body: "Walk into lodestone blocks to push them, or press E to lift and carry them. Bring opposite polarities together to form connections!"
      },
      {
        id: "p4_repel",
        x: 785,
        y: 520,
        tag: "Polarity Guide · Attraction & Repulsion",
        title: "Opposite Polarities Connect",
        body: "Red (+) connects to Blue (-), while matching charges repel. Pair the Red (+) block with the Blue (-) Gate Socket!"
      },
      {
        id: "p4_bridge",
        x: 1095,
        y: 520,
        tag: "Polarity Guide · Energy Bridges",
        title: "Spanning the Chasm",
        body: "Carry the Blue (-) block onto the central pillar between the two Red (+) anchors to weave solid magnetic bridges across the gap."
      },
      {
        id: "p4_twin",
        x: 1945,
        y: 520,
        tag: "Polarity Guide · Twin Circuit",
        title: "Complete Both Connections",
        body: "Connect both the lower Red (+) socket and the upper Blue (-) terrace socket to unseal the final Kiln Threshold."
      }
    ];

    const shards = [
      { id: "p4_s1", x: 675, y: 315, collected: false, locked: true },
      { id: "p4_s2", x: 585, y: 330, collected: false, locked: false },
      { id: "p4_s3", x: 1413, y: 386, collected: false, locked: true },
      { id: "p4_s4", x: 2105, y: 274, collected: false, locked: false },
      { id: "p4_s5", x: 2342, y: 404, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "lodestone",
        x: 280,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "Charged Ceramic Lodestones",
        body: "Fired with iron-oxide and cobalt-silica glazes, these blocks store opposing solar charges that bridge energy across empty air."
      },
      {
        id: "bridgePlinth",
        x: 1735,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Magnetic Bridge Anchor",
        body: "Strong enough to hold a potter's weight—an arc between (+) and (-) anchors hardens into a solid luminous walkway."
      },
      {
        id: "twinSeal",
        x: 2560,
        y: 520,
        kind: "amphorae",
        examined: false,
        title: "Dual-Polarity Furnace Seal",
        body: "Ancient kilns balanced both positive and negative currents before opening their inner smelting chambers."
      }
    ];

    const pots = [
      { x: 170, y: 520, variant: 1, broken: false },
      { x: 460, y: 520, variant: 0, broken: false },
      { x: 1840, y: 520, variant: 2, broken: false },
      { x: 2180, y: 520, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 260, w: 140, skew: 120, alpha: 0.1 },
      { x: 1340, w: 180, skew: 95, alpha: 0.11 },
      { x: 2430, w: 155, skew: 110, alpha: 0.1 }
    ];

    const lanterns = [
      { x: 380, y: 105, len: 78 },
      { x: 910, y: 95, len: 82 },
      { x: 1413, y: 98, len: 74 },
      { x: 2250, y: 102, len: 80 }
    ];

    return {
      phase: 4,
      title: "Phase 4 — Discover Polarity Blocks",
      startHeading: "Discover Polarity Blocks",
      startDesc:
        "Explore the Lodestone Kiln Wing. Push or carry Red Positive (+) and Blue Negative (-) ceramic blocks to discover how opposite polarities connect and bridge energy.",
      completeKicker: "Level 1 · Phase 4 Complete",
      completeHeading: "Polarity Connections Mastered",
      completeDesc:
        "You harnessed opposing (+) and (-) ceramic lodestones to weave energy bridges and unseal the deeper kiln!",
      width: 2900,
      height: 620,
      spawn: { x: 88, y: 468 },
      goal: { x: 2720, y: 372, w: 96, h: 148 },
      platforms,
      gates,
      lifts: [],
      mirrors: [],
      skylights: [],
      receptors: [],
      braziers: [],
      polarityBlocks,
      polarityLinks: [],
      polarityRepels: [],
      polarityGuides: [],
      energyBridges: [],
      collectorActive: false,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createPhase5Level() {
    const checkpoints = [
      { x: 88, y: 468 },
      { x: 815, y: 468 },
      { x: 1625, y: 404 },
      { x: 2315, y: 404 }
    ];

    const platforms = [
      // Zone 1 terrace -> Gap 1 (510..765) -> Zone 2 terrace
      { x: 0, y: 520, w: 510, h: 120, type: "solid", style: "stone" },
      { x: 765, y: 520, w: 545, h: 120, type: "solid", style: "stone" },

      // Zone 2 elevated step -> Gap 2 (1310..1565) -> Zone 3 terrace
      { x: 1030, y: 432, w: 120, h: 18, type: "shelf", style: "wood" },
      { x: 1215, y: 454, w: 95, h: 66, type: "solid", style: "terracotta" },
      { x: 1565, y: 454, w: 485, h: 186, type: "solid", style: "stone" },

      // Zone 3 upper shelf -> Gap 3A (2050..2300) -> Central Island -> Gap 3B (2380..2630) -> Portal Terrace
      { x: 1850, y: 364, w: 130, h: 18, type: "shelf", style: "wood" },
      { x: 2300, y: 454, w: 80, h: 186, type: "solid", style: "pillar" },
      { x: 2630, y: 454, w: 350, h: 186, type: "solid", style: "stone" },

      // Walls
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 2964, y: 0, w: 56, h: 620, type: "solid", style: "wall" }
    ];

    const polarityBlocks = [
      // Gap 1: Portable Red (+) block & Far Blue (-) bridge anchor
      {
        id: "p5_r1",
        x: 260,
        y: 480,
        homeX: 260,
        homeY: 480,
        w: 40,
        h: 40,
        vx: 0,
        vy: 0,
        polarity: "+",
        portable: true,
        held: false
      },
      {
        id: "p5_b1",
        x: 775,
        y: 478,
        w: 42,
        h: 42,
        polarity: "-",
        portable: false,
        fixed: true,
        bridgeAnchor: true,
        connected: false,
        label: "Negative (-) Bridge Anchor"
      },

      // Gap 2: Portable Blue (-) block & Elevated Red (+) bridge anchor
      {
        id: "p5_b2",
        x: 960,
        y: 480,
        homeX: 960,
        homeY: 480,
        w: 40,
        h: 40,
        vx: 0,
        vy: 0,
        polarity: "-",
        portable: true,
        held: false
      },
      {
        id: "p5_r2",
        x: 1572,
        y: 412,
        w: 42,
        h: 42,
        polarity: "+",
        portable: false,
        fixed: true,
        bridgeAnchor: true,
        connected: false,
        unlocksShardId: "p5_s3",
        label: "Positive (+) Bridge Anchor"
      },

      // Gap 3: Two Portable Red (+) blocks & Two Blue (-) bridge pylons
      {
        id: "p5_r3",
        x: 1750,
        y: 414,
        homeX: 1750,
        homeY: 414,
        w: 40,
        h: 40,
        vx: 0,
        vy: 0,
        polarity: "+",
        portable: true,
        held: false
      },
      {
        id: "p5_r4",
        x: 1895,
        y: 324,
        homeX: 1895,
        homeY: 324,
        w: 40,
        h: 40,
        vx: 0,
        vy: 0,
        polarity: "+",
        portable: true,
        held: false
      },
      {
        id: "p5_b3",
        x: 2308,
        y: 412,
        w: 42,
        h: 42,
        polarity: "-",
        portable: false,
        fixed: true,
        bridgeAnchor: true,
        connected: false,
        label: "Central Negative (-) Pylon"
      },
      {
        id: "p5_b4",
        x: 2635,
        y: 412,
        w: 42,
        h: 42,
        polarity: "-",
        portable: false,
        fixed: true,
        bridgeAnchor: true,
        connected: false,
        unlocksShardId: "p5_s5",
        label: "Far Negative (-) Pylon"
      }
    ];

    const tablets = [
      {
        id: "p5_gap1",
        x: 205,
        y: 520,
        tag: "Bridge Craft · Distance",
        title: "Build Your First Bridge",
        body: "Push or carry (E) the Red (+) block right to the cliff edge so it pairs with the Blue (-) anchor across the gap."
      },
      {
        id: "p5_gap2",
        x: 895,
        y: 520,
        tag: "Bridge Craft · Elevation",
        title: "Match the Anchor Height",
        body: "The next Red (+) anchor sits higher! Carry the Blue (-) block up onto the raised terracotta step to align a level bridge."
      },
      {
        id: "p5_gap3",
        x: 1690,
        y: 454,
        tag: "Bridge Craft · Two-Span Crossing",
        title: "Span the Double Abyss",
        body: "Leave one Red (+) block on the left cliff to hold the first bridge open while carrying the second Red (+) block to the central island!"
      }
    ];

    const shards = [
      { id: "p5_s1", x: 635, y: 448, collected: false, locked: false },
      { id: "p5_s2", x: 1090, y: 386, collected: false, locked: false },
      { id: "p5_s3", x: 1435, y: 372, collected: false, locked: true },
      { id: "p5_s4", x: 2175, y: 372, collected: false, locked: false },
      { id: "p5_s5", x: 2505, y: 372, collected: false, locked: true }
    ];

    const relics = [
      {
        id: "spanRule",
        x: 410,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "Mason's Span Gauge",
        body: "Magnetic walkways stabilize only when (+) and (-) poles face each other within reach and at matching heights."
      },
      {
        id: "leveling",
        x: 1135,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Elevation Plumb Line",
        body: "Stepped ledges allow builders to elevate portable lodestones to match upper-tier anchors across wide kiln pits."
      },
      {
        id: "twinSpan",
        x: 2705,
        y: 454,
        kind: "amphorae",
        examined: false,
        title: "Kiln Bridge Keystone",
        body: "Master potters chained multiple (+) and (-) pylons across deep furnace trenches without laying a single timber plank."
      }
    ];

    const pots = [
      { x: 165, y: 520, variant: 0, broken: false },
      { x: 845, y: 520, variant: 2, broken: false },
      { x: 1630, y: 454, variant: 1, broken: false },
      { x: 2745, y: 454, variant: 0, broken: false }
    ];

    const sunbeams = [
      { x: 240, w: 145, skew: 120, alpha: 0.1 },
      { x: 1220, w: 170, skew: 105, alpha: 0.11 },
      { x: 2230, w: 190, skew: 115, alpha: 0.1 }
    ];

    const lanterns = [
      { x: 350, y: 105, len: 76 },
      { x: 960, y: 95, len: 82 },
      { x: 1850, y: 100, len: 78 },
      { x: 2480, y: 98, len: 80 }
    ];

    return {
      phase: 5,
      title: "Phase 5 — Build the First Bridge",
      startHeading: "Build the First Bridge",
      startDesc:
        "Deep kiln trenches divide the foundry. Position opposite polarity blocks at the right distance and elevation to weave stable bridges across the gaps.",
      completeKicker: "Level 1 · Phase 5 Complete",
      completeHeading: "First Bridge Forged",
      completeDesc:
        "You positioned opposing (+) and (-) lodestones to span every trench and reached the inner Kiln Sanctuary!",
      width: 2980,
      height: 620,
      spawn: { x: 88, y: 468 },
      activeSpawn: { x: 88, y: 468 },
      checkpoints,
      goal: { x: 2800, y: 306, w: 96, h: 148 },
      platforms,
      gates: [],
      lifts: [],
      mirrors: [],
      skylights: [],
      receptors: [],
      braziers: [],
      polarityBlocks,
      polarityLinks: [],
      polarityRepels: [],
      polarityGuides: [],
      energyBridges: [],
      allowFreeBridges: true,
      collectorActive: false,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createPhase6Level() {
    const checkpoints = [
      { x: 88, y: 468 },
      { x: 960, y: 468 },
      { x: 1840, y: 404 }
    ];

    const gates = [
      { id: "gateShutter", x: 2585, y: 250, w: 26, h: 204, open: false, slide: 0 },
      { id: "gateKiln6", x: 2855, y: 306, w: 30, h: 148, open: false, slide: 0 }
    ];

    const platforms = [
      // Act I Terrace -> Trench 1 (640..900) -> Mirror Hall (900..1530) -> Trench 2 (1530..1790) -> Kiln Sanctuary (1790..3150)
      { x: 0, y: 520, w: 640, h: 120, type: "solid", style: "stone" },
      { x: 900, y: 520, w: 535, h: 120, type: "solid", style: "stone" },
      { x: 1435, y: 454, w: 95, h: 66, type: "solid", style: "terracotta" },
      { x: 1790, y: 454, w: 1360, h: 186, type: "solid", style: "stone" },

      // Walls
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 3134, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // Act II shelves (Mirror Hall)
      { x: 910, y: 410, w: 110, h: 18, type: "shelf", style: "wood" },
      { x: 1310, y: 432, w: 90, h: 18, type: "shelf", style: "wood" },

      // Act III shelves & Upper Mirror #2 Balcony (ends at x=2065 so downward-right beam clears)
      { x: 1825, y: 372, w: 105, h: 18, type: "shelf", style: "wood" },
      { x: 1855, y: 292, w: 95, h: 18, type: "shelf", style: "wood" },
      { x: 1945, y: 256, w: 120, h: 22, type: "solid", style: "terracotta" },

      // Protective Shutter Gate blocking sunlight to the Kiln Collector until unlocked
      { x: 2575, y: 46, w: 46, h: 204, type: "solid", style: "stone" },
      { x: 2585, y: 250, w: 26, h: 204, type: "solid", style: "gate", gateId: "gateShutter" },

      // Final Kiln Sanctuary Gate
      { x: 2840, y: 46, w: 60, h: 260, type: "solid", style: "stone" },
      { x: 2855, y: 306, w: 30, h: 148, type: "solid", style: "gate", gateId: "gateKiln6" }
    ];

    const mirrors = [
      {
        id: "p6_m1",
        x: 1120,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: 0.0,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Mirror Hall Heliostat #1"
      },
      {
        id: "p6_m2",
        x: 2020,
        baseY: 256,
        pivotY: 220,
        radius: 34,
        angle: 0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Sanctuary Upper Mirror #2"
      },
      {
        id: "p6_m3",
        x: 2335,
        baseY: 454,
        pivotY: 418,
        radius: 34,
        angle: -0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Kiln Focus Mirror #3"
      }
    ];

    const skylights = [
      { id: "p6_sky1", originX: 1120, originY: 46, dx: 0, dy: 1, segments: [] },
      { id: "p6_sky2", originX: 2020, originY: 46, dx: 0, dy: 1, segments: [] }
    ];

    const receptors = [
      {
        id: "recBloom6",
        x: 965,
        y: 310,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "p6_s2",
        conduitPoints: [
          [965, 310],
          [965, 366]
        ],
        label: "Sun-Bloom Cage"
      },
      {
        id: "recUnlockB2",
        x: 1345,
        y: 405,
        radius: 23,
        charge: 0,
        activated: false,
        lit: false,
        unlocksBlockId: "p6_b2",
        conduitPoints: [
          [1345, 405],
          [1415, 405],
          [1465, 434]
        ],
        label: "Bridge Block Seal"
      },
      {
        id: "recKiln6",
        x: 2690,
        y: 310,
        radius: 34,
        kind: "collector",
        charge: 0,
        activated: false,
        lit: false,
        isCollector: true,
        opensGateId: "gateKiln6",
        conduitPoints: [
          [2690, 310],
          [2690, 420],
          [2855, 380]
        ],
        label: "First Ancient Kiln Collector"
      }
    ];

    const polarityBlocks = [
      // Bridge 1 across Trench 1 (640..900)
      {
        id: "p6_r1",
        x: 340,
        y: 480,
        homeX: 340,
        homeY: 480,
        w: 40,
        h: 40,
        vx: 0,
        vy: 0,
        polarity: "+",
        portable: true,
        held: false
      },
      {
        id: "p6_b1",
        x: 910,
        y: 478,
        w: 42,
        h: 42,
        polarity: "-",
        portable: false,
        fixed: true,
        bridgeAnchor: true,
        connected: false,
        label: "Negative (-) Bridge Anchor"
      },

      // Bridge 2 across Trench 2 (1530..1790) — p6_b2 begins sealed until Mirror #1 charges recUnlockB2
      {
        id: "p6_b2",
        x: 1445,
        y: 414,
        homeX: 1445,
        homeY: 414,
        w: 40,
        h: 40,
        vx: 0,
        vy: 0,
        polarity: "-",
        portable: true,
        locked: true,
        held: false
      },
      {
        id: "p6_r2",
        x: 1798,
        y: 412,
        w: 42,
        h: 42,
        polarity: "+",
        portable: false,
        fixed: true,
        bridgeAnchor: true,
        connected: false,
        unlocksShardId: "p6_s3",
        label: "Positive (+) Bridge Anchor"
      },

      // Act III Kiln Shutter Polarity Lock (opens gateShutter so Mirror #3's beam reaches the Kiln Collector)
      {
        id: "p6_r3",
        x: 1960,
        y: 216,
        homeX: 1960,
        homeY: 216,
        w: 40,
        h: 40,
        vx: 0,
        vy: 0,
        polarity: "+",
        portable: true,
        held: false
      },
      {
        id: "sockShutter6",
        x: 2475,
        y: 412,
        w: 42,
        h: 42,
        polarity: "-",
        portable: false,
        fixed: true,
        connected: false,
        opensGateId: "gateShutter",
        conduitPoints: [
          [2496, 433],
          [2585, 433],
          [2585, 360]
        ],
        label: "Kiln Shutter (-) Socket"
      }
    ];

    const braziers = [
      { x: 2210, y: 454 },
      { x: 2420, y: 454 },
      { x: 2635, y: 454 },
      { x: 2810, y: 454 }
    ];

    const tablets = [
      {
        id: "p6_act1",
        x: 225,
        y: 520,
        tag: "Finale · Polarity Bridge",
        title: "Cross Into the Mirror Hall",
        body: "Position the Red (+) block at the cliff edge opposite the Blue (-) anchor to forge your bridge across Trench 1."
      },
      {
        id: "p6_act2",
        x: 1030,
        y: 520,
        tag: "Finale · Mirror Alignment",
        title: "Unseal the Bridge Block",
        body: "Rotate Mirror #1 with E to hit the Bridge Block Seal ahead—freeing the Blue (-) block needed to span Trench 2!"
      },
      {
        id: "p6_act3",
        x: 1915,
        y: 454,
        tag: "Finale · The First Kiln",
        title: "Unite Mirrors, Polarity & Collector",
        body: "Carry the Red (+) block from the upper balcony to open the Kiln Shutter, then align Mirror #2 onto Mirror #3 to ignite the Ancient Kiln!"
      }
    ];

    const shards = [
      { id: "p6_s1", x: 770, y: 446, collected: false, locked: false },
      { id: "p6_s2", x: 965, y: 366, collected: false, locked: true },
      { id: "p6_s3", x: 1660, y: 374, collected: false, locked: true },
      { id: "p6_s4", x: 1900, y: 244, collected: false, locked: false },
      { id: "p6_s5", x: 2770, y: 396, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "ignitionManual",
        x: 1245,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "First Kiln Ignition Manual",
        body: "Three disciplines awaken the kiln: polarity spans the chasms, bronze mirrors bend desert fire, and the ceramic collector stores its blaze."
      },
      {
        id: "shutterLatch",
        x: 2150,
        y: 454,
        kind: "wheel",
        examined: false,
        title: "Thermal Shutter Counterweight",
        body: "A copper-lined blast shield guards the kiln core until opposing (+) and (-) lodestones complete the floor circuit."
      },
      {
        id: "ancientKilnPlaque",
        x: 2905,
        y: 454,
        kind: "amphorae",
        examined: false,
        title: "Heart of the First Kiln",
        body: "Once dormant for centuries, its ceramic dome now glows at smelting heat—ready for the next tier of the Heliostat Temple."
      }
    ];

    const pots = [
      { x: 175, y: 520, variant: 1, broken: false },
      { x: 560, y: 520, variant: 0, broken: false },
      { x: 1190, y: 520, variant: 2, broken: false },
      { x: 2265, y: 454, variant: 0, broken: false },
      { x: 2895, y: 454, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 310, w: 145, skew: 120, alpha: 0.1 },
      { x: 1055, w: 130, skew: 0, alpha: 0.1 },
      { x: 1955, w: 130, skew: 0, alpha: 0.1 },
      { x: 2630, w: 170, skew: 80, alpha: 0.1 }
    ];

    const lanterns = [
      { x: 440, y: 105, len: 78 },
      { x: 1270, y: 95, len: 82 },
      { x: 1790, y: 102, len: 76 },
      { x: 2440, y: 98, len: 80 }
    ];

    return {
      phase: 6,
      title: "Phase 6 — The First Kiln Activation",
      startHeading: "The First Kiln Activation",
      startDesc:
        "Put every skill together: forge polarity bridges across the foundry trenches, align bronze mirrors, open the kiln shutter, and ignite the First Ancient Kiln.",
      completeKicker: "Level 1 Complete!",
      completeHeading: "First Ancient Kiln Activated",
      completeDesc:
        "Polarity bridges span the chasms, sunlight blazes through the ceramic collector, and the First Ancient Kiln roars back to life!",
      width: 3150,
      height: 620,
      spawn: { x: 88, y: 468 },
      activeSpawn: { x: 88, y: 468 },
      checkpoints,
      goal: { x: 2945, y: 306, w: 96, h: 148 },
      kilnDome: { x: 2625, y: 235, w: 170, h: 219 },
      platforms,
      gates,
      lifts: [],
      mirrors,
      skylights,
      receptors,
      braziers,
      polarityBlocks,
      polarityLinks: [],
      polarityRepels: [],
      polarityGuides: [],
      energyBridges: [],
      collectorActive: false,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createLevel(phase) {
    if (phase === 6) return createPhase6Level();
    if (phase === 5) return createPhase5Level();
    if (phase === 4) return createPhase4Level();
    if (phase === 3) return createPhase3Level();
    if (phase === 2) return createPhase2Level();
    return createPhase1Level();
  }

  function isPlatformActive(plat, level) {
    if (!plat.gateId) return true;
    const gate = level.gates.find((g) => g.id === plat.gateId);
    return !gate || !gate.open;
  }

  function rayIntersectAABB(ox, oy, dx, dy, rx, ry, rw, rh) {
    let tmin = 0.001;
    let tmax = 4000;

    if (Math.abs(dx) < 1e-8) {
      if (ox < rx || ox > rx + rw) return null;
    } else {
      const inv = 1 / dx;
      let t1 = (rx - ox) * inv;
      let t2 = (rx + rw - ox) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < ry || oy > ry + rh) return null;
    } else {
      const inv = 1 / dy;
      let t1 = (ry - oy) * inv;
      let t2 = (ry + rh - oy) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }

    return tmin;
  }

  function rayIntersectSegment(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-7) return null;

    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;

    if (t > 0.001 && u >= 0 && u <= 1) {
      return t;
    }
    return null;
  }

  function rayIntersectCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;

    const sqrtDisc = Math.sqrt(disc);
    const t1 = (-b - sqrtDisc) * 0.5;
    if (t1 > 0.001) return t1;
    const t2 = (-b + sqrtDisc) * 0.5;
    if (t2 > 0.001) return t2;
    return null;
  }

  function getMirrorGeometry(m) {
    const nx = Math.sin(m.angle);
    const ny = -Math.cos(m.angle);
    const tx = Math.cos(m.angle);
    const ty = Math.sin(m.angle);
    return {
      nx,
      ny,
      x1: m.x - tx * m.radius,
      y1: m.pivotY - ty * m.radius,
      x2: m.x + tx * m.radius,
      y2: m.pivotY + ty * m.radius
    };
  }

  function castRayAgainstWorld(ox, oy, dx, dy, level, ignoreMirrorId = null) {
    let bestT = 2600;
    let hitType = "bounds";
    let hitObj = null;

    if (dy < -1e-6) {
      const tTop = (46 - oy) / dy;
      if (tTop > 0.001 && tTop < bestT) {
        bestT = tTop;
        hitType = "wall";
      }
    }
    if (dx > 1e-6) {
      const tRight = (level.width - 16 - ox) / dx;
      if (tRight > 0.001 && tRight < bestT) {
        bestT = tRight;
        hitType = "wall";
      }
    } else if (dx < -1e-6) {
      const tLeft = (16 - ox) / dx;
      if (tLeft > 0.001 && tLeft < bestT) {
        bestT = tLeft;
        hitType = "wall";
      }
    }

    for (const plat of level.platforms) {
      if (plat.type !== "solid" || plat.style === "wall") continue;
      if (!isPlatformActive(plat, level)) continue;
      const t = rayIntersectAABB(ox, oy, dx, dy, plat.x, plat.y, plat.w, plat.h);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = "platform";
        hitObj = plat;
      }
    }

    for (const m of level.mirrors) {
      if (m.id === ignoreMirrorId) continue;
      const g = getMirrorGeometry(m);
      const t = rayIntersectSegment(ox, oy, dx, dy, g.x1, g.y1, g.x2, g.y2);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = "mirror";
        hitObj = { mirror: m, geom: g };
      }
    }

    for (const rec of level.receptors) {
      const t = rayIntersectCircle(ox, oy, dx, dy, rec.x, rec.y, rec.radius);
      if (t !== null && t < bestT) {
        bestT = t;
        hitType = "receptor";
        hitObj = rec;
      }
    }

    return {
      x: ox + dx * bestT,
      y: oy + dy * bestT,
      t: bestT,
      hitType,
      hitObj
    };
  }

  function updateSunOptics(dt, level, audio, particles, onCollectorActivated) {
    for (const rec of level.receptors) {
      rec.lit = false;
    }

    const MAX_BOUNCES = 4;
    for (const sky of level.skylights) {
      sky.segments = [];
      let ox = sky.originX;
      let oy = sky.originY;
      let dx = sky.dx;
      let dy = sky.dy;
      let ignoreMirrorId = null;

      for (let bounce = 0; bounce < MAX_BOUNCES; bounce++) {
        const hit = castRayAgainstWorld(ox, oy, dx, dy, level, ignoreMirrorId);
        sky.segments.push({
          x1: ox,
          y1: oy,
          x2: hit.x,
          y2: hit.y,
          kind: bounce === 0 ? "incoming" : "reflected",
          hitType: hit.hitType
        });

        if (hit.hitType === "receptor" && hit.hitObj) {
          hit.hitObj.lit = true;
          break;
        }

        if (hit.hitType === "mirror") {
          const { mirror, geom } = hit.hitObj;
          const dot = dx * geom.nx + dy * geom.ny;
          if (dot < -0.05) {
            const rx = dx - 2 * dot * geom.nx;
            const ry = dy - 2 * dot * geom.ny;
            const rLen = Math.hypot(rx, ry) || 1;
            ox = hit.x;
            oy = hit.y;
            dx = rx / rLen;
            dy = ry / rLen;
            ignoreMirrorId = mirror.id;
            continue;
          }
        }
        break;
      }
    }

    for (const rec of level.receptors) {
      if (rec.activated) {
        rec.charge = 1;
        continue;
      }
      if (rec.lit) {
        rec.charge = Math.min(1, rec.charge + dt * 1.85);
        if (rec.charge >= 1) {
          rec.activated = true;
          particles.emitBurst(rec.x, rec.y, "#f5c26b", 22);

          if (rec.isCollector) {
            level.collectorActive = true;
            if (audio.playCollectorActivate) audio.playCollectorActivate();
            if (onCollectorActivated) onCollectorActivated();
          } else {
            audio.playGateOpen();
          }

          if (rec.opensGateId) {
            const gate = level.gates.find((g) => g.id === rec.opensGateId);
            if (gate) {
              gate.open = true;
              particles.emitDust(gate.x + gate.w * 0.5, gate.y + gate.h, 12, 1.2);
            }
          }
          if (rec.activatesLiftId) {
            const lift = level.lifts.find((l) => l.id === rec.activatesLiftId);
            if (lift) {
              lift.active = true;
            }
          }
          if (rec.unlocksShardId) {
            const shard = level.shards.find((s) => s.id === rec.unlocksShardId);
            if (shard) {
              shard.locked = false;
              particles.emitBurst(shard.x, shard.y, "#6ce5e8", 16);
            }
          }
          if (rec.unlocksBlockId && level.polarityBlocks) {
            const blk = level.polarityBlocks.find((b) => b.id === rec.unlocksBlockId);
            if (blk && blk.locked) {
              blk.locked = false;
              particles.emitBurst(blk.x + blk.w * 0.5, blk.y + blk.h * 0.5, "#80bfff", 18);
            }
          }
        }
      } else {
        rec.charge = Math.max(0, rec.charge - dt * 1.05);
      }
    }

    for (const gate of level.gates) {
      if (gate.open && gate.slide < 1) {
        gate.slide = Math.min(1, gate.slide + dt * 2.1);
      }
    }

    for (const lift of level.lifts) {
      lift.dy = 0;
      if (!lift.active) continue;
      const plat = level.platforms.find((p) => p.liftId === lift.id);
      if (!plat) continue;

      lift.phase += dt * 0.95;
      // Smooth wave with brief plateau at top & bottom
      const wave = 0.5 - 0.5 * Math.cos(lift.phase);
      const targetY = lift.maxY - wave * (lift.maxY - lift.minY);
      lift.dy = targetY - plat.y;
      plat.y = targetY;
    }
  }

  function updatePolaritySystem(dt, level, player, audio, particles) {
    if (!level.polarityBlocks || level.polarityBlocks.length === 0) return;

    const blocks = level.polarityBlocks;

    // 1. Update portable block physics & pushing
    for (const b of blocks) {
      if (!b.portable || b.locked) continue;

      if (b.held) {
        b.x = Math.max(16, Math.min(level.width - b.w - 16, player.cx + player.facing * 20 - b.w * 0.5));
        b.y = player.y + 6;
        b.vx = 0;
        b.vy = 0;
        continue;
      }

      // Push horizontally when player walks into block on ground
      if (
        player.x < b.x + b.w &&
        player.x + player.w > b.x &&
        player.y + player.h > b.y + 8 &&
        player.y < b.y + b.h - 4
      ) {
        if (Math.abs(player.vx) > 20) {
          const pushDir = player.cx < b.x + b.w * 0.5 ? 1 : -1;
          if (Math.sign(player.vx) === pushDir) {
            b.vx = player.vx * 0.85;
          }
        }
      }

      b.vx *= Math.pow(0.002, dt);
      b.vy = Math.min(720, b.vy + 1300 * dt);

      b.x += b.vx * dt;
      b.x = Math.max(16, Math.min(level.width - b.w - 16, b.x));

      for (const plat of level.platforms) {
        if (plat.type !== "solid" || plat.style === "wall") continue;
        if (!isPlatformActive(plat, level)) continue;
        if (b.x < plat.x + plat.w && b.x + b.w > plat.x && b.y < plat.y + plat.h && b.y + b.h > plat.y) {
          if (b.vx > 0) b.x = plat.x - b.w;
          else if (b.vx < 0) b.x = plat.x + plat.w;
          b.vx = 0;
        }
      }

      const prevBottom = b.y + b.h;
      b.y += b.vy * dt;
      for (const plat of level.platforms) {
        if (!isPlatformActive(plat, level)) continue;
        if (b.x < plat.x + plat.w && b.x + b.w > plat.x && b.y < plat.y + plat.h && b.y + b.h > plat.y) {
          if (plat.type === "solid") {
            if (b.vy > 0) {
              b.y = plat.y - b.h;
              b.vy = 0;
            } else if (b.vy < 0) {
              b.y = plat.y + plat.h;
              b.vy = 0;
            }
          } else if (plat.type === "shelf" && b.vy >= 0 && prevBottom <= plat.y + 8) {
            b.y = plat.y - b.h;
            b.vy = 0;
          }
        }
      }

      if (b.y > level.height + 60 && b.homeX !== undefined) {
        b.x = b.homeX;
        b.y = b.homeY;
        b.vx = 0;
        b.vy = 0;
        particles.emitDust(b.x + b.w * 0.5, b.y + b.h, 10, 1.0);
      }
    }

    // 2. Evaluate opposite-polarity connections & same-polarity repulsion
    const prevConnected = new Set(blocks.filter((b) => b.connected).map((b) => b.id));
    for (const b of blocks) b.connected = false;

    level.polarityLinks = [];
    level.polarityRepels = [];
    level.polarityGuides = [];
    level.energyBridges = [];

    for (let i = 0; i < blocks.length; i++) {
      for (let j = i + 1; j < blocks.length; j++) {
        const a = blocks[i];
        const b = blocks[j];
        if (a.fixed && b.fixed) continue;
        if (a.locked || b.locked) continue;
        const ax = a.x + a.w * 0.5;
        const ay = a.y + a.h * 0.5;
        const bx = b.x + b.w * 0.5;
        const by = b.y + b.h * 0.5;
        const dist = Math.hypot(bx - ax, by - ay);

        if (a.polarity !== b.polarity) {
          const isBridgePair = Boolean(a.bridgeAnchor || b.bridgeAnchor || level.allowFreeBridges);
          const maxRange = isBridgePair ? 335 : 145;
          const maxHeightDiff = isBridgePair ? 44 : 95;

          if (dist <= maxRange && Math.abs(by - ay) <= maxHeightDiff) {
            // Portable bridge pairs stabilize once placed (not while held in midair)
            if (isBridgePair && (a.held || b.held)) {
              level.polarityGuides.push({ a, b, reason: "Drop [E] to stabilize bridge" });
              continue;
            }
            a.connected = true;
            b.connected = true;
            level.polarityLinks.push({ a, b, isBridge: isBridgePair });

            if (isBridgePair) {
              const leftX = Math.min(ax, bx) + 12;
              const rightX = Math.max(ax, bx) - 12;
              const bridgeY = Math.max(a.y, b.y) + 8;
              if (rightX - leftX > 36) {
                level.energyBridges.push({
                  x: leftX,
                  y: bridgeY,
                  w: rightX - leftX,
                  h: 14,
                  type: "solid",
                  style: "energyBridge"
                });
              }
            }
          } else if (isBridgePair && dist <= 450) {
            const reason = Math.abs(by - ay) > maxHeightDiff ? "Align height!" : "Move closer to bridge";
            level.polarityGuides.push({ a, b, reason });
          }
        } else if (dist <= 92 && !a.held && !b.held && (a.portable || b.portable)) {
          level.polarityRepels.push({ a, b });
          const dir = ax < bx ? -1 : 1;
          if (a.portable) a.vx += dir * 320 * dt;
          if (b.portable) b.vx -= dir * 320 * dt;
          audio.playPolarityRepel();
        }
      }
    }

    // 3. Trigger socket rewards & gate states
    for (const b of blocks) {
      if (b.connected && !prevConnected.has(b.id)) {
        audio.playPolarityConnect();
        particles.emitBurst(b.x + b.w * 0.5, b.y + b.h * 0.5, "#d88bff", 14);
      }

      if (b.connected && b.unlocksShardId) {
        const shard = level.shards.find((s) => s.id === b.unlocksShardId);
        if (shard && shard.locked) {
          shard.locked = false;
          particles.emitBurst(shard.x, shard.y, "#6ce5e8", 16);
        }
      }

      if (b.connected && b.opensGateId) {
        const gate = level.gates.find((g) => g.id === b.opensGateId);
        if (gate && !gate.open) {
          gate.open = true;
          audio.playGateOpen();
          particles.emitDust(gate.x + gate.w * 0.5, gate.y + gate.h, 12, 1.2);
        }
      }
    }

    for (const gate of level.gates) {
      if (gate.requiresGroup) {
        const groupNodes = blocks.filter((b) => b.groupId === gate.requiresGroup);
        const allLit = groupNodes.length > 0 && groupNodes.every((b) => b.connected);
        if (allLit && !gate.open) {
          gate.open = true;
          audio.playGateOpen();
          particles.emitDust(gate.x + gate.w * 0.5, gate.y + gate.h, 14, 1.2);
        }
      }
      if (gate.open && gate.slide < 1) {
        gate.slide = Math.min(1, gate.slide + dt * 2.1);
      }
    }
  }

  class Player {
    constructor(spawnX, spawnY) {
      this.w = 30;
      this.h = 46;
      this.spawnX = spawnX;
      this.spawnY = spawnY;
      this.reset();
    }

    reset() {
      this.x = this.spawnX;
      this.y = this.spawnY;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onGround = false;
      this.onShelf = false;
      this.standingLiftId = null;

      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.dropThroughTimer = 0;

      this.walkCycle = 0;
      this.scaleX = 1;
      this.scaleY = 1;
      this.scarfWave = 0;
      this.lanternPulse = 0;
    }

    get cx() {
      return this.x + this.w * 0.5;
    }

    get cy() {
      return this.y + this.h * 0.5;
    }

    update(dt, input, level, audio, particles) {
      // Carry player vertically if riding an active solar lift
      if (this.onGround && this.standingLiftId && level.lifts) {
        const lift = level.lifts.find((l) => l.id === this.standingLiftId);
        if (lift && lift.dy !== 0) {
          this.y += lift.dy;
        }
      }

      const MOVE_SPEED = 275;
      const GROUND_ACCEL = 1900;
      const GROUND_DECEL = 2200;
      const AIR_ACCEL = 1250;
      const AIR_DECEL = 650;
      const GRAVITY_UP = 1180;
      const GRAVITY_DOWN = 1520;
      const JUMP_VEL = -525;
      const MAX_FALL = 760;

      let moveDir = 0;
      if (input.left) moveDir -= 1;
      if (input.right) moveDir += 1;

      if (moveDir !== 0) {
        this.facing = moveDir;
      }

      const accel = this.onGround ? GROUND_ACCEL : AIR_ACCEL;
      const decel = this.onGround ? GROUND_DECEL : AIR_DECEL;
      const targetVx = moveDir * MOVE_SPEED;

      if (moveDir !== 0) {
        if (this.vx < targetVx) {
          this.vx = Math.min(targetVx, this.vx + accel * dt);
        } else if (this.vx > targetVx) {
          this.vx = Math.max(targetVx, this.vx - accel * dt);
        }
      } else if (this.vx > 0) {
        this.vx = Math.max(0, this.vx - decel * dt);
      } else if (this.vx < 0) {
        this.vx = Math.min(0, this.vx + decel * dt);
      }

      if (this.onGround) {
        this.coyoteTimer = 0.13;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (input.jumpPressed) {
        this.jumpBufferTimer = 0.13;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.dropThroughTimer > 0) {
        this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
      }

      if (this.onGround && this.onShelf && input.downPressed) {
        this.dropThroughTimer = 0.2;
        this.onGround = false;
        this.onShelf = false;
        this.y += 4;
        this.vy = 85;
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = JUMP_VEL;
        this.onGround = false;
        this.onShelf = false;
        this.standingLiftId = null;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.scaleX = 0.82;
        this.scaleY = 1.22;
        audio.playJump();
        particles.emitDust(this.cx, this.y + this.h, 7, 1.1);
      }

      if (!input.jumpHeld && this.vy < -170) {
        this.vy *= Math.pow(0.45, dt * 12);
      }

      const grav = this.vy < 0 ? GRAVITY_UP : GRAVITY_DOWN;
      this.vy = Math.min(MAX_FALL, this.vy + grav * dt);

      this.x += this.vx * dt;
      this.x = Math.max(16, Math.min(level.width - this.w - 16, this.x));

      for (const plat of level.platforms) {
        if (plat.type !== "solid") continue;
        if (!isPlatformActive(plat, level)) continue;
        if (this.overlaps(plat)) {
          if (this.vx > 0) {
            this.x = plat.x - this.w;
            this.vx = 0;
          } else if (this.vx < 0) {
            this.x = plat.x + plat.w;
            this.vx = 0;
          }
        }
      }

      const prevBottom = this.y + this.h;
      const wasOnGround = this.onGround;
      const impactVy = this.vy;

      this.y += this.vy * dt;
      this.onGround = false;
      this.onShelf = false;
      this.standingLiftId = null;

      const activeSurfaces = level.energyBridges
        ? level.platforms.concat(level.energyBridges)
        : level.platforms;

      for (const plat of activeSurfaces) {
        if (!isPlatformActive(plat, level)) continue;
        if (!this.overlaps(plat)) continue;

        if (plat.type === "solid") {
          if (this.vy > 0) {
            this.y = plat.y - this.h;
            this.vy = 0;
            this.onGround = true;
            if (plat.liftId) this.standingLiftId = plat.liftId;
          } else if (this.vy < 0) {
            this.y = plat.y + plat.h;
            this.vy = 0;
          }
        } else if (plat.type === "shelf") {
          if (this.dropThroughTimer <= 0 && this.vy >= 0 && prevBottom <= plat.y + 8) {
            this.y = plat.y - this.h;
            this.vy = 0;
            this.onGround = true;
            this.onShelf = true;
          }
        }
      }

      if (!wasOnGround && this.onGround && impactVy > 180) {
        this.scaleX = 1.2;
        this.scaleY = 0.82;
        audio.playLand();
        particles.emitDust(this.cx, this.y + this.h, 8, 1.0);
      }

      if (this.onGround && Math.abs(this.vx) > 45) {
        this.walkCycle += dt * (Math.abs(this.vx) / 36);
        audio.playStep();
        if (Math.random() < dt * 11) {
          particles.emitDust(this.cx - this.facing * 8, this.y + this.h, 1, 0.45);
        }
      } else {
        this.walkCycle = 0;
      }

      this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
      this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);
      this.scarfWave += dt * (3 + Math.abs(this.vx) * 0.03);
      this.lanternPulse += dt * 3.2;

      if (level.checkpoints && this.onGround) {
        for (const cp of level.checkpoints) {
          if (this.x >= cp.x - 20 && cp.x > (level.activeSpawn ? level.activeSpawn.x : this.spawnX)) {
            level.activeSpawn = { x: cp.x, y: cp.y };
          }
        }
      }

      if (this.y > level.height + 120) {
        if (level.activeSpawn) {
          this.spawnX = level.activeSpawn.x;
          this.spawnY = level.activeSpawn.y;
        }
        this.reset();
        particles.emitDust(this.cx, this.y + this.h, 12, 1.2);
      }
    }

    overlaps(rect) {
      return (
        this.x < rect.x + rect.w &&
        this.x + this.w > rect.x &&
        this.y < rect.y + rect.h &&
        this.y + this.h > rect.y
      );
    }
  }

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.motes = [];
      for (let i = 0; i < 65; i++) {
        this.motes.push({
          x: Math.random() * 3400,
          y: 40 + Math.random() * 500,
          r: 1 + Math.random() * 2.2,
          speedY: -6 - Math.random() * 10,
          speedX: -4 + Math.random() * 8,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    emitDust(x, y, count = 6, power = 1) {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.1 + Math.random() * 0.8);
        const speed = (28 + Math.random() * 72) * power;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y - 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.65,
          size: 2.5 + Math.random() * 4,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          color: "rgba(229, 204, 173, 0.7)"
        });
      }
    }

    emitBurst(x, y, color, count = 14) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 55 + Math.random() * 130;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 2.5 + Math.random() * 3.5,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color
        });
      }
    }

    update(dt, worldWidth) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      for (const m of this.motes) {
        m.x += (m.speedX + Math.sin(m.phase) * 4) * dt;
        m.y += m.speedY * dt;
        m.phase += dt * 1.3;
        if (m.y < 30) {
          m.y = 540;
          m.x = Math.random() * worldWidth;
        }
      }
    }

    draw(ctx) {
      for (const m of this.motes) {
        const alpha = 0.2 + 0.22 * Math.sin(m.phase);
        ctx.fillStyle = `rgba(255, 224, 165, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of this.particles) {
        const ratio = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = ratio;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * ratio + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  class WorkshopRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = canvas.width;
      this.height = canvas.height;
    }

    render({ level, player, cameraX, time, particles, nearRelic, nearMirror, nearBlock, heldBlock }) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      this.drawBackdrop(ctx, cameraX, time, level);

      ctx.save();
      ctx.translate(-cameraX, 0);

      this.drawWorkshopArchitecture(ctx, level);
      this.drawSunbeams(ctx, level.sunbeams, time);
      this.drawKilnDome(ctx, level.kilnDome, level.collectorActive, time);
      this.drawBraziers(ctx, level.braziers, level.collectorActive, time);
      this.drawConduits(ctx, level.receptors, time, level.polarityBlocks);
      this.drawPlatforms(ctx, level.platforms, level.gates, level.lifts, level.energyBridges, time);
      this.drawLanterns(ctx, level.lanterns, time);
      this.drawTablets(ctx, level.tablets, player, time);
      this.drawPots(ctx, level.pots);
      this.drawReceptors(ctx, level.receptors, time);
      this.drawMirrors(ctx, level.mirrors, nearMirror, time);
      this.drawPolaritySystem(ctx, level, nearBlock, heldBlock, time);
      this.drawRelics(ctx, level.relics, nearRelic, time);
      this.drawShards(ctx, level.shards, time);
      this.drawKilnGoal(ctx, level.goal, player, time, level);
      this.drawFocusedRays(ctx, level.skylights, time);
      this.drawPlayer(ctx, player, time);
      particles.draw(ctx);

      ctx.restore();
    }

    drawBackdrop(ctx, cameraX, time, level) {
      const sky = ctx.createLinearGradient(0, 0, 0, this.height);
      if (level.phase === 3 || level.phase === 6) {
        sky.addColorStop(0, level.collectorActive ? "#382114" : "#221612");
        sky.addColorStop(0.55, level.collectorActive ? "#4c2b18" : "#2d1d17");
        sky.addColorStop(1, "#180f0b");
      } else if (level.phase === 2) {
        sky.addColorStop(0, "#332016");
        sky.addColorStop(0.55, "#472c1d");
        sky.addColorStop(1, "#1e130e");
      } else {
        sky.addColorStop(0, "#2b1b14");
        sky.addColorStop(0.55, "#3a2419");
        sky.addColorStop(1, "#1e130e");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, this.width, this.height);

      const p1 = -(cameraX * 0.16) % 600;
      ctx.fillStyle =
        level.phase === 3 || level.phase === 6 ? "#3e2418" : level.phase === 2 ? "#593523" : "#4d2f20";
      for (let i = -1; i < 4; i++) {
        const bx = p1 + i * 600;
        ctx.beginPath();
        ctx.moveTo(bx, 420);
        ctx.lineTo(bx + 140, 260);
        ctx.lineTo(bx + 290, 340);
        ctx.lineTo(bx + 440, 235);
        ctx.lineTo(bx + 600, 420);
        ctx.closePath();
        ctx.fill();
      }

      const p2 = -(cameraX * 0.38) % 360;
      ctx.fillStyle = "#241610";
      for (let i = -1; i < 5; i++) {
        const ax = p2 + i * 360;
        ctx.fillRect(ax, 60, 46, 480);
        ctx.beginPath();
        ctx.arc(ax + 180, 175, 134, Math.PI, 0, false);
        ctx.lineWidth = 28;
        ctx.strokeStyle = "#241610";
        ctx.stroke();
      }

      const pulse = (level.collectorActive ? 0.16 : 0.08) + 0.03 * Math.sin(time * 2);
      const glow = ctx.createRadialGradient(this.width * 0.85, 180, 20, this.width * 0.85, 180, 420);
      glow.addColorStop(0, `rgba(245, 194, 107, ${pulse})`);
      glow.addColorStop(1, "rgba(245, 194, 107, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    drawWorkshopArchitecture(ctx, level) {
      ctx.fillStyle = "#19100c";
      ctx.fillRect(0, 0, level.width, 46);

      for (const sky of level.skylights) {
        ctx.fillStyle = "#ffdf9e";
        ctx.fillRect(sky.originX - 24, 34, 48, 12);
      }

      for (let x = 120; x < level.width; x += 260) {
        ctx.fillStyle = "#241610";
        ctx.fillRect(x, 46, 28, 32);
        ctx.strokeStyle = level.collectorActive
          ? "rgba(245, 194, 107, 0.32)"
          : "rgba(217, 107, 67, 0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + 14, 190, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 14, 190, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    drawSunbeams(ctx, sunbeams, time) {
      for (let i = 0; i < sunbeams.length; i++) {
        const b = sunbeams[i];
        const shimmer = b.alpha + Math.sin(time * 1.4 + i) * 0.02;
        const grad = ctx.createLinearGradient(b.x, 0, b.x + b.skew, 540);
        grad.addColorStop(0, `rgba(255, 222, 148, ${shimmer})`);
        grad.addColorStop(1, "rgba(255, 222, 148, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(b.x, 0);
        ctx.lineTo(b.x + b.w, 0);
        ctx.lineTo(b.x + b.w + b.skew, 540);
        ctx.lineTo(b.x + b.skew, 540);
        ctx.closePath();
        ctx.fill();
      }
    }

    drawKilnDome(ctx, dome, active, time) {
      if (!dome) return;
      const cx = dome.x + dome.w * 0.5;
      const bottom = dome.y + dome.h;

      // Twin kiln chimneys
      ctx.fillStyle = "#4d2a1c";
      ctx.fillRect(dome.x + 24, dome.y - 44, 24, 65);
      ctx.fillRect(dome.x + dome.w - 48, dome.y - 44, 24, 65);
      ctx.fillStyle = "#7a442d";
      ctx.fillRect(dome.x + 20, dome.y - 50, 32, 8);
      ctx.fillRect(dome.x + dome.w - 52, dome.y - 50, 32, 8);

      // Beehive terracotta dome body
      ctx.fillStyle = active ? "#7d3d24" : "#523224";
      ctx.beginPath();
      ctx.roundRect(dome.x, dome.y, dome.w, dome.h, [80, 80, 0, 0]);
      ctx.fill();

      ctx.strokeStyle = active ? "#f5c26b" : "#78513c";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner furnace hearth arch
      const hearthW = 72;
      const hearthH = 74;
      ctx.fillStyle = "#1b0e09";
      ctx.beginPath();
      ctx.roundRect(cx - hearthW * 0.5, bottom - hearthH, hearthW, hearthH, [36, 36, 0, 0]);
      ctx.fill();

      if (active) {
        const flick = Math.sin(time * 10) * 4;
        const glow = ctx.createRadialGradient(cx, bottom - 28, 6, cx, bottom - 28, 95);
        glow.addColorStop(0, "rgba(255, 200, 90, 0.72)");
        glow.addColorStop(1, "rgba(255, 110, 35, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, bottom - 28, 95, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ff8c2b";
        ctx.beginPath();
        ctx.moveTo(cx - 24, bottom);
        ctx.quadraticCurveTo(cx + flick, bottom - 68, cx + 24, bottom);
        ctx.fill();

        ctx.fillStyle = "#ffe680";
        ctx.beginPath();
        ctx.moveTo(cx - 12, bottom);
        ctx.quadraticCurveTo(cx - flick * 0.6, bottom - 46, cx + 12, bottom);
        ctx.fill();
      }
    }

    drawBraziers(ctx, braziers, lit, time) {
      for (let i = 0; i < braziers.length; i++) {
        const b = braziers[i];
        ctx.fillStyle = "#5c3926";
        ctx.fillRect(b.x - 14, b.y - 24, 28, 24);
        ctx.fillStyle = "#8a5337";
        ctx.fillRect(b.x - 18, b.y - 30, 36, 8);

        if (lit) {
          const flick = Math.sin(time * 9 + i * 1.7) * 3;
          const halo = ctx.createRadialGradient(b.x, b.y - 42, 4, b.x, b.y - 42, 46);
          halo.addColorStop(0, "rgba(255, 195, 92, 0.5)");
          halo.addColorStop(1, "rgba(255, 130, 40, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(b.x, b.y - 42, 46, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#ff9f43";
          ctx.beginPath();
          ctx.moveTo(b.x - 11, b.y - 30);
          ctx.quadraticCurveTo(b.x + flick, b.y - 60, b.x + 11, b.y - 30);
          ctx.fill();

          ctx.fillStyle = "#ffeaa7";
          ctx.beginPath();
          ctx.moveTo(b.x - 5, b.y - 30);
          ctx.quadraticCurveTo(b.x - flick * 0.5, b.y - 48, b.x + 5, b.y - 30);
          ctx.fill();
        }
      }
    }

    drawConduits(ctx, receptors, time, polarityBlocks = []) {
      for (const rec of receptors) {
        if (!rec.conduitPoints || rec.conduitPoints.length < 2) continue;
        ctx.save();
        ctx.lineWidth = rec.isCollector ? 7 : 5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const pulse = rec.activated ? 0.78 + 0.22 * Math.sin(time * 5) : 1;
        ctx.strokeStyle = rec.activated
          ? `rgba(255, 212, 102, ${pulse.toFixed(3)})`
          : "rgba(181, 134, 86, 0.35)";
        ctx.beginPath();
        ctx.moveTo(rec.conduitPoints[0][0], rec.conduitPoints[0][1]);
        for (let i = 1; i < rec.conduitPoints.length; i++) {
          ctx.lineTo(rec.conduitPoints[i][0], rec.conduitPoints[i][1]);
        }
        ctx.stroke();
        ctx.restore();
      }

      for (const blk of polarityBlocks) {
        if (!blk.conduitPoints || blk.conduitPoints.length < 2) continue;
        ctx.save();
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const pulse = blk.connected ? 0.8 + 0.2 * Math.sin(time * 6) : 1;
        ctx.strokeStyle = blk.connected
          ? `rgba(214, 138, 255, ${pulse.toFixed(3)})`
          : "rgba(181, 134, 86, 0.32)";
        ctx.beginPath();
        ctx.moveTo(blk.conduitPoints[0][0], blk.conduitPoints[0][1]);
        for (let i = 1; i < blk.conduitPoints.length; i++) {
          ctx.lineTo(blk.conduitPoints[i][0], blk.conduitPoints[i][1]);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    drawPlatforms(ctx, platforms, gates, lifts, energyBridges = [], time = 0) {
      for (const p of platforms) {
        if (p.style === "wall") continue;

        if (p.style === "gate") {
          const gate = gates.find((g) => g.id === p.gateId);
          const slide = gate ? gate.slide : 0;
          const drawY = p.y - slide * (p.h - 10);
          const drawH = p.h * (1 - slide * 0.92);

          ctx.fillStyle = gate && gate.open ? "#916b43" : "#6f442c";
          ctx.fillRect(p.x, drawY, p.w, drawH);
          ctx.strokeStyle = gate && gate.open ? "#f5c26b" : "#b87a4b";
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x + 1, drawY + 1, p.w - 2, Math.max(4, drawH - 2));
          continue;
        }

        if (p.style === "lift") {
          const lift = lifts.find((l) => l.id === p.liftId);
          const active = lift && lift.active;
          ctx.fillStyle = active ? "#a8643a" : "#5e3e2d";
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = active ? "#f5c26b" : "#87614a";
          ctx.fillRect(p.x, p.y, p.w, 5);
          ctx.strokeStyle = active ? "rgba(255, 224, 130, 0.55)" : "rgba(255, 245, 232, 0.15)";
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
          continue;
        }

        if (p.type === "shelf") {
          ctx.fillStyle = "#8a5634";
          ctx.fillRect(p.x, p.y, p.w, p.h);

          ctx.fillStyle = "#b87a4b";
          ctx.fillRect(p.x, p.y, p.w, 5);

          ctx.fillStyle = "#5c361e";
          ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);

          ctx.fillStyle = "#4d2c18";
          for (let sx = p.x + 18; sx < p.x + p.w - 14; sx += 32) {
            ctx.fillRect(sx, p.y + 4, 4, p.h - 6);
          }
          ctx.fillStyle = "#694127";
          ctx.fillRect(p.x + 8, p.y + p.h, 8, 10);
          ctx.fillRect(p.x + p.w - 16, p.y + p.h, 8, 10);
        } else {
          const isTerracotta = p.style === "terracotta" || p.style === "pillar";
          const isClayPit = p.style === "claypit";

          const baseColor = isClayPit ? "#4b3124" : isTerracotta ? "#8d472f" : "#5a3d2e";
          const topColor = isClayPit ? "#7d533c" : isTerracotta ? "#c66945" : "#87614a";

          ctx.fillStyle = baseColor;
          ctx.fillRect(p.x, p.y, p.w, p.h);

          ctx.fillStyle = topColor;
          ctx.fillRect(p.x, p.y, p.w, 10);

          ctx.strokeStyle = "rgba(25, 14, 10, 0.35)";
          ctx.lineWidth = 2;
          for (let bx = p.x + 36; bx < p.x + p.w - 8; bx += 42) {
            ctx.beginPath();
            ctx.moveTo(bx, p.y + 10);
            ctx.lineTo(bx, p.y + Math.min(p.h, 48));
            ctx.stroke();
          }
        }
      }

      for (const eb of energyBridges) {
        const pulse = 0.75 + 0.2 * Math.sin(time * 6);
        const grad = ctx.createLinearGradient(eb.x, eb.y, eb.x + eb.w, eb.y);
        grad.addColorStop(0, `rgba(255, 95, 95, ${pulse.toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(225, 145, 255, ${pulse.toFixed(3)})`);
        grad.addColorStop(1, `rgba(82, 172, 255, ${pulse.toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(eb.x, eb.y, eb.w, eb.h);

        ctx.fillStyle = "rgba(255, 245, 255, 0.85)";
        ctx.fillRect(eb.x, eb.y, eb.w, 3);
      }
    }

    drawPolaritySystem(ctx, level, nearBlock, heldBlock, time) {
      if (!level.polarityBlocks || level.polarityBlocks.length === 0) return;

      // Faint dotted alignment guides when positioning bridge blocks
      if (level.polarityGuides) {
        for (const g of level.polarityGuides) {
          const ax = g.a.x + g.a.w * 0.5;
          const ay = g.a.y + g.a.h * 0.5;
          const bx = g.b.x + g.b.w * 0.5;
          const by = g.b.y + g.b.h * 0.5;
          const mx = (ax + bx) * 0.5;
          const my = Math.min(ay, by) - 18;

          ctx.save();
          ctx.strokeStyle = "rgba(245, 194, 107, 0.45)";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = "rgba(24, 16, 12, 0.85)";
          ctx.beginPath();
          ctx.roundRect(mx - 68, my - 11, 136, 20, 5);
          ctx.fill();
          ctx.fillStyle = "#f5c26b";
          ctx.font = "bold 10px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(g.reason, mx, my + 2.5);
          ctx.restore();
        }
      }

      for (const link of level.polarityLinks) {
        const ax = link.a.x + link.a.w * 0.5;
        const ay = link.a.y + link.a.h * 0.5;
        const bx = link.b.x + link.b.w * 0.5;
        const by = link.b.y + link.b.h * 0.5;

        ctx.save();
        const grad = ctx.createLinearGradient(ax, ay, bx, by);
        grad.addColorStop(0, link.a.polarity === "+" ? "#ff6b6b" : "#54a0ff");
        grad.addColorStop(0.5, "#e08aff");
        grad.addColorStop(1, link.b.polarity === "+" ? "#ff6b6b" : "#54a0ff");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 4;
        ctx.beginPath();
        const steps = 10;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const px = ax + (bx - ax) * t;
          const py = ay + (by - ay) * t + Math.sin(t * Math.PI * 3 + time * 14) * (s === 0 || s === steps ? 0 : 4.5);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      for (const rep of level.polarityRepels) {
        const ax = rep.a.x + rep.a.w * 0.5;
        const ay = rep.a.y + rep.a.h * 0.5;
        const bx = rep.b.x + rep.b.w * 0.5;
        const by = rep.b.y + rep.b.h * 0.5;
        const mx = (ax + bx) * 0.5;
        const my = Math.min(ay, by) - 26;

        ctx.save();
        ctx.strokeStyle = "#ff9f43";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(24, 16, 12, 0.92)";
        ctx.beginPath();
        ctx.roundRect(mx - 62, my - 12, 124, 22, 6);
        ctx.fill();
        ctx.fillStyle = "#ff9f43";
        ctx.font = "bold 10.5px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Same Polarity Repels!", mx, my + 2.5);
        ctx.restore();
      }

      for (const b of level.polarityBlocks) {
        const isPos = b.polarity === "+";
        const cx = b.x + b.w * 0.5;
        const cy = b.y + b.h * 0.5;
        const mainColor = isPos ? "#d64545" : "#2f7de1";
        const brightColor = isPos ? "#ff8a80" : "#80bfff";

        if (b.connected) {
          const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 38);
          glow.addColorStop(0, isPos ? "rgba(255, 110, 110, 0.45)" : "rgba(95, 175, 255, 0.45)");
          glow.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, 38, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        if (b.fixed) {
          ctx.fillStyle = "#4b362b";
          ctx.beginPath();
          ctx.roundRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6, 8);
          ctx.fill();
        }

        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 7);
        ctx.fill();

        ctx.strokeStyle = b.connected ? "#ffffff" : brightColor;
        ctx.lineWidth = b.connected ? 2.5 : 2;
        ctx.stroke();

        ctx.strokeStyle = "#fff8f0";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy);
        ctx.lineTo(cx + 8, cy);
        if (isPos) {
          ctx.moveTo(cx, cy - 8);
          ctx.lineTo(cx, cy + 8);
        }
        ctx.stroke();

        if (b.locked) {
          ctx.strokeStyle = "#f5c26b";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10);
          ctx.setLineDash([]);
        }
        ctx.restore();

        if (b.portable && !b.locked && !b.held && nearBlock && nearBlock.id === b.id && !heldBlock) {
          const py = b.y - 18 + Math.sin(time * 4) * 2.5;
          ctx.fillStyle = "rgba(24, 16, 12, 0.92)";
          ctx.strokeStyle = brightColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(cx - 46, py - 12, 92, 22, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = brightColor;
          ctx.font = "bold 11px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`[E] Carry (${b.polarity})`, cx, py + 2.5);
        }
      }

      if (heldBlock) {
        const cx = heldBlock.x + heldBlock.w * 0.5;
        const py = heldBlock.y - 16;
        ctx.fillStyle = "rgba(24, 16, 12, 0.88)";
        ctx.beginPath();
        ctx.roundRect(cx - 34, py - 10, 68, 19, 5);
        ctx.fill();
        ctx.fillStyle = "#f5c26b";
        ctx.font = "bold 10.5px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[E] Drop", cx, py + 2.5);
      }
    }

    drawLanterns(ctx, lanterns, time) {
      for (let i = 0; i < lanterns.length; i++) {
        const l = lanterns[i];
        const sway = Math.sin(time * 1.7 + i * 1.3) * 5;
        const bx = l.x + sway;
        const by = l.y + l.len;

        ctx.strokeStyle = "#4b3326";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(l.x, 46);
        ctx.lineTo(bx, by);
        ctx.stroke();

        const halo = ctx.createRadialGradient(bx, by + 10, 4, bx, by + 10, 46);
        halo.addColorStop(0, "rgba(245, 194, 107, 0.35)");
        halo.addColorStop(1, "rgba(245, 194, 107, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(bx, by + 10, 46, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#b45937";
        ctx.beginPath();
        ctx.ellipse(bx, by + 10, 10, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffd685";
        ctx.beginPath();
        ctx.arc(bx, by + 10, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawTablets(ctx, tablets, player, time) {
      for (const t of tablets) {
        const near = Math.hypot(player.cx - t.x, player.y + player.h - t.y) < 120;
        ctx.fillStyle = near ? "#8f6b53" : "#6c503e";
        ctx.fillRect(t.x - 14, t.y - 44, 28, 44);
        ctx.fillStyle = near ? "#f5c26b" : "#b89066";
        ctx.fillRect(t.x - 8, t.y - 35, 16, 4);
        ctx.fillRect(t.x - 8, t.y - 26, 12, 4);

        if (near) {
          const bob = Math.sin(time * 4) * 3;
          ctx.fillStyle = "rgba(245, 194, 107, 0.9)";
          ctx.beginPath();
          ctx.arc(t.x, t.y - 58 + bob, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawPots(ctx, pots) {
      for (const pot of pots) {
        if (pot.broken) {
          ctx.fillStyle = "#a85233";
          ctx.fillRect(pot.x - 10, pot.y - 4, 6, 4);
          ctx.fillRect(pot.x + 4, pot.y - 3, 7, 3);
          continue;
        }
        const h = pot.variant === 1 ? 26 : pot.variant === 2 ? 22 : 20;
        const w = pot.variant === 2 ? 12 : 10;

        ctx.fillStyle = "#bd5f3c";
        ctx.beginPath();
        ctx.ellipse(pot.x, pot.y - h * 0.45, w, h * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#de8059";
        ctx.fillRect(pot.x - w * 0.55, pot.y - h, w * 1.1, 4);
      }
    }

    drawReceptors(ctx, receptors, time) {
      for (const r of receptors) {
        const active = r.activated;
        const isCollector = r.kind === "collector";
        const glowAlpha = active ? 0.65 : r.lit ? 0.48 : 0.14;
        const glowR = r.radius + (isCollector ? 38 : 20);

        const glow = ctx.createRadialGradient(r.x, r.y, 4, r.x, r.y, glowR);
        glow.addColorStop(0, `rgba(255, 214, 110, ${glowAlpha})`);
        glow.addColorStop(1, "rgba(255, 214, 110, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(r.x, r.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        if (isCollector) {
          // Ceramic parabolic collector petals surrounding the core
          ctx.save();
          ctx.translate(r.x, r.y);
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI * 2 * i) / 6 + (active ? time * 0.25 : 0);
            ctx.save();
            ctx.rotate(a);
            ctx.fillStyle = active ? "#f4e6d2" : "#9c7b63";
            ctx.beginPath();
            ctx.ellipse(0, -r.radius - 10, 7, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        ctx.fillStyle = "#4b3022";
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = active ? "#ffd97d" : "#b48249";
        ctx.lineWidth = isCollector ? 4 : 3;
        ctx.stroke();

        if (r.charge > 0) {
          ctx.strokeStyle = "#fff1a8";
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius - 4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * r.charge);
          ctx.stroke();
        }

        const pulse = active ? 1 + Math.sin(time * 5) * 0.1 : 1;
        ctx.fillStyle = active ? "#ffe680" : r.lit ? "#f5c26b" : "#7b5a3c";
        ctx.beginPath();
        ctx.arc(r.x, r.y, (isCollector ? 13 : 9) * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawMirrors(ctx, mirrors, nearMirror, time) {
      for (const m of mirrors) {
        const g = getMirrorGeometry(m);
        const isNear = nearMirror && nearMirror.id === m.id;

        ctx.fillStyle = "#5c3f2e";
        ctx.fillRect(m.x - 14, m.pivotY, 28, m.baseY - m.pivotY);
        ctx.fillStyle = "#b5844b";
        ctx.fillRect(m.x - 18, m.baseY - 7, 36, 7);

        if (isNear) {
          ctx.save();
          ctx.strokeStyle = "rgba(245, 194, 107, 0.35)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(m.x, m.pivotY, m.radius + 14, -Math.PI * 0.92, -Math.PI * 0.08);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(m.x, m.pivotY);
          ctx.lineTo(m.x + g.nx * (m.radius + 14), m.pivotY + g.ny * (m.radius + 14));
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = "#7c5230";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(g.x1 - g.nx * 3, g.y1 - g.ny * 3);
        ctx.lineTo(g.x2 - g.nx * 3, g.y2 - g.ny * 3);
        ctx.stroke();

        ctx.strokeStyle = isNear ? "#ffe29a" : "#f2c166";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(g.x1, g.y1);
        ctx.lineTo(g.x2, g.y2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "#c98b44";
        ctx.beginPath();
        ctx.arc(m.x, m.pivotY, 6, 0, Math.PI * 2);
        ctx.fill();

        if (isNear) {
          const deg = Math.round((m.angle * 180) / Math.PI);
          const sign = deg > 0 ? `+${deg}°` : `${deg}°`;
          const py = m.pivotY - 56 + Math.sin(time * 4) * 2.5;

          ctx.fillStyle = "rgba(24, 16, 12, 0.92)";
          ctx.strokeStyle = "#f5c26b";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(m.x - 66, py - 14, 132, 26, 7);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#f5c26b";
          ctx.font = "bold 11px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`[Q / E] Rotate (${sign})`, m.x, py + 3);
        }
      }
    }

    drawFocusedRays(ctx, skylights, time) {
      for (const sky of skylights) {
        for (const seg of sky.segments) {
          const pulse = 0.88 + 0.12 * Math.sin(time * 8);
          ctx.save();
          ctx.lineCap = "round";

          ctx.strokeStyle =
            seg.kind === "reflected"
              ? `rgba(255, 214, 110, ${(0.28 * pulse).toFixed(3)})`
              : `rgba(255, 226, 145, ${(0.22 * pulse).toFixed(3)})`;
          ctx.lineWidth = seg.kind === "reflected" ? 16 : 18;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          ctx.strokeStyle =
            seg.kind === "reflected"
              ? `rgba(255, 245, 195, ${(0.9 * pulse).toFixed(3)})`
              : `rgba(255, 240, 180, ${(0.75 * pulse).toFixed(3)})`;
          ctx.lineWidth = seg.kind === "reflected" ? 4.5 : 4;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          const flareR = seg.kind === "reflected" ? 12 : 10;
          const flare = ctx.createRadialGradient(seg.x2, seg.y2, 1, seg.x2, seg.y2, flareR);
          flare.addColorStop(0, "rgba(255, 250, 220, 0.95)");
          flare.addColorStop(1, "rgba(255, 214, 110, 0)");
          ctx.fillStyle = flare;
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, flareR, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }
    }

    drawRelics(ctx, relics, nearRelic, time) {
      for (const r of relics) {
        const pulse = 0.55 + 0.35 * Math.sin(time * 3.4);
        if (!r.examined) {
          const glow = ctx.createRadialGradient(r.x, r.y - 24, 4, r.x, r.y - 24, 34);
          glow.addColorStop(0, `rgba(245, 194, 107, ${0.35 * pulse})`);
          glow.addColorStop(1, "rgba(245, 194, 107, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(r.x, r.y - 24, 34, 0, Math.PI * 2);
          ctx.fill();
        }

        if (r.kind === "wheel") {
          ctx.fillStyle = "#7a5b48";
          ctx.fillRect(r.x - 18, r.y - 18, 36, 18);
          ctx.fillStyle = "#a6856c";
          ctx.fillRect(r.x - 24, r.y - 26, 48, 8);
          ctx.fillStyle = "#c86d49";
          ctx.fillRect(r.x - 9, r.y - 38, 18, 12);
        } else if (r.kind === "amphorae") {
          ctx.fillStyle = "#6c4833";
          ctx.fillRect(r.x - 24, r.y - 36, 48, 36);
          ctx.fillStyle = "#c96a45";
          ctx.beginPath();
          ctx.ellipse(r.x - 10, r.y - 20, 8, 14, 0, 0, Math.PI * 2);
          ctx.ellipse(r.x + 11, r.y - 18, 7, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#6b4730";
          ctx.fillRect(r.x - 16, r.y - 32, 32, 32);
          ctx.fillStyle = "#ead4b0";
          ctx.fillRect(r.x - 20, r.y - 38, 40, 10);
          ctx.fillStyle = "#d96b43";
          ctx.beginPath();
          ctx.arc(r.x, r.y - 33, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (nearRelic && nearRelic.id === r.id) {
          const py = r.y - 58 + Math.sin(time * 4) * 3;
          ctx.fillStyle = "rgba(24, 16, 12, 0.92)";
          ctx.strokeStyle = "#f5c26b";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(r.x - 42, py - 13, 84, 24, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#f5c26b";
          ctx.font = "bold 11px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(r.examined ? "[E] Read Again" : "[E] Inspect", r.x, py + 3);
        }
      }
    }

    drawShards(ctx, shards, time) {
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        if (s.collected) continue;

        const bob = Math.sin(time * 3.2 + i) * 5;
        const sy = s.y + bob;

        if (s.locked) {
          ctx.strokeStyle = "rgba(245, 194, 107, 0.8)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(s.x, sy, 15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "rgba(108, 229, 232, 0.35)";
          ctx.beginPath();
          ctx.arc(s.x, sy, 6, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const aura = ctx.createRadialGradient(s.x, sy, 2, s.x, sy, 24);
        aura.addColorStop(0, "rgba(108, 229, 232, 0.45)");
        aura.addColorStop(1, "rgba(108, 229, 232, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(s.x, sy, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#6ce5e8";
        ctx.beginPath();
        ctx.moveTo(s.x, sy - 11);
        ctx.lineTo(s.x + 8, sy);
        ctx.lineTo(s.x, sy + 11);
        ctx.lineTo(s.x - 8, sy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#e6ffff";
        ctx.beginPath();
        ctx.moveTo(s.x, sy - 6);
        ctx.lineTo(s.x + 3.5, sy);
        ctx.lineTo(s.x, sy + 6);
        ctx.lineTo(s.x - 3.5, sy);
        ctx.closePath();
        ctx.fill();
      }
    }

    drawKilnGoal(ctx, goal, player, time, level) {
      const cx = goal.x + goal.w * 0.5;
      const dist = Math.abs(player.cx - cx);
      const proximity = Math.max(0.35, Math.min(1, 1 - dist / 450));
      const energyBoost = level.collectorActive ? 1.15 : 1;

      ctx.fillStyle = "#7a3b25";
      ctx.beginPath();
      ctx.roundRect(goal.x - 16, goal.y - 24, goal.w + 32, goal.h + 24, [58, 58, 0, 0]);
      ctx.fill();

      const portalGrad = ctx.createLinearGradient(cx, goal.y, cx, goal.y + goal.h);
      portalGrad.addColorStop(0, `rgba(255, 214, 130, ${Math.min(1, 0.85 * proximity * energyBoost)})`);
      portalGrad.addColorStop(1, `rgba(217, 107, 67, ${0.55 * proximity})`);
      ctx.fillStyle = portalGrad;
      ctx.beginPath();
      ctx.roundRect(goal.x, goal.y, goal.w, goal.h, [46, 46, 0, 0]);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, goal.y - 2);
      ctx.rotate(time * (level.collectorActive ? 1.4 : 0.5));
      ctx.strokeStyle = "#f5c26b";
      ctx.lineWidth = 2;
      for (let a = 0; a < 8; a++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(18, 0);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#f5c26b";
      ctx.beginPath();
      ctx.arc(cx, goal.y - 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    drawPlayer(ctx, p, time) {
      ctx.save();
      ctx.translate(p.cx, p.y + p.h);
      ctx.scale(p.facing * p.scaleX, p.scaleY);

      const stride = p.onGround ? Math.sin(p.walkCycle * 2.2) * 5 : 4;

      ctx.strokeStyle = "#e07b4f";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -30);
      ctx.quadraticCurveTo(
        -16,
        -29 + Math.sin(p.scarfWave) * 4,
        -24,
        -23 + Math.cos(p.scarfWave * 1.2) * 5
      );
      ctx.stroke();

      ctx.strokeStyle = "#2d1d16";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-4 - stride, -2);
      ctx.moveTo(4, -14);
      ctx.lineTo(4 + stride, -2);
      ctx.stroke();

      ctx.fillStyle = "#c9623d";
      ctx.beginPath();
      ctx.moveTo(-11, -12);
      ctx.lineTo(-8, -32);
      ctx.lineTo(8, -32);
      ctx.lineTo(11, -12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#f0d9bc";
      ctx.beginPath();
      ctx.arc(1, -38, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#9b4528";
      ctx.beginPath();
      ctx.arc(-1, -39, 9.5, Math.PI * 0.72, Math.PI * 2.05);
      ctx.fill();

      ctx.fillStyle = "#241610";
      ctx.beginPath();
      ctx.arc(5, -38, 1.5, 0, Math.PI * 2);
      ctx.fill();

      const glowRadius = 22 + Math.sin(p.lanternPulse + time) * 3;
      const lg = ctx.createRadialGradient(14, -22, 2, 14, -22, glowRadius);
      lg.addColorStop(0, "rgba(255, 221, 130, 0.55)");
      lg.addColorStop(1, "rgba(255, 221, 130, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(14, -22, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f5c26b";
      ctx.fillRect(11, -25, 6, 7);

      ctx.restore();
    }
  }

  const canvas = document.getElementById("game-canvas");
  const phaseTitleEl = document.getElementById("phase-title");
  const selectP1Btn = document.getElementById("select-p1-btn");
  const selectP2Btn = document.getElementById("select-p2-btn");
  const selectP3Btn = document.getElementById("select-p3-btn");
  const selectP4Btn = document.getElementById("select-p4-btn");
  const selectP5Btn = document.getElementById("select-p5-btn");
  const selectP6Btn = document.getElementById("select-p6-btn");

  const startOverlay = document.getElementById("start-overlay");
  const startHeadingEl = document.getElementById("start-heading");
  const startDescEl = document.getElementById("start-desc");
  const pauseOverlay = document.getElementById("pause-overlay");
  const completeOverlay = document.getElementById("complete-overlay");

  const completeKickerEl = document.getElementById("complete-kicker");
  const completeHeadingEl = document.getElementById("complete-heading");
  const completeDescEl = document.getElementById("complete-desc");

  const startBtn = document.getElementById("start-btn");
  const startP2Btn = document.getElementById("start-p2-btn");
  const startP3Btn = document.getElementById("start-p3-btn");
  const startP4Btn = document.getElementById("start-p4-btn");
  const startP5Btn = document.getElementById("start-p5-btn");
  const startP6Btn = document.getElementById("start-p6-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const pauseResetBtn = document.getElementById("pause-reset-btn");
  const nextPhaseBtn = document.getElementById("next-phase-btn");
  const replayBtn = document.getElementById("replay-btn");
  const resetBtn = document.getElementById("reset-btn");
  const audioToggleBtn = document.getElementById("audio-toggle");

  const shardCountEl = document.getElementById("shard-count");
  const relicCountEl = document.getElementById("relic-count");
  const progressPctEl = document.getElementById("progress-pct");

  const loreBanner = document.getElementById("lore-banner");
  const loreTagEl = document.getElementById("lore-tag");
  const loreTitleEl = document.getElementById("lore-title");
  const loreBodyEl = document.getElementById("lore-body");

  const finalShardsEl = document.getElementById("final-shards");
  const finalRelicsEl = document.getElementById("final-relics");
  const finalTimeEl = document.getElementById("final-time");

  const audio = new SoundEngine();
  const renderer = new WorkshopRenderer(canvas);

  let currentPhase = 1;
  let level = createLevel(currentPhase);
  let player = new Player(level.spawn.x, level.spawn.y);
  let particles = new ParticleSystem();

  let state = "start";
  let cameraX = 0;
  let worldTime = 0;
  let runElapsed = 0;
  let lastTimestamp = 0;
  let manualLoreTimer = 0;
  let activeLore = null;

  const keys = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpJustPressed: false,
    downJustPressed: false,
    interactJustPressed: false,
    rotateCCW: false,
    rotateCW: false
  };

  function showLore(tag, title, body, duration = 0) {
    if (
      activeLore &&
      activeLore.tag === tag &&
      activeLore.title === title &&
      activeLore.body === body
    ) {
      if (duration > 0) manualLoreTimer = duration;
      return;
    }
    activeLore = { tag, title, body };
    loreTagEl.textContent = tag;
    loreTitleEl.textContent = title;
    loreBodyEl.textContent = body;
    loreBanner.classList.remove("hidden");
    if (duration > 0) {
      manualLoreTimer = duration;
    }
  }

  function hideLore() {
    if (!activeLore) return;
    activeLore = null;
    loreBanner.classList.add("hidden");
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  function syncPhaseUI() {
    phaseTitleEl.textContent = level.title;
    selectP1Btn.classList.toggle("active", currentPhase === 1);
    selectP2Btn.classList.toggle("active", currentPhase === 2);
    selectP3Btn.classList.toggle("active", currentPhase === 3);
    selectP4Btn.classList.toggle("active", currentPhase === 4);
    selectP5Btn.classList.toggle("active", currentPhase === 5);
    selectP6Btn.classList.toggle("active", currentPhase === 6);

    startHeadingEl.textContent = level.startHeading;
    startDescEl.textContent = level.startDesc;
    startBtn.textContent = `Begin Phase ${currentPhase}`;
    startP2Btn.classList.toggle("hidden", currentPhase === 2);
    startP3Btn.classList.toggle("hidden", currentPhase === 3);
    startP4Btn.classList.toggle("hidden", currentPhase === 4);
    startP5Btn.classList.toggle("hidden", currentPhase === 5);
    startP6Btn.classList.toggle("hidden", currentPhase === 6);
  }

  function updateHud() {
    const collected = level.shards.filter((s) => s.collected).length;
    const examined = level.relics.filter((r) => r.examined).length;
    shardCountEl.textContent = `${collected} / ${level.shards.length}`;
    relicCountEl.textContent = `${examined} / ${level.relics.length}`;

    const goalCenter = level.goal.x + level.goal.w * 0.5;
    const pct = Math.max(
      0,
      Math.min(100, Math.round(((player.cx - level.spawn.x) / (goalCenter - level.spawn.x)) * 100))
    );
    progressPctEl.textContent = `${pct}%`;
  }

  function loadPhase(phase, enterPlaying = true) {
    currentPhase = phase;
    level = createLevel(currentPhase);
    player = new Player(level.spawn.x, level.spawn.y);
    particles = new ParticleSystem();
    cameraX = 0;
    runElapsed = 0;
    manualLoreTimer = 0;
    hideLore();
    syncPhaseUI();

    if (level.skylights.length > 0) {
      updateSunOptics(0, level, audio, particles);
    }

    pauseOverlay.classList.add("hidden");
    completeOverlay.classList.add("hidden");
    if (enterPlaying) {
      startOverlay.classList.add("hidden");
      state = "playing";
      canvas.focus();
    } else {
      startOverlay.classList.remove("hidden");
      state = "start";
    }
    updateHud();
  }

  function beginGame(phase = currentPhase) {
    audio.ensureContext();
    if (phase !== currentPhase) {
      loadPhase(phase, true);
    } else {
      startOverlay.classList.add("hidden");
      state = "playing";
      canvas.focus();
    }
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseOverlay.classList.remove("hidden");
    } else if (state === "paused") {
      state = "playing";
      pauseOverlay.classList.add("hidden");
      canvas.focus();
    }
  }

  function completePhase() {
    state = "complete";
    audio.playComplete();
    hideLore();

    const collected = level.shards.filter((s) => s.collected).length;
    const examined = level.relics.filter((r) => r.examined).length;
    completeKickerEl.textContent = level.completeKicker;
    completeHeadingEl.textContent = level.completeHeading;
    completeDescEl.textContent = level.completeDesc;
    finalShardsEl.textContent = `${collected} / ${level.shards.length}`;
    finalRelicsEl.textContent = `${examined} / ${level.relics.length}`;
    finalTimeEl.textContent = formatTime(runElapsed);

    if (currentPhase < 6) {
      nextPhaseBtn.textContent = `Continue to Phase ${currentPhase + 1}`;
      nextPhaseBtn.classList.remove("hidden");
    } else {
      nextPhaseBtn.classList.add("hidden");
    }
    completeOverlay.classList.remove("hidden");
  }

  function handleKeyDown(e) {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === "KeyA" || e.code === "ArrowLeft") keys.left = true;
    if (e.code === "KeyD" || e.code === "ArrowRight") keys.right = true;

    if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
      if (!keys.jumpHeld) keys.jumpJustPressed = true;
      keys.jumpHeld = true;
    }

    if (e.code === "KeyS" || e.code === "ArrowDown") {
      if (!e.repeat) keys.downJustPressed = true;
    }

    if (e.code === "KeyE") {
      if (!e.repeat) keys.interactJustPressed = true;
      keys.rotateCW = true;
    }

    if (e.code === "KeyQ") {
      keys.rotateCCW = true;
    }

    if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
      if (state === "playing" || state === "paused") togglePause();
    }

    if (e.code === "KeyR" && !e.repeat && state !== "start") {
      loadPhase(currentPhase, true);
    }

    if (e.code === "KeyM" && !e.repeat) {
      const muted = audio.toggleMute();
      audioToggleBtn.textContent = muted ? "🔇" : "🔊";
    }

    if (e.code === "Enter" && state === "start") {
      beginGame(currentPhase);
    }
  }

  function handleKeyUp(e) {
    if (e.code === "KeyA" || e.code === "ArrowLeft") keys.left = false;
    if (e.code === "KeyD" || e.code === "ArrowRight") keys.right = false;
    if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
      keys.jumpHeld = false;
    }
    if (e.code === "KeyE") keys.rotateCW = false;
    if (e.code === "KeyQ") keys.rotateCCW = false;
  }

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);

  selectP1Btn.addEventListener("click", () => loadPhase(1, true));
  selectP2Btn.addEventListener("click", () => loadPhase(2, true));
  selectP3Btn.addEventListener("click", () => loadPhase(3, true));
  selectP4Btn.addEventListener("click", () => loadPhase(4, true));
  selectP5Btn.addEventListener("click", () => loadPhase(5, true));
  selectP6Btn.addEventListener("click", () => loadPhase(6, true));

  startBtn.addEventListener("click", () => beginGame(currentPhase));
  startP2Btn.addEventListener("click", () => beginGame(2));
  startP3Btn.addEventListener("click", () => beginGame(3));
  startP4Btn.addEventListener("click", () => beginGame(4));
  startP5Btn.addEventListener("click", () => beginGame(5));
  startP6Btn.addEventListener("click", () => beginGame(6));
  resumeBtn.addEventListener("click", togglePause);
  pauseResetBtn.addEventListener("click", () => loadPhase(currentPhase, true));
  nextPhaseBtn.addEventListener("click", () => {
    if (currentPhase < 6) loadPhase(currentPhase + 1, true);
  });
  replayBtn.addEventListener("click", () => loadPhase(currentPhase, true));
  resetBtn.addEventListener("click", () => loadPhase(currentPhase, true));

  audioToggleBtn.addEventListener("click", () => {
    const muted = audio.toggleMute();
    audioToggleBtn.textContent = muted ? "🔇" : "🔊";
    canvas.focus();
  });

  function findNearbyRelic() {
    let closest = null;
    let bestDist = 72;
    for (const r of level.relics) {
      const d = Math.hypot(player.cx - r.x, player.y + player.h - r.y);
      if (d < bestDist) {
        bestDist = d;
        closest = r;
      }
    }
    return closest;
  }

  function findNearbyMirror() {
    let closest = null;
    let bestDist = 76;
    for (const m of level.mirrors) {
      const d = Math.hypot(player.cx - m.x, player.y + player.h - m.baseY);
      if (d < bestDist) {
        bestDist = d;
        closest = m;
      }
    }
    return closest;
  }

  function findNearbyBlock() {
    if (!level.polarityBlocks) return null;
    let closest = null;
    let bestDist = 66;
    for (const b of level.polarityBlocks) {
      if (!b.portable || b.held || b.locked) continue;
      const d = Math.hypot(player.cx - (b.x + b.w * 0.5), player.cy - (b.y + b.h * 0.5));
      if (d < bestDist) {
        bestDist = d;
        closest = b;
      }
    }
    return closest;
  }

  function getHeldBlock() {
    if (!level.polarityBlocks) return null;
    return level.polarityBlocks.find((b) => b.held) || null;
  }

  function updateSimulation(dt) {
    worldTime += dt;
    audio.tick(dt);
    particles.update(dt, level.width);

    if (state !== "playing") {
      keys.jumpJustPressed = false;
      keys.downJustPressed = false;
      keys.interactJustPressed = false;
      return { nearRelic: null, nearMirror: null, nearBlock: null, heldBlock: null };
    }

    runElapsed += dt;

    player.update(
      dt,
      {
        left: keys.left,
        right: keys.right,
        jumpHeld: keys.jumpHeld,
        jumpPressed: keys.jumpJustPressed,
        downPressed: keys.downJustPressed
      },
      level,
      audio,
      particles
    );

    const nearMirror = findNearbyMirror();
    if (nearMirror) {
      let rotDir = 0;
      if (keys.rotateCCW) rotDir -= 1;
      if (keys.rotateCW) rotDir += 1;
      if (rotDir !== 0) {
        const nextAngle = Math.max(
          nearMirror.minAngle,
          Math.min(nearMirror.maxAngle, nearMirror.angle + rotDir * 0.85 * dt)
        );
        if (Math.abs(nextAngle - nearMirror.angle) > 1e-4) {
          nearMirror.angle = nextAngle;
          audio.playMirrorTurn();
        }
      }
    }

    if (level.skylights.length > 0) {
      updateSunOptics(dt, level, audio, particles, () => {
        showLore(
          level.phase === 6 ? "First Kiln Ignited!" : "Kiln System Awakened",
          level.phase === 6 ? "Ancient Kiln Activated" : "First Solar Collector Activated",
          level.phase === 6
            ? "Sunlight pours into the ceramic kiln dome—its furnace roars to life and the sanctuary gate unseals!"
            : "Focused sunlight fills the copper conduits—the kiln braziers ignite and the inner furnace gate unseals!",
          6.5
        );
      });
    }

    if (level.polarityBlocks && level.polarityBlocks.length > 0) {
      updatePolaritySystem(dt, level, player, audio, particles);
    }

    for (const shard of level.shards) {
      if (shard.collected || shard.locked) continue;
      if (Math.hypot(player.cx - shard.x, player.cy - shard.y) < 30) {
        shard.collected = true;
        audio.playShard();
        particles.emitBurst(shard.x, shard.y, "#6ce5e8", 16);
      }
    }

    for (const pot of level.pots) {
      if (pot.broken) continue;
      if (Math.hypot(player.cx - pot.x, player.y + player.h - pot.y) < 24) {
        pot.broken = true;
        audio.playPotBreak();
        particles.emitBurst(pot.x, pot.y - 12, "#c86b47", 10);
      }
    }

    const nearRelic = findNearbyRelic();
    let heldBlock = getHeldBlock();
    const nearBlock = findNearbyBlock();

    if (keys.interactJustPressed) {
      if (heldBlock) {
        heldBlock.held = false;
        heldBlock.x = Math.max(
          16,
          Math.min(level.width - heldBlock.w - 16, player.cx + player.facing * 24 - heldBlock.w * 0.5)
        );
        heldBlock.y = player.y + player.h - heldBlock.h;
        heldBlock.vx = player.facing * 45;
        heldBlock.vy = 0;
        heldBlock = null;
      } else if (nearRelic) {
        if (!nearRelic.examined) {
          nearRelic.examined = true;
          particles.emitBurst(nearRelic.x, nearRelic.y - 24, "#f5c26b", 14);
        }
        audio.playRelic();
        showLore("Workshop Relic", nearRelic.title, nearRelic.body, 5.5);
      } else if (nearBlock) {
        nearBlock.held = true;
        heldBlock = nearBlock;
      }
    }

    if (manualLoreTimer > 0) {
      manualLoreTimer = Math.max(0, manualLoreTimer - dt);
      if (manualLoreTimer === 0) hideLore();
    } else {
      let nearTablet = null;
      let bestDist = 115;
      for (const t of level.tablets) {
        const d = Math.hypot(player.cx - t.x, player.y + player.h - t.y);
        if (d < bestDist) {
          bestDist = d;
          nearTablet = t;
        }
      }
      if (nearTablet) {
        showLore(nearTablet.tag, nearTablet.title, nearTablet.body, 0);
      } else {
        hideLore();
      }
    }

    const targetCamX = Math.max(
      0,
      Math.min(level.width - canvas.width, player.cx - canvas.width * 0.38 + player.facing * 45)
    );
    cameraX += (targetCamX - cameraX) * Math.min(1, dt * 6.5);

    if (player.overlaps(level.goal)) {
      completePhase();
    }

    updateHud();

    keys.jumpJustPressed = false;
    keys.downJustPressed = false;
    keys.interactJustPressed = false;

    return { nearRelic, nearMirror, nearBlock, heldBlock };
  }

  function frame(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    const { nearRelic, nearMirror, nearBlock, heldBlock } = updateSimulation(dt);
    renderer.render({
      level,
      player,
      cameraX,
      time: worldTime,
      particles,
      nearRelic,
      nearMirror,
      nearBlock,
      heldBlock
    });

    requestAnimationFrame(frame);
  }

  window.__CeramicHeliostatDebug = {
    createLevel,
    castRayAgainstWorld,
    updateSunOptics,
    updatePolaritySystem,
    getMirrorGeometry
  };

  syncPhaseUI();
  updateHud();
  requestAnimationFrame(frame);
})();
