(function () {
  "use strict";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.stepCooldown = 0;
      this.mirrorCooldown = 0;
      this.rollCooldown = 0;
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
      if (this.rollCooldown > 0) this.rollCooldown = Math.max(0, this.rollCooldown - dt);
    }

    playMirrorRoll() {
      if (this.rollCooldown > 0) return;
      this.rollCooldown = 0.16;
      this.playTone({ freq: 145, endFreq: 120, duration: 0.045, type: "triangle", gain: 0.028 });
    }

    playStep() {
      if (this.stepCooldown > 0) return;
      this.stepCooldown = 0.24;
      const jitter = 125 + Math.random() * 25;
      this.playTone({ freq: jitter, endFreq: 72, duration: 0.055, type: "triangle", gain: 0.035 });
    }

    playMirrorTurn() {
      if (this.mirrorCooldown > 0) return;
      this.mirrorCooldown = 0.12;
      this.playTone({ freq: 320, endFreq: 260, duration: 0.04, type: "triangle", gain: 0.03 });
    }

    playJump() {
      this.playTone({ freq: 220, endFreq: 440, duration: 0.13, type: "triangle", gain: 0.07 });
    }

    playLand() {
      this.playTone({ freq: 145, endFreq: 60, duration: 0.09, type: "sine", gain: 0.065 });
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

    playComplete() {
      const notes = [440, 554.37, 659.25, 880, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone({ freq: n, duration: 0.28, type: "triangle", gain: 0.075, delay: idx * 0.09 });
      });
    }
  }

  function createLevel2Phase1() {
    const gates = [
      { id: "l2_gateA", x: 1410, y: 320, w: 30, h: 200, open: false, slide: 0 },
      { id: "l2_gateB", x: 2775, y: 320, w: 30, h: 148, open: false, slide: 0 }
    ];

    const platforms = [
      // Chamber A floor (0..1450) -> Chamber B elevated terrace (1450..3100)
      { x: 0, y: 520, w: 1450, h: 120, type: "solid", style: "stone" },
      { x: 1450, y: 468, w: 1650, h: 172, type: "solid", style: "stone" },

      // Boundaries
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 3084, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // Chamber A shelves for optional shards & exploration
      { x: 200, y: 438, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 185, y: 360, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 760, y: 436, w: 135, h: 18, type: "shelf", style: "wood" },
      { x: 805, y: 350, w: 120, h: 18, type: "shelf", style: "wood" },

      // Gate A lintel & movable gate
      { x: 1395, y: 46, w: 60, h: 274, type: "solid", style: "stone" },
      { x: 1410, y: 320, w: 30, h: 200, type: "solid", style: "gate", gateId: "l2_gateA" },

      // Chamber B shelves (wood slats let sunbeams pass through)
      { x: 1775, y: 382, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 1900, y: 294, w: 125, h: 18, type: "shelf", style: "wood" },
      { x: 2430, y: 386, w: 130, h: 18, type: "shelf", style: "wood" },
      { x: 2465, y: 298, w: 120, h: 18, type: "shelf", style: "wood" },

      // Gate B lintel & movable gate
      { x: 2760, y: 46, w: 60, h: 274, type: "solid", style: "stone" },
      { x: 2775, y: 320, w: 30, h: 148, type: "solid", style: "gate", gateId: "l2_gateB" }
    ];

    const mirrors = [
      // Chamber A: Adjustable Mount A1 -> Fixed Ceiling Relay #1 -> Adjustable Mount A2
      {
        id: "a1",
        x: 340,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: 0.05,
        minAngle: -1.35,
        maxAngle: 1.35,
        fixedMirror: false,
        label: "Mount A1"
      },
      {
        id: "fix1",
        x: 680,
        baseY: 46,
        pivotY: 210,
        radius: 44,
        angle: Math.PI, // Facing straight down (0, +1)
        fixedMirror: true,
        label: "Ceiling Relay"
      },
      {
        id: "a2",
        x: 1020,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: -0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        fixedMirror: false,
        label: "Mount A2"
      },

      // Chamber B: Adjustable Mount B1 -> Fixed Hanging Prism -> Adjustable Mount B2
      {
        id: "b1",
        x: 1660,
        baseY: 468,
        pivotY: 432,
        radius: 34,
        angle: 0.15,
        minAngle: -1.35,
        maxAngle: 1.35,
        fixedMirror: false,
        label: "Mount B1"
      },
      {
        id: "fix2",
        x: 2280,
        baseY: 46,
        pivotY: 220,
        radius: 44,
        angle: -2.077, // Angled down-left to bounce B1's ray cleanly onto Mount B2
        fixedMirror: true,
        label: "Prism Relay"
      },
      {
        id: "b2",
        x: 2020,
        baseY: 468,
        pivotY: 432,
        radius: 34,
        angle: 0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        fixedMirror: false,
        label: "Mount B2"
      }
    ];

    const sky2Dx = 1660 - 1840;
    const sky2Dy = 432 - 46;
    const sky2Len = Math.hypot(sky2Dx, sky2Dy);

    const skylights = [
      { id: "l2_sky1", originX: 340, originY: 46, dx: 0, dy: 1, segments: [] },
      {
        id: "l2_sky2",
        originX: 1840,
        originY: 46,
        dx: sky2Dx / sky2Len,
        dy: sky2Dy / sky2Len,
        segments: []
      }
    ];

    const receptors = [
      {
        id: "recBloomA",
        x: 520,
        y: 290,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "l2_s1",
        conduitPoints: [
          [520, 290],
          [242, 290],
          [242, 316]
        ],
        label: "Chamber A Bloom"
      },
      {
        id: "recGateA",
        x: 1325,
        y: 345,
        radius: 25,
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "l2_gateA",
        conduitPoints: [
          [1325, 345],
          [1370, 345],
          [1410, 365]
        ],
        label: "Chamber A Seal"
      },
      {
        id: "recBloomB",
        x: 1970,
        y: 200,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "l2_s4",
        conduitPoints: [
          [1970, 200],
          [1962, 248]
        ],
        label: "Chamber B Bloom"
      },
      {
        id: "recGateB",
        x: 2680,
        y: 315,
        radius: 26,
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "l2_gateB",
        conduitPoints: [
          [2680, 315],
          [2735, 315],
          [2775, 360]
        ],
        label: "Chamber B Seal"
      }
    ];

    const tablets = [
      {
        id: "l2_t1",
        x: 215,
        y: 520,
        tag: "Chamber A · Multiple Reflection Points",
        title: "Redirect Through the Ceiling Relay",
        body: "Rotate Mount A1 with Q / E so the sunbeam strikes the gilded Ceiling Relay—bouncing light down onto Mount A2 across the room."
      },
      {
        id: "l2_t2",
        x: 930,
        y: 520,
        tag: "Chamber A · Second Mount",
        title: "Align the Second Mount",
        body: "Once Mount A2 catches the reflected beam, adjust its angle to focus sunlight onto the Chamber A Seal and open the stone gate."
      },
      {
        id: "l2_t3",
        x: 1555,
        y: 468,
        tag: "Chamber B · Angled Cascade",
        title: "Thread the Prism Relay",
        body: "Aim Mount B1 up-right into the hanging Prism Relay—then adjust Mount B2 behind you to send the 4-point beam into the exit seal!"
      }
    ];

    const shards = [
      { id: "l2_s1", x: 242, y: 316, collected: false, locked: true },
      { id: "l2_s2", x: 865, y: 306, collected: false, locked: false },
      { id: "l2_s3", x: 1525, y: 420, collected: false, locked: false },
      { id: "l2_s4", x: 1962, y: 248, collected: false, locked: true },
      { id: "l2_s5", x: 2525, y: 254, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "relayChart",
        x: 495,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "Multi-Mount Alignment Chart",
        body: "Architects used fixed overhead relays to span pillars too wide for a single mirror, turning one sunbeam across three points."
      },
      {
        id: "brassGears",
        x: 1175,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Precision Trunnion Gears",
        body: "Fine-toothed bronze rings hold each mirror steady against desert drafts, letting multiple mounts stay locked in sequence."
      },
      {
        id: "prismSpec",
        x: 2330,
        y: 468,
        kind: "amphorae",
        examined: false,
        title: "Hanging Prism Housing",
        body: "Suspended from obsidian rafters, gilded prism plates reverse incoming beams cleanly back onto lower alignment mounts."
      }
    ];

    const pots = [
      { x: 155, y: 520, variant: 0, broken: false },
      { x: 615, y: 520, variant: 1, broken: false },
      { x: 1735, y: 468, variant: 2, broken: false },
      { x: 2150, y: 468, variant: 0, broken: false },
      { x: 2845, y: 468, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 275, w: 130, skew: 0, alpha: 0.09 },
      { x: 960, w: 150, skew: 80, alpha: 0.07 },
      { x: 1775, w: 135, skew: -145, alpha: 0.09 },
      { x: 2610, w: 155, skew: 75, alpha: 0.08 }
    ];

    const lanterns = [
      { x: 420, y: 100, len: 78 },
      { x: 890, y: 95, len: 82 },
      { x: 1560, y: 100, len: 76 },
      { x: 2520, y: 95, len: 80 }
    ];

    return {
      level: 2,
      phase: 1,
      title: "Phase 1 — Multiple Mirror Mounts",
      startHeading: "Multiple Mirror Mounts",
      startDesc:
        "Ascend into the upper Mirror Alignment Chambers. Coordinate two adjustable bronze mounts with fixed gilded relay plates to bounce beams of sunlight across multiple reflection points.",
      completeKicker: "Level 2 · Phase 1 Complete",
      completeHeading: "Multiple Mounts Aligned",
      completeDesc:
        "You threaded desert sunlight across both mirror mounts and gilded wall relays to unseal the deeper alignment chambers.",
      width: 3100,
      height: 620,
      spawn: { x: 90, y: 468 },
      goal: { x: 2910, y: 320, w: 96, h: 148 },
      platforms,
      gates,
      mirrors,
      skylights,
      receptors,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createLevel2Phase2() {
    const gates = [
      { id: "l2p2_gateA", x: 1410, y: 320, w: 30, h: 200, open: false, slide: 0 },
      { id: "l2p2_gateB", x: 2795, y: 320, w: 30, h: 148, open: false, slide: 0 }
    ];

    const platforms = [
      // Chamber A floor -> Chamber B elevated terrace
      { x: 0, y: 520, w: 1460, h: 120, type: "solid", style: "stone" },
      { x: 1460, y: 468, w: 1690, h: 172, type: "solid", style: "stone" },

      // Boundaries
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 3134, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // Chamber A stone obstacles: Hanging Stone Baffle #1 & Floor Stone Barrier #2
      { x: 650, y: 46, w: 66, h: 350, type: "solid", style: "stone" },
      { x: 1090, y: 382, w: 62, h: 138, type: "solid", style: "stone" },

      // Chamber A shelves for shards & traversal over barrier
      { x: 185, y: 438, w: 110, h: 18, type: "shelf", style: "wood" },
      { x: 175, y: 356, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 960, y: 428, w: 105, h: 18, type: "shelf", style: "wood" },

      // Gate A lintel & gate
      { x: 1395, y: 46, w: 60, h: 274, type: "solid", style: "stone" },
      { x: 1410, y: 320, w: 30, h: 200, type: "solid", style: "gate", gateId: "l2p2_gateA" },

      // Chamber B: Shelves & Upper Balcony for Mount 3 (ends at x=1775 so downward beam clears)
      { x: 1495, y: 386, w: 105, h: 18, type: "shelf", style: "wood" },
      { x: 1545, y: 302, w: 100, h: 18, type: "shelf", style: "wood" },
      { x: 1610, y: 246, w: 165, h: 22, type: "solid", style: "stone" },

      // Chamber B stone obstacles: Central Hanging Pillar #3 & Low Stone Barrier #4
      { x: 1915, y: 46, w: 62, h: 254, type: "solid", style: "stone" },
      { x: 2435, y: 365, w: 62, h: 103, type: "solid", style: "stone" },
      { x: 2335, y: 382, w: 92, h: 18, type: "shelf", style: "wood" },
      { x: 2525, y: 382, w: 95, h: 18, type: "shelf", style: "wood" },

      // Gate B lintel & gate
      { x: 2780, y: 46, w: 60, h: 274, type: "solid", style: "stone" },
      { x: 2795, y: 320, w: 30, h: 148, type: "solid", style: "gate", gateId: "l2p2_gateB" }
    ];

    const mirrors = [
      // Chamber A: Two wheeled mirror mounts routing under Baffle #1 and over Barrier #2
      {
        id: "p2_m1",
        x: 280,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: 0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 245,
        trackMaxX: 415,
        label: "Wheeled Mount 1"
      },
      {
        id: "p2_m2",
        x: 990,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: 0.35,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 755,
        trackMaxX: 1035,
        label: "Wheeled Mount 2"
      },

      // Chamber B: Upper Mount 3 -> Floor Wheeled Mount 4 around Pillar #3 & Barrier #4
      {
        id: "p2_m3",
        x: 1675,
        baseY: 246,
        pivotY: 210,
        radius: 34,
        angle: 0.35,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 1645,
        trackMaxX: 1750,
        label: "Upper Mount 3"
      },
      {
        id: "p2_m4",
        x: 2290,
        baseY: 468,
        pivotY: 432,
        radius: 34,
        angle: 0.35,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 2045,
        trackMaxX: 2335,
        label: "Wheeled Mount 4"
      }
    ];

    const skylights = [
      { id: "p2_sky1", originX: 320, originY: 46, dx: 0, dy: 1, beamHalfWidth: 65, segments: [] },
      { id: "p2_sky2", originX: 1705, originY: 46, dx: 0, dy: 1, beamHalfWidth: 55, segments: [] }
    ];

    const receptors = [
      {
        id: "rec2BloomA",
        x: 525,
        y: 425,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "l2p2_s1",
        conduitPoints: [
          [525, 425],
          [232, 425],
          [232, 312]
        ],
        label: "Low Sun-Bloom"
      },
      {
        id: "rec2A",
        x: 1310,
        y: 265,
        radius: 25,
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "l2p2_gateA",
        conduitPoints: [
          [1310, 265],
          [1370, 265],
          [1410, 355]
        ],
        label: "Chamber A Seal"
      },
      {
        id: "rec2B",
        x: 2700,
        y: 260,
        radius: 26,
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "l2p2_gateB",
        conduitPoints: [
          [2700, 260],
          [2755, 260],
          [2795, 355]
        ],
        label: "Chamber B Seal"
      }
    ];

    const tablets = [
      {
        id: "l2p2_t1",
        x: 175,
        y: 520,
        tag: "Second Reflection · Wheeled Mounts",
        title: "Roll & Aim Around Stone Baffles",
        body: "Walk against a wheeled mirror mount to roll it along its brass floor rail. Thread sunlight under the hanging baffle onto Mount 2!"
      },
      {
        id: "l2p2_t2",
        x: 840,
        y: 520,
        tag: "Second Reflection · Clear the Barrier",
        title: "Positioning Matters",
        body: "If Mount 2 sits too close to the stone barrier, the beam clips the wall. Roll Mount 2 back along the track, then aim steeply over!"
      },
      {
        id: "l2p2_t3",
        x: 2095,
        y: 468,
        tag: "Second Reflection · High-to-Low Maze",
        title: "Under Pillar, Over Barrier",
        body: "Climb to Upper Mount 3 to bounce sunlight under the hanging pillar onto Wheeled Mount 4—then roll Mount 4 to clear the low barrier!"
      }
    ];

    const shards = [
      { id: "l2p2_s1", x: 232, y: 312, collected: false, locked: true },
      { id: "l2p2_s2", x: 682, y: 468, collected: false, locked: false },
      { id: "l2p2_s3", x: 1121, y: 334, collected: false, locked: false },
      { id: "l2p2_s4", x: 1945, y: 392, collected: false, locked: false },
      { id: "l2p2_s5", x: 2466, y: 316, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "brassTracks",
        x: 475,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "Brass Rail Channels",
        body: "Grooved floor tracks let mirror tenders slide heavy bronze mounts out from behind stone light-baffles without lifting them."
      },
      {
        id: "baffleNote",
        x: 1245,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Stone Light-Baffles",
        body: "Built to shield delicate kiln chambers from raw noon glare, forcing apprentices to route beams cleanly around each stone wall."
      },
      {
        id: "doubleAngle",
        x: 2635,
        y: 468,
        kind: "amphorae",
        examined: false,
        title: "Dual-Axis Alignment Seal",
        body: "When both mirror position and tilt align, a second reflection slips cleanly over low walls straight into the chamber seal."
      }
    ];

    const pots = [
      { x: 135, y: 520, variant: 1, broken: false },
      { x: 590, y: 520, variant: 0, broken: false },
      { x: 1555, y: 468, variant: 2, broken: false },
      { x: 2015, y: 468, variant: 0, broken: false },
      { x: 2865, y: 468, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 255, w: 130, skew: 0, alpha: 0.12 },
      { x: 1650, w: 110, skew: 0, alpha: 0.12 },
      { x: 2625, w: 155, skew: 75, alpha: 0.08 }
    ];

    const lanterns = [
      { x: 480, y: 100, len: 78 },
      { x: 930, y: 95, len: 82 },
      { x: 2180, y: 100, len: 78 },
      { x: 2600, y: 95, len: 80 }
    ];

    return {
      level: 2,
      phase: 2,
      title: "Phase 2 — The Second Reflection",
      startHeading: "The Second Reflection",
      startDesc:
        "Stone baffles block direct sunbeams. Roll wheeled mirror mounts along their brass rails and angle both reflections cleanly around every obstacle.",
      completeKicker: "Level 2 · Phase 2 Complete",
      completeHeading: "Obstacles Bypassed",
      completeDesc:
        "You positioned and angled both mirrors in sequence to weave sunlight under baffles and over stone barriers!",
      width: 3150,
      height: 620,
      spawn: { x: 90, y: 468 },
      goal: { x: 2935, y: 320, w: 96, h: 148 },
      platforms,
      gates,
      mirrors,
      skylights,
      receptors,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createLevel2Phase3() {
    const gates = [
      { id: "l2p3_gateMid", x: 1410, y: 320, w: 30, h: 200, open: false, slide: 0 },
      {
        id: "l2p3_gateExit",
        x: 2745,
        y: 320,
        w: 30,
        h: 148,
        open: false,
        slide: 0,
        requiresGroup: "twinCollectors"
      }
    ];

    const platforms = [
      // West Rotunda (0..1450) -> East Rotunda (1450..3050)
      { x: 0, y: 520, w: 1450, h: 120, type: "solid", style: "stone" },
      { x: 1450, y: 468, w: 1600, h: 172, type: "solid", style: "stone" },

      // Boundaries
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 3034, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // West Rotunda obstacles & shelves
      { x: 685, y: 46, w: 62, h: 349, type: "solid", style: "stone" },
      { x: 1090, y: 428, w: 54, h: 92, type: "solid", style: "stone" },
      { x: 195, y: 438, w: 110, h: 18, type: "shelf", style: "wood" },
      { x: 195, y: 358, w: 110, h: 18, type: "shelf", style: "wood" },

      // Mid Divider Gate
      { x: 1395, y: 46, w: 60, h: 274, type: "solid", style: "stone" },
      { x: 1410, y: 320, w: 30, h: 200, type: "solid", style: "gate", gateId: "l2p3_gateMid" },

      // East Rotunda obstacles & shelves
      { x: 2425, y: 385, w: 60, h: 83, type: "solid", style: "stone" },
      { x: 1765, y: 386, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 1825, y: 302, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 2335, y: 386, w: 85, h: 18, type: "shelf", style: "wood" },

      // Final Twin Collector Exit Gate
      { x: 2730, y: 46, w: 60, h: 274, type: "solid", style: "stone" },
      { x: 2745, y: 320, w: 30, h: 148, type: "solid", style: "gate", gateId: "l2p3_gateExit" }
    ];

    const mirrors = [
      // West Path: Vertical Skylight -> W1 -> Under Baffle -> W2 -> Over Curb -> Collector 1
      {
        id: "w1",
        x: 295,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: 0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 255,
        trackMaxX: 390,
        label: "West Mount 1"
      },
      {
        id: "w2",
        x: 990,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: 0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 785,
        trackMaxX: 1035,
        label: "West Mount 2"
      },

      // East Path: Angled Skylight -> E1 -> Ceiling Prism -> E2 -> Over Pillar -> Collector 2
      {
        id: "e1",
        x: 1680,
        baseY: 468,
        pivotY: 432,
        radius: 34,
        angle: 0.15,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "East Mount 1"
      },
      {
        id: "fixE",
        x: 1990,
        baseY: 46,
        pivotY: 190,
        radius: 44,
        angle: Math.PI,
        fixedMirror: true,
        label: "East Prism"
      },
      {
        id: "e2",
        x: 2210,
        baseY: 468,
        pivotY: 432,
        radius: 34,
        angle: -0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 2150,
        trackMaxX: 2375,
        label: "East Mount 2"
      }
    ];

    const sky2Dx = 1680 - 1840;
    const sky2Dy = 432 - 46;
    const sky2Len = Math.hypot(sky2Dx, sky2Dy);

    const skylights = [
      { id: "l2p3_sky1", originX: 330, originY: 46, dx: 0, dy: 1, beamHalfWidth: 55, segments: [] },
      {
        id: "l2p3_sky2",
        originX: 1840,
        originY: 46,
        dx: sky2Dx / sky2Len,
        dy: sky2Dy / sky2Len,
        segments: []
      }
    ];

    const receptors = [
      {
        id: "rec3Bloom1",
        x: 525,
        y: 345,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "l2p3_s1",
        conduitPoints: [
          [525, 345],
          [250, 345],
          [250, 314]
        ],
        label: "West Sun-Bloom"
      },
      {
        id: "recCol1",
        x: 1265,
        y: 365,
        radius: 30,
        kind: "collector",
        groupId: "twinCollectors",
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "l2p3_gateMid",
        conduitPoints: [
          [1265, 365],
          [1410, 365],
          [1410, 120],
          [2745, 120],
          [2745, 320]
        ],
        label: "West Collector"
      },
      {
        id: "recCol2",
        x: 2585,
        y: 295,
        radius: 30,
        kind: "collector",
        groupId: "twinCollectors",
        charge: 0,
        activated: false,
        lit: false,
        conduitPoints: [
          [2585, 295],
          [2700, 295],
          [2745, 355]
        ],
        label: "East Collector"
      }
    ];

    const tablets = [
      {
        id: "l2p3_t1",
        x: 195,
        y: 520,
        tag: "Twin Collectors · Western Path",
        title: "Activate the West Collector",
        body: "Route the vertical skylight beneath the hanging baffle using West Mount 1 and West Mount 2 to energize the West Collector!"
      },
      {
        id: "l2p3_t2",
        x: 1555,
        y: 468,
        tag: "Twin Collectors · Eastern Path",
        title: "Activate the East Collector",
        body: "Bounce the slanted sunbeam off East Mount 1 onto the overhead East Prism, then roll East Mount 2 into place to ignite the second collector!"
      }
    ];

    const shards = [
      { id: "l2p3_s1", x: 250, y: 314, collected: false, locked: true },
      { id: "l2p3_s2", x: 716, y: 468, collected: false, locked: false },
      { id: "l2p3_s3", x: 1117, y: 382, collected: false, locked: false },
      { id: "l2p3_s4", x: 1882, y: 254, collected: false, locked: false },
      { id: "l2p3_s5", x: 2455, y: 336, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "westCollectorNote",
        x: 495,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "Dual-Conduit Schematic",
        body: "Two independent solar collectors feed the rotunda's exit seal—one powered by low floor reflections, the other by overhead prism drops."
      },
      {
        id: "collectorSync",
        x: 1320,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Harmonic Collector Relay",
        body: "Activating the West Collector unseals the eastern chamber, while uniting both Twin Collectors unlocks the sanctuary ahead."
      },
      {
        id: "eastCollectorPlaque",
        x: 2665,
        y: 468,
        kind: "amphorae",
        examined: false,
        title: "Twin Collector Keystone",
        body: "With both western and eastern sunbeams focused, the chamber hums at full solar resonance."
      }
    ];

    const pots = [
      { x: 145, y: 520, variant: 0, broken: false },
      { x: 615, y: 520, variant: 1, broken: false },
      { x: 1595, y: 468, variant: 2, broken: false },
      { x: 2095, y: 468, variant: 0, broken: false },
      { x: 2815, y: 468, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 275, w: 110, skew: 0, alpha: 0.11 },
      { x: 1775, w: 130, skew: -135, alpha: 0.1 },
      { x: 2525, w: 145, skew: 75, alpha: 0.08 }
    ];

    const lanterns = [
      { x: 440, y: 100, len: 78 },
      { x: 930, y: 95, len: 82 },
      { x: 1620, y: 100, len: 76 },
      { x: 2450, y: 95, len: 80 }
    ];

    return {
      level: 2,
      phase: 3,
      title: "Phase 3 — Twin Collectors",
      startHeading: "Twin Collectors",
      startDesc:
        "Two separate ceramic collectors power the rotunda exit. Align distinct sunlight reflection paths across both chambers to activate both Twin Collectors.",
      completeKicker: "Level 2 · Phase 3 Complete",
      completeHeading: "Twin Collectors Harmonized",
      completeDesc:
        "Both western and eastern sunlight paths converged on the Twin Collectors, unsealing the inner alignment sanctuary!",
      width: 3050,
      height: 620,
      spawn: { x: 88, y: 468 },
      goal: { x: 2880, y: 320, w: 96, h: 148 },
      platforms,
      gates,
      mirrors,
      skylights,
      receptors,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createLevel2Phase4() {
    const gates = [
      { id: "l2p4_gateA", x: 1410, y: 320, w: 30, h: 200, open: false, slide: 0 },
      { id: "l2p4_gateB", x: 2890, y: 320, w: 30, h: 148, open: false, slide: 0 }
    ];

    const platforms = [
      // Chamber A (0..1450) -> Chamber B elevated terrace (1450..3200)
      { x: 0, y: 520, w: 1450, h: 120, type: "solid", style: "stone" },
      { x: 1450, y: 468, w: 1750, h: 172, type: "solid", style: "stone" },

      // Boundaries
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 3184, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // Chamber A: Giant Staggered Stone Pillars interrupting forward sightlines
      { x: 600, y: 295, w: 75, h: 225, type: "solid", style: "stone" },
      { x: 960, y: 46, w: 85, h: 344, type: "solid", style: "stone" },

      // Chamber A shelves (wood slats let sunlight pass cleanly)
      { x: 155, y: 432, w: 100, h: 18, type: "shelf", style: "wood" },
      { x: 135, y: 346, w: 105, h: 18, type: "shelf", style: "wood" },
      { x: 480, y: 432, w: 105, h: 18, type: "shelf", style: "wood" },
      { x: 505, y: 348, w: 90, h: 18, type: "shelf", style: "wood" },
      { x: 685, y: 378, w: 95, h: 18, type: "shelf", style: "wood" },

      // Gate A lintel & movable gate
      { x: 1395, y: 46, w: 60, h: 274, type: "solid", style: "stone" },
      { x: 1410, y: 320, w: 30, h: 200, type: "solid", style: "gate", gateId: "l2p4_gateA" },

      // Chamber B: Colossal Twin Pillars blocking forward rays from Mount B1
      { x: 1995, y: 262, w: 80, h: 206, type: "solid", style: "stone" },
      { x: 2435, y: 265, w: 80, h: 203, type: "solid", style: "stone" },

      // Chamber B traversal shelves over both colossal pillars
      { x: 1900, y: 382, w: 90, h: 18, type: "shelf", style: "wood" },
      { x: 1925, y: 298, w: 75, h: 18, type: "shelf", style: "wood" },
      { x: 2345, y: 382, w: 85, h: 18, type: "shelf", style: "wood" },
      { x: 2365, y: 298, w: 75, h: 18, type: "shelf", style: "wood" },

      // Gate B lintel & movable gate
      { x: 2875, y: 46, w: 60, h: 274, type: "solid", style: "stone" },
      { x: 2890, y: 320, w: 30, h: 148, type: "solid", style: "gate", gateId: "l2p4_gateB" }
    ];

    const mirrors = [
      // Chamber A: Z-route over Pillar #1 -> Ceiling Relay -> Courtyard Mount 2 -> under Pillar #2
      {
        id: "p4_m1",
        x: 360,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: 0.12,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 305,
        trackMaxX: 415,
        label: "Mount 1"
      },
      {
        id: "fix4A",
        x: 790,
        baseY: 46,
        pivotY: 105,
        radius: 44,
        angle: -2.777,
        fixedMirror: true,
        label: "Ceiling Prism"
      },
      {
        id: "p4_m2",
        x: 790,
        baseY: 520,
        pivotY: 484,
        radius: 34,
        angle: 0.15,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 745,
        trackMaxX: 905,
        label: "Courtyard Mount 2"
      },

      // Chamber B: Backward-and-Over route (B1 shoots BACKWARD to B2, which clears Pillars #3 & #4!)
      {
        id: "p4_b2",
        x: 1560,
        baseY: 468,
        pivotY: 432,
        radius: 34,
        angle: 0.45,
        minAngle: -1.35,
        maxAngle: 1.48,
        movable: true,
        trackMinX: 1510,
        trackMaxX: 1680,
        label: "Rear Mount B2"
      },
      {
        id: "p4_b1",
        x: 1890,
        baseY: 468,
        pivotY: 432,
        radius: 34,
        angle: 0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "Forward Mount B1"
      },
      {
        id: "fix4B",
        x: 2285,
        baseY: 46,
        pivotY: 95,
        radius: 50,
        angle: Math.PI,
        fixedMirror: true,
        label: "Skyline Relay"
      }
    ];

    const skylights = [
      { id: "l2p4_sky1", originX: 360, originY: 46, dx: 0, dy: 1, beamHalfWidth: 55, segments: [] },
      { id: "l2p4_sky2", originX: 1890, originY: 46, dx: 0, dy: 1, segments: [] }
    ];

    const receptors = [
      {
        id: "rec4BloomA",
        x: 180,
        y: 290,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "l2p4_s1",
        conduitPoints: [
          [180, 290],
          [188, 306]
        ],
        label: "Rear Sun-Bloom"
      },
      {
        id: "rec4A",
        x: 1265,
        y: 455,
        radius: 25,
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "l2p4_gateA",
        conduitPoints: [
          [1265, 455],
          [1355, 455],
          [1410, 410]
        ],
        label: "Chamber A Seal"
      },
      {
        id: "rec4B",
        x: 2745,
        y: 326,
        radius: 30,
        kind: "collector",
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "l2p4_gateB",
        conduitPoints: [
          [2745, 326],
          [2825, 326],
          [2890, 365]
        ],
        label: "Sanctuary Seal"
      }
    ];

    const tablets = [
      {
        id: "l2p4_t1",
        x: 255,
        y: 520,
        tag: "Blocked Sunlight · Chamber A",
        title: "Staggered Stone Monoliths",
        body: "Two stone monoliths block any straight path. Aim Mount 1 high over Pillar 1 onto the Ceiling Prism—then roll Courtyard Mount 2 to pass under Pillar 2!"
      },
      {
        id: "l2p4_t2",
        x: 1785,
        y: 468,
        tag: "Blocked Sunlight · Alternative Route",
        title: "When Forward Is Blocked, Look Back",
        body: "Pillar 3 stands too close for Forward Mount B1 to clear! Bounce sunlight BACKWARD (Q) to Rear Mount B2 so the beam climbs high over both pillars!"
      }
    ];

    const shards = [
      { id: "l2p4_s1", x: 188, y: 306, collected: false, locked: true },
      { id: "l2p4_s2", x: 638, y: 248, collected: false, locked: false },
      { id: "l2p4_s3", x: 1002, y: 464, collected: false, locked: false },
      { id: "l2p4_s4", x: 2035, y: 214, collected: false, locked: false },
      { id: "l2p4_s5", x: 2475, y: 218, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "monolithLog",
        x: 455,
        y: 520,
        kind: "blueprint",
        examined: false,
        title: "Pillar Shadows Diagram",
        body: "When tall load-bearing columns interrupt the main sun-corridor, master builders bounce beams off ceiling prisms to bypass the masonry."
      },
      {
        id: "courtyardRelay",
        x: 1125,
        y: 520,
        kind: "wheel",
        examined: false,
        title: "Courtyard Track Stop",
        body: "Sliding a bronze mount into the narrow gap between opposing pillars turns a vertical drop into a razor-low floor beam."
      },
      {
        id: "backwardBounce",
        x: 2635,
        y: 468,
        kind: "amphorae",
        examined: false,
        title: "The Backward Trajectory",
        body: "Sending sunlight backward increases run-up distance, letting a low mount clear towering monoliths on the opposite side."
      }
    ];

    const pots = [
      { x: 135, y: 520, variant: 1, broken: false },
      { x: 560, y: 520, variant: 0, broken: false },
      { x: 1500, y: 468, variant: 2, broken: false },
      { x: 2215, y: 468, variant: 0, broken: false },
      { x: 2945, y: 468, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 305, w: 110, skew: 0, alpha: 0.11 },
      { x: 1830, w: 120, skew: 0, alpha: 0.1 },
      { x: 2665, w: 145, skew: 75, alpha: 0.08 }
    ];

    const lanterns = [
      { x: 520, y: 100, len: 76 },
      { x: 1150, y: 95, len: 82 },
      { x: 1715, y: 100, len: 78 },
      { x: 2600, y: 95, len: 80 }
    ];

    return {
      level: 2,
      phase: 4,
      title: "Phase 4 — Blocked Sunlight",
      startHeading: "Blocked Sunlight",
      startDesc:
        "Colossal stone pillars sever direct sun-corridors. Discover alternative reflection routes—over, under, and even backward—to route sunlight around the pillars.",
      completeKicker: "Level 2 · Phase 4 Complete",
      completeHeading: "Pillars Outsmarted",
      completeDesc:
        "You discovered alternative ceiling and backward reflection routes around every stone pillar, unsealing the deep chambers!",
      width: 3200,
      height: 620,
      spawn: { x: 88, y: 468 },
      goal: { x: 3035, y: 320, w: 96, h: 148 },
      platforms,
      gates,
      mirrors,
      skylights,
      receptors,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createLevel2Phase5() {
    const gates = [
      { id: "l2p5_gateExit", x: 2470, y: 154, w: 30, h: 148, open: false, slide: 0 }
    ];

    const platforms = [
      // Platform 1: High West Observatory (y=278)
      { x: 0, y: 278, w: 365, h: 362, type: "solid", style: "stone" },
      // Safe basin floor between Platform 1 & 2
      { x: 365, y: 580, w: 395, h: 60, type: "solid", style: "stone" },
      // Platform 2: Central Sun-Basin (y=540)
      { x: 760, y: 540, w: 660, h: 100, type: "solid", style: "stone" },
      // Safe basin floor between Platform 2 & 3
      { x: 1420, y: 580, w: 415, h: 60, type: "solid", style: "stone" },
      // Platform 3: Eastern Sky-Terrace (y=302)
      { x: 1835, y: 302, w: 1015, h: 338, type: "solid", style: "stone" },

      // Boundaries
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 2834, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // Navigation cedar shelves (wood slats let sunbeams pass cleanly)
      { x: 150, y: 204, w: 95, h: 18, type: "shelf", style: "wood" },
      { x: 430, y: 365, w: 110, h: 18, type: "shelf", style: "wood" },
      { x: 615, y: 450, w: 110, h: 18, type: "shelf", style: "wood" },
      { x: 435, y: 505, w: 95, h: 18, type: "shelf", style: "wood" },
      { x: 1465, y: 458, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 1595, y: 382, w: 115, h: 18, type: "shelf", style: "wood" },
      { x: 1715, y: 318, w: 110, h: 18, type: "shelf", style: "wood" },

      // Exit Gate lintel & movable gate on Platform 3
      { x: 2455, y: 46, w: 60, h: 108, type: "solid", style: "stone" },
      { x: 2470, y: 154, w: 30, h: 148, type: "solid", style: "gate", gateId: "l2p5_gateExit" }
    ];

    const mirrors = [
      // Platform 1 Mirror
      {
        id: "m5_1",
        x: 295,
        baseY: 278,
        pivotY: 242,
        radius: 34,
        angle: 0.2,
        minAngle: -1.35,
        maxAngle: 1.35,
        label: "West Terrace Mirror 1"
      },
      // Platform 2 Mirror (wheeled on basin rail)
      {
        id: "m5_2",
        x: 1050,
        baseY: 540,
        pivotY: 504,
        radius: 34,
        angle: -0.25,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 840,
        trackMaxX: 1120,
        label: "Sun-Basin Mirror 2"
      },
      // Platform 3 Mirror
      {
        id: "m5_3",
        x: 1910,
        baseY: 302,
        pivotY: 266,
        radius: 34,
        angle: 0.2,
        minAngle: -1.35,
        maxAngle: 1.35,
        movable: true,
        trackMinX: 1870,
        trackMaxX: 2020,
        label: "Sky-Terrace Mirror 3"
      }
    ];

    const skylights = [
      { id: "l2p5_sky1", originX: 295, originY: 46, dx: 0, dy: 1, segments: [] }
    ];

    const receptors = [
      {
        id: "rec5Bloom1",
        x: 525,
        y: 130,
        radius: 22,
        charge: 0,
        activated: false,
        lit: false,
        unlocksShardId: "l2p5_s1",
        conduitPoints: [
          [525, 130],
          [195, 130],
          [195, 158]
        ],
        label: "Observatory Bloom"
      },
      {
        id: "rec5",
        x: 2120,
        y: 95,
        radius: 28,
        kind: "collector",
        charge: 0,
        activated: false,
        lit: false,
        opensGateId: "l2p5_gateExit",
        conduitPoints: [
          [2120, 95],
          [2470, 95],
          [2470, 180]
        ],
        label: "Sky-Terrace Collector"
      }
    ];

    const tablets = [
      {
        id: "l2p5_t1",
        x: 205,
        y: 278,
        tag: "Mirror Navigation · Platform 1",
        title: "Send Sunlight Into the Sun-Basin",
        body: "Angle Mirror 1 downward (E) toward the Central Sun-Basin below, then descend across the cedar shelves to adjust Mirror 2."
      },
      {
        id: "l2p5_t2",
        x: 900,
        y: 540,
        tag: "Mirror Navigation · Platform 2",
        title: "Bounce Up to the Sky-Terrace",
        body: "Roll Mirror 2 into the incoming beam and angle it up-right toward the Eastern Sky-Terrace, then climb up to Mirror 3!"
      },
      {
        id: "l2p5_t3",
        x: 1995,
        y: 302,
        tag: "Mirror Navigation · Platform 3",
        title: "Complete the Continuous Path",
        body: "Adjust Mirror 3 (Q) to direct the 3-mirror sunbeam up into the Sky-Terrace Collector and unseal the Sanctuary Exit!"
      }
    ];

    const shards = [
      { id: "l2p5_s1", x: 195, y: 158, collected: false, locked: true },
      { id: "l2p5_s2", x: 485, y: 318, collected: false, locked: false },
      { id: "l2p5_s3", x: 1280, y: 492, collected: false, locked: false },
      { id: "l2p5_s4", x: 1650, y: 334, collected: false, locked: false },
      { id: "l2p5_s5", x: 2320, y: 254, collected: false, locked: false }
    ];

    const relics = [
      {
        id: "westSurvey",
        x: 235,
        y: 278,
        kind: "blueprint",
        examined: false,
        title: "Three-Tier Relay Map",
        body: "One skylight feeds all three observatory tiers—apprentices climbed between terraces to tune each bronze dish in sequence."
      },
      {
        id: "basinTrack",
        x: 1185,
        y: 540,
        kind: "wheel",
        examined: false,
        title: "Valley Mirror Carriage",
        body: "Positioned at the lowest point in the chamber, this carriage catches high beams and slings them back skyward."
      },
      {
        id: "skyCollector",
        x: 2265,
        y: 302,
        kind: "amphorae",
        examined: false,
        title: "High Sky-Terrace Collector",
        body: "Only a continuous three-bounce beam carries enough aligned light across the gulf to energize the upper sanctuary seal."
      }
    ];

    const pots = [
      { x: 135, y: 278, variant: 0, broken: false },
      { x: 815, y: 540, variant: 1, broken: false },
      { x: 1355, y: 540, variant: 2, broken: false },
      { x: 2075, y: 302, variant: 0, broken: false },
      { x: 2555, y: 302, variant: 1, broken: false }
    ];

    const sunbeams = [
      { x: 235, w: 120, skew: 0, alpha: 0.11 },
      { x: 960, w: 170, skew: 100, alpha: 0.08 },
      { x: 2050, w: 150, skew: 80, alpha: 0.08 }
    ];

    const lanterns = [
      { x: 420, y: 95, len: 76 },
      { x: 1060, y: 105, len: 84 },
      { x: 1720, y: 95, len: 76 },
      { x: 2360, y: 92, len: 74 }
    ];

    return {
      level: 2,
      phase: 5,
      title: "Phase 5 — Mirror Navigation",
      startHeading: "Mirror Navigation",
      startDesc:
        "Travel across three tiered observatory platforms to align three bronze mirrors and establish one continuous sunlight path.",
      completeKicker: "Level 2 · Phase 5 Complete",
      completeHeading: "Three-Tier Path Aligned",
      completeDesc:
        "You navigated all three observatory platforms and connected every mirror into a continuous blaze of sunlight!",
      width: 2850,
      height: 620,
      spawn: { x: 88, y: 226 },
      goal: { x: 2635, y: 154, w: 96, h: 148 },
      platforms,
      gates,
      mirrors,
      skylights,
      receptors,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
  }

  function createLevel2(phase) {
    if (phase === 5) return createLevel2Phase5();
    if (phase === 4) return createLevel2Phase4();
    if (phase === 3) return createLevel2Phase3();
    if (phase === 2) return createLevel2Phase2();
    return createLevel2Phase1();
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

  function updateSunOptics(dt, level, audio, particles) {
    for (const rec of level.receptors) {
      rec.lit = false;
    }

    const MAX_BOUNCES = 6;
    for (const sky of level.skylights) {
      sky.segments = [];
      let ox = sky.originX;
      if (sky.beamHalfWidth && sky.dx === 0 && sky.dy === 1) {
        const targetMirror = level.mirrors.find(
          (m) =>
            !m.fixedMirror &&
            m.pivotY > sky.originY &&
            Math.abs(m.x - sky.originX) <= sky.beamHalfWidth
        );
        if (targetMirror) {
          ox = targetMirror.x;
        }
      }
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
          bounce,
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
          audio.playGateOpen();
          particles.emitBurst(rec.x, rec.y, "#ffd875", 20);

          if (rec.opensGateId) {
            const gate = level.gates.find((g) => g.id === rec.opensGateId);
            if (gate) {
              gate.open = true;
              particles.emitDust(gate.x + gate.w * 0.5, gate.y + gate.h, 12, 1.2);
            }
          }
          if (rec.unlocksShardId) {
            const shard = level.shards.find((s) => s.id === rec.unlocksShardId);
            if (shard) {
              shard.locked = false;
              particles.emitBurst(shard.x, shard.y, "#72e6e8", 16);
            }
          }
        }
      } else {
        rec.charge = Math.max(0, rec.charge - dt * 1.05);
      }
    }

    for (const gate of level.gates) {
      if (gate.requiresGroup && !gate.open) {
        const groupRecs = level.receptors.filter((r) => r.groupId === gate.requiresGroup);
        if (groupRecs.length > 0 && groupRecs.every((r) => r.activated)) {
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

      for (const plat of level.platforms) {
        if (!isPlatformActive(plat, level)) continue;
        if (!this.overlaps(plat)) continue;

        if (plat.type === "solid") {
          if (this.vy > 0) {
            this.y = plat.y - this.h;
            this.vy = 0;
            this.onGround = true;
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

      if (this.y > level.height + 120) {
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
          x: Math.random() * 3100,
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
          color: "rgba(218, 224, 238, 0.65)"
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
        const alpha = 0.18 + 0.2 * Math.sin(m.phase);
        ctx.fillStyle = `rgba(255, 228, 165, ${alpha.toFixed(3)})`;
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

  class ObservatoryRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = canvas.width;
      this.height = canvas.height;
    }

    render({ level, player, cameraX, time, particles, nearRelic, nearMirror }) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      this.drawBackdrop(ctx, cameraX, time);

      ctx.save();
      ctx.translate(-cameraX, 0);

      this.drawArchitecture(ctx, level);
      this.drawSunbeams(ctx, level.sunbeams, time);
      this.drawConduits(ctx, level.receptors, time);
      this.drawPlatforms(ctx, level.platforms, level.gates);
      this.drawLanterns(ctx, level.lanterns, time);
      this.drawTablets(ctx, level.tablets, player, time);
      this.drawPots(ctx, level.pots);
      this.drawReceptors(ctx, level.receptors, time);
      this.drawMirrors(ctx, level.mirrors, nearMirror, time);
      this.drawRelics(ctx, level.relics, nearRelic, time);
      this.drawShards(ctx, level.shards, time);
      this.drawGoal(ctx, level.goal, player, time);
      this.drawFocusedRays(ctx, level.skylights, time);
      this.drawPlayer(ctx, player, time);
      particles.draw(ctx);

      ctx.restore();
    }

    drawBackdrop(ctx, cameraX, time) {
      // Twilight observatory stone & indigo-slate backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, this.height);
      sky.addColorStop(0, "#151c29");
      sky.addColorStop(0.58, "#222938");
      sky.addColorStop(1, "#131720");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, this.width, this.height);

      // Distant canyon ridges outside observatory windows
      const p1 = -(cameraX * 0.16) % 600;
      ctx.fillStyle = "#2c3245";
      for (let i = -1; i < 4; i++) {
        const bx = p1 + i * 600;
        ctx.beginPath();
        ctx.moveTo(bx, 420);
        ctx.lineTo(bx + 150, 265);
        ctx.lineTo(bx + 310, 345);
        ctx.lineTo(bx + 455, 235);
        ctx.lineTo(bx + 600, 420);
        ctx.closePath();
        ctx.fill();
      }

      // Observatory gothic/sandstone arches
      const p2 = -(cameraX * 0.36) % 360;
      ctx.fillStyle = "#191f2b";
      for (let i = -1; i < 5; i++) {
        const ax = p2 + i * 360;
        ctx.fillRect(ax, 60, 46, 480);
        ctx.beginPath();
        ctx.arc(ax + 180, 175, 134, Math.PI, 0, false);
        ctx.lineWidth = 28;
        ctx.strokeStyle = "#191f2b";
        ctx.stroke();
      }

      const pulse = 0.08 + 0.03 * Math.sin(time * 2);
      const glow = ctx.createRadialGradient(this.width * 0.78, 170, 20, this.width * 0.78, 170, 400);
      glow.addColorStop(0, `rgba(255, 216, 117, ${pulse})`);
      glow.addColorStop(1, "rgba(255, 216, 117, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    drawArchitecture(ctx, level) {
      ctx.fillStyle = "#11151d";
      ctx.fillRect(0, 0, level.width, 46);

      for (const sky of level.skylights) {
        const halfW = sky.beamHalfWidth || 24;
        ctx.fillStyle = "#ffe59e";
        ctx.fillRect(sky.originX - halfW, 34, halfW * 2, 12);
      }

      for (let x = 140; x < level.width; x += 280) {
        ctx.fillStyle = "#1d2432";
        ctx.fillRect(x, 46, 26, 34);
        ctx.strokeStyle = "rgba(212, 155, 75, 0.18)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x + 13, 188, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 15, 188);
        ctx.lineTo(x + 41, 188);
        ctx.stroke();
      }
    }

    drawSunbeams(ctx, sunbeams, time) {
      for (let i = 0; i < sunbeams.length; i++) {
        const b = sunbeams[i];
        const shimmer = b.alpha + Math.sin(time * 1.4 + i) * 0.02;
        const grad = ctx.createLinearGradient(b.x, 0, b.x + b.skew, 540);
        grad.addColorStop(0, `rgba(255, 224, 148, ${shimmer})`);
        grad.addColorStop(1, "rgba(255, 224, 148, 0)");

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

    drawConduits(ctx, receptors, time) {
      for (const rec of receptors) {
        if (!rec.conduitPoints || rec.conduitPoints.length < 2) continue;
        ctx.save();
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const pulse = rec.activated ? 0.8 + 0.2 * Math.sin(time * 5) : 1;
        ctx.strokeStyle = rec.activated
          ? `rgba(255, 216, 117, ${pulse.toFixed(3)})`
          : "rgba(181, 146, 94, 0.32)";
        ctx.beginPath();
        ctx.moveTo(rec.conduitPoints[0][0], rec.conduitPoints[0][1]);
        for (let i = 1; i < rec.conduitPoints.length; i++) {
          ctx.lineTo(rec.conduitPoints[i][0], rec.conduitPoints[i][1]);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    drawPlatforms(ctx, platforms, gates) {
      for (const p of platforms) {
        if (p.style === "wall") continue;

        if (p.style === "gate") {
          const gate = gates.find((g) => g.id === p.gateId);
          const slide = gate ? gate.slide : 0;
          const drawY = p.y - slide * (p.h - 10);
          const drawH = p.h * (1 - slide * 0.92);

          ctx.fillStyle = gate && gate.open ? "#7e6748" : "#5a4636";
          ctx.fillRect(p.x, drawY, p.w, drawH);
          ctx.strokeStyle = gate && gate.open ? "#ffd875" : "#c79b59";
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x + 1, drawY + 1, p.w - 2, Math.max(4, drawH - 2));
          continue;
        }

        if (p.type === "shelf") {
          ctx.fillStyle = "#7b5338";
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = "#ae7c52";
          ctx.fillRect(p.x, p.y, p.w, 5);
          ctx.fillStyle = "#4d3221";
          for (let sx = p.x + 18; sx < p.x + p.w - 14; sx += 32) {
            ctx.fillRect(sx, p.y + 4, 4, p.h - 6);
          }
          ctx.fillRect(p.x + 8, p.y + p.h, 8, 10);
          ctx.fillRect(p.x + p.w - 16, p.y + p.h, 8, 10);
        } else {
          ctx.fillStyle = "#3f383d";
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = "#766963";
          ctx.fillRect(p.x, p.y, p.w, 10);
          ctx.strokeStyle = "rgba(15, 18, 25, 0.45)";
          ctx.lineWidth = 2;
          for (let bx = p.x + 36; bx < p.x + p.w - 8; bx += 44) {
            ctx.beginPath();
            ctx.moveTo(bx, p.y + 10);
            ctx.lineTo(bx, p.y + Math.min(p.h, 48));
            ctx.stroke();
          }
        }
      }
    }

    drawLanterns(ctx, lanterns, time) {
      for (let i = 0; i < lanterns.length; i++) {
        const l = lanterns[i];
        const sway = Math.sin(time * 1.7 + i * 1.3) * 5;
        const bx = l.x + sway;
        const by = l.y + l.len;

        ctx.strokeStyle = "#464d5e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(l.x, 46);
        ctx.lineTo(bx, by);
        ctx.stroke();

        const halo = ctx.createRadialGradient(bx, by + 10, 4, bx, by + 10, 46);
        halo.addColorStop(0, "rgba(255, 216, 117, 0.35)");
        halo.addColorStop(1, "rgba(255, 216, 117, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(bx, by + 10, 46, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#9c6d3e";
        ctx.beginPath();
        ctx.ellipse(bx, by + 10, 10, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffe596";
        ctx.beginPath();
        ctx.arc(bx, by + 10, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawTablets(ctx, tablets, player, time) {
      for (const t of tablets) {
        const near = Math.hypot(player.cx - t.x, player.y + player.h - t.y) < 120;
        ctx.fillStyle = near ? "#6c7385" : "#4d5466";
        ctx.fillRect(t.x - 14, t.y - 44, 28, 44);
        ctx.fillStyle = near ? "#ffd875" : "#a89268";
        ctx.fillRect(t.x - 8, t.y - 35, 16, 4);
        ctx.fillRect(t.x - 8, t.y - 26, 12, 4);

        if (near) {
          const bob = Math.sin(time * 4) * 3;
          ctx.fillStyle = "rgba(255, 216, 117, 0.9)";
          ctx.beginPath();
          ctx.arc(t.x, t.y - 58 + bob, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawPots(ctx, pots) {
      for (const pot of pots) {
        if (pot.broken) {
          ctx.fillStyle = "#9d573a";
          ctx.fillRect(pot.x - 10, pot.y - 4, 6, 4);
          ctx.fillRect(pot.x + 4, pot.y - 3, 7, 3);
          continue;
        }
        const h = pot.variant === 1 ? 26 : pot.variant === 2 ? 22 : 20;
        const w = pot.variant === 2 ? 12 : 10;

        ctx.fillStyle = "#b05c3d";
        ctx.beginPath();
        ctx.ellipse(pot.x, pot.y - h * 0.45, w, h * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#d9845d";
        ctx.fillRect(pot.x - w * 0.55, pot.y - h, w * 1.1, 4);
      }
    }

    drawReceptors(ctx, receptors, time) {
      for (const r of receptors) {
        const active = r.activated;
        const isCollector = r.kind === "collector";
        const glowAlpha = active ? 0.65 : r.lit ? 0.45 : 0.14;
        const glowR = r.radius + (isCollector ? 34 : 22);

        const glow = ctx.createRadialGradient(r.x, r.y, 4, r.x, r.y, glowR);
        glow.addColorStop(0, `rgba(255, 216, 117, ${glowAlpha})`);
        glow.addColorStop(1, "rgba(255, 216, 117, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(r.x, r.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        if (isCollector) {
          ctx.save();
          ctx.translate(r.x, r.y);
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI * 2 * i) / 6 + (active ? time * 0.35 : 0);
            ctx.save();
            ctx.rotate(a);
            ctx.fillStyle = active ? "#eef2f7" : "#778196";
            ctx.beginPath();
            ctx.ellipse(0, -r.radius - 9, 6.5, 11.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        ctx.fillStyle = "#313644";
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = active ? "#ffd875" : "#b89052";
        ctx.lineWidth = isCollector ? 3.5 : 3;
        ctx.stroke();

        if (r.charge > 0) {
          ctx.strokeStyle = "#fff1a8";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius - 4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * r.charge);
          ctx.stroke();
        }

        const pulse = active ? 1 + Math.sin(time * 5) * 0.08 : 1;
        ctx.fillStyle = active ? "#ffe680" : r.lit ? "#ffd875" : "#6b5d47";
        ctx.beginPath();
        ctx.arc(r.x, r.y, (isCollector ? 12 : 9) * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawMirrors(ctx, mirrors, nearMirror, time) {
      for (const m of mirrors) {
        const g = getMirrorGeometry(m);
        const isNear = !m.fixedMirror && nearMirror && nearMirror.id === m.id;

        if (m.fixedMirror) {
          // Ceiling/wall gilded relay bracket
          ctx.strokeStyle = "#50596c";
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(m.x, m.baseY);
          ctx.lineTo(m.x, m.pivotY);
          ctx.stroke();

          ctx.save();
          ctx.lineCap = "round";
          ctx.strokeStyle = "#6c4f2c";
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.moveTo(g.x1 - g.nx * 3.5, g.y1 - g.ny * 3.5);
          ctx.lineTo(g.x2 - g.nx * 3.5, g.y2 - g.ny * 3.5);
          ctx.stroke();

          ctx.strokeStyle = "#72e6e8";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(g.x1, g.y1);
          ctx.lineTo(g.x2, g.y2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = "#d49b4b";
          ctx.beginPath();
          ctx.arc(m.x, m.pivotY, 6, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "rgba(17, 21, 29, 0.85)";
          ctx.beginPath();
          ctx.roundRect(m.x - 36, m.pivotY - 30, 72, 18, 5);
          ctx.fill();
          ctx.fillStyle = "#72e6e8";
          ctx.font = "bold 10px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(m.label, m.x, m.pivotY - 17.5);
          continue;
        }

        // Brass rail track if mirror is movable
        if (m.movable) {
          ctx.fillStyle = "#3a404f";
          ctx.fillRect(m.trackMinX - 18, m.baseY - 4, m.trackMaxX - m.trackMinX + 36, 4);
          ctx.fillStyle = "#c79b59";
          ctx.fillRect(m.trackMinX - 18, m.baseY - 4, m.trackMaxX - m.trackMinX + 36, 1.5);
        }

        // Adjustable bronze mount pedestal
        ctx.fillStyle = "#4d5568";
        ctx.fillRect(m.x - 14, m.pivotY, 28, m.baseY - m.pivotY);
        ctx.fillStyle = "#d49b4b";
        ctx.fillRect(m.x - 20, m.baseY - 7, 40, 7);

        if (m.movable) {
          ctx.fillStyle = "#8a683a";
          ctx.beginPath();
          ctx.arc(m.x - 12, m.baseY - 4, 4, 0, Math.PI * 2);
          ctx.arc(m.x + 12, m.baseY - 4, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        if (isNear) {
          ctx.save();
          ctx.strokeStyle = "rgba(255, 216, 117, 0.36)";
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
        ctx.strokeStyle = "#7b5932";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(g.x1 - g.nx * 3, g.y1 - g.ny * 3);
        ctx.lineTo(g.x2 - g.nx * 3, g.y2 - g.ny * 3);
        ctx.stroke();

        ctx.strokeStyle = isNear ? "#ffe69c" : "#f7cd7c";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(g.x1, g.y1);
        ctx.lineTo(g.x2, g.y2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "#d49b4b";
        ctx.beginPath();
        ctx.arc(m.x, m.pivotY, 6, 0, Math.PI * 2);
        ctx.fill();

        if (isNear) {
          const deg = Math.round((m.angle * 180) / Math.PI);
          const sign = deg > 0 ? `+${deg}°` : `${deg}°`;
          const py = m.pivotY - 58 + Math.sin(time * 4) * 2.5;

          ctx.fillStyle = "rgba(17, 21, 29, 0.94)";
          ctx.strokeStyle = "#ffd875";
          ctx.lineWidth = 1.5;
          const labelText = m.movable
            ? `${m.label} · Roll / [Q/E] (${sign})`
            : `${m.label} · [Q/E] (${sign})`;
          const boxW = m.movable ? 196 : 148;
          ctx.beginPath();
          ctx.roundRect(m.x - boxW * 0.5, py - 14, boxW, 26, 7);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#ffd875";
          ctx.font = "bold 11px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(labelText, m.x, py + 3);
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
              ? `rgba(255, 216, 117, ${(0.28 * pulse).toFixed(3)})`
              : `rgba(255, 228, 150, ${(0.22 * pulse).toFixed(3)})`;
          ctx.lineWidth = seg.kind === "reflected" ? 15 : 18;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          ctx.strokeStyle =
            seg.kind === "reflected"
              ? `rgba(255, 248, 204, ${(0.92 * pulse).toFixed(3)})`
              : `rgba(255, 240, 180, ${(0.76 * pulse).toFixed(3)})`;
          ctx.lineWidth = seg.kind === "reflected" ? 4.5 : 4;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          const flareR = seg.kind === "reflected" ? 12 : 10;
          const flare = ctx.createRadialGradient(seg.x2, seg.y2, 1, seg.x2, seg.y2, flareR);
          flare.addColorStop(0, "rgba(255, 250, 220, 0.95)");
          flare.addColorStop(1, "rgba(255, 216, 117, 0)");
          ctx.fillStyle = flare;
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, flareR, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }

        // Bounce count badge at final reflection impact
        if (sky.segments.length >= 2) {
          const last = sky.segments[sky.segments.length - 1];
          const bounces = sky.segments.length - 1;
          if (bounces >= 2) {
            ctx.save();
            ctx.fillStyle = "rgba(17, 21, 29, 0.85)";
            ctx.beginPath();
            ctx.roundRect(last.x2 - 28, last.y2 - 28, 56, 18, 5);
            ctx.fill();
            ctx.fillStyle = "#72e6e8";
            ctx.font = "bold 10px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`${bounces}× Bounce`, last.x2, last.y2 - 15.5);
            ctx.restore();
          }
        }
      }
    }

    drawRelics(ctx, relics, nearRelic, time) {
      for (const r of relics) {
        const pulse = 0.55 + 0.35 * Math.sin(time * 3.4);
        if (!r.examined) {
          const glow = ctx.createRadialGradient(r.x, r.y - 24, 4, r.x, r.y - 24, 34);
          glow.addColorStop(0, `rgba(255, 216, 117, ${0.35 * pulse})`);
          glow.addColorStop(1, "rgba(255, 216, 117, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(r.x, r.y - 24, 34, 0, Math.PI * 2);
          ctx.fill();
        }

        if (r.kind === "wheel") {
          ctx.fillStyle = "#535a6c";
          ctx.fillRect(r.x - 18, r.y - 18, 36, 18);
          ctx.fillStyle = "#9da8ba";
          ctx.fillRect(r.x - 24, r.y - 26, 48, 8);
          ctx.fillStyle = "#d49b4b";
          ctx.fillRect(r.x - 9, r.y - 38, 18, 12);
        } else if (r.kind === "amphorae") {
          ctx.fillStyle = "#4d5263";
          ctx.fillRect(r.x - 24, r.y - 36, 48, 36);
          ctx.fillStyle = "#72e6e8";
          ctx.beginPath();
          ctx.ellipse(r.x - 10, r.y - 20, 7, 13, 0, 0, Math.PI * 2);
          ctx.ellipse(r.x + 11, r.y - 18, 6, 11, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#4f4a45";
          ctx.fillRect(r.x - 16, r.y - 32, 32, 32);
          ctx.fillStyle = "#eae2cf";
          ctx.fillRect(r.x - 20, r.y - 38, 40, 10);
          ctx.fillStyle = "#d49b4b";
          ctx.beginPath();
          ctx.arc(r.x, r.y - 33, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (nearRelic && nearRelic.id === r.id) {
          const py = r.y - 58 + Math.sin(time * 4) * 3;
          ctx.fillStyle = "rgba(17, 21, 29, 0.92)";
          ctx.strokeStyle = "#ffd875";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(r.x - 42, py - 13, 84, 24, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#ffd875";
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
          ctx.strokeStyle = "rgba(255, 216, 117, 0.8)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(s.x, sy, 15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "rgba(114, 230, 232, 0.35)";
          ctx.beginPath();
          ctx.arc(s.x, sy, 6, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const aura = ctx.createRadialGradient(s.x, sy, 2, s.x, sy, 24);
        aura.addColorStop(0, "rgba(114, 230, 232, 0.48)");
        aura.addColorStop(1, "rgba(114, 230, 232, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(s.x, sy, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#72e6e8";
        ctx.beginPath();
        ctx.moveTo(s.x, sy - 11);
        ctx.lineTo(s.x + 8, sy);
        ctx.lineTo(s.x, sy + 11);
        ctx.lineTo(s.x - 8, sy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ebffff";
        ctx.beginPath();
        ctx.moveTo(s.x, sy - 6);
        ctx.lineTo(s.x + 3.5, sy);
        ctx.lineTo(s.x, sy + 6);
        ctx.lineTo(s.x - 3.5, sy);
        ctx.closePath();
        ctx.fill();
      }
    }

    drawGoal(ctx, goal, player, time) {
      const cx = goal.x + goal.w * 0.5;
      const dist = Math.abs(player.cx - cx);
      const proximity = Math.max(0.35, Math.min(1, 1 - dist / 450));

      ctx.fillStyle = "#5c4a38";
      ctx.beginPath();
      ctx.roundRect(goal.x - 16, goal.y - 24, goal.w + 32, goal.h + 24, [58, 58, 0, 0]);
      ctx.fill();

      const portalGrad = ctx.createLinearGradient(cx, goal.y, cx, goal.y + goal.h);
      portalGrad.addColorStop(0, `rgba(114, 230, 232, ${0.75 * proximity})`);
      portalGrad.addColorStop(1, `rgba(255, 216, 117, ${0.65 * proximity})`);
      ctx.fillStyle = portalGrad;
      ctx.beginPath();
      ctx.roundRect(goal.x, goal.y, goal.w, goal.h, [46, 46, 0, 0]);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, goal.y - 2);
      ctx.rotate(time * 0.8);
      ctx.strokeStyle = "#ffd875";
      ctx.lineWidth = 2;
      for (let a = 0; a < 8; a++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(18, 0);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#72e6e8";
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

      ctx.fillStyle = "#ffd875";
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
  const renderer = new ObservatoryRenderer(canvas);

  let currentPhase = 1;
  let level = createLevel2(currentPhase);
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

    startHeadingEl.textContent = level.startHeading;
    startDescEl.textContent = level.startDesc;
    startBtn.textContent = `Begin Phase ${currentPhase}`;
    startP2Btn.classList.toggle("hidden", currentPhase === 2);
    startP3Btn.classList.toggle("hidden", currentPhase === 3);
    startP4Btn.classList.toggle("hidden", currentPhase === 4);
    startP5Btn.classList.toggle("hidden", currentPhase === 5);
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
    level = createLevel2(currentPhase);
    player = new Player(level.spawn.x, level.spawn.y);
    particles = new ParticleSystem();
    cameraX = 0;
    runElapsed = 0;
    manualLoreTimer = 0;
    hideLore();
    syncPhaseUI();
    updateSunOptics(0, level, audio, particles);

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

    if (currentPhase < 5) {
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

  startBtn.addEventListener("click", () => beginGame(currentPhase));
  startP2Btn.addEventListener("click", () => beginGame(2));
  startP3Btn.addEventListener("click", () => beginGame(3));
  startP4Btn.addEventListener("click", () => beginGame(4));
  startP5Btn.addEventListener("click", () => beginGame(5));
  resumeBtn.addEventListener("click", togglePause);
  pauseResetBtn.addEventListener("click", () => loadPhase(currentPhase, true));
  nextPhaseBtn.addEventListener("click", () => {
    if (currentPhase < 5) loadPhase(currentPhase + 1, true);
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
      if (m.fixedMirror) continue;
      const d = Math.hypot(player.cx - m.x, player.y + player.h - m.baseY);
      if (d < bestDist) {
        bestDist = d;
        closest = m;
      }
    }
    return closest;
  }

  function updateMovableMirrors(dt, level, player, audio) {
    for (const m of level.mirrors) {
      if (!m.movable) continue;
      const box = { x: m.x - 16, y: m.baseY - 40, w: 32, h: 40 };
      if (player.overlaps(box) && Math.abs(player.vx) > 25 && player.y + player.h > m.baseY - 36) {
        const pushDir = player.cx < m.x ? 1 : -1;
        if (Math.sign(player.vx) === pushDir) {
          const nextX = Math.max(m.trackMinX, Math.min(m.trackMaxX, m.x + player.vx * 0.72 * dt));
          if (Math.abs(nextX - m.x) > 0.01) {
            m.x = nextX;
            audio.playMirrorRoll();
          }
        }
      }
    }
  }

  function updateSimulation(dt) {
    worldTime += dt;
    audio.tick(dt);
    particles.update(dt, level.width);

    if (state !== "playing") {
      keys.jumpJustPressed = false;
      keys.downJustPressed = false;
      keys.interactJustPressed = false;
      return { nearRelic: null, nearMirror: null };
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

    updateMovableMirrors(dt, level, player, audio);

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

    updateSunOptics(dt, level, audio, particles);

    for (const shard of level.shards) {
      if (shard.collected || shard.locked) continue;
      if (Math.hypot(player.cx - shard.x, player.cy - shard.y) < 30) {
        shard.collected = true;
        audio.playShard();
        particles.emitBurst(shard.x, shard.y, "#72e6e8", 16);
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
    if (nearRelic && keys.interactJustPressed) {
      if (!nearRelic.examined) {
        nearRelic.examined = true;
        particles.emitBurst(nearRelic.x, nearRelic.y - 24, "#ffd875", 14);
      }
      audio.playRelic();
      showLore("Observatory Relic", nearRelic.title, nearRelic.body, 5.5);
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

    return { nearRelic, nearMirror };
  }

  function frame(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    const { nearRelic, nearMirror } = updateSimulation(dt);
    renderer.render({
      level,
      player,
      cameraX,
      time: worldTime,
      particles,
      nearRelic,
      nearMirror
    });

    requestAnimationFrame(frame);
  }

  window.__CeramicHeliostatLevel2Debug = {
    createLevel2,
    createLevel2Phase1,
    createLevel2Phase2,
    createLevel2Phase3,
    createLevel2Phase4,
    createLevel2Phase5,
    updateSunOptics,
    updateMovableMirrors,
    castRayAgainstWorld,
    getMirrorGeometry
  };

  syncPhaseUI();
  updateSunOptics(0, level, audio, particles);
  updateHud();
  requestAnimationFrame(frame);
})();
