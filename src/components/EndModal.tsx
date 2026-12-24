import { Coins, Store } from 'lucide-react';
import type { RunSummary } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenShop: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onOpenShop, onReturnTitle }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0f1f30]/55 p-4">
      <div className="animate-modal-rise w-full max-w-sm rounded-2xl border-2 border-[#142334] bg-[#fbf6ec] p-7 text-center text-[#142334] shadow-[0_10px_0_rgba(20,35,52,0.3)]">
        <h2 className="font-display text-3xl font-bold tracking-wide">航線暫停</h2>
        <p className="mt-2 text-sm text-[#142334]/70">按 Esc 或 Enter 繼續飛行</p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded-xl bg-[#d44936] py-3 text-sm font-bold text-[#fbf6ec] shadow-[0_4px_0_#9f3122] transition-transform duration-150 hover:translate-y-[1px] active:translate-y-[3px] cursor-pointer"
          >
            繼續飛行
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#142334]/22 bg-[#fff8e6] py-2.5 text-sm font-semibold text-[#142334] transition-colors hover:bg-[#f9edcd] cursor-pointer"
          >
            <Store className="h-4 w-4 text-[#d44936]" />
            <span>補給商店 · 調整技能</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full rounded-xl border border-[#142334]/25 bg-[#efe5d1] py-2.5 text-sm font-semibold text-[#142334] transition-colors hover:bg-[#e5d8bc] cursor-pointer"
          >
            重新開始
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full rounded-xl py-2.5 text-sm font-semibold text-[#142334]/70 transition-colors hover:text-[#142334] cursor-pointer"
          >
            返回標題
          </button>
        </div>
      </div>
    </div>
  );
}

interface SummaryModalProps {
  summary: RunSummary;
  onRestart: () => void;
  onOpenShop: () => void;
  onDrillWeakKeys: (keys: string[]) => void;
  onReturnTitle: () => void;
}

export function SummaryModal({
  summary,
  onRestart,
  onOpenShop,
  onDrillWeakKeys,
  onReturnTitle,
}: SummaryModalProps) {
  const titleText =
    summary.mode === 'sprint'
      ? '衝刺完成'
      : summary.mode === 'drill'
        ? '練習完成'
        : '燈塔失守';

  const modeLabel =
    summary.mode === 'letters'
      ? '字母主線（主關卡）'
      : summary.mode === 'defense'
        ? '航線挑戰（挑戰關卡）'
        : summary.mode === 'sprint'
          ? '快打衝刺'
          : '盲打練習';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0f1f30]/60 p-4">
      <div className="animate-modal-rise w-full max-w-md rounded-2xl border-2 border-[#142334] bg-[#fbf6ec] p-7 text-[#142334] shadow-[0_12px_0_rgba(20,35,52,0.34)]">
        <div className="text-center">
          <div className="text-xs font-semibold text-[#142334]/60">
            {modeLabel}
            {summary.mode === 'defense' || summary.mode === 'letters' ? ` · 第 ${summary.wave} 波` : ''}
            {summary.isNewBestScore || summary.isNewBestWpm ? ' · 刷新最佳紀錄' : ''}
          </div>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-wide">{titleText}</h2>
        </div>

        {/* Earned Cash Strip */}
        <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#d99b26]/35 bg-[#fff8e6] py-2 text-sm font-bold text-[#9c6706] tabular-nums">
          <Coins className="h-4 w-4" />
          <span>獲得 +{summary.earnedCash.toLocaleString()} Cash</span>
          <span aria-hidden="true" className="text-[#142334]/30">
            ·
          </span>
          <span className="text-[#142334]/75">餘額 {summary.totalCash.toLocaleString()}</span>
        </div>

        {/* Clean 2x2 tabular metrics */}
        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-[#142334]/12 py-4 tabular-nums">
          <div>
            <div className="text-xs font-medium text-[#142334]/60">總分</div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-[#142334]">
              {summary.score.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#142334]/50">
              紀錄 {summary.bestScore.toLocaleString()}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#142334]/60">平均字速</div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-[#247a5f]">
              {summary.wpm} <span className="text-sm font-semibold">WPM</span>
            </div>
            <div className="text-[11px] text-[#142334]/50">紀錄 {summary.bestWpm} WPM</div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#142334]/60">正確率</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-[#142334]">
              {summary.accuracy}%
            </div>
            <div className="text-[11px] text-[#142334]/50">
              {summary.correctKeystrokes}/{summary.totalKeystrokes} 鍵
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#142334]/60">最高連擊</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-[#d44936]">
              {summary.maxCombo}
            </div>
            <div className="text-[11px] text-[#142334]/50">擊落 {summary.wordsCleared} 字</div>
          </div>
        </div>

        {/* Weak Keys Insight */}
        <div className="mt-4">
          {summary.weakKeys.length > 0 ? (
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-medium text-[#142334]/70">
                最常按錯：
                <span className="ml-1.5 font-mono text-sm font-bold text-[#d44936]">
                  {summary.weakKeys.map((w) => w.key).join(' · ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onDrillWeakKeys(summary.weakKeys.map((w) => w.key))}
                className="whitespace-nowrap shrink-0 rounded-lg border border-[#d44936] bg-[#d44936]/10 px-3 py-1.5 text-xs font-bold text-[#b93827] transition-colors hover:bg-[#d44936] hover:text-[#fbf6ec] cursor-pointer"
              >
                專攻弱鍵
              </button>
            </div>
          ) : (
            <div className="text-center text-xs font-semibold text-[#247a5f]">
              零失誤完美飛行，指法相當穩定
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 rounded-xl bg-[#d44936] py-3 text-sm font-bold text-[#fbf6ec] shadow-[0_4px_0_#9f3122] transition-transform duration-150 hover:translate-y-[1px] active:translate-y-[3px] cursor-pointer"
          >
            再飛一次
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="flex items-center justify-center gap-1 whitespace-nowrap shrink-0 rounded-xl border border-[#142334]/22 bg-[#fff8e6] px-4 py-3 text-sm font-semibold text-[#142334] transition-colors hover:bg-[#f9edcd] cursor-pointer"
          >
            <Store className="h-4 w-4 text-[#d44936]" />
            <span>商店</span>
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="whitespace-nowrap shrink-0 rounded-xl border border-[#142334]/22 bg-[#efe5d1] px-4 py-3 text-sm font-semibold text-[#142334] transition-colors hover:bg-[#e5d8bc] cursor-pointer"
          >
            標題
          </button>
        </div>
      </div>
    </div>
  );
}
