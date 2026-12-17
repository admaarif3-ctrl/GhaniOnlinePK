import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Edit3,
  Eye,
  Megaphone,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatSafeEmail, formatSafeIdentityName, isOwnerAccountEmail } from '../../lib/firebase';
import { STUDIO_GALLERY_IMAGES } from '../../data/seedCatalog';
import type { Campaign, Coupon, Product, UserProfile } from '../../types';
import { ProductImage } from '../ProductVisual';

interface AdminCustomersMarketingSectionProps {
  mode: 'customers' | 'offers' | 'coupons';
  onRequestConfirm: (title: string, message: string, onConfirm: () => Promise<void>) => void;
}

export function AdminCustomersMarketingSection({
  mode,
  onRequestConfirm,
}: AdminCustomersMarketingSectionProps) {
  const {
    customers,
    orders,
    coupons,
    allProductsForAdmin,
    allCampaignsForAdmin,
    allCategoriesForAdmin,
    updateProductPartial,
    updateCustomerByAdmin,
    saveCoupon,
    deleteCoupon,
    saveCampaign,
    deleteCampaign,
    uploadProductImage,
    formatPrice,
    notify,
  } = useStore();

  // Customers state
  const [custSearch, setCustSearch] = useState('');
  const [historyCustomer, setHistoryCustomer] = useState<UserProfile | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<UserProfile | null>(null);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cCountry, setCCountry] = useState('');
  const [cCity, setCCity] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cBlocked, setCBlocked] = useState(false);

  // Coupon Form
  const [cpCode, setCpCode] = useState('');
  const [cpType, setCpType] = useState<'percentage' | 'fixed'>('percentage');
  const [cpValue, setCpValue] = useState('10');
  const [cpMinOrder, setCpMinOrder] = useState('100');
  const [cpDesc, setCpDesc] = useState('');
  const [cpActive, setCpActive] = useState(true);

  // Campaign Form
  const [editingCampId, setEditingCampId] = useState<string | undefined>(undefined);
  const [campTitle, setCampTitle] = useState('');
  const [campSubtitle, setCampSubtitle] = useState('');
  const [campBadge, setCampBadge] = useState('Limited-Time Offer');
  const [campImage, setCampImage] = useState(STUDIO_GALLERY_IMAGES[1].url);
  const [campCta, setCampCta] = useState('Shop Offer');
  const [campTarget, setCampTarget] = useState('All');
  const [campEnd, setCampEnd] = useState('2026-12-31');
  const [campActive, setCampActive] = useState(true);
  const [uploadingCampImg, setUploadingCampImg] = useState(false);

  // Quick Offer Product Price Drafts
  const [offerSearch, setOfferSearch] = useState('');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [busyOfferId, setBusyOfferId] = useState<string | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.displayName} ${c.email} ${c.phone} ${c.city}`.toLowerCase().includes(q)
    );
  }, [customers, custSearch]);

  const filteredOfferProducts = useMemo(() => {
    const q = offerSearch.trim().toLowerCase();
    return allProductsForAdmin
      .filter((p) =>
        q ? `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q) : true
      )
      .slice(0, 18);
  }, [allProductsForAdmin, offerSearch]);

  const openEditCustomer = (c: UserProfile) => {
    setEditingCustomer(c);
    setCName(c.displayName);
    setCPhone(c.phone || '');
    setCCountry(c.country || '');
    setCCity(c.city || '');
    setCAddress(c.address || '');
    setCBlocked(Boolean(c.isBlocked));
  };

  const applyOfferPrice = async (prod: Product) => {
    if (busyOfferId === prod.id) return;
    const draft = priceDrafts[prod.id];
    const nextPrice = draft !== undefined ? Number(draft) : prod.discountedPrice;
    if (!Number.isFinite(nextPrice) || nextPrice < 0 || nextPrice > prod.originalPrice) {
      notify('Offer price must be between 0 and the regular selling price.', 'error');
      return;
    }
    setBusyOfferId(prod.id);
    try {
      await updateProductPartial(
        prod.id,
        {
          discountedPrice: nextPrice,
          specialOffer: nextPrice < prod.originalPrice ? true : prod.specialOffer,
        },
        'Updated Product Offer Price'
      );
      setPriceDrafts((prev) => {
        const copy = { ...prev };
        delete copy[prod.id];
        return copy;
      });
    } catch {
      // Notification handled by StoreContext
    } finally {
      setBusyOfferId(null);
    }
  };

  const toggleProductOfferFlag = async (prod: Product) => {
    if (busyOfferId === prod.id) return;
    setBusyOfferId(prod.id);
    try {
      await updateProductPartial(
        prod.id,
        { specialOffer: !prod.specialOffer },
        'Toggled Special Offer Badge'
      );
    } catch {
      // Notification handled by StoreContext
    } finally {
      setBusyOfferId(null);
    }
  };

  // ==================== 12. OFFERS & DISCOUNTS ====================
  if (mode === 'offers') {
    return (
      <div className="space-y-8">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-2xl divide-y divide-[#F4F4F5]">
            <div className="p-4 bg-[#FAFAFA] rounded-t-2xl flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#DC2626]" />
              <p className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">
                Promotional Campaigns &amp; Homepage Ads ({allCampaignsForAdmin.length})
              </p>
            </div>
            {allCampaignsForAdmin.map((camp) => (
              <div key={camp.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#F4F4F5] shrink-0">
                    <ProductImage src={camp.imageUrl} alt={camp.title} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#09090B] truncate">{camp.title}</p>
                    <p className="text-xs text-[#71717A] truncate">
                      {camp.badgeText} · Ends {camp.endDate} · {camp.isActive ? 'Live' : 'Paused'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCampId(camp.id);
                      setCampTitle(camp.title);
                      setCampSubtitle(camp.subtitle);
                      setCampBadge(camp.badgeText);
                      setCampImage(camp.imageUrl);
                      setCampCta(camp.ctaText);
                      setCampTarget(camp.targetCategory);
                      setCampEnd(camp.endDate);
                      setCampActive(camp.isActive);
                    }}
                    className="p-2 rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm(
                        'Delete Campaign',
                        `Remove promotional banner "${camp.title}"?`,
                        () => deleteCampaign(camp.id)
                      )
                    }
                    className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveCampaign({
                id: editingCampId,
                title: campTitle,
                subtitle: campSubtitle,
                badgeText: campBadge,
                imageUrl: campImage,
                ctaText: campCta,
                targetCategory: campTarget,
                endDate: campEnd,
                isActive: campActive,
              } as Omit<Campaign, 'createdAt' | 'updatedAt'>);
              setEditingCampId(undefined);
              setCampTitle('');
              setCampSubtitle('');
            }}
            className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-3.5"
          >
            <h2 className="font-display text-lg font-semibold text-[#09090B]">
              {editingCampId ? 'Edit Promotional Banner' : 'Create Campaign / Offer'}
            </h2>
            <input
              type="text"
              required
              value={campTitle}
              onChange={(e) => setCampTitle(e.target.value)}
              placeholder="Campaign Headline"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
            <textarea
              rows={2}
              value={campSubtitle}
              onChange={(e) => setCampSubtitle(e.target.value)}
              placeholder="Offer description shown on homepage banner..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={campBadge}
                onChange={(e) => setCampBadge(e.target.value)}
                placeholder="Label (e.g. Flash Sale)"
                className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
              />
              <input
                type="text"
                value={campEnd}
                onChange={(e) => setCampEnd(e.target.value)}
                placeholder="End date (YYYY-MM-DD)"
                className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={campCta}
                onChange={(e) => setCampCta(e.target.value)}
                placeholder="Button text"
                className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
              />
              <select
                value={campTarget}
                onChange={(e) => setCampTarget(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
              >
                <option value="All">All Categories</option>
                {allCategoriesForAdmin.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 items-center">
              <input
                type="text"
                value={campImage}
                onChange={(e) => setCampImage(e.target.value)}
                placeholder="Banner Image URL"
                className="flex-1 px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F4F4F5] border border-[#E4E4E7] text-xs font-medium cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingCampImg ? '...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingCampImg(true);
                    try {
                      const url = await uploadProductImage(file, 'campaigns');
                      setCampImage(url);
                      notify('Campaign banner uploaded.', 'success');
                    } catch {
                      notify('Upload failed — paste an HTTPS URL instead.', 'error');
                    } finally {
                      setUploadingCampImg(false);
                    }
                  }}
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={campActive}
                onChange={(e) => setCampActive(e.target.checked)}
              />
              Campaign Active on Homepage
            </label>
            <div className="flex gap-2">
              {editingCampId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCampId(undefined);
                    setCampTitle('');
                    setCampSubtitle('');
                  }}
                  className="px-4 py-3 rounded-lg border border-[#E4E4E7] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="flex-1 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
              >
                Save Campaign
              </button>
            </div>
          </form>
        </div>

        {/* Product Special Offers Quick Manager */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#09090B]">
                Product Flash Deals &amp; Special Offers
              </h2>
              <p className="text-xs text-[#71717A]">
                Toggle Special Offer badges or quickly lower sale prices on individual products.
              </p>
            </div>
            <input
              type="text"
              value={offerSearch}
              onChange={(e) => setOfferSearch(e.target.value)}
              placeholder="Filter devices..."
              className="w-full sm:w-64 px-3.5 py-2 rounded-lg border border-[#E4E4E7] text-xs"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-xs uppercase text-[#71717A]">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Regular Price</th>
                  <th className="py-3 px-4">Sale / Offer Price</th>
                  <th className="py-3 px-4">Offer Badge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {filteredOfferProducts.map((prod) => {
                  const draft = priceDrafts[prod.id] ?? String(prod.discountedPrice);
                  const dirty = draft !== String(prod.discountedPrice);
                  return (
                    <tr key={prod.id} className="hover:bg-[#FAFAFA]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#09090B] text-xs">{prod.name}</p>
                        <p className="text-[11px] text-[#71717A]">{prod.brand}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#71717A] tabular-nums">
                        {formatPrice(prod.originalPrice)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={draft}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({ ...prev, [prod.id]: e.target.value }))
                            }
                            className="w-24 px-2.5 py-1.5 rounded border border-[#E4E4E7] text-xs tabular-nums"
                          />
                          {dirty && (
                            <button
                              type="button"
                              disabled={busyOfferId === prod.id}
                              onClick={() => void applyOfferPrice(prod)}
                              className="px-2.5 py-1.5 rounded bg-[#09090B] text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                            >
                              {busyOfferId === prod.id ? '...' : 'Apply'}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          disabled={busyOfferId === prod.id}
                          onClick={() => void toggleProductOfferFlag(prod)}
                          className={`px-3 py-1 rounded-lg border text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                            prod.specialOffer
                              ? 'bg-[#DC2626]/10 border-[#DC2626] text-[#DC2626]'
                              : 'bg-white border-[#E4E4E7] text-[#71717A]'
                          }`}
                        >
                          {prod.specialOffer ? 'Special Offer Active' : 'Mark as Offer'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 13. COUPON MANAGEMENT ====================
  if (mode === 'coupons') {
    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-2xl divide-y divide-[#F4F4F5]">
          <div className="p-4 bg-[#FAFAFA] rounded-t-2xl flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#DC2626]" />
            <p className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">
              Active &amp; Saved Discount Coupons ({coupons.length})
            </p>
          </div>
          {coupons.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#71717A]">
              No custom coupons stored in Firestore yet.
            </p>
          ) : (
            coupons.map((cp) => (
              <div key={cp.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#09090B]">
                    {cp.code} ·{' '}
                    {cp.discountType === 'percentage'
                      ? `${cp.discountValue}%`
                      : formatPrice(cp.discountValue)}{' '}
                    off
                  </p>
                  <p className="text-xs text-[#71717A]">
                    Min order {formatPrice(cp.minOrderAmount)} · {cp.description} ·{' '}
                    <span className={cp.isActive ? 'text-emerald-700 font-semibold' : 'text-red-600'}>
                      {cp.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setCpCode(cp.code);
                      setCpType(cp.discountType);
                      setCpValue(String(cp.discountValue));
                      setCpMinOrder(String(cp.minOrderAmount));
                      setCpDesc(cp.description);
                      setCpActive(cp.isActive);
                    }}
                    className="p-2 text-[#09090B] hover:bg-[#F4F4F5] rounded-lg cursor-pointer"
                    title="Edit coupon"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm(
                        'Delete Coupon',
                        `Delete coupon ${cp.code}?`,
                        () => deleteCoupon(cp.id)
                      )
                    }
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    title="Delete coupon"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await saveCoupon({
              id: cpCode.toUpperCase(),
              code: cpCode.toUpperCase(),
              discountType: cpType,
              discountValue: Number(cpValue) || 10,
              minOrderAmount: Number(cpMinOrder) || 0,
              description: cpDesc,
              isActive: cpActive,
            } as Omit<Coupon, 'createdAt' | 'updatedAt'>);
            setCpCode('');
            setCpDesc('');
          }}
          className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#09090B]">
            Create / Update Coupon
          </h2>
          <input
            type="text"
            required
            value={cpCode}
            onChange={(e) => setCpCode(e.target.value.toUpperCase())}
            placeholder="Code (e.g. GHANI10, EID25)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm uppercase font-mono"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={cpType}
              onChange={(e) => setCpType(e.target.value as 'percentage' | 'fixed')}
              className="px-3 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (PKR / Rs.)</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={cpValue}
              onChange={(e) => setCpValue(e.target.value)}
              placeholder={cpType === 'percentage' ? 'Percentage %' : 'PKR Amount'}
              className="px-3 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>
          <input
            type="number"
            min={0}
            value={cpMinOrder}
            onChange={(e) => setCpMinOrder(e.target.value)}
            placeholder="Minimum Order Amount (PKR)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
          <input
            type="text"
            required
            value={cpDesc}
            onChange={(e) => setCpDesc(e.target.value)}
            placeholder="Description shown in cart"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={cpActive}
              onChange={(e) => setCpActive(e.target.checked)}
            />
            Coupon is Active
          </label>
          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
          >
            Save Coupon
          </button>
        </form>
      </div>
    );
  }

  // ==================== 8. CUSTOMERS MANAGEMENT VIEW ====================
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={custSearch}
          onChange={(e) => setCustSearch(e.target.value)}
          placeholder="Search customers by name, email, phone, or city..."
          className="w-full sm:w-80 px-4 py-2.5 rounded-lg bg-white border border-[#E4E4E7] text-sm"
        />
        <p className="text-xs text-[#71717A] tabular-nums">
          Showing {filteredCustomers.length} of {customers.length} customers
        </p>
      </div>

      <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-xs uppercase text-[#71717A]">
            <tr>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Contact</th>
              <th className="py-3.5 px-4">Location</th>
              <th className="py-3.5 px-4 text-right">Orders</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F4F5]">
            {filteredCustomers.map((c) => {
              const custOrders = orders.filter((o) => o.userId === c.uid);
              const isRootOwner = isOwnerAccountEmail(c.email);
              return (
                <tr key={c.uid} className="hover:bg-[#FAFAFA]">
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-[#09090B]">
                      {formatSafeIdentityName(c.displayName, c.email, 'Ghani Owner')}
                    </p>
                    <p className="text-xs text-[#71717A]">
                      {formatSafeEmail(c.email, 'Protected Owner Account')}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#52525B]">{c.phone || '—'}</td>
                  <td className="py-3.5 px-4 text-xs text-[#52525B]">
                    {c.city ? `${c.city}, ${c.country}` : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums font-semibold">
                    {custOrders.length}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {c.isBlocked ? (
                      <span className="font-semibold text-red-600">Blocked</span>
                    ) : (
                      <span className="font-semibold text-emerald-700">Active</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setHistoryCustomer(c)}
                        title="View Order History"
                        className="p-1.5 rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditCustomer(c)}
                        title="Edit Customer Details"
                        className="p-1.5 rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {!isRootOwner && (
                        <button
                          type="button"
                          onClick={() =>
                            onRequestConfirm(
                              c.isBlocked ? 'Unblock Customer Account' : 'Block Customer Account',
                              c.isBlocked
                                ? `Restore checkout & review access for ${c.displayName}?`
                                : `Block ${c.displayName} from placing new orders or posting reviews?`,
                              () =>
                                updateCustomerByAdmin(c.uid, {
                                  displayName: c.displayName,
                                  phone: c.phone || '',
                                  country: c.country || '',
                                  city: c.city || '',
                                  address: c.address || '',
                                  isBlocked: !c.isBlocked,
                                })
                            )
                          }
                          title={c.isBlocked ? 'Unblock Customer' : 'Block Customer'}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            c.isBlocked
                              ? 'text-emerald-700 hover:bg-emerald-50'
                              : 'text-red-600 hover:bg-red-50'
                          }`}
                        >
                          {c.isBlocked ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Ban className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Customer Order History Modal */}
      {historyCustomer && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHistoryCustomer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E4E4E7] max-w-2xl w-full p-6 sm:p-8 max-h-[88vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-start justify-between pb-4 border-b border-[#E4E4E7] mb-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#DC2626] font-semibold">
                  Customer Order History
                </p>
                <h3 className="font-display text-xl font-semibold text-[#09090B]">
                  {formatSafeIdentityName(historyCustomer.displayName, historyCustomer.email, 'Ghani Owner')}
                </h3>
                <p className="text-xs text-[#71717A]">
                  {formatSafeEmail(historyCustomer.email, 'Protected Owner Account')} ·{' '}
                  {historyCustomer.phone || 'No phone'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCustomer(null)}
                className="p-2 rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {orders.filter((o) => o.userId === historyCustomer.uid).length === 0 ? (
              <p className="py-10 text-center text-sm text-[#71717A]">
                This customer has not placed any orders yet.
              </p>
            ) : (
              <div className="divide-y divide-[#F4F4F5]">
                {orders
                  .filter((o) => o.userId === historyCustomer.uid)
                  .map((o) => (
                    <div key={o.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-mono font-semibold text-[#09090B]">{o.orderNumber}</p>
                        <p className="text-[#71717A]">
                          {o.items.length} items · {o.paymentMethod} · {o.status}
                        </p>
                      </div>
                      <p className="font-semibold text-sm text-[#09090B] tabular-nums">
                        {formatPrice(o.totalAmount)}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingCustomer(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateCustomerByAdmin(editingCustomer.uid, {
                displayName: cName,
                phone: cPhone,
                country: cCountry,
                city: cCity,
                address: cAddress,
                isBlocked: cBlocked,
              });
              setEditingCustomer(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E4E4E7] max-w-lg w-full p-6 sm:p-8 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7]">
              <h3 className="font-display text-lg font-semibold text-[#09090B]">
                Edit Customer Profile
              </h3>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="p-2 rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7]"
              />
              <input
                type="text"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
                placeholder="Mobile Number"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={cCountry}
                  onChange={(e) => setCCountry(e.target.value)}
                  placeholder="Country"
                  className="px-3.5 py-2.5 rounded-lg border border-[#E4E4E7]"
                />
                <input
                  type="text"
                  value={cCity}
                  onChange={(e) => setCCity(e.target.value)}
                  placeholder="City"
                  className="px-3.5 py-2.5 rounded-lg border border-[#E4E4E7]"
                />
              </div>
              <textarea
                rows={2}
                value={cAddress}
                onChange={(e) => setCAddress(e.target.value)}
                placeholder="Delivery Address"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7]"
              />
              <label className="flex items-center gap-2 text-xs font-medium text-red-700">
                <input
                  type="checkbox"
                  checked={cBlocked}
                  onChange={(e) => setCBlocked(e.target.checked)}
                />
                Block customer from placing orders
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="px-4 py-2 rounded-lg border border-[#E4E4E7] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold cursor-pointer"
              >
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
