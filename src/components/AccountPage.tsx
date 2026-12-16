import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Order, OrderStatus, SavedAddress } from '../types';
import { ProductCard } from './ProductCard';
import { ProductImage } from './ProductVisual';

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
    userProfile,
    signInWithGoogle,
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
  } = useStore();

  const [activeTab, setActiveTab] = useState<'orders' | 'profile' | 'addresses' | 'favorites'>('orders');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Profile Form State
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address Form State
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrCountry, setAddrCountry] = useState('United Arab Emirates');
  const [addrCity, setAddrCity] = useState('');
  const [addrStreet, setAddrStreet] = useState('');

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setCountry(userProfile.country || '');
      setCity(userProfile.city || '');
      setAddress(userProfile.address || '');
      setAddrName(userProfile.displayName || '');
      setAddrPhone(userProfile.phone || '');
    }
  }, [userProfile]);

  const favoriteProducts = useMemo(
    () => products.filter((p) => favorites.includes(p.id)),
    [products, favorites]
  );

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#E7E5DF] rounded-2xl p-8 sm:p-10 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#F4F3EF] flex items-center justify-center mx-auto mb-5">
            <UserIcon className="w-6 h-6 text-[#9E7D38]" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#111113] mb-2">
            Customer Account &amp; Order Tracking
          </h1>
          <p className="text-sm text-[#71717A] mb-6 leading-relaxed">
            Register or sign in with Google to view previous orders, track live shipment status, manage delivery addresses, and sync your saved favorites.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#27272A] transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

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
      displayName: userProfile?.displayName || displayName || user.displayName || 'Customer',
      phone: userProfile?.phone || phone || '',
      country: userProfile?.country || country || '',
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
      displayName: userProfile?.displayName || displayName || 'Customer',
      phone: userProfile?.phone || phone || '',
      country: userProfile?.country || country || '',
      city: userProfile?.city || city || '',
      address: userProfile?.address || address || '',
      savedAddresses: next,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E7E5DF] mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-medium mb-1">
            Customer Portal
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#111113]">
            {userProfile?.displayName || user.displayName || 'My Account'}
          </h1>
          <p className="text-sm text-[#71717A]">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111113] text-[#DFBE6F] text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Control Panel
            </button>
          )}
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E7E5DF] bg-white text-sm font-medium text-[#111113] hover:bg-[#F4F3EF] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {userProfile?.isBlocked && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          Your customer account is currently suspended from placing new orders or posting reviews. Contact {settings.storeName} support ({settings.contactEmail}) if you believe this is an error.
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {[
          { key: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { key: 'profile', label: 'Profile', icon: UserIcon },
          { key: 'addresses', label: 'Delivery Addresses', icon: MapPin },
          { key: 'favorites', label: `Favorites (${favoriteProducts.length})`, icon: Heart },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-[#111113] text-white border-[#111113]'
                  : 'bg-white text-[#52525B] border-[#E7E5DF] hover:border-[#111113]'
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
            <div className="bg-white border border-[#E7E5DF] rounded-2xl p-12 text-center">
              <Package className="w-8 h-8 text-[#9E7D38] mx-auto mb-3" />
              <h2 className="font-display text-lg font-semibold text-[#111113] mb-1">
                No orders yet
              </h2>
              <p className="text-sm text-[#71717A]">
                When you place an order, you can track its real-time progress right here.
              </p>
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
                  className="bg-white border border-[#E7E5DF] rounded-2xl p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F4F3EF]">
                    <div>
                      <p className="text-xs text-[#71717A]">Order Number</p>
                      <p className="font-mono text-base font-semibold text-[#111113]">
                        {order.orderNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#71717A]">Status</p>
                      <p
                        className={`text-sm font-semibold ${
                          order.status === 'Cancelled'
                            ? 'text-red-600'
                            : order.status === 'Delivered'
                            ? 'text-emerald-700'
                            : 'text-[#9E7D38]'
                        }`}
                      >
                        {order.status}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#71717A]">Payment</p>
                      <p className="text-sm font-medium text-[#111113]">{order.paymentMethod}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#71717A]">Total</p>
                      <p className="text-base font-semibold text-[#111113] tabular-nums">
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
                                completed ? 'bg-[#C69C46]' : 'bg-[#E7E5DF]'
                              }`}
                            />
                            <p
                              className={`text-[11px] font-medium truncate ${
                                completed ? 'text-[#111113]' : 'text-[#A1A1AA]'
                              }`}
                            >
                              {step}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items Preview */}
                  <div className="flex flex-wrap gap-3">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${item.productId}-${idx}`}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAFAFA] border border-[#E7E5DF]"
                      >
                        <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#F4F3EF]">
                          <ProductImage src={item.image} alt={item.name} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#111113]">{item.name}</p>
                          <p className="text-[11px] text-[#71717A]">
                            {item.color} · {item.storage} · x{item.quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedOrder(selectedOrder?.id === order.id ? null : order)
                      }
                      className="text-xs font-semibold text-[#111113] underline underline-offset-4 cursor-pointer"
                    >
                      {selectedOrder?.id === order.id ? 'Hide Full Details' : 'View Order Details'}
                    </button>

                    <div className="flex flex-wrap gap-2">
                      {order.status === 'New Order' && (
                        <button
                          type="button"
                          onClick={() => void cancelOwnOrder(order.id)}
                          className="px-3.5 py-2 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                      <a
                        href={waTrackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp Support
                      </a>
                    </div>
                  </div>

                  {selectedOrder?.id === order.id && (
                    <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E7E5DF] text-xs text-[#52525B] grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="font-semibold text-[#111113] mb-1">Shipping Destination</p>
                        <p>{order.customerName}</p>
                        <p>{order.customerPhone}</p>
                        <p>
                          {order.address}, {order.city}, {order.country}
                        </p>
                        {order.orderNotes && (
                          <p className="mt-1 italic">Note: {order.orderNotes}</p>
                        )}
                      </div>
                      <div className="space-y-1">
                        <p className="font-semibold text-[#111113] mb-1">Financial Summary</p>
                        <p>Subtotal: {formatPrice(order.subtotal)}</p>
                        <p>Discount: -{formatPrice(order.discountAmount)}</p>
                        <p>Delivery: {formatPrice(order.deliveryCharge)}</p>
                        <p className="font-semibold text-[#111113]">
                          Total Paid/Payable: {formatPrice(order.totalAmount)}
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
          className="max-w-2xl bg-white border border-[#E7E5DF] rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#111113] mb-2">
            Personal Details
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                Mobile Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+971 50 ..."
                className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                Country
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                Default Street Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#DFBE6F]" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}

      {/* Tab 3: Saved Delivery Addresses */}
      {activeTab === 'addresses' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            {(userProfile?.savedAddresses || []).length === 0 ? (
              <div className="bg-white border border-[#E7E5DF] rounded-2xl p-8 text-center text-sm text-[#71717A]">
                No saved delivery addresses yet. Add one on the right for 1-click checkout.
              </div>
            ) : (
              userProfile?.savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-white border border-[#E7E5DF] rounded-2xl p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#9E7D38] font-semibold">
                      {addr.label}
                    </p>
                    <p className="text-sm font-semibold text-[#111113] mt-0.5">{addr.fullName}</p>
                    <p className="text-xs text-[#52525B] mt-1">{addr.phone}</p>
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
            className="lg:col-span-5 bg-white border border-[#E7E5DF] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#111113]">
              Add Delivery Address
            </h2>
            <input
              type="text"
              required
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Label (Home, Office)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
            />
            <input
              type="text"
              required
              value={addrName}
              onChange={(e) => setAddrName(e.target.value)}
              placeholder="Recipient Full Name"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
            />
            <input
              type="tel"
              required
              value={addrPhone}
              onChange={(e) => setAddrPhone(e.target.value)}
              placeholder="Mobile Number"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={addrCountry}
                onChange={(e) => setAddrCountry(e.target.value)}
                placeholder="Country"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
              />
              <input
                type="text"
                required
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="City"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
              />
            </div>
            <input
              type="text"
              required
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder="Street, Building, Apartment"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E7E5DF] text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#27272A] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#DFBE6F]" />
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* Tab 4: Favorites */}
      {activeTab === 'favorites' && (
        <div>
          {favoriteProducts.length === 0 ? (
            <div className="bg-white border border-[#E7E5DF] rounded-2xl p-12 text-center text-sm text-[#71717A]">
              You have no saved favorite devices yet. Click the heart icon on any product to save it.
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
    </div>
  );
}
