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
    products,
    getLocalizedProduct,
    t,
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
        className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-s border-[#E4E4E7] animate-settle"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E4E4E7] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#DC2626]" />
            <h2 className="font-display text-lg font-semibold text-[#09090B]">
              {t('shoppingBag')} <span className="text-[#71717A] tabular-nums">({cartCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 rounded-lg text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#FAFAFA] border-b border-[#E4E4E7] text-xs text-[#52525B] flex items-center justify-between gap-2">
            <span>{t('deliveryFee')}:</span>
            {remainingForFreeDelivery > 0 ? (
              <span className="font-semibold text-[#09090B] tabular-nums ltr-price">
                +{formatPrice(remainingForFreeDelivery)} → {t('freeDelivery')}
              </span>
            ) : (
              <span className="text-emerald-700 font-semibold">{t('freeDelivery')}</span>
            )}
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#F4F4F5] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#DC2626]" />
              </div>
              <p className="font-display text-lg font-semibold text-[#09090B] mb-1">
                {t('emptyBagTitle')}
              </p>
              <p className="text-sm text-[#71717A] mb-6 max-w-xs">
                {t('emptyBagSubtitle')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  openCatalogWithFilter({ category: 'All', brand: 'All' });
                }}
                className="px-5 py-2.5 rounded-lg bg-[#09090B] text-white text-sm font-medium hover:bg-[#DC2626] transition-colors cursor-pointer"
              >
                {t('browseDevices')}
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const matchedProd = products.find((p) => p.id === item.productId);
              const displayName = matchedProd ? getLocalizedProduct(matchedProd).name : item.name;
              return (
                <div
                  key={item.key}
                  className="flex gap-4 pb-4 border-b border-[#F4F4F5] last:border-b-0"
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#F4F4F5] border border-[#E4E4E7] shrink-0">
                    <ProductImage src={item.image} alt={displayName} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-[#71717A]">
                          {item.brand}
                        </p>
                        <h3 className="text-sm font-semibold text-[#09090B] truncate">
                          {displayName}
                        </h3>
                        <p className="text-xs text-[#71717A] mt-0.5">
                          {item.color} · {item.storage}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${displayName}`}
                        className="p-1.5 text-[#A1A1AA] hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-[#E4E4E7] rounded-lg bg-[#FAFAFA]">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#09090B] hover:bg-[#F4F4F5] rounded-s-lg cursor-pointer"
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
                          className="p-1.5 text-[#09090B] hover:bg-[#F4F4F5] rounded-e-lg cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-sm font-semibold text-[#09090B] tabular-nums ltr-price">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals & Coupon */}
        {cart.length > 0 && (
          <div className="border-t border-[#E4E4E7] bg-[#FAFAFA] p-6 space-y-4">
            {/* Coupon Form */}
            {appliedCoupon ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-white border border-[#DC2626]/40 text-xs">
                <div className="flex items-center gap-2 text-[#09090B] font-medium">
                  <Tag className="w-3.5 h-3.5 text-[#DC2626]" />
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
                  {t('remove')}
                </button>
              </div>
            ) : (
              <div>
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder={t('promoCode')}
                    className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs uppercase focus:outline-none focus:border-[#09090B]"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="px-4 py-2 rounded-lg bg-white border border-[#09090B] text-xs font-semibold text-[#09090B] hover:bg-[#09090B] hover:text-white transition-colors cursor-pointer"
                  >
                    {applying ? '...' : t('applyCoupon')}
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
            <div className="space-y-2 text-sm pt-2 border-t border-[#E4E4E7]">
              <div className="flex justify-between text-[#52525B]">
                <span>{t('subtotal')}</span>
                <span className="tabular-nums text-[#09090B] font-medium ltr-price">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t('discount')} ({appliedCoupon?.code})</span>
                  <span className="tabular-nums font-medium ltr-price">
                    -{formatPrice(discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#52525B]">
                <span>{t('deliveryFee')}</span>
                <span className="tabular-nums text-[#09090B] font-medium ltr-price">
                  {deliveryCharge === 0 ? t('freeDelivery') : formatPrice(deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E4E4E7] text-base font-semibold text-[#09090B]">
                <span>{t('totalPayable')}</span>
                <span className="tabular-nums ltr-price">{formatPrice(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                setView('checkout');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full py-3.5 rounded-lg bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {t('proceedToCheckout')}
              <ArrowRight className="w-4 h-4 text-white rtl:rotate-180" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
