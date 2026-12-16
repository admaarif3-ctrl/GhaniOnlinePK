import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { ProductImage } from './ProductVisual';

export function ProductCard({ product }: { product: Product }) {
  const { setSelectedProduct, addToCart, favorites, toggleFavorite, formatPrice } = useStore();
  const isFav = favorites.includes(product.id);

  const hasDiscount = product.originalPrice > product.discountedPrice;
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice - product.discountedPrice) / product.originalPrice) * 100)
    : 0;

  return (
    <article className="group bg-white border border-[#E7E5DF] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      {/* Studio Image Surface */}
      <div
        onClick={() => setSelectedProduct(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedProduct(product);
          }
        }}
        className="relative aspect-[4/3] bg-[#F4F3EF] overflow-hidden cursor-pointer"
      >
        <ProductImage
          src={product.images[0]}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleFavorite(product.id);
          }}
          aria-label={isFav ? `Remove ${product.name} from favorites` : `Save ${product.name} to favorites`}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-xs border border-[#E7E5DF] flex items-center justify-center text-[#111113] hover:bg-white transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${
              isFav ? 'fill-[#C69C46] text-[#C69C46]' : 'text-[#52525B]'
            }`}
          />
        </button>
      </div>

      {/* Card Content */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata kicker */}
        <p className="text-[11px] uppercase tracking-wider text-[#71717A] mb-1.5 truncate">
          {product.brand} · {product.category}
          {product.stock <= 0 ? ' · Out of Stock' : product.stock <= 5 ? ` · Only ${product.stock} left` : ''}
        </p>

        {/* Title */}
        <h3
          onClick={() => setSelectedProduct(product)}
          className="font-display text-base font-semibold text-[#111113] leading-snug mb-2 cursor-pointer group-hover:text-[#9E7D38] transition-colors line-clamp-2"
        >
          {product.name}
        </h3>

        {/* Rating & Variant Summary */}
        <div className="flex items-center gap-2 text-xs text-[#52525B] mb-4">
          <span className="inline-flex items-center gap-1 text-[#111113] font-medium">
            <Star className="w-3.5 h-3.5 fill-[#C69C46] text-[#C69C46]" />
            <span className="tabular-nums">{product.rating.toFixed(1)}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{product.reviewCount} reviews</span>
          {product.storageOptions[0] && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{product.storageOptions[0]}</span>
            </>
          )}
        </div>

        {/* Price + Action Baseline */}
        <div className="mt-auto pt-3 border-t border-[#F4F3EF] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold text-[#111113] tabular-nums">
                {formatPrice(product.discountedPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-[#A1A1AA] line-through tabular-nums">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
            </div>
            {hasDiscount && (
              <p className="text-[11px] font-medium text-[#9E7D38] tabular-nums">
                Save {discountPct}%
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111113] text-white text-xs font-medium hover:bg-[#9E7D38] disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock > 0 ? 'Add to Bag' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
}
