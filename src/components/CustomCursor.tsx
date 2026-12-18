import React, { useEffect, useRef } from 'react';

export const CustomCursor: React.FC = () => {
  const arrowRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isFine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFine || reduced) return;

    document.body.classList.add('puddle-custom-cursor');

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let isInteractive = false;
    let isCanvas = false;
    let rafId = 0;

    const handleMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      const target = e.target as HTMLElement | null;
      isInteractive = Boolean(target?.closest('[data-interactive="true"], button, a'));
      isCanvas = target?.tagName === 'CANVAS';
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.22;
      ringY += (mouseY - ringY) * 0.22;

      if (arrowRef.current) {
        arrowRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
      if (ringRef.current) {
        const scale = isInteractive ? 1.65 : isCanvas ? 1.25 : 0.72;
        const opacity = mouseX < 0 ? 0 : isInteractive || isCanvas ? 0.95 : 0.45;
        ringRef.current.style.transform = `translate3d(${ringX - 18}px, ${ringY - 18}px, 0) scale(${scale})`;
        ringRef.current.style.opacity = String(opacity);
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('puddle-custom-cursor');
      window.removeEventListener('pointermove', handleMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] hidden md:block">
      {/* Follower ring that expands on interactive controls and the 3D clothing rail */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-9 w-9 rounded-full border-2 border-[#FFD90F] bg-[#000540]/10 opacity-0 transition-[border-color] duration-150 will-change-transform"
      />
      {/* Crisp custom navy/yellow pointer arrow */}
      <div
        ref={arrowRef}
        className="fixed left-0 top-0 -translate-x-0.5 -translate-y-0.5 will-change-transform"
      >
        <svg width="20" height="22" viewBox="0 0 20 22" fill="none">
          <path
            d="M2 2L17 11.5L9.8 13.2L6.5 19.8L2 2Z"
            fill="#FFD90F"
            stroke="#000540"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
};
