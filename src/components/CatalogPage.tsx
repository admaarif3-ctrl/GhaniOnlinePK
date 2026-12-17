import React, { useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

export function CatalogPage() {
  const {
    products,
    categories,
    filters,
    setFilters,
    formatPrice,
    settings,
    t,
    tCategory,
    getLocalizedProduct,
  } = useStore();
  const catalogCeiling = useMemo(() => {
    const highest = products.reduce((max, p) => Math.max(max, p.discountedPrice), 0);
    return Math.max(10000, Math.ceil(highest / 5000) * 5000);
  }, [products]);
  const [maxPriceOverride, setMaxPriceOverride] = useState<number | null>(null);
  const maxPrice = maxPriceOverride !== null ? Math.min(maxPriceOverride, catalogCeiling) : catalogCeiling;
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const brands = useMemo(() => {
    const set = new Set<string>(products.map((p) => p.brand));
    return ['All', ...Array.from(set).sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (filters.category !== 'All' && p.category !== filters.category) return false;
      if (filters.brand !== 'All' && p.brand !== filters.brand) return false;
      if (filters.collectionTag !== 'all' && !p[filters.collectionTag]) return false;
      if (filters.inStockOnly && p.stock <= 0) return false;
      if (p.discountedPrice > maxPrice) return false;
      if (q) {
        const loc = getLocalizedProduct(p);
        const hay = `${p.name} ${loc.name} ${p.brand} ${p.category} ${p.description} ${loc.description} ${Object.values(p.specifications).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (filters.sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.discountedPrice - b.discountedPrice);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.discountedPrice - a.discountedPrice);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case 'discount':
        sorted.sort((a, b) => {
          const da = (a.originalPrice - a.discountedPrice) / Math.max(1, a.originalPrice);
          const db = (b.originalPrice - b.discountedPrice) / Math.max(1, b.originalPrice);
          return db - da;
        });
        break;
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
        break;
    }
    return sorted;
  }, [products, filters, maxPrice, getLocalizedProduct]);

  const resetAll = () => {
    setFilters({
      search: '',
      category: 'All',
      brand: 'All',
      sortBy: 'featured',
      collectionTag: 'all',
      inStockOnly: false,
    });
    setMaxPriceOverride(null);
  };

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">
            {t('category')}
          </h3>
          <button
            type="button"
            onClick={resetAll}
            className="text-xs text-[#DC2626] hover:text-[#09090B] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            {t('clearFilters')}
          </button>
        </div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, category: 'All' }))}
            className={`w-full text-start px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              filters.category === 'All'
                ? 'bg-[#09090B] text-white font-medium'
                : 'text-[#52525B] hover:bg-[#F4F4F5]'
            }`}
          >
            {t('allProducts')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, category: cat.name }))}
              className={`w-full text-start px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                filters.category === cat.name
                  ? 'bg-[#09090B] text-white font-medium'
                  : 'text-[#52525B] hover:bg-[#F4F4F5]'
              }`}
            >
              {tCategory(cat.name)}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E4E4E7]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#09090B] mb-3">
          {t('brand')}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {brands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, brand: b }))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                filters.brand === b
                  ? 'bg-[#09090B] text-white border-[#09090B]'
                  : 'bg-white text-[#52525B] border-[#E4E4E7] hover:border-[#09090B]'
              }`}
            >
              {b === 'All' ? tCategory('All') : b}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E4E4E7]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">
            PKR
          </h3>
          <span className="text-xs font-semibold text-[#09090B] tabular-nums ltr-price">
            {formatPrice(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={catalogCeiling}
          step={Math.max(500, Math.round(catalogCeiling / 80))}
          value={maxPrice}
          onChange={(e) => setMaxPriceOverride(Number(e.target.value))}
          className="w-full accent-[#DC2626] cursor-pointer"
        />
      </div>

      <div className="pt-5 border-t border-[#E4E4E7]">
        <label className="flex items-center gap-2.5 text-sm text-[#09090B] cursor-pointer">
          <input
            type="checkbox"
            checked={filters.inStockOnly}
            onChange={(e) => setFilters((f) => ({ ...f, inStockOnly: e.target.checked }))}
            className="rounded accent-[#DC2626]"
          />
          {t('inStock')}
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Search Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E4E4E7] mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#DC2626] font-medium mb-1">
            {settings.storeName} · {t('currencyPkrNotice')}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#09090B]">
            {filters.category === 'All' ? t('allProducts') : tCategory(filters.category)}
          </h1>
          <p className="text-sm text-[#71717A] mt-1 tabular-nums">
            {filteredProducts.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#71717A] absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder={t('searchPlaceholder')}
              className="w-full ps-10 pe-4 py-2.5 rounded-lg bg-white border border-[#E4E4E7] text-sm text-[#09090B] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#71717A]" />
            <select
              aria-label={t('sortBy')}
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  sortBy: e.target.value as typeof filters.sortBy,
                }))
              }
              className="px-3.5 py-2.5 rounded-lg bg-white border border-[#E4E4E7] text-sm text-[#09090B] focus:outline-none focus:border-[#09090B] cursor-pointer"
            >
              <option value="featured">{t('featuredSort')}</option>
              <option value="price-asc">{t('priceLowHigh')}</option>
              <option value="price-desc">{t('priceHighLow')}</option>
              <option value="rating">{t('topRated')}</option>
              <option value="discount">{t('limitedOffers')}</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#09090B] text-white text-sm font-medium cursor-pointer"
          >
            <Filter className="w-4 h-4" />
            {t('filters')}
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-white border border-[#E4E4E7] rounded-2xl p-6 sticky top-24">
          {filterPanel}
        </aside>

        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E4E4E7] rounded-2xl p-12 text-center">
              <p className="font-display text-xl font-semibold text-[#09090B] mb-2">
                {t('noProductsMatch')}
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-4 px-5 py-2.5 rounded-lg bg-[#09090B] text-white text-sm font-medium hover:bg-[#DC2626] transition-colors cursor-pointer"
              >
                {t('clearFilters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden">
          <div className="bg-white w-80 max-w-full h-full p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E4E4E7]">
              <h2 className="font-display text-lg font-semibold">{t('filters')}</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F4F4F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold"
            >
              {t('viewAll')} ({filteredProducts.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
