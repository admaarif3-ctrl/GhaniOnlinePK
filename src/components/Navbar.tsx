import React, { useEffect, useMemo, useState } from 'react';
import {
  Globe,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { formatSafeIdentityName } from '../lib/firebase';
import { BrandLogo, ProductImage } from './ProductVisual';

export function Navbar() {
  const {
    view,
    setView,
    activePageSlug,
    openCmsPage,
    isAdmin,
    user,
    resolvedUserEmail,
    cartCount,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    products,
    setSelectedProduct,
    openCatalogWithFilter,
    settings,
    formatPrice,
    language,
    setLanguage,
    t,
    tCategory,
    getLocalizedProduct,
  } = useStore();

  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const primaryColor = settings.primaryColor || '#09090B';
  const accentColor = settings.accentColor || '#DC2626';

  const quickResults = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 5);
    return products
      .filter((p) => {
        const loc = getLocalizedProduct(p);
        return (
          p.name.toLowerCase().includes(q) ||
          loc.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [quickQuery, products, getLocalizedProduct]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSearchOpen]);

  const navigate = (nextView: typeof view) => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLabel = (custom: string | undefined, key: string) => {
    if (language === 'en' && custom?.trim()) return custom;
    return t(key);
  };

  const safeAccountLabel = user
    ? formatSafeIdentityName(user.displayName, resolvedUserEmail || user.email, t('account')).split(' ')[0]
    : t('account');

  return (
    <>
      <div className="sticky top-0 z-40">
        {bannerVisible && settings.announcementText && (
          <div
            style={{ backgroundColor: primaryColor }}
            className="text-zinc-100 text-xs py-2 px-4 flex items-center justify-center relative border-b border-white/10"
          >
            <p className="truncate max-w-2xl text-center tracking-wide">
              {language === 'en' ? settings.announcementText : t('currencyPkrNotice')}
            </p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <header className="bg-white/95 backdrop-blur-md border-b border-[#E4E4E7]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-4">
            {/* Zone 1: Official Brand Logo */}
            <button
              type="button"
              onClick={() => navigate('home')}
              className="text-start focus-visible:outline-2 focus-visible:outline-[#DC2626] rounded-lg cursor-pointer shrink-0"
            >
              <BrandLogo />
            </button>

            {/* Zone 2: Concise Single-Line Navigation Links */}
            <nav
              aria-label="Primary"
              className="hidden xl:flex items-center gap-5 text-sm font-medium text-[#52525B]"
            >
              <button
                type="button"
                onClick={() => navigate('home')}
                style={view === 'home' ? { borderColor: accentColor } : undefined}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  view === 'home'
                    ? 'text-[#09090B] font-semibold'
                    : 'border-transparent hover:text-[#09090B] hover:border-[#D4D4D8]'
                }`}
              >
                {navLabel(settings.navConfig?.homeLabel, 'home')}
              </button>
              <button
                type="button"
                onClick={() =>
                  openCatalogWithFilter({
                    category: 'All',
                    brand: 'All',
                    collectionTag: 'all',
                    search: '',
                  })
                }
                style={view === 'catalog' ? { borderColor: accentColor } : undefined}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  view === 'catalog'
                    ? 'text-[#09090B] font-semibold'
                    : 'border-transparent hover:text-[#09090B] hover:border-[#D4D4D8]'
                }`}
              >
                {navLabel(settings.navConfig?.shopLabel, 'shopAll')}
              </button>
              {settings.navConfig?.showOffers !== false && (
                <button
                  type="button"
                  onClick={() =>
                    openCatalogWithFilter({
                      category: 'All',
                      brand: 'All',
                      collectionTag: 'specialOffer',
                    })
                  }
                  className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#09090B] hover:border-[#D4D4D8] transition-colors cursor-pointer"
                >
                  {navLabel(settings.navConfig?.offersLabel, 'offers')}
                </button>
              )}
              {settings.navConfig?.showAbout !== false && (
                <button
                  type="button"
                  onClick={() => openCmsPage('about')}
                  style={
                    view === 'page' && activePageSlug === 'about'
                      ? { borderColor: accentColor }
                      : undefined
                  }
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    view === 'page' && activePageSlug === 'about'
                      ? 'text-[#09090B] font-semibold'
                      : 'border-transparent hover:text-[#09090B] hover:border-[#D4D4D8]'
                  }`}
                >
                  {navLabel(settings.navConfig?.aboutLabel, 'about')}
                </button>
              )}
              {settings.navConfig?.showContact !== false && (
                <button
                  type="button"
                  onClick={() => openCmsPage('contact')}
                  style={
                    view === 'page' && activePageSlug === 'contact'
                      ? { borderColor: accentColor }
                      : undefined
                  }
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    view === 'page' && activePageSlug === 'contact'
                      ? 'text-[#09090B] font-semibold'
                      : 'border-transparent hover:text-[#09090B] hover:border-[#D4D4D8]'
                  }`}
                >
                  {navLabel(settings.navConfig?.contactLabel, 'contact')}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('account')}
                style={view === 'account' ? { borderColor: accentColor } : undefined}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  view === 'account'
                    ? 'text-[#09090B] font-semibold'
                    : 'border-transparent hover:text-[#09090B] hover:border-[#D4D4D8]'
                }`}
              >
                {navLabel(settings.navConfig?.accountLabel, 'account')}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  style={view === 'admin' ? { borderColor: accentColor } : undefined}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-[#DC2626] hover:border-[#DC2626] transition-colors font-semibold cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {t('admin')}
                </button>
              )}
            </nav>

            {/* Zone 3: Language Selector + Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Language Switcher (Desktop & Tablet) */}
              <div
                role="group"
                aria-label={t('languageLabel')}
                className="hidden md:inline-flex items-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-0.5"
              >
                <Globe className="w-3.5 h-3.5 text-[#DC2626] ms-1.5 me-1 shrink-0" />
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLanguage(opt.code)}
                    aria-pressed={language === opt.code}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      language === opt.code
                        ? 'bg-[#09090B] text-white'
                        : 'text-[#52525B] hover:text-[#09090B]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  aria-label={t('admin')}
                  className={`xl:hidden inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    view === 'admin'
                      ? 'bg-[#09090B] text-white border-[#09090B]'
                      : 'bg-white text-[#DC2626] border-[#FECACA] hover:bg-[#FEF2F2]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span className="hidden sm:inline">{t('admin')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search catalog"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm text-[#52525B] hover:text-[#09090B] hover:bg-[#F4F4F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span className="hidden 2xl:inline">{t('searchPlaceholder').split(' ')[0]}</span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  aria-label={t('account')}
                  className="hidden sm:inline-flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 text-[#DC2626]" />
                  <span className="max-w-[100px] truncate">{safeAccountLabel}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs sm:text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 text-[#DC2626]" />
                  <span className="hidden sm:inline">{t('signIn')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#EF4444]" />
                <span className="hidden sm:inline">{t('cart')}</span>
                <span className="tabular-nums text-[#F87171] font-semibold">
                  ({cartCount})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="xl:hidden p-2 rounded-lg text-[#09090B] hover:bg-[#F4F4F5] cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu Drawer */}
          {mobileMenuOpen && (
            <div className="xl:hidden border-t border-[#E4E4E7] bg-white px-4 py-4 space-y-2">
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] mb-2">
                <span className="text-xs font-semibold text-[#52525B] inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#DC2626]" />
                  {t('languageLabel')}
                </span>
                <div className="inline-flex items-center gap-1">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setLanguage(opt.code)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                        language === opt.code
                          ? 'bg-[#09090B] text-white'
                          : 'bg-white border border-[#E4E4E7] text-[#52525B]'
                      }`}
                    >
                      {opt.nativeLabel}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('home')}
                className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5]"
              >
                {navLabel(settings.navConfig?.homeLabel, 'home')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openCatalogWithFilter({ category: 'All', brand: 'All', collectionTag: 'all' });
                }}
                className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5]"
              >
                {navLabel(settings.navConfig?.shopLabel, 'shopAll')}
              </button>
              {settings.navConfig?.showOffers !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCatalogWithFilter({ category: 'All', collectionTag: 'specialOffer' });
                  }}
                  className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5]"
                >
                  {navLabel(settings.navConfig?.offersLabel, 'offers')}
                </button>
              )}
              {settings.navConfig?.showAbout !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCmsPage('about');
                  }}
                  className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5]"
                >
                  {navLabel(settings.navConfig?.aboutLabel, 'about')}
                </button>
              )}
              {settings.navConfig?.showContact !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCmsPage('contact');
                  }}
                  className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5]"
                >
                  {navLabel(settings.navConfig?.contactLabel, 'contact')}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('account')}
                className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5]"
              >
                {navLabel(settings.navConfig?.accountLabel, 'account')}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2]"
                >
                  {t('adminDashboardTitle')}
                </button>
              )}
              {!user && (
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-semibold bg-[#09090B] text-white"
                >
                  {t('signIn')} / {t('account')}
                </button>
              )}
            </div>
          )}
        </header>
      </div>

      {/* Instant Search Overlay */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="bg-white w-full max-w-2xl rounded-2xl border border-[#E4E4E7] shadow-2xl overflow-hidden animate-settle"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchOpen(false);
                openCatalogWithFilter({ search: quickQuery, category: 'All', brand: 'All' });
              }}
              className="flex items-center gap-3 px-5 py-4 border-b border-[#E4E4E7]"
            >
              <Search className="w-5 h-5 text-[#71717A] shrink-0" />
              <input
                type="text"
                autoFocus
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full text-sm sm:text-base text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none"
              />
              {quickQuery && (
                <button
                  type="button"
                  onClick={() => setQuickQuery('')}
                  className="text-xs text-[#71717A] hover:text-[#09090B] cursor-pointer"
                >
                  {t('clearFilters')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 rounded-lg text-[#71717A] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            <div className="divide-y divide-[#F4F4F5] max-h-96 overflow-y-auto">
              {quickResults.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#71717A]">
                  {t('noProductsMatch')}
                </div>
              ) : (
                quickResults.map((item) => {
                  const localized = getLocalizedProduct(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSelectedProduct(item);
                      }}
                      className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-[#FAFAFA] transition-colors text-start cursor-pointer"
                    >
                      <div className="w-14 h-12 rounded-lg overflow-hidden bg-[#F4F4F5] shrink-0">
                        <ProductImage src={item.images[0]} alt={localized.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-[#71717A] uppercase tracking-wider">
                          {item.brand} · {tCategory(item.category)}
                        </p>
                        <p className="text-sm font-semibold text-[#09090B] truncate">
                          {localized.name}
                        </p>
                      </div>
                      <div className="text-end shrink-0">
                        <p className="text-sm font-semibold text-[#09090B] tabular-nums ltr-price">
                          {formatPrice(item.discountedPrice)}
                        </p>
                        {item.originalPrice > item.discountedPrice && (
                          <p className="text-xs text-[#A1A1AA] line-through tabular-nums ltr-price">
                            {formatPrice(item.originalPrice)}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="bg-[#FAFAFA] px-5 py-3 border-t border-[#E4E4E7] flex items-center justify-between text-xs text-[#71717A]">
              <span>{t('currencyPkrNotice')}</span>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  openCatalogWithFilter({ search: quickQuery, category: 'All', brand: 'All' });
                }}
                className="font-semibold text-[#DC2626] hover:text-[#09090B] cursor-pointer"
              >
                {t('exploreCatalog')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
