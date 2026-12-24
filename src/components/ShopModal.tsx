import { Coins, Rocket, ShieldCheck, Snowflake, X } from 'lucide-react';
import { useState } from 'react';
import {
  getSkillStatLabel,
  getSkillUpgradeCost,
  MAX_SKILL_LEVEL,
  SKILL_CATALOG,
  SKILL_ORDER,
  SKIN_CATALOG,
  SKIN_ORDER,
} from '../game/catalog';
import type { SavedRecords, SkillId, SkinId } from '../game/types';

interface ShopModalProps {
  records: SavedRecords;
  onClose: () => void;
  onBuyOrUpgradeSkill: (id: SkillId) => void;
  onToggleSkillAuto: (id: SkillId) => void;
  onBuySkin: (id: SkinId) => void;
  onEquipSkin: (id: SkinId) => void;
}

function SkillIcon({ id, className }: { id: SkillId; className?: string }) {
  if (id === 'freeze') return <Snowflake className={className} />;
  if (id === 'rocket') return <Rocket className={className} />;
  return <ShieldCheck className={className} />;
}

function TowerSkinPreview({ id }: { id: SkinId }) {
  const skin = SKIN_CATALOG[id];
  return (
    <svg viewBox="0 0 110 88" className="h-[74px] w-[94px]" aria-hidden="true">
      {/* Subtle dart preview */}
      <line x1="68" y1="22" x2="94" y2="10" stroke={skin.dartTrail} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="94" cy="10" r="3.5" fill={skin.dart} stroke="#142334" strokeWidth="1" />

      {/* Cliff terrace */}
      <ellipse cx="48" cy="72" rx="34" ry="8" fill={skin.base} />

      {/* Tower body */}
      <polygon
        points="32,70 36,42 60,42 64,70"
        fill={skin.body}
        stroke="#142334"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Stripe */}
      <polygon points="34,58 35.2,50 60.8,50 62,58" fill={skin.stripe} />

      {/* Barrel */}
      <g transform="translate(48,34) rotate(-28)">
        <rect x="2" y="-4" width="22" height="8" rx="3" fill={skin.barrel} stroke={skin.barrelTrim} strokeWidth="1.6" />
        <rect x="20" y="-5" width="4" height="10" fill={skin.barrelTrim} />
      </g>

      {/* Dome */}
      <circle cx="48" cy="34" r="12" fill={skin.dome} stroke="#142334" strokeWidth="2.2" />
      {id === 'royal' && (
        <polygon
          points="42,23 44.5,17 48,21 51.5,17 54,23"
          fill="#ffd369"
          stroke="#142334"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      <circle cx="44" cy="30" r="3.2" fill={skin.domeHighlight} />
    </svg>
  );
}

export function ShopModal({
  records,
  onClose,
  onBuyOrUpgradeSkill,
  onToggleSkillAuto,
  onBuySkin,
  onEquipSkin,
}: ShopModalProps) {
  const [tab, setTab] = useState<'skills' | 'skins'>('skills');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f1f30]/62 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="補給商店"
        className="animate-modal-rise flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#142334] bg-[#fbf6ec] text-[#142334] shadow-[0_14px_0_rgba(20,35,52,0.34)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#142334]/12 px-6 py-4">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-2xl font-bold tracking-wide">補給商店</h2>
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#a66d08] tabular-nums">
              <Coins className="h-4 w-4" />
              <span>{records.cash.toLocaleString()} Cash</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="關閉商店"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#142334]/18 bg-[#efe5d1] text-[#142334] transition-colors hover:bg-[#e5d8bc] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Bar + Rate Note */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-4 pb-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-[#142334]/14 bg-[#efe5d1] p-1">
            <button
              type="button"
              onClick={() => setTab('skills')}
              className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'skills'
                  ? 'bg-[#142334] text-[#fbf6ec]'
                  : 'text-[#142334]/72 hover:text-[#142334]'
              }`}
            >
              自動技能
            </button>
            <button
              type="button"
              onClick={() => setTab('skins')}
              className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'skins'
                  ? 'bg-[#142334] text-[#fbf6ec]'
                  : 'text-[#142334]/72 hover:text-[#142334]'
              }`}
            >
              燈塔造型
            </button>
          </div>
          <div className="text-xs font-medium text-[#142334]/58 tabular-nums">
            結算 100 分 = 1 Cash
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {tab === 'skills' ? (
            <div className="flex flex-col gap-3">
              {SKILL_ORDER.map((id) => {
                const def = SKILL_CATALOG[id];
                const prog = records.skills[id];
                const owned = prog.level > 0;
                const isMax = prog.level >= MAX_SKILL_LEVEL;
                const cost = getSkillUpgradeCost(id, prog.level);
                const canAfford = cost !== null && records.cash >= cost;

                return (
                  <div
                    key={id}
                    className="flex flex-col gap-3 rounded-xl border border-[#142334]/15 bg-[#fffdf8] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#fbf6ec]"
                        style={{ backgroundColor: owned ? def.accent : '#8d99a6' }}
                      >
                        <SkillIcon id={id} className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-[#142334]">{def.name}</span>
                          <span className="font-mono text-xs font-semibold text-[#142334]/55 tabular-nums">
                            {owned ? `Lv.${prog.level}/${MAX_SKILL_LEVEL}` : '未購買'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#142334]/75">{def.description}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#142334]/58 tabular-nums">
                          <span>{getSkillStatLabel(id, owned ? prog.level : 1)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{def.autoRule}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      {owned && (
                        <button
                          type="button"
                          onClick={() => onToggleSkillAuto(id)}
                          className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                            prog.auto
                              ? 'border-[#247a5f] bg-[#247a5f]/12 text-[#1a5f49] hover:bg-[#247a5f]/20'
                              : 'border-[#142334]/20 bg-[#efe5d1] text-[#142334]/65 hover:text-[#142334]'
                          }`}
                        >
                          {prog.auto ? 'Auto 開' : 'Auto 關'}
                        </button>
                      )}

                      {isMax ? (
                        <span className="whitespace-nowrap shrink-0 rounded-lg bg-[#efe5d1] px-3.5 py-2 text-xs font-bold text-[#142334]/55">
                          已滿級
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyOrUpgradeSkill(id)}
                          className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-bold tabular-nums transition-colors ${
                            canAfford
                              ? 'bg-[#d44936] text-[#fbf6ec] hover:bg-[#bf3d2c] cursor-pointer'
                              : 'bg-[#e3dac7] text-[#142334]/40 cursor-not-allowed'
                          }`}
                        >
                          {owned ? `升級 ${cost}` : `購買 ${cost}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SKIN_ORDER.map((id) => {
                const skin = SKIN_CATALOG[id];
                const owned = records.ownedSkins.includes(id);
                const equipped = records.equippedSkin === id;
                const canAfford = records.cash >= skin.price;

                return (
                  <div
                    key={id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      equipped
                        ? 'border-[#d99b26] bg-[#fff8e6]'
                        : 'border-[#142334]/15 bg-[#fffdf8]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-[76px] w-[86px] shrink-0 items-center justify-center rounded-lg bg-[#1c3d59]/90">
                        <TowerSkinPreview id={id} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[#142334]">{skin.name}</div>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#142334]/65">
                          {skin.description}
                        </p>
                        <div className="mt-2">
                          {equipped ? (
                            <span className="text-xs font-bold text-[#247a5f]">使用中</span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => onEquipSkin(id)}
                              className="whitespace-nowrap shrink-0 rounded-lg border border-[#142334]/25 bg-[#efe5d1] px-3 py-1.5 text-xs font-bold text-[#142334] hover:bg-[#e5d8bc] cursor-pointer"
                            >
                              裝備造型
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onBuySkin(id)}
                              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                                canAfford
                                  ? 'bg-[#d44936] text-[#fbf6ec] hover:bg-[#bf3d2c] cursor-pointer'
                                  : 'bg-[#e3dac7] text-[#142334]/40 cursor-not-allowed'
                              }`}
                            >
                              購買 {skin.price} Cash
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
