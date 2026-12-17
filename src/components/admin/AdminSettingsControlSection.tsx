import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CreditCard,
  Download,
  FileText,
  Globe,
  KeyRound,
  Layout,
  Mail,
  MessageCircle,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sliders,
  Smartphone,
  Trash2,
  Truck,
  Type,
  Upload,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatSafeEmail, formatSafeIdentityName, isOwnerAccountEmail } from '../../lib/firebase';
import { DEFAULT_SETTINGS, HERO_BANNER_IMAGE, OFFICIAL_LOGO_URL, resolveSafeLogoUrl } from '../../data/seedCatalog';
import { OfficialLogoMark } from '../ProductVisual';
import type {
  AdminPermission,
  AdminRole,
  CmsPageSlug,
  DeliveryArea,
  HeroSlide,
  NavConfig,
  SectionTitles,
  SectionVisibility,
  StoreFontPreset,
} from '../../types';

interface AdminSettingsControlSectionProps {
  mode:
    | 'customization'
    | 'banners'
    | 'payments'
    | 'delivery'
    | 'whatsapp'
    | 'contact'
    | 'social'
    | 'pages'
    | 'admin_users'
    | 'general'
    | 'security';
  onRequestConfirm: (title: string, message: string, onConfirm: () => Promise<void>) => void;
}

const ALL_PERMISSIONS: { key: AdminPermission; label: string }[] = [
  { key: 'products', label: 'Products & Categories' },
  { key: 'orders', label: 'Orders & Invoices' },
  { key: 'customers', label: 'Customer Accounts' },
  { key: 'marketing', label: 'Coupons & Campaigns' },
];

const THEME_PRESETS = [
  { name: 'GHANI-ONLINE Black, White & Red (Default)', primary: '#09090B', accent: '#DC2626', bg: '#FFFFFF' },
  { name: 'Obsidian & Gold', primary: '#111113', accent: '#C69C46', bg: '#FAFAFA' },
  { name: 'Midnight Titanium & Crimson', primary: '#0F172A', accent: '#E11D48', bg: '#F8FAFC' },
  { name: 'Royal Graphite & Scarlet', primary: '#18181B', accent: '#B91C1C', bg: '#F4F4F5' },
];

const FONT_PRESETS: { key: StoreFontPreset; label: string; desc: string }[] = [
  { key: 'luxury', label: 'Luxury Flagship (Outfit + Plus Jakarta)', desc: 'Signature black, white & red flagship pairing' },
  { key: 'modern', label: 'Modern Clean (Inter)', desc: 'Minimal, ultra-crisp Apple-style clarity' },
  { key: 'editorial', label: 'Editorial Heritage (Playfair + Lora)', desc: 'High-contrast boutique serif headings' },
  { key: 'tech', label: 'Precision Tech (Space Grotesk + DM Sans)', desc: 'Sharp geometric hardware typography' },
];

export function AdminSettingsControlSection({
  mode,
  onRequestConfirm,
}: AdminSettingsControlSectionProps) {
  const {
    user,
    resolvedUserEmail,
    settings,
    cmsPages,
    customers,
    adminRecords,
    adminInvites,
    activityLogs,
    allCategoriesForAdmin,
    orders,
    transactions,
    gatewayStatus,
    refreshGatewayStatus,
    legacyNonPkrProducts,
    migrateProductPricesToPkr,
    issueOrderRefund,
    saveSettings,
    saveCmsPage,
    uploadProductImage,
    saveAdminRole,
    revokeAdminAccess,
    inviteAdminByEmail,
    revokeAdminInvite,
    updateAdminProfileName,
    sendAdminPasswordReset,
    exportBackupJson,
    restoreBackupJson,
    formatPrice,
    tPaymentMethod,
    tPaymentStatus,
    tRefundStatus,
    notify,
  } = useStore();

  // Unified Settings Draft synced from Firestore settings
  const [storeName, setStoreName] = useState(settings.storeName || 'GHANI-ONLINE STORE');
  const [logoUrl, setLogoUrl] = useState(resolveSafeLogoUrl(settings.logoUrl));
  const [primaryColor, setPrimaryColor] = useState(settings.primaryColor || '#09090B');
  const [accentColor, setAccentColor] = useState(settings.accentColor || '#DC2626');
  const [backgroundColor, setBackgroundColor] = useState(settings.backgroundColor || '#FFFFFF');
  const [fontFamily, setFontFamily] = useState<StoreFontPreset>(settings.fontFamily || 'luxury');
  const [navConfig, setNavConfig] = useState<NavConfig>(
    settings.navConfig || DEFAULT_SETTINGS.navConfig!
  );
  const [announcement, setAnnouncement] = useState(settings.announcementText);
  const [currency, setCurrency] = useState(settings.currencySymbol);
  const [whatsapp, setWhatsapp] = useState(settings.whatsappNumber);
  const [whatsappEnabled, setWhatsappEnabled] = useState(settings.whatsappEnabled ?? true);
  const [whatsappMessage, setWhatsappMessage] = useState(
    settings.whatsappMessage || DEFAULT_SETTINGS.whatsappMessage || ''
  );
  const [contactPhone, setContactPhone] = useState(settings.contactPhone || '');
  const [contactEmail, setContactEmail] = useState(settings.contactEmail || '');
  const [storeAddress, setStoreAddress] = useState(settings.storeAddress || '');
  const [footerTagline, setFooterTagline] = useState(settings.footerTagline || '');
  const [footerCopyright, setFooterCopyright] = useState(settings.footerCopyright || '');
  const [socialLinks, setSocialLinks] = useState(
    settings.socialLinks || DEFAULT_SETTINGS.socialLinks!
  );
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(
    settings.heroSlides || DEFAULT_SETTINGS.heroSlides!
  );
  const [sectionTitles, setSectionTitles] = useState<SectionTitles>(
    settings.sectionTitles || DEFAULT_SETTINGS.sectionTitles!
  );
  const [sectionVisibility, setSectionVisibility] = useState<SectionVisibility>(
    settings.sectionVisibility || DEFAULT_SETTINGS.sectionVisibility!
  );
  const [standardFee, setStandardFee] = useState(String(settings.standardDeliveryFee));
  const [freeThreshold, setFreeThreshold] = useState(String(settings.freeDeliveryThreshold));
  const [estimatedTime, setEstimatedTime] = useState(settings.estimatedDeliveryTime || '');
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryArea[]>(
    settings.deliveryAreas || DEFAULT_SETTINGS.deliveryAreas!
  );
  const [bankDetails, setBankDetails] = useState(settings.bankAccountDetails);
  const [paymentConfig, setPaymentConfig] = useState(
    settings.paymentConfig || DEFAULT_SETTINGS.paymentConfig!
  );
  const [maintenanceMode, setMaintenanceMode] = useState(Boolean(settings.maintenanceMode));
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    settings.maintenanceMessage || DEFAULT_SETTINGS.maintenanceMessage || ''
  );

  // CMS Pages Editor State
  const [selectedPageSlug, setSelectedPageSlug] = useState<CmsPageSlug>('about');
  const currentPageObj = cmsPages.find((p) => p.slug === selectedPageSlug) || cmsPages[0];
  const [pageTitle, setPageTitle] = useState(currentPageObj?.title || '');
  const [pageSubtitle, setPageSubtitle] = useState(currentPageObj?.subtitle || '');
  const [pageBody, setPageBody] = useState(currentPageObj?.body || '');
  const [pagePublished, setPagePublished] = useState(currentPageObj?.isPublished ?? true);

  // Super Admin Team & Invite State
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invRole, setInvRole] = useState<AdminRole>('manager');
  const [invPerms, setInvPerms] = useState<AdminPermission[]>(['products', 'orders']);
  const [promoteUid, setPromoteUid] = useState('');
  const [promoteRole, setPromoteRole] = useState<AdminRole>('manager');
  const [promotePerms, setPromotePerms] = useState<AdminPermission[]>(['products', 'orders']);

  // Admin Profile, Logs & Legacy PKR Conversion State
  const [profileName, setProfileName] = useState(
    formatSafeIdentityName(user?.displayName, resolvedUserEmail || user?.email, 'Ghani Owner')
  );
  const [logFilter, setLogFilter] = useState<'all' | 'login' | 'action'>('all');
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [pkrRateInput, setPkrRateInput] = useState('278');
  const [convertingPkr, setConvertingPkr] = useState(false);

  useEffect(() => {
    setStoreName(settings.storeName || 'GHANI-ONLINE STORE');
    setLogoUrl(resolveSafeLogoUrl(settings.logoUrl));
    setPrimaryColor(settings.primaryColor || '#09090B');
    setAccentColor(settings.accentColor || '#DC2626');
    setBackgroundColor(settings.backgroundColor || '#FFFFFF');
    setFontFamily(settings.fontFamily || 'luxury');
    setNavConfig(settings.navConfig || DEFAULT_SETTINGS.navConfig!);
    setAnnouncement(settings.announcementText);
    setCurrency(settings.currencySymbol);
    setWhatsapp(settings.whatsappNumber);
    setWhatsappEnabled(settings.whatsappEnabled ?? true);
    setWhatsappMessage(settings.whatsappMessage || DEFAULT_SETTINGS.whatsappMessage || '');
    setContactPhone(settings.contactPhone || '');
    setContactEmail(settings.contactEmail || '');
    setStoreAddress(settings.storeAddress || '');
    setFooterTagline(settings.footerTagline || '');
    setFooterCopyright(settings.footerCopyright || '');
    setSocialLinks(settings.socialLinks || DEFAULT_SETTINGS.socialLinks!);
    setHeroSlides(settings.heroSlides || DEFAULT_SETTINGS.heroSlides!);
    setSectionTitles(settings.sectionTitles || DEFAULT_SETTINGS.sectionTitles!);
    setSectionVisibility(settings.sectionVisibility || DEFAULT_SETTINGS.sectionVisibility!);
    setStandardFee(String(settings.standardDeliveryFee));
    setFreeThreshold(String(settings.freeDeliveryThreshold));
    setEstimatedTime(settings.estimatedDeliveryTime || '');
    setDeliveryAreas(settings.deliveryAreas || DEFAULT_SETTINGS.deliveryAreas!);
    setBankDetails(settings.bankAccountDetails);
    setPaymentConfig(settings.paymentConfig || DEFAULT_SETTINGS.paymentConfig!);
    setMaintenanceMode(Boolean(settings.maintenanceMode));
    setMaintenanceMessage(
      settings.maintenanceMessage || DEFAULT_SETTINGS.maintenanceMessage || ''
    );
  }, [settings]);

  useEffect(() => {
    const pg = cmsPages.find((p) => p.slug === selectedPageSlug);
    if (pg) {
      setPageTitle(pg.title);
      setPageSubtitle(pg.subtitle);
      setPageBody(pg.body);
      setPagePublished(pg.isPublished);
    }
  }, [selectedPageSlug, cmsPages]);

  useEffect(() => {
    if (user?.displayName) setProfileName(user.displayName);
  }, [user?.displayName]);

  const commitAllSettings = async (overrideMaintenance?: boolean) => {
    const firstSlide = heroSlides[0];
    await saveSettings({
      whatsappNumber: whatsapp,
      whatsappEnabled,
      whatsappMessage,
      standardDeliveryFee: Number(standardFee) || 0,
      freeDeliveryThreshold: Number(freeThreshold) || 0,
      bankAccountDetails: bankDetails,
      announcementText: announcement,
      currencySymbol: currency,
      currencyCode: 'PKR',
      storeName,
      logoUrl,
      primaryColor,
      accentColor,
      backgroundColor,
      fontFamily,
      navConfig,
      heroEyebrow: firstSlide?.eyebrow || settings.heroEyebrow || 'Official Flagship Destination',
      heroTitle: firstSlide?.title || settings.heroTitle || 'Flagship Smartphones & Precision Electronics',
      heroSubtitle: firstSlide?.subtitle || settings.heroSubtitle || '',
      heroImage: firstSlide?.image || settings.heroImage || HERO_BANNER_IMAGE,
      heroSlides,
      sectionTitles,
      sectionVisibility,
      footerTagline,
      footerCopyright,
      contactPhone,
      contactEmail,
      storeAddress,
      socialLinks,
      paymentConfig,
      deliveryAreas,
      estimatedDeliveryTime: estimatedTime,
      maintenanceMode: overrideMaintenance !== undefined ? overrideMaintenance : maintenanceMode,
      maintenanceMessage,
    });
  };

  // ==================== 10. WEBSITE CUSTOMIZATION ====================
  if (mode === 'customization') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await commitAllSettings();
        }}
        className="space-y-6 max-w-5xl"
      >
        {/* Identity & Logo */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-[#DC2626]" />
            <h2 className="font-display text-xl font-semibold text-[#09090B]">
              Website Name, Logo &amp; Theme Colors
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-semibold mb-1">Website Name</label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold">
                  Official Store Logo URL
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={uploadingAsset}
                    onClick={async () => {
                      setUploadingAsset(true);
                      try {
                        const resp = await fetch(OFFICIAL_LOGO_URL);
                        const blob = await resp.blob();
                        const logoFile = new File([blob], 'ghani-official-logo.jpg', {
                          type: blob.type || 'image/jpeg',
                        });
                        const uploadedUrl = await uploadProductImage(logoFile, 'branding');
                        setLogoUrl(uploadedUrl);
                        notify('Official logo uploaded to Firebase Storage.', 'success');
                      } catch {
                        notify('Storage upload failed — ensure Storage rules are published.', 'error');
                      } finally {
                        setUploadingAsset(false);
                      }
                    }}
                    className="text-[11px] font-semibold text-[#09090B] hover:text-[#DC2626] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Sync to Storage
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogoUrl(OFFICIAL_LOGO_URL)}
                    className="text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                  >
                    Reset to Official Store Logo
                  </button>
                </div>
              </div>
              <div className="flex gap-3 items-center">
                <OfficialLogoMark
                  src={logoUrl || OFFICIAL_LOGO_URL}
                  alt={storeName}
                  sizeClass="w-16 h-16 shrink-0"
                />
                <div className="flex-1 flex gap-2 items-center">
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    onBlur={(e) => {
                      const val = e.target.value.trim();
                      if (val && (val.startsWith('blob:') || val.startsWith('data:'))) {
                        setLogoUrl(OFFICIAL_LOGO_URL);
                        notify('Temporary preview/blob URLs are not permitted. Restored permanent store logo.', 'info');
                      }
                    }}
                    placeholder={OFFICIAL_LOGO_URL}
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] border border-[#E4E4E7] text-xs font-medium cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingAsset ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingAsset(true);
                        try {
                          const url = await uploadProductImage(file, 'branding');
                          setLogoUrl(url);
                          notify('Logo uploaded.', 'success');
                        } catch {
                          notify('Logo upload failed — paste an HTTPS URL instead.', 'error');
                        } finally {
                          setUploadingAsset(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E4E4E7] space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
              Color Palette &amp; Presets
            </p>
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setPrimaryColor(preset.primary);
                    setAccentColor(preset.accent);
                    setBackgroundColor(preset.bg);
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium hover:border-[#DC2626] cursor-pointer"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.primary }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.accent }}
                  />
                  {preset.name}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Primary / Dark Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-9 w-12 rounded border border-[#E4E4E7]"
                  />
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Brand Accent / Crimson</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-9 w-12 rounded border border-[#E4E4E7]"
                  />
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Page Background</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={backgroundColor}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="h-9 w-12 rounded border border-[#E4E4E7]"
                  />
                  <input
                    type="text"
                    value={backgroundColor}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Typography / Fonts */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <Type className="w-5 h-5 text-[#DC2626]" />
            <h2 className="font-display text-xl font-semibold text-[#09090B]">
              Website Typography &amp; Fonts
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {FONT_PRESETS.map((fp) => (
              <label
                key={fp.key}
                className={`p-4 rounded-xl border cursor-pointer flex items-start gap-3 ${
                  fontFamily === fp.key
                    ? 'border-[#09090B] bg-[#FAFAFA]'
                    : 'border-[#E4E4E7] hover:border-[#DC2626]'
                }`}
              >
                <input
                  type="radio"
                  name="fontPreset"
                  checked={fontFamily === fp.key}
                  onChange={() => setFontFamily(fp.key)}
                  className="mt-1 accent-[#09090B]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#09090B]">{fp.label}</p>
                  <p className="text-xs text-[#71717A] mt-0.5">{fp.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Navigation Menu Editor */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#09090B]">
            Navigation Menu Labels &amp; Visibility
          </h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {(
              [
                ['homeLabel', 'Home Link Label'],
                ['shopLabel', 'Shop All Label'],
                ['offersLabel', 'Offers Label'],
                ['aboutLabel', 'About Label'],
                ['contactLabel', 'Contact Label'],
                ['accountLabel', 'Account Label'],
              ] as const
            ).map(([k, lbl]) => (
              <div key={k}>
                <label className="block text-xs font-semibold mb-1">{lbl}</label>
                <input
                  type="text"
                  value={navConfig[k]}
                  onChange={(e) =>
                    setNavConfig((prev) => ({ ...prev, [k]: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-5 pt-2 text-xs font-medium">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={navConfig.showOffers}
                onChange={(e) =>
                  setNavConfig((prev) => ({ ...prev, showOffers: e.target.checked }))
                }
              />
              Show Offers in Top Navbar
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={navConfig.showAbout}
                onChange={(e) =>
                  setNavConfig((prev) => ({ ...prev, showAbout: e.target.checked }))
                }
              />
              Show About in Top Navbar
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={navConfig.showContact}
                onChange={(e) =>
                  setNavConfig((prev) => ({ ...prev, showContact: e.target.checked }))
                }
              />
              Show Contact in Top Navbar
            </label>
          </div>
        </div>

        {/* Homepage Product Sections & Copy */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Layout className="w-5 h-5 text-[#DC2626]" />
            <h2 className="font-display text-xl font-semibold text-[#09090B]">
              Homepage Sections, Headings &amp; Footer Copy
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                ['hero', 'Hero Banner Slider'],
                ['campaigns', 'Promotional Ads'],
                ['categories', 'Shop by Category'],
                ['collections', 'Product Sections'],
                ['brands', 'Featured Brands'],
                ['reviews', 'Customer Reviews'],
                ['newsletter', 'Newsletter Block'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="p-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between gap-2 text-xs font-medium cursor-pointer"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={sectionVisibility[key]}
                  onChange={(e) =>
                    setSectionVisibility((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                />
              </label>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[#E4E4E7]">
            {(
              [
                ['categoriesEyebrow', 'Categories Eyebrow'],
                ['categoriesHeading', 'Categories Heading'],
                ['collectionsEyebrow', 'Collections Eyebrow'],
                ['brandsEyebrow', 'Brands Eyebrow'],
                ['brandsHeading', 'Brands Heading'],
                ['reviewsEyebrow', 'Reviews Eyebrow'],
                ['reviewsHeading', 'Reviews Heading'],
                ['newsletterEyebrow', 'Newsletter Eyebrow'],
                ['newsletterHeading', 'Newsletter Heading'],
                ['newsletterSubtitle', 'Newsletter Subtitle'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-semibold mb-1">{label}</label>
                <input
                  type="text"
                  value={sectionTitles[field]}
                  onChange={(e) =>
                    setSectionTitles((prev) => ({ ...prev, [field]: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E4E4E7] text-xs"
                />
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[#E4E4E7]">
            <div>
              <label className="block text-xs font-semibold mb-1">Footer Brand Tagline</label>
              <textarea
                rows={2}
                value={footerTagline}
                onChange={(e) => setFooterTagline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Footer Copyright Text (Optional)
              </label>
              <textarea
                rows={2}
                value={footerCopyright}
                onChange={(e) => setFooterCopyright(e.target.value)}
                placeholder="e.g. © 2026 GHANI-ONLINE STORE. All rights reserved."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-xs"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="px-6 py-3.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          Save &amp; Publish Website Customization
        </button>
      </form>
    );
  }

  // ==================== 11. HOMEPAGE BANNER MANAGEMENT ====================
  if (mode === 'banners') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await commitAllSettings();
        }}
        className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5 max-w-5xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#DC2626]" />
            <div>
              <h2 className="font-display text-xl font-semibold text-[#09090B]">
                Homepage Hero Banners &amp; Sliders
              </h2>
              <p className="text-xs text-[#71717A]">
                Customers can cycle through up to 6 promotional slides on the homepage hero.
              </p>
            </div>
          </div>
          {heroSlides.length < 6 && (
            <button
              type="button"
              onClick={() =>
                setHeroSlides((prev) => [
                  ...prev,
                  {
                    id: `slide-${Date.now()}`,
                    eyebrow: 'New Collection',
                    title: 'New Flagship Arrival',
                    subtitle: 'Discover official sealed hardware with express delivery.',
                    image: HERO_BANNER_IMAGE,
                    ctaLabel: 'Shop Now',
                    targetCategory: 'All',
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#EF4444]" />
              Add Banner Slide
            </button>
          )}
        </div>

        <div className="space-y-4">
          {heroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                  Slide {idx + 1}
                </p>
                {heroSlides.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setHeroSlides((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Remove Slide
                  </button>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={slide.eyebrow}
                  onChange={(e) =>
                    setHeroSlides((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, eyebrow: e.target.value } : s))
                    )
                  }
                  placeholder="Eyebrow Label"
                  className="px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
                <input
                  type="text"
                  value={slide.title}
                  onChange={(e) =>
                    setHeroSlides((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s))
                    )
                  }
                  placeholder="Headline"
                  className="px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
                <textarea
                  rows={2}
                  value={slide.subtitle}
                  onChange={(e) =>
                    setHeroSlides((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, subtitle: e.target.value } : s))
                    )
                  }
                  placeholder="Subtitle copy"
                  className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
                <input
                  type="text"
                  value={slide.ctaLabel}
                  onChange={(e) =>
                    setHeroSlides((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, ctaLabel: e.target.value } : s))
                    )
                  }
                  placeholder="CTA Button Label"
                  className="px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
                <select
                  value={slide.targetCategory}
                  onChange={(e) =>
                    setHeroSlides((prev) =>
                      prev.map((s, i) =>
                        i === idx ? { ...s, targetCategory: e.target.value } : s
                      )
                    )
                  }
                  className="px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                >
                  <option value="All">All Products</option>
                  {allCategoriesForAdmin.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <div className="sm:col-span-2 flex gap-2 items-center">
                  <input
                    type="text"
                    value={slide.image}
                    onChange={(e) =>
                      setHeroSlides((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, image: e.target.value } : s))
                      )
                    }
                    placeholder="Image URL"
                    className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs font-medium cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const url = await uploadProductImage(file, 'hero-slides');
                          setHeroSlides((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, image: url } : s))
                          );
                          notify('Slide image uploaded.', 'success');
                        } catch {
                          notify('Upload failed — paste an HTTPS URL.', 'error');
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          className="px-6 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          Save Hero Sliders
        </button>
      </form>
    );
  }

  // ==================== 14. PAYMENT SETTINGS & TRANSACTIONS LEDGER ====================
  if (mode === 'payments') {
    return (
      <div className="space-y-6 max-w-5xl">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await commitAllSettings();
          }}
          className="space-y-6"
        >
          {/* Live Gateway & Apple Pay Diagnostics */}
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                  Live Gateway &amp; Apple Pay Readiness
                </p>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Real server verification status (private keys stay securely in server environment variables).
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshGatewayStatus()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-medium text-[#09090B] hover:bg-[#FAFAFA] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Diagnostics
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
                <p className="text-[#71717A]">Stripe Secret Key (Server)</p>
                <p
                  className={`font-semibold mt-1 ${
                    gatewayStatus.stripeConfigured ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {gatewayStatus.stripeConfigured
                    ? `Active (${gatewayStatus.stripeMode.toUpperCase()})`
                    : 'Not Configured'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
                <p className="text-[#71717A]">Apple Pay Merchant ID</p>
                <p
                  className={`font-semibold mt-1 ${
                    gatewayStatus.applePayMerchantIdConfigured || Boolean(paymentConfig.appleMerchantId)
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {gatewayStatus.applePayMerchantIdConfigured || paymentConfig.appleMerchantId
                    ? 'Configured'
                    : 'Missing Merchant ID'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
                <p className="text-[#71717A]">Apple Domain Association</p>
                <p
                  className={`font-semibold mt-1 ${
                    gatewayStatus.applePayDomainAssociationConfigured
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {gatewayStatus.applePayDomainAssociationConfigured
                    ? 'Hosted (/.well-known)'
                    : 'Awaiting Verification File'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]">
                <p className="text-[#71717A]">Settlement Currency</p>
                <p className="font-semibold mt-1 text-[#09090B]">
                  {gatewayStatus.defaultCurrency || 'PKR'} (Rs.)
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-5 h-5 text-[#DC2626]" />
                <h2 className="font-display text-xl font-semibold text-[#09090B]">
                  Checkout Payment Methods (PKR)
                </h2>
              </div>
              <span className="text-xs font-medium text-emerald-700">
                Cash on Delivery &amp; Bank Transfer work with zero API keys
              </span>
            </div>
            <p className="text-xs text-[#52525B] bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl p-3.5">
              Cash on Delivery and Direct Bank Transfer are active immediately without any external gateway configuration. Stripe Card payments and Apple Pay are strictly optional add-ons.
            </p>

            <div className="space-y-4">
              {/* 1. Cash on Delivery */}
              <div className="p-4 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#09090B]">1. Cash on Delivery (COD)</p>
                  <p className="text-xs text-[#71717A]">
                    Allow customers to pay cash in PKR upon parcel inspection.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={paymentConfig.enableCOD}
                  onChange={(e) =>
                    setPaymentConfig((prev) => ({ ...prev, enableCOD: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#09090B]"
                />
              </div>

              {/* 2. Bank Transfer */}
              <div className="p-4 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#09090B]">2. Direct Bank Transfer</p>
                    <p className="text-xs text-[#71717A]">
                      Show IBAN / Pakistani bank transfer instructions at checkout.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={paymentConfig.enableBankTransfer}
                    onChange={(e) =>
                      setPaymentConfig((prev) => ({
                        ...prev,
                        enableBankTransfer: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#09090B]"
                  />
                </div>
                <textarea
                  rows={3}
                  value={bankDetails}
                  onChange={(e) => setBankDetails(e.target.value)}
                  placeholder="Bank Name, IBAN, Beneficiary Name..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
              </div>

              {/* 3 & 4. Debit & Credit Cards (Gateway) */}
              <div className="p-4 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] space-y-4">
                <div>
                  <p className="text-sm font-semibold text-[#09090B]">
                    3 &amp; 4. Debit Card &amp; Credit Card Gateway (Visa / Mastercard)
                  </p>
                  <p className="text-xs text-[#71717A]">
                    Enable separate Debit Card and Credit Card checkout options backed by encrypted Stripe tokenization. Never enter secret keys (`sk_...`) here — set `STRIPE_SECRET_KEY` on the server.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="p-3 rounded-xl bg-white border border-[#E4E4E7] flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>Enable Debit Card</span>
                    <input
                      type="checkbox"
                      checked={paymentConfig.enableDebitCard ?? paymentConfig.enableOnlineCard}
                      onChange={(e) =>
                        setPaymentConfig((prev) => ({
                          ...prev,
                          enableDebitCard: e.target.checked,
                          enableOnlineCard: e.target.checked || (prev.enableCreditCard ?? false),
                        }))
                      }
                      className="w-4 h-4 accent-[#09090B]"
                    />
                  </label>
                  <label className="p-3 rounded-xl bg-white border border-[#E4E4E7] flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>Enable Credit Card</span>
                    <input
                      type="checkbox"
                      checked={paymentConfig.enableCreditCard ?? paymentConfig.enableOnlineCard}
                      onChange={(e) =>
                        setPaymentConfig((prev) => ({
                          ...prev,
                          enableCreditCard: e.target.checked,
                          enableOnlineCard: e.target.checked || (prev.enableDebitCard ?? false),
                        }))
                      }
                      className="w-4 h-4 accent-[#09090B]"
                    />
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={paymentConfig.cardGatewayProvider}
                    onChange={(e) =>
                      setPaymentConfig((prev) => ({
                        ...prev,
                        cardGatewayProvider: e.target.value,
                      }))
                    }
                    placeholder="Provider (e.g. Stripe)"
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                  />
                  <input
                    type="text"
                    value={paymentConfig.cardPublicKey}
                    onChange={(e) =>
                      setPaymentConfig((prev) => ({ ...prev, cardPublicKey: e.target.value }))
                    }
                    placeholder="Stripe Publishable Key (pk_live_... or pk_test_...)"
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs font-mono"
                  />
                </div>
                <input
                  type="text"
                  value={paymentConfig.cardInstructions}
                  onChange={(e) =>
                    setPaymentConfig((prev) => ({ ...prev, cardInstructions: e.target.value }))
                  }
                  placeholder="Security note shown under Debit / Credit Card options"
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
              </div>

              {/* 5. Apple Pay */}
              <div className="p-4 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#09090B]" />
                    <div>
                      <p className="text-sm font-semibold text-[#09090B]">5. Apple Pay Express Checkout</p>
                      <p className="text-xs text-[#71717A]">
                        Displays live Apple Pay sheet on supported Safari/Apple devices when Merchant ID, HTTPS, domain association, and Stripe keys are verified.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={paymentConfig.enableApplePay ?? false}
                    onChange={(e) =>
                      setPaymentConfig((prev) => ({ ...prev, enableApplePay: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#09090B]"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={paymentConfig.appleMerchantId || ''}
                    onChange={(e) =>
                      setPaymentConfig((prev) => ({ ...prev, appleMerchantId: e.target.value }))
                    }
                    placeholder="Apple Merchant ID (e.g. merchant.com.ghanionlineshop)"
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={paymentConfig.appleMerchantName || ''}
                    onChange={(e) =>
                      setPaymentConfig((prev) => ({ ...prev, appleMerchantName: e.target.value }))
                    }
                    placeholder="Apple Pay Sheet Merchant Name"
                    className="px-3.5 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={paymentConfig.applePayInstructions || ''}
                  onChange={(e) =>
                    setPaymentConfig((prev) => ({ ...prev, applePayInstructions: e.target.value }))
                  }
                  placeholder="Apple Pay checkout description"
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
          >
            Save Payment Settings
          </button>
        </form>

        {/* Payment Transactions & Refunds Ledger */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-x-auto">
          <div className="p-5 border-b border-[#E4E4E7]">
            <h3 className="font-display text-lg font-semibold text-[#09090B]">
              Payment Transactions &amp; Refunds Ledger ({transactions.length})
            </h3>
            <p className="text-xs text-[#71717A] mt-0.5">
              Verified payment &amp; refund records stored in Firestore (only non-sensitive references &amp; last 4 digits are recorded).
            </p>
          </div>
          {transactions.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#71717A]">
              No payment transaction records recorded yet.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] uppercase text-[#71717A]">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Refund</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {transactions.map((tx) => {
                  const matchingOrder = orders.find((o) => o.id === tx.orderId);
                  const canRefund =
                    Boolean(matchingOrder) &&
                    tx.paymentStatus === 'paid' &&
                    tx.refundStatus !== 'refunded' &&
                    Boolean(tx.transactionRef);
                  return (
                    <tr key={tx.id} className="hover:bg-[#FAFAFA]">
                      <td className="py-3 px-4 font-mono font-semibold text-[#09090B]">
                        {tx.orderNumber}
                      </td>
                      <td className="py-3 px-4">
                        {tPaymentMethod(tx.paymentMethod)}
                        {tx.cardLast4 ? ` (•••• ${tx.cardLast4})` : ''}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#71717A]">
                        {tx.transactionRef || 'Manual / COD'}
                      </td>
                      <td className="py-3 px-4 font-semibold tabular-nums ltr-price">
                        {formatPrice(tx.amount, tx.currencyCode)}
                      </td>
                      <td className="py-3 px-4 font-medium">
                        {tPaymentStatus(tx.paymentStatus)}
                      </td>
                      <td className="py-3 px-4 text-[#71717A]">
                        {tRefundStatus(tx.refundStatus)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canRefund && matchingOrder ? (
                          <button
                            type="button"
                            onClick={() =>
                              onRequestConfirm(
                                'Issue Gateway Refund',
                                `Issue a full PKR refund for ${tx.orderNumber}?`,
                                () => issueOrderRefund(matchingOrder)
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Refund
                          </button>
                        ) : (
                          <span className="text-[#A1A1AA]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // ==================== 15. DELIVERY SETTINGS ====================
  if (mode === 'delivery') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await commitAllSettings();
        }}
        className="space-y-6 max-w-4xl"
      >
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-[#DC2626]" />
            <h2 className="font-display text-xl font-semibold text-[#09090B]">
              Delivery Charges, Thresholds &amp; Zones
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Standard Delivery Fee</label>
              <input
                type="number"
                min={0}
                step="any"
                value={standardFee}
                onChange={(e) => setStandardFee(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Free Delivery Above</label>
              <input
                type="number"
                min={0}
                step="any"
                value={freeThreshold}
                onChange={(e) => setFreeThreshold(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Default Estimated Delivery</label>
              <input
                type="text"
                value={estimatedTime}
                onChange={(e) => setEstimatedTime(e.target.value)}
                placeholder="e.g. Same-day to 48 hours"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#E4E4E7]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                Delivery Areas &amp; Regional Rates
              </p>
              <button
                type="button"
                onClick={() =>
                  setDeliveryAreas((prev) => [
                    ...prev,
                    {
                      id: `area-${Date.now()}`,
                      region: 'New Delivery Zone',
                      fee: Number(standardFee) || 15,
                      estimatedTime: '1–3 Business Days',
                      isActive: true,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F4F4F5] text-xs font-semibold hover:bg-[#E4E4E7] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Delivery Area
              </button>
            </div>

            {deliveryAreas.map((area, idx) => (
              <div
                key={area.id}
                className="grid sm:grid-cols-12 gap-2 items-center p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7]"
              >
                <input
                  type="text"
                  value={area.region}
                  onChange={(e) =>
                    setDeliveryAreas((prev) =>
                      prev.map((a, i) => (i === idx ? { ...a, region: e.target.value } : a))
                    )
                  }
                  placeholder="City / Region"
                  className="sm:col-span-5 px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={area.fee}
                  onChange={(e) =>
                    setDeliveryAreas((prev) =>
                      prev.map((a, i) =>
                        i === idx ? { ...a, fee: Number(e.target.value) || 0 } : a
                      )
                    )
                  }
                  placeholder="Fee"
                  className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
                <input
                  type="text"
                  value={area.estimatedTime}
                  onChange={(e) =>
                    setDeliveryAreas((prev) =>
                      prev.map((a, i) =>
                        i === idx ? { ...a, estimatedTime: e.target.value } : a
                      )
                    )
                  }
                  placeholder="Est. time"
                  className="sm:col-span-3 px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
                <div className="sm:col-span-2 flex items-center justify-end gap-2">
                  <input
                    type="checkbox"
                    checked={area.isActive}
                    onChange={(e) =>
                      setDeliveryAreas((prev) =>
                        prev.map((a, i) => (i === idx ? { ...a, isActive: e.target.checked } : a))
                      )
                    }
                    title="Active"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDeliveryAreas((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="px-6 py-3.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          Save Delivery Settings
        </button>
      </form>
    );
  }

  // ==================== 16. WHATSAPP SETTINGS ====================
  if (mode === 'whatsapp') {
    const cleanPhone = whatsapp.replace(/[^0-9]/g, '');
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await commitAllSettings();
        }}
        className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5 max-w-3xl"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-5 h-5 text-[#16A34A]" />
            <h2 className="font-display text-xl font-semibold text-[#09090B]">
              WhatsApp Concierge Settings
            </h2>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappEnabled}
              onChange={(e) => setWhatsappEnabled(e.target.checked)}
            />
            {whatsappEnabled ? 'Float Button Enabled' : 'Button Hidden'}
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            WhatsApp Number (Country code + digits, no spaces or +)
          </label>
          <input
            type="text"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="e.g. 971500000000 or 923001234567"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Default Pre-filled Greeting Message</label>
          <textarea
            rows={3}
            value={whatsappMessage}
            onChange={(e) => setWhatsappMessage(e.target.value)}
            placeholder="Hello GHANI-ONLINE STORE! I would like assistance with a smartphone or order."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
        </div>

        {cleanPhone && (
          <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#09090B]">Live WhatsApp Chat Link</p>
              <p className="text-xs text-[#71717A] truncate">https://wa.me/{cleanPhone}</p>
            </div>
            <a
              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage || '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold shrink-0"
            >
              Test Link
            </a>
          </div>
        )}

        <button
          type="submit"
          className="px-6 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          Save WhatsApp Settings
        </button>
      </form>
    );
  }

  // ==================== 17. CONTACT INFORMATION ====================
  if (mode === 'contact') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await commitAllSettings();
        }}
        className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5 max-w-3xl"
      >
        <div className="flex items-center gap-2.5">
          <Mail className="w-5 h-5 text-[#DC2626]" />
          <h2 className="font-display text-xl font-semibold text-[#09090B]">
            Storefront Contact Information
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Customer Support Phone</label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+971 50 000 0000"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Support Email Address</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="concierge@ghanionlineshop.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Showroom / Business Address</label>
          <textarea
            rows={2}
            value={storeAddress}
            onChange={(e) => setStoreAddress(e.target.value)}
            placeholder="Flagship Showroom address..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
        </div>

        <button
          type="submit"
          className="px-6 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          Save Contact Information
        </button>
      </form>
    );
  }

  // ==================== 18. SOCIAL MEDIA SETTINGS ====================
  if (mode === 'social') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await commitAllSettings();
        }}
        className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5 max-w-3xl"
      >
        <div className="flex items-center gap-2.5">
          <Share2 className="w-5 h-5 text-[#DC2626]" />
          <h2 className="font-display text-xl font-semibold text-[#09090B]">
            Social Media Links
          </h2>
        </div>

        <div className="space-y-4">
          {(
            [
              ['instagram', 'Instagram Profile URL'],
              ['facebook', 'Facebook Page URL'],
              ['tiktok', 'TikTok Profile URL'],
              ['youtube', 'YouTube Channel URL'],
              ['twitter', 'X (Twitter) Profile URL'],
            ] as const
          ).map(([net, label]) => (
            <div key={net}>
              <label className="block text-xs font-semibold mb-1">{label}</label>
              <input
                type="url"
                value={socialLinks[net]}
                onChange={(e) =>
                  setSocialLinks((prev) => ({ ...prev, [net]: e.target.value }))
                }
                placeholder={`https://${net === 'twitter' ? 'x' : net}.com/ghanionlineshop`}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          className="px-6 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          Save Social Media Links
        </button>
      </form>
    );
  }

  // ==================== 19. PAGES MANAGEMENT ====================
  if (mode === 'pages') {
    return (
      <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#DC2626]" />
            <div>
              <h2 className="font-display text-xl font-semibold text-[#09090B]">
                Storefront Pages Management
              </h2>
              <p className="text-xs text-[#71717A]">
                Edit About Us, Contact Us, Privacy Policy, and Terms &amp; Conditions live.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['about', 'contact', 'privacy', 'terms'] as CmsPageSlug[]).map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => setSelectedPageSlug(slug)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                  selectedPageSlug === slug
                    ? 'bg-[#09090B] text-white border-[#09090B]'
                    : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7]'
                }`}
              >
                {slug === 'about'
                  ? 'About Us'
                  : slug === 'contact'
                  ? 'Contact Us'
                  : slug === 'privacy'
                  ? 'Privacy Policy'
                  : 'Terms'}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await saveCmsPage({
              id: selectedPageSlug,
              slug: selectedPageSlug,
              title: pageTitle,
              subtitle: pageSubtitle,
              body: pageBody,
              isPublished: pagePublished,
            });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Page Title</label>
            <input
              type="text"
              required
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Subtitle / Summary</label>
            <input
              type="text"
              value={pageSubtitle}
              onChange={(e) => setPageSubtitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Page Content</label>
            <textarea
              rows={10}
              value={pageBody}
              onChange={(e) => setPageBody(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm leading-relaxed"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={pagePublished}
              onChange={(e) => setPagePublished(e.target.checked)}
            />
            Published &amp; Visible in Navigation / Footer
          </label>
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
          >
            Save &amp; Publish Page
          </button>
        </form>
      </div>
    );
  }

  // ==================== 20. ADMIN USERS & PERMISSIONS ====================
  if (mode === 'admin_users') {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-x-auto">
          <div className="p-5 border-b border-[#E4E4E7] flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#DC2626]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#09090B]">
                Active Administrative Team
              </h2>
              <p className="text-xs text-[#71717A]">
                Roles and feature permissions are enforced directly by Firebase security rules.
              </p>
            </div>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-xs uppercase text-[#71717A]">
              <tr>
                <th className="py-3 px-4">Administrator</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Permissions</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              <tr className="bg-[#FAFAFA]/60">
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-[#09090B]">Ghani Owner</p>
                  <p className="text-xs text-[#71717A]">Protected Owner Account</p>
                </td>
                <td className="py-3.5 px-4 text-xs font-semibold text-[#DC2626]">SUPER ADMIN</td>
                <td className="py-3.5 px-4 text-xs text-[#52525B]">Complete System Control</td>
                <td className="py-3.5 px-4 text-xs font-semibold text-emerald-700">Permanent</td>
                <td className="py-3.5 px-4 text-right text-xs text-[#71717A]">Protected</td>
              </tr>
              {adminRecords
                .filter((a) => !isOwnerAccountEmail(a.email))
                .map((adm) => (
                  <tr key={adm.uid}>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#09090B]">
                        {formatSafeIdentityName(adm.displayName, adm.email, 'Staff User')}
                      </p>
                      <p className="text-xs text-[#71717A]">
                        {formatSafeEmail(adm.email, 'Protected Owner Account')}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={adm.role}
                        onChange={(e) =>
                          void saveAdminRole({
                            uid: adm.uid,
                            email: adm.email,
                            displayName: adm.displayName,
                            role: e.target.value as AdminRole,
                            permissions: adm.permissions,
                            isActive: adm.isActive,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-medium"
                      >
                        <option value="super_admin">Super Admin</option>
                        <option value="manager">Manager</option>
                        <option value="staff">Staff</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {adm.role === 'staff' ? (
                        <div className="flex flex-wrap gap-2">
                          {ALL_PERMISSIONS.map((p) => {
                            const checked = adm.permissions.includes(p.key);
                            return (
                              <label key={p.key} className="inline-flex items-center gap-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    const nextPerms = e.target.checked
                                      ? [...adm.permissions, p.key]
                                      : adm.permissions.filter((k) => k !== p.key);
                                    void saveAdminRole({
                                      uid: adm.uid,
                                      email: adm.email,
                                      displayName: adm.displayName,
                                      role: adm.role,
                                      permissions: nextPerms,
                                      isActive: adm.isActive,
                                    });
                                  }}
                                />
                                {p.key}
                              </label>
                            );
                          })}
                        </div>
                      ) : adm.role === 'manager' ? (
                        <span className="text-[#52525B]">Products, Orders, Customers, Marketing</span>
                      ) : (
                        <span className="text-[#DC2626]">Full Access</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          void saveAdminRole({
                            uid: adm.uid,
                            email: adm.email,
                            displayName: adm.displayName,
                            role: adm.role,
                            permissions: adm.permissions,
                            isActive: !adm.isActive,
                          })
                        }
                        className={`font-semibold cursor-pointer ${
                          adm.isActive ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {adm.isActive ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onRequestConfirm(
                            'Revoke Admin Access',
                            `Remove administrative privileges for ${adm.email}?`,
                            () => revokeAdminAccess(adm.uid)
                          )
                        }
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await inviteAdminByEmail({
                email: invEmail,
                displayName: invName,
                role: invRole,
                permissions: invPerms,
              });
              setInvEmail('');
              setInvName('');
            }}
            className="bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#DC2626]" />
              <h3 className="font-display text-base font-semibold text-[#09090B]">
                Create / Invite Admin Account by Email
              </h3>
            </div>
            <p className="text-xs text-[#71717A]">
              When this Google user signs in, Firestore verifies this invite and activates their assigned role automatically.
            </p>
            <input
              type="email"
              required
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
              placeholder="Google Email Address (e.g. manager@gmail.com)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                placeholder="Full Name"
                className="px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
              <select
                value={invRole}
                onChange={(e) => setInvRole(e.target.value as AdminRole)}
                className="px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              >
                <option value="manager">Manager</option>
                <option value="staff">Staff (Custom Permissions)</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            {invRole === 'staff' && (
              <div className="flex flex-wrap gap-3 p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-xs">
                {ALL_PERMISSIONS.map((p) => (
                  <label key={p.key} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={invPerms.includes(p.key)}
                      onChange={(e) =>
                        setInvPerms((prev) =>
                          e.target.checked ? [...prev, p.key] : prev.filter((k) => k !== p.key)
                        )
                      }
                    />
                    {p.label}
                  </label>
                ))}
              </div>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] cursor-pointer"
            >
              Create Authorized Invite
            </button>

            {adminInvites.length > 0 && (
              <div className="pt-3 border-t border-[#E4E4E7] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Pending / Active Email Invites
                </p>
                {adminInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7]"
                  >
                    <div>
                      <p className="font-medium text-[#09090B]">{inv.email}</p>
                      <p className="text-[#71717A] capitalize">{inv.role.replace('_', ' ')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void revokeAdminInvite(inv.id)}
                      className="text-red-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const cust = customers.find((c) => c.uid === promoteUid);
              if (!cust) return;
              await saveAdminRole({
                uid: cust.uid,
                email: cust.email,
                displayName: cust.displayName,
                role: promoteRole,
                permissions: promotePerms,
                isActive: true,
              });
              setPromoteUid('');
            }}
            className="bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-[#09090B]">
              Promote Registered Account Directly
            </h3>
            <p className="text-xs text-[#71717A]">
              Select any signed-in user account to immediately assign Manager, Staff, or Super Admin access.
            </p>
            <select
              required
              value={promoteUid}
              onChange={(e) => setPromoteUid(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            >
              <option value="">Select Registered User...</option>
              {customers
                .filter((c) => !isOwnerAccountEmail(c.email))
                .map((c) => (
                  <option key={c.uid} value={c.uid}>
                    {formatSafeIdentityName(c.displayName, c.email, 'Customer')} (
                    {formatSafeEmail(c.email, 'Protected')})
                  </option>
                ))}
            </select>
            <select
              value={promoteRole}
              onChange={(e) => setPromoteRole(e.target.value as AdminRole)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            >
              <option value="manager">Manager</option>
              <option value="staff">Staff</option>
              <option value="super_admin">Super Admin</option>
            </select>
            {promoteRole === 'staff' && (
              <div className="flex flex-wrap gap-3 p-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-xs">
                {ALL_PERMISSIONS.map((p) => (
                  <label key={p.key} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={promotePerms.includes(p.key)}
                      onChange={(e) =>
                        setPromotePerms((prev) =>
                          e.target.checked ? [...prev, p.key] : prev.filter((k) => k !== p.key)
                        )
                      }
                    />
                    {p.label}
                  </label>
                ))}
              </div>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] cursor-pointer"
            >
              Assign Role Now
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ==================== 21. GENERAL SETTINGS & BACKUP ====================
  if (mode === 'general') {
    return (
      <div className="space-y-6 max-w-4xl">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await commitAllSettings();
          }}
          className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-[#DC2626]" />
            <h2 className="font-display text-xl font-semibold text-[#09090B]">
              General Store Configuration
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Store Name</label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold">Default Currency Symbol (PKR)</label>
                <button
                  type="button"
                  onClick={() => setCurrency('Rs. ')}
                  className="text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                >
                  Use Rs. (PKR Default)
                </button>
              </div>
              <input
                type="text"
                required
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="Rs. "
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Top Announcement Banner</label>
            <input
              type="text"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>

          <div className="pt-4 border-t border-[#E4E4E7] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#09090B] flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#DC2626]" />
                  Website Maintenance Mode
                </h3>
                <p className="text-xs text-[#71717A]">
                  When enabled, public visitors see a maintenance screen while admins keep full dashboard access.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                />
                {maintenanceMode ? 'Maintenance ON' : 'Storefront Live'}
              </label>
            </div>
            <textarea
              rows={2}
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder="Maintenance notice displayed to visitors..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#27272A] cursor-pointer"
          >
            Save General Settings
          </button>
        </form>

        {/* Safe Legacy Non-PKR Price Review & Conversion Tool */}
        {legacyNonPkrProducts.length > 0 && (
          <div className="bg-white border border-amber-300 rounded-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#09090B]">
                  PKR Price Review &amp; Safe Conversion Tool ({legacyNonPkrProducts.length} legacy items)
                </h3>
                <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                  Existing product prices have been preserved untouched. Review the products below that appear to be priced in an earlier currency and convert them explicitly when ready.
                </p>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto border border-[#E4E4E7] rounded-xl divide-y divide-[#F4F4F5] text-xs">
              {legacyNonPkrProducts.map((item) => {
                const rate = Number(pkrRateInput) || 278;
                const converted = Math.round(item.discountedPrice * rate);
                return (
                  <div key={item.id} className="p-3 flex items-center justify-between gap-3">
                    <span className="font-medium text-[#09090B] truncate">{item.name}</span>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums ltr-price">
                      <span className="text-[#71717A]">Current: {item.discountedPrice}</span>
                      <span className="font-semibold text-[#DC2626]">
                        &rarr; Rs. {converted.toLocaleString('en-PK')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-semibold text-[#09090B]">
                Exchange Rate (1 Legacy Unit &rarr; PKR):
              </label>
              <input
                type="number"
                min={1}
                step="any"
                value={pkrRateInput}
                onChange={(e) => setPkrRateInput(e.target.value)}
                className="w-28 px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs ltr-price"
              />
              <button
                type="button"
                disabled={convertingPkr}
                onClick={() =>
                  onRequestConfirm(
                    'Confirm Explicit PKR Price Conversion',
                    `Convert ${legacyNonPkrProducts.length} legacy product price record(s) to PKR using rate ${Number(pkrRateInput) || 278}? This writes directly to Firestore.`,
                    async () => {
                      setConvertingPkr(true);
                      await migrateProductPricesToPkr(Number(pkrRateInput) || 278);
                      setConvertingPkr(false);
                    }
                  )
                }
                className="px-4 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] disabled:opacity-60 cursor-pointer"
              >
                {convertingPkr ? 'Converting...' : 'Convert Legacy Products to PKR'}
              </button>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-[#09090B]">
              Download Full Store Backup
            </h3>
            <p className="text-xs text-[#71717A] leading-relaxed">
              Exports all products, categories, brands, coupons, campaigns, CMS pages, and settings as JSON.
            </p>
            <button
              type="button"
              onClick={() => {
                const json = exportBackupJson();
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `ghani-shop-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                notify('Backup JSON downloaded.', 'success');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#09090B] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#EF4444]" />
              Export Store Backup (.json)
            </button>
          </div>

          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-[#09090B]">
              Restore Store from Backup
            </h3>
            <p className="text-xs text-[#71717A] leading-relaxed">
              Upload a previously exported JSON backup file to restore catalog, pages, and settings to Firebase.
            </p>
            <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#09090B] text-xs font-semibold text-[#09090B] hover:bg-[#09090B] hover:text-white transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Select Backup JSON to Restore
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const content = String(reader.result || '');
                    onRequestConfirm(
                      'Restore Store Backup',
                      `Restore storefront data from "${file.name}"? Matching records in Firestore will be overwritten.`,
                      () => restoreBackupJson(content)
                    );
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 22. SECURITY & ACTIVITY LOGS ====================
  const filteredLogs = activityLogs.filter((l) =>
    logFilter === 'all' ? true : l.logType === logFilter
  );

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="grid md:grid-cols-2 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await updateAdminProfileName(profileName);
          }}
          className="bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#09090B]">Admin Profile</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Display Name</label>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Authenticated Identity</label>
            <input
              type="text"
              disabled
              value={formatSafeEmail(
                resolvedUserEmail || user?.email,
                'Ghani Owner (Protected Super Admin)'
              )}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-sm text-[#71717A]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#09090B] text-white text-xs font-semibold cursor-pointer"
          >
            Update Admin Name
          </button>
        </form>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#09090B]">
            Password &amp; Account Security
          </h2>
          <p className="text-xs text-[#52525B] leading-relaxed">
            This portal authenticates via Firebase Auth. Manage your Google 2-Step Verification directly in your Google Account, or trigger a Firebase password reset email below.
          </p>
          <button
            type="button"
            onClick={() => void sendAdminPasswordReset()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#09090B] text-xs font-semibold text-[#09090B] hover:bg-[#09090B] hover:text-white transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Send Firebase Password Reset Email
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-[#DC2626]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#09090B]">
                Activity Logs &amp; Login History
              </h2>
              <p className="text-xs text-[#71717A]">
                Audit trail of admin logins, product edits, order changes, and security events.
              </p>
            </div>
          </div>
          <div className="flex gap-1.5">
            {(['all', 'login', 'action'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setLogFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                  logFilter === f
                    ? 'bg-[#09090B] text-white border-[#09090B]'
                    : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7]'
                }`}
              >
                {f === 'all' ? 'All Events' : f === 'login' ? 'Logins' : 'Actions'}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#F4F4F5] max-h-[480px] overflow-y-auto">
          {filteredLogs.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#71717A]">
              No audit events recorded yet.
            </p>
          ) : (
            filteredLogs.map((log) => {
              const secs = (log.createdAt as { seconds?: number } | undefined)?.seconds;
              const ts = secs ? new Date(secs * 1000).toLocaleString() : 'Just now';
              return (
                <div
                  key={log.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#09090B]">
                      {log.action}{' '}
                      <span className="font-normal text-[#DC2626] uppercase">
                        [{log.actorRole}]
                      </span>
                    </p>
                    <p className="text-[#52525B] mt-0.5">{log.details}</p>
                  </div>
                  <div className="sm:text-right text-[#71717A] shrink-0">
                    <p>{formatSafeEmail(log.actorEmail, 'Ghani Owner (Protected)')}</p>
                    <p className="tabular-nums">{ts}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
