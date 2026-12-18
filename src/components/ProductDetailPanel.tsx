import React from 'react';
import { ArrowRight, RotateCw, X } from 'lucide-react';
import type { GarmentSize, Product } from '../data/products';

interface ProductDetailPanelProps {
  product: Product | null;
  selectedSize: GarmentSize;
  viewSide: 'front' | 'back';
  addedFeedback: boolean;
  onSelectSize: (size: GarmentSize) => void;
  onToggleSide: (side: 'front' | 'back') => void;
  onAddToBag: () => void;
  onOpenStory: () => void;
  onClose: () => void;
}

export const ProductDetailPanel: React.FC<ProductDetailPanelProps> = ({
  product,
  selectedSize,
  viewSide,
  addedFeedback,
  onSelectSize,
  onToggleSide,
  onAddToBag,
  onOpenStory,
  onClose,
}) => {
  if (!product) return null;

  const remaining = product.totalUnits - product.soldUnits;

  return (
    <div
      data-testid="product-detail-panel"
      className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-end md:flex-row md:items-center md:justify-between px-4 pb-5 pt-20 sm:px-8 md:px-12"
    >
      {/* Left/Bottom-left Front / Back Turntable Control underneath the centered 3D coat */}
      <div className="pointer-events-auto order-2 mt-3 flex flex-col items-center md:order-1 md:mt-0 md:self-end md:mb-6 md:ml-[10vw]">
        <div
          className="inline-flex border-2 border-[#000540] bg-[#fdfcf5] brutal-shadow-sm"
          role="group"
          aria-label="Garment rotation view"
        >
          <button
            type="button"
            data-interactive="true"
            onClick={() => onToggleSide('front')}
            className={`px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] transition-colors whitespace-nowrap ${
              viewSide === 'front'
                ? 'bg-[#000540] text-[#fdfcf5]'
                : 'bg-[#fdfcf5] text-[#000540] hover:bg-[#cfe9f8]'
            }`}
          >
            FRONT
          </button>
          <button
            type="button"
            data-interactive="true"
            onClick={() => onToggleSide('back')}
            className={`border-l-2 border-[#000540] px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] transition-colors whitespace-nowrap ${
              viewSide === 'back'
                ? 'bg-[#000540] text-[#fdfcf5]'
                : 'bg-[#fdfcf5] text-[#000540] hover:bg-[#cfe9f8]'
            }`}
          >
            BACK
          </button>
        </div>
        <span className="mt-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#000540]">
          <RotateCw className="h-3 w-3" />
          DRAG TO ROTATE / TAP TO FLIP
        </span>
      </div>

      {/* Right-side crisp white neo-brutalist spec panel */}
      <aside
        aria-label={`${product.name} specifications`}
        className="pointer-events-auto order-1 w-full max-w-[420px] self-center md:order-2 md:self-center border-2 border-[#000540] bg-[#ffffff] p-5 sm:p-7 brutal-shadow-lg max-h-[78vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-[#000540]/15 pb-3">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#000540]">
            NO. {product.number} / {product.category}
          </span>
          <button
            type="button"
            data-interactive="true"
            onClick={onClose}
            aria-label="Close product detail and return to rail"
            className="flex h-8 w-8 items-center justify-center border border-[#000540] bg-[#fdfcf5] text-[#000540] transition-colors hover:bg-[#FFD90F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Title & Sky-Blue Price */}
        <div className="mt-4 flex items-baseline justify-between gap-4">
          <h2 className="font-display text-[48px] sm:text-[62px] leading-[0.88] uppercase text-[#000540]">
            {product.shortTitle}
          </h2>
          <span className="font-display text-[32px] sm:text-[40px] leading-none text-[#1a8fe3] tabular-nums shrink-0">
            ${product.price}
          </span>
        </div>

        <p className="mt-3 font-mono text-[12px] leading-relaxed text-[#000540]/85">
          {product.description}
        </p>

        {/* Square-bullet technical specs */}
        <ul className="mt-4 grid grid-cols-1 gap-1.5 border-y border-[#000540]/15 py-3.5 sm:grid-cols-2">
          {product.specs.map((spec) => (
            <li
              key={spec}
              className="flex items-start gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#000540]"
            >
              <span
                className="mt-1 inline-block h-2 w-2 shrink-0 bg-[#000540]"
                aria-hidden="true"
              />
              <span>{spec}</span>
            </li>
          ))}
        </ul>

        {/* Size selector [XS][S][M][L] */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#000540]/75">
              SELECT SIZE
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#1a8fe3] tabular-nums">
              {remaining} OF {product.totalUnits} LEFT ON RAIL
            </span>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Garment size">
            {product.sizes.map((size) => {
              const active = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-interactive="true"
                  onClick={() => onSelectSize(size)}
                  className={`h-11 border-2 border-[#000540] font-mono text-xs font-bold uppercase transition-colors ${
                    active
                      ? 'bg-[#000540] text-[#FFD90F] shadow-[3px_3px_0px_#1a8fe3]'
                      : 'bg-[#fdfcf5] text-[#000540] hover:bg-[#cfe9f8]'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Wide sky-blue primary purchase CTA */}
        <button
          type="button"
          data-interactive="true"
          data-testid="add-to-bag-btn"
          onClick={onAddToBag}
          className={`mt-5 flex w-full items-center justify-between border-2 border-[#000540] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-transform hover:-translate-y-0.5 ${
            addedFeedback
              ? 'bg-[#FFD90F] text-[#000540] shadow-[4px_4px_0px_#000540]'
              : 'bg-[#1a8fe3] text-[#ffffff] shadow-[4px_4px_0px_#000540] hover:bg-[#147bc7]'
          }`}
        >
          <span className="truncate">
            {addedFeedback
              ? `ADDED ${product.shortTitle} (${selectedSize}) TO BAG`
              : `TAKE IT TO THE BAG · $${product.price}`}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>

        {/* Underlined Full Story Link */}
        <div className="mt-4 text-center">
          <button
            type="button"
            data-interactive="true"
            onClick={onOpenStory}
            className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#000540] underline decoration-[#000540] decoration-1 underline-offset-4 transition-colors hover:text-[#1a8fe3] hover:decoration-[#1a8fe3]"
          >
            THE FULL STORY ON THE {product.shortTitle}
          </button>
        </div>
      </aside>
    </div>
  );
};
