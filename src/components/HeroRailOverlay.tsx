import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PRODUCTS, type Product } from '../data/products';
import type { HoverPayload } from '../scene/PuddleScene';

interface HeroRailOverlayProps {
  visible: boolean;
  isDetailOpen: boolean;
  heroProgress: number;
  centeredIndex: number;
  hovered: HoverPayload | null;
  onSelectProduct: (product: Product) => void;
  onNudgeRail: (direction: 'prev' | 'next') => void;
  onJumpToGarment: (index: number) => void;
}

const CHIPS = [
  { label: 'DROP 07', active: true },
  { label: 'EIGHT PIECES', active: false },
  { label: '300 OF EACH', active: false },
  { label: 'NO RESTOCKS', active: false },
];

export const HeroRailOverlay: React.FC<HeroRailOverlayProps> = ({
  visible,
  isDetailOpen,
  heroProgress,
  centeredIndex,
  hovered,
  onSelectProduct,
  onNudgeRail,
  onJumpToGarment,
}) => {
  if (!visible) return null;

  const railEntered = heroProgress > 0.14;
  const activeProduct = PRODUCTS[centeredIndex] ?? PRODUCTS[0];

  return (
    <div
      className={`fixed inset-0 z-20 pointer-events-none transition-opacity duration-500 ${
        isDetailOpen ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Top-left Hero Headline + Brush Script + Drop 07 Chips */}
      <div className="mx-auto max-w-[1440px] px-5 pt-16 sm:px-10 sm:pt-16">
        <div className="max-w-lg">
          <h1 className="font-display text-[48px] sm:text-[66px] md:text-[76px] leading-[0.86] tracking-[-0.015em] uppercase text-[#000540] select-none">
            LOUD
            <br />
            RAINWEAR
          </h1>
          <p className="font-script -mt-2 sm:-mt-3 ml-2 sm:ml-3 inline-block -rotate-3 text-[28px] sm:text-[42px] md:text-[48px] leading-none text-[#FFD90F] drop-shadow-[2.5px_2.5px_0px_#000540]">
            for quiet people.
          </p>

          {/* Brand-specified navy chips + yellow active DROP 07 chip */}
          <div className="mt-3 sm:mt-3.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {CHIPS.map((chip) => (
              <span
                key={chip.label}
                className={`px-2.5 py-1 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] whitespace-nowrap border-[1.5px] border-[#000540] ${
                  chip.active
                    ? 'bg-[#FFD90F] text-[#000540]'
                    : 'bg-[#000540] text-[#fdfcf5]'
                }`}
              >
                {chip.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Hover garment floating navy label with yellow square ("■ BUTTER CAPE", "■ STRIPE RAIN JACKET") */}
      {hovered && !isDetailOpen && (
        <div
          style={{
            transform: `translate3d(${Math.min(hovered.screenX + 18, window.innerWidth - 240)}px, ${Math.max(hovered.screenY - 24, 90)}px, 0)`,
          }}
          className="fixed left-0 top-0 z-30 pointer-events-none flex items-center gap-2 border-2 border-[#FFD90F] bg-[#000540] px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#fdfcf5] shadow-[4px_4px_0px_rgba(0,5,64,0.45)] whitespace-nowrap"
        >
          <span className="inline-block h-2.5 w-2.5 shrink-0 bg-[#FFD90F]" aria-hidden="true" />
          <span>{hovered.product.name}</span>
          <span className="text-[#FFD90F] tabular-nums">${hovered.product.price}</span>
        </div>
      )}

      {/* Bottom compact rail carousel bar — keeps 3D viewport unobstructed while giving accessible garment clicks */}
      <div className="fixed inset-x-0 bottom-5 z-20 px-4 sm:px-8 pointer-events-none">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          {/* Current centered piece quick-inspect bar */}
          <div className="pointer-events-auto flex items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => onNudgeRail('prev')}
              data-interactive="true"
              aria-label="Slide rail left"
              className="flex h-10 w-10 items-center justify-center border-2 border-[#000540] bg-[#fdfcf5] text-[#000540] brutal-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#FFD90F]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => onSelectProduct(activeProduct)}
              data-interactive="true"
              data-testid="inspect-active-garment"
              className="flex h-10 items-center gap-2.5 border-2 border-[#000540] bg-[#000540] px-4 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#fdfcf5] shadow-[4px_4px_0px_#FFD90F] transition-transform hover:-translate-y-0.5 whitespace-nowrap"
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 border border-[#fdfcf5]/50"
                style={{ backgroundColor: activeProduct.swatchColor }}
                aria-hidden="true"
              />
              <span>
                {activeProduct.number} {activeProduct.name}
              </span>
              <span className="text-[#FFD90F] tabular-nums">${activeProduct.price}</span>
              <span className="hidden sm:inline text-[#cfe9f8]">→ INSPECT</span>
            </button>

            <button
              type="button"
              onClick={() => onNudgeRail('next')}
              data-interactive="true"
              aria-label="Slide rail right"
              className="flex h-10 w-10 items-center justify-center border-2 border-[#000540] bg-[#fdfcf5] text-[#000540] brutal-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#FFD90F]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* 8-piece accessible rail strip (compact numeric swatches) */}
          <div
            className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
            role="list"
            aria-label="Drop 07 eight rainwear pieces"
          >
            {PRODUCTS.map((item, idx) => {
              const isCurrent = railEntered && idx === centeredIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-interactive="true"
                  onClick={() => {
                    onJumpToGarment(idx);
                    onSelectProduct(item);
                  }}
                  aria-label={`Inspect ${item.number} ${item.name}, $${item.price}`}
                  className={`flex h-9 items-center gap-1.5 border-[1.5px] border-[#000540] px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] transition-transform hover:-translate-y-0.5 whitespace-nowrap ${
                    isCurrent
                      ? 'bg-[#FFD90F] text-[#000540] shadow-[3px_3px_0px_#000540]'
                      : 'bg-[#fdfcf5] text-[#000540] hover:bg-[#cfe9f8]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 border border-[#000540]"
                    style={{ backgroundColor: item.swatchColor }}
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">{item.number}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Subtle rail interaction hint */}
        <div className="mx-auto mt-1.5 hidden max-w-[1160px] justify-between sm:flex">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#000540]/80">
            {railEntered
              ? 'DRAG RAIL OR SCROLL · CLICK ANY COAT TO INSPECT'
              : 'SCROLL DOWN TO SLIDE THE RAIL INTO VIEW ↓'}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#000540]/80 tabular-nums">
            PIECE {String(centeredIndex + 1).padStart(2, '0')} / 08
          </span>
        </div>
      </div>
    </div>
  );
};
