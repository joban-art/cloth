import React from 'react';
import { MANIFESTO_TOKENS, PRODUCTS, type Product } from '../data/products';
import { computeRevealedWordCount, computeStockTicks } from '../utils/scrollMath';

interface ManifestoSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  stockRef: React.RefObject<HTMLDivElement | null>;
  manifestoProgress: number;
  stockProgress: number;
  onSelectProduct: (product: Product) => void;
}

const TICK_COUNT = 42;

export const ManifestoSection: React.FC<ManifestoSectionProps> = ({
  sectionRef,
  stockRef,
  manifestoProgress,
  stockProgress,
  onSelectProduct,
}) => {
  const revealedCount = computeRevealedWordCount(MANIFESTO_TOKENS.length, manifestoProgress);

  return (
    <section
      id="cloth"
      ref={sectionRef}
      data-testid="manifesto-section"
      className="relative z-30 bg-[#fdfcf5] text-[#000540]"
    >
      {/* Wavy blue-and-white checker / dashed raincoat-hem border peeling up from the blue rail */}
      <div className="relative -mt-12 h-14 w-full overflow-hidden" aria-hidden="true">
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="h-full w-full block"
        >
          {/* Wavy cream hem silhouette */}
          <path
            d="M0,36 Q60,8 120,36 T240,36 T360,36 T480,36 T600,36 T720,36 T840,36 T960,36 T1080,36 T1200,36 T1320,36 T1440,36 L1440,72 L0,72 Z"
            fill="#fdfcf5"
          />
          {/* Blue-and-white raincoat hem stitched dash line */}
          <path
            d="M0,36 Q60,8 120,36 T240,36 T360,36 T480,36 T600,36 T720,36 T840,36 T960,36 T1080,36 T1200,36 T1320,36 T1440,36"
            fill="none"
            stroke="#1a8fe3"
            strokeWidth="8"
            strokeDasharray="16 14"
          />
          <path
            d="M0,45 Q60,17 120,45 T240,45 T360,45 T480,45 T600,45 T720,45 T840,45 T960,45 T1080,45 T1200,45 T1320,45 T1440,45"
            fill="none"
            stroke="#000540"
            strokeWidth="3"
            strokeDasharray="10 10"
          />
        </svg>
      </div>

      <div className="mx-auto max-w-[1280px] px-5 pb-24 pt-12 sm:px-10 sm:pt-20">
        {/* Mono section kicker */}
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#000540]/75">
          01 THE QUIET MANIFESTO
        </p>

        {/* Massive scroll-scrubbed 4-line condensed statement with inline umbrella & boot badges */}
        <div
          aria-label="We make loud coats for quiet people. The ones who stand at the back, say little, and let a raincoat do the shouting."
          className="mt-8 sm:mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-5 sm:gap-y-3 font-display text-[44px] sm:text-[74px] md:text-[92px] leading-[0.94] tracking-[-0.01em] uppercase"
        >
          {MANIFESTO_TOKENS.map((token, idx) => {
            const isRevealed = idx < revealedCount;

            if (token.kind === 'umbrella') {
              return (
                <span
                  key={`tok-${idx}`}
                  aria-hidden="true"
                  className={`inline-flex h-11 w-11 sm:h-16 sm:w-16 md:h-20 md:w-20 items-center justify-center rounded-full border-2 border-[#000540] transition-all duration-300 ${
                    isRevealed
                      ? 'bg-[#1a8fe3] scale-100 opacity-100 shadow-[4px_4px_0px_#000540]'
                      : 'bg-[#e6e6e0] scale-90 opacity-45'
                  }`}
                >
                  <svg className="h-7 w-7 sm:h-10 sm:w-10" viewBox="0 0 40 40" fill="none">
                    <path
                      d="M6 21C6 12.8 12.3 7 20 7C27.7 7 34 12.8 34 21H6Z"
                      fill="#FFD90F"
                      stroke="#000540"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M20 7V30C20 32.5 22 34 24 34C25.7 34 27 32.7 27 31"
                      stroke="#000540"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              );
            }

            if (token.kind === 'boot') {
              return (
                <span
                  key={`tok-${idx}`}
                  aria-hidden="true"
                  className={`inline-flex h-11 w-11 sm:h-16 sm:w-16 md:h-20 md:w-20 items-center justify-center rounded-xl border-2 border-[#000540] transition-all duration-300 ${
                    isRevealed
                      ? 'bg-[#FFD90F] scale-100 opacity-100 shadow-[4px_4px_0px_#000540] -rotate-3'
                      : 'bg-[#e6e6e0] scale-90 opacity-45'
                  }`}
                >
                  <svg className="h-7 w-7 sm:h-10 sm:w-10" viewBox="0 0 40 40" fill="none">
                    <path
                      d="M12 8H24V22L31 24.5C32.5 25 33.5 26.4 33.5 28V31H10V8H12Z"
                      fill="#1a8fe3"
                      stroke="#000540"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path d="M10 27H33.5" stroke="#000540" strokeWidth="2.4" />
                    <path d="M12 13H24" stroke="#FFD90F" strokeWidth="2.2" />
                  </svg>
                </span>
              );
            }

            if (token.kind === 'script') {
              return (
                <span
                  key={`tok-${idx}`}
                  className={`font-script normal-case text-[52px] sm:text-[86px] md:text-[106px] leading-[0.8] -rotate-3 px-1 transition-colors duration-300 ${
                    isRevealed
                      ? 'text-[#FFD90F] drop-shadow-[3px_3px_0px_#000540]'
                      : 'text-[#dcdcd5]'
                  }`}
                >
                  {token.text}
                </span>
              );
            }

            if (token.kind === 'blue') {
              return (
                <span
                  key={`tok-${idx}`}
                  className={`transition-colors duration-300 ${
                    isRevealed ? 'text-[#1a8fe3]' : 'text-[#dcdcd5]'
                  }`}
                >
                  {token.text}
                </span>
              );
            }

            return (
              <span
                key={`tok-${idx}`}
                className={`transition-colors duration-300 ${
                  isRevealed ? 'text-[#000540]' : 'text-[#dcdcd5]'
                }`}
              >
                {token.text}
              </span>
            );
          })}
        </div>

        {/* Sub-header: EVERY DROP IS one COAT. + editorial note */}
        <div className="mt-20 sm:mt-28 grid grid-cols-1 items-end gap-6 border-t-2 border-[#000540] pt-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <h2 className="font-display text-[40px] sm:text-[62px] leading-[0.9] uppercase text-[#000540]">
              EVERY DROP IS{' '}
              <span className="font-script normal-case text-[52px] sm:text-[78px] text-[#FFD90F] drop-shadow-[2.5px_2.5px_0px_#000540] inline-block -rotate-3 px-1">
                one
              </span>{' '}
              COAT.
            </h2>
          </div>
          <div className="md:col-span-5 md:text-right">
            <p className="font-mono text-xs sm:text-[13px] leading-relaxed text-[#000540]/85 md:ml-auto md:max-w-sm">
              Eight pieces, three-hundred each, drawn to scale. Nothing gets made twice.
            </p>
          </div>
        </div>

        {/* Stock Gauge Table (8 rows with scroll-scrubbed vertical tick marks) */}
        <div
          ref={stockRef}
          data-testid="stock-gauge-table"
          className="mt-10 border-2 border-[#000540] bg-[#ffffff] brutal-shadow"
        >
          {/* Legend header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#000540] bg-[#fdfcf5] px-4 py-3 sm:px-6">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#000540]">
              DROP 07 LIVE STOCK GAUGE · 2,400 TOTAL UNITS
            </span>
            <div className="flex items-center gap-5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#000540]">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 bg-[#000540]" aria-hidden="true" />
                SOLD
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 bg-[#cfe9f8] border border-[#1a8fe3]" aria-hidden="true" />
                STILL ON THE RAIL
              </span>
            </div>
          </div>

          {/* 8 garment stock rows */}
          <div className="divide-y divide-[#000540]/15">
            {PRODUCTS.map((product, rowIdx) => {
              // Stagger row fill slightly across scroll
              const rowProgress = Math.min(1, Math.max(0, stockProgress * 1.35 - rowIdx * 0.05));
              const { currentFilledTicks, remainingUnits } = computeStockTicks(
                product.soldUnits,
                product.totalUnits,
                TICK_COUNT,
                rowProgress
              );

              return (
                <button
                  key={product.id}
                  type="button"
                  data-interactive="true"
                  onClick={() => onSelectProduct(product)}
                  className="group flex w-full flex-col gap-2 px-4 py-3.5 text-left transition-colors hover:bg-[#cfe9f8]/35 sm:flex-row sm:items-center sm:gap-6 sm:px-6"
                >
                  {/* Number + Garment Name */}
                  <div className="flex w-full items-center justify-between sm:w-[250px] sm:shrink-0">
                    <span className="flex items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#000540] group-hover:text-[#1a8fe3]">
                      <span className="text-[#1a8fe3] tabular-nums">{product.number}</span>
                      <span>{product.name}</span>
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#000540]/65 tabular-nums sm:hidden">
                      {remainingUnits} LEFT
                    </span>
                  </div>

                  {/* Row of 42 thin vertical tick marks filling navy -> sky blue */}
                  <div
                    className="flex flex-1 items-center justify-between gap-[3px] h-5"
                    aria-label={`${product.soldUnits} of ${product.totalUnits} sold`}
                  >
                    {Array.from({ length: TICK_COUNT }).map((_, tickIdx) => {
                      const filled = tickIdx < currentFilledTicks;
                      // Smooth gradient shift from deep navy on left to sky blue near the frontier
                      const isFrontier = filled && tickIdx >= Math.max(0, currentFilledTicks - 6);
                      return (
                        <span
                          key={tickIdx}
                          className={`block h-full w-[2.5px] sm:w-[3px] transition-colors duration-200 ${
                            filled
                              ? isFrontier
                                ? 'bg-[#1a8fe3]'
                                : 'bg-[#000540]'
                              : 'bg-[#cfe9f8]'
                          }`}
                        />
                      );
                    })}
                  </div>

                  {/* Tabular Remaining / Total */}
                  <div className="hidden w-[115px] shrink-0 text-right font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#000540] tabular-nums sm:block">
                    <span>{product.soldUnits}</span>
                    <span className="text-[#000540]/45">/{product.totalUnits}</span>
                    <span className="ml-2 text-[#1a8fe3]">({remainingUnits})</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Slightly tilted navy measuring-tape ruler band wiping into Section 4 Lookbook */}
      <div className="relative z-20 -mb-8 overflow-hidden py-4">
        <div className="-mx-6 -rotate-1 border-y-2 border-[#000540] bg-[#000540] text-[#fdfcf5] shadow-[0_8px_0_rgba(0,5,64,0.2)]">
          {/* Top ruler millimeter hash marks */}
          <div
            className="h-3 w-full opacity-90"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #FFD90F 0px, #FFD90F 2px, transparent 2px, transparent 14px)',
            }}
          />
          <div className="flex items-center justify-around gap-8 overflow-hidden whitespace-nowrap px-6 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.22em]">
            <span className="text-[#FFD90F]">SIZE EM</span>
            <span aria-hidden="true">·</span>
            <span>DROP 07</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#cfe9f8]">QUIET PEOPLE</span>
            <span aria-hidden="true">·</span>
            <span>RUN ONE</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden text-[#FFD90F] sm:inline">300 OF EACH</span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">SEAM SEALED IN PORTO</span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="hidden text-[#cfe9f8] lg:inline">NO RESTOCKS</span>
          </div>
          {/* Bottom ruler centimeter hash marks */}
          <div
            className="h-2.5 w-full opacity-60"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #fdfcf5 0px, #fdfcf5 1.5px, transparent 1.5px, transparent 24px)',
            }}
          />
        </div>
      </div>
    </section>
  );
};
