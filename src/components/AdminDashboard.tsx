import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  Boxes,
  CreditCard,
  Database,
  FileText,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LineChart,
  Mail,
  Menu,
  MessageCircle,
  Package,
  Percent,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sliders,
  Smartphone,
  Star,
  Tag,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useStore, type AdminModuleKey } from '../context/StoreContext';
import {
  FIREBASE_PROJECT_ID,
  formatSafeEmail,
  formatSafeIdentityName,
  isOwnerAccountEmail,
} from '../lib/firebase';
import { AdminOverviewSection } from './admin/AdminOverviewSection';
import { AdminOrdersSection } from './admin/AdminOrdersSection';
import { AdminCatalogSection } from './admin/AdminCatalogSection';
import { AdminCustomersMarketingSection } from './admin/AdminCustomersMarketingSection';
import { AdminSettingsControlSection } from './admin/AdminSettingsControlSection';
import { AdminReportsSection } from './admin/AdminReportsSection';
import { AuthCard } from './AuthCard';
import { BrandLogo, OfficialLogoMark } from './ProductVisual';

interface ConfirmDialogState {
  title: string;
  message: string;
  onConfirm: () => Promise<void>;
}

export function AdminDashboard() {
  const {
    authReady,
    isAdmin,
    isSuperAdmin,
    adminRole,
    canAccessModule,
    user,
    authSnapshot,
    resolvedUserEmail,
    switchGoogleAccount,
    reauthenticateWithGoogle,
    refreshAuthSession,
    sendVerificationEmailToUser,
    setView,
    allProductsForAdmin,
    allCategoriesForAdmin,
    allBrandsForAdmin,
    orders,
    customers,
    coupons,
    allCampaignsForAdmin,
    firestoreReviewsList,
    settings,
    isUsingSeedProducts,
    seedOfficialCatalog,
    firestoreStatus,
    recheckFirestoreConnection,
    notify,
    t,
  } = useStore();

  const [tab, setTab] = useState<AdminModuleKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [checkingDb, setCheckingDb] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const navGroups = useMemo(
    () => [
      {
        heading: 'Dashboard & Catalog',
        items: [
          { key: 'overview' as AdminModuleKey, label: t('overview'), icon: BarChart3 },
          {
            key: 'products' as AdminModuleKey,
            label: `${t('products')} (${allProductsForAdmin.length})`,
            icon: Package,
          },
          { key: 'add_mobile' as AdminModuleKey, label: t('addMobile'), icon: Smartphone },
          {
            key: 'categories' as AdminModuleKey,
            label: `${t('categories')} (${allCategoriesForAdmin.length})`,
            icon: FolderTree,
          },
          {
            key: 'brands' as AdminModuleKey,
            label: `${t('brands')} (${allBrandsForAdmin.length})`,
            icon: Award,
          },
          { key: 'inventory' as AdminModuleKey, label: t('inventory'), icon: Boxes },
        ],
      },
      {
        heading: 'Orders & Reports',
        items: [
          {
            key: 'orders' as AdminModuleKey,
            label: `${t('orders')} (${orders.length})`,
            icon: ShoppingCart,
          },
          {
            key: 'customers' as AdminModuleKey,
            label: `${t('customers')} (${customers.length})`,
            icon: Users,
          },
          { key: 'reports' as AdminModuleKey, label: t('reports'), icon: LineChart },
          {
            key: 'reviews' as AdminModuleKey,
            label: `${t('customerReviewsHeading')} (${firestoreReviewsList.length})`,
            icon: Star,
          },
        ],
      },
      {
        heading: 'Website & Marketing',
        items: [
          { key: 'customization' as AdminModuleKey, label: t('customization'), icon: Globe },
          { key: 'banners' as AdminModuleKey, label: t('banners'), icon: ImageIcon },
          {
            key: 'offers' as AdminModuleKey,
            label: `${t('offersTab')} (${allCampaignsForAdmin.length})`,
            icon: Percent,
          },
          {
            key: 'coupons' as AdminModuleKey,
            label: `${t('couponsTab')} (${coupons.length})`,
            icon: Tag,
          },
        ],
      },
      {
        heading: 'Payments & Channels',
        items: [
          { key: 'payments' as AdminModuleKey, label: t('paymentsTab'), icon: CreditCard },
          { key: 'delivery' as AdminModuleKey, label: t('deliveryTab'), icon: Truck },
          { key: 'whatsapp' as AdminModuleKey, label: t('whatsappTab'), icon: MessageCircle },
          { key: 'contact' as AdminModuleKey, label: t('contactTab'), icon: Mail },
          { key: 'social' as AdminModuleKey, label: t('socialTab'), icon: Share2 },
          { key: 'pages' as AdminModuleKey, label: t('pagesTab'), icon: FileText },
        ],
      },
      {
        heading: 'System & Security',
        items: [
          { key: 'admin_users' as AdminModuleKey, label: t('adminUsersTab'), icon: UserCheck },
          { key: 'general' as AdminModuleKey, label: t('generalTab'), icon: Sliders },
          { key: 'security' as AdminModuleKey, label: t('securityTab'), icon: Activity },
        ],
      },
    ],
    [
      allProductsForAdmin.length,
      allCategoriesForAdmin.length,
      allBrandsForAdmin.length,
      orders.length,
      customers.length,
      firestoreReviewsList.length,
      allCampaignsForAdmin.length,
      coupons.length,
      t,
    ]
  );

  const requestConfirm = (title: string, message: string, onConfirm: () => Promise<void>) => {
    setConfirmState({ title, message, onConfirm });
  };

  if (!authReady) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-8 shadow-sm">
          <OfficialLogoMark sizeClass="w-20 h-20" className="mx-auto mb-4" />
          <div className="w-8 h-8 rounded-full border-2 border-[#DC2626] border-t-transparent animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-[#09090B]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
        <AuthCard isAdminMode onBackToStore={() => setView('home')} />
      </div>
    );
  }

  if (!isAdmin) {
    const rawSignedEmail = authSnapshot?.email || resolvedUserEmail || user.email || '';
    const isOwnerEmail = isOwnerAccountEmail(rawSignedEmail);
    const displaySignedAccount = formatSafeEmail(
      rawSignedEmail,
      'Ghani Owner (Protected Super Admin)'
    );
    const firebaseVerified = Boolean(authSnapshot?.emailVerified || authSnapshot?.tokenEmailVerified);
    const providerLabel =
      authSnapshot?.signInProvider === 'google.com'
        ? 'Google OAuth (google.com)'
        : authSnapshot?.signInProvider || authSnapshot?.providerIds.join(', ') || 'Unknown';
    const isAccountVerified = Boolean(authSnapshot?.isAccountVerified);

    const runReauth = async () => {
      setAuthBusy(true);
      await reauthenticateWithGoogle();
      setAuthBusy(false);
    };

    const runRefresh = async () => {
      setAuthBusy(true);
      await refreshAuthSession();
      setAuthBusy(false);
    };

    const runSwitch = async () => {
      setAuthBusy(true);
      await switchGoogleAccount();
      setAuthBusy(false);
    };

    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-8 space-y-4 shadow-sm">
          <OfficialLogoMark sizeClass="w-20 h-20" className="mx-auto" />
          <div className="flex items-center justify-center gap-2 text-[#DC2626]">
            <ShieldAlert className="w-5 h-5" />
            <h1 className="font-display text-xl font-semibold text-[#09090B]">
              {t('restrictedAccessTitle')}
            </h1>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-xs text-start space-y-1.5">
            <p className="text-[#71717A]">
              Signed-in Account:{' '}
              <span className="font-semibold text-[#09090B]">
                {displaySignedAccount || 'Authenticated User'}
              </span>
            </p>
            <p className="text-[#71717A]">
              Authorized Owner Identity:{' '}
              <span className="font-semibold text-[#DC2626]">Ghani Owner (Protected)</span>
            </p>
            <p className="text-[#71717A]">
              Authentication Provider:{' '}
              <span className="font-semibold text-[#09090B]">{providerLabel}</span>
            </p>
            <p className="text-[#71717A]">
              Firebase Email Verified:{' '}
              <span className={firebaseVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {firebaseVerified ? 'Verified' : 'Unverified'}
              </span>
            </p>
            <p className="text-[#71717A]">
              Verification Status:{' '}
              <span className={isAccountVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {isAccountVerified
                  ? authSnapshot?.isVerifiedGoogleAccount && !firebaseVerified
                    ? 'Verified via Google OAuth'
                    : 'Verified'
                  : 'Unverified'}
              </span>
            </p>
          </div>
          <p className="text-sm text-[#71717A]">
            {isOwnerEmail && !isAccountVerified
              ? 'Your current Firebase session has not confirmed Google OAuth verification yet. Re-authenticate with Google below to reload your profile and refresh your security token.'
              : 'This signed-in account does not hold administrator privileges. Click below to sign in with an authorized Super Admin, Manager, or Staff Google account.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void runReauth()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {authBusy ? 'Verifying...' : 'Re-authenticate with Google & Refresh'}
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void runRefresh()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E4E4E7] bg-white text-[#09090B] text-sm font-medium hover:bg-[#FAFAFA] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${authBusy ? 'animate-spin' : ''}`} />
              Refresh Session
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void runSwitch()}
              className="px-4 py-2.5 rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] text-sm font-medium hover:text-[#09090B] disabled:opacity-60 cursor-pointer"
            >
              Switch Google Account
            </button>
            {!isAccountVerified && authSnapshot?.signInProvider !== 'google.com' && (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void sendVerificationEmailToUser()}
                className="px-4 py-2.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-sm font-medium hover:bg-amber-100 disabled:opacity-60 cursor-pointer"
              >
                Send Verification Email
              </button>
            )}
            <button
              type="button"
              onClick={() => setView('home')}
              className="px-4 py-2.5 rounded-lg bg-[#09090B] text-white text-sm font-medium cursor-pointer"
            >
              {t('backToStorefront')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeTab: AdminModuleKey = canAccessModule(tab) ? tab : 'overview';
  const roleLabel =
    adminRole === 'super_admin' ? 'Super Admin' : adminRole === 'manager' ? 'Manager' : 'Staff';
  const safeAdminDisplay = formatSafeIdentityName(
    user.displayName,
    resolvedUserEmail || user.email,
    'Ghani Owner'
  );
  const safeAdminSubtitle = formatSafeEmail(
    resolvedUserEmail || user.email,
    'Super Admin (Protected)'
  );

  const handleSeed = async () => {
    setSeeding(true);
    await seedOfficialCatalog();
    setSeeding(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-white/10 space-y-2.5">
        <BrandLogo dark compact />
        <div className="pt-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#F87171] font-semibold">
            {roleLabel} Access
          </p>
          <p className="text-xs text-zinc-400 truncate mt-0.5">
            {safeAdminDisplay} · {safeAdminSubtitle}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((it) => canAccessModule(it.key));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.heading}>
              <p className="px-3 text-[10px] uppercase tracking-widest text-zinc-500 font-semibold mb-1.5">
                {group.heading}
              </p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setTab(item.key);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#DC2626] text-white font-semibold shadow-xs'
                          : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate text-start">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 border-t border-white/10">
        <button
          type="button"
          onClick={() => setView('home')}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-white/15 text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          {t('backToStorefront')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA]">
      <div className="max-w-[1440px] mx-auto flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 bg-[#09090B] text-white h-[calc(100vh-4rem)] sticky top-16 self-start">
          {sidebarContent}
        </aside>

        {/* Mobile Sidebar Drawer */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 lg:hidden flex"
            onClick={() => setSidebarOpen(false)}
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              className="w-72 bg-[#09090B] text-white h-full relative"
            >
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin sidebar"
                className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E4E4E7]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-white border border-[#E4E4E7] text-[#09090B] cursor-pointer"
                aria-label="Open admin menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <p className="text-xs uppercase tracking-widest text-[#DC2626] font-semibold">
                  {roleLabel} Control Panel
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#09090B]">
                  {navGroups
                    .flatMap((g) => g.items)
                    .find((i) => i.key === activeTab)?.label.replace(/\s*\(\d+\)$/, '') ||
                    'Dashboard'}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {settings.maintenanceMode && (
                <span className="px-3 py-1.5 rounded-lg bg-amber-100 border border-amber-300 text-xs font-semibold text-amber-900">
                  Maintenance Mode Active
                </span>
              )}
              {isSuperAdmin && isUsingSeedProducts && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeed()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  {seeding ? 'Publishing Catalog...' : 'Publish Official Catalog to Firestore'}
                </button>
              )}
            </div>
          </div>

          {(firestoreStatus === 'unconfigured' || firestoreStatus === 'offline') && (
            <div className="p-4 sm:p-5 rounded-2xl border border-amber-300 bg-amber-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-950">
                  {firestoreStatus === 'unconfigured'
                    ? `Cloud Firestore database is not enabled yet on "${FIREBASE_PROJECT_ID}"`
                    : `Unable to reach Cloud Firestore on "${FIREBASE_PROJECT_ID}"`}
                </p>
                <p className="text-xs text-amber-800 leading-relaxed">
                  {firestoreStatus === 'unconfigured'
                    ? `The storefront is currently displaying the built-in catalog safely. Open Firebase Console -> ${FIREBASE_PROJECT_ID} -> Build -> Firestore Database -> Create database, and deploy your security rules to enable live cloud sync.`
                    : 'Your browser appears offline or Firestore requests are being blocked by the network. Changes cannot sync until Cloud Firestore is reachable.'}
                </p>
              </div>
              <button
                type="button"
                disabled={checkingDb}
                onClick={async () => {
                  setCheckingDb(true);
                  const next = await recheckFirestoreConnection();
                  setCheckingDb(false);
                  if (next === 'connected') {
                    notify('Connected to Cloud Firestore successfully.', 'success');
                  } else if (next === 'unconfigured') {
                    notify(
                      `Cloud Firestore is still disabled on ${FIREBASE_PROJECT_ID}. Create the (default) database in Firebase Console first.`,
                      'error'
                    );
                  } else {
                    notify('Firestore is still unreachable. Check your internet connection.', 'error');
                  }
                }}
                className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingDb ? 'animate-spin' : ''}`} />
                {checkingDb ? 'Checking...' : 'Retry Connection'}
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <AdminOverviewSection
              onNavigateTab={(next) => setTab(next)}
              onQuickAddProduct={() => setTab('add_mobile')}
            />
          )}

          {activeTab === 'orders' && <AdminOrdersSection onRequestConfirm={requestConfirm} />}

          {activeTab === 'reports' && <AdminReportsSection />}

          {(activeTab === 'products' ||
            activeTab === 'add_mobile' ||
            activeTab === 'categories' ||
            activeTab === 'brands' ||
            activeTab === 'inventory' ||
            activeTab === 'reviews') && (
            <AdminCatalogSection
              mode={activeTab}
              onNavigateTab={(next) => setTab(next)}
              onRequestConfirm={requestConfirm}
            />
          )}

          {(activeTab === 'customers' || activeTab === 'offers' || activeTab === 'coupons') && (
            <AdminCustomersMarketingSection
              mode={activeTab}
              onRequestConfirm={requestConfirm}
            />
          )}

          {(activeTab === 'customization' ||
            activeTab === 'banners' ||
            activeTab === 'payments' ||
            activeTab === 'delivery' ||
            activeTab === 'whatsapp' ||
            activeTab === 'contact' ||
            activeTab === 'social' ||
            activeTab === 'pages' ||
            activeTab === 'admin_users' ||
            activeTab === 'general' ||
            activeTab === 'security') && (
            <AdminSettingsControlSection
              mode={activeTab}
              onRequestConfirm={requestConfirm}
            />
          )}
        </div>
      </div>

      {/* Destructive Action Confirmation Dialog */}
      {confirmState && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !confirmBusy && setConfirmState(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E4E4E7] max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-[#09090B]">
              {confirmState.title}
            </h3>
            <p className="text-sm text-[#52525B] leading-relaxed">{confirmState.message}</p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 rounded-lg border border-[#E4E4E7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  if (confirmBusy) return;
                  setConfirmBusy(true);
                  try {
                    await confirmState.onConfirm();
                    setConfirmState(null);
                  } catch {
                    // StoreContext displays the error notification
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {confirmBusy ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
