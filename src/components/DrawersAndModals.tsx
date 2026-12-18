import React, { useState } from 'react';
import { Check, Minus, Plus, Trash2, X } from 'lucide-react';
import type { GarmentSize, Product } from '../data/products';
import { calculateCartTotals, type CartItem } from '../utils/scrollMath';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: GarmentSize, delta: number) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onClearCart,
}) => {
  const [checkoutStep, setCheckoutStep] = useState<'bag' | 'form' | 'confirmed'>('bag');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [orderRef, setOrderRef] = useState('');

  if (!open) return null;

  const { count, subtotal } = calculateCartTotals(items);

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !address.trim()) {
      setFormError('Please fill in your name, email, and delivery address.');
      return;
    }
    setFormError('');
    setOrderRef(`PDL-07${String(40 + count).padStart(2, '0')}`);
    onClearCart();
    setCheckoutStep('confirmed');
  };

  const handleClose = () => {
    if (checkoutStep === 'confirmed') {
      setCheckoutStep('bag');
      setName('');
      setEmail('');
      setAddress('');
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      data-testid="cart-drawer"
      className="fixed inset-0 z-[70] flex justify-end bg-[#000540]/65"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l-2 border-[#000540] bg-[#fdfcf5] text-[#000540]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#000540] bg-[#FFD90F] px-6 py-4">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.16em]">
            YOUR RAIN BAG ({count})
          </span>
          <button
            type="button"
            data-interactive="true"
            onClick={handleClose}
            aria-label="Close shopping bag"
            className="flex h-9 w-9 items-center justify-center border-2 border-[#000540] bg-[#fdfcf5] hover:bg-[#cfe9f8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {checkoutStep === 'confirmed' ? (
            <div className="border-2 border-[#000540] bg-[#ffffff] p-6 brutal-shadow">
              <div className="inline-flex h-11 w-11 items-center justify-center border-2 border-[#000540] bg-[#FFD90F]">
                <Check className="h-6 w-6 text-[#000540]" />
              </div>
              <h3 className="mt-4 font-display text-4xl uppercase leading-none">
                ORDER #{orderRef} CONFIRMED
              </h3>
              <p className="mt-3 font-mono text-xs leading-relaxed text-[#000540]/80">
                Packed in a reusable storm pouch and dispatching from our Porto studio within 24 hours.
              </p>
              <button
                type="button"
                data-interactive="true"
                onClick={handleClose}
                className="mt-6 w-full border-2 border-[#000540] bg-[#000540] py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#fdfcf5]"
              >
                RETURN TO STOREFRONT
              </button>
            </div>
          ) : checkoutStep === 'form' ? (
            <form onSubmit={handlePlaceOrder} className="space-y-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#1a8fe3]">
                EXPRESS DISPATCH · FREE WATERPROOF SHIPPING
              </p>
              <div>
                <label
                  htmlFor="puddle-name"
                  className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                >
                  FULL NAME
                </label>
                <input
                  id="puddle-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dana Mercer"
                  className="mt-1.5 w-full border-2 border-[#000540] bg-[#ffffff] px-3 py-2.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#1a8fe3]"
                />
              </div>
              <div>
                <label
                  htmlFor="puddle-email"
                  className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                >
                  EMAIL ADDRESS
                </label>
                <input
                  id="puddle-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dana@quietpeople.studio"
                  className="mt-1.5 w-full border-2 border-[#000540] bg-[#ffffff] px-3 py-2.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#1a8fe3]"
                />
              </div>
              <div>
                <label
                  htmlFor="puddle-address"
                  className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                >
                  SHIPPING ADDRESS
                </label>
                <input
                  id="puddle-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="42 Redchurch Street, London E2 7DP"
                  className="mt-1.5 w-full border-2 border-[#000540] bg-[#ffffff] px-3 py-2.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#1a8fe3]"
                />
              </div>
              {formError && (
                <p role="alert" className="font-mono text-[11px] font-bold text-[#c41e3a]">
                  {formError}
                </p>
              )}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  data-interactive="true"
                  onClick={() => setCheckoutStep('bag')}
                  className="border-2 border-[#000540] bg-[#fdfcf5] px-4 py-3 font-mono text-xs font-bold uppercase"
                >
                  BACK
                </button>
                <button
                  type="submit"
                  data-interactive="true"
                  className="flex-1 border-2 border-[#000540] bg-[#1a8fe3] py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] brutal-shadow-sm"
                >
                  CONFIRM ORDER · ${subtotal}
                </button>
              </div>
            </form>
          ) : items.length === 0 ? (
            <div className="border-2 border-dashed border-[#000540]/35 p-8 text-center">
              <p className="font-display text-3xl uppercase text-[#000540]">
                THE BAG IS DRY
              </p>
              <p className="mt-2 font-mono text-xs text-[#000540]/70">
                Pick a piece off the clothing rail to inspect it up close and add your size.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={`${item.product.id}-${item.size}`}
                  className="flex items-start justify-between gap-4 border-2 border-[#000540] bg-[#ffffff] p-4 brutal-shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-0.5 h-8 w-8 shrink-0 border-2 border-[#000540]"
                      style={{ backgroundColor: item.product.swatchColor }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-mono text-xs font-bold uppercase">
                        {item.product.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] uppercase text-[#000540]/70 tabular-nums">
                        SIZE {item.size} · ${item.product.price}
                      </p>
                      <div className="mt-2.5 inline-flex items-center border border-[#000540]">
                        <button
                          type="button"
                          data-interactive="true"
                          aria-label={`Decrease quantity of ${item.product.name}`}
                          onClick={() => onUpdateQty(item.product.id, item.size, -1)}
                          className="flex h-7 w-7 items-center justify-center hover:bg-[#cfe9f8]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          data-interactive="true"
                          aria-label={`Increase quantity of ${item.product.name}`}
                          onClick={() => onUpdateQty(item.product.id, item.size, 1)}
                          className="flex h-7 w-7 items-center justify-center hover:bg-[#cfe9f8]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between gap-4">
                    <span className="font-mono text-xs font-bold tabular-nums">
                      ${item.product.price * item.quantity}
                    </span>
                    <button
                      type="button"
                      data-interactive="true"
                      aria-label={`Remove ${item.product.name} size ${item.size}`}
                      onClick={() => onUpdateQty(item.product.id, item.size, -item.quantity)}
                      className="text-[#000540]/55 hover:text-[#000540]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer totals */}
        {checkoutStep === 'bag' && items.length > 0 && (
          <div className="border-t-2 border-[#000540] bg-[#ffffff] p-6">
            <div className="flex items-center justify-between font-mono text-xs font-bold uppercase">
              <span>SUBTOTAL (DROP 07)</span>
              <span className="text-base tabular-nums">${subtotal}</span>
            </div>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#1a8fe3]">
              SHIPS IN WATERPROOF REUSABLE POUCH · FREE WORLDWIDE
            </p>
            <button
              type="button"
              data-interactive="true"
              onClick={() => setCheckoutStep('form')}
              className="mt-4 w-full border-2 border-[#000540] bg-[#000540] py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#FFD90F] shadow-[4px_4px_0px_#1a8fe3] transition-transform hover:-translate-y-0.5"
            >
              PROCEED TO CHECKOUT →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface StoryModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToBag: () => void;
}

export const StoryModal: React.FC<StoryModalProps> = ({ product, onClose, onAddToBag }) => {
  if (!product) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Full story on ${product.name}`}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#000540]/70 p-4"
    >
      <div className="w-full max-w-lg border-2 border-[#000540] bg-[#fdfcf5] p-6 sm:p-8 brutal-shadow-lg">
        <div className="flex items-center justify-between border-b-2 border-[#000540] pb-3">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1a8fe3]">
            FIELD NOTES · NO. {product.number}
          </span>
          <button
            type="button"
            data-interactive="true"
            onClick={onClose}
            aria-label="Close story dialog"
            className="flex h-8 w-8 items-center justify-center border border-[#000540] bg-[#ffffff] hover:bg-[#FFD90F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-4 font-display text-4xl sm:text-5xl uppercase leading-none text-[#000540]">
          {product.name}
        </h3>
        <p className="mt-3 font-mono text-xs leading-relaxed text-[#000540]/85">
          {product.fullStory}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#000540]/20 py-4 font-mono">
          <div>
            <span className="block text-[10px] uppercase text-[#000540]/60">WATER COLUMN</span>
            <span className="text-sm font-bold text-[#000540] tabular-nums">
              {product.waterColumnMm.toLocaleString()} MM
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase text-[#000540]/60">GARMENT WEIGHT</span>
            <span className="text-sm font-bold text-[#000540] tabular-nums">
              {product.weightGrams} G
            </span>
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            data-interactive="true"
            onClick={() => {
              onAddToBag();
              onClose();
            }}
            className="flex-1 border-2 border-[#000540] bg-[#1a8fe3] py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] brutal-shadow-sm"
          >
            ADD TO BAG · ${product.price}
          </button>
          <button
            type="button"
            data-interactive="true"
            onClick={onClose}
            className="border-2 border-[#000540] bg-[#ffffff] px-4 py-3 font-mono text-xs font-bold uppercase"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};

interface SizingModalProps {
  open: boolean;
  onClose: () => void;
}

const SIZE_ROWS = [
  { size: 'XS', chest: '108 cm', length: '92 cm', sleeve: '74 cm', fit: 'Relaxed' },
  { size: 'S', chest: '114 cm', length: '96 cm', sleeve: '77 cm', fit: 'Relaxed' },
  { size: 'M', chest: '120 cm', length: '100 cm', sleeve: '80 cm', fit: 'Oversized' },
  { size: 'L', chest: '128 cm', length: '104 cm', sleeve: '83 cm', fit: 'Oversized' },
];

export const SizingModal: React.FC<SizingModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Puddle sizing guide"
      data-testid="sizing-modal"
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#000540]/70 p-4"
    >
      <div className="w-full max-w-xl border-2 border-[#000540] bg-[#fdfcf5] p-6 sm:p-8 brutal-shadow-lg">
        <div className="flex items-center justify-between border-b-2 border-[#000540] pb-3">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#000540]">
            DROP 07 · UNISEX RAINWEAR SIZING
          </span>
          <button
            type="button"
            data-interactive="true"
            onClick={onClose}
            aria-label="Close sizing guide"
            className="flex h-8 w-8 items-center justify-center border border-[#000540] bg-[#ffffff] hover:bg-[#FFD90F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-4 font-display text-4xl uppercase leading-none text-[#000540]">
          CUT FOR THICK SWEATERS.
        </h3>
        <p className="mt-2 font-mono text-xs text-[#000540]/80">
          Every Puddle piece is unisex and graded with generous raglan shoulders so you never have to size up for layering.
        </p>

        <div className="mt-5 overflow-x-auto border-2 border-[#000540] bg-[#ffffff]">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <thead className="border-b-2 border-[#000540] bg-[#FFD90F] text-[10px] uppercase tracking-[0.12em]">
              <tr>
                <th className="px-3 py-2.5">SIZE</th>
                <th className="px-3 py-2.5">CHEST</th>
                <th className="px-3 py-2.5">LENGTH</th>
                <th className="px-3 py-2.5">SLEEVE</th>
                <th className="px-3 py-2.5">CUT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#000540]/15">
              {SIZE_ROWS.map((r) => (
                <tr key={r.size}>
                  <td className="px-3 py-2.5 font-bold">{r.size}</td>
                  <td className="px-3 py-2.5">{r.chest}</td>
                  <td className="px-3 py-2.5">{r.length}</td>
                  <td className="px-3 py-2.5">{r.sleeve}</td>
                  <td className="px-3 py-2.5 text-[#1a8fe3] font-bold">{r.fit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
