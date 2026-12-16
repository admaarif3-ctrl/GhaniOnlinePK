import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductImage } from './ProductVisual';

export function ProductDetailModal() {
  const {
    selectedProduct,
    setSelectedProduct,
    addToCart,
    setCartOpen,
    setView,
    favorites,
    toggleFavorite,
    reviews,
    submitReview,
    user,
    signInWithGoogle,
    settings,
    formatPrice,
  } = useStore();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedStorage, setSelectedStorage] = useState('');
  const [qty, setQty] = useState(1);

  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (selectedProduct) {
      setActiveImageIdx(0);
      setSelectedColor(selectedProduct.colors[0] || 'Standard');
      setSelectedStorage(selectedProduct.storageOptions[0] || 'Standard');
      setQty(1);
    }
  }, [selectedProduct]);

  const productReviews = useMemo(() => {
    if (!selectedProduct) return [];
    return reviews.filter((r) => r.productId === selectedProduct.id);
  }, [reviews, selectedProduct]);

  if (!selectedProduct) return null;

  const isFav = favorites.includes(selectedProduct.id);
  const hasDiscount = selectedProduct.originalPrice > selectedProduct.discountedPrice;
  const savingsPct = hasDiscount
    ? Math.round(
        ((selectedProduct.originalPrice - selectedProduct.discountedPrice) /
          selectedProduct.originalPrice) *
          100
      )
    : 0;

  const whatsappUrl = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Hello ${settings.storeName}, I would like to inquire about ${selectedProduct.name} (${selectedColor}, ${selectedStorage}) listed at ${formatPrice(selectedProduct.discountedPrice)}.`
  )}`;

  const handleBuyNow = () => {
    addToCart(selectedProduct, selectedColor, selectedStorage, qty);
    setSelectedProduct(null);
    setCartOpen(false);
    setView('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    setSubmittingReview(true);
    await submitReview(selectedProduct.id, ratingInput, commentInput);
    setCommentInput('');
    setSubmittingReview(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
      onClick={() => setSelectedProduct(null)}
    >
      <div
        className="bg-white w-full max-w-5xl rounded-2xl border border-[#E7E5DF] shadow-2xl overflow-hidden my-4 animate-settle"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-[#E7E5DF] flex items-center justify-between gap-4">
          <p className="text-xs uppercase tracking-wider text-[#71717A] truncate">
            {selectedProduct.brand} · {selectedProduct.category}
            {selectedProduct.modelNumber ? ` · Model ${selectedProduct.modelNumber}` : ''}
          </p>
          <button
            type="button"
            onClick={() => setSelectedProduct(null)}
            aria-label="Close product details"
            className="p-2 rounded-lg text-[#52525B] hover:bg-[#F4F3EF] hover:text-[#111113] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Contiguous PDP Grid */}
        <div className="grid lg:grid-cols-12 gap-8 p-6 sm:p-8">
          {/* Left Sticky Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F4F3EF] border border-[#E7E5DF]">
              <ProductImage
                src={selectedProduct.images[activeImageIdx] || selectedProduct.images[0]}
                alt={selectedProduct.name}
                fallbackLabel={selectedProduct.name}
              />
            </div>

            {selectedProduct.images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {selectedProduct.images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-20 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                      activeImageIdx === idx
                        ? 'border-[#C69C46]'
                        : 'border-[#E7E5DF] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <ProductImage src={img} alt={`${selectedProduct.name} view ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}

            {/* Technical Specifications */}
            <div className="bg-[#FAFAFA] border border-[#E7E5DF] rounded-2xl p-5">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[#111113] mb-3">
                Technical Specifications
              </h3>
              <dl className="divide-y divide-[#E7E5DF] text-sm">
                {Object.entries(selectedProduct.specifications)
                  .filter(([, val]) => Boolean(val))
                  .map(([key, val]) => (
                    <div key={key} className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#71717A] capitalize shrink-0">{key}</dt>
                      <dd className="text-[#111113] font-medium text-right">{val}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </div>

          {/* Right Purchase Module */}
          <div className="lg:col-span-6 flex flex-col">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111113] leading-tight mb-2">
              {selectedProduct.name}
            </h2>

            <div className="flex flex-wrap items-center gap-3 text-sm text-[#52525B] mb-5">
              <span className="inline-flex items-center gap-1 font-semibold text-[#111113]">
                <Star className="w-4 h-4 fill-[#C69C46] text-[#C69C46]" />
                <span className="tabular-nums">{selectedProduct.rating.toFixed(1)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{selectedProduct.reviewCount} verified reviews</span>
              <span aria-hidden="true">·</span>
              <span className={selectedProduct.stock > 0 ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
                {selectedProduct.stock > 0
                  ? `In Stock (${selectedProduct.stock} units)`
                  : 'Currently Out of Stock'}
              </span>
            </div>

            <div className="flex items-baseline gap-3 pb-5 mb-5 border-b border-[#E7E5DF]">
              <span className="font-display text-3xl font-semibold text-[#111113] tabular-nums">
                {formatPrice(selectedProduct.discountedPrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-lg text-[#A1A1AA] line-through tabular-nums">
                    {formatPrice(selectedProduct.originalPrice)}
                  </span>
                  <span className="text-xs font-semibold text-[#9E7D38]">
                    Save {savingsPct}%
                  </span>
                </>
              )}
            </div>

            <p className="text-sm text-[#3F3F46] leading-relaxed mb-6">
              {selectedProduct.description}
            </p>

            {/* Color Selection */}
            {selectedProduct.colors.length > 0 && (
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#52525B] mb-2">
                  Finish: <span className="text-[#111113]">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedProduct.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        selectedColor === color
                          ? 'bg-[#111113] text-white border-[#111113]'
                          : 'bg-white text-[#111113] border-[#E7E5DF] hover:border-[#111113]'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* RAM Options (if specified) */}
            {selectedProduct.ramOptions && selectedProduct.ramOptions.length > 0 && (
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#52525B] mb-2">
                  Memory (RAM)
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedProduct.ramOptions.map((ram) => (
                    <span
                      key={ram}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E7E5DF] bg-[#FAFAFA] text-[#111113]"
                    >
                      {ram}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Storage Selection */}
            {selectedProduct.storageOptions.length > 0 && (
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#52525B] mb-2">
                  Capacity / Edition: <span className="text-[#111113]">{selectedStorage}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedProduct.storageOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedStorage(opt)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedStorage === opt
                          ? 'bg-[#111113] text-[#DFBE6F] border-[#111113]'
                          : 'bg-white text-[#111113] border-[#E7E5DF] hover:border-[#111113]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <div className="inline-flex items-center border border-[#E7E5DF] rounded-lg bg-[#FAFAFA]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-[#111113] hover:bg-[#F4F3EF] rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, selectedProduct.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="p-3 text-[#111113] hover:bg-[#F4F3EF] rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={selectedProduct.stock <= 0}
                onClick={() => {
                  addToCart(selectedProduct, selectedColor, selectedStorage, qty);
                  setSelectedProduct(null);
                }}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#27272A] disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#DFBE6F]" />
                Add to Bag
              </button>

              <button
                type="button"
                disabled={selectedProduct.stock <= 0}
                onClick={handleBuyNow}
                className="inline-flex items-center justify-center px-5 py-3.5 rounded-lg bg-[#C69C46] text-[#111113] text-sm font-semibold hover:bg-[#DFBE6F] disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] transition-colors cursor-pointer"
              >
                Buy Now
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pb-6 border-b border-[#E7E5DF]">
              <button
                type="button"
                onClick={() => void toggleFavorite(selectedProduct.id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E7E5DF] text-xs font-medium text-[#111113] hover:bg-[#F4F3EF] cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C69C46] text-[#C69C46]' : ''}`} />
                {isFav ? 'Saved in Favorites' : 'Save to Favorites'}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Ask on WhatsApp
              </a>
            </div>

            {/* Trust Summary */}
            <div className="py-4 space-y-2 text-xs text-[#52525B]">
              <p className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#9E7D38]" />
                Cash on Delivery &amp; Verified Bank Transfer supported
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#9E7D38]" />
                Factory-sealed authentic unit with official warranty
              </p>
            </div>

            {/* Product Customer Reviews & Review Submission */}
            <div className="mt-4 pt-5 border-t border-[#E7E5DF]">
              <h3 className="font-display text-base font-semibold text-[#111113] mb-3">
                Customer Reviews ({productReviews.length})
              </h3>

              {productReviews.length > 0 && (
                <div className="space-y-3 mb-5 max-h-48 overflow-y-auto pr-1">
                  {productReviews.map((rev) => (
                    <div key={rev.id} className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E7E5DF]">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-[#111113]">{rev.authorName}</span>
                        <span className="inline-flex items-center gap-0.5 text-xs text-[#9E7D38] font-medium">
                          <Star className="w-3.5 h-3.5 fill-[#C69C46] text-[#C69C46]" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="text-xs text-[#52525B] leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}

              {user ? (
                <form onSubmit={handleReviewSubmit} className="space-y-3 bg-[#FAFAFA] p-4 rounded-xl border border-[#E7E5DF]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111113]">Write a Review</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRatingInput(star)}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= ratingInput
                                ? 'fill-[#C69C46] text-[#C69C46]'
                                : 'text-[#D4D4D8]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder="Share your experience with this device..."
                      className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#E7E5DF] text-xs focus:outline-none focus:border-[#111113]"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="px-4 py-2 rounded-lg bg-[#111113] text-white text-xs font-medium hover:bg-[#27272A] cursor-pointer"
                    >
                      {submittingReview ? 'Posting...' : 'Post'}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="text-xs font-medium text-[#9E7D38] hover:underline cursor-pointer"
                >
                  Sign in with Google to leave a verified review
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
