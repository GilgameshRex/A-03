import type { SkillId, SkinId } from './types';

export const MAX_SKILL_LEVEL = 5;

export interface SkillDefinition {
  id: SkillId;
  name: string;
  shortName: string;
  description: string;
  autoRule: string;
  unlockCost: number;
  upgradeCosts: ReadonlyArray<number>; // index 0 = Lv1->2, ... index 3 = Lv4->5
  durations: ReadonlyArray<number>; // seconds (for rocket: projectile count!)
  cooldowns: ReadonlyArray<number>; // seconds
  accent: string;
}

export const SKILL_ORDER: ReadonlyArray<SkillId> = ['freeze', 'rocket', 'shield'];

export const SKILL_CATALOG: Record<SkillId, SkillDefinition> = {
  freeze: {
    id: 'freeze',
    name: '凍結時間',
    shortName: '凍結',
    description: '讓天空所有敵機暫時靜止，從容輸入單字',
    autoRule: '敵機接近防線 68% 時自動施放',
    unlockCost: 25,
    upgradeCosts: [35, 55, 80, 115],
    durations: [3.0, 3.8, 4.6, 5.5, 6.5],
    cooldowns: [26, 23, 20, 17, 14],
    accent: '#2c82a3',
  },
  rocket: {
    id: 'rocket',
    name: '追蹤火箭',
    shortName: '火箭',
    description: '發射郵政飛彈摧毀最靠近防線的敵機',
    autoRule: '敵機接近防線 62% 時自動發射',
    unlockCost: 30,
    upgradeCosts: [40, 60, 90, 130],
    durations: [1, 1, 2, 2, 3], // rockets launched per cast
    cooldowns: [20, 17, 15, 12.5, 10],
    accent: '#d44936',
  },
  shield: {
    id: 'shield',
    name: '容錯護罩',
    shortName: '免錯',
    description: '開啟護罩期間無視打錯字，守住連擊倍率',
    autoRule: '打錯字當下立即自動觸發保護',
    unlockCost: 20,
    upgradeCosts: [30, 45, 70, 100],
    durations: [3.0, 3.8, 4.6, 5.5, 6.5],
    cooldowns: [24, 21, 18, 15, 12],
    accent: '#247a5f',
  },
};

export function getSkillUpgradeCost(id: SkillId, currentLevel: number): number | null {
  const def = SKILL_CATALOG[id];
  if (currentLevel === 0) return def.unlockCost;
  if (currentLevel >= MAX_SKILL_LEVEL) return null;
  return def.upgradeCosts[currentLevel - 1] ?? null;
}

export function getSkillPower(id: SkillId, level: number): number {
  if (level <= 0) return 0;
  const def = SKILL_CATALOG[id];
  return def.durations[Math.min(def.durations.length - 1, level - 1)];
}

export function getSkillCooldown(id: SkillId, level: number): number {
  if (level <= 0) return 999;
  const def = SKILL_CATALOG[id];
  return def.cooldowns[Math.min(def.cooldowns.length - 1, level - 1)];
}

export function getSkillStatLabel(id: SkillId, level: number): string {
  const clamped = Math.max(1, Math.min(MAX_SKILL_LEVEL, level));
  const power = getSkillPower(id, clamped);
  const cd = getSkillCooldown(id, clamped);
  if (id === 'rocket') {
    return `${power} 發火箭 · 冷卻 ${cd}s`;
  }
  return `持續 ${power.toFixed(1)}s · 冷卻 ${cd}s`;
}

export interface SkinDefinition {
  id: SkinId;
  name: string;
  description: string;
  price: number;
  body: string;
  stripe: string;
  dome: string;
  domeHighlight: string;
  barrel: string;
  barrelTrim: string;
  dart: string;
  dartTrail: string;
  waveColor: string;
  base: string;
}

export const SKIN_ORDER: ReadonlyArray<SkinId> = ['classic', 'celadon', 'obsidian', 'sakura', 'royal'];

export const SKIN_CATALOG: Record<SkinId, SkinDefinition> = {
  classic: {
    id: 'classic',
    name: '紅白燈塔',
    description: '海港經典條紋與黃銅穹頂',
    price: 0,
    body: '#fbf6ec',
    stripe: '#d44936',
    dome: '#d99b26',
    domeHighlight: 'rgba(255, 245, 204, 0.72)',
    barrel: '#142334',
    barrelTrim: '#e5a93c',
    dart: '#fbf6ec',
    dartTrail: '#fff3c4',
    waveColor: '244, 199, 98',
    base: '#2d4758',
  },
  celadon: {
    id: 'celadon',
    name: '青瓷星象台',
    description: '溫潤釉青塔身配月白光矢',
    price: 35,
    body: '#e6f2ef',
    stripe: '#2f8a88',
    dome: '#cfd8dc',
    domeHighlight: 'rgba(255, 255, 255, 0.85)',
    barrel: '#1b3e45',
    barrelTrim: '#7fd1c7',
    dart: '#b9f6ea',
    dartTrail: '#69d9c8',
    waveColor: '112, 224, 210',
    base: '#244a50',
  },
  obsidian: {
    id: 'obsidian',
    name: '曜石天文塔',
    description: '深岩黑塔體與玫瑰金星軌',
    price: 55,
    body: '#2a333e',
    stripe: '#c47b64',
    dome: '#d6977d',
    domeHighlight: 'rgba(255, 228, 214, 0.7)',
    barrel: '#121820',
    barrelTrim: '#e6aa91',
    dart: '#ffd5c2',
    dartTrail: '#e08b6f',
    waveColor: '226, 150, 122',
    base: '#1b222b',
  },
  sakura: {
    id: 'sakura',
    name: '櫻嵐茶亭',
    description: '初春象牙塔身與落櫻飛羽',
    price: 65,
    body: '#fff6f6',
    stripe: '#d97184',
    dome: '#e6b25b',
    domeHighlight: 'rgba(255, 240, 242, 0.8)',
    barrel: '#4a2c38',
    barrelTrim: '#f2b1be',
    dart: '#ffd9e2',
    dartTrail: '#f28fa5',
    waveColor: '242, 154, 174',
    base: '#543c47',
  },
  royal: {
    id: 'royal',
    name: '皇家金鐘塔',
    description: '群青琉璃塔與鎏金燦光炮',
    price: 100,
    body: '#1e355e',
    stripe: '#e8b948',
    dome: '#ffd369',
    domeHighlight: 'rgba(255, 250, 216, 0.88)',
    barrel: '#13223d',
    barrelTrim: '#ffd369',
    dart: '#fff0a6',
    dartTrail: '#ffd369',
    waveColor: '255, 214, 102',
    base: '#162847',
  },
};
