import React, { useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

export function CatalogPage() {
  const { products, categories, filters, setFilters, formatPrice, settings } = useStore();
  const catalogCeiling = useMemo(() => {
    const highest = products.reduce((max, p) => Math.max(max, p.discountedPrice), 0);
    return Math.max(2000, Math.ceil(highest / 100) * 100);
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
        const hay = `${p.name} ${p.brand} ${p.category} ${p.description} ${Object.values(p.specifications).join(' ')}`.toLowerCase();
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
          const da = (a.originalPrice - a.discountedPrice) / a.originalPrice;
          const db = (b.originalPrice - b.discountedPrice) / b.originalPrice;
          return db - da;
        });
        break;
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
        break;
    }
    return sorted;
  }, [products, filters, maxPrice]);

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
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111113]">
            Categories
          </h3>
          <button
            type="button"
            onClick={resetAll}
            className="text-xs text-[#9E7D38] hover:text-[#111113] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, category: 'All' }))}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              filters.category === 'All'
                ? 'bg-[#111113] text-white font-medium'
                : 'text-[#52525B] hover:bg-[#F4F3EF]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, category: cat.name }))}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                filters.category === cat.name
                  ? 'bg-[#111113] text-white font-medium'
                  : 'text-[#52525B] hover:bg-[#F4F3EF]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E7E5DF]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111113] mb-3">
          Brand
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {brands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, brand: b }))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                filters.brand === b
                  ? 'bg-[#111113] text-white border-[#111113]'
                  : 'bg-white text-[#52525B] border-[#E7E5DF] hover:border-[#111113]'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E7E5DF]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111113]">
            Max Price
          </h3>
          <span className="text-xs font-semibold text-[#111113] tabular-nums">
            {formatPrice(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={catalogCeiling}
          step={Math.max(25, Math.round(catalogCeiling / 80))}
          value={maxPrice}
          onChange={(e) => setMaxPriceOverride(Number(e.target.value))}
          className="w-full accent-[#C69C46] cursor-pointer"
        />
      </div>

      <div className="pt-5 border-t border-[#E7E5DF]">
        <label className="flex items-center gap-2.5 text-sm text-[#111113] cursor-pointer">
          <input
            type="checkbox"
            checked={filters.inStockOnly}
            onChange={(e) => setFilters((f) => ({ ...f, inStockOnly: e.target.checked }))}
            className="rounded accent-[#C69C46]"
          />
          In stock only
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Search Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E7E5DF] mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-medium mb-1">
            {settings.storeName} Catalog
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#111113]">
            {filters.category === 'All' ? 'All Smartphones & Electronics' : filters.category}
          </h1>
          <p className="text-sm text-[#71717A] mt-1 tabular-nums">
            Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'device' : 'devices'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search models, specs, brands..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#E7E5DF] text-sm text-[#111113] focus:outline-none focus:border-[#111113]"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#71717A]" />
            <select
              aria-label="Sort products"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  sortBy: e.target.value as typeof filters.sortBy,
                }))
              }
              className="px-3.5 py-2.5 rounded-lg bg-white border border-[#E7E5DF] text-sm text-[#111113] focus:outline-none focus:border-[#111113] cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
              <option value="discount">Biggest Savings</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111113] text-white text-sm font-medium cursor-pointer"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-white border border-[#E7E5DF] rounded-2xl p-6 sticky top-24">
          {filterPanel}
        </aside>

        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E7E5DF] rounded-2xl p-12 text-center">
              <p className="font-display text-xl font-semibold text-[#111113] mb-2">
                No matching products found
              </p>
              <p className="text-sm text-[#71717A] mb-6">
                Try clearing your filters or searching a different brand or category.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="px-5 py-2.5 rounded-lg bg-[#111113] text-white text-sm font-medium hover:bg-[#27272A] cursor-pointer"
              >
                Reset All Filters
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
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E7E5DF]">
              <h2 className="font-display text-lg font-semibold">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full py-3 rounded-lg bg-[#111113] text-white text-sm font-semibold"
            >
              Show {filteredProducts.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
