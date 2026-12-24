import { SoundEngine } from './audio';
import { getSkillCooldown, getSkillPower, SKILL_ORDER, SKIN_CATALOG } from './catalog';
import type {
  DrillFocus,
  EnemyKind,
  GameMode,
  GameState,
  HudSnapshot,
  RunSummary,
  SkillId,
  SkillProgress,
  SkinId,
} from './types';
import { pickWord } from './words';

const SKY_BACKDROP_SRC = '/src/assets/images/sky_island_horizon_1798074261540.jpg';

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  word: string;
  secondaryWord?: string;
  typed: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  hitFlash: number;
  shakeTimer: number;
  spawnPop: number; // 0 -> 1 scale-in
  armorStage: number; // 2 for zeppelin initially, 1 after first word
  warningSent: boolean;
  isChild?: boolean;
  radius: number;
}

interface Projectile {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetId: number;
  progress: number;
  speed: number;
  isGolden: boolean;
  char: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rot: number;
  vrot: number;
  shape: 'rect' | 'circle' | 'feather' | 'ring';
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface CloudPuff {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  layer: 0 | 1;
  alpha: number;
}

interface AmbientPlane {
  x: number;
  y: number;
  speed: number;
  scale: number;
  alpha: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface HomingRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetId: number;
  life: number;
  smokeTimer: number;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
}

interface AtmospherePhase {
  name: string;
  tintTop: string;
  tintBottom: string;
  tintAlpha: number;
  starsAlpha: number;
  beamAlpha: number;
}

const ATMOSPHERES: ReadonlyArray<AtmospherePhase> = [
  { name: '晨光航線', tintTop: 'rgba(19, 64, 98, 0.08)', tintBottom: 'rgba(255, 224, 178, 0.14)', tintAlpha: 1, starsAlpha: 0, beamAlpha: 0.18 },
  { name: '晴空正午', tintTop: 'rgba(22, 92, 138, 0.14)', tintBottom: 'rgba(235, 244, 248, 0.08)', tintAlpha: 1, starsAlpha: 0, beamAlpha: 0.1 },
  { name: '琥珀黃昏', tintTop: 'rgba(104, 48, 62, 0.34)', tintBottom: 'rgba(230, 148, 72, 0.28)', tintAlpha: 1, starsAlpha: 0.18, beamAlpha: 0.32 },
  { name: '暮港藍調', tintTop: 'rgba(20, 34, 68, 0.56)', tintBottom: 'rgba(168, 96, 86, 0.26)', tintAlpha: 1, starsAlpha: 0.55, beamAlpha: 0.48 },
  { name: '星燈夜航', tintTop: 'rgba(12, 22, 46, 0.72)', tintBottom: 'rgba(30, 58, 92, 0.44)', tintAlpha: 1, starsAlpha: 0.9, beamAlpha: 0.65 },
];

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRunComplete: (summary: RunSummary) => void;
}

export class WordwindEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundEngine;
  private callbacks: EngineCallbacks;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitTimer = 0;

  private backdropImg: HTMLImageElement | null = null;
  private backdropLoaded = false;

  // Game state
  private state: GameState = 'TITLE';
  private mode: GameMode = 'defense';
  private drillFocus: DrillFocus = 'home';
  private weakKeySeeds: string[] = [];
  private showKeyGuide = false;

  // Run metrics
  private score = 0;
  private wave = 1;
  private lives = 4;
  private maxLives = 4;
  private combo = 0;
  private maxCombo = 0;
  private wordsCleared = 0;
  private waveWordsCleared = 0;
  private stampCharge = 0;
  private elapsedPlayTime = 0;
  private timeRemaining = 60;
  private drillTarget = 24;
  private totalKeystrokes = 0;
  private correctKeystrokes = 0;
  private errorMap: Record<string, number> = {};
  private waveBanner: string | null = null;
  private waveBannerTimer = 0;
  private imeWarningTimer = 0;

  // Rolling WPM timestamps (correct keystrokes in last 15s for responsive feel + overall average)
  private recentHitTimes: number[] = [];

  // Entities
  private nextEntityId = 1;
  private enemies: EnemyEntity[] = [];
  private lockedId: number | null = null;
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private shockwaves: Shockwave[] = [];
  private clouds: CloudPuff[] = [];
  private ambientPlanes: AmbientPlane[] = [];
  private stars: Array<{ x: number; y: number; r: number; twinkle: number }> = [];
  private recentWords: string[] = [];

  // Spawning
  private spawnTimer = 0.8;
  private goldenTimer = 18;

  // Tower & Juice
  private turretAngle = -Math.PI / 2;
  private turretRecoil = 0;
  private turretSquash = 1;
  private hitstopTimer = 0;
  private shakeMag = 0;
  private flashOverlay = 0;
  private flashColor = '#d44936';
  private beamAngle = 0;
  private worldTime = 0;
  private inputLocked = false;

  // Loadout: skills & skin
  private skillLoadout: Record<SkillId, SkillProgress> = {
    freeze: { level: 0, auto: true },
    rocket: { level: 0, auto: true },
    shield: { level: 0, auto: true },
  };
  private equippedSkin: SkinId = 'classic';
  private skillCooldowns: Record<SkillId, number> = {
    freeze: 0,
    rocket: 0,
    shield: 0,
  };
  private freezeActive = 0;
  private shieldActive = 0;
  private rockets: HomingRocket[] = [];
  private snowflakes: Snowflake[] = [];

  // Bound listeners
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundResize: () => void;
  private boundVisibility: () => void;
  private boundBlur: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    sound: SoundEngine,
    callbacks: EngineCallbacks,
    initialMuted = false,
    initialShowKeyGuide = false,
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.sound = sound;
    this.sound.setMuted(initialMuted);
    this.callbacks = callbacks;
    this.showKeyGuide = initialShowKeyGuide;

    this.loadBackdrop();
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundResize = this.resize.bind(this);
    this.boundVisibility = this.handleVisibilityChange.bind(this);
    this.boundBlur = this.handleBlur.bind(this);

    this.resize();
    this.initScenery();
    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  private loadBackdrop(): void {
    const img = new Image();
    img.src = SKY_BACKDROP_SRC;
    img.onload = () => {
      this.backdropImg = img;
      this.backdropLoaded = true;
    };
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibility);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('visibilitychange', this.boundVisibility);
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    this.height = Math.max(320, Math.floor(rect?.height ?? window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private initScenery(): void {
    this.clouds = [];
    for (let i = 0; i < 8; i++) {
      const layer: 0 | 1 = i < 4 ? 0 : 1;
      this.clouds.push({
        x: Math.random() * this.width,
        y: layer === 0 ? this.height * (0.14 + Math.random() * 0.42) : this.height * (0.58 + Math.random() * 0.24),
        w: layer === 0 ? 110 + Math.random() * 140 : 170 + Math.random() * 180,
        h: layer === 0 ? 32 + Math.random() * 24 : 46 + Math.random() * 34,
        speed: layer === 0 ? 8 + Math.random() * 10 : 16 + Math.random() * 14,
        layer,
        alpha: layer === 0 ? 0.34 : 0.56,
      });
    }

    this.ambientPlanes = [];
    for (let i = 0; i < 3; i++) {
      this.ambientPlanes.push({
        x: Math.random() * this.width,
        y: this.height * (0.2 + Math.random() * 0.35),
        speed: 18 + Math.random() * 16,
        scale: 0.4 + Math.random() * 0.25,
        alpha: 0.24 + Math.random() * 0.14,
      });
    }

    this.stars = [];
    for (let i = 0; i < 65; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.68,
        r: 0.8 + Math.random() * 1.5,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  private getTowerPos(): { x: number; y: number; defenseY: number } {
    const bottomReserve = this.showKeyGuide && this.state === 'PLAYING' ? 96 : 16;
    const defenseY = this.height - bottomReserve - 72;
    return {
      x: this.width * 0.5,
      y: this.height - bottomReserve - 42,
      defenseY,
    };
  }

  public setMuted(muted: boolean): void {
    this.sound.setMuted(muted);
    this.emitHud();
  }

  public setShowKeyGuide(show: boolean): void {
    this.showKeyGuide = show;
    this.emitHud();
  }

  public setPendingConfig(mode: GameMode, drillFocus: DrillFocus, weakKeySeeds: string[]): void {
    this.mode = mode;
    this.drillFocus = drillFocus;
    this.weakKeySeeds = weakKeySeeds;
  }

  public setLoadout(skills: Record<SkillId, SkillProgress>, equippedSkin: SkinId): void {
    this.skillLoadout = {
      freeze: { ...skills.freeze },
      rocket: { ...skills.rocket },
      shield: { ...skills.shield },
    };
    this.equippedSkin = equippedSkin;
    this.emitHud();
  }

  public setInputLocked(locked: boolean): void {
    this.inputLocked = locked;
  }

  public startGame(mode: GameMode, drillFocus: DrillFocus = 'home', weakKeySeeds: string[] = []): void {
    this.sound.unlock();
    this.mode = mode;
    this.drillFocus = drillFocus;
    this.weakKeySeeds = weakKeySeeds;
    if (mode === 'drill') {
      this.showKeyGuide = true;
    }

    const isShield = mode === 'defense' || mode === 'letters';
    this.state = 'PLAYING';
    this.score = 0;
    this.wave = 1;
    this.lives = isShield ? 4 : 1;
    this.maxLives = isShield ? 4 : 1;
    this.combo = 0;
    this.maxCombo = 0;
    this.wordsCleared = 0;
    this.waveWordsCleared = 0;
    this.stampCharge = isShield ? 35 : 0;
    this.elapsedPlayTime = 0;
    this.timeRemaining = mode === 'sprint' ? 60 : 90;
    this.drillTarget = 24;
    this.totalKeystrokes = 0;
    this.correctKeystrokes = 0;
    this.errorMap = {};
    this.recentHitTimes = [];
    this.recentWords = [];

    this.enemies = [];
    this.lockedId = null;
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.rockets = [];
    this.snowflakes = [];

    this.skillCooldowns = { freeze: 0, rocket: 0, shield: 0 };
    this.freezeActive = 0;
    this.shieldActive = 0;

    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.flashOverlay = 0;
    this.imeWarningTimer = 0;
    this.turretAngle = -Math.PI / 2;
    this.turretRecoil = 0;
    this.turretSquash = 1;
    this.spawnTimer = 0.12;
    this.goldenTimer = 14;

    if (mode === 'letters') {
      this.showWaveBanner(`主關卡 · 第 1 波 · ${ATMOSPHERES[0].name}`);
    } else if (mode === 'defense') {
      this.showWaveBanner(`挑戰關卡 · 第 1 波 · ${ATMOSPHERES[0].name}`);
    } else if (mode === 'sprint') {
      this.showWaveBanner('60 秒快打衝刺開始');
    } else {
      const label =
        drillFocus === 'home'
          ? '基準鍵 ASDF · JKL'
          : drillFocus === 'top'
            ? '上排鍵練習'
            : drillFocus === 'bottom'
              ? '下排鍵練習'
              : drillFocus === 'weak'
                ? '弱鍵專攻訓練'
                : '混合單字練習';
      this.showWaveBanner(label);
    }

    this.sound.playWaveChime();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.state = 'TITLE';
    this.enemies = [];
    this.lockedId = null;
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.waveBanner = null;
    this.emitHud();
  }

  public triggerStampWave(): void {
    if (this.state !== 'PLAYING' || (this.mode !== 'defense' && this.mode !== 'letters')) return;
    if (this.stampCharge < 100) return;

    this.stampCharge = 0;
    const tower = this.getTowerPos();
    this.shockwaves.push({
      x: tower.x,
      y: tower.y,
      radius: 20,
      maxRadius: Math.hypot(this.width, this.height) * 0.95,
      alpha: 1,
    });

    this.sound.playStampWave();
    this.shakeMag = 14;
    this.hitstopTimer = 0.06;
    this.flashOverlay = 0.28;
    this.flashColor = '#f4c762';

    const toClear = [...this.enemies].sort((a, b) => b.y - a.y);
    let bonusTotal = 0;
    for (const enemy of toClear) {
      if (enemy.kind === 'zeppelin' && enemy.armorStage > 1) {
        enemy.armorStage = 1;
        enemy.word = enemy.secondaryWord || enemy.word;
        enemy.secondaryWord = undefined;
        enemy.typed = 0;
        enemy.y = Math.max(64, enemy.y - 90);
        enemy.hitFlash = 0.45;
        this.spawnBurst(enemy.x, enemy.y, '#e5a93c', 18);
        this.addFloatingText(enemy.x, enemy.y - 24, '裝甲震裂！', '#ffe69a', 17);
      } else {
        const pts = this.scoreForEnemy(enemy) * 1;
        bonusTotal += pts;
        this.wordsCleared += 1;
        this.waveWordsCleared += 1;
        this.spawnBurst(enemy.x, enemy.y, enemy.kind === 'golden' ? '#ffd369' : '#fbf6ec', 14);
        this.enemies = this.enemies.filter((e) => e.id !== enemy.id);
        if (this.lockedId === enemy.id) this.lockedId = null;
      }
    }

    if (bonusTotal > 0) {
      this.score += bonusTotal;
      this.addFloatingText(tower.x, tower.y - 84, `郵戳清場 +${bonusTotal}`, '#ffe69a', 22);
    } else {
      this.addFloatingText(tower.x, tower.y - 84, '郵戳震波！', '#ffe69a', 22);
    }
    this.checkWaveProgress();
    this.emitHud();
  }

  private handleVisibilityChange(): void {
    if (document.hidden && this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.emitHud();
    }
  }

  private handleBlur(): void {
    // Keep things crisp; no stuck held states exist in pure typing engine
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.inputLocked || e.ctrlKey || e.metaKey || e.altKey) return;

    if (this.state === 'TITLE') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.startGame(this.mode, this.drillFocus, this.weakKeySeeds);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    if (this.state === 'PAUSED') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (this.state !== 'PLAYING') {
      return;
    }

    // Space / Enter triggers Stamp Shockwave in defense/letters modes when ready
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if ((this.mode === 'defense' || this.mode === 'letters') && this.stampCharge >= 100) {
        this.triggerStampWave();
      }
      return;
    }

    // Tab or Backspace clears current lock to switch targets
    if (e.key === 'Tab' || e.key === 'Backspace') {
      e.preventDefault();
      if (this.lockedId !== null) {
        this.lockedId = null;
        this.sound.playSwitchTarget();
        this.emitHud();
      }
      return;
    }

    // Extract English letter, and gently detect Chinese IME active state
    let letter: string | null = null;
    if (/^[a-zA-Z]$/.test(e.key)) {
      letter = e.key.toLowerCase();
    } else if (e.key === 'Process' || e.isComposing) {
      this.imeWarningTimer = 4.2;
      if (/^Key[A-Z]$/.test(e.code)) {
        letter = e.code.slice(3).toLowerCase();
      }
      this.emitHud();
    }

    if (!letter) return;
    e.preventDefault();
    this.processLetter(letter);
  }

  private processLetter(letter: string): void {
    this.sound.unlock();
    this.totalKeystrokes += 1;

    // 1. If we already have a locked enemy, check its next character
    let target = this.lockedId !== null ? this.enemies.find((e) => e.id === this.lockedId) ?? null : null;
    if (!target) {
      this.lockedId = null;
    }

    if (target) {
      const expected = target.word[target.typed]?.toLowerCase();
      if (expected === letter) {
        this.registerHit(target, letter);
      } else {
        this.registerMiss(target, expected);
      }
      return;
    }

    // 2. Otherwise acquire closest enemy whose starting (or next typed) character matches
    const matching = this.enemies
      .filter((e) => e.word[e.typed]?.toLowerCase() === letter)
      .sort((a, b) => {
        // Golden envelopes slightly prioritized only if closer; otherwise closest to tower wins
        const distA = a.kind === 'golden' ? a.y + 80 : a.y;
        const distB = b.kind === 'golden' ? b.y + 80 : b.y;
        return distB - distA;
      });

    if (matching.length > 0) {
      target = matching[0];
      this.lockedId = target.id;
      this.registerHit(target, letter);
    } else {
      // Find closest threat's next char to track weak key reasonably
      const closest = [...this.enemies].sort((a, b) => b.y - a.y)[0];
      const expected = closest ? closest.word[closest.typed]?.toLowerCase() : undefined;
      this.registerMiss(closest ?? null, expected);
    }
  }

  private registerHit(target: EnemyEntity, letter: string): void {
    this.correctKeystrokes += 1;
    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.recentHitTimes.push(this.elapsedPlayTime);

    target.typed += 1;
    target.hitFlash = 0.14;
    this.turretRecoil = 1;
    this.turretSquash = 1.14;

    const tower = this.getTowerPos();
    this.turretAngle = Math.atan2(target.y - tower.y, target.x - tower.x);

    // Fire ink/brass dart projectile
    this.projectiles.push({
      x: tower.x + Math.cos(this.turretAngle) * 32,
      y: tower.y + Math.sin(this.turretAngle) * 32,
      startX: tower.x + Math.cos(this.turretAngle) * 32,
      startY: tower.y + Math.sin(this.turretAngle) * 32,
      targetX: target.x,
      targetY: target.y,
      targetId: target.id,
      progress: 0,
      speed: 7.5,
      isGolden: target.kind === 'golden',
      char: letter.toUpperCase(),
    });

    this.sound.playKeyHit(this.combo);

    // Score per keystroke with gentle combo multiplier
    const mult = 1 + Math.min(2.0, Math.floor(this.combo / 10) * 0.25);
    this.score += Math.round(10 * mult);

    // Check word completion
    if (target.typed >= target.word.length) {
      this.completeEnemyWord(target);
    }
    this.emitHud();
  }

  private registerMiss(target: EnemyEntity | null, expected?: string): void {
    // Error-Immunity Shield already active: block typo cleanly!
    if (this.shieldActive > 0) {
      this.sound.playShieldWard();
      if (target) {
        this.spawnRing(target.x, target.y, '#69d9c8', 36);
      }
      this.emitHud();
      return;
    }

    // Auto-trigger Error-Immunity Shield when typo happens and skill is ready
    const shieldCfg = this.skillLoadout.shield;
    if (shieldCfg.level > 0 && shieldCfg.auto && this.skillCooldowns.shield <= 0) {
      const duration = getSkillPower('shield', shieldCfg.level);
      this.shieldActive = duration;
      this.skillCooldowns.shield = getSkillCooldown('shield', shieldCfg.level);
      this.sound.playShieldWard();
      const tower = this.getTowerPos();
      this.spawnRing(tower.x, tower.y - 10, '#69d9c8', 64);
      this.addFloatingText(tower.x, tower.y - 68, `容錯護罩 ${duration.toFixed(1)}s`, '#a7f3d0', 18);
      this.emitHud();
      return;
    }

    this.combo = 0;
    if (expected && /^[a-z]$/.test(expected)) {
      const upper = expected.toUpperCase();
      this.errorMap[upper] = (this.errorMap[upper] ?? 0) + 1;
    }
    if (target) {
      target.shakeTimer = 0.24;
      this.spawnBurst(target.x, target.y + 18, '#d44936', 5);
    }
    this.shakeMag = Math.max(this.shakeMag, 3.5);
    this.sound.playMiss();
    this.emitHud();
  }

  private scoreForEnemy(enemy: EnemyEntity): number {
    const base = enemy.word.length * 24;
    const kindBonus =
      enemy.kind === 'golden' ? 220 : enemy.kind === 'zeppelin' ? 140 : enemy.kind === 'sparrow' ? 75 : enemy.kind === 'balloon' ? 40 : 0;
    const mult = 1 + Math.min(2.0, Math.floor(this.combo / 10) * 0.25);
    return Math.round((base + kindBonus) * mult);
  }

  private completeEnemyWord(target: EnemyEntity): void {
    // Zeppelin armor transition
    if (target.kind === 'zeppelin' && target.armorStage > 1 && target.secondaryWord) {
      target.armorStage = 1;
      target.word = target.secondaryWord;
      target.secondaryWord = undefined;
      target.typed = 0;
      target.hitFlash = 0.35;
      target.y = Math.max(66, target.y - 26);
      this.hitstopTimer = 0.05;
      this.shakeMag = Math.max(this.shakeMag, 9);
      this.score += 120;
      this.spawnBurst(target.x, target.y, '#e5a93c', 22);
      this.spawnRing(target.x, target.y, '#e5a93c', 48);
      this.addFloatingText(target.x, target.y - 34, '裝甲破裂！', '#ffe69a', 17);
      this.sound.playWordClear(true);
      return;
    }

    const pts = this.scoreForEnemy(target);
    this.score += pts;
    this.wordsCleared += 1;
    this.waveWordsCleared += 1;

    // Charge Stamp Wave
    if (this.mode === 'defense' || this.mode === 'letters') {
      const chargeGain = target.kind === 'golden' ? 40 : target.kind === 'zeppelin' ? 26 : this.mode === 'letters' ? 8 : 12;
      this.stampCharge = Math.min(100, this.stampCharge + chargeGain);
    }

    // Visual & Audio celebration
    if (target.kind === 'golden') {
      this.sound.playGoldenClear();
      this.hitstopTimer = 0.045;
      this.shakeMag = Math.max(this.shakeMag, 8);
      this.spawnBurst(target.x, target.y, '#ffd369', 26);
      this.spawnRing(target.x, target.y, '#ffd369', 68);
      this.addFloatingText(target.x, target.y - 24, `金印急件 +${pts}`, '#ffe69a', 19);
    } else if (target.kind === 'zeppelin') {
      this.sound.playWordClear(true);
      this.hitstopTimer = 0.065;
      this.shakeMag = Math.max(this.shakeMag, 12);
      this.spawnBurst(target.x, target.y, '#e5a93c', 30);
      this.spawnBurst(target.x, target.y, '#fbf6ec', 18);
      this.spawnRing(target.x, target.y, '#f4c762', 82);
      this.addFloatingText(target.x, target.y - 28, `擊落飛艇 +${pts}`, '#ffe69a', 20);
    } else {
      this.sound.playWordClear(false);
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      this.spawnBurst(
        target.x,
        target.y,
        target.kind === 'balloon' ? '#d44936' : target.kind === 'sparrow' ? '#3c5a8f' : '#fbf6ec',
        16,
      );
      this.spawnRing(target.x, target.y, '#fbf6ec', 42);
      this.addFloatingText(target.x, target.y - 18, `+${pts}`, '#fbf6ec', 16);
    }

    // Sparrow split mechanic
    if (target.kind === 'sparrow' && !target.isChild && this.mode === 'defense') {
      this.spawnSplitChildren(target.x, target.y);
    }

    this.enemies = this.enemies.filter((e) => e.id !== target.id);
    if (this.lockedId === target.id) {
      this.lockedId = null;
    }

    // Check Drill target completion
    if (this.mode === 'drill' && this.wordsCleared >= this.drillTarget) {
      this.finishRun('complete');
      return;
    }

    this.checkWaveProgress();
  }

  private spawnSplitChildren(x: number, y: number): void {
    const offsets = [-68, 68];
    for (const dx of offsets) {
      const child = this.createEnemy('glider', true, Math.max(92, Math.min(this.width - 92, x + dx)), Math.max(58, y));
      if (child) {
        child.isChild = true;
        child.vy *= 1.16;
        this.enemies.push(child);
      }
    }
    this.addFloatingText(x, y + 6, '分裂！', '#c7dbff', 14);
  }

  private checkWaveProgress(): void {
    if (this.mode !== 'defense' && this.mode !== 'letters') return;
    const needed = this.mode === 'letters' ? 8 + this.wave * 3 : 6 + this.wave * 2;
    if (this.waveWordsCleared >= needed) {
      this.wave += 1;
      this.waveWordsCleared = 0;
      const atmo = ATMOSPHERES[Math.min(ATMOSPHERES.length - 1, (this.wave - 1) % ATMOSPHERES.length)];
      const prefix = this.mode === 'letters' ? '主關卡' : '挑戰關卡';
      this.showWaveBanner(`${prefix} · 第 ${this.wave} 波 · ${atmo.name}`);
      this.sound.playWaveChime();
      // Gently reward shield repair on every 3rd wave
      if (this.wave % 3 === 0) {
        if (this.lives < this.maxLives) {
          this.lives += 1;
          this.addFloatingText(this.width * 0.5, this.height * 0.42, '燈塔護盾修復 +1', '#a7f3d0', 20);
        }
        if (this.mode === 'defense') {
          const z = this.createEnemy('zeppelin');
          if (z) this.enemies.push(z);
        }
      }
    }
  }

  private showWaveBanner(text: string): void {
    this.waveBanner = text;
    this.waveBannerTimer = 2.6;
  }

  private createEnemy(kind: EnemyKind, forceTierZero = false, overrideX?: number, overrideY?: number): EnemyEntity | null {
    const usedFirstLetters = new Set(this.enemies.map((e) => e.word[e.typed]?.toLowerCase() ?? e.word[0].toLowerCase()));
    const recentSet = new Set(this.recentWords);

    let tier = 0;
    if (!forceTierZero) {
      if (this.mode === 'drill') {
        tier = 0;
      } else if (this.mode === 'sprint') {
        tier = Math.random() < 0.55 ? 0 : 1;
      } else {
        if (kind === 'zeppelin') tier = this.wave >= 5 ? 3 : 2;
        else if (kind === 'sparrow') tier = 1;
        else if (kind === 'balloon') tier = this.wave >= 4 ? 2 : 1;
        else tier = this.wave >= 6 && Math.random() < 0.35 ? 1 : 0;
      }
    }

    let word = '';
    if (this.mode === 'letters') {
      // Smooth alphabet progression: Wave 1 = home row, Wave 2 = home + top, Wave 3+ = full A-Z
      const charset =
        this.wave === 1
          ? 'asdfghjkl'
          : this.wave === 2
            ? 'asdfghjklqwertyuiop'
            : 'abcdefghijklmnopqrstuvwxyz';
      const available = charset.split('').filter((ch) => !usedFirstLetters.has(ch));
      const pool = available.length > 0 ? available : 'abcdefghijklmnopqrstuvwxyz'.split('').filter((ch) => !usedFirstLetters.has(ch));
      const finalPool = pool.length > 0 ? pool : charset.split('');
      word = finalPool[Math.floor(Math.random() * finalPool.length)];
    } else {
      word = pickWord({
        tier,
        usedFirstLetters,
        recentWords: recentSet,
        drillFocus: this.mode === 'drill' ? this.drillFocus : undefined,
        weakKeys: this.mode === 'drill' ? this.weakKeySeeds : undefined,
      });
    }

    this.recentWords.push(word);
    if (this.recentWords.length > 18) this.recentWords.shift();

    let secondaryWord: string | undefined;
    if (kind === 'zeppelin') {
      secondaryWord = pickWord({
        tier: Math.max(1, Math.min(2, this.wave >= 6 ? 2 : 1)),
        usedFirstLetters,
        recentWords: new Set([...this.recentWords, word]),
      });
    }

    // Choose non-overlapping horizontal position
    const margin = Math.max(88, Math.min(130, this.width * 0.09));
    let spawnX = overrideX ?? margin + Math.random() * Math.max(120, this.width - margin * 2);
    if (overrideX === undefined) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const candidate = margin + Math.random() * Math.max(120, this.width - margin * 2);
        const tooClose = this.enemies.some((e) => Math.abs(e.x - candidate) < 126 && e.y < 185);
        if (!tooClose) {
          spawnX = candidate;
          break;
        }
      }
    }

    const tower = this.getTowerPos();
    const baseSpeed =
      this.mode === 'drill'
        ? 21
        : this.mode === 'sprint'
          ? 30
          : this.mode === 'letters'
            ? 48 + Math.min(72, (this.wave - 1) * 9.5)
            : 28 + Math.min(34, (this.wave - 1) * 4.5);

    if (kind === 'golden') {
      const fromLeft = Math.random() < 0.5;
      return {
        id: this.nextEntityId++,
        kind,
        word,
        typed: 0,
        x: fromLeft ? -60 : this.width + 60,
        y: 92 + Math.random() * Math.min(140, this.height * 0.2),
        vx: fromLeft ? 74 : -74,
        vy: 0,
        baseX: 0,
        swayAmp: 12,
        swayFreq: 2.2,
        phase: Math.random() * Math.PI * 2,
        hitFlash: 0,
        shakeTimer: 0,
        spawnPop: 0.2,
        armorStage: 1,
        warningSent: false,
        radius: 26,
      };
    }

    let vy = baseSpeed;
    let swayAmp = 0;
    let swayFreq = 0;
    let radius = 22;

    if (kind === 'balloon') {
      vy = baseSpeed * 0.78;
      swayAmp = 24;
      swayFreq = 1.1;
      radius = 28;
    } else if (kind === 'sparrow') {
      vy = baseSpeed * 1.02;
      swayAmp = 34;
      swayFreq = 2.0;
      radius = 22;
    } else if (kind === 'zeppelin') {
      vy = baseSpeed * 0.52;
      swayAmp = 14;
      swayFreq = 0.7;
      radius = 38;
    } else {
      vy = baseSpeed * (0.94 + Math.random() * 0.16);
      swayAmp = 8;
      swayFreq = 1.5;
    }

    // Subtle homing drift toward center X so crafts converge near tower horizon
    const vxToCenter = ((tower.x - spawnX) / Math.max(240, this.height)) * (vy * 0.28);

    return {
      id: this.nextEntityId++,
      kind,
      word,
      secondaryWord,
      typed: 0,
      x: spawnX,
      y: overrideY ?? -36,
      vx: vxToCenter,
      vy,
      baseX: spawnX,
      swayAmp,
      swayFreq,
      phase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      shakeTimer: 0,
      spawnPop: 0.1,
      armorStage: kind === 'zeppelin' ? 2 : 1,
      warningSent: false,
      radius,
    };
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 220) this.particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.42,
        size: 3 + Math.random() * 5,
        color,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        shape: i % 3 === 0 ? 'feather' : i % 2 === 0 ? 'rect' : 'circle',
      });
    }
  }

  private spawnRing(x: number, y: number, color: string, size: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.32,
      size,
      color,
      rot: 0,
      vrot: 0,
      shape: 'ring',
    });
  }

  private addFloatingText(x: number, y: number, text: string, color: string, size = 16): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -48,
      text,
      color,
      life: 0,
      maxLife: 0.92,
      size,
    });
  }

  private computeWpm(): number {
    if (this.elapsedPlayTime < 1.5) return 0;
    const windowSec = 18;
    const cutoff = this.elapsedPlayTime - windowSec;
    while (this.recentHitTimes.length > 0 && this.recentHitTimes[0] < cutoff) {
      this.recentHitTimes.shift();
    }
    const overallWpm = this.correctKeystrokes / 5 / (this.elapsedPlayTime / 60);
    if (this.elapsedPlayTime < 10) return Math.round(overallWpm);
    const rollingWpm = this.recentHitTimes.length / 5 / (Math.min(windowSec, this.elapsedPlayTime) / 60);
    return Math.round(overallWpm * 0.55 + rollingWpm * 0.45);
  }

  private computeAccuracy(): number {
    if (this.totalKeystrokes === 0) return 100;
    return Math.max(0, Math.min(100, Math.round((this.correctKeystrokes / this.totalKeystrokes) * 100)));
  }

  private finishRun(outcome: 'gameover' | 'complete'): void {
    this.state = outcome === 'gameover' ? 'GAME_OVER' : 'COMPLETE';
    this.sound.playWaveChime();

    const weakKeys = Object.entries(this.errorMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([key, errors]) => ({ key, errors }));

    const wpm = this.elapsedPlayTime > 1 ? Math.round(this.correctKeystrokes / 5 / (this.elapsedPlayTime / 60)) : 0;

    const summary: RunSummary = {
      mode: this.mode,
      drillFocus: this.drillFocus,
      outcome,
      score: this.score,
      earnedCash: Math.max(0, Math.floor(this.score / 100)),
      totalCash: 0,
      wpm,
      accuracy: this.computeAccuracy(),
      maxCombo: this.maxCombo,
      wordsCleared: this.wordsCleared,
      wave: this.wave,
      totalKeystrokes: this.totalKeystrokes,
      correctKeystrokes: this.correctKeystrokes,
      weakKeys,
      isNewBestScore: false,
      isNewBestWpm: false,
      bestScore: 0,
      bestWpm: 0,
    };

    this.emitHud();
    this.callbacks.onRunComplete(summary);
  }

  private emitHud(): void {
    const locked = this.lockedId !== null ? this.enemies.find((e) => e.id === this.lockedId) ?? null : null;
    // In drill mode, if nothing locked yet, suggest the closest word's first letter
    const hintEnemy = locked ?? (this.mode === 'drill' || this.mode === 'letters' || this.showKeyGuide ? [...this.enemies].sort((a, b) => b.y - a.y)[0] ?? null : null);
    const nextChar = hintEnemy ? hintEnemy.word[hintEnemy.typed]?.toUpperCase() ?? null : null;

    this.callbacks.onHudUpdate({
      state: this.state,
      mode: this.mode,
      drillFocus: this.drillFocus,
      score: this.score,
      wave: this.wave,
      lives: this.lives,
      maxLives: this.maxLives,
      combo: this.combo,
      maxCombo: this.maxCombo,
      wpm: this.computeWpm(),
      accuracy: this.computeAccuracy(),
      wordsCleared: this.wordsCleared,
      stampCharge: Math.floor(this.stampCharge),
      timeRemaining: Math.max(0, Math.ceil(this.timeRemaining)),
      drillTarget: this.drillTarget,
      nextChar,
      lockedWord: locked ? locked.word : null,
      lockedTyped: locked ? locked.typed : 0,
      waveBanner: this.waveBanner,
      imeWarning: this.imeWarningTimer > 0,
      muted: this.sound.isMuted(),
      showKeyGuide: this.showKeyGuide,
      hasWeakKeys: Object.keys(this.errorMap).length > 0,
      freezeActive: this.freezeActive,
      shieldActive: this.shieldActive,
      skills: SKILL_ORDER.map((id) => {
        const cfg = this.skillLoadout[id];
        return {
          id,
          level: cfg.level,
          auto: cfg.auto,
          cooldownRemaining: Math.max(0, this.skillCooldowns[id]),
          cooldownMax: cfg.level > 0 ? getSkillCooldown(id, cfg.level) : 0,
          activeRemaining: id === 'freeze' ? Math.max(0, this.freezeActive) : id === 'shield' ? Math.max(0, this.shieldActive) : 0,
        };
      }),
    });
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    this.worldTime += dt;
    this.beamAngle += dt * 0.42;

    // Clouds & ambient planes always move gently even on Title / Pause
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.w > this.width + 60) {
        c.x = -c.w - 40;
      }
    }
    for (const p of this.ambientPlanes) {
      p.x += p.speed * dt;
      if (p.x > this.width + 80) {
        p.x = -60;
        p.y = this.height * (0.18 + Math.random() * 0.36);
      }
    }

    if (this.state !== 'PLAYING') {
      this.turretAngle = -Math.PI / 2 + Math.sin(this.worldTime * 0.7) * 0.35;
      return;
    }

    // Hitstop pause for punchy impact feel
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.shakeMag *= Math.pow(0.08, dt);
      return;
    }

    this.elapsedPlayTime += dt;

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) {
        this.waveBanner = null;
      }
    }

    if (this.imeWarningTimer > 0) {
      this.imeWarningTimer -= dt;
    }

    if (this.flashOverlay > 0) {
      this.flashOverlay = Math.max(0, this.flashOverlay - dt * 1.4);
    }

    this.shakeMag *= Math.pow(0.002, dt);
    if (this.shakeMag < 0.2) this.shakeMag = 0;

    this.turretRecoil = Math.max(0, this.turretRecoil - dt * 6.5);
    this.turretSquash += (1 - this.turretSquash) * Math.min(1, dt * 14);

    // Timed mode countdown
    if (this.mode === 'sprint') {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this.finishRun('complete');
        return;
      }
    }

    // Spawner
    this.spawnTimer -= dt;
    const maxOnScreen =
      this.mode === 'drill'
        ? 3
        : this.mode === 'sprint'
          ? 6
          : this.mode === 'letters'
            ? Math.min(14, 7 + this.wave)
            : Math.min(9, 4 + Math.floor(this.wave * 0.9));
    if (this.spawnTimer <= 0 && this.enemies.filter((e) => e.kind !== 'golden').length < maxOnScreen) {
      const kind = this.pickEnemyKind();
      const enemy = this.createEnemy(kind);
      if (enemy) this.enemies.push(enemy);
      this.spawnTimer =
        this.mode === 'drill'
          ? 2.2
          : this.mode === 'sprint'
            ? 1.15
            : this.mode === 'letters'
              ? Math.max(0.36, 0.95 - (this.wave - 1) * 0.085)
              : Math.max(0.88, 2.25 - this.wave * 0.14);
    }

    // Golden Dispatch envelope spawn in defense & sprint
    if (this.mode !== 'drill') {
      this.goldenTimer -= dt;
      if (this.goldenTimer <= 0) {
        const g = this.createEnemy('golden');
        if (g) this.enemies.push(g);
        this.goldenTimer = 18 + Math.random() * 10;
      }
    }

    // Skill cooldowns & active timers
    for (const id of SKILL_ORDER) {
      if (this.skillCooldowns[id] > 0) {
        this.skillCooldowns[id] = Math.max(0, this.skillCooldowns[id] - dt);
      }
    }
    if (this.freezeActive > 0) {
      this.freezeActive = Math.max(0, this.freezeActive - dt);
      for (const sf of this.snowflakes) {
        sf.y += sf.speed * dt;
        sf.x += sf.drift * dt;
        if (sf.y > this.height + 10) {
          sf.y = -10;
          sf.x = Math.random() * this.width;
        }
      }
    } else if (this.snowflakes.length > 0) {
      this.snowflakes = [];
    }
    if (this.shieldActive > 0) {
      this.shieldActive = Math.max(0, this.shieldActive - dt);
    }

    // Update enemies
    const tower = this.getTowerPos();
    const frozenFactor = this.freezeActive > 0 ? 0.08 : 1;

    // Auto-trigger Freeze Time & Homing Rockets when threats descend near horizon
    if (this.enemies.length > 0) {
      const descending = this.enemies.filter((e) => e.kind !== 'golden');
      if (descending.length > 0) {
        const closest = descending.reduce((best, cur) => (cur.y > best.y ? cur : best), descending[0]);
        const progress = closest.y / Math.max(120, tower.defenseY);

        const freezeCfg = this.skillLoadout.freeze;
        if (
          freezeCfg.level > 0 &&
          freezeCfg.auto &&
          this.skillCooldowns.freeze <= 0 &&
          this.freezeActive <= 0 &&
          progress >= 0.68
        ) {
          this.activateFreeze(freezeCfg.level);
        }

        const rocketCfg = this.skillLoadout.rocket;
        if (
          rocketCfg.level > 0 &&
          rocketCfg.auto &&
          this.skillCooldowns.rocket <= 0 &&
          progress >= 0.62
        ) {
          this.launchAutoRockets(rocketCfg.level, tower.x, tower.y);
        }
      }
    }

    const survivors: EnemyEntity[] = [];
    for (const e of this.enemies) {
      e.spawnPop = Math.min(1, e.spawnPop + dt * 4.5);
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.shakeTimer = Math.max(0, e.shakeTimer - dt);

      if (e.kind === 'golden') {
        e.x += e.vx * dt * frozenFactor;
        e.y += Math.sin(this.worldTime * e.swayFreq + e.phase) * e.swayAmp * dt * frozenFactor;
        if (e.x < -120 || e.x > this.width + 120) {
          if (this.lockedId === e.id) this.lockedId = null;
          continue;
        }
        survivors.push(e);
        continue;
      }

      e.y += e.vy * dt * frozenFactor;
      e.baseX += e.vx * dt * frozenFactor;
      e.x = e.baseX + Math.sin(this.worldTime * e.swayFreq + e.phase) * e.swayAmp;
      const edgePad = e.kind === 'zeppelin' ? 118 : 84;
      e.x = Math.max(edgePad, Math.min(this.width - edgePad, e.x));

      // Check defense horizon breach
      if (e.y >= tower.defenseY - 6) {
        if (this.lockedId === e.id) this.lockedId = null;
        if (this.mode === 'defense' || this.mode === 'letters') {
          this.lives -= 1;
          this.combo = 0;
          this.shakeMag = 16;
          this.flashOverlay = 0.34;
          this.flashColor = '#d44936';
          this.sound.playHullHit();
          this.spawnBurst(e.x, tower.defenseY, '#d44936', 22);
          this.addFloatingText(e.x, tower.defenseY - 26, '防線失守 -1', '#ffb4a6', 18);

          if (this.lives <= 0) {
            this.enemies = survivors;
            this.finishRun('gameover');
            return;
          }
        } else {
          // Sprint / Drill: gentle recycle fade without harsh penalty
          this.combo = 0;
          this.spawnBurst(e.x, tower.defenseY, '#efe5d1', 10);
          this.addFloatingText(e.x, tower.defenseY - 20, '錯過', '#f4d5b0', 14);
        }
        continue;
      }

      survivors.push(e);
    }
    this.enemies = survivors;

    // Smooth turret tracking toward locked target
    const locked = this.lockedId !== null ? this.enemies.find((e) => e.id === this.lockedId) : null;
    if (locked) {
      const desired = Math.atan2(locked.y - tower.y, locked.x - tower.x);
      let diff = desired - this.turretAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.turretAngle += diff * Math.min(1, dt * 16);
    }

    // Update projectiles
    const nextProj: Projectile[] = [];
    for (const p of this.projectiles) {
      p.progress += p.speed * dt;
      const target = this.enemies.find((e) => e.id === p.targetId);
      if (target) {
        p.targetX = target.x;
        p.targetY = target.y;
      }
      p.x = p.startX + (p.targetX - p.startX) * Math.min(1, p.progress);
      p.y = p.startY + (p.targetY - p.startY) * Math.min(1, p.progress);
      if (p.progress >= 1) {
        this.spawnBurst(p.targetX, p.targetY, p.isGolden ? '#ffd369' : SKIN_CATALOG[this.equippedSkin].dartTrail, 4);
      } else {
        nextProj.push(p);
      }
    }
    this.projectiles = nextProj;

    // Update homing rockets
    const nextRockets: HomingRocket[] = [];
    for (const rk of this.rockets) {
      rk.life += dt;
      let target = this.enemies.find((e) => e.id === rk.targetId) ?? null;
      if (!target) {
        const desc = this.enemies.filter((e) => e.kind !== 'golden').sort((a, b) => b.y - a.y);
        target = desc[0] ?? this.enemies[0] ?? null;
        if (target) rk.targetId = target.id;
      }
      if (!target || rk.life > 4.5) continue;

      const dx = target.x - rk.x;
      const dy = target.y - rk.y;
      const dist = Math.hypot(dx, dy);
      if (dist < target.radius + 14) {
        this.detonateRocket(target);
        continue;
      }

      const desiredSpeed = 520;
      const nx = (dx / dist) * desiredSpeed;
      const ny = (dy / dist) * desiredSpeed;
      rk.vx += (nx - rk.vx) * Math.min(1, dt * 8.5);
      rk.vy += (ny - rk.vy) * Math.min(1, dt * 8.5);
      rk.x += rk.vx * dt;
      rk.y += rk.vy * dt;

      rk.smokeTimer -= dt;
      if (rk.smokeTimer <= 0) {
        rk.smokeTimer = 0.03;
        this.particles.push({
          x: rk.x,
          y: rk.y,
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 28,
          life: 0,
          maxLife: 0.34,
          size: 5 + Math.random() * 4,
          color: '#fbf6ec',
          rot: 0,
          vrot: 0,
          shape: 'circle',
        });
      }
      nextRockets.push(rk);
    }
    this.rockets = nextRockets;

    // Update shockwaves
    this.shockwaves = this.shockwaves.filter((s) => {
      s.radius += dt * 1150;
      s.alpha = Math.max(0, 1 - s.radius / s.maxRadius);
      return s.alpha > 0.01;
    });

    // Update particles
    this.particles = this.particles.filter((pt) => {
      pt.life += dt;
      if (pt.life >= pt.maxLife) return false;
      if (pt.shape !== 'ring') {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
        pt.rot += pt.vrot * dt;
      }
      return true;
    });

    // Update floating texts
    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life += dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.25, dt);
      return ft.life < ft.maxLife;
    });

    // Periodic HUD update for WPM & timers
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.12) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private pickEnemyKind(): EnemyKind {
    if (this.mode === 'drill') return 'glider';
    if (this.mode === 'letters') {
      const lr = Math.random();
      if (this.wave >= 2 && lr < 0.24) return 'sparrow';
      if (lr < 0.48) return 'balloon';
      return 'glider';
    }
    if (this.mode === 'sprint') {
      return Math.random() < 0.35 ? 'balloon' : 'glider';
    }
    const r = Math.random();
    if (this.wave >= 3 && r < 0.14 && !this.enemies.some((e) => e.kind === 'zeppelin')) {
      return 'zeppelin';
    }
    if (this.wave >= 2 && r < 0.34) {
      return 'sparrow';
    }
    if (r < 0.62) {
      return 'balloon';
    }
    return 'glider';
  }

  private activateFreeze(level: number): void {
    const duration = getSkillPower('freeze', level);
    this.freezeActive = duration;
    this.skillCooldowns.freeze = getSkillCooldown('freeze', level);
    this.sound.playFreeze();
    this.snowflakes = [];
    for (let i = 0; i < 42; i++) {
      this.snowflakes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 2 + Math.random() * 3.5,
        speed: 28 + Math.random() * 42,
        drift: -18 + Math.random() * 36,
      });
    }
    const tower = this.getTowerPos();
    this.spawnRing(tower.x, tower.y - 10, '#7ed6df', 90);
    this.addFloatingText(this.width * 0.5, this.height * 0.34, `凍結時間 ${duration.toFixed(1)}s`, '#c7f2ff', 22);
    this.emitHud();
  }

  private launchAutoRockets(level: number, towerX: number, towerY: number): void {
    const count = Math.max(1, Math.round(getSkillPower('rocket', level)));
    this.skillCooldowns.rocket = getSkillCooldown('rocket', level);
    const targets = this.enemies
      .filter((e) => e.kind !== 'golden')
      .sort((a, b) => b.y - a.y)
      .slice(0, count);
    if (targets.length === 0) return;

    this.sound.playRocketLaunch();
    targets.forEach((t, idx) => {
      const spread = (idx - (targets.length - 1) / 2) * 110;
      this.rockets.push({
        x: towerX + spread * 0.12,
        y: towerY - 24,
        vx: spread,
        vy: -360,
        targetId: t.id,
        life: 0,
        smokeTimer: 0,
      });
    });
    this.addFloatingText(towerX, towerY - 68, `追蹤火箭 ×${targets.length}`, '#ffd369', 18);
    this.emitHud();
  }

  private detonateRocket(target: EnemyEntity): void {
    this.sound.playRocketBlast();
    this.shakeMag = Math.max(this.shakeMag, 9);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.035);
    this.spawnBurst(target.x, target.y, '#ff9f43', 20);
    this.spawnBurst(target.x, target.y, '#d44936', 12);
    this.spawnRing(target.x, target.y, '#ffd369', 58);

    if (target.kind === 'zeppelin' && target.armorStage > 1 && target.secondaryWord) {
      target.armorStage = 1;
      target.word = target.secondaryWord;
      target.secondaryWord = undefined;
      target.typed = 0;
      target.hitFlash = 0.35;
      this.addFloatingText(target.x, target.y - 24, '火箭破甲！', '#ffe69a', 16);
      return;
    }

    const pts = this.scoreForEnemy(target);
    this.score += pts;
    this.wordsCleared += 1;
    this.waveWordsCleared += 1;
    this.addFloatingText(target.x, target.y - 22, `火箭擊落 +${pts}`, '#ffe69a', 16);
    this.enemies = this.enemies.filter((e) => e.id !== target.id);
    if (this.lockedId === target.id) this.lockedId = null;

    if (this.mode === 'drill' && this.wordsCleared >= this.drillTarget) {
      this.finishRun('complete');
      return;
    }
    this.checkWaveProgress();
    this.emitHud();
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Camera shake
    if (this.shakeMag > 0) {
      const sx = (Math.random() * 2 - 1) * this.shakeMag;
      const sy = (Math.random() * 2 - 1) * this.shakeMag;
      ctx.translate(sx, sy);
    }

    const atmoIdx =
      this.mode === 'defense' || this.mode === 'letters'
        ? Math.min(ATMOSPHERES.length - 1, (this.wave - 1) % ATMOSPHERES.length)
        : 0;
    const atmo = ATMOSPHERES[atmoIdx];

    // 1. Sky backdrop image (cover fit) or painted fallback gradient
    if (this.backdropLoaded && this.backdropImg) {
      const img = this.backdropImg;
      const scale = Math.max(this.width / img.width, this.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (this.width - dw) / 2;
      const dy = (this.height - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, '#3e6e8c');
      grad.addColorStop(0.65, '#a8c6cf');
      grad.addColorStop(1, '#f4e3c5');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 2. Wave atmosphere tint overlay
    const tint = ctx.createLinearGradient(0, 0, 0, this.height);
    tint.addColorStop(0, atmo.tintTop);
    tint.addColorStop(1, atmo.tintBottom);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, this.width, this.height);

    // 3. Stars during dusk/night waves
    if (atmo.starsAlpha > 0.02) {
      for (const st of this.stars) {
        const pulse = 0.55 + 0.45 * Math.sin(this.worldTime * 2.2 + st.twinkle);
        ctx.fillStyle = `rgba(255, 248, 224, ${atmo.starsAlpha * pulse})`;
        ctx.beginPath();
        ctx.arc(st.x * this.width, st.y * this.height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Far parallax clouds & ambient gliders
    this.drawClouds(0);
    this.drawAmbientPlanes();
    this.drawClouds(1);

    // 5. Lighthouse tower beam & horizon line
    const tower = this.getTowerPos();
    this.drawLighthouseBeam(tower.x, tower.y, atmo.beamAlpha);
    this.drawDefenseHorizon(tower.defenseY);

    // 6. Shockwaves
    const skin = SKIN_CATALOG[this.equippedSkin];
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = `rgba(${skin.waveColor}, ${sw.alpha * 0.85})`;
      ctx.lineWidth = 10 * sw.alpha + 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(251, 246, 236, ${sw.alpha * 0.6})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, Math.max(4, sw.radius - 18), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Targeting sightline from tower to locked word
    const locked = this.lockedId !== null ? this.enemies.find((e) => e.id === this.lockedId) ?? null : null;
    if (locked && this.state === 'PLAYING') {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 199, 98, 0.48)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(tower.x, tower.y - 12);
      ctx.lineTo(locked.x, locked.y);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Draw non-locked enemies first, then locked enemy on top for crystal clarity
    for (const e of this.enemies) {
      if (e.id === this.lockedId) continue;
      this.drawEnemy(e, false);
    }
    if (locked) {
      this.drawEnemy(locked, true);
    }

    // 9. Projectiles & Homing Rockets
    for (const p of this.projectiles) {
      ctx.save();
      const grad = ctx.createLinearGradient(p.startX, p.startY, p.x, p.y);
      grad.addColorStop(0, 'rgba(255, 224, 130, 0)');
      grad.addColorStop(1, p.isGolden ? '#ffd369' : skin.dartTrail);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - (p.targetX - p.startX) * 0.14, p.y - (p.targetY - p.startY) * 0.14);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.fillStyle = p.isGolden ? '#ffd369' : skin.dart;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const rk of this.rockets) {
      const ang = Math.atan2(rk.vy, rk.vx);
      ctx.save();
      ctx.translate(rk.x, rk.y);
      ctx.rotate(ang);
      // Exhaust flame
      ctx.fillStyle = '#ffd369';
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(-22 - Math.random() * 6, 0);
      ctx.lineTo(-10, 4);
      ctx.closePath();
      ctx.fill();
      // Rocket body
      ctx.fillStyle = '#fbf6ec';
      ctx.strokeStyle = '#142334';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-10, -5, 18, 10, 3);
      ctx.fill();
      ctx.stroke();
      // Red warhead nose
      ctx.fillStyle = '#d44936';
      ctx.beginPath();
      ctx.moveTo(6, -5);
      ctx.lineTo(15, 0);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 10. Particles
    for (const pt of this.particles) {
      const t = pt.life / pt.maxLife;
      const alpha = 1 - t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      if (pt.shape === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.25 + 0.85 * t), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        if (pt.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.shape === 'feather') {
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 1.4, pt.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.72);
        }
      }
      ctx.restore();
    }

    // 11. Tower Turret
    if (this.state !== 'TITLE') {
      this.drawTower(tower.x, tower.y);
    }

    // 12. Floating score texts
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${ft.size}px "Plus Jakarta Sans", "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(20, 35, 52, 0.75)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 12.5 Frost Freeze overlay & snowflakes
    if (this.freezeActive > 0) {
      const fAlpha = Math.min(1, this.freezeActive / 0.6) * 0.22;
      ctx.save();
      const frost = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        this.width * 0.2,
        this.width * 0.5,
        this.height * 0.45,
        this.width * 0.72,
      );
      frost.addColorStop(0, 'rgba(130, 210, 232, 0)');
      frost.addColorStop(1, `rgba(116, 206, 230, ${fAlpha})`);
      ctx.fillStyle = frost;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.fillStyle = `rgba(235, 250, 255, ${Math.min(0.85, this.freezeActive * 0.6)})`;
      for (const sf of this.snowflakes) {
        ctx.beginPath();
        ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 13. Full-screen impact flash (subtle)
    if (this.flashOverlay > 0.01) {
      ctx.save();
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashOverlay;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawClouds(layer: 0 | 1): void {
    const ctx = this.ctx;
    for (const c of this.clouds) {
      if (c.layer !== layer) continue;
      ctx.save();
      ctx.fillStyle = `rgba(251, 246, 236, ${c.alpha})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.48, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.24, c.y + c.h * 0.1, c.w * 0.3, c.h * 0.38, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.25, c.y + c.h * 0.08, c.w * 0.32, c.h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAmbientPlanes(): void {
    const ctx = this.ctx;
    for (const p of this.ambientPlanes) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.scale, p.scale);
      ctx.fillStyle = `rgba(251, 246, 236, ${p.alpha})`;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-14, -7);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawLighthouseBeam(x: number, y: number, alpha: number): void {
    const ctx = this.ctx;
    const sweep = Math.sin(this.beamAngle) * 0.9 - Math.PI / 2;
    const len = Math.max(this.width, this.height) * 0.82;
    ctx.save();
    ctx.translate(x, y - 6);
    ctx.rotate(sweep);
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, `rgba(255, 232, 166, ${alpha})`);
    grad.addColorStop(1, 'rgba(255, 232, 166, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(len, -120);
    ctx.lineTo(len, 120);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawDefenseHorizon(y: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 246, 236, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(this.width - 36, y);
    ctx.stroke();
    ctx.restore();
  }

  private drawTower(x: number, y: number): void {
    const ctx = this.ctx;
    const skin = SKIN_CATALOG[this.equippedSkin];
    ctx.save();
    ctx.translate(x, y);

    // Subtle stone cliff terrace
    ctx.fillStyle = skin.base;
    ctx.beginPath();
    ctx.ellipse(0, 28, 72, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Error-Immunity Shield aura ring
    if (this.shieldActive > 0) {
      const pulse = 0.65 + Math.sin(this.worldTime * 9) * 0.2;
      ctx.save();
      ctx.strokeStyle = `rgba(105, 217, 200, ${pulse})`;
      ctx.fillStyle = 'rgba(105, 217, 200, 0.14)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 56 + Math.sin(this.worldTime * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Stamp Charge circular arc around the tower
    if (this.mode === 'defense' || this.mode === 'letters') {
      const chargeFrac = this.stampCharge / 100;
      ctx.strokeStyle = 'rgba(251, 246, 236, 0.2)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 46, Math.PI * 0.82, Math.PI * 2.18);
      ctx.stroke();

      if (chargeFrac > 0.01) {
        const ready = chargeFrac >= 1;
        ctx.strokeStyle = ready ? '#ffd369' : skin.barrelTrim;
        ctx.lineWidth = ready ? 5 + Math.sin(this.worldTime * 8) * 1.2 : 4;
        ctx.beginPath();
        ctx.arc(0, 0, 46, Math.PI * 0.82, Math.PI * (0.82 + 1.36 * chargeFrac));
        ctx.stroke();
      }
    }

    // Squash & stretch body
    ctx.scale(1 / Math.sqrt(this.turretSquash), this.turretSquash);

    // Lighthouse striped base
    ctx.fillStyle = skin.body;
    ctx.strokeStyle = '#142334';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-22, 26);
    ctx.lineTo(-16, -2);
    ctx.lineTo(16, -2);
    ctx.lineTo(22, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent stripe
    ctx.fillStyle = skin.stripe;
    ctx.beginPath();
    ctx.moveTo(-20, 14);
    ctx.lineTo(-18, 6);
    ctx.lineTo(18, 6);
    ctx.lineTo(20, 14);
    ctx.closePath();
    ctx.fill();

    // Rotating telegraph barrel
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(this.turretAngle);
    const recoilOffset = this.turretRecoil * 8;
    ctx.fillStyle = skin.barrel;
    ctx.strokeStyle = skin.barrelTrim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(4 - recoilOffset, -5, 28, 10, 4);
    ctx.fill();
    ctx.stroke();
    // Muzzle ring
    ctx.fillStyle = skin.barrelTrim;
    ctx.fillRect(26 - recoilOffset, -6.5, 5, 13);
    ctx.restore();

    // Dome cupola
    ctx.fillStyle = skin.dome;
    ctx.strokeStyle = '#142334';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Royal crown detail on royal skin
    if (this.equippedSkin === 'royal') {
      ctx.fillStyle = '#ffd369';
      ctx.beginPath();
      ctx.moveTo(-7, -23);
      ctx.lineTo(-4, -30);
      ctx.lineTo(0, -25);
      ctx.lineTo(4, -30);
      ctx.lineTo(7, -23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Dome highlight
    ctx.fillStyle = skin.domeHighlight;
    ctx.beginPath();
    ctx.arc(-5, -15, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawEnemy(e: EnemyEntity, isLocked: boolean): void {
    const ctx = this.ctx;
    ctx.save();

    const shakeX = e.shakeTimer > 0 ? Math.sin(this.worldTime * 75) * 6 * (e.shakeTimer / 0.24) : 0;
    const scale = 0.25 + 0.75 * e.spawnPop * (isLocked ? 1.05 : 1);

    ctx.translate(e.x + shakeX, e.y);

    // Draw craft illustration
    ctx.save();
    ctx.scale(scale, scale);
    const flash = e.hitFlash > 0.01;
    if (e.kind === 'glider') {
      this.drawGliderArt(flash, Boolean(e.isChild));
    } else if (e.kind === 'balloon') {
      this.drawBalloonArt(flash);
    } else if (e.kind === 'sparrow') {
      this.drawSparrowArt(flash);
    } else if (e.kind === 'zeppelin') {
      this.drawZeppelinArt(flash, e.armorStage);
    } else if (e.kind === 'golden') {
      this.drawGoldenEnvelopeArt(e.vx >= 0, flash);
    }
    ctx.restore();

    // Draw parchment word plate underneath craft
    this.drawWordPlate(e, isLocked);

    ctx.restore();
  }

  private drawGliderArt(flash: boolean, isChild: boolean): void {
    const ctx = this.ctx;
    const s = isChild ? 0.76 : 1;
    ctx.save();
    ctx.scale(s, s);
    ctx.fillStyle = flash ? '#fff9db' : '#fbf6ec';
    ctx.strokeStyle = '#142334';
    ctx.lineWidth = 2;

    // Wings pointing down slightly
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(-24, -10);
    ctx.lineTo(-4, -6);
    ctx.lineTo(0, -14);
    ctx.lineTo(4, -6);
    ctx.lineTo(24, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fold shadow & vermilion stripe
    ctx.fillStyle = flash ? '#ffe69a' : '#e4d8bf';
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(-4, -6);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d44936';
    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.lineTo(-10, -1);
    ctx.lineTo(10, -1);
    ctx.lineTo(14, -7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawBalloonArt(flash: boolean): void {
    const ctx = this.ctx;
    // Ropes
    ctx.strokeStyle = '#142334';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, 6);
    ctx.lineTo(-5, 16);
    ctx.moveTo(7, 6);
    ctx.lineTo(5, 16);
    ctx.stroke();

    // Parcel basket
    ctx.fillStyle = '#8d5b34';
    ctx.strokeStyle = '#142334';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-7, 15, 14, 10);
    ctx.strokeRect(-7, 15, 14, 10);

    // Balloon dome
    ctx.fillStyle = flash ? '#fff9db' : '#fbf6ec';
    ctx.beginPath();
    ctx.arc(0, -10, 20, Math.PI, 0, false);
    ctx.quadraticCurveTo(19, 8, 7, 9);
    ctx.lineTo(-7, 9);
    ctx.quadraticCurveTo(-19, 8, -20, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center vermilion stripe
    ctx.fillStyle = flash ? '#ffd369' : '#d44936';
    ctx.beginPath();
    ctx.ellipse(0, -8, 8, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private drawSparrowArt(flash: boolean): void {
    const ctx = this.ctx;
    const flap = Math.sin(this.worldTime * 14) * 3;
    ctx.fillStyle = flash ? '#e8f1ff' : '#2a4a75';
    ctx.strokeStyle = '#142334';
    ctx.lineWidth = 2;

    // Swept wings
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-28, -4 + flap);
    ctx.lineTo(-10, -6);
    ctx.lineTo(0, -16);
    ctx.lineTo(10, -6);
    ctx.lineTo(28, -4 + flap);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass twin-split stripe indicator
    ctx.fillStyle = '#e5a93c';
    ctx.beginPath();
    ctx.arc(-6, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawZeppelinArt(flash: boolean, armorStage: number): void {
    const ctx = this.ctx;
    // Fins
    ctx.fillStyle = '#d44936';
    ctx.strokeStyle = '#142334';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, -6);
    ctx.lineTo(-42, -19);
    ctx.lineTo(-20, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(30, -6);
    ctx.lineTo(42, -19);
    ctx.lineTo(20, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gondola
    ctx.fillStyle = '#47362b';
    ctx.fillRect(-13, 12, 26, 9);
    ctx.strokeRect(-13, 12, 26, 9);

    // Main hull
    ctx.fillStyle = flash ? '#fff9db' : armorStage > 1 ? '#364d61' : '#586978';
    ctx.beginPath();
    ctx.ellipse(0, -4, 42, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass ribs
    ctx.strokeStyle = armorStage > 1 ? '#e5a93c' : '#cbd5e1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-40, -4);
    ctx.lineTo(40, -4);
    ctx.stroke();

    // Armor rivets / pips
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = armorStage > 1 ? '#ffd369' : '#1e293b';
      ctx.beginPath();
      ctx.arc(i * 15, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawGoldenEnvelopeArt(facingRight: boolean, flash: boolean): void {
    const ctx = this.ctx;
    ctx.save();
    if (!facingRight) ctx.scale(-1, 1);

    // Fluttering cream tail ribbons
    const wave = Math.sin(this.worldTime * 12) * 4;
    ctx.strokeStyle = '#ffd369';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(-36, -4 + wave, -48, -2 - wave);
    ctx.moveTo(-22, 4);
    ctx.quadraticCurveTo(-34, 4 - wave, -44, 6 + wave);
    ctx.stroke();

    // Envelope body
    ctx.fillStyle = flash ? '#ffffff' : '#f4c762';
    ctx.strokeStyle = '#142334';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-22, -13, 44, 26, 4);
    ctx.fill();
    ctx.stroke();

    // Flap lines
    ctx.beginPath();
    ctx.moveTo(-21, -12);
    ctx.lineTo(0, 3);
    ctx.lineTo(21, -12);
    ctx.stroke();

    // Wax seal
    ctx.fillStyle = '#d44936';
    ctx.beginPath();
    ctx.arc(0, 3, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawWordPlate(e: EnemyEntity, isLocked: boolean): void {
    const ctx = this.ctx;
    const isSingleLetter = e.word.length === 1;
    const fontSize = isSingleLetter ? 22 : e.kind === 'zeppelin' ? 17 : 16;
    ctx.font = `700 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;

    const displayWord = isSingleLetter ? e.word.toUpperCase() : e.word.toLowerCase();
    const charW = ctx.measureText('M').width;
    const totalTextW = charW * displayWord.length;
    const padX = isSingleLetter ? 10 : 12;
    const plateW = isSingleLetter ? 40 : Math.max(46, totalTextW + padX * 2);
    const plateH = isSingleLetter ? 38 : 30;
    const plateY = e.kind === 'zeppelin' ? 28 : e.kind === 'balloon' ? 30 : 22;

    // Subtle elevation shadow
    ctx.fillStyle = 'rgba(14, 25, 38, 0.34)';
    ctx.beginPath();
    ctx.roundRect(-plateW / 2 + 1, plateY + 2, plateW, plateH, 7);
    ctx.fill();

    // Plate background
    const isErr = e.shakeTimer > 0.05;
    ctx.fillStyle = isErr ? '#fde8e4' : e.kind === 'golden' ? '#fff7dc' : '#fbf6ec';
    ctx.strokeStyle = isErr ? '#d44936' : isLocked ? '#d99b26' : '#142334';
    ctx.lineWidth = isLocked ? 2.6 : 1.6;
    ctx.beginPath();
    ctx.roundRect(-plateW / 2, plateY, plateW, plateH, 7);
    ctx.fill();
    ctx.stroke();

    // Armored Zeppelin double-stage mini pips on right edge
    if (e.kind === 'zeppelin') {
      ctx.fillStyle = e.armorStage > 1 ? '#d99b26' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(plateW / 2 - 7, plateY - 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d99b26';
      ctx.beginPath();
      ctx.arc(plateW / 2 - 17, plateY - 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Characters
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    let curX = -totalTextW / 2;
    const textY = plateY + plateH / 2 + 0.5;

    for (let i = 0; i < displayWord.length; i++) {
      const ch = displayWord[i];
      if (i < e.typed) {
        // Typed: crisp sage emerald
        ctx.fillStyle = '#247a5f';
        ctx.fillText(ch, curX, textY);
      } else if (i === e.typed && isLocked) {
        // Active next letter: subtle warm brass underline + vermilion focus chip
        ctx.fillStyle = 'rgba(217, 155, 38, 0.28)';
        ctx.beginPath();
        ctx.roundRect(curX - 1.5, plateY + 4, charW + 3, plateH - 8, 4);
        ctx.fill();
        ctx.fillStyle = '#b93827';
        ctx.fillText(ch, curX, textY);
        // Active caret bar
        ctx.fillStyle = '#d44936';
        ctx.fillRect(curX - 0.5, plateY + plateH - 5, charW + 1, 2.5);
      } else {
        // Remaining
        ctx.fillStyle = '#142334';
        ctx.fillText(ch, curX, textY);
      }
      curX += charW;
    }
  }
}
