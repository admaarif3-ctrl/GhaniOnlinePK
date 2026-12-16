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
import { ADMIN_EMAIL } from '../lib/firebase';
import { AdminOverviewSection } from './admin/AdminOverviewSection';
import { AdminOrdersSection } from './admin/AdminOrdersSection';
import { AdminCatalogSection } from './admin/AdminCatalogSection';
import { AdminCustomersMarketingSection } from './admin/AdminCustomersMarketingSection';
import { AdminSettingsControlSection } from './admin/AdminSettingsControlSection';
import { AdminReportsSection } from './admin/AdminReportsSection';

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
    resolvedUserEmail,
    signInWithGoogle,
    switchGoogleAccount,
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
  } = useStore();

  const [tab, setTab] = useState<AdminModuleKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const navGroups = useMemo(
    () => [
      {
        heading: 'Dashboard & Catalog',
        items: [
          { key: 'overview' as AdminModuleKey, label: 'Overview Dashboard', icon: BarChart3 },
          {
            key: 'products' as AdminModuleKey,
            label: `Products Management (${allProductsForAdmin.length})`,
            icon: Package,
          },
          { key: 'add_mobile' as AdminModuleKey, label: 'Add New Mobile', icon: Smartphone },
          {
            key: 'categories' as AdminModuleKey,
            label: `Categories Management (${allCategoriesForAdmin.length})`,
            icon: FolderTree,
          },
          {
            key: 'brands' as AdminModuleKey,
            label: `Brands Management (${allBrandsForAdmin.length})`,
            icon: Award,
          },
          { key: 'inventory' as AdminModuleKey, label: 'Inventory Management', icon: Boxes },
        ],
      },
      {
        heading: 'Orders & Reports',
        items: [
          {
            key: 'orders' as AdminModuleKey,
            label: `Orders Management (${orders.length})`,
            icon: ShoppingCart,
          },
          {
            key: 'customers' as AdminModuleKey,
            label: `Customers Management (${customers.length})`,
            icon: Users,
          },
          { key: 'reports' as AdminModuleKey, label: 'Sales & Revenue Reports', icon: LineChart },
          {
            key: 'reviews' as AdminModuleKey,
            label: `Customer Reviews (${firestoreReviewsList.length})`,
            icon: Star,
          },
        ],
      },
      {
        heading: 'Website & Marketing',
        items: [
          { key: 'customization' as AdminModuleKey, label: 'Website Customization', icon: Globe },
          { key: 'banners' as AdminModuleKey, label: 'Homepage Banner Management', icon: ImageIcon },
          {
            key: 'offers' as AdminModuleKey,
            label: `Offers & Discounts (${allCampaignsForAdmin.length})`,
            icon: Percent,
          },
          {
            key: 'coupons' as AdminModuleKey,
            label: `Coupon Management (${coupons.length})`,
            icon: Tag,
          },
        ],
      },
      {
        heading: 'Payments & Channels',
        items: [
          { key: 'payments' as AdminModuleKey, label: 'Payment Settings', icon: CreditCard },
          { key: 'delivery' as AdminModuleKey, label: 'Delivery Settings', icon: Truck },
          { key: 'whatsapp' as AdminModuleKey, label: 'WhatsApp Settings', icon: MessageCircle },
          { key: 'contact' as AdminModuleKey, label: 'Contact Information', icon: Mail },
          { key: 'social' as AdminModuleKey, label: 'Social Media Settings', icon: Share2 },
          { key: 'pages' as AdminModuleKey, label: 'Pages Management', icon: FileText },
        ],
      },
      {
        heading: 'System & Security',
        items: [
          { key: 'admin_users' as AdminModuleKey, label: 'Admin Users & Permissions', icon: UserCheck },
          { key: 'general' as AdminModuleKey, label: 'General Settings', icon: Sliders },
          { key: 'security' as AdminModuleKey, label: 'Security & Activity Logs', icon: Activity },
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
    ]
  );

  const requestConfirm = (title: string, message: string, onConfirm: () => Promise<void>) => {
    setConfirmState({ title, message, onConfirm });
  };

  if (!authReady) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-[#E7E5DF] rounded-2xl p-8 shadow-sm">
          <div className="w-10 h-10 rounded-full border-2 border-[#C69C46] border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-sm font-medium text-[#111113]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#E7E5DF] rounded-2xl p-8 sm:p-10 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#111113] text-[#DFBE6F] flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#111113] mb-2">
            {settings.storeName || 'Ghani'} Control Panel
          </h1>
          <p className="text-sm text-[#71717A] mb-6 leading-relaxed">
            Sign in with your Super Admin, Manager, or Staff Google account (Owner:{' '}
            <span className="font-medium text-[#111113]">{ADMIN_EMAIL}</span>) to manage the storefront.
          </p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full py-3.5 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#27272A] transition-colors cursor-pointer"
            >
              Sign In with Google as Administrator
            </button>
            <button
              type="button"
              onClick={() => setView('home')}
              className="w-full py-3 rounded-lg border border-[#E7E5DF] text-sm font-medium text-[#52525B] hover:text-[#111113] cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    const signedEmail = resolvedUserEmail || user.email || 'Unknown email';
    const isOwnerEmail = signedEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase();

    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#E7E5DF] rounded-2xl p-8 space-y-4 shadow-sm">
          <ShieldAlert className="w-9 h-9 text-red-600 mx-auto" />
          <h1 className="font-display text-xl font-semibold text-[#111113]">
            Admin Access Restricted
          </h1>
          <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E7E5DF] text-xs text-left space-y-1">
            <p className="text-[#71717A]">
              Signed-in Google Account:{' '}
              <span className="font-semibold text-[#111113]">{signedEmail}</span>
            </p>
            <p className="text-[#71717A]">
              Authorized Owner Account:{' '}
              <span className="font-semibold text-[#9E7D38]">{ADMIN_EMAIL}</span>
            </p>
            <p className="text-[#71717A]">
              Email Verification:{' '}
              <span className={user.emailVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {user.emailVerified ? 'Verified' : 'Unverified'}
              </span>
            </p>
          </div>
          <p className="text-sm text-[#71717A]">
            {isOwnerEmail && !user.emailVerified
              ? 'Your Google account email is not marked verified yet. Please re-authenticate with Google.'
              : `Your browser is currently signed into "${signedEmail}". Click below to pick ${ADMIN_EMAIL} or another authorized admin Google account.`}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void switchGoogleAccount()}
              className="px-5 py-2.5 rounded-lg bg-[#C69C46] text-[#111113] text-sm font-semibold hover:bg-[#DFBE6F] cursor-pointer"
            >
              Switch Google Account
            </button>
            <button
              type="button"
              onClick={() => setView('home')}
              className="px-5 py-2.5 rounded-lg bg-[#111113] text-white text-sm font-medium cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeTab: AdminModuleKey = canAccessModule(tab) ? tab : 'overview';
  const roleLabel =
    adminRole === 'super_admin' ? 'Super Admin' : adminRole === 'manager' ? 'Manager' : 'Staff';

  const handleSeed = async () => {
    setSeeding(true);
    await seedOfficialCatalog();
    setSeeding(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-white/10">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#DFBE6F] font-semibold">
          {roleLabel} Access
        </p>
        <p className="font-display text-lg font-semibold text-white mt-0.5 truncate">
          {settings.storeName || 'Ghani Online Shop'}
        </p>
        <p className="text-xs text-zinc-400 truncate mt-0.5">{resolvedUserEmail || user.email}</p>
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
                          ? 'bg-[#C69C46] text-[#111113] font-semibold'
                          : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate text-left">{item.label}</span>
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
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Live Storefront
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F5F4F0]">
      <div className="max-w-[1440px] mx-auto flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 bg-[#111113] text-white h-[calc(100vh-4rem)] sticky top-16 self-start">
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
              className="w-72 bg-[#111113] text-white h-full relative"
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E7E5DF]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-white border border-[#E7E5DF] text-[#111113] cursor-pointer"
                aria-label="Open admin menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-semibold">
                  {roleLabel} Control Panel
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111113]">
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
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C69C46] text-[#111113] text-xs font-semibold hover:bg-[#DFBE6F] cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  {seeding ? 'Publishing Catalog...' : 'Publish Official Catalog to Firestore'}
                </button>
              )}
            </div>
          </div>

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
            className="bg-white rounded-2xl border border-[#E7E5DF] max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-[#111113]">
              {confirmState.title}
            </h3>
            <p className="text-sm text-[#52525B] leading-relaxed">{confirmState.message}</p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 rounded-lg border border-[#E7E5DF] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  await confirmState.onConfirm();
                  setConfirmBusy(false);
                  setConfirmState(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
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
