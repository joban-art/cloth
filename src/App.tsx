import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { LOOKBOOK_ENTRIES, PRODUCTS, type GarmentSize, type Product } from './data/products';
import { PuddleScene, type HoverPayload } from './scene/PuddleScene';
import {
  addCartItem,
  calculateCartTotals,
  clamp,
  GARMENT_SPACING,
  updateCartItemQty,
  type CartItem,
} from './utils/scrollMath';
import { HangTagNav } from './components/HangTagNav';
import { ZipperIntro } from './components/ZipperIntro';
import { HeroRailOverlay } from './components/HeroRailOverlay';
import { ProductDetailPanel } from './components/ProductDetailPanel';
import { ManifestoSection } from './components/ManifestoSection';
import { LookbookSection } from './components/LookbookSection';
import { CartDrawer, SizingModal, StoryModal } from './components/DrawersAndModals';
import { CustomCursor } from './components/CustomCursor';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<PuddleScene | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const zipperTrackRef = useRef<HTMLDivElement>(null);
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const manifestoRef = useRef<HTMLElement | null>(null);
  const stockRef = useRef<HTMLDivElement | null>(null);
  const lookbookRef = useRef<HTMLElement | null>(null);

  // Scroll-scrubbed states
  const [zipperProgress, setZipperProgress] = useState(0);
  const [heroProgress, setHeroProgress] = useState(0);
  const [manifestoProgress, setManifestoProgress] = useState(0.15);
  const [stockProgress, setStockProgress] = useState(0);
  const [activeLookIndex, setActiveLookIndex] = useState(0);
  const [sceneVisible, setSceneVisible] = useState(true);
  const [activeSection, setActiveSection] = useState<'rail' | 'manifesto' | 'lookbook'>('rail');

  // 3D Rail & Product Detail interactive states
  const [centeredIndex, setCenteredIndex] = useState(0);
  const [hoveredGarment, setHoveredGarment] = useState<HoverPayload | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<GarmentSize>('M');
  const [viewSide, setViewSide] = useState<'front' | 'back'>('front');
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Cart & Modals
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [sizingOpen, setSizingOpen] = useState(false);

  // Refs to keep Three.js callbacks fresh without remounting WebGLRenderer
  const selectedProductRef = useRef<Product | null>(null);
  selectedProductRef.current = selectedProduct;

  const openProductDetail = useCallback((product: Product) => {
    setSelectedProduct(product);
    setViewSide('front');
    setAddedFeedback(false);
    setHoveredGarment(null);

    // Ensure viewport is positioned cleanly on the 3D rail stage when opened from Manifesto/Lookbook
    const heroEl = heroTrackRef.current;
    if (heroEl) {
      const idx = PRODUCTS.findIndex((p) => p.id === product.id);
      const frac = idx >= 0 ? 0.22 + (idx / (PRODUCTS.length - 1)) * 0.72 : 0.4;
      const targetY = heroEl.offsetTop + heroEl.offsetHeight * frac;
      sceneRef.current?.resetManualDrag();
      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, { duration: 0.9 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    }
    sceneRef.current?.updateState({
      selectedProductId: product.id,
      detailYaw: 0,
      visible: true,
    });
  }, []);

  const closeProductDetail = useCallback(() => {
    setSelectedProduct(null);
    setViewSide('front');
    sceneRef.current?.updateState({
      selectedProductId: null,
      detailYaw: 0,
    });
  }, []);

  const openProductDetailRef = useRef(openProductDetail);
  openProductDetailRef.current = openProductDetail;

  // Mount Three.js WebGL scene exactly once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const puddleScene = new PuddleScene(mount, {
      onHoverChange: (payload) => setHoveredGarment(payload),
      onSelectProduct: (product) => openProductDetailRef.current(product),
      onCenteredIndexChange: (idx) => setCenteredIndex(idx),
    });
    sceneRef.current = puddleScene;

    return () => {
      puddleScene.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Sync React scroll/selection state into Three.js controller
  useEffect(() => {
    sceneRef.current?.updateState({
      heroProgress,
      selectedProductId: selectedProduct?.id ?? null,
      detailYaw: viewSide === 'back' ? Math.PI : 0,
      visible: sceneVisible,
    });
  }, [heroProgress, selectedProduct, viewSide, sceneVisible]);

  // Lenis inertial smooth scrolling + GSAP ScrollTrigger orchestration
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = new Lenis({
      duration: prefersReduced ? 0.2 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.0,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const rafTicker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(rafTicker);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Section 0: Zipper Intro scrub (0 -> 1)
      if (zipperTrackRef.current) {
        ScrollTrigger.create({
          trigger: zipperTrackRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            setZipperProgress(self.progress);
          },
        });
      }

      // Section 1: Hero Balloons -> 8-Garment Rail horizontal travel
      if (heroTrackRef.current) {
        ScrollTrigger.create({
          trigger: heroTrackRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            setHeroProgress(self.progress);
            // If user scrolls significantly while in detail mode, gently pull camera back to rail
            if (selectedProductRef.current && self.progress > 0.96) {
              setSelectedProduct(null);
            }
          },
          onEnter: () => {
            setSceneVisible(true);
            setActiveSection('rail');
          },
          onEnterBack: () => {
            setSceneVisible(true);
            setActiveSection('rail');
          },
        });
      }

      // Section 3: The Quiet Manifesto word-by-word reveal
      if (manifestoRef.current) {
        ScrollTrigger.create({
          trigger: manifestoRef.current,
          start: 'top 78%',
          end: 'center 35%',
          scrub: true,
          onUpdate: (self) => {
            setManifestoProgress(clamp(0.08 + self.progress * 0.96, 0, 1));
          },
          onEnter: () => {
            setActiveSection('manifesto');
            setSelectedProduct(null);
          },
          onEnterBack: () => {
            setActiveSection('manifesto');
          },
        });

        // Pause WebGL drawing once Manifesto covers viewport so scrolling stays 60fps
        ScrollTrigger.create({
          trigger: manifestoRef.current,
          start: 'top 15%',
          end: 'bottom top',
          onEnter: () => setSceneVisible(false),
          onLeaveBack: () => setSceneVisible(true),
        });
      }

      // Section 3B: Stock Gauge vertical tick marks fill left-to-right on scroll
      if (stockRef.current) {
        ScrollTrigger.create({
          trigger: stockRef.current,
          start: 'top 85%',
          end: 'bottom 55%',
          scrub: true,
          onUpdate: (self) => {
            setStockProgress(self.progress);
          },
        });
      }

      // Section 4: Lookbook multi-slide background & outfit switcher
      if (lookbookRef.current) {
        ScrollTrigger.create({
          trigger: lookbookRef.current,
          start: 'top 50%',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            const count = LOOKBOOK_ENTRIES.length;
            const idx = Math.min(count - 1, Math.floor(self.progress * count));
            setActiveLookIndex(idx);
          },
          onEnter: () => setActiveSection('lookbook'),
          onEnterBack: () => setActiveSection('lookbook'),
        });
      }
    });

    // Support ?autostart=1 to jump immediately past Zipper Intro for fast inspection
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && heroTrackRef.current) {
      const heroY = heroTrackRef.current.offsetTop + heroTrackRef.current.offsetHeight * 0.32;
      window.scrollTo(0, heroY);
      setZipperProgress(1);
      setHeroProgress(0.32);
      ScrollTrigger.refresh();
    }

    return () => {
      ctx.revert();
      gsap.ticker.remove(rafTicker);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Handlers
  const handleScrubZipper = useCallback((nextProgress: number) => {
    const el = zipperTrackRef.current;
    if (!el) return;
    const targetY = el.offsetTop + el.offsetHeight * clamp(nextProgress, 0, 1);
    setZipperProgress(nextProgress);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { immediate: nextProgress < 0.99, duration: 0.75 });
    } else {
      window.scrollTo({ top: targetY });
    }
  }, []);

  const handleNavigate = useCallback(
    (target: 'rail' | 'lookbook' | 'cloth' | 'sizing') => {
      if (target === 'sizing') {
        setSizingOpen(true);
        return;
      }
      setSelectedProduct(null);
      const scrollToEl = (top: number) => {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(top, { duration: 1.05 });
        } else {
          window.scrollTo({ top, behavior: 'smooth' });
        }
      };

      if (target === 'rail' && heroTrackRef.current) {
        scrollToEl(heroTrackRef.current.offsetTop + heroTrackRef.current.offsetHeight * 0.28);
      } else if (target === 'cloth' && manifestoRef.current) {
        scrollToEl(manifestoRef.current.offsetTop + 20);
      } else if (target === 'lookbook' && lookbookRef.current) {
        scrollToEl(lookbookRef.current.offsetTop + 4);
      }
    },
    []
  );

  const handleBack = useCallback(() => {
    if (selectedProduct) {
      closeProductDetail();
      return;
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.0 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedProduct, closeProductDetail]);

  const handleNudgeRail = useCallback((direction: 'prev' | 'next') => {
    sceneRef.current?.nudgeRail(direction === 'prev' ? GARMENT_SPACING : -GARMENT_SPACING);
  }, []);

  const handleJumpToGarment = useCallback((index: number) => {
    const heroEl = heroTrackRef.current;
    if (!heroEl) return;
    sceneRef.current?.resetManualDrag();
    const frac = 0.22 + (index / (PRODUCTS.length - 1)) * 0.72;
    const targetY = heroEl.offsetTop + heroEl.offsetHeight * frac;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 0.8 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }, []);

  const handleAddToBag = useCallback(() => {
    if (!selectedProduct) return;
    setCart((prev) => addCartItem(prev, selectedProduct, selectedSize));
    setAddedFeedback(true);
    sceneRef.current?.kickGarment(selectedProduct.id);
    window.setTimeout(() => {
      setAddedFeedback(false);
      setCartOpen(true);
    }, 450);
  }, [selectedProduct, selectedSize]);

  const handleUpdateCartQty = useCallback(
    (productId: string, size: GarmentSize, delta: number) => {
      setCart((prev) => updateCartItemQty(prev, productId, size, delta));
    },
    []
  );

  const handleSelectLookIndex = useCallback((idx: number) => {
    setActiveLookIndex(idx);
    const el = lookbookRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetY = el.offsetTop + (idx / LOOKBOOK_ENTRIES.length) * maxScroll + 40;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 0.85 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }, []);

  const { count: cartCount } = calculateCartTotals(cart);
  const navVisible = zipperProgress > 0.78;
  const heroOverlayVisible = sceneVisible && zipperProgress > 0.42;

  return (
    <div
      data-testid="puddle-app"
      data-section={selectedProduct ? 'detail' : activeSection}
      className="relative min-h-screen bg-[#1a8fe3]"
    >
      {/* Custom tactile arrow + ring cursor */}
      <CustomCursor />

      {/* Fixed Full-Viewport 3D WebGL Canvas (Isolated mount node, never recreated on state change) */}
      <div
        ref={canvasMountRef}
        data-testid="puddle-3d-canvas"
        className={`fixed inset-0 z-10 h-screen w-screen transition-opacity duration-300 ${
          sceneVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Global Top Hang-Tag Navigation */}
      <HangTagNav
        visible={navVisible}
        isDetailOpen={Boolean(selectedProduct)}
        cartCount={cartCount}
        activeSection={activeSection}
        onBack={handleBack}
        onNavigate={handleNavigate}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* SECTION 0: Full-Screen Navy Zipper Intro Overlay */}
      <ZipperIntro progress={zipperProgress} onScrubProgress={handleScrubZipper} />

      {/* SECTION 1: Hero & Clothing Rail HTML Overlay */}
      <HeroRailOverlay
        visible={heroOverlayVisible}
        isDetailOpen={Boolean(selectedProduct)}
        heroProgress={heroProgress}
        centeredIndex={centeredIndex}
        hovered={hoveredGarment}
        onSelectProduct={openProductDetail}
        onNudgeRail={handleNudgeRail}
        onJumpToGarment={handleJumpToGarment}
      />

      {/* SECTION 2: Product Detail Dolly Overlay */}
      <ProductDetailPanel
        product={selectedProduct}
        selectedSize={selectedSize}
        viewSide={viewSide}
        addedFeedback={addedFeedback}
        onSelectSize={setSelectedSize}
        onToggleSide={setViewSide}
        onAddToBag={handleAddToBag}
        onOpenStory={() => setStoryOpen(true)}
        onClose={closeProductDetail}
      />

      {/* Scroll-Driven Document Flow (no z-index on main so Manifesto & Lookbook z-30 cleanly peel over HeroRailOverlay z-20) */}
      <main className="relative">
        {/* Scroll runway for Section 0 (Zipper Intro unzip) */}
        <div ref={zipperTrackRef} className="h-[115vh] pointer-events-none" aria-hidden="true" />

        {/* Scroll runway for Section 1 (Inflatable PUDDLE Letters -> 8 Hanging Jackets Rail) */}
        <div
          id="rail"
          ref={heroTrackRef}
          className="h-[270vh] pointer-events-none"
          aria-hidden="true"
        />

        {/* Mobile-friendly vertical rail card shelf (visible only on small screens so touch users can also browse vertically) */}
        <section
          aria-label="Mobile vertical clothing rail"
          className="relative z-30 block border-t-2 border-[#000540] bg-[#1a8fe3] px-4 py-10 md:hidden"
        >
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#fdfcf5]">
            DROP 07 · VERTICAL RAIL
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3">
            {PRODUCTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openProductDetail(item)}
                className="flex items-center justify-between border-2 border-[#000540] bg-[#fdfcf5] p-4 text-left brutal-shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-9 w-9 shrink-0 border-2 border-[#000540]"
                    style={{ backgroundColor: item.swatchColor }}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block font-mono text-[10px] font-bold text-[#1a8fe3] tabular-nums">
                      NO. {item.number} / {item.category}
                    </span>
                    <span className="font-display text-2xl uppercase leading-none text-[#000540]">
                      {item.name}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#000540] tabular-nums">
                  ${item.price}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* SECTION 3: The Quiet Manifesto + Stock Gauge + Tilted Measuring Tape */}
        <ManifestoSection
          sectionRef={manifestoRef}
          stockRef={stockRef}
          manifestoProgress={manifestoProgress}
          stockProgress={stockProgress}
          onSelectProduct={openProductDetail}
        />

        {/* SECTION 4: Full-Bleed Lookbook */}
        <LookbookSection
          sectionRef={lookbookRef}
          activeLookIndex={activeLookIndex}
          onSelectLookIndex={handleSelectLookIndex}
          onInspectProduct={openProductDetail}
          onOpenSizing={() => setSizingOpen(true)}
          onScrollToRail={() => handleNavigate('rail')}
        />
      </main>

      {/* Shopping Bag Drawer + Full Story Modal + Sizing Guide Modal */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onClearCart={() => setCart([])}
      />
      <StoryModal
        product={storyOpen ? selectedProduct : null}
        onClose={() => setStoryOpen(false)}
        onAddToBag={handleAddToBag}
      />
      <SizingModal open={sizingOpen} onClose={() => setSizingOpen(false)} />
    </div>
  );
}
