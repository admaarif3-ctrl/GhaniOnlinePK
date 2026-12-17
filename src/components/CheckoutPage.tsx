import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  loadStripe,
  type PaymentRequest as StripePaymentRequest,
  type Stripe,
  type StripeCardElement,
} from '@stripe/stripe-js';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  MessageCircle,
  Package,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DEFAULT_SETTINGS } from '../data/seedCatalog';
import { isOwnerAccountEmail } from '../lib/firebase';
import type { Order, PaymentMethod } from '../types';
import { OfficialLogoMark, ProductImage } from './ProductVisual';

declare global {
  interface Window {
    ApplePaySession?: {
      canMakePayments: () => boolean;
    };
  }
}

export function CheckoutPage() {
  const {
    user,
    resolvedUserEmail,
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
    createGatewayPaymentIntent,
    verifyGatewayPayment,
    placeOrder,
    setView,
    settings,
    gatewayStatus,
    formatPrice,
    notify,
    t,
    tOrderStatus,
    tPaymentMethod,
    tPaymentStatus,
    products,
    getLocalizedProduct,
  } = useStore();

  const paymentConfig = settings.paymentConfig || DEFAULT_SETTINGS.paymentConfig!;
  const activeDeliveryAreas = useMemo(
    () => (settings.deliveryAreas || []).filter((a) => a.isActive),
    [settings.deliveryAreas]
  );
  const selectedArea = activeDeliveryAreas.find((a) => a.id === selectedDeliveryAreaId);

  const debitEnabled = paymentConfig.enableDebitCard ?? paymentConfig.enableOnlineCard;
  const creditEnabled = paymentConfig.enableCreditCard ?? paymentConfig.enableOnlineCard;
  const applePayEnabled = Boolean(paymentConfig.enableApplePay);

  const enabledMethods = useMemo(() => {
    const list: PaymentMethod[] = [];
    if (paymentConfig.enableCOD) list.push('Cash on Delivery');
    if (paymentConfig.enableBankTransfer) list.push('Bank Transfer');
    if (debitEnabled) list.push('Debit Card');
    if (creditEnabled) list.push('Credit Card');
    if (applePayEnabled) list.push('Apple Pay');
    return list;
  }, [paymentConfig.enableCOD, paymentConfig.enableBankTransfer, debitEnabled, creditEnabled, applePayEnabled]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Stripe & Apple Pay state
  const [stripeInstance, setStripeInstance] = useState<Stripe | null>(null);
  const [cardComplete, setCardComplete] = useState(false);
  const [cardError, setCardError] = useState('');
  const cardMountRef = useRef<HTMLDivElement | null>(null);
  const cardElementRef = useRef<StripeCardElement | null>(null);

  const [applePayBrowserSupported, setApplePayBrowserSupported] = useState(false);
  const [applePayChecking, setApplePayChecking] = useState(false);
  const applePayRequestRef = useRef<StripePaymentRequest | null>(null);
  const latestFormRef = useRef({
    customerName,
    customerPhone,
    customerEmail,
    country,
    city,
    address,
    orderNotes,
    selectedAreaRegion: selectedArea?.region || '',
  });
  latestFormRef.current = {
    customerName,
    customerPhone,
    customerEmail,
    country,
    city,
    address,
    orderNotes,
    selectedAreaRegion: selectedArea?.region || '',
  };

  useEffect(() => {
    if (enabledMethods.length > 0 && !enabledMethods.includes(paymentMethod)) {
      setPaymentMethod(enabledMethods[0]);
    }
  }, [enabledMethods, paymentMethod]);

  useEffect(() => {
    if (userProfile) {
      const safeName = isOwnerAccountEmail(resolvedUserEmail || userProfile.email)
        ? ''
        : userProfile.displayName || '';
      const safeEmail = isOwnerAccountEmail(resolvedUserEmail || userProfile.email)
        ? ''
        : userProfile.email || '';
      setCustomerName((prev) => prev || safeName);
      setCustomerPhone((prev) => prev || userProfile.phone || '');
      setCustomerEmail((prev) => prev || safeEmail);
      setCountry((prev) => prev || userProfile.country || 'Pakistan');
      setCity((prev) => prev || userProfile.city || '');
      setAddress((prev) => prev || userProfile.address || '');
    } else if (user) {
      const emailToCheck = resolvedUserEmail || user.email || '';
      if (!isOwnerAccountEmail(emailToCheck)) {
        setCustomerName((prev) => prev || user.displayName || '');
        setCustomerEmail((prev) => prev || emailToCheck);
      }
    }
  }, [user, userProfile, resolvedUserEmail]);

  // Initialize Stripe JS only when publishable key is configured
  useEffect(() => {
    let active = true;
    const pubKey = (paymentConfig.cardPublicKey || '').trim();
    if (!pubKey || (!pubKey.startsWith('pk_live_') && !pubKey.startsWith('pk_test_'))) {
      setStripeInstance(null);
      return;
    }
    void loadStripe(pubKey)
      .then((instance) => {
        if (active) setStripeInstance(instance);
      })
      .catch(() => {
        if (active) setStripeInstance(null);
      });
    return () => {
      active = false;
    };
  }, [paymentConfig.cardPublicKey]);

  const isCardSelected = paymentMethod === 'Debit Card' || paymentMethod === 'Credit Card';
  const isCardGatewayReady =
    gatewayStatus.stripeConfigured &&
    Boolean(paymentConfig.cardPublicKey?.trim()) &&
    Boolean(stripeInstance);

  // Mount Stripe Card Element for Debit/Credit Card
  useEffect(() => {
    if (!isCardSelected || !isCardGatewayReady || !stripeInstance || !cardMountRef.current) {
      if (cardElementRef.current) {
        cardElementRef.current.destroy();
        cardElementRef.current = null;
      }
      setCardComplete(false);
      return;
    }

    const elements = stripeInstance.elements();
    const card = elements.create('card', {
      hidePostalCode: true,
      style: {
        base: {
          fontSize: '14px',
          color: '#09090B',
          fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
          '::placeholder': { color: '#A1A1AA' },
        },
        invalid: { color: '#DC2626' },
      },
    });
    card.mount(cardMountRef.current);
    card.on('change', (ev) => {
      setCardComplete(ev.complete);
      setCardError(ev.error ? ev.error.message : '');
    });
    cardElementRef.current = card;

    return () => {
      card.destroy();
      cardElementRef.current = null;
    };
  }, [isCardSelected, isCardGatewayReady, stripeInstance]);

  // Check Apple Pay real server + HTTPS + Merchant ID + Domain + Device/Browser eligibility
  const isHttps =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'https:' || gatewayStatus.httpsActive);
  const appleMerchantReady =
    isHttps &&
    gatewayStatus.stripeConfigured &&
    Boolean(paymentConfig.cardPublicKey?.trim()) &&
    (Boolean(paymentConfig.appleMerchantId?.trim()) || gatewayStatus.applePayMerchantIdConfigured) &&
    gatewayStatus.applePayDomainAssociationConfigured;

  useEffect(() => {
    if (paymentMethod !== 'Apple Pay' || !appleMerchantReady || !stripeInstance || cart.length === 0) {
      setApplePayBrowserSupported(false);
      return;
    }

    let cancelled = false;
    applePayRequestRef.current = null;
    setApplePayChecking(true);

    const amountMinor = Math.max(100, Math.round(finalTotal * 100));
    const paymentRequest: StripePaymentRequest = stripeInstance.paymentRequest({
      country: 'PK',
      currency: 'pkr',
      total: {
        label: paymentConfig.appleMerchantName || settings.storeName || 'GHANI-ONLINE STORE',
        amount: amountMinor,
      },
      requestPayerName: true,
      requestPayerEmail: true,
    });

    paymentRequest.on('paymentmethod', async (ev) => {
      const f = latestFormRef.current;
      if (!user) {
        ev.complete('fail');
        setErrorMsg(t('signInToOrder'));
        return;
      }
      if (!f.customerName.trim() || !f.customerPhone.trim() || !f.address.trim() || !f.city.trim()) {
        ev.complete('fail');
        setErrorMsg(t('shippingDetails'));
        return;
      }

      setSubmitting(true);
      setErrorMsg('');
      try {
        const orderNumber = `GH-${String(Date.now()).slice(-6)}`;
        const { clientSecret, paymentIntentId } = await createGatewayPaymentIntent(
          finalTotal,
          'Apple Pay',
          orderNumber
        );

        const confirmRes = await stripeInstance.confirmCardPayment(
          clientSecret,
          { payment_method: ev.paymentMethod.id },
          { handleActions: false }
        );

        if (confirmRes.error) {
          ev.complete('fail');
          throw new Error(confirmRes.error.message || 'Apple Pay authorization failed.');
        }

        ev.complete('success');

        if (confirmRes.paymentIntent?.status === 'requires_action') {
          const nextRes = await stripeInstance.confirmCardPayment(clientSecret);
          if (nextRes.error) {
            throw new Error(nextRes.error.message || 'Apple Pay 3DS confirmation failed.');
          }
        }

        const verified = await verifyGatewayPayment(paymentIntentId, finalTotal, 'Apple Pay');
        const order = await placeOrder({
          customerName: f.customerName,
          customerPhone: f.customerPhone,
          customerEmail: f.customerEmail || ev.payerEmail || '',
          country: f.country,
          city: f.city,
          address: f.address,
          orderNotes: f.selectedAreaRegion
            ? `${f.orderNotes ? `${f.orderNotes} · ` : ''}Zone: ${f.selectedAreaRegion}`
            : f.orderNotes,
          paymentMethod: 'Apple Pay',
          orderNumberOverride: orderNumber,
          paymentMeta: {
            paymentStatus: 'paid',
            transactionRef: verified.transactionRef,
            gatewayProvider: verified.gatewayProvider,
            paymentBrand: verified.paymentBrand,
            cardLast4: verified.cardLast4,
          },
        });
        setPlacedOrder(order);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Apple Pay checkout failed.';
        setErrorMsg(msg);
      } finally {
        setSubmitting(false);
      }
    });

    void paymentRequest.canMakePayment().then((result) => {
      if (cancelled) return;
      setApplePayChecking(false);
      const safariApplePayAvailable =
        typeof window.ApplePaySession !== 'undefined' &&
        typeof window.ApplePaySession.canMakePayments === 'function' &&
        window.ApplePaySession.canMakePayments();

      if (result?.applePay || (result && safariApplePayAvailable)) {
        applePayRequestRef.current = paymentRequest;
        setApplePayBrowserSupported(true);
      } else {
        applePayRequestRef.current = null;
        setApplePayBrowserSupported(false);
      }
    });

    return () => {
      cancelled = true;
      if (applePayRequestRef.current === paymentRequest) {
        applePayRequestRef.current = null;
      }
    };
  }, [
    paymentMethod,
    appleMerchantReady,
    stripeInstance,
    cart.length,
    finalTotal,
    paymentConfig.appleMerchantName,
    settings.storeName,
    user,
    createGatewayPaymentIntent,
    verifyGatewayPayment,
    placeOrder,
    t,
  ]);

  const applySavedAddress = (addrId: string) => {
    const found = userProfile?.savedAddresses?.find((a) => a.id === addrId);
    if (!found) return;
    setCustomerName(found.fullName);
    setCustomerPhone(found.phone);
    setCountry(found.country);
    setCity(found.city);
    setAddress(found.street);
    notify(`${found.label}`, 'info');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg(t('signInToOrder'));
      return;
    }
    if (userProfile?.isBlocked) {
      setErrorMsg(t('accountBlockedBanner'));
      return;
    }
    if (enabledMethods.length === 0) {
      setErrorMsg(t('noPaymentMethodEnabled'));
      return;
    }
    if (paymentMethod === 'Apple Pay') {
      setErrorMsg(
        appleMerchantReady && applePayBrowserSupported
          ? t('applePayDesc')
          : !appleMerchantReady
          ? t('applePayMerchantNotReady')
          : t('applePayUnavailableDevice')
      );
      return;
    }

    setSubmitting(true);
    try {
      const orderNumber = `GH-${String(Date.now()).slice(-6)}`;
      let paymentMeta:
        | {
            paymentStatus: 'paid' | 'pending';
            transactionRef?: string;
            gatewayProvider?: string;
            paymentBrand?: string;
            cardLast4?: string;
          }
        | undefined;

      if (paymentMethod === 'Debit Card' || paymentMethod === 'Credit Card') {
        if (!isCardGatewayReady || !stripeInstance || !cardElementRef.current) {
          throw new Error(t('gatewayNotConfigured'));
        }
        if (!cardComplete) {
          throw new Error(cardError || t('cardDetailsLabel'));
        }

        const { clientSecret, paymentIntentId } = await createGatewayPaymentIntent(
          finalTotal,
          paymentMethod,
          orderNumber
        );

        const confirmRes = await stripeInstance.confirmCardPayment(clientSecret, {
          payment_method: {
            card: cardElementRef.current,
            billing_details: {
              name: customerName.trim(),
              email: customerEmail.trim(),
              phone: customerPhone.trim(),
            },
          },
        });

        if (confirmRes.error) {
          throw new Error(confirmRes.error.message || 'Card payment declined or failed.');
        }

        const verified = await verifyGatewayPayment(paymentIntentId, finalTotal, paymentMethod);
        paymentMeta = {
          paymentStatus: 'paid',
          transactionRef: verified.transactionRef,
          gatewayProvider: verified.gatewayProvider,
          paymentBrand: verified.paymentBrand,
          cardLast4: verified.cardLast4,
        };
      }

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
        orderNumberOverride: orderNumber,
        paymentMeta,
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
    const waMessage = `Hello ${settings.storeName || 'GHANI-ONLINE STORE'}! Order Confirmed:\n\n*Order Number:* ${placedOrder.orderNumber}\n*Name:* ${placedOrder.customerName}\n*Phone:* ${placedOrder.customerPhone}\n*Address:* ${placedOrder.address}, ${placedOrder.city}, ${placedOrder.country}\n*Payment:* ${placedOrder.paymentMethod}${placedOrder.transactionRef ? ` (${placedOrder.transactionRef})` : ''}\n\n*Items:*\n${itemsSummary}\n\n*Total Payable:* ${formatPrice(placedOrder.totalAmount)}`;
    const whatsappShareUrl = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
      waMessage
    )}`;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-8 sm:p-10 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-[#DC2626] font-semibold">
                  {t('orderSuccessTitle')}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#09090B]">
                  {placedOrder.customerName}
                </h1>
              </div>
            </div>
            <OfficialLogoMark sizeClass="w-14 h-14 sm:w-16 sm:h-16" />
          </div>

          <p className="text-sm text-[#52525B] mb-6">{t('orderSuccessMsg')}</p>

          <div className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl p-5 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-[#71717A]">#</p>
              <p className="font-mono text-base font-semibold text-[#09090B] ltr-price">
                {placedOrder.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">{t('orderHistory')}</p>
              <p className="text-sm font-semibold text-[#DC2626]">
                {tOrderStatus(placedOrder.status)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">{t('paymentMethodHeading')}</p>
              <p className="text-sm font-semibold text-[#09090B]">
                {tPaymentMethod(placedOrder.paymentMethod)}
                {placedOrder.cardLast4 ? ` ·••${placedOrder.cardLast4}` : ''}
              </p>
              {placedOrder.paymentStatus && (
                <p className="text-[11px] font-semibold text-emerald-700">
                  {tPaymentStatus(placedOrder.paymentStatus)}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-[#71717A]">{t('totalPayable')}</p>
              <p className="text-lg font-semibold text-[#09090B] tabular-nums ltr-price">
                {formatPrice(placedOrder.totalAmount)}
              </p>
            </div>
          </div>

          {placedOrder.transactionRef && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 mb-6 text-xs text-emerald-900">
              <p className="font-semibold mb-1">{tPaymentStatus('paid')}</p>
              <p className="font-mono ltr-price">
                {placedOrder.gatewayProvider || 'Stripe'} · {placedOrder.transactionRef}
              </p>
            </div>
          )}

          {placedOrder.paymentMethod === 'Bank Transfer' && (
            <div className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl p-4 mb-6 text-xs text-[#52525B]">
              <p className="font-semibold text-[#09090B] mb-1">{t('bankTitle')}</p>
              <p>{settings.bankAccountDetails}</p>
            </div>
          )}

          <div className="space-y-3 mb-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              {t('orderSummary')}
            </h2>
            {placedOrder.items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                className="flex items-center justify-between gap-4 py-2.5 border-b border-[#F4F4F5]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F4F4F5] shrink-0">
                    <ProductImage src={item.image} alt={item.name} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#09090B] truncate">{item.name}</p>
                    <p className="text-xs text-[#71717A]">
                      {item.color} · {item.storage} · x{item.quantity}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-[#09090B] tabular-nums shrink-0 ltr-price">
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
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setView('account')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#DC2626] transition-colors cursor-pointer"
            >
              <Package className="w-4 h-4 text-[#EF4444]" />
              {t('viewMyOrders')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <OfficialLogoMark sizeClass="w-20 h-20" className="mx-auto mb-5" />
        <h1 className="font-display text-2xl font-semibold text-[#09090B] mb-2">
          {t('emptyBagTitle')}
        </h1>
        <p className="text-sm text-[#71717A] mb-6">{t('emptyCheckoutMsg')}</p>
        <button
          type="button"
          onClick={() => setView('catalog')}
          className="px-6 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#DC2626] transition-colors cursor-pointer"
        >
          {t('exploreCatalog')}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => setView('catalog')}
        className="inline-flex items-center gap-2 text-sm text-[#52525B] hover:text-[#09090B] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        {t('continueShopping')}
      </button>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery & Payment Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-4 mb-6">
              <OfficialLogoMark sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#DC2626] font-semibold">
                  {settings.storeName || 'GHANI-ONLINE STORE'}
                </p>
                <h1 className="font-display text-2xl font-semibold text-[#09090B]">
                  {t('checkoutTitle')}
                </h1>
                <p className="text-sm text-[#71717A]">{t('checkoutSubtitle')}</p>
              </div>
            </div>

            {!user && (
              <div className="mb-6 p-4 rounded-xl bg-[#09090B] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/10">
                <div className="flex items-center gap-3">
                  <OfficialLogoMark sizeClass="w-12 h-12" />
                  <div>
                    <p className="text-sm font-semibold">{t('signInToOrder')}</p>
                    <p className="text-xs text-zinc-400">{settings.storeName || 'GHANI-ONLINE STORE'}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] whitespace-nowrap cursor-pointer"
                >
                  {t('continueWithGoogle')}
                </button>
              </div>
            )}

            {userProfile?.savedAddresses && userProfile.savedAddresses.length > 0 && (
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] mb-2">
                  {t('useSavedAddress')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {userProfile.savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr.id)}
                      className="px-3.5 py-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium text-[#09090B] hover:border-[#DC2626] cursor-pointer"
                    >
                      {addr.label} · {addr.city}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  {t('fullName')} *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Muhammad Ali"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  {t('phoneNumber')} *
                </label>
                <input
                  type="tel"
                  required
                  minLength={5}
                  maxLength={30}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B] ltr-price"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  {t('emailAddress')} *
                </label>
                <input
                  type="email"
                  required
                  maxLength={150}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="customer@example.com"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  {t('country')} *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Pakistan"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  {t('city')} *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Lahore / Karachi / Islamabad"
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
                />
              </div>

              {activeDeliveryAreas.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                    {t('deliveryZone')}
                  </label>
                  <select
                    value={selectedDeliveryAreaId}
                    onChange={(e) => setSelectedDeliveryAreaId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm bg-white focus:outline-none focus:border-[#09090B] cursor-pointer"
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
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  {t('streetAddress')} *
                </label>
                <textarea
                  required
                  minLength={5}
                  maxLength={350}
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t('streetAddress')}
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  {t('orderNotes')}
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder={t('orderNotes')}
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
                />
              </div>
            </div>
          </div>

          {/* Payment Method Selection (5 Supported Checkout Options) */}
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-lg font-semibold text-[#09090B] mb-4">
              {t('paymentMethodHeading')}
            </h2>

            {enabledMethods.length === 0 && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 mb-4">
                {t('noPaymentMethodEnabled')}
              </div>
            )}

            <div className="space-y-3">
              {/* 1. Cash on Delivery */}
              {paymentConfig.enableCOD && (
                <label
                  className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'Cash on Delivery'
                      ? 'border-[#09090B] bg-[#FAFAFA]'
                      : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Cash on Delivery'}
                    onChange={() => setPaymentMethod('Cash on Delivery')}
                    className="mt-1 accent-[#09090B]"
                  />
                  <Banknote className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#09090B]">{t('codTitle')}</p>
                    <p className="text-xs text-[#71717A] mt-0.5">{t('codDesc')}</p>
                  </div>
                </label>
              )}

              {/* 2. Bank Transfer */}
              {paymentConfig.enableBankTransfer && (
                <label
                  className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'Bank Transfer'
                      ? 'border-[#09090B] bg-[#FAFAFA]'
                      : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Bank Transfer'}
                    onChange={() => setPaymentMethod('Bank Transfer')}
                    className="mt-1 accent-[#09090B]"
                  />
                  <Building2 className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#09090B]">{t('bankTitle')}</p>
                    <p className="text-xs text-[#71717A] mt-0.5">
                      {settings.bankAccountDetails || t('bankDesc')}
                    </p>
                  </div>
                </label>
              )}

              {/* 3. Debit Card */}
              {debitEnabled && (
                <div
                  className={`rounded-xl border transition-colors ${
                    paymentMethod === 'Debit Card'
                      ? 'border-[#09090B] bg-[#FAFAFA]'
                      : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                  }`}
                >
                  <label className="flex items-start gap-3.5 p-4 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'Debit Card'}
                      onChange={() => setPaymentMethod('Debit Card')}
                      className="mt-1 accent-[#09090B]"
                    />
                    <CreditCard className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#09090B]">{t('debitCardTitle')}</p>
                      <p className="text-xs text-[#71717A] mt-0.5">{t('debitCardDesc')}</p>
                    </div>
                  </label>

                  {paymentMethod === 'Debit Card' && (
                    <div className="px-4 pb-4 pt-1 space-y-3 border-t border-[#E4E4E7]/70">
                      {isCardGatewayReady ? (
                        <>
                          <p className="text-xs font-semibold text-[#09090B]">
                            {t('cardDetailsLabel')}
                          </p>
                          <div
                            ref={cardMountRef}
                            className="p-3.5 rounded-lg bg-white border border-[#E4E4E7]"
                          />
                          {cardError && (
                            <p className="text-xs text-red-600">{cardError}</p>
                          )}
                          <p className="text-[11px] text-[#71717A]">{t('cardSecurityNote')}</p>
                        </>
                      ) : (
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{t('gatewayNotConfigured')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 4. Credit Card */}
              {creditEnabled && (
                <div
                  className={`rounded-xl border transition-colors ${
                    paymentMethod === 'Credit Card'
                      ? 'border-[#09090B] bg-[#FAFAFA]'
                      : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                  }`}
                >
                  <label className="flex items-start gap-3.5 p-4 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'Credit Card'}
                      onChange={() => setPaymentMethod('Credit Card')}
                      className="mt-1 accent-[#09090B]"
                    />
                    <CreditCard className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#09090B]">{t('creditCardTitle')}</p>
                      <p className="text-xs text-[#71717A] mt-0.5">{t('creditCardDesc')}</p>
                    </div>
                  </label>

                  {paymentMethod === 'Credit Card' && (
                    <div className="px-4 pb-4 pt-1 space-y-3 border-t border-[#E4E4E7]/70">
                      {isCardGatewayReady ? (
                        <>
                          <p className="text-xs font-semibold text-[#09090B]">
                            {t('cardDetailsLabel')}
                          </p>
                          <div
                            ref={cardMountRef}
                            className="p-3.5 rounded-lg bg-white border border-[#E4E4E7]"
                          />
                          {cardError && (
                            <p className="text-xs text-red-600">{cardError}</p>
                          )}
                          <p className="text-[11px] text-[#71717A]">{t('cardSecurityNote')}</p>
                        </>
                      ) : (
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{t('gatewayNotConfigured')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 5. Apple Pay */}
              {applePayEnabled && (
                <div
                  className={`rounded-xl border transition-colors ${
                    paymentMethod === 'Apple Pay'
                      ? 'border-[#09090B] bg-[#FAFAFA]'
                      : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                  }`}
                >
                  <label className="flex items-start gap-3.5 p-4 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'Apple Pay'}
                      onChange={() => setPaymentMethod('Apple Pay')}
                      className="mt-1 accent-[#09090B]"
                    />
                    <Smartphone className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#09090B]">{t('applePayTitle')}</p>
                      <p className="text-xs text-[#71717A] mt-0.5">{t('applePayDesc')}</p>
                    </div>
                  </label>

                  {paymentMethod === 'Apple Pay' && (
                    <div className="px-4 pb-4 pt-2 border-t border-[#E4E4E7]/70 space-y-3">
                      {!appleMerchantReady ? (
                        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                          <p className="font-semibold flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            {t('applePayMerchantNotReady')}
                          </p>
                          <ul className="list-disc ps-5 text-[11px] space-y-0.5">
                            <li>HTTPS: {isHttps ? 'OK' : 'Required'}</li>
                            <li>Gateway Keys: {gatewayStatus.stripeConfigured && paymentConfig.cardPublicKey ? 'OK' : 'Pending'}</li>
                            <li>Merchant ID: {paymentConfig.appleMerchantId || gatewayStatus.applePayMerchantIdConfigured ? 'OK' : 'Pending'}</li>
                            <li>Domain Verification File: {gatewayStatus.applePayDomainAssociationConfigured ? 'OK' : 'Pending'}</li>
                          </ul>
                        </div>
                      ) : applePayChecking ? (
                        <p className="text-xs text-[#71717A]">{t('processingPayment')}</p>
                      ) : applePayBrowserSupported ? (
                        <div className="space-y-2">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => {
                              setErrorMsg('');
                              if (!user) {
                                setErrorMsg(t('signInToOrder'));
                                return;
                              }
                              if (
                                !customerName.trim() ||
                                !customerPhone.trim() ||
                                !address.trim() ||
                                !city.trim()
                              ) {
                                setErrorMsg(t('shippingDetails'));
                                return;
                              }
                              applePayRequestRef.current?.show();
                            }}
                            className="w-full h-12 rounded-lg bg-black text-white text-sm font-semibold tracking-tight hover:bg-[#1C1C1E] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span className="text-base leading-none" aria-hidden="true"></span>
                            <span>Pay · {formatPrice(finalTotal)}</span>
                          </button>
                          <p className="text-[11px] text-[#71717A]">{t('cardSecurityNote')}</p>
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{t('applePayUnavailableDevice')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            {paymentMethod !== 'Apple Pay' && (
              <button
                type="submit"
                disabled={
                  submitting ||
                  enabledMethods.length === 0 ||
                  (isCardSelected && !isCardGatewayReady)
                }
                className="mt-6 w-full py-4 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#DC2626] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Lock className="w-4 h-4 text-[#EF4444]" />
                {submitting
                  ? t('processingPayment')
                  : `${isCardSelected ? t('payAndPlaceOrder') : t('placeOrderCod')} · ${formatPrice(finalTotal)}`}
              </button>
            )}
          </div>
        </form>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 sticky top-24">
          <h2 className="font-display text-lg font-semibold text-[#09090B] mb-5">
            {t('orderSummary')} ({cart.reduce((s, i) => s + i.quantity, 0)})
          </h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pe-1 mb-5">
            {cart.map((item) => {
              const prod = products.find((p) => p.id === item.productId);
              const displayName = prod ? getLocalizedProduct(prod).name : item.name;
              return (
                <div key={item.key} className="flex items-center gap-3.5">
                  <div className="w-16 h-14 rounded-lg overflow-hidden bg-[#F4F4F5] border border-[#E4E4E7] shrink-0">
                    <ProductImage src={item.image} alt={displayName} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#09090B] truncate">{displayName}</p>
                    <p className="text-xs text-[#71717A]">
                      {item.color} · {item.storage} · x{item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[#09090B] tabular-nums shrink-0 ltr-price">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#E4E4E7] text-sm">
            <div className="flex justify-between text-[#52525B]">
              <span>{t('subtotal')}</span>
              <span className="tabular-nums font-medium text-[#09090B] ltr-price">
                {formatPrice(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t('discount')} ({appliedCoupon?.code})</span>
                <span className="tabular-nums font-medium ltr-price">
                  -{formatPrice(discountAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#52525B]">
              <span>
                {t('deliveryFee')}
                {selectedArea ? ` (${selectedArea.estimatedTime})` : ''}
              </span>
              <span className="tabular-nums font-medium text-[#09090B] ltr-price">
                {deliveryCharge === 0 ? t('freeDelivery') : formatPrice(deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E4E4E7] text-base font-semibold text-[#09090B]">
              <span>{t('totalPayable')}</span>
              <span className="tabular-nums text-lg ltr-price">{formatPrice(finalTotal)}</span>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E4E4E7] flex items-center gap-2.5 text-xs text-[#71717A]">
            <Truck className="w-4 h-4 text-[#DC2626] shrink-0" />
            <span>
              {selectedArea
                ? `${selectedArea.region}: ${selectedArea.estimatedTime}`
                : settings.estimatedDeliveryTime}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2.5 text-xs text-[#71717A]">
            <ShieldCheck className="w-4 h-4 text-[#DC2626] shrink-0" />
            <span>{t('verifiedWarranty')}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
