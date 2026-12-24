export type GameState = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'COMPLETE';

export type GameMode = 'letters' | 'defense' | 'sprint' | 'drill';

export type DrillFocus = 'home' | 'top' | 'bottom' | 'mixed' | 'weak';

export type EnemyKind = 'glider' | 'balloon' | 'sparrow' | 'zeppelin' | 'golden';

export type SkillId = 'freeze' | 'rocket' | 'shield';

export type SkinId = 'classic' | 'celadon' | 'obsidian' | 'sakura' | 'royal';

export interface SkillProgress {
  level: number; // 0 = locked, 1..5 = owned level
  auto: boolean;
}

export interface HudSkillStatus {
  id: SkillId;
  level: number;
  auto: boolean;
  cooldownRemaining: number; // seconds
  cooldownMax: number;
  activeRemaining: number; // seconds
}

export interface HudSnapshot {
  state: GameState;
  mode: GameMode;
  drillFocus: DrillFocus;
  score: number;
  wave: number;
  lives: number;
  maxLives: number;
  combo: number;
  maxCombo: number;
  wpm: number;
  accuracy: number;
  wordsCleared: number;
  stampCharge: number; // 0..100
  timeRemaining: number; // seconds, used in sprint & drill
  drillTarget: number; // words target in drill mode
  nextChar: string | null; // uppercase A-Z or null
  lockedWord: string | null;
  lockedTyped: number;
  waveBanner: string | null;
  imeWarning: boolean;
  muted: boolean;
  showKeyGuide: boolean;
  hasWeakKeys: boolean;
  freezeActive: number; // seconds remaining
  shieldActive: number; // seconds remaining
  skills: HudSkillStatus[];
}

export interface RunSummary {
  mode: GameMode;
  drillFocus: DrillFocus;
  outcome: 'victory' | 'gameover' | 'complete';
  score: number;
  earnedCash: number;
  totalCash: number;
  wpm: number;
  accuracy: number;
  maxCombo: number;
  wordsCleared: number;
  wave: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  weakKeys: Array<{ key: string; errors: number }>;
  isNewBestScore: boolean;
  isNewBestWpm: boolean;
  bestScore: number;
  bestWpm: number;
}

export interface SavedRecords {
  bestScore: Record<GameMode, number>;
  bestWpm: Record<GameMode, number>;
  muted: boolean;
  showKeyGuide: boolean;
  recentWeakKeys: string[];
  cash: number;
  skills: Record<SkillId, SkillProgress>;
  ownedSkins: SkinId[];
  equippedSkin: SkinId;
}
