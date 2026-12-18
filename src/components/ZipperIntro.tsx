import React, { useRef, useState } from 'react';
import { computeZipperGeometry } from '../utils/scrollMath';

interface ZipperIntroProps {
  /** Normalized progress 0 (closed) to 1 (fully open & offscreen) */
  progress: number;
  /** Allows user to physically drag the zipper pull downward to scrub scroll */
  onScrubProgress: (nextProgress: number) => void;
}

/**
 * Generates evenly spaced metallic yellow & navy zipper tooth ticks along a line segment
 * from (x1, y1) to (x2, y2) in SVG 0..1000 viewBox coordinates.
 */
function buildZipperTeeth(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  side: 'left' | 'right',
  step = 18
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return [];

  const count = Math.floor(len / step);
  const ux = dx / len;
  const uy = dy / len;
  // Normal pointing slightly into the opening
  const nx = side === 'left' ? uy : -uy;
  const ny = side === 'left' ? -ux : ux;

  const teeth: Array<{ x: number; y: number; angle: number; isYellow: boolean }> = [];
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  for (let i = 0; i <= count; i++) {
    const t = i / Math.max(1, count);
    const px = x1 + dx * t + nx * 3.5;
    const py = y1 + dy * t + ny * 3.5;
    teeth.push({
      x: px,
      y: py,
      angle: angleDeg,
      isYellow: i % 2 === 0,
    });
  }
  return teeth;
}

export const ZipperIntro: React.FC<ZipperIntroProps> = ({ progress, onScrubProgress }) => {
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ y: number; initialProgress: number }>({ y: 0, initialProgress: 0 });
  const geom = computeZipperGeometry(progress);

  if (geom.isFullyOpen) {
    return null;
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { y: e.clientY, initialProgress: progress };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    const deltaY = e.clientY - dragStartRef.current.y;
    const vh = Math.max(400, window.innerHeight * 0.85);
    const next = Math.min(1, Math.max(0, dragStartRef.current.initialProgress + deltaY / vh));
    onScrubProgress(next);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  // Convert percentage geometry to SVG 1000x1000 space
  const lxTop = geom.leftTopXPercent * 10;
  const rxTop = geom.rightTopXPercent * 10;
  const pullY = Math.min(1000, Math.max(0, geom.pullYPercent * 10));
  const lxBot = geom.leftBottomXPercent * 10;
  const rxBot = geom.rightBottomXPercent * 10;
  const phaseB = progress > 0.72;

  const leftOpenTeeth = phaseB
    ? buildZipperTeeth(lxTop, 0, lxBot, 1000, 'left', 20)
    : buildZipperTeeth(lxTop, 0, 500, pullY, 'left', 20);
  const rightOpenTeeth = phaseB
    ? buildZipperTeeth(rxTop, 0, rxBot, 1000, 'right', 20)
    : buildZipperTeeth(rxTop, 0, 500, pullY, 'right', 20);
  const closedTeeth = !phaseB
    ? buildZipperTeeth(500, pullY, 500, 1000, 'left', 16)
    : [];

  // Logo slides smoothly outward with left navy panel
  const logoShiftX = -Math.pow(progress, 1.15) * 44;
  const logoOpacity = Math.max(0, 1 - progress * 1.65);

  return (
    <div
      data-testid="zipper-intro"
      data-progress={progress.toFixed(2)}
      className="fixed inset-0 z-50 pointer-events-none select-none overflow-hidden"
    >
      {/* Left deep-navy fabric flap */}
      <div
        className="absolute inset-0 bg-[#000540]"
        style={{ clipPath: geom.leftPolygon }}
      >
        {/* Subtle vertical fabric weave sheen */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 6px)',
          }}
        />
        {/* Yellow brush-script "Puddle" logo with crisp white outline left of center */}
        <div
          className="absolute left-[4vw] sm:left-[14vw] top-[42%] max-w-[43vw] sm:max-w-none -translate-y-1/2"
          style={{
            transform: `translate3d(${logoShiftX}vw, -50%, 0) rotate(-6deg)`,
            opacity: logoOpacity,
          }}
        >
          <span className="block font-script text-[42px] sm:text-[102px] md:text-[128px] leading-none text-[#FFD90F] puddle-logo-stroke">
            Puddle
          </span>
          <span className="mt-2 block font-mono text-[9px] sm:text-xs font-bold tracking-[0.14em] sm:tracking-[0.22em] uppercase text-[#fdfcf5]/80">
            DROP 07 · UNZIP
          </span>
        </div>
      </div>

      {/* Right deep-navy fabric flap */}
      <div
        className="absolute inset-0 bg-[#000540]"
        style={{ clipPath: geom.rightPolygon }}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 6px)',
          }}
        />
        <div
          className="absolute right-[8vw] sm:right-[15vw] top-[48%] -translate-y-1/2 text-right hidden md:block"
          style={{
            transform: `translate3d(${-logoShiftX}vw, -50%, 0)`,
            opacity: logoOpacity,
          }}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#FFD90F]">
            EIGHT PIECES · 300 OF EACH
          </p>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[#fdfcf5]/70">
            LOUD RAINWEAR FOR QUIET PEOPLE
          </p>
        </div>
      </div>

      {/* SVG metallic yellow-and-navy zipper tape & interlocking teeth */}
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {/* Left & Right yellow zipper cloth tape edges */}
        {!phaseB ? (
          <>
            <line
              x1={lxTop}
              y1={0}
              x2={500}
              y2={pullY}
              stroke="#FFD90F"
              strokeWidth="12"
              strokeLinecap="square"
            />
            <line
              x1={rxTop}
              y1={0}
              x2={500}
              y2={pullY}
              stroke="#FFD90F"
              strokeWidth="12"
              strokeLinecap="square"
            />
            <line
              x1={500}
              y1={pullY}
              x2={500}
              y2={1000}
              stroke="#0a0a4a"
              strokeWidth="18"
            />
            <line
              x1={500}
              y1={pullY}
              x2={500}
              y2={1000}
              stroke="#FFD90F"
              strokeWidth="10"
              strokeDasharray="10 10"
            />
          </>
        ) : (
          <>
            <line x1={lxTop} y1={0} x2={lxBot} y2={1000} stroke="#FFD90F" strokeWidth="12" />
            <line x1={rxTop} y1={0} x2={rxBot} y2={1000} stroke="#FFD90F" strokeWidth="12" />
          </>
        )}

        {/* Alternating yellow and navy metallic teeth dashes along left opening edge */}
        {leftOpenTeeth.map((t, i) => (
          <rect
            key={`l-${i}`}
            x={t.x - 5}
            y={t.y - 4}
            width="10"
            height="8"
            rx="1.5"
            fill={t.isYellow ? '#FFD90F' : '#000540'}
            stroke="#000540"
            strokeWidth="1.2"
            transform={`rotate(${t.angle} ${t.x} ${t.y})`}
          />
        ))}

        {/* Alternating yellow and navy metallic teeth dashes along right opening edge */}
        {rightOpenTeeth.map((t, i) => (
          <rect
            key={`r-${i}`}
            x={t.x - 5}
            y={t.y - 4}
            width="10"
            height="8"
            rx="1.5"
            fill={t.isYellow ? '#FFD90F' : '#000540'}
            stroke="#000540"
            strokeWidth="1.2"
            transform={`rotate(${t.angle} ${t.x} ${t.y})`}
          />
        ))}

        {/* Interlocked lower closed zipper teeth */}
        {closedTeeth.map((t, i) => (
          <rect
            key={`c-${i}`}
            x={491 + (i % 2 === 0 ? -3 : 3)}
            y={t.y - 3.5}
            width="18"
            height="7"
            rx="1.5"
            fill={i % 2 === 0 ? '#FFD90F' : '#0a0a4a'}
            stroke="#000540"
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Tactile draggable yellow metal zipper pull */}
      {!phaseB && (
        <button
          type="button"
          data-interactive="true"
          data-testid="zipper-pull"
          aria-label="Drag down or click to unzip Puddle storefront"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onClick={() => {
            if (!dragging) {
              onScrubProgress(1);
            }
          }}
          style={{
            top: `${Math.min(94, geom.pullYPercent)}%`,
          }}
          className="pointer-events-auto absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFD90F]"
        >
          {/* Slider body */}
          <span className="flex h-11 w-9 items-center justify-center rounded-t-md rounded-b-sm border-[2.5px] border-[#000540] bg-[#FFD90F] shadow-[0_6px_0_#000540]">
            <span className="h-5 w-3 rounded-xs border-2 border-[#000540] bg-[#e5bc00]" />
          </span>
          {/* Hinged hanging pull tab */}
          <span
            className={`-mt-1 flex h-16 w-8 flex-col items-center justify-between rounded-b-xl border-[2.5px] border-[#000540] bg-[#FFD90F] py-2 shadow-[0_6px_0_#000540] transition-transform duration-150 ${
              dragging ? 'scale-105' : 'hover:translate-y-0.5'
            }`}
          >
            <span className="h-2.5 w-4 rounded-full border-2 border-[#000540] bg-[#000540]" />
            <span className="font-display text-sm leading-none text-[#000540]">P</span>
            <span className="h-1.5 w-3.5 rounded-full bg-[#000540]/30" />
          </span>
          {progress < 0.08 && (
            <span className="mt-3 bg-[#FFD90F] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#000540] border border-[#000540] brutal-shadow-sm whitespace-nowrap">
              PULL DOWN ↓
            </span>
          )}
        </button>
      )}
    </div>
  );
};
