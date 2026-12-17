import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatSafeEmail, formatSafeIdentityName } from '../lib/firebase';
import type { Order, OrderStatus, SavedAddress } from '../types';
import { AuthCard } from './AuthCard';
import { ProductCard } from './ProductCard';
import { OfficialLogoMark, ProductImage } from './ProductVisual';

const TRACKING_STEPS: OrderStatus[] = [
  'New Order',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
];

export function AccountPage() {
  const {
    user,
    authSnapshot,
    resolvedUserEmail,
    userProfile,
    sendVerificationEmailToUser,
    refreshAuthSession,
    signOutUser,
    updateCustomerProfile,
    orders,
    cancelOwnOrder,
    products,
    favorites,
    settings,
    formatPrice,
    isAdmin,
    setView,
    t,
    tOrderStatus,
    tPaymentMethod,
    tPaymentStatus,
    tRefundStatus,
    getLocalizedProduct,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'orders' | 'profile' | 'addresses' | 'favorites'>('orders');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Profile Form State
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address Form State
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrCountry, setAddrCountry] = useState('Pakistan');
  const [addrCity, setAddrCity] = useState('');
  const [addrStreet, setAddrStreet] = useState('');

  useEffect(() => {
    if (userProfile) {
      setDisplayName(
        formatSafeIdentityName(userProfile.displayName, resolvedUserEmail || userProfile.email, '')
      );
      setPhone(userProfile.phone || '');
      setCountry(userProfile.country || 'Pakistan');
      setCity(userProfile.city || '');
      setAddress(userProfile.address || '');
      setAddrName(
        formatSafeIdentityName(userProfile.displayName, resolvedUserEmail || userProfile.email, '')
      );
      setAddrPhone(userProfile.phone || '');
    }
  }, [userProfile, resolvedUserEmail]);

  const favoriteProducts = useMemo(
    () => products.filter((p) => favorites.includes(p.id)),
    [products, favorites]
  );

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
        <AuthCard />
      </div>
    );
  }

  const safeAccountTitle = formatSafeIdentityName(
    userProfile?.displayName || user.displayName,
    resolvedUserEmail || user.email,
    t('myAccount')
  );
  const safeAccountSubtitle = formatSafeEmail(
    resolvedUserEmail || user.email,
    'Ghani Owner · Super Admin'
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await updateCustomerProfile({
      displayName,
      phone,
      country,
      city,
      address,
    });
    setSavingProfile(false);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = userProfile?.savedAddresses || [];
    const nextAddr: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || 'Home',
      fullName: addrName.trim(),
      phone: addrPhone.trim(),
      country: addrCountry.trim(),
      city: addrCity.trim(),
      street: addrStreet.trim(),
      isDefault: existing.length === 0,
    };
    await updateCustomerProfile({
      displayName: safeAccountTitle || displayName || 'Customer',
      phone: userProfile?.phone || phone || '',
      country: userProfile?.country || country || 'Pakistan',
      city: userProfile?.city || city || '',
      address: userProfile?.address || address || '',
      savedAddresses: [...existing, nextAddr].slice(0, 5),
    });
    setAddrCity('');
    setAddrStreet('');
  };

  const handleRemoveAddress = async (id: string) => {
    const next = (userProfile?.savedAddresses || []).filter((a) => a.id !== id);
    await updateCustomerProfile({
      displayName: safeAccountTitle || displayName || 'Customer',
      phone: userProfile?.phone || phone || '',
      country: userProfile?.country || country || 'Pakistan',
      city: userProfile?.city || city || '',
      address: userProfile?.address || address || '',
      savedAddresses: next,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E4E4E7] mb-8">
        <div className="flex items-center gap-4">
          <OfficialLogoMark sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <div>
            <p className="text-xs uppercase tracking-widest text-[#DC2626] font-semibold mb-1">
              {t('myAccount')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#09090B]">
              {safeAccountTitle}
            </h1>
            <p className="text-sm text-[#71717A]">{safeAccountSubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#DC2626] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#EF4444]" />
              {t('adminDashboardTitle')}
            </button>
          )}
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E4E4E7] bg-white text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t('signOut')}
          </button>
        </div>
      </div>

      {authSnapshot && !authSnapshot.isAccountVerified && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            Your email address is not verified yet. Check your inbox or resend a verification link.
          </span>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void sendVerificationEmailToUser()}
              className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold hover:bg-amber-800 cursor-pointer"
            >
              Send Verification Email
            </button>
            <button
              type="button"
              onClick={() => void refreshAuthSession()}
              className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-900 font-semibold hover:bg-amber-100 cursor-pointer"
            >
              Refresh Status
            </button>
          </div>
        </div>
      )}

      {userProfile?.isBlocked && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {t('accountBlockedBanner')}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {[
          { key: 'orders', label: `${t('orderHistory')} (${orders.length})`, icon: Package },
          { key: 'profile', label: t('profileDetails'), icon: UserIcon },
          { key: 'addresses', label: t('savedAddresses'), icon: MapPin },
          { key: 'favorites', label: `${t('wishlistTab')} (${favoriteProducts.length})`, icon: Heart },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-[#09090B] text-white border-[#09090B]'
                  : 'bg-white text-[#52525B] border-[#E4E4E7] hover:border-[#09090B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Orders & Live Tracking */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E4E4E7] rounded-2xl p-12 text-center">
              <Package className="w-8 h-8 text-[#DC2626] mx-auto mb-3" />
              <h2 className="font-display text-lg font-semibold text-[#09090B] mb-1">
                {t('noOrdersYet')}
              </h2>
            </div>
          ) : (
            orders.map((order) => {
              const stepIndex = TRACKING_STEPS.indexOf(order.status);
              const waTrackUrl = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                `Hello ${settings.storeName}, I am inquiring about my order ${order.orderNumber} (Total: ${formatPrice(order.totalAmount)}, Status: ${order.status}).`
              )}`;

              return (
                <div
                  key={order.id}
                  className="bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F4F4F5]">
                    <div>
                      <p className="text-xs text-[#71717A]">#</p>
                      <p className="font-mono text-base font-semibold text-[#09090B] ltr-price">
                        {order.orderNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#71717A]">{t('orderHistory')}</p>
                      <p
                        className={`text-sm font-semibold ${
                          order.status === 'Cancelled'
                            ? 'text-red-600'
                            : order.status === 'Delivered'
                            ? 'text-emerald-700'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        {tOrderStatus(order.status)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#71717A]">{t('paymentMethodHeading')}</p>
                      <p className="text-sm font-medium text-[#09090B]">
                        {tPaymentMethod(order.paymentMethod)}
                        {order.cardLast4 ? ` ·••${order.cardLast4}` : ''}
                      </p>
                      {order.paymentStatus && (
                        <p className="text-[11px] font-semibold text-[#DC2626]">
                          {tPaymentStatus(order.paymentStatus)}
                          {order.refundStatus && order.refundStatus !== 'none'
                            ? ` · ${tRefundStatus(order.refundStatus)}`
                            : ''}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-[#71717A]">{t('totalPayable')}</p>
                      <p className="text-base font-semibold text-[#09090B] tabular-nums ltr-price">
                        {formatPrice(order.totalAmount)}
                      </p>
                    </div>
                  </div>

                  {/* Visual 5-Step Progress Bar */}
                  {order.status !== 'Cancelled' && (
                    <div className="grid grid-cols-5 gap-2 py-2">
                      {TRACKING_STEPS.map((step, idx) => {
                        const completed = idx <= stepIndex;
                        return (
                          <div key={step} className="text-center">
                            <div
                              className={`h-1.5 rounded-full mb-2 ${
                                completed ? 'bg-[#DC2626]' : 'bg-[#E4E4E7]'
                              }`}
                            />
                            <p
                              className={`text-[11px] font-medium truncate ${
                                completed ? 'text-[#09090B]' : 'text-[#A1A1AA]'
                              }`}
                            >
                              {tOrderStatus(step)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items Preview */}
                  <div className="flex flex-wrap gap-3">
                    {order.items.map((item, idx) => {
                      const prod = products.find((p) => p.id === item.productId);
                      const displayName = prod ? getLocalizedProduct(prod).name : item.name;
                      return (
                        <div
                          key={`${item.productId}-${idx}`}
                          className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]"
                        >
                          <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#F4F4F5]">
                            <ProductImage src={item.image} alt={displayName} />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[#09090B]">{displayName}</p>
                            <p className="text-[11px] text-[#71717A]">
                              {item.color} · {item.storage} · x{item.quantity}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedOrder(selectedOrder?.id === order.id ? null : order)
                        }
                        className="text-xs font-semibold text-[#09090B] underline underline-offset-4 cursor-pointer"
                      >
                        {t('quickView')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] hover:text-[#09090B] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        {t('printInvoice')}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {order.status === 'New Order' && (
                        <button
                          type="button"
                          onClick={() => void cancelOwnOrder(order.id)}
                          className="px-3.5 py-2 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          {t('cancelOrder')}
                        </button>
                      )}
                      <a
                        href={waTrackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                    </div>
                  </div>

                  {selectedOrder?.id === order.id && (
                    <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-xs text-[#52525B] grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="font-semibold text-[#09090B] mb-1">{t('shippingDetails')}</p>
                        <p>{order.customerName}</p>
                        <p className="ltr-price inline-block">{order.customerPhone}</p>
                        <p>
                          {order.address}, {order.city}, {order.country}
                        </p>
                        {order.transactionRef && (
                          <p className="mt-1 font-mono text-[11px] text-[#71717A] ltr-price">
                            Ref: {order.transactionRef}
                          </p>
                        )}
                        {order.orderNotes && (
                          <p className="mt-1 italic">{order.orderNotes}</p>
                        )}
                      </div>
                      <div className="space-y-1">
                        <p className="font-semibold text-[#09090B] mb-1">{t('orderSummary')}</p>
                        <p>
                          {t('subtotal')}: <span className="ltr-price inline-block">{formatPrice(order.subtotal)}</span>
                        </p>
                        <p>
                          {t('discount')}: <span className="ltr-price inline-block">-{formatPrice(order.discountAmount)}</span>
                        </p>
                        <p>
                          {t('deliveryFee')}: <span className="ltr-price inline-block">{formatPrice(order.deliveryCharge)}</span>
                        </p>
                        <p className="font-semibold text-[#09090B]">
                          {t('totalPayable')}: <span className="ltr-price inline-block">{formatPrice(order.totalAmount)}</span>
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Profile */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#09090B] mb-2">
            {t('profileDetails')}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                {t('fullName')}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                {t('phoneNumber')}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 1234567"
                className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm ltr-price"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                {t('country')}
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                {t('city')}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                {t('streetAddress')}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#DC2626] transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#EF4444]" />
            {savingProfile ? '...' : t('saveProfile')}
          </button>
        </form>
      )}

      {/* Tab 3: Saved Delivery Addresses */}
      {activeTab === 'addresses' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            {(userProfile?.savedAddresses || []).length === 0 ? (
              <div className="bg-white border border-[#E4E4E7] rounded-2xl p-8 text-center text-sm text-[#71717A]">
                {t('savedAddresses')}: 0
              </div>
            ) : (
              userProfile?.savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-white border border-[#E4E4E7] rounded-2xl p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#DC2626] font-semibold">
                      {addr.label}
                    </p>
                    <p className="text-sm font-semibold text-[#09090B] mt-0.5">{addr.fullName}</p>
                    <p className="text-xs text-[#52525B] mt-1 ltr-price inline-block">{addr.phone}</p>
                    <p className="text-xs text-[#52525B]">
                      {addr.street}, {addr.city}, {addr.country}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemoveAddress(addr.id)}
                    aria-label="Delete address"
                    className="p-2 text-[#A1A1AA] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#09090B]">
              {t('addAddress')}
            </h2>
            <input
              type="text"
              required
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Home / Office"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
            <input
              type="text"
              required
              value={addrName}
              onChange={(e) => setAddrName(e.target.value)}
              placeholder={t('fullName')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
            <input
              type="tel"
              required
              value={addrPhone}
              onChange={(e) => setAddrPhone(e.target.value)}
              placeholder={t('phoneNumber')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={addrCountry}
                onChange={(e) => setAddrCountry(e.target.value)}
                placeholder={t('country')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
              <input
                type="text"
                required
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder={t('city')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
            <input
              type="text"
              required
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder={t('streetAddress')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#DC2626] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#EF4444]" />
              {t('addAddress')}
            </button>
          </form>
        </div>
      )}

      {/* Tab 4: Favorites */}
      {activeTab === 'favorites' && (
        <div>
          {favoriteProducts.length === 0 ? (
            <div className="bg-white border border-[#E4E4E7] rounded-2xl p-12 text-center text-sm text-[#71717A]">
              {t('wishlistTab')}: 0
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {favoriteProducts.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Customer PKR Invoice Preview & Print Modal */}
      {invoiceOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInvoiceOrder(null)}
        >
          <div
            className="bg-white w-full max-w-2xl rounded-2xl border border-[#E4E4E7] shadow-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#E4E4E7] pb-4 gap-4">
              <div className="flex items-center gap-3">
                <OfficialLogoMark sizeClass="w-14 h-14" />
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#DC2626] font-semibold">
                    {settings.storeName || 'GHANI-ONLINE STORE'}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#09090B]">
                    {invoiceOrder.orderNumber}
                  </h2>
                  <p className="text-xs text-[#71717A]">
                    {tOrderStatus(invoiceOrder.status)} · {tPaymentMethod(invoiceOrder.paymentMethod)}
                    {invoiceOrder.paymentStatus ? ` (${tPaymentStatus(invoiceOrder.paymentStatus)})` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="p-2 rounded-lg text-[#71717A] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs text-[#52525B]">
              <div>
                <p className="font-semibold text-[#09090B] mb-1">{t('shippingDetails')}</p>
                <p>{invoiceOrder.customerName}</p>
                <p className="ltr-price inline-block">{invoiceOrder.customerPhone}</p>
                <p>
                  {invoiceOrder.address}, {invoiceOrder.city}, {invoiceOrder.country}
                </p>
              </div>
              <div className="sm:text-end">
                <p className="font-semibold text-[#09090B] mb-1">PKR Invoice</p>
                {invoiceOrder.transactionRef && (
                  <p className="font-mono text-[11px] ltr-price">{invoiceOrder.transactionRef}</p>
                )}
                {settings.storeAddress && <p>{settings.storeAddress}</p>}
              </div>
            </div>

            <div className="border-y border-[#E4E4E7] divide-y divide-[#F4F4F5] text-sm">
              {invoiceOrder.items.map((item, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-[#09090B]">{item.name}</p>
                    <p className="text-xs text-[#71717A]">
                      {item.color} · {item.storage} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums ltr-price">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#52525B]">
                <span>{t('subtotal')}</span>
                <span className="tabular-nums ltr-price">{formatPrice(invoiceOrder.subtotal)}</span>
              </div>
              {invoiceOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t('discount')}</span>
                  <span className="tabular-nums ltr-price">-{formatPrice(invoiceOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#52525B]">
                <span>{t('deliveryFee')}</span>
                <span className="tabular-nums ltr-price">{formatPrice(invoiceOrder.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E4E4E7] font-semibold text-base text-[#09090B]">
                <span>{t('totalPayable')}</span>
                <span className="tabular-nums ltr-price">{formatPrice(invoiceOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#DC2626] transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#EF4444]" />
                {t('printInvoice')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
