import { Coins, Store, Volume2, VolumeX } from 'lucide-react';
import type { DrillFocus, GameMode, SavedRecords } from '../game/types';
import TITLE_ART_SRC from '../assets/images/title_sky_harbor_1798074259198.jpg';

interface TitleScreenProps {
  mode: GameMode;
  drillFocus: DrillFocus;
  records: SavedRecords;
  onSelectMode: (mode: GameMode) => void;
  onSelectDrillFocus: (focus: DrillFocus) => void;
  onStart: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
}

const MODE_OPTIONS: ReadonlyArray<{ id: GameMode; label: string; desc: string }> = [
  { id: 'letters', label: '字母主線', desc: '主關卡 · 單一英文字母來襲，從基準鍵逐步解鎖 A–Z，適合暖身與衝高連擊' },
  { id: 'defense', label: '航線挑戰', desc: '挑戰關卡 · 完整英文單字、分裂燕與雙段裝甲飛艇來襲，守住燈塔防線' },
  { id: 'sprint', label: '快打衝刺', desc: '60 秒極限打字衝刺，挑戰最高 WPM 與連擊倍率' },
  { id: 'drill', label: '盲打練習', desc: '搭配鍵盤指法指引，專攻上中下排鍵與常錯弱鍵' },
];

const DRILL_OPTIONS: ReadonlyArray<{ id: DrillFocus; label: string }> = [
  { id: 'home', label: '基準鍵' },
  { id: 'top', label: '上排鍵' },
  { id: 'bottom', label: '下排鍵' },
  { id: 'mixed', label: '混合單字' },
  { id: 'weak', label: '弱鍵專攻' },
];

export function TitleScreen({
  mode,
  drillFocus,
  records,
  onSelectMode,
  onSelectDrillFocus,
  onStart,
  onOpenShop,
  onToggleMute,
}: TitleScreenProps) {
  const activeMode = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0];
  const bestScore = records.bestScore[mode];
  const bestWpm = records.bestWpm[mode];
  const hasWeak = records.recentWeakKeys.length > 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#d6e4e8]">
      {/* Illustrated key-art backdrop scaled slightly to crop thin print border */}
      <img
        src={TITLE_ART_SRC}
        alt="晨光海岸燈塔與紙飛機航線插畫"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-right scale-[1.06]"
      />

      {/* Subtle directional light scrim over left sky zone for crisp contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#eef3f1]/82 via-[#e7eef0]/48 to-transparent"
      />

      {/* Top-right Shop + Cash & sound buttons */}
      <div className="absolute top-6 right-6 z-20 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenShop}
          className="flex h-11 items-center gap-2 rounded-xl border border-[#142334]/20 bg-[#fbf6ec]/92 px-4 text-sm font-bold text-[#142334] transition-transform duration-150 hover:scale-[1.02] hover:bg-[#fbf6ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d44936] cursor-pointer"
        >
          <Store className="h-4 w-4 text-[#d44936]" />
          <span className="whitespace-nowrap">商店</span>
          <span aria-hidden="true" className="text-[#142334]/30">
            ·
          </span>
          <span className="flex items-center gap-1 text-[#a66d08] tabular-nums whitespace-nowrap">
            <Coins className="h-3.5 w-3.5" />
            {records.cash.toLocaleString()}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={records.muted ? '開啟音效' : '關閉音效'}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#142334]/20 bg-[#fbf6ec]/85 text-[#142334] transition-transform duration-150 hover:scale-105 hover:bg-[#fbf6ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d44936] cursor-pointer"
        >
          {records.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Title Content positioned in the calm left sky space */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between px-8 py-10 sm:px-14 lg:px-20">
        <div className="flex flex-1 flex-col justify-center max-w-xl">
          {/* Bespoke inline SVG Title Emblem Lockup */}
          <div className="mb-5">
            <svg
              viewBox="0 0 420 112"
              className="w-full max-w-[390px] overflow-visible"
              role="img"
              aria-label="字風航線 Wordwind"
            >
              {/* Winged compass divider mark */}
              <g transform="translate(4, 8)">
                <path
                  d="M0 10 L36 4 L28 11 L36 16 L0 10 Z"
                  fill="#d44936"
                  stroke="#142334"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <line x1="48" y1="10" x2="128" y2="10" stroke="#142334" strokeWidth="1.2" opacity="0.35" />
                <text
                  x="138"
                  y="14"
                  fill="#142334"
                  opacity="0.72"
                  fontFamily="'Fraunces', serif"
                  fontSize="13"
                  fontWeight="600"
                  letterSpacing="3.5"
                >
                  WORDWIND
                </text>
              </g>
              {/* Primary Display Wordmark */}
              <text
                x="0"
                y="84"
                fill="#142334"
                fontFamily="'Noto Sans TC', 'Fraunces', sans-serif"
                fontSize="66"
                fontWeight="700"
                letterSpacing="4"
              >
                字風航線
              </text>
              {/* Subtle brass underline flourish */}
              <rect x="4" y="96" width="128" height="4" rx="2" fill="#d99b26" />
              <circle cx="144" cy="98" r="3" fill="#d44936" />
            </svg>
          </div>

          <p className="mb-6 text-[15px] leading-relaxed text-[#142334]/85 font-medium max-w-md">
            {activeMode.desc}
          </p>

          {/* Segmented Mode Selector */}
          <div
            role="tablist"
            aria-label="遊戲模式"
            className="mb-4 inline-flex w-fit max-w-full flex-wrap sm:flex-nowrap items-center gap-1 rounded-xl border border-[#142334]/15 bg-[#fbf6ec]/80 p-1"
          >
            {MODE_OPTIONS.map((opt) => {
              const active = opt.id === mode;
              return (
                <button
                  key={opt.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onSelectMode(opt.id)}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d44936] ${
                    active
                      ? 'bg-[#142334] text-[#fbf6ec]'
                      : 'text-[#142334]/75 hover:text-[#142334] hover:bg-[#142334]/5'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Drill Row Sub-selector when Drill Mode is selected */}
          {mode === 'drill' && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5 max-w-md">
              {DRILL_OPTIONS.map((opt) => {
                const disabled = opt.id === 'weak' && !hasWeak;
                const active = drillFocus === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectDrillFocus(opt.id)}
                    className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#d44936] ${
                      disabled
                        ? 'border-[#142334]/10 bg-[#fbf6ec]/40 text-[#142334]/35 cursor-not-allowed'
                        : active
                          ? 'border-[#d44936] bg-[#d44936] text-[#fbf6ec] cursor-pointer'
                          : 'border-[#142334]/18 bg-[#fbf6ec]/75 text-[#142334]/80 hover:bg-[#fbf6ec] cursor-pointer'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Primary Start Action */}
          <div className="mt-2 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onStart}
              className="whitespace-nowrap shrink-0 rounded-xl bg-[#d44936] px-8 py-3.5 text-base font-bold text-[#fbf6ec] shadow-[0_6px_0_#9f3122] transition-transform duration-150 hover:translate-y-[1px] hover:shadow-[0_5px_0_#9f3122] active:translate-y-[4px] active:shadow-[0_2px_0_#9f3122] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#142334] cursor-pointer"
            >
              開始飛行
            </button>

            {(bestScore > 0 || bestWpm > 0) && (
              <div className="flex items-center gap-2 text-xs font-medium text-[#142334]/75 tabular-nums">
                <span>最佳分數 {bestScore.toLocaleString()}</span>
                <span aria-hidden="true">·</span>
                <span>最佳字速 {bestWpm} WPM</span>
              </div>
            )}
          </div>
        </div>

        {/* Flat single-line control hint */}
        <div className="text-xs font-medium text-[#142334]/72 tracking-wide">
          輸入英文字母射擊 · Tab 切換目標 · Space 郵戳震波 · Esc 暫停
        </div>
      </div>
    </div>
  );
}
