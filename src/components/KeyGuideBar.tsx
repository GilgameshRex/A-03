import { FINGER_ACCENT, FINGER_LABELS, KEY_TO_FINGER, KEYBOARD_ROWS } from '../game/words';

interface KeyGuideBarProps {
  nextChar: string | null;
}

export function KeyGuideBar({ nextChar }: KeyGuideBarProps) {
  const upper = nextChar?.toUpperCase() ?? null;
  const fingerCode = upper ? KEY_TO_FINGER[upper] : null;
  const fingerLabel = fingerCode ? FINGER_LABELS[fingerCode] : null;
  const fingerColor = fingerCode ? FINGER_ACCENT[fingerCode] : '#d44936';

  return (
    <div className="pointer-events-none flex w-full flex-col items-center pb-2.5 px-3">
      <div className="flex items-center gap-3 rounded-xl border border-[#142334]/22 bg-[#fbf6ec]/92 px-3.5 py-2 shadow-sm">
        {/* Compact visual rows */}
        <div className="flex flex-col items-center gap-1">
          {KEYBOARD_ROWS.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className="flex items-center gap-1"
              style={{
                transform: rowIdx === 1 ? 'translateX(6px)' : rowIdx === 2 ? 'translateX(14px)' : undefined,
              }}
            >
              {row.map((key) => {
                const isTarget = upper === key;
                const code = KEY_TO_FINGER[key];
                const isHomeDot = key === 'F' || key === 'J';
                return (
                  <div
                    key={key}
                    className="relative flex h-[22px] w-[26px] items-center justify-center rounded-[5px] font-mono text-[11px] font-bold transition-transform duration-100"
                    style={{
                      backgroundColor: isTarget ? FINGER_ACCENT[code] : '#efe5d1',
                      color: isTarget ? '#fbf6ec' : '#142334',
                      border: isTarget ? '1.5px solid #142334' : '1px solid rgba(20,35,52,0.18)',
                      transform: isTarget ? 'translateY(-2px) scale(1.08)' : undefined,
                    }}
                  >
                    {key}
                    {isHomeDot && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-[2px] h-[1.5px] w-2 rounded-full"
                        style={{ backgroundColor: isTarget ? '#fbf6ec' : 'rgba(20,35,52,0.4)' }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Finger readout beside mini keyboard */}
        <div className="hidden sm:flex min-w-[78px] flex-col items-center justify-center border-l border-[#142334]/12 pl-3">
          {upper && fingerLabel ? (
            <>
              <span
                className="font-mono text-2xl font-bold leading-none"
                style={{ color: fingerColor }}
              >
                {upper}
              </span>
              <span className="mt-1 text-[11px] font-semibold text-[#142334]/75">
                {fingerLabel}
              </span>
            </>
          ) : (
            <span className="text-[11px] font-medium text-[#142334]/50">等待目標</span>
          )}
        </div>
      </div>
    </div>
  );
}
