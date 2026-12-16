import React, { useEffect, useMemo, useState } from 'react';
import {
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo, ProductImage } from './ProductVisual';

export function Navbar() {
  const {
    view,
    setView,
    activePageSlug,
    openCmsPage,
    isAdmin,
    user,
    cartCount,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    products,
    setSelectedProduct,
    openCatalogWithFilter,
    settings,
    formatPrice,
    signInWithGoogle,
  } = useStore();

  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const primaryColor = settings.primaryColor || '#111113';
  const accentColor = settings.accentColor || '#C69C46';

  const quickResults = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 5);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [quickQuery, products]);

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

  return (
    <>
      <div className="sticky top-0 z-40">
        {bannerVisible && settings.announcementText && (
          <div
            style={{ backgroundColor: primaryColor }}
            className="text-[#E7E5DF] text-xs py-2 px-4 flex items-center justify-center relative border-b border-white/10"
          >
            <p className="truncate max-w-2xl text-center tracking-wide">
              {settings.announcementText}
            </p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <header className="bg-white/95 backdrop-blur-md border-b border-[#E7E5DF]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => navigate('home')}
              className="text-left focus-visible:outline-2 focus-visible:outline-[#C69C46] rounded-lg cursor-pointer shrink-0"
            >
              <BrandLogo />
            </button>

            {/* Zone 2: Concise Single-Line Navigation Links */}
            <nav
              aria-label="Primary"
              className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#52525B]"
            >
              <button
                type="button"
                onClick={() => navigate('home')}
                style={view === 'home' ? { borderColor: accentColor } : undefined}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  view === 'home'
                    ? 'text-[#111113]'
                    : 'border-transparent hover:text-[#111113] hover:border-[#D4D4D8]'
                }`}
              >
                {settings.navConfig?.homeLabel || 'Home'}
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
                    ? 'text-[#111113]'
                    : 'border-transparent hover:text-[#111113] hover:border-[#D4D4D8]'
                }`}
              >
                {settings.navConfig?.shopLabel || 'Shop All'}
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
                  className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#111113] hover:border-[#D4D4D8] transition-colors cursor-pointer"
                >
                  {settings.navConfig?.offersLabel || 'Offers'}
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
                      ? 'text-[#111113]'
                      : 'border-transparent hover:text-[#111113] hover:border-[#D4D4D8]'
                  }`}
                >
                  {settings.navConfig?.aboutLabel || 'About'}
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
                      ? 'text-[#111113]'
                      : 'border-transparent hover:text-[#111113] hover:border-[#D4D4D8]'
                  }`}
                >
                  {settings.navConfig?.contactLabel || 'Contact'}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('account')}
                style={view === 'account' ? { borderColor: accentColor } : undefined}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  view === 'account'
                    ? 'text-[#111113]'
                    : 'border-transparent hover:text-[#111113] hover:border-[#D4D4D8]'
                }`}
              >
                {settings.navConfig?.accountLabel || 'Account'}
              </button>
              <button
                type="button"
                onClick={() => navigate('admin')}
                style={view === 'admin' ? { borderColor: accentColor } : undefined}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  view === 'admin'
                    ? 'text-[#9E7D38]'
                    : 'text-[#9E7D38] border-transparent hover:border-[#C69C46]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                {isAdmin ? 'Control Panel' : 'Admin'}
              </button>
            </nav>

            {/* Zone 3: Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('admin')}
                aria-label="Open Control Panel"
                className={`lg:hidden inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'admin'
                    ? 'bg-[#111113] text-[#DFBE6F] border-[#111113]'
                    : 'bg-[#FAFAFA] text-[#9E7D38] border-[#C69C46]/50 hover:bg-[#F4F3EF]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isAdmin ? 'Control Panel' : 'Admin'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search catalog"
                className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-lg text-sm text-[#52525B] hover:text-[#111113] hover:bg-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span className="hidden sm:inline">Search</span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  aria-label="Customer Account"
                  className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-[#111113] hover:bg-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 text-[#9E7D38]" />
                  <span className="max-w-[110px] truncate">
                    {user.displayName?.split(' ')[0] || 'Account'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-medium text-[#111113] hover:bg-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4" />
                  <span className="hidden xs:inline sm:inline">Sign In</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#DFBE6F]" />
                <span className="hidden sm:inline">Bag</span>
                <span className="tabular-nums text-[#DFBE6F] font-semibold">
                  ({cartCount})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="lg:hidden p-2 rounded-lg text-[#111113] hover:bg-[#F4F3EF] cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-[#E7E5DF] bg-white px-4 py-4 space-y-2">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#111113] hover:bg-[#F4F3EF]"
              >
                {settings.navConfig?.homeLabel || 'Home'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openCatalogWithFilter({ category: 'All', brand: 'All', collectionTag: 'all' });
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#111113] hover:bg-[#F4F3EF]"
              >
                {settings.navConfig?.shopLabel || 'Shop All'}
              </button>
              {settings.navConfig?.showOffers !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCatalogWithFilter({ category: 'All', collectionTag: 'specialOffer' });
                  }}
                  className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#111113] hover:bg-[#F4F3EF]"
                >
                  {settings.navConfig?.offersLabel || 'Offers'}
                </button>
              )}
              {settings.navConfig?.showAbout !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCmsPage('about');
                  }}
                  className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#111113] hover:bg-[#F4F3EF]"
                >
                  {settings.navConfig?.aboutLabel || 'About'}
                </button>
              )}
              {settings.navConfig?.showContact !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCmsPage('contact');
                  }}
                  className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#111113] hover:bg-[#F4F3EF]"
                >
                  {settings.navConfig?.contactLabel || 'Contact'}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('account')}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#111113] hover:bg-[#F4F3EF]"
              >
                {settings.navConfig?.accountLabel || 'Account'} &amp; Orders
              </button>
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#9E7D38] hover:bg-[#F4F3EF]"
              >
                {isAdmin ? 'Super Admin Control Panel' : 'Admin Control Panel'}
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void signInWithGoogle();
                  }}
                  className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold bg-[#111113] text-white"
                >
                  Sign In with Google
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
            className="bg-white w-full max-w-2xl rounded-2xl border border-[#E7E5DF] shadow-2xl overflow-hidden animate-settle"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchOpen(false);
                openCatalogWithFilter({ search: quickQuery, category: 'All', brand: 'All' });
              }}
              className="flex items-center gap-3 px-5 py-4 border-b border-[#E7E5DF]"
            >
              <Search className="w-5 h-5 text-[#71717A] shrink-0" />
              <input
                type="text"
                autoFocus
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search iPhone 16 Pro, Galaxy S25 Ultra, AirPods, GaN Charger..."
                className="w-full text-sm sm:text-base text-[#111113] placeholder:text-[#A1A1AA] focus:outline-none"
              />
              {quickQuery && (
                <button
                  type="button"
                  onClick={() => setQuickQuery('')}
                  className="text-xs text-[#71717A] hover:text-[#111113] cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 rounded-lg text-[#71717A] hover:bg-[#F4F3EF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            <div className="divide-y divide-[#F4F3EF] max-h-96 overflow-y-auto">
              {quickResults.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#71717A]">
                  No matching devices found for &ldquo;{quickQuery}&rdquo;.
                </div>
              ) : (
                quickResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSelectedProduct(item);
                    }}
                    className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-[#FAFAFA] transition-colors text-left cursor-pointer"
                  >
                    <div className="w-14 h-12 rounded-lg overflow-hidden bg-[#F4F3EF] shrink-0">
                      <ProductImage src={item.images[0]} alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#71717A] uppercase tracking-wider">
                        {item.brand} · {item.category}
                      </p>
                      <p className="text-sm font-semibold text-[#111113] truncate">
                        {item.name}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-[#111113] tabular-nums">
                        {formatPrice(item.discountedPrice)}
                      </p>
                      {item.originalPrice > item.discountedPrice && (
                        <p className="text-xs text-[#A1A1AA] line-through tabular-nums">
                          {formatPrice(item.originalPrice)}
                        </p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="bg-[#FAFAFA] px-5 py-3 border-t border-[#E7E5DF] flex items-center justify-between text-xs text-[#71717A]">
              <span>Press Enter to view all matching results</span>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  openCatalogWithFilter({ search: quickQuery, category: 'All', brand: 'All' });
                }}
                className="font-semibold text-[#9E7D38] hover:text-[#111113] cursor-pointer"
              >
                Open Full Catalog
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
