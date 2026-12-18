import React from 'react';
import { ArrowLeft, ShoppingBag } from 'lucide-react';

interface HangTagNavProps {
  visible: boolean;
  isDetailOpen: boolean;
  cartCount: number;
  activeSection: 'rail' | 'manifesto' | 'lookbook';
  onBack: () => void;
  onNavigate: (target: 'rail' | 'lookbook' | 'cloth' | 'sizing') => void;
  onOpenCart: () => void;
}

const TAGS: Array<{ id: 'rail' | 'lookbook' | 'cloth' | 'sizing'; label: string; stringLen: string }> = [
  { id: 'rail', label: 'THE RAIL', stringLen: 'h-6 sm:h-8' },
  { id: 'lookbook', label: 'LOOKBOOK', stringLen: 'h-9 sm:h-11' },
  { id: 'cloth', label: 'CLOTH', stringLen: 'h-5 sm:h-7' },
  { id: 'sizing', label: 'SIZING', stringLen: 'h-8 sm:h-10' },
];

export const HangTagNav: React.FC<HangTagNavProps> = ({
  visible,
  isDetailOpen,
  cartCount,
  activeSection,
  onBack,
  onNavigate,
  onOpenCart,
}) => {
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 pointer-events-none transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] items-start justify-between px-4 sm:px-8">
        {/* Top-left round dark back button */}
        <div className="pt-4 sm:pt-5 pointer-events-auto">
          <button
            type="button"
            onClick={onBack}
            data-interactive="true"
            aria-label={isDetailOpen ? 'Back to the rail' : 'Scroll back to top'}
            className="group flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#000540] bg-[#000540] text-[#fdfcf5] shadow-[3px_3px_0px_#FFD90F] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#0a0a4a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD90F]"
          >
            <ArrowLeft className="h-5 w-5 transition-transform duration-200 group-hover:-translate-x-0.5" />
          </button>
        </div>

        {/* Center-right four dangling white paper hang-tags on strings */}
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto flex items-start gap-2 sm:gap-4"
        >
          {TAGS.map((tag) => {
            const isActive =
              (tag.id === 'rail' && activeSection === 'rail') ||
              (tag.id === 'cloth' && activeSection === 'manifesto') ||
              (tag.id === 'lookbook' && activeSection === 'lookbook');

            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => onNavigate(tag.id)}
                data-interactive="true"
                className="hang-tag group flex flex-col items-center focus-visible:outline-none"
              >
                {/* Cotton string dangling from top viewport edge */}
                <span
                  aria-hidden="true"
                  className={`block w-[1.5px] bg-[#000540]/85 ${tag.stringLen}`}
                />
                {/* Crisp white paper hang-tag */}
                <span
                  className={`relative flex flex-col items-center border-[1.5px] border-[#000540] px-2.5 pb-2 pt-3 sm:px-3.5 sm:pb-2.5 sm:pt-3.5 transition-colors duration-200 ${
                    isActive
                      ? 'bg-[#FFD90F] text-[#000540] shadow-[3px_3px_0px_#000540]'
                      : 'bg-[#fdfcf5] text-[#000540] shadow-[3px_3px_0px_#000540] group-hover:bg-[#FFD90F]'
                  }`}
                >
                  {/* Punched paper eyelet dot */}
                  <span
                    aria-hidden="true"
                    className="mb-1.5 h-1.5 w-1.5 rounded-full bg-[#000540]"
                  />
                  <span className="font-mono text-[10px] sm:text-[11px] font-bold tracking-[0.08em] uppercase underline decoration-[#000540] decoration-1 underline-offset-4 whitespace-nowrap">
                    {tag.label}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        {/* Top-right shopping bag trigger */}
        <div className="pt-4 sm:pt-5 pointer-events-auto">
          <button
            type="button"
            onClick={onOpenCart}
            data-interactive="true"
            aria-label={`Open shopping bag, ${cartCount} items`}
            className="flex h-11 items-center gap-2 border-2 border-[#000540] bg-[#fdfcf5] px-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#000540] shadow-[3px_3px_0px_#000540] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#FFD90F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD90F] whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">BAG</span>
            <span
              data-testid="cart-count"
              className="inline-flex min-w-[20px] items-center justify-center bg-[#000540] px-1.5 py-0.5 text-[10px] text-[#FFD90F] tabular-nums"
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
