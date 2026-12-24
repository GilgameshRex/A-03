import { SKILL_ORDER, SKIN_CATALOG } from './catalog';
import type { GameMode, SavedRecords, SkillId, SkillProgress, SkinId } from './types';

const STORAGE_KEY = 'wordwind_records_v1';

function createDefaultSkills(): Record<SkillId, SkillProgress> {
  return {
    freeze: { level: 0, auto: true },
    rocket: { level: 0, auto: true },
    shield: { level: 0, auto: true },
  };
}

function createDefaultRecords(): SavedRecords {
  return {
    bestScore: { letters: 0, defense: 0, sprint: 0, drill: 0 },
    bestWpm: { letters: 0, defense: 0, sprint: 0, drill: 0 },
    muted: false,
    showKeyGuide: false,
    recentWeakKeys: [],
    cash: 0,
    skills: createDefaultSkills(),
    ownedSkins: ['classic'],
    equippedSkin: 'classic',
  };
}

export function loadRecords(): SavedRecords {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultRecords();
    const parsed = JSON.parse(raw) as Partial<SavedRecords>;

    const skills = createDefaultSkills();
    for (const id of SKILL_ORDER) {
      const saved = parsed.skills?.[id];
      if (saved) {
        const lvl = Math.max(0, Math.min(5, Math.floor(Number(saved.level) || 0)));
        skills[id] = {
          level: lvl,
          auto: typeof saved.auto === 'boolean' ? saved.auto : true,
        };
      }
    }

    const ownedSkinsSet = new Set<SkinId>(['classic']);
    if (Array.isArray(parsed.ownedSkins)) {
      for (const s of parsed.ownedSkins) {
        if (typeof s === 'string' && s in SKIN_CATALOG) {
          ownedSkinsSet.add(s as SkinId);
        }
      }
    }
    const ownedSkins = Array.from(ownedSkinsSet);
    const equippedSkin: SkinId =
      typeof parsed.equippedSkin === 'string' && ownedSkinsSet.has(parsed.equippedSkin as SkinId)
        ? (parsed.equippedSkin as SkinId)
        : 'classic';

    return {
      bestScore: {
        letters: Number(parsed.bestScore?.letters ?? 0) || 0,
        defense: Number(parsed.bestScore?.defense ?? 0) || 0,
        sprint: Number(parsed.bestScore?.sprint ?? 0) || 0,
        drill: Number(parsed.bestScore?.drill ?? 0) || 0,
      },
      bestWpm: {
        letters: Number(parsed.bestWpm?.letters ?? 0) || 0,
        defense: Number(parsed.bestWpm?.defense ?? 0) || 0,
        sprint: Number(parsed.bestWpm?.sprint ?? 0) || 0,
        drill: Number(parsed.bestWpm?.drill ?? 0) || 0,
      },
      muted: Boolean(parsed.muted),
      showKeyGuide: Boolean(parsed.showKeyGuide),
      recentWeakKeys: Array.isArray(parsed.recentWeakKeys)
        ? parsed.recentWeakKeys.filter((k): k is string => typeof k === 'string' && /^[A-Z]$/.test(k)).slice(0, 6)
        : [],
      cash: Math.max(0, Math.floor(Number(parsed.cash ?? 0) || 0)),
      skills,
      ownedSkins,
      equippedSkin,
    };
  } catch {
    return createDefaultRecords();
  }
}

export function saveRecords(records: SavedRecords): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

export function updateRunRecord(
  current: SavedRecords,
  mode: GameMode,
  score: number,
  wpm: number,
  weakKeys: string[],
): {
  updated: SavedRecords;
  earnedCash: number;
  isNewBestScore: boolean;
  isNewBestWpm: boolean;
} {
  const isNewBestScore = score > current.bestScore[mode];
  const isNewBestWpm = wpm > current.bestWpm[mode];
  const earnedCash = Math.max(0, Math.floor(score / 100));
  const updated: SavedRecords = {
    ...current,
    cash: current.cash + earnedCash,
    bestScore: {
      ...current.bestScore,
      [mode]: Math.max(current.bestScore[mode], score),
    },
    bestWpm: {
      ...current.bestWpm,
      [mode]: Math.max(current.bestWpm[mode], wpm),
    },
    recentWeakKeys: weakKeys.length > 0 ? weakKeys.slice(0, 6) : current.recentWeakKeys,
  };
  saveRecords(updated);
  return { updated, earnedCash, isNewBestScore, isNewBestWpm };
}
