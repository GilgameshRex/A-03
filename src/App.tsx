import { Keyboard, Pause, Rocket, Shield, ShieldCheck, Snowflake, Volume2, VolumeX, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PauseModal, SummaryModal } from './components/EndModal';
import { KeyGuideBar } from './components/KeyGuideBar';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { SoundEngine } from './game/audio';
import { getSkillUpgradeCost, MAX_SKILL_LEVEL, SKILL_CATALOG, SKIN_CATALOG } from './game/catalog';
import { WordwindEngine } from './game/engine';
import { loadRecords, saveRecords, updateRunRecord } from './game/storage';
import type { DrillFocus, GameMode, HudSnapshot, RunSummary, SavedRecords, SkillId, SkinId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE',
  mode: 'letters',
  drillFocus: 'home',
  score: 0,
  wave: 1,
  lives: 4,
  maxLives: 4,
  combo: 0,
  maxCombo: 0,
  wpm: 0,
  accuracy: 100,
  wordsCleared: 0,
  stampCharge: 0,
  timeRemaining: 60,
  drillTarget: 24,
  nextChar: null,
  lockedWord: null,
  lockedTyped: 0,
  waveBanner: null,
  imeWarning: false,
  muted: false,
  showKeyGuide: false,
  hasWeakKeys: false,
  freezeActive: 0,
  shieldActive: 0,
  skills: [],
};

function HudSkillIcon({ id, className }: { id: SkillId; className?: string }) {
  if (id === 'freeze') return <Snowflake className={className} />;
  if (id === 'rocket') return <Rocket className={className} />;
  return <ShieldCheck className={className} />;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<WordwindEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);

  const [records, setRecords] = useState<SavedRecords>(() => loadRecords());
  const recordsRef = useRef(records);
  recordsRef.current = records;

  const [selectedMode, setSelectedMode] = useState<GameMode>('letters');
  const [drillFocus, setDrillFocus] = useState<DrillFocus>('home');
  const [shopOpen, setShopOpen] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    muted: records.muted,
    showKeyGuide: records.showKeyGuide,
  }));
  const [summary, setSummary] = useState<RunSummary | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sound = new SoundEngine(recordsRef.current.muted);
    soundRef.current = sound;

    const engine = new WordwindEngine(
      canvas,
      sound,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onRunComplete: (rawSummary) => {
          const weakList = rawSummary.weakKeys.map((w) => w.key);
          const { updated, earnedCash, isNewBestScore, isNewBestWpm } = updateRunRecord(
            recordsRef.current,
            rawSummary.mode,
            rawSummary.score,
            rawSummary.wpm,
            weakList,
          );
          setRecords(updated);
          setSummary({
            ...rawSummary,
            earnedCash,
            totalCash: updated.cash,
            isNewBestScore,
            isNewBestWpm,
            bestScore: updated.bestScore[rawSummary.mode],
            bestWpm: updated.bestWpm[rawSummary.mode],
          });
        },
      },
      recordsRef.current.muted,
      recordsRef.current.showKeyGuide,
    );

    engine.setLoadout(recordsRef.current.skills, recordsRef.current.equippedSkin);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setPendingConfig(
      selectedMode,
      drillFocus,
      drillFocus === 'weak' ? records.recentWeakKeys : [],
    );
  }, [selectedMode, drillFocus, records.recentWeakKeys]);

  useEffect(() => {
    engineRef.current?.setLoadout(records.skills, records.equippedSkin);
  }, [records.skills, records.equippedSkin]);

  useEffect(() => {
    engineRef.current?.setInputLocked(shopOpen);
    if (!shopOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShopOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shopOpen]);

  const handleToggleMute = useCallback(() => {
    setRecords((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveRecords(next);
      engineRef.current?.setMuted(next.muted);
      return next;
    });
  }, []);

  const handleToggleKeyGuide = useCallback(() => {
    setRecords((prev) => {
      const next = { ...prev, showKeyGuide: !prev.showKeyGuide };
      saveRecords(next);
      engineRef.current?.setShowKeyGuide(next.showKeyGuide);
      return next;
    });
  }, []);

  const handleBuyOrUpgradeSkill = useCallback((id: SkillId) => {
    setRecords((prev) => {
      const current = prev.skills[id];
      if (current.level >= MAX_SKILL_LEVEL) return prev;
      const cost = getSkillUpgradeCost(id, current.level);
      if (cost === null || prev.cash < cost) return prev;
      const next: SavedRecords = {
        ...prev,
        cash: prev.cash - cost,
        skills: {
          ...prev.skills,
          [id]: {
            level: current.level + 1,
            auto: current.level === 0 ? true : current.auto,
          },
        },
      };
      saveRecords(next);
      soundRef.current?.playPurchase();
      return next;
    });
  }, []);

  const handleToggleSkillAuto = useCallback((id: SkillId) => {
    setRecords((prev) => {
      const current = prev.skills[id];
      if (current.level <= 0) return prev;
      const next: SavedRecords = {
        ...prev,
        skills: {
          ...prev.skills,
          [id]: { ...current, auto: !current.auto },
        },
      };
      saveRecords(next);
      soundRef.current?.playSwitchTarget();
      return next;
    });
  }, []);

  const handleBuySkin = useCallback((id: SkinId) => {
    setRecords((prev) => {
      if (prev.ownedSkins.includes(id)) return prev;
      const skin = SKIN_CATALOG[id];
      if (prev.cash < skin.price) return prev;
      const next: SavedRecords = {
        ...prev,
        cash: prev.cash - skin.price,
        ownedSkins: [...prev.ownedSkins, id],
        equippedSkin: id,
      };
      saveRecords(next);
      soundRef.current?.playPurchase();
      return next;
    });
  }, []);

  const handleEquipSkin = useCallback((id: SkinId) => {
    setRecords((prev) => {
      if (!prev.ownedSkins.includes(id)) return prev;
      const next: SavedRecords = { ...prev, equippedSkin: id };
      saveRecords(next);
      soundRef.current?.playSwitchTarget();
      return next;
    });
  }, []);

  const handleStart = useCallback(() => {
    setSummary(null);
    setShopOpen(false);
    const seeds = drillFocus === 'weak' ? recordsRef.current.recentWeakKeys : [];
    engineRef.current?.startGame(selectedMode, drillFocus, seeds);
  }, [selectedMode, drillFocus]);

  const handleDrillWeakKeys = useCallback((keys: string[]) => {
    setSummary(null);
    setShopOpen(false);
    setSelectedMode('drill');
    setDrillFocus('weak');
    engineRef.current?.startGame('drill', 'weak', keys);
  }, []);

  const handleReturnTitle = useCallback(() => {
    setSummary(null);
    setShopOpen(false);
    engineRef.current?.returnToTitle();
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    setSelectedMode(mode);
    if (mode !== 'drill') {
      engineRef.current?.setShowKeyGuide(recordsRef.current.showKeyGuide);
    }
  }, []);

  const isPlayingOrPaused =
    hud.state === 'PLAYING' ||
    hud.state === 'PAUSED' ||
    hud.state === 'GAME_OVER' ||
    hud.state === 'COMPLETE';
  const showGuide = hud.state === 'PLAYING' && hud.showKeyGuide;
  const ownedSkills = hud.skills.filter((s) => s.level > 0);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#163854]">
      {/* Isolated 60fps Game Canvas Container */}
      <div className="absolute inset-0 h-full w-full">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Title Screen Overlay */}
      {hud.state === 'TITLE' && (
        <div className="absolute inset-0 z-20">
          <TitleScreen
            mode={selectedMode}
            drillFocus={drillFocus}
            records={records}
            onSelectMode={handleSelectMode}
            onSelectDrillFocus={setDrillFocus}
            onStart={handleStart}
            onOpenShop={() => setShopOpen(true)}
            onToggleMute={handleToggleMute}
          />
        </div>
      )}

      {/* Low-Occlusion Perimeter HUD during Gameplay */}
      {isPlayingOrPaused && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
          {/* Top HUD Row */}
          <div className="flex items-start justify-between px-5 pt-4 sm:px-7">
            {/* Top-left: Lives / Progress & Mode Telemetry */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3 text-[#fbf6ec] drop-shadow-[0_2px_4px_rgba(20,35,52,0.75)]">
                {(hud.mode === 'defense' || hud.mode === 'letters') && (
                  <div className="flex items-center gap-1.5" aria-label={`護盾 ${hud.lives} / ${hud.maxLives}`}>
                    {Array.from({ length: hud.maxLives }).map((_, i) => (
                      <Shield
                        key={i}
                        className="h-5 w-5 transition-opacity duration-150"
                        fill={i < hud.lives ? '#d44936' : 'rgba(251,246,236,0.18)'}
                        stroke={i < hud.lives ? '#fbf6ec' : 'rgba(251,246,236,0.4)'}
                        strokeWidth={1.8}
                      />
                    ))}
                  </div>
                )}

                {hud.mode === 'sprint' && (
                  <span className="font-mono text-2xl font-bold tabular-nums tracking-tight text-[#ffd369]">
                    {hud.timeRemaining}s
                  </span>
                )}

                {hud.mode === 'drill' && (
                  <span className="font-mono text-xl font-bold tabular-nums text-[#fbf6ec]">
                    {hud.wordsCleared} / {hud.drillTarget}
                  </span>
                )}

                <span aria-hidden="true" className="text-[#fbf6ec]/50">
                  ·
                </span>
                <span className="text-sm font-semibold tabular-nums">
                  {hud.mode === 'letters'
                    ? `主關卡 第 ${hud.wave} 波`
                    : hud.mode === 'defense'
                      ? `挑戰 第 ${hud.wave} 波`
                      : hud.mode === 'sprint'
                        ? '衝刺'
                        : '練習'}
                </span>
              </div>

              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#fbf6ec]/92 drop-shadow-[0_1px_3px_rgba(20,35,52,0.85)] tabular-nums">
                <span>{hud.wpm} WPM</span>
                <span aria-hidden="true" className="text-[#fbf6ec]/50">
                  ·
                </span>
                <span>{hud.accuracy}% 正確</span>
                {hud.combo >= 3 && (
                  <>
                    <span aria-hidden="true" className="text-[#fbf6ec]/50">
                      ·
                    </span>
                    <span className="text-[#ffd369]">{hud.combo} 連擊</span>
                  </>
                )}
              </div>
            </div>

            {/* Top-right: Score & Utility Icon Controls */}
            <div className="flex items-start gap-4">
              <div className="text-right drop-shadow-[0_2px_4px_rgba(20,35,52,0.75)]">
                <div className="font-mono text-2xl font-bold leading-none tabular-nums text-[#fbf6ec]">
                  {hud.score.toLocaleString()}
                </div>
                {(hud.mode === 'defense' || hud.mode === 'letters') && (
                  <div className="mt-1 flex items-center justify-end gap-1.5 text-[11px] font-semibold tabular-nums text-[#ffe69a]">
                    {hud.stampCharge >= 100 ? (
                      <button
                        type="button"
                        onClick={() => engineRef.current?.triggerStampWave()}
                        className="pointer-events-auto flex items-center gap-1 rounded px-1.5 py-0.5 text-[#142334] bg-[#ffd369] font-bold hover:bg-[#ffe190] transition-colors cursor-pointer"
                      >
                        <Zap className="h-3.5 w-3.5" fill="#142334" />
                        <span>SPACE 郵戳就緒</span>
                      </button>
                    ) : (
                      <>
                        <Zap className="h-3.5 w-3.5" fill="none" />
                        <span>震波 {hud.stampCharge}%</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleKeyGuide}
                  aria-label={hud.showKeyGuide ? '隱藏指法鍵盤' : '顯示指法鍵盤'}
                  title="切換指法鍵盤"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd369] ${
                    hud.showKeyGuide
                      ? 'border-[#ffd369] bg-[#142334]/85 text-[#ffd369]'
                      : 'border-[#fbf6ec]/28 bg-[#142334]/45 text-[#fbf6ec] hover:bg-[#142334]/75'
                  }`}
                >
                  <Keyboard className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={hud.muted ? '開啟音效' : '關閉音效'}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#fbf6ec]/28 bg-[#142334]/45 text-[#fbf6ec] transition-colors hover:bg-[#142334]/75 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd369]"
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  aria-label="暫停遊戲"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#fbf6ec]/28 bg-[#142334]/45 text-[#fbf6ec] transition-colors hover:bg-[#142334]/75 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd369]"
                >
                  <Pause className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Center Wave Banner */}
          {hud.waveBanner && hud.state === 'PLAYING' && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 text-center animate-toast-fade">
              <div className="font-display text-xl sm:text-2xl font-bold tracking-wider text-[#fbf6ec] drop-shadow-[0_2px_8px_rgba(20,35,52,0.8)]">
                {hud.waveBanner}
              </div>
            </div>
          )}

          {/* Chinese IME Friendly Reminder */}
          {hud.imeWarning && hud.state === 'PLAYING' && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 animate-toast-fade">
              <div className="whitespace-nowrap rounded-lg border border-[#142334] bg-[#ffd369] px-4 py-1.5 text-xs font-bold text-[#142334] shadow-md">
                偵測到中文輸入法 · 建議按 Shift 切換為英文輸入 (EN)
              </div>
            </div>
          )}

          {/* Bottom Row: Compact Owned Auto-Skill Toggles + Optional Key Guide */}
          <div className="mt-auto flex flex-col">
            {ownedSkills.length > 0 && hud.state === 'PLAYING' && (
              <div className="pointer-events-auto flex items-center gap-2 px-5 pb-2.5">
                {ownedSkills.map((sk) => {
                  const def = SKILL_CATALOG[sk.id];
                  const isActive = sk.activeRemaining > 0.05;
                  const onCd = sk.cooldownRemaining > 0.1;
                  const statusText = !sk.auto
                    ? '關'
                    : isActive
                      ? `${sk.activeRemaining.toFixed(1)}s`
                      : onCd
                        ? `${Math.ceil(sk.cooldownRemaining)}s`
                        : 'Auto';
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => handleToggleSkillAuto(sk.id)}
                      title={`點擊切換 ${def.name} 自動施放`}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                        !sk.auto
                          ? 'border-[#fbf6ec]/22 bg-[#142334]/50 text-[#fbf6ec]/50'
                          : isActive
                            ? 'border-[#ffd369] bg-[#142334]/90 text-[#ffd369]'
                            : onCd
                              ? 'border-[#fbf6ec]/28 bg-[#142334]/65 text-[#fbf6ec]/80'
                              : 'border-[#fbf6ec]/45 bg-[#142334]/75 text-[#fbf6ec]'
                      }`}
                    >
                      <HudSkillIcon id={sk.id} className="h-3.5 w-3.5" />
                      <span>{def.shortName}</span>
                      <span className="font-mono text-[11px] opacity-85">{statusText}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {showGuide && <KeyGuideBar nextChar={hud.nextChar} />}
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.state === 'PAUSED' && !shopOpen && (
        <PauseModal
          onResume={() => engineRef.current?.togglePause()}
          onRestart={handleStart}
          onOpenShop={() => setShopOpen(true)}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Summary / Game Over Modal */}
      {(hud.state === 'GAME_OVER' || hud.state === 'COMPLETE') && summary && !shopOpen && (
        <SummaryModal
          summary={summary}
          onRestart={handleStart}
          onOpenShop={() => setShopOpen(true)}
          onDrillWeakKeys={handleDrillWeakKeys}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Shop Modal (accessible from Title, Pause, and Summary) */}
      {shopOpen && (
        <ShopModal
          records={records}
          onClose={() => setShopOpen(false)}
          onBuyOrUpgradeSkill={handleBuyOrUpgradeSkill}
          onToggleSkillAuto={handleToggleSkillAuto}
          onBuySkin={handleBuySkin}
          onEquipSkin={handleEquipSkin}
        />
      )}
    </div>
  );
}
