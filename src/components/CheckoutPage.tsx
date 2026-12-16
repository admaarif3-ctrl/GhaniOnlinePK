import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  MessageCircle,
  Package,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DEFAULT_SETTINGS } from '../data/seedCatalog';
import type { Order, PaymentMethod } from '../types';
import { ProductImage } from './ProductVisual';

export function CheckoutPage() {
  const {
    user,
    userProfile,
    signInWithGoogle,
    cart,
    subtotal,
    appliedCoupon,
    discountAmount,
    selectedDeliveryAreaId,
    setSelectedDeliveryAreaId,
    deliveryCharge,
    finalTotal,
    placeOrder,
    setView,
    settings,
    formatPrice,
    notify,
  } = useStore();

  const paymentConfig = settings.paymentConfig || DEFAULT_SETTINGS.paymentConfig!;
  const activeDeliveryAreas = useMemo(
    () => (settings.deliveryAreas || []).filter((a) => a.isActive),
    [settings.deliveryAreas]
  );
  const selectedArea = activeDeliveryAreas.find((a) => a.id === selectedDeliveryAreaId);

  const enabledMethods = useMemo(() => {
    const list: PaymentMethod[] = [];
    if (paymentConfig.enableCOD) list.push('Cash on Delivery');
    if (paymentConfig.enableBankTransfer) list.push('Bank Transfer');
    if (paymentConfig.enableOnlineCard) list.push('Online Card Payment');
    return list;
  }, [paymentConfig]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [country, setCountry] = useState('United Arab Emirates');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (enabledMethods.length > 0 && !enabledMethods.includes(paymentMethod)) {
      setPaymentMethod(enabledMethods[0]);
    }
  }, [enabledMethods, paymentMethod]);

  useEffect(() => {
    if (userProfile) {
      setCustomerName((prev) => prev || userProfile.displayName || '');
      setCustomerPhone((prev) => prev || userProfile.phone || '');
      setCustomerEmail((prev) => prev || userProfile.email || '');
      setCountry((prev) => prev || userProfile.country || 'United Arab Emirates');
      setCity((prev) => prev || userProfile.city || '');
      setAddress((prev) => prev || userProfile.address || '');
    } else if (user) {
      setCustomerName((prev) => prev || user.displayName || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [user, userProfile]);

  const applySavedAddress = (addrId: string) => {
    const found = userProfile?.savedAddresses?.find((a) => a.id === addrId);
    if (!found) return;
    setCustomerName(found.fullName);
    setCustomerPhone(found.phone);
    setCountry(found.country);
    setCity(found.city);
    setAddress(found.street);
    notify(`Applied "${found.label}" address.`, 'info');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg('Please sign in with Google below so your order can be securely verified and tracked.');
      return;
    }
    if (userProfile?.isBlocked) {
      setErrorMsg('Your account is currently restricted from placing orders. Please contact support.');
      return;
    }
    if (enabledMethods.length === 0) {
      setErrorMsg('No payment method is currently enabled by the store administrator.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrder({
        customerName,
        customerPhone,
        customerEmail,
        country,
        city,
        address,
        orderNotes: selectedArea
          ? `${orderNotes ? `${orderNotes} · ` : ''}Zone: ${selectedArea.region}`
          : orderNotes,
        paymentMethod,
      });
      setPlacedOrder(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to place order.';
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  // Order Confirmation Screen
  if (placedOrder) {
    const itemsSummary = placedOrder.items
      .map(
        (i) =>
          `• ${i.name} (${i.color}, ${i.storage}) x${i.quantity} = ${formatPrice(i.price * i.quantity)}`
      )
      .join('\n');
    const waMessage = `Hello ${settings.storeName || 'Ghani Online Shop'}! I have placed an order:\n\n*Order Number:* ${placedOrder.orderNumber}\n*Name:* ${placedOrder.customerName}\n*Phone:* ${placedOrder.customerPhone}\n*Address:* ${placedOrder.address}, ${placedOrder.city}, ${placedOrder.country}\n*Payment:* ${placedOrder.paymentMethod}\n\n*Items:*\n${itemsSummary}\n\n*Total Payable:* ${formatPrice(placedOrder.totalAmount)}`;
    const whatsappShareUrl = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
      waMessage
    )}`;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E7E5DF] rounded-2xl p-8 sm:p-10 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[#9E7D38] font-medium">
                Order Confirmed
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111113]">
                Thank you, {placedOrder.customerName.split(' ')[0]}
              </h1>
            </div>
          </div>

          <div className="bg-[#FAFAFA] border border-[#E7E5DF] rounded-xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#71717A]">Order Reference</p>
              <p className="font-mono text-lg font-semibold text-[#111113]">
                {placedOrder.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Status</p>
              <p className="text-sm font-semibold text-[#9E7D38]">{placedOrder.status}</p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Payment Method</p>
              <p className="text-sm font-semibold text-[#111113]">{placedOrder.paymentMethod}</p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Total Payable</p>
              <p className="text-lg font-semibold text-[#111113] tabular-nums">
                {formatPrice(placedOrder.totalAmount)}
              </p>
            </div>
          </div>

          {placedOrder.paymentMethod === 'Bank Transfer' && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 mb-6 text-xs text-[#52525B]">
              <p className="font-semibold text-[#111113] mb-1">Bank Transfer Instructions</p>
              <p>{settings.bankAccountDetails}</p>
            </div>
          )}

          {placedOrder.paymentMethod === 'Online Card Payment' && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 mb-6 text-xs text-[#52525B]">
              <p className="font-semibold text-[#111113] mb-1">
                {paymentConfig.cardGatewayProvider || 'Online Card Gateway'} Payment Reference
              </p>
              <p>{paymentConfig.cardInstructions}</p>
            </div>
          )}

          <div className="space-y-3 mb-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Order Items
            </h2>
            {placedOrder.items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                className="flex items-center justify-between gap-4 py-2.5 border-b border-[#F4F3EF]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F4F3EF] shrink-0">
                    <ProductImage src={item.image} alt={item.name} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#111113] truncate">{item.name}</p>
                    <p className="text-xs text-[#71717A]">
                      {item.color} · {item.storage} · Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-[#111113] tabular-nums shrink-0">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[220px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Share Order Details on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setView('account')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#27272A] transition-colors cursor-pointer"
            >
              <Package className="w-4 h-4 text-[#DFBE6F]" />
              Track Order
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#111113] mb-2">
          Your bag is empty
        </h1>
        <p className="text-sm text-[#71717A] mb-6">
          Add smartphones or accessories to your bag before checking out.
        </p>
        <button
          type="button"
          onClick={() => setView('catalog')}
          className="px-6 py-3 rounded-lg bg-[#111113] text-white text-sm font-semibold cursor-pointer"
        >
          Explore Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => setView('catalog')}
        className="inline-flex items-center gap-2 text-sm text-[#52525B] hover:text-[#111113] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Continue Shopping
      </button>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery & Payment Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E7E5DF] rounded-2xl p-6 sm:p-8">
            <h1 className="font-display text-2xl font-semibold text-[#111113] mb-1">
              Checkout &amp; Delivery
            </h1>
            <p className="text-sm text-[#71717A] mb-6">
              Enter your delivery destination and preferred payment method.
            </p>

            {!user && (
              <div className="mb-6 p-4 rounded-xl bg-[#111113] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Sign in to confirm &amp; track your order</p>
                  <p className="text-xs text-zinc-400">
                    Links this order directly to your {settings.storeName || 'Ghani Online Shop'} account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2.5 rounded-lg bg-[#C69C46] text-[#111113] text-xs font-semibold hover:bg-[#DFBE6F] whitespace-nowrap cursor-pointer"
                >
                  Sign In with Google
                </button>
              </div>
            )}

            {userProfile?.savedAddresses && userProfile.savedAddresses.length > 0 && (
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] mb-2">
                  Quick Fill from Saved Addresses
                </p>
                <div className="flex flex-wrap gap-2">
                  {userProfile.savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr.id)}
                      className="px-3.5 py-2 rounded-lg border border-[#E7E5DF] bg-[#FAFAFA] text-xs font-medium text-[#111113] hover:border-[#C69C46] cursor-pointer"
                    >
                      {addr.label} · {addr.city}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ahmad Ghani"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  minLength={5}
                  maxLength={30}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+971 50 123 4567"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  maxLength={150}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="United Arab Emirates / Pakistan / Saudi Arabia"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Dubai / Lahore / Riyadh"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>

              {activeDeliveryAreas.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                    Delivery Zone &amp; Courier Speed
                  </label>
                  <select
                    value={selectedDeliveryAreaId}
                    onChange={(e) => setSelectedDeliveryAreaId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm bg-white focus:outline-none focus:border-[#111113] cursor-pointer"
                  >
                    {activeDeliveryAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.region} — {formatPrice(area.fee)} ({area.estimatedTime})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                  Complete Delivery Address *
                </label>
                <textarea
                  required
                  minLength={5}
                  maxLength={350}
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Building, street, apartment/villa number, landmark"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#111113] mb-1.5">
                  Order Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Preferred delivery window or special instructions"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E7E5DF] text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="bg-white border border-[#E7E5DF] rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-lg font-semibold text-[#111113] mb-4">
              Payment Method
            </h2>

            <div className="space-y-3">
              {paymentConfig.enableCOD && (
                <label
                  className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'Cash on Delivery'
                      ? 'border-[#111113] bg-[#FAFAFA]'
                      : 'border-[#E7E5DF] hover:border-[#A1A1AA]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Cash on Delivery'}
                    onChange={() => setPaymentMethod('Cash on Delivery')}
                    className="mt-1 accent-[#111113]"
                  />
                  <Banknote className="w-5 h-5 text-[#9E7D38] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#111113]">Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#71717A] mt-0.5">
                      Pay in cash upon inspection and delivery at your doorstep.
                    </p>
                  </div>
                </label>
              )}

              {paymentConfig.enableBankTransfer && (
                <label
                  className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'Bank Transfer'
                      ? 'border-[#111113] bg-[#FAFAFA]'
                      : 'border-[#E7E5DF] hover:border-[#A1A1AA]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Bank Transfer'}
                    onChange={() => setPaymentMethod('Bank Transfer')}
                    className="mt-1 accent-[#111113]"
                  />
                  <Building2 className="w-5 h-5 text-[#9E7D38] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#111113]">Bank Transfer</p>
                    <p className="text-xs text-[#71717A] mt-0.5">
                      {settings.bankAccountDetails}
                    </p>
                  </div>
                </label>
              )}

              {paymentConfig.enableOnlineCard ? (
                <label
                  className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'Online Card Payment'
                      ? 'border-[#111113] bg-[#FAFAFA]'
                      : 'border-[#E7E5DF] hover:border-[#A1A1AA]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Online Card Payment'}
                    onChange={() => setPaymentMethod('Online Card Payment')}
                    className="mt-1 accent-[#111113]"
                  />
                  <CreditCard className="w-5 h-5 text-[#9E7D38] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#111113]">
                      Online Card Payment ({paymentConfig.cardGatewayProvider || 'Card Gateway'})
                    </p>
                    <p className="text-xs text-[#71717A] mt-0.5">
                      {paymentConfig.cardInstructions}
                    </p>
                  </div>
                </label>
              ) : (
                <div className="flex items-start gap-3.5 p-4 rounded-xl border border-[#E7E5DF] bg-[#FAFAFA]/60 opacity-65">
                  <CreditCard className="w-5 h-5 text-[#A1A1AA] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-[#52525B]">
                      Online Card Payment (Disabled by Store Admin)
                    </p>
                    <p className="text-xs text-[#71717A] mt-0.5">
                      Enable and configure a payment gateway inside the Super Admin Payment Settings to accept cards.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || enabledMethods.length === 0}
              className="mt-6 w-full py-4 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#27272A] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#DFBE6F]" />
              {submitting ? 'Confirming Order...' : `Place Order · ${formatPrice(finalTotal)}`}
            </button>
          </div>
        </form>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E7E5DF] rounded-2xl p-6 sm:p-8 sticky top-24">
          <h2 className="font-display text-lg font-semibold text-[#111113] mb-5">
            Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1 mb-5">
            {cart.map((item) => (
              <div key={item.key} className="flex items-center gap-3.5">
                <div className="w-16 h-14 rounded-lg overflow-hidden bg-[#F4F3EF] border border-[#E7E5DF] shrink-0">
                  <ProductImage src={item.image} alt={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#111113] truncate">{item.name}</p>
                  <p className="text-xs text-[#71717A]">
                    {item.color} · {item.storage} · Qty {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-semibold text-[#111113] tabular-nums shrink-0">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#E7E5DF] text-sm">
            <div className="flex justify-between text-[#52525B]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-[#111113]">
                {formatPrice(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount ({appliedCoupon?.code})</span>
                <span className="tabular-nums font-medium">-{formatPrice(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#52525B]">
              <span>
                Express Delivery
                {selectedArea ? ` (${selectedArea.estimatedTime})` : ''}
              </span>
              <span className="tabular-nums font-medium text-[#111113]">
                {deliveryCharge === 0 ? 'Complimentary' : formatPrice(deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E7E5DF] text-base font-semibold text-[#111113]">
              <span>Final Payable</span>
              <span className="tabular-nums text-lg">{formatPrice(finalTotal)}</span>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E7E5DF] flex items-center gap-2.5 text-xs text-[#71717A]">
            <Truck className="w-4 h-4 text-[#9E7D38] shrink-0" />
            <span>
              {selectedArea
                ? `${selectedArea.region}: ${selectedArea.estimatedTime}`
                : settings.estimatedDeliveryTime || 'Same-day to 48 hours express courier'}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2.5 text-xs text-[#71717A]">
            <ShieldCheck className="w-4 h-4 text-[#9E7D38] shrink-0" />
            <span>Every device ships sealed with official warranty &amp; invoice.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
