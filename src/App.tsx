import React from 'react';
import { ShieldCheck, Wrench, X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { CatalogPage } from './components/CatalogPage';
import { CheckoutPage } from './components/CheckoutPage';
import { AccountPage } from './components/AccountPage';
import { AdminDashboard } from './components/AdminDashboard';
import { CmsPageView } from './components/CmsPageView';
import { CartDrawer } from './components/CartDrawer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { Footer } from './components/Footer';
import { OfficialLogoMark } from './components/ProductVisual';

function ToastStack() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 end-5 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center justify-between gap-3 animate-settle ${
            toast.type === 'error'
              ? 'bg-[#DC2626] text-white border-[#B91C1C]'
              : toast.type === 'info'
              ? 'bg-[#18181B] text-zinc-100 border-zinc-700'
              : 'bg-[#09090B] text-white border-[#DC2626]/60'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function StorefrontShell() {
  const { view, setView, settings, isAdmin, authReady, isRtl, t } = useStore();

  // Route protection: Never show admin dashboard or restricted screen to non-admins
  React.useEffect(() => {
    if (authReady && view === 'admin' && !isAdmin) {
      setView('home');
    }
  }, [authReady, view, isAdmin, setView]);

  // Dynamic document title synchronization
  React.useEffect(() => {
    if (settings.storeName) {
      document.title = `${settings.storeName} — All iPhone, Android Phones, Accessories & Luxury Watches`;
    }
  }, [settings.storeName]);

  const fontPresetVars = React.useMemo((): React.CSSProperties => {
    switch (settings.fontFamily) {
      case 'modern':
        return {
          '--font-display': "'Inter', system-ui, -apple-system, sans-serif",
          '--font-sans': "'Inter', system-ui, -apple-system, sans-serif",
          fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        } as React.CSSProperties;
      case 'editorial':
        return {
          '--font-display': "'Playfair Display', Georgia, serif",
          '--font-sans': "'Lora', Georgia, serif",
          fontFamily: "'Lora', Georgia, serif",
        } as React.CSSProperties;
      case 'tech':
        return {
          '--font-display': "'Space Grotesk', system-ui, sans-serif",
          '--font-sans': "'DM Sans', system-ui, sans-serif",
          fontFamily: "'DM Sans', system-ui, sans-serif",
        } as React.CSSProperties;
      case 'luxury':
      default:
        return {
          '--font-display': "'Outfit', system-ui, -apple-system, sans-serif",
          '--font-sans': "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
          fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        } as React.CSSProperties;
    }
  }, [settings.fontFamily]);

  const showMaintenanceWall = Boolean(settings.maintenanceMode) && !isAdmin && view !== 'admin';

  if (showMaintenanceWall) {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        style={{ ...fontPresetVars, backgroundColor: settings.primaryColor || '#09090B' }}
        className="min-h-screen flex items-center justify-center px-4 text-white"
      >
        <div className="max-w-lg w-full rounded-2xl border border-white/15 bg-white/5 p-8 sm:p-10 text-center space-y-5">
          <OfficialLogoMark sizeClass="w-24 h-24 sm:w-28 sm:h-28" className="mx-auto" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DC2626]/20 border border-[#DC2626]/40 text-[#F87171] text-xs font-semibold">
            <Wrench className="w-3.5 h-3.5" />
            <span>{settings.storeName || 'GHANI-ONLINE STORE'}</span>
          </div>
          <h1 className="font-display text-3xl font-semibold">{t('maintenanceActiveTitle')}</h1>
          <p className="text-sm text-zinc-300 leading-relaxed">
            {settings.maintenanceMessage ||
              'We are upgrading our catalog and storefront experience. Please check back shortly.'}
          </p>
          <div className="pt-4 border-t border-white/10 flex flex-wrap justify-center gap-3">
            {settings.whatsappNumber && (
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold"
              >
                WhatsApp
              </a>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setView('admin')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-white/20 text-xs font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#EF4444]" />
                {t('admin')}
              </button>
            )}
          </div>
        </div>
        <ToastStack />
      </div>
    );
  }

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        ...fontPresetVars,
        backgroundColor: settings.backgroundColor || '#FFFFFF',
      }}
      className="min-h-screen flex flex-col text-[#09090B]"
    >
      <Navbar />
      <main className="flex-1">
        {view === 'home' && <HomePage />}
        {view === 'catalog' && <CatalogPage />}
        {view === 'checkout' && <CheckoutPage />}
        {view === 'account' && <AccountPage />}
        {view === 'page' && <CmsPageView />}
        {view === 'admin' && isAdmin && <AdminDashboard />}
      </main>
      <Footer />
      <CartDrawer />
      <ProductDetailModal />
      <WhatsAppFloat />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StorefrontShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
