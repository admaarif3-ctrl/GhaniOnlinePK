import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { ProductImage } from './ProductVisual';

export function ProductCard({ product }: { product: Product }) {
  const {
    setSelectedProduct,
    addToCart,
    favorites,
    toggleFavorite,
    formatPrice,
    t,
    tCategory,
    getLocalizedProduct,
  } = useStore();
  const isFav = favorites.includes(product.id);
  const localized = getLocalizedProduct(product);

  const hasDiscount = product.originalPrice > product.discountedPrice;
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice - product.discountedPrice) / product.originalPrice) * 100)
    : 0;

  return (
    <article className="group bg-white border border-[#E4E4E7] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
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
        className="relative aspect-[4/3] bg-[#F4F4F5] overflow-hidden cursor-pointer"
      >
        <ProductImage
          src={product.images[0]}
          alt={localized.name}
          fallbackLabel={localized.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {product.condition && (
          <span className="absolute top-3 start-3 px-2.5 py-1 rounded-full bg-black/80 text-white text-[10px] font-semibold tracking-wider backdrop-blur-xs z-10">
            {product.condition === 'Used' ? 'USED' : 'BRAND NEW'}
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleFavorite(product.id);
          }}
          aria-label={isFav ? `Remove ${localized.name} from favorites` : `Save ${localized.name} to favorites`}
          className="absolute top-3 end-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-xs border border-[#E4E4E7] flex items-center justify-center text-[#09090B] hover:bg-white transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${
              isFav ? 'fill-[#DC2626] text-[#DC2626]' : 'text-[#52525B]'
            }`}
          />
        </button>
      </div>

      {/* Card Content */}
      <div className="p-5 flex-1 flex flex-col">
        <p className="text-[11px] uppercase tracking-wider text-[#71717A] mb-1.5 truncate">
          {product.brand} · {tCategory(product.category)}
          {product.stock <= 0 ? ` · ${t('outOfStock')}` : product.stock <= 5 ? ` · ${t('lowStock')} (${product.stock})` : ''}
        </p>

        <h3
          onClick={() => setSelectedProduct(product)}
          className="font-display text-base font-semibold text-[#09090B] leading-snug mb-2 cursor-pointer group-hover:text-[#DC2626] transition-colors line-clamp-2"
        >
          {localized.name}
        </h3>

        <div className="flex items-center gap-2 text-xs text-[#52525B] mb-4">
          <span className="inline-flex items-center gap-1 text-[#09090B] font-medium">
            <Star className="w-3.5 h-3.5 fill-[#DC2626] text-[#DC2626]" />
            <span className="tabular-nums">{product.rating.toFixed(1)}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{product.reviewCount} {t('customerReviewsHeading')}</span>
          {product.storageOptions[0] && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{product.storageOptions[0]}</span>
            </>
          )}
        </div>

        <div className="mt-auto pt-3 border-t border-[#F4F4F5] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold text-[#09090B] tabular-nums ltr-price">
                {formatPrice(product.discountedPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-[#A1A1AA] line-through tabular-nums ltr-price">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
            </div>
            {hasDiscount && (
              <p className="text-[11px] font-medium text-[#DC2626] tabular-nums">
                {t('saveAmount')} {discountPct}%
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#09090B] text-white text-xs font-medium hover:bg-[#DC2626] disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock > 0 ? t('addToCart') : t('outOfStock')}
          </button>
        </div>
      </div>
    </article>
  );
}
