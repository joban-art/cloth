import React, { useState } from 'react';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { LOOKBOOK_ENTRIES, PRODUCTS, type Product } from '../data/products';

interface LookbookSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  activeLookIndex: number;
  onSelectLookIndex: (idx: number) => void;
  onInspectProduct: (product: Product) => void;
  onOpenSizing: () => void;
  onScrollToRail: () => void;
}

export const LookbookSection: React.FC<LookbookSectionProps> = ({
  sectionRef,
  activeLookIndex,
  onSelectLookIndex,
  onInspectProduct,
  onOpenSizing,
  onScrollToRail,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const activeLook = LOOKBOOK_ENTRIES[activeLookIndex] ?? LOOKBOOK_ENTRIES[0];
  const matchedProduct =
    PRODUCTS.find((p) => p.id === activeLook.productId) ?? PRODUCTS[0];

  return (
    <section
      id="lookbook"
      ref={sectionRef}
      data-testid="lookbook-section"
      data-active-look={activeLook.lookNumber}
      className="relative z-30 transition-colors duration-500"
      style={{ backgroundColor: activeLook.bgColor }}
    >
      {/* Multi-screen scroll runway so scrolling scrubs smoothly through all 4 Lookbook entries */}
      <div className="min-h-[300vh] relative">
        <div className="sticky top-0 flex min-h-screen flex-col justify-between overflow-hidden px-5 pb-8 pt-24 sm:px-10 sm:pt-28">
          {/* Top mono label + interactive look selector */}
          <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-4">
            <p
              className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: activeLook.textColor }}
            >
              02 LOOKBOOK · SHOT IN ONE AFTERNOON
            </p>

            {/* Direct look switcher buttons */}
            <div className="flex items-center gap-2" role="tablist" aria-label="Lookbook slides">
              {LOOKBOOK_ENTRIES.map((look, idx) => {
                const isActive = idx === activeLookIndex;
                return (
                  <button
                    key={look.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-interactive="true"
                    onClick={() => onSelectLookIndex(idx)}
                    className={`h-9 border-2 border-[#000540] px-3 font-mono text-[10px] font-bold uppercase tracking-[0.12em] transition-transform hover:-translate-y-0.5 tabular-nums ${
                      isActive
                        ? 'bg-[#000540] text-[#FFD90F] shadow-[3px_3px_0px_#fdfcf5]'
                        : 'bg-[#fdfcf5] text-[#000540] hover:bg-[#cfe9f8]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center-Right Editorial Portrait + Bottom-Left Neo-Brutalist Cream Card */}
          <div className="mx-auto my-auto grid w-full max-w-[1320px] grid-cols-1 items-end gap-8 py-6 lg:grid-cols-12">
            {/* Bottom-Left Cream Card with Hard Navy Offset Shadow */}
            <div className="order-2 lg:order-1 lg:col-span-5 lg:pb-8">
              <div className="border-2 border-[#000540] bg-[#fdfcf5] p-6 sm:p-8 brutal-shadow-lg">
                <div className="flex items-center justify-between border-b border-[#000540]/15 pb-3">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#000540]">
                    {activeLook.lookNumber} · {activeLook.modelName}, {activeLook.modelAge}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1a8fe3] tabular-nums">
                    {String(activeLookIndex + 1).padStart(2, '0')} / {String(LOOKBOOK_ENTRIES.length).padStart(2, '0')}
                  </span>
                </div>

                <p className="mt-5 font-condensed text-[28px] sm:text-[34px] font-bold leading-[1.08] text-[#000540]">
                  “{activeLook.quote}”
                </p>

                <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.1em] text-[#000540]/70">
                  WEARING SIZE M · DROP 07 LIMITED RUN
                </p>

                <button
                  type="button"
                  data-interactive="true"
                  onClick={() => onInspectProduct(matchedProduct)}
                  className="mt-6 flex w-full items-center justify-between border-2 border-[#000540] bg-[#000540] px-5 py-4 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#fdfcf5] shadow-[4px_4px_0px_#1a8fe3] transition-transform hover:-translate-y-0.5 hover:bg-[#0a0a4a]"
                >
                  <span className="tabular-nums">
                    {activeLook.ctaLabel} ${activeLook.price}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#FFD90F]" />
                </button>
              </div>
            </div>

            {/* Right Editorial Studio Cutout Portrait */}
            <div className="order-1 flex justify-center lg:order-2 lg:col-span-7 lg:justify-end">
              <div className="relative aspect-[3/4] w-full max-w-[460px] sm:max-w-[520px] overflow-hidden border-2 border-[#000540] brutal-shadow-lg bg-[#fdfcf5]">
                {!failedImages[activeLook.id] ? (
                  <img
                    key={activeLook.id}
                    src={activeLook.imagePath}
                    alt={activeLook.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [activeLook.id]: true }))
                    }
                    className="h-full w-full object-cover object-top transition-opacity duration-300"
                  />
                ) : (
                  <div
                    className="flex h-full w-full flex-col items-center justify-center p-8 text-center"
                    style={{ backgroundColor: activeLook.bgColor }}
                  >
                    <span className="font-display text-5xl uppercase text-[#000540]">
                      {activeLook.lookNumber}
                    </span>
                    <span className="mt-2 font-mono text-xs uppercase tracking-[0.14em] text-[#000540]">
                      {activeLook.ctaLabel}
                    </span>
                  </div>
                )}

                {/* Subtle editorial plate index stamp */}
                <div className="absolute bottom-3 right-3 border border-[#000540] bg-[#fdfcf5] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#000540]">
                  PLATE {activeLook.lookNumber}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom scroll progress indicator across looks */}
          <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between pt-2">
            <span
              className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
              style={{ color: activeLook.textColor }}
            >
              SCROLL TO ADVANCE LOOKS ↓
            </span>
            <div className="flex items-center gap-2">
              {LOOKBOOK_ENTRIES.map((l, i) => (
                <span
                  key={l.id}
                  className={`block h-1.5 transition-all duration-300 ${
                    i === activeLookIndex ? 'w-10 bg-[#000540]' : 'w-3 bg-[#000540]/30'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Crisp Puddle Footer */}
      <footer className="border-t-2 border-[#000540] bg-[#000540] px-5 py-12 text-[#fdfcf5] sm:px-10">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-8 sm:flex-row sm:items-end">
          <div>
            <span className="font-script text-5xl text-[#FFD90F]">Puddle</span>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#cfe9f8]">
              LOUD RAINWEAR FOR QUIET PEOPLE · DROP 07 · PORTO & LONDON
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
            <button
              type="button"
              data-interactive="true"
              onClick={onScrollToRail}
              className="flex items-center gap-1.5 border border-[#FFD90F] bg-[#FFD90F] px-4 py-2.5 text-[#000540] transition-transform hover:-translate-y-0.5"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              BACK TO THE RAIL
            </button>
            <button
              type="button"
              data-interactive="true"
              onClick={onOpenSizing}
              className="border border-[#fdfcf5]/40 px-4 py-2.5 text-[#fdfcf5] transition-colors hover:border-[#FFD90F] hover:text-[#FFD90F]"
            >
              SIZING CHART
            </button>
          </div>
        </div>
      </footer>
    </section>
  );
};
