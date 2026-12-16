import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DEFAULT_SETTINGS, HERO_BANNER_IMAGE } from '../data/seedCatalog';
import { ProductCard } from './ProductCard';
import { ProductImage } from './ProductVisual';

type CollectionTab = 'featured' | 'bestSeller' | 'newArrival' | 'specialOffer' | 'trending';

const COLLECTION_TABS: { key: CollectionTab; label: string }[] = [
  { key: 'featured', label: 'Featured Smartphones' },
  { key: 'bestSeller', label: 'Best Sellers' },
  { key: 'newArrival', label: 'Latest Arrivals' },
  { key: 'specialOffer', label: 'Special Offers' },
  { key: 'trending', label: 'Trending Now' },
];

export function HomePage() {
  const {
    products,
    categories,
    brands,
    campaigns,
    reviews,
    openCatalogWithFilter,
    setSelectedProduct,
    subscribeNewsletter,
    user,
    signInWithGoogle,
    formatPrice,
    settings,
  } = useStore();

  const [activeTab, setActiveTab] = useState<CollectionTab>('featured');
  const [slideIdx, setSlideIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState(user?.email || '');
  const [newsletterFeedback, setNewsletterFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [submittingNews, setSubmittingNews] = useState(false);

  const primaryColor = settings.primaryColor || '#111113';
  const accentColor = settings.accentColor || '#C69C46';
  const visibility = settings.sectionVisibility || DEFAULT_SETTINGS.sectionVisibility!;
  const titles = settings.sectionTitles || DEFAULT_SETTINGS.sectionTitles!;

  const heroSlides = useMemo(() => {
    if (settings.heroSlides && settings.heroSlides.length > 0) {
      return settings.heroSlides;
    }
    return [
      {
        id: 'default-hero',
        eyebrow: settings.heroEyebrow || 'Official Flagship Destination',
        title: settings.heroTitle || 'Flagship Smartphones & Precision Electronics',
        subtitle:
          settings.heroSubtitle ||
          'Curated Apple iPhone, Samsung Galaxy Ultra, Xiaomi Leica, and Titanium Wearables. Sealed official stock with express delivery and Cash on Delivery.',
        image: settings.heroImage || HERO_BANNER_IMAGE,
        ctaLabel: 'Shop Now',
        targetCategory: 'All',
      },
    ];
  }, [settings]);

  useEffect(() => {
    if (slideIdx >= heroSlides.length) {
      setSlideIdx(0);
    }
  }, [heroSlides.length, slideIdx]);

  const currentSlide = heroSlides[slideIdx] || heroSlides[0];

  const showcaseProducts = useMemo(() => {
    const filtered = products.filter((p) => p[activeTab]);
    return (filtered.length > 0 ? filtered : products).slice(0, 6);
  }, [products, activeTab]);

  const flagshipHeroProduct = useMemo(
    () => products.find((p) => p.featured) || products[0],
    [products]
  );

  const featuredBrands = useMemo(() => {
    const list = brands.filter((b) => b.isFeatured);
    return list.length > 0 ? list : brands;
  }, [brands]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingNews(true);
    const res = await subscribeNewsletter(newsletterEmail);
    setNewsletterFeedback(res);
    setSubmittingNews(false);
  };

  return (
    <div>
      {/* 1. Luxury Storefront Hero Multi-Slide Banner */}
      {visibility.hero && currentSlide && (
        <section
          style={{ backgroundColor: primaryColor }}
          className="text-white border-b border-white/10"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-center">
                <p
                  style={{ color: accentColor }}
                  className="text-xs uppercase tracking-[0.2em] font-medium mb-4"
                >
                  {currentSlide.eyebrow}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-balance mb-5">
                  {currentSlide.title}
                </h1>
                <p className="text-base text-zinc-300 leading-relaxed mb-8 max-w-lg">
                  {currentSlide.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      openCatalogWithFilter({
                        category: currentSlide.targetCategory || 'All',
                        brand: 'All',
                        collectionTag: 'all',
                      })
                    }
                    style={{ backgroundColor: accentColor, color: '#111113' }}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                  >
                    {currentSlide.ctaLabel || 'Shop Now'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {flagshipHeroProduct && (
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(flagshipHeroProduct)}
                      className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-white/20 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Inspect {flagshipHeroProduct.name.split(' ').slice(0, 3).join(' ')}
                    </button>
                  )}
                </div>

                {heroSlides.length > 1 && (
                  <div className="flex items-center gap-3 mt-8">
                    <button
                      type="button"
                      aria-label="Previous banner"
                      onClick={() =>
                        setSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                      }
                      className="p-2 rounded-lg border border-white/15 text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1.5">
                      {heroSlides.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          aria-label={`View slide ${idx + 1}`}
                          onClick={() => setSlideIdx(idx)}
                          style={idx === slideIdx ? { backgroundColor: accentColor } : undefined}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            idx === slideIdx ? 'w-7' : 'w-2 bg-white/30 hover:bg-white/50'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      aria-label="Next banner"
                      onClick={() => setSlideIdx((prev) => (prev + 1) % heroSlides.length)}
                      className="p-2 rounded-lg border border-white/15 text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <div className="relative rounded-2xl overflow-hidden border border-white/10 aspect-[16/9] lg:h-full bg-[#18181B]">
                  <img
                    src={currentSlide.image || HERO_BANNER_IMAGE}
                    alt={currentSlide.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-end p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 w-full">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-[#DFBE6F]">
                          2026 Official Flagship Collection
                        </p>
                        <p className="font-display text-lg sm:text-xl font-semibold text-white">
                          Starting from {formatPrice(flagshipHeroProduct?.discountedPrice ?? 999)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openCatalogWithFilter({
                            category: 'All',
                            collectionTag: 'specialOffer',
                          })
                        }
                        className="text-xs font-semibold text-[#DFBE6F] hover:text-white underline underline-offset-4 cursor-pointer"
                      >
                        View Special Offers
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Column Store Guarantee Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-white/10 text-sm">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#DFBE6F] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-white">100% Authentic Sealed</p>
                  <p className="text-xs text-zinc-400">Official manufacturer warranty</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Truck className="w-5 h-5 text-[#DFBE6F] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-white">Express Delivery</p>
                  <p className="text-xs text-zinc-400">
                    Free above {formatPrice(settings.freeDeliveryThreshold)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Award className="w-5 h-5 text-[#DFBE6F] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-white">Flexible Checkout</p>
                  <p className="text-xs text-zinc-400">
                    {settings.estimatedDeliveryTime || 'COD & Bank Transfer'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-[#DFBE6F] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-white">WhatsApp Concierge</p>
                  <p className="text-xs text-zinc-400">Instant device &amp; order support</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 1B. Promotional Campaigns & Homepage Advertisements */}
      {visibility.campaigns && campaigns.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {campaigns.slice(0, 4).map((camp) => (
              <div
                key={camp.id}
                className="relative rounded-2xl overflow-hidden border border-[#E7E5DF] bg-[#111113] text-white min-h-[210px] flex items-center"
              >
                {camp.imageUrl && (
                  <div className="absolute inset-0 opacity-35">
                    <ProductImage src={camp.imageUrl} alt={camp.title} />
                  </div>
                )}
                <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-between gap-4 w-full bg-gradient-to-r from-black/80 via-black/65 to-transparent">
                  <div>
                    <p
                      style={{ color: accentColor }}
                      className="text-[11px] uppercase tracking-[0.18em] font-semibold mb-1.5"
                    >
                      {camp.badgeText} {camp.endDate ? `· Ends ${camp.endDate}` : ''}
                    </p>
                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                      {camp.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-300 mt-1.5 max-w-md line-clamp-2">
                      {camp.subtitle}
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        openCatalogWithFilter({
                          category: camp.targetCategory || 'All',
                          brand: 'All',
                          collectionTag: 'all',
                        })
                      }
                      style={{ backgroundColor: accentColor, color: '#111113' }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold hover:opacity-90 cursor-pointer"
                    >
                      {camp.ctaText || 'Shop Offer'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. Shop by Category */}
      {visibility.categories && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-[#E7E5DF]">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-medium mb-1">
                {titles.categoriesEyebrow}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111113]">
                {titles.categoriesHeading}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openCatalogWithFilter({ category: 'All', brand: 'All' })}
              className="text-sm font-medium text-[#111113] hover:text-[#9E7D38] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Browse All
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  openCatalogWithFilter({
                    category: cat.name,
                    brand: 'All',
                    collectionTag: 'all',
                    search: '',
                  })
                }
                className="group text-left p-4 rounded-xl bg-white border border-[#E7E5DF] hover:border-[#C69C46] hover:shadow-sm transition-all cursor-pointer"
              >
                <p className="font-display text-sm font-semibold text-[#111113] group-hover:text-[#9E7D38] transition-colors truncate">
                  {cat.name}
                </p>
                <p className="text-xs text-[#71717A] mt-1 line-clamp-1">
                  {products.filter((p) => p.category === cat.name).length} items
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. Curated Collections Showcase */}
      {visibility.collections && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-medium mb-1">
                {titles.collectionsEyebrow}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111113]">
                {COLLECTION_TABS.find((t) => t.key === activeTab)?.label}
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Product collections"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F4F3EF] rounded-xl border border-[#E7E5DF]"
            >
              {COLLECTION_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={activeTab === tab.key ? { backgroundColor: primaryColor } : undefined}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === tab.key
                      ? 'text-white shadow-xs'
                      : 'text-[#52525B] hover:text-[#111113]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {showcaseProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() =>
                openCatalogWithFilter({
                  category: 'All',
                  brand: 'All',
                  collectionTag: activeTab,
                })
              }
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#111113] text-sm font-semibold text-[#111113] hover:bg-[#111113] hover:text-white transition-colors cursor-pointer"
            >
              Explore All {COLLECTION_TABS.find((t) => t.key === activeTab)?.label}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* 4. Featured Brands & Verified Customer Reviews */}
      {(visibility.brands || visibility.reviews) && (
        <section className="bg-white border-y border-[#E7E5DF] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {visibility.brands && (
              <>
                <div className="mb-10">
                  <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-medium mb-1">
                    {titles.brandsEyebrow}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111113]">
                    {titles.brandsHeading}
                  </h2>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-14">
                  {featuredBrands.map((brand) => (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() =>
                        openCatalogWithFilter({
                          brand: brand.name,
                          category: 'All',
                          collectionTag: 'all',
                        })
                      }
                      className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E7E5DF] hover:border-[#C69C46] hover:bg-white transition-all text-center cursor-pointer"
                    >
                      <p className="font-display text-base font-semibold text-[#111113]">
                        {brand.name}
                      </p>
                      <p className="text-[11px] text-[#71717A] mt-0.5 truncate">{brand.tagline}</p>
                    </button>
                  ))}
                </div>
              </>
            )}

            {visibility.reviews && (
              <div className={visibility.brands ? 'pt-12 border-t border-[#E7E5DF]' : ''}>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-medium mb-1">
                      {titles.reviewsEyebrow}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#111113]">
                      {titles.reviewsHeading}
                    </h2>
                  </div>
                  <p className="text-sm text-[#52525B] tabular-nums">
                    4.9 / 5.0 average store rating across{' '}
                    {products.reduce((s, p) => s + p.reviewCount, 0).toLocaleString()} orders
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {reviews.slice(0, 3).map((rev) => (
                    <div
                      key={rev.id}
                      className="p-6 rounded-2xl bg-[#FAFAFA] border border-[#E7E5DF] flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-1 mb-3">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`w-4 h-4 ${
                                idx < rev.rating
                                  ? 'fill-[#C69C46] text-[#C69C46]'
                                  : 'text-[#D4D4D8]'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm text-[#27272A] leading-relaxed mb-4">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      </div>
                      <p className="text-xs font-medium text-[#71717A]">
                        {rev.authorName} · Verified Buyer
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. Newsletter Subscription */}
      {visibility.newsletter && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div
            style={{ backgroundColor: primaryColor }}
            className="text-white rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8"
          >
            <div className="max-w-xl">
              <p
                style={{ color: accentColor }}
                className="text-xs uppercase tracking-widest mb-2"
              >
                {titles.newsletterEyebrow}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-2">
                {titles.newsletterHeading}
              </h2>
              <p className="text-sm text-zinc-400">{titles.newsletterSubtitle}</p>
            </div>

            <div className="w-full lg:w-auto lg:min-w-[400px]">
              <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 px-4 py-3 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#DFBE6F]"
                />
                <button
                  type="submit"
                  disabled={submittingNews}
                  style={{ backgroundColor: accentColor, color: '#111113' }}
                  className="px-6 py-3 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                >
                  {submittingNews ? 'Subscribing...' : 'Subscribe'}
                </button>
              </form>
              {newsletterFeedback && (
                <div className="mt-3 flex items-center gap-2 text-xs">
                  {newsletterFeedback.ok ? (
                    <span className="text-[#DFBE6F] inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      {newsletterFeedback.message}
                    </span>
                  ) : (
                    <div className="flex items-center gap-3 text-amber-300">
                      <span>{newsletterFeedback.message}</span>
                      {!user && (
                        <button
                          type="button"
                          onClick={() => void signInWithGoogle()}
                          className="underline font-semibold text-white cursor-pointer"
                        >
                          Sign in now
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
