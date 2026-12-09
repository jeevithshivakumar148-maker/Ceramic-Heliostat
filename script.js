(function () {
  "use strict";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.stepCooldown = 0;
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

    playStep() {
      if (this.stepCooldown > 0) return;
      this.stepCooldown = 0.24;
      const jitter = 115 + Math.random() * 25;
      this.playTone({ freq: jitter, endFreq: 65, duration: 0.055, type: "triangle", gain: 0.035 });
    }

    tick(dt) {
      if (this.stepCooldown > 0) this.stepCooldown = Math.max(0, this.stepCooldown - dt);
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

    playComplete() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, idx) => {
        this.playTone({ freq: n, duration: 0.28, type: "triangle", gain: 0.08, delay: idx * 0.1 });
      });
    }
  }

  function createAncientWorkshopLevel() {
    const platforms = [
      // Main Workshop Floors (with a safe sunken clay basin at x: 1760..2260)
      { x: 0, y: 520, w: 1760, h: 120, type: "solid", style: "stone" },
      { x: 1760, y: 572, w: 500, h: 68, type: "solid", style: "claypit" },
      { x: 2260, y: 520, w: 1140, h: 120, type: "solid", style: "stone" },

      // Left & right workshop boundary walls
      { x: -40, y: 0, w: 56, h: 620, type: "solid", style: "wall" },
      { x: 3384, y: 0, w: 56, h: 620, type: "solid", style: "wall" },

      // Zone 1: Gentle beginner step-ups & workbench
      { x: 340, y: 478, w: 110, h: 42, type: "solid", style: "terracotta" },
      { x: 450, y: 440, w: 110, h: 80, type: "solid", style: "terracotta" },
      { x: 640, y: 446, w: 130, h: 18, type: "shelf", style: "wood" },

      // Zone 2: Multi-tier drying shelves (one-way platforms)
      { x: 960, y: 442, w: 165, h: 18, type: "shelf", style: "wood" },
      { x: 1150, y: 362, w: 170, h: 18, type: "shelf", style: "wood" },
      { x: 1355, y: 442, w: 160, h: 18, type: "shelf", style: "wood" },
      { x: 1185, y: 278, w: 140, h: 18, type: "shelf", style: "wood" },

      // Zone 3: Sunken clay basin stepping pillars + upper shelf bridge
      { x: 1760, y: 492, w: 72, h: 80, type: "solid", style: "terracotta" },
      { x: 1895, y: 474, w: 84, h: 98, type: "solid", style: "pillar" },
      { x: 2050, y: 446, w: 84, h: 126, type: "solid", style: "pillar" },
      { x: 2195, y: 486, w: 65, h: 86, type: "solid", style: "terracotta" },
      { x: 1965, y: 375, w: 145, h: 16, type: "shelf", style: "wood" },

      // Optional mezzanine arch for Shard #4
      { x: 2345, y: 438, w: 130, h: 18, type: "shelf", style: "wood" },
      { x: 2365, y: 350, w: 140, h: 18, type: "shelf", style: "wood" },

      // Zone 4: Kiln ante-chamber steps & hanging beam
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
      { id: "s1", x: 705, y: 404, collected: false },
      { id: "s2", x: 1255, y: 236, collected: false },
      { id: "s3", x: 2038, y: 335, collected: false },
      { id: "s4", x: 2435, y: 306, collected: false },
      { id: "s5", x: 2775, y: 290, collected: false }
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
      width: 3400,
      height: 620,
      spawn: { x: 96, y: 468 },
      goal: { x: 3215, y: 372, w: 96, h: 148 },
      platforms,
      tablets,
      shards,
      relics,
      pots,
      sunbeams,
      lanterns
    };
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

    render({ level, player, cameraX, time, particles, nearRelic }) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      this.drawBackdrop(ctx, cameraX, time);

      ctx.save();
      ctx.translate(-cameraX, 0);

      this.drawWorkshopArchitecture(ctx, level);
      this.drawSunbeams(ctx, level.sunbeams, time);
      this.drawPlatforms(ctx, level.platforms);
      this.drawLanterns(ctx, level.lanterns, time);
      this.drawTablets(ctx, level.tablets, player, time);
      this.drawPots(ctx, level.pots);
      this.drawRelics(ctx, level.relics, nearRelic, time);
      this.drawShards(ctx, level.shards, time);
      this.drawKilnGoal(ctx, level.goal, player, time);
      this.drawPlayer(ctx, player, time);
      particles.draw(ctx);

      ctx.restore();
    }

    drawBackdrop(ctx, cameraX, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, this.height);
      sky.addColorStop(0, "#2b1b14");
      sky.addColorStop(0.55, "#3a2419");
      sky.addColorStop(1, "#1e130e");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, this.width, this.height);

      const p1 = -(cameraX * 0.16) % 600;
      ctx.fillStyle = "#4d2f20";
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
      ctx.fillStyle = "#291912";
      for (let i = -1; i < 5; i++) {
        const ax = p2 + i * 360;
        ctx.fillRect(ax, 60, 46, 480);
        ctx.beginPath();
        ctx.arc(ax + 180, 175, 134, Math.PI, 0, false);
        ctx.lineWidth = 28;
        ctx.strokeStyle = "#291912";
        ctx.stroke();
      }

      const pulse = 0.08 + 0.03 * Math.sin(time * 2);
      const glow = ctx.createRadialGradient(this.width * 0.85, 180, 20, this.width * 0.85, 180, 380);
      glow.addColorStop(0, `rgba(245, 194, 107, ${pulse})`);
      glow.addColorStop(1, "rgba(245, 194, 107, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    drawWorkshopArchitecture(ctx, level) {
      ctx.fillStyle = "#19100c";
      ctx.fillRect(0, 0, level.width, 46);

      for (let x = 120; x < level.width; x += 260) {
        ctx.fillStyle = "#241610";
        ctx.fillRect(x, 46, 28, 32);
        ctx.strokeStyle = "rgba(217, 107, 67, 0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + 14, 190, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 14, 190, 12, 0, Math.PI * 2);
        ctx.stroke();
      }

      const rackPositions = [520, 1060, 1500, 2660];
      for (const rx of rackPositions) {
        ctx.fillStyle = "rgba(24, 14, 10, 0.55)";
        ctx.fillRect(rx, 290, 12, 230);
        ctx.fillRect(rx + 116, 290, 12, 230);
        ctx.fillRect(rx - 4, 330, 136, 9);
        ctx.fillRect(rx - 4, 395, 136, 9);
        ctx.fillRect(rx - 4, 460, 136, 9);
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

    drawPlatforms(ctx, platforms) {
      for (const p of platforms) {
        if (p.style === "wall") continue;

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

    drawKilnGoal(ctx, goal, player, time) {
      const cx = goal.x + goal.w * 0.5;
      const dist = Math.abs(player.cx - cx);
      const proximity = Math.max(0.35, Math.min(1, 1 - dist / 450));

      ctx.fillStyle = "#7a3b25";
      ctx.beginPath();
      ctx.roundRect(goal.x - 16, goal.y - 24, goal.w + 32, goal.h + 24, [58, 58, 0, 0]);
      ctx.fill();

      const portalGrad = ctx.createLinearGradient(cx, goal.y, cx, goal.y + goal.h);
      portalGrad.addColorStop(0, `rgba(255, 214, 130, ${0.85 * proximity})`);
      portalGrad.addColorStop(1, `rgba(217, 107, 67, ${0.55 * proximity})`);
      ctx.fillStyle = portalGrad;
      ctx.beginPath();
      ctx.roundRect(goal.x, goal.y, goal.w, goal.h, [46, 46, 0, 0]);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, goal.y - 2);
      ctx.rotate(time * 0.5);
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
  const startOverlay = document.getElementById("start-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const completeOverlay = document.getElementById("complete-overlay");

  const startBtn = document.getElementById("start-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const pauseResetBtn = document.getElementById("pause-reset-btn");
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

  let level = createAncientWorkshopLevel();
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
    interactJustPressed: false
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

  function resetLevel(enterPlaying = true) {
    level = createAncientWorkshopLevel();
    player = new Player(level.spawn.x, level.spawn.y);
    particles = new ParticleSystem();
    cameraX = 0;
    runElapsed = 0;
    manualLoreTimer = 0;
    hideLore();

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

  function beginGame() {
    audio.ensureContext();
    startOverlay.classList.add("hidden");
    state = "playing";
    canvas.focus();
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
    finalShardsEl.textContent = `${collected} / ${level.shards.length}`;
    finalRelicsEl.textContent = `${examined} / ${level.relics.length}`;
    finalTimeEl.textContent = formatTime(runElapsed);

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

    if (e.code === "KeyE" && !e.repeat) {
      keys.interactJustPressed = true;
    }

    if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
      if (state === "playing" || state === "paused") togglePause();
    }

    if (e.code === "KeyR" && !e.repeat && state !== "start") {
      resetLevel(true);
    }

    if (e.code === "KeyM" && !e.repeat) {
      const muted = audio.toggleMute();
      audioToggleBtn.textContent = muted ? "🔇" : "🔊";
    }

    if (e.code === "Enter" && state === "start") {
      beginGame();
    }
  }

  function handleKeyUp(e) {
    if (e.code === "KeyA" || e.code === "ArrowLeft") keys.left = false;
    if (e.code === "KeyD" || e.code === "ArrowRight") keys.right = false;
    if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
      keys.jumpHeld = false;
    }
  }

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);

  startBtn.addEventListener("click", beginGame);
  resumeBtn.addEventListener("click", togglePause);
  pauseResetBtn.addEventListener("click", () => resetLevel(true));
  replayBtn.addEventListener("click", () => resetLevel(true));
  resetBtn.addEventListener("click", () => resetLevel(true));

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

  function updateSimulation(dt) {
    worldTime += dt;
    audio.tick(dt);
    particles.update(dt, level.width);

    if (state !== "playing") {
      keys.jumpJustPressed = false;
      keys.downJustPressed = false;
      keys.interactJustPressed = false;
      return null;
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

    for (const shard of level.shards) {
      if (shard.collected) continue;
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
    if (nearRelic && keys.interactJustPressed) {
      if (!nearRelic.examined) {
        nearRelic.examined = true;
        particles.emitBurst(nearRelic.x, nearRelic.y - 24, "#f5c26b", 14);
      }
      audio.playRelic();
      showLore("Workshop Relic", nearRelic.title, nearRelic.body, 5.5);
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

    return nearRelic;
  }

  function frame(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    const nearRelic = updateSimulation(dt);
    renderer.render({
      level,
      player,
      cameraX,
      time: worldTime,
      particles,
      nearRelic
    });

    requestAnimationFrame(frame);
  }

  updateHud();
  requestAnimationFrame(frame);
})();
