import React, { useState } from 'react';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductImage } from './ProductVisual';

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cart,
    cartCount,
    subtotal,
    appliedCoupon,
    discountAmount,
    deliveryCharge,
    finalTotal,
    updateCartQuantity,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
    settings,
    setView,
    openCatalogWithFilter,
    formatPrice,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [applying, setApplying] = useState(false);

  if (!cartOpen) return null;

  const remainingForFreeDelivery = Math.max(
    0,
    settings.freeDeliveryThreshold - Math.max(0, subtotal - discountAmount)
  );

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    const res = await applyCouponCode(couponInput);
    setCouponFeedback(res);
    if (res.ok) setCouponInput('');
    setApplying(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end"
      onClick={() => setCartOpen(false)}
    >
      <aside
        className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-[#E7E5DF] animate-settle"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E7E5DF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#9E7D38]" />
            <h2 className="font-display text-lg font-semibold text-[#111113]">
              Shopping Bag <span className="text-[#71717A] tabular-nums">({cartCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 rounded-lg text-[#52525B] hover:bg-[#F4F3EF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#FAFAFA] border-b border-[#E7E5DF] text-xs text-[#52525B]">
            {remainingForFreeDelivery > 0 ? (
              <p>
                Add <span className="font-semibold text-[#111113] tabular-nums">{formatPrice(remainingForFreeDelivery)}</span> more for complimentary express delivery.
              </p>
            ) : (
              <p className="text-emerald-700 font-medium">
                You qualify for complimentary express delivery.
              </p>
            )}
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#F4F3EF] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#9E7D38]" />
              </div>
              <p className="font-display text-lg font-semibold text-[#111113] mb-1">
                Your shopping bag is empty
              </p>
              <p className="text-sm text-[#71717A] mb-6 max-w-xs">
                Explore flagship smartphones, smartwatches, and precision audio accessories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  openCatalogWithFilter({ category: 'All', brand: 'All' });
                }}
                className="px-5 py-2.5 rounded-lg bg-[#111113] text-white text-sm font-medium hover:bg-[#27272A] cursor-pointer"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.key}
                className="flex gap-4 pb-4 border-b border-[#F4F3EF] last:border-b-0"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#F4F3EF] border border-[#E7E5DF] shrink-0">
                  <ProductImage src={item.image} alt={item.name} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-[#71717A]">
                        {item.brand}
                      </p>
                      <h3 className="text-sm font-semibold text-[#111113] truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#71717A] mt-0.5">
                        {item.color} · {item.storage}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 text-[#A1A1AA] hover:text-red-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#E7E5DF] rounded-lg bg-[#FAFAFA]">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 text-[#111113] hover:bg-[#F4F3EF] rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 text-[#111113] hover:bg-[#F4F3EF] rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-sm font-semibold text-[#111113] tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals & Coupon */}
        {cart.length > 0 && (
          <div className="border-t border-[#E7E5DF] bg-[#FAFAFA] p-6 space-y-4">
            {/* Coupon Form */}
            {appliedCoupon ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-white border border-[#C69C46]/40 text-xs">
                <div className="flex items-center gap-2 text-[#111113] font-medium">
                  <Tag className="w-3.5 h-3.5 text-[#9E7D38]" />
                  <span>
                    {appliedCoupon.code} ({appliedCoupon.description})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    removeCoupon();
                    setCouponFeedback(null);
                  }}
                  className="text-red-600 hover:underline font-medium cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div>
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (e.g. GHANI10)"
                    className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#E7E5DF] text-xs uppercase focus:outline-none focus:border-[#111113]"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="px-4 py-2 rounded-lg bg-white border border-[#111113] text-xs font-semibold text-[#111113] hover:bg-[#111113] hover:text-white transition-colors cursor-pointer"
                  >
                    {applying ? '...' : 'Apply'}
                  </button>
                </form>
                {couponFeedback && (
                  <p
                    className={`mt-1.5 text-xs ${
                      couponFeedback.ok ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {couponFeedback.message}
                  </p>
                )}
              </div>
            )}

            {/* Price Breakdown */}
            <div className="space-y-2 text-sm pt-2 border-t border-[#E7E5DF]">
              <div className="flex justify-between text-[#52525B]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#111113] font-medium">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="tabular-nums font-medium">
                    -{formatPrice(discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#52525B]">
                <span>Express Delivery</span>
                <span className="tabular-nums text-[#111113] font-medium">
                  {deliveryCharge === 0 ? 'Complimentary' : formatPrice(deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E7E5DF] text-base font-semibold text-[#111113]">
                <span>Total Payable</span>
                <span className="tabular-nums">{formatPrice(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                setView('checkout');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full py-3.5 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#27272A] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4 text-[#DFBE6F]" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
