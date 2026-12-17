import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ADMIN_EMAIL,
  auth,
  type AuthVerificationSnapshot,
  db,
  type FirestoreConnectionStatus,
  formatSafeEmail,
  formatSafeIdentityName,
  getResolvedUserEmail,
  googleProvider,
  handleFirestoreError,
  inspectAndRefreshAuthUser,
  isFirestoreConnectionError,
  isOwnerAccountEmail,
  OperationType,
  type ParsedAuthError,
  parseFirebaseAuthError,
  storage,
  testConnection,
} from '../lib/firebase';
import {
  CATEGORY_TRANSLATIONS,
  ORDER_STATUS_TRANSLATIONS,
  PAYMENT_METHOD_TRANSLATIONS,
  PAYMENT_STATUS_TRANSLATIONS,
  REFUND_STATUS_TRANSLATIONS,
  SEED_PRODUCT_TRANSLATIONS,
  UI_TRANSLATIONS,
} from '../i18n/translations';
import {
  DEFAULT_BRANDS,
  DEFAULT_CAMPAIGNS,
  DEFAULT_CATEGORIES,
  DEFAULT_CMS_PAGES,
  DEFAULT_COUPONS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SETTINGS,
  OFFICIAL_LOGO_URL,
  resolveSafeLogoUrl,
} from '../data/seedCatalog';
import type {
  ActivityLog,
  AdminInvite,
  AdminPermission,
  AdminRole,
  AdminUserRecord,
  AppView,
  Brand,
  Campaign,
  CartItem,
  Category,
  CmsPage,
  CmsPageSlug,
  Coupon,
  LanguageCode,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  RefundStatus,
  Review,
  SavedAddress,
  StockMovement,
  StockMovementType,
  StoreSettings,
  TransactionRecord,
  UserProfile,
} from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

export interface GatewayStatus {
  serverHealthy: boolean;
  stripeConfigured: boolean;
  stripeMode: 'live' | 'test' | 'unconfigured';
  applePayMerchantIdConfigured: boolean;
  applePayDomainAssociationConfigured: boolean;
  httpsActive: boolean;
  defaultCurrency: string;
}

interface CatalogFilterState {
  search: string;
  category: string;
  brand: string;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'discount';
  collectionTag: 'all' | 'featured' | 'bestSeller' | 'newArrival' | 'trending' | 'specialOffer';
  inStockOnly: boolean;
}

interface CheckoutPayload {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  country: string;
  city: string;
  address: string;
  orderNotes: string;
  paymentMethod: PaymentMethod;
  orderNumberOverride?: string;
  paymentMeta?: {
    paymentStatus: PaymentStatus;
    transactionRef?: string;
    gatewayProvider?: string;
    paymentBrand?: string;
    cardLast4?: string;
  };
}

export type AdminModuleKey =
  | 'overview'
  | 'products'
  | 'add_mobile'
  | 'categories'
  | 'brands'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'reports'
  | 'customization'
  | 'banners'
  | 'offers'
  | 'coupons'
  | 'payments'
  | 'delivery'
  | 'whatsapp'
  | 'contact'
  | 'social'
  | 'pages'
  | 'admin_users'
  | 'general'
  | 'security'
  | 'reviews';

interface StoreContextValue {
  authReady: boolean;
  user: User | null;
  authSnapshot: AuthVerificationSnapshot | null;
  authError: ParsedAuthError | null;
  clearAuthError: () => void;
  resolvedUserEmail: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  adminRole: AdminRole | null;
  adminPermissions: AdminPermission[];
  canAccessModule: (module: AdminModuleKey) => boolean;
  userProfile: UserProfile | null;
  products: Product[];
  allProductsForAdmin: Product[];
  categories: Category[];
  allCategoriesForAdmin: Category[];
  brands: Brand[];
  allBrandsForAdmin: Brand[];
  campaigns: Campaign[];
  allCampaignsForAdmin: Campaign[];
  cmsPages: CmsPage[];
  orders: Order[];
  transactions: TransactionRecord[];
  customers: UserProfile[];
  coupons: Coupon[];
  reviews: Review[];
  firestoreReviewsList: Review[];
  adminRecords: AdminUserRecord[];
  adminInvites: AdminInvite[];
  adminUids: string[];
  activityLogs: ActivityLog[];
  stockMovements: StockMovement[];
  settings: StoreSettings;
  isUsingSeedProducts: boolean;
  legacyNonPkrProducts: Product[];
  gatewayStatus: GatewayStatus;
  refreshGatewayStatus: () => Promise<void>;
  firestoreStatus: FirestoreConnectionStatus;
  recheckFirestoreConnection: () => Promise<FirestoreConnectionStatus>;

  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  isRtl: boolean;
  t: (key: string, fallback?: string) => string;
  tCategory: (categoryName: string) => string;
  tOrderStatus: (status: OrderStatus) => string;
  tPaymentMethod: (method: PaymentMethod) => string;
  tPaymentStatus: (status: PaymentStatus) => string;
  tRefundStatus: (status: RefundStatus) => string;
  getLocalizedProduct: (product: Product) => { name: string; description: string };

  view: AppView;
  setView: (view: AppView) => void;
  activePageSlug: CmsPageSlug;
  openCmsPage: (slug: CmsPageSlug) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  filters: CatalogFilterState;
  setFilters: React.Dispatch<React.SetStateAction<CatalogFilterState>>;
  openCatalogWithFilter: (partial: Partial<CatalogFilterState>) => void;

  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  appliedCoupon: Coupon | null;
  discountAmount: number;
  selectedDeliveryAreaId: string;
  setSelectedDeliveryAreaId: (id: string) => void;
  deliveryCharge: number;
  finalTotal: number;
  addToCart: (product: Product, color?: string, storage?: string, quantity?: number) => void;
  removeFromCart: (key: string) => void;
  updateCartQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;

  favorites: string[];
  toggleFavorite: (productId: string) => Promise<void>;

  signInWithGoogle: () => Promise<User | null>;
  signInWithGoogleRedirect: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  signUpWithEmail: (displayName: string, email: string, password: string) => Promise<User | null>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  switchGoogleAccount: () => Promise<User | null>;
  reauthenticateWithGoogle: () => Promise<User | null>;
  refreshAuthSession: () => Promise<AuthVerificationSnapshot | null>;
  sendVerificationEmailToUser: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateCustomerProfile: (updates: {
    displayName: string;
    phone: string;
    country: string;
    city: string;
    address: string;
    savedAddresses?: SavedAddress[];
  }) => Promise<void>;

  createGatewayPaymentIntent: (
    amountPkr: number,
    paymentMethod: PaymentMethod,
    orderNumber: string
  ) => Promise<{ clientSecret: string; paymentIntentId: string }>;
  verifyGatewayPayment: (
    paymentIntentId: string,
    expectedAmountPkr: number,
    requestedMethod: PaymentMethod
  ) => Promise<{
    transactionRef: string;
    gatewayProvider: string;
    paymentBrand: string;
    cardLast4: string;
  }>;
  placeOrder: (payload: CheckoutPayload) => Promise<Order>;
  cancelOwnOrder: (orderId: string) => Promise<void>;
  issueOrderRefund: (order: Order) => Promise<void>;
  submitReview: (productId: string, rating: number, comment: string) => Promise<void>;
  subscribeNewsletter: (email: string) => Promise<{ ok: boolean; message: string }>;

  // Admin & Super Admin Operations
  seedOfficialCatalog: () => Promise<void>;
  migrateProductPricesToPkr: (exchangeRate: number, productIds?: string[]) => Promise<void>;
  saveProduct: (
    product: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'stock'> & {
      id?: string;
      stock?: number;
    },
    options?: {
      preserveExistingStock?: boolean;
      stockReason?: string;
    }
  ) => Promise<void>;
  updateProductPartial: (
    productId: string,
    updates: Partial<
      Pick<
        Product,
        | 'featured'
        | 'bestSeller'
        | 'newArrival'
        | 'trending'
        | 'specialOffer'
        | 'isActive'
        | 'discountedPrice'
      >
    >,
    actionLabel?: string
  ) => Promise<void>;
  adjustProductStock: (
    productId: string,
    params: { mode: 'set' | 'delta'; value: number; reason?: string }
  ) => Promise<number>;
  deleteProduct: (productId: string) => Promise<void>;
  uploadProductImage: (file: File, folder: string) => Promise<string>;
  saveCategory: (category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  saveBrand: (brand: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteBrand: (brandId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  editOrderDetails: (
    orderId: string,
    updates: {
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      country: string;
      city: string;
      address: string;
      orderNotes: string;
      deliveryCharge: number;
      discountAmount: number;
      status: OrderStatus;
    }
  ) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  updateCustomerByAdmin: (
    uid: string,
    updates: {
      displayName: string;
      phone: string;
      country: string;
      city: string;
      address: string;
      isBlocked: boolean;
    }
  ) => Promise<void>;
  saveCoupon: (coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteCoupon: (couponId: string) => Promise<void>;
  saveCampaign: (campaign: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteCampaign: (campaignId: string) => Promise<void>;
  saveCmsPage: (page: Omit<CmsPage, 'updatedAt'>) => Promise<void>;
  saveSettings: (settings: Omit<StoreSettings, 'updatedAt'>) => Promise<void>;
  grantAdminAccess: (uid: string, email: string, role?: AdminRole, permissions?: AdminPermission[], displayName?: string) => Promise<void>;
  saveAdminRole: (record: {
    uid: string;
    email: string;
    displayName?: string;
    role: AdminRole;
    permissions: AdminPermission[];
    isActive: boolean;
  }) => Promise<void>;
  revokeAdminAccess: (uid: string) => Promise<void>;
  inviteAdminByEmail: (invite: {
    email: string;
    displayName: string;
    role: AdminRole;
    permissions: AdminPermission[];
  }) => Promise<void>;
  revokeAdminInvite: (inviteId: string) => Promise<void>;
  deleteReview: (reviewId: string) => Promise<void>;
  updateAdminProfileName: (displayName: string) => Promise<void>;
  sendAdminPasswordReset: () => Promise<void>;
  exportBackupJson: () => string;
  restoreBackupJson: (jsonText: string) => Promise<void>;

  toasts: ToastMessage[];
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  formatPrice: (amount: number, overrideCurrencyCode?: string) => string;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'ghani_online_shop_cart_v1';
const FAVORITES_STORAGE_KEY = 'ghani_online_shop_favs_v1';
const LANGUAGE_STORAGE_KEY = 'ghani_online_shop_lang_v1';

const DEFAULT_GATEWAY_STATUS: GatewayStatus = {
  serverHealthy: false,
  stripeConfigured: false,
  stripeMode: 'unconfigured',
  applePayMerchantIdConfigured: false,
  applePayDomainAssociationConfigured: false,
  httpsActive: false,
  defaultCurrency: 'PKR',
};

function slugifyId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `item-${Date.now()}`;
}

function mergeSettingsWithDefaults(raw: Partial<StoreSettings> | null | undefined): StoreSettings {
  if (!raw) return DEFAULT_SETTINGS;
  const legacyCurrency =
    !raw.currencySymbol ||
    raw.currencySymbol.trim() === '$' ||
    raw.currencySymbol.trim() === 'USD' ||
    raw.currencySymbol.trim() === 'PKR';
  const trimmedName = (raw.storeName || '').trim();
  const isLegacyBrand =
    !trimmedName ||
    trimmedName === 'Ghani Online Shop' ||
    trimmedName === 'Ghani Online Mobile Shop';
  const isLegacyGoldAccent = !raw.accentColor || raw.accentColor.trim().toUpperCase() === '#C69C46';
  const trimmedPrimary = (raw.primaryColor || '').trim().toUpperCase();
  const isLegacyPrimary =
    !trimmedPrimary || trimmedPrimary === '#111113' || trimmedPrimary === '#121113';
  const trimmedBg = (raw.backgroundColor || '').trim().toUpperCase();
  const isLegacyBg =
    !trimmedBg || trimmedBg === '#FAFAFA' || trimmedBg === '#E7DFDF';
  const hasLegacyUsdAnnouncement =
    !raw.announcementText || raw.announcementText.includes('$299');

  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    storeName: isLegacyBrand ? 'GHANI-ONLINE STORE' : raw.storeName!,
    logoUrl: resolveSafeLogoUrl(raw.logoUrl),
    primaryColor: isLegacyPrimary ? '#09090B' : raw.primaryColor!,
    accentColor: isLegacyGoldAccent ? '#DC2626' : raw.accentColor!,
    backgroundColor: isLegacyBg ? '#FFFFFF' : raw.backgroundColor!,
    announcementText: hasLegacyUsdAnnouncement
      ? DEFAULT_SETTINGS.announcementText
      : raw.announcementText!,
    currencySymbol: legacyCurrency ? 'Rs. ' : raw.currencySymbol!,
    currencyCode: raw.currencyCode || 'PKR',
    sectionTitles: {
      ...DEFAULT_SETTINGS.sectionTitles!,
      ...(raw.sectionTitles || {}),
    },
    sectionVisibility: {
      ...DEFAULT_SETTINGS.sectionVisibility!,
      ...(raw.sectionVisibility || {}),
    },
    socialLinks: {
      ...DEFAULT_SETTINGS.socialLinks!,
      ...(raw.socialLinks || {}),
    },
    paymentConfig: {
      ...DEFAULT_SETTINGS.paymentConfig!,
      ...(raw.paymentConfig || {}),
    },
    navConfig: {
      ...DEFAULT_SETTINGS.navConfig!,
      ...(raw.navConfig || {}),
    },
    heroSlides:
      Array.isArray(raw.heroSlides) && raw.heroSlides.length > 0
        ? raw.heroSlides
        : DEFAULT_SETTINGS.heroSlides,
    deliveryAreas:
      Array.isArray(raw.deliveryAreas) && raw.deliveryAreas.length > 0
        ? raw.deliveryAreas
        : DEFAULT_SETTINGS.deliveryAreas,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authSnapshot, setAuthSnapshot] = useState<AuthVerificationSnapshot | null>(null);
  const [authError, setAuthError] = useState<ParsedAuthError | null>(null);
  const [, setAuthRevision] = useState(0);
  const [selfAdminDoc, setSelfAdminDoc] = useState<AdminUserRecord | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [firestoreCategories, setFirestoreCategories] = useState<Category[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [firestoreBrands, setFirestoreBrands] = useState<Brand[]>([]);
  const [brandsLoaded, setBrandsLoaded] = useState(false);
  const [firestoreCampaigns, setFirestoreCampaigns] = useState<Campaign[]>([]);
  const [campaignsLoaded, setCampaignsLoaded] = useState(false);
  const [firestorePages, setFirestorePages] = useState<CmsPage[]>([]);
  const [firestoreReviews, setFirestoreReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);

  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [adminRecords, setAdminRecords] = useState<AdminUserRecord[]>([]);
  const [adminInvites, setAdminInvites] = useState<AdminInvite[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [catalogInitialized, setCatalogInitialized] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ghani_catalog_initialized') === '1';
    } catch {
      return false;
    }
  });
  const savingProductLockRef = useRef<Set<string>>(new Set());
  const deletingProductLockRef = useRef<Set<string>>(new Set());
  const stockMutationLockRef = useRef<Set<string>>(new Set());
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatus>(DEFAULT_GATEWAY_STATUS);
  const [firestoreStatus, setFirestoreStatus] = useState<FirestoreConnectionStatus>('checking');

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'ur' || saved === 'ar' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const [view, setView] = useState<AppView>('home');
  const [activePageSlug, setActivePageSlug] = useState<CmsPageSlug>('about');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [filters, setFilters] = useState<CatalogFilterState>({
    search: '',
    category: 'All',
    brand: 'All',
    sortBy: 'featured',
    collectionTag: 'all',
    inStockOnly: false,
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [localFavorites, setLocalFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [selectedDeliveryAreaId, setSelectedDeliveryAreaId] = useState<string>('');

  const isRtl = language === 'ur' || language === 'ar';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    }
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language, isRtl]);

  const setLanguage = useCallback(
    (nextLang: LanguageCode) => {
      setLanguageState(nextLang);
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
      } catch {
        // ignore
      }
      if (user) {
        void updateDoc(doc(db, 'users', user.uid), {
          preferredLanguage: nextLang,
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // non-blocking profile language preference sync
        });
      }
    },
    [user]
  );

  const t = useCallback(
    (key: string, fallback?: string): string => {
      return UI_TRANSLATIONS[language]?.[key] || UI_TRANSLATIONS.en[key] || fallback || key;
    },
    [language]
  );

  const tCategory = useCallback(
    (categoryName: string): string => {
      return CATEGORY_TRANSLATIONS[categoryName]?.[language] || categoryName;
    },
    [language]
  );

  const tOrderStatus = useCallback(
    (status: OrderStatus): string => {
      return ORDER_STATUS_TRANSLATIONS[status]?.[language] || status;
    },
    [language]
  );

  const tPaymentMethod = useCallback(
    (method: PaymentMethod): string => {
      return PAYMENT_METHOD_TRANSLATIONS[method]?.[language] || method;
    },
    [language]
  );

  const tPaymentStatus = useCallback(
    (status: PaymentStatus): string => {
      return PAYMENT_STATUS_TRANSLATIONS[status]?.[language] || status;
    },
    [language]
  );

  const tRefundStatus = useCallback(
    (status: RefundStatus): string => {
      return REFUND_STATUS_TRANSLATIONS[status]?.[language] || status;
    },
    [language]
  );

  const getLocalizedProduct = useCallback(
    (product: Product): { name: string; description: string } => {
      if (language === 'ur') {
        const seed = SEED_PRODUCT_TRANSLATIONS[product.id];
        return {
          name: product.nameUr?.trim() || seed?.nameUr || product.name,
          description: product.descriptionUr?.trim() || seed?.descriptionUr || product.description,
        };
      }
      if (language === 'ar') {
        const seed = SEED_PRODUCT_TRANSLATIONS[product.id];
        return {
          name: product.nameAr?.trim() || seed?.nameAr || product.name,
          description: product.descriptionAr?.trim() || seed?.descriptionAr || product.description,
        };
      }
      return { name: product.name, description: product.description };
    },
    [language]
  );

  const refreshGatewayStatus = useCallback(async () => {
    try {
      const resp = await fetch('/api/payments/status');
      if (resp.ok) {
        const data = (await resp.json()) as GatewayStatus;
        setGatewayStatus(data);
      }
    } catch {
      setGatewayStatus(DEFAULT_GATEWAY_STATUS);
    }
  }, []);

  const recheckFirestoreConnection = useCallback(async (): Promise<FirestoreConnectionStatus> => {
    const nextStatus = await testConnection();
    setFirestoreStatus(nextStatus);
    return nextStatus;
  }, []);

  useEffect(() => {
    void refreshGatewayStatus();
    void recheckFirestoreConnection();
  }, [refreshGatewayStatus, recheckFirestoreConnection]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(localFavorites));
    } catch {
      // ignore
    }
  }, [localFavorites]);

  // Role & Permission Resolution
  const resolvedUserEmail = useMemo(
    () => (authSnapshot?.email || getResolvedUserEmail(user)).trim(),
    [authSnapshot, user]
  );

  const isBootstrappedOwner = useMemo(() => {
    if (!user) return false;
    const email = (resolvedUserEmail || user.email || '').trim().toLowerCase();
    return email === ADMIN_EMAIL.toLowerCase();
  }, [user, resolvedUserEmail]);

  const adminRole: AdminRole | null = useMemo(() => {
    if (!user) return null;
    if (isBootstrappedOwner) return 'super_admin';
    if (selfAdminDoc && selfAdminDoc.isActive) return selfAdminDoc.role;
    return null;
  }, [user, isBootstrappedOwner, selfAdminDoc]);

  const adminPermissions: AdminPermission[] = useMemo(() => {
    if (adminRole === 'super_admin' || adminRole === 'manager') {
      return ['products', 'orders', 'customers', 'marketing'];
    }
    if (adminRole === 'staff' && selfAdminDoc) {
      return selfAdminDoc.permissions || [];
    }
    return [];
  }, [adminRole, selfAdminDoc]);

  const isAdmin = adminRole !== null;
  const isSuperAdmin = adminRole === 'super_admin';

  const canAccessModule = useCallback(
    (module: AdminModuleKey): boolean => {
      if (!isAdmin) return false;
      if (isSuperAdmin) return true;
      if (adminRole === 'manager') {
        return [
          'overview',
          'orders',
          'products',
          'add_mobile',
          'categories',
          'brands',
          'inventory',
          'customers',
          'reports',
          'offers',
          'coupons',
          'reviews',
        ].includes(module);
      }
      if (adminRole === 'staff') {
        if (module === 'overview') return true;
        if (
          module === 'products' ||
          module === 'add_mobile' ||
          module === 'categories' ||
          module === 'brands' ||
          module === 'inventory'
        ) {
          return adminPermissions.includes('products');
        }
        if (module === 'orders') return adminPermissions.includes('orders');
        if (module === 'customers') return adminPermissions.includes('customers');
        if (module === 'offers' || module === 'coupons') return adminPermissions.includes('marketing');
      }
      return false;
    },
    [isAdmin, isSuperAdmin, adminRole, adminPermissions]
  );

  // Write Audit / Login Activity Log (scrubbing owner email)
  const logActivity = useCallback(
    async (
      action: string,
      details: string,
      logType: 'action' | 'login' = 'action',
      actorOverride?: { uid: string; email: string; role: string }
    ) => {
      const actorUid = actorOverride?.uid || user?.uid;
      const rawEmail = actorOverride?.email || user?.email || '';
      const actorEmail = formatSafeEmail(rawEmail, 'Ghani Owner (Protected)') || 'admin-protected';
      const actorRole = actorOverride?.role || adminRole || 'admin';
      if (!actorUid || !rawEmail) return;
      const safeDetails = details.replace(new RegExp(ADMIN_EMAIL, 'gi'), 'Ghani Owner');
      const logId = `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'activityLogs', logId), {
          actorUid,
          actorEmail: actorEmail.slice(0, 150),
          actorRole: String(actorRole).slice(0, 40),
          action: action.slice(0, 120),
          details: safeDetails.slice(0, 500),
          logType,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking audit log write
      }
    },
    [user, adminRole]
  );

  const localFavoritesRef = useRef<string[]>(localFavorites);
  useEffect(() => {
    localFavoritesRef.current = localFavorites;
  }, [localFavorites]);

  const syncUserAndAdminState = useCallback(
    async (nextUser: User | null): Promise<AuthVerificationSnapshot | null> => {
      if (!nextUser) {
        setUser(null);
        setAuthSnapshot(null);
        setSelfAdminDoc(null);
        setUserProfile(null);
        setAuthRevision((r) => r + 1);
        setAuthReady(true);
        return null;
      }

      const snapshot = await inspectAndRefreshAuthUser(nextUser, true);
      const activeUser = auth.currentUser ?? nextUser;
      setUser(activeUser);
      setAuthSnapshot(snapshot);
      setAuthRevision((r) => r + 1);

      const resolvedEmail = snapshot.email || getResolvedUserEmail(activeUser) || activeUser.email || '';
      const emailLower = resolvedEmail.trim().toLowerCase();
      const isVerified = snapshot.isAccountVerified;
      const isOwnerAccount = emailLower === ADMIN_EMAIL.toLowerCase();
      let resolvedRole: AdminRole | null = isOwnerAccount ? 'super_admin' : null;

      try {
        const adminRef = doc(db, 'admins', activeUser.uid);
        const adminSnap = await getDoc(adminRef);
        if (adminSnap.exists()) {
          const data = adminSnap.data() as Partial<AdminUserRecord>;
          const normalized: AdminUserRecord = {
            uid: activeUser.uid,
            email: data.email || resolvedEmail || '',
            displayName: data.displayName || activeUser.displayName || '',
            inviteId: data.inviteId,
            role: isOwnerAccount ? 'super_admin' : ((data.role as AdminRole) || 'super_admin'),
            permissions: Array.isArray(data.permissions)
              ? (data.permissions as AdminPermission[])
              : ['products', 'orders', 'customers', 'marketing'],
            isActive: isOwnerAccount ? true : data.isActive !== undefined ? Boolean(data.isActive) : true,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
          setSelfAdminDoc(normalized);
          if (normalized.isActive && isVerified) {
            resolvedRole = resolvedRole || normalized.role;
          }
        } else if (isOwnerAccount) {
          // Ensure initial owner account has a live Super Admin record in Firestore
          const ownerAdminRecord: AdminUserRecord = {
            uid: activeUser.uid,
            email: emailLower,
            displayName: 'Ghani Owner',
            role: 'super_admin',
            permissions: ['products', 'orders', 'customers', 'marketing'],
            isActive: true,
          };
          try {
            await setDoc(adminRef, {
              ...ownerAdminRecord,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Rule fallback still authorizes owner via isBootstrappedSuperAdmin()
          }
          setSelfAdminDoc(ownerAdminRecord);
          resolvedRole = 'super_admin';
        } else if (isVerified && emailLower) {
          // Check for matching pre-authorized email invite
          try {
            const inviteSnap = await getDocs(
              query(
                collection(db, 'adminInvites'),
                where('email', '==', emailLower),
                limit(3)
              )
            );
            const activeInvite = inviteSnap.docs.find((d) => d.data().isActive === true);
            if (activeInvite) {
              const invData = activeInvite.data() as Omit<AdminInvite, 'id'>;
              const claimedRecord: AdminUserRecord = {
                uid: activeUser.uid,
                email: emailLower,
                displayName: (activeUser.displayName || invData.displayName || 'Admin Staff').slice(0, 100),
                inviteId: activeInvite.id,
                role: invData.role,
                permissions: invData.permissions || [],
                isActive: true,
              };
              await setDoc(adminRef, {
                ...claimedRecord,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              setSelfAdminDoc(claimedRecord);
              resolvedRole = invData.role;
            } else {
              setSelfAdminDoc(null);
            }
          } catch {
            setSelfAdminDoc(null);
          }
        } else {
          setSelfAdminDoc(null);
        }
      } catch {
        setSelfAdminDoc(null);
      }

      if (resolvedRole && isVerified) {
        const loginSessionKey = `ghani_admin_login_logged_${activeUser.uid}`;
        if (!sessionStorage.getItem(loginSessionKey)) {
          sessionStorage.setItem(loginSessionKey, '1');
          const safeActorLabel = formatSafeEmail(resolvedEmail, 'Ghani Owner (Protected)');
          void logActivity(
            'Admin Sign-In',
            `${safeActorLabel || activeUser.uid} signed in via ${snapshot.signInProvider || 'firebase'} with role ${resolvedRole}`,
            'login',
            {
              uid: activeUser.uid,
              email: safeActorLabel || 'admin@ghanishop.com',
              role: resolvedRole,
            }
          );
        }
      }

      const userRef = doc(db, 'users', activeUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const newProfile = {
            uid: activeUser.uid,
            displayName: (activeUser.displayName || 'Valued Customer').slice(0, 100),
            email: (resolvedEmail || 'customer@ghanishop.com').slice(0, 150),
            phone: '',
            country: '',
            city: '',
            address: '',
            savedAddresses: [],
            favorites: localFavoritesRef.current.slice(0, 50),
            role: 'customer',
            isBlocked: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
        }
      } catch (error) {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Could not sync customer profile:', error);
        }
      } finally {
        setAuthReady(true);
      }
      return snapshot;
    },
    []
  );

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  // Auth listener, redirect recovery, profile reload & forced token refresh
  useEffect(() => {
    void getRedirectResult(auth)
      .then(async (res) => {
        if (res?.user) {
          setAuthError(null);
          const snapshot = await syncUserAndAdminState(res.user);
          const email = (snapshot?.email || getResolvedUserEmail(res.user) || res.user.email || '').trim().toLowerCase();
          if (email === ADMIN_EMAIL.toLowerCase()) {
            setView('admin');
          } else {
            setView('account');
          }
        }
      })
      .catch((error) => {
        const parsed = parseFirebaseAuthError(error);
        setAuthError(parsed);
      });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      void syncUserAndAdminState(nextUser);
    });
    return unsub;
  }, [syncUserAndAdminState]);

  // User profile live listener
  useEffect(() => {
    if (!authReady || !user) return;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setFirestoreStatus('connected');
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Profile listener notice:', error);
        }
      }
    );
    return unsub;
  }, [authReady, user?.uid, recheckFirestoreConnection]);

  // Products listener
  useEffect(() => {
    const path = 'products';
    const q = isAdmin
      ? query(collection(db, path), limit(180))
      : query(collection(db, path), where('isActive', '==', true), limit(150));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        setFirestoreStatus('connected');
        setFirestoreProducts(list);
        setProductsLoaded(true);
      },
      (error) => {
        setProductsLoaded(true);
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Products listener fallback:', error);
        }
      }
    );
    return unsub;
  }, [isAdmin, recheckFirestoreConnection]);

  // Categories listener
  useEffect(() => {
    const path = 'categories';
    const q = isAdmin
      ? query(collection(db, path), limit(60))
      : query(collection(db, path), where('isActive', '==', true), limit(60));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
          .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
        setFirestoreStatus('connected');
        setFirestoreCategories(list);
        setCategoriesLoaded(true);
      },
      (error) => {
        setCategoriesLoaded(true);
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Categories listener fallback:', error);
        }
      }
    );
    return unsub;
  }, [isAdmin, recheckFirestoreConnection]);

  // Brands listener
  useEffect(() => {
    const path = 'brands';
    const q = isAdmin
      ? query(collection(db, path), limit(60))
      : query(collection(db, path), where('isActive', '==', true), limit(60));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Brand, 'id'>) }));
        setFirestoreStatus('connected');
        setFirestoreBrands(list);
        setBrandsLoaded(true);
      },
      (error) => {
        setBrandsLoaded(true);
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Brands listener fallback:', error);
        }
      }
    );
    return unsub;
  }, [isAdmin, recheckFirestoreConnection]);

  // Campaigns listener
  useEffect(() => {
    const path = 'campaigns';
    const q = isAdmin
      ? query(collection(db, path), limit(40))
      : query(collection(db, path), where('isActive', '==', true), limit(30));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Campaign, 'id'>) }));
        setFirestoreStatus('connected');
        setFirestoreCampaigns(list);
        setCampaignsLoaded(true);
      },
      (error) => {
        setCampaignsLoaded(true);
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Campaigns listener fallback:', error);
        }
      }
    );
    return unsub;
  }, [isAdmin, recheckFirestoreConnection]);

  // CMS Pages listener
  useEffect(() => {
    const path = 'pages';
    const q = isAdmin
      ? query(collection(db, path), limit(20))
      : query(collection(db, path), where('isPublished', '==', true), limit(20));

    const unsub = onSnapshot(
      q,
      (snap) => {
        setFirestoreStatus('connected');
        setFirestorePages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CmsPage, 'id'>) })));
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Pages listener fallback:', error);
        }
      }
    );
    return unsub;
  }, [isAdmin, recheckFirestoreConnection]);

  // Reviews listener
  useEffect(() => {
    const path = 'reviews';
    const q = query(collection(db, path), where('isPublished', '==', true), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Review, 'id'>),
        }));
        setFirestoreStatus('connected');
        setFirestoreReviews(list);
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Reviews listener fallback:', error);
        }
      }
    );
    return unsub;
  }, [recheckFirestoreConnection]);

  const needsSettingsRepairRef = useRef<Partial<StoreSettings> | null>(null);
  const repairedSettingsOnceRef = useRef(false);

  // Storefront settings listener
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'storefront'),
      (snap) => {
        setFirestoreStatus('connected');
        if (snap.exists()) {
          const raw = snap.data() as Partial<StoreSettings>;
          const safeLogo = resolveSafeLogoUrl(raw.logoUrl);
          if ((raw.logoUrl || '').trim() !== safeLogo) {
            needsSettingsRepairRef.current = raw;
          } else {
            needsSettingsRepairRef.current = null;
          }
          setSettings(mergeSettingsWithDefaults(raw));
        }
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Storefront settings listener fallback:', error);
        }
      }
    );
    return unsub;
  }, [recheckFirestoreConnection]);

  // Auto-heal broken/legacy logoUrl & brand tokens in Firestore once when Super Admin logs in
  useEffect(() => {
    if (!authReady || !isSuperAdmin || repairedSettingsOnceRef.current) return;
    const raw = needsSettingsRepairRef.current;
    if (!raw) return;
    repairedSettingsOnceRef.current = true;
    const merged = mergeSettingsWithDefaults(raw);
    void updateDoc(doc(db, 'settings', 'storefront'), {
      logoUrl: OFFICIAL_LOGO_URL,
      storeName: merged.storeName || 'GHANI-ONLINE STORE',
      primaryColor: merged.primaryColor || '#09090B',
      accentColor: merged.accentColor || '#DC2626',
      backgroundColor: merged.backgroundColor || '#FFFFFF',
      currencySymbol: merged.currencySymbol || 'Rs. ',
      announcementText: merged.announcementText || DEFAULT_SETTINGS.announcementText,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Non-blocking: UI already enforces resolveSafeLogoUrl()
    });
  }, [authReady, isSuperAdmin, settings]);

  // Initialize selected delivery area once settings load
  useEffect(() => {
    const activeAreas = (settings.deliveryAreas || []).filter((a) => a.isActive);
    if (activeAreas.length > 0 && !activeAreas.some((a) => a.id === selectedDeliveryAreaId)) {
      setSelectedDeliveryAreaId(activeAreas[0].id);
    }
  }, [settings.deliveryAreas, selectedDeliveryAreaId]);

  // Orders & Transactions listeners (auth-gated)
  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      setTransactions([]);
      return;
    }
    const ordersPath = 'orders';
    const ordersQuery = isAdmin
      ? query(collection(db, ordersPath), limit(250))
      : query(collection(db, ordersPath), where('userId', '==', user.uid), limit(100));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Order, 'id'>),
        }));
        list.sort((a, b) => {
          const at = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bt = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bt - at;
        });
        setOrders(list);
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Orders listener notice:', error);
        }
      }
    );

    const txPath = 'transactions';
    const txQuery = isAdmin
      ? query(collection(db, txPath), limit(250))
      : query(collection(db, txPath), where('userId', '==', user.uid), limit(100));

    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TransactionRecord, 'id'>),
        }));
        list.sort((a, b) => {
          const at = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bt = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bt - at;
        });
        setTransactions(list);
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Transactions listener notice:', error);
        }
      }
    );

    return () => {
      unsubOrders();
      unsubTx();
    };
  }, [authReady, user?.uid, isAdmin, recheckFirestoreConnection]);

  // Admin-only listeners (Coupons, Customers, Admins)
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setCoupons([]);
      setCustomers([]);
      setAdminRecords([]);
      return;
    }
    const unsubCoupons = onSnapshot(
      query(collection(db, 'coupons'), limit(60)),
      (snap) => {
        setCoupons(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) })));
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Coupons listener notice:', error);
        }
      }
    );

    const unsubCustomers = onSnapshot(
      query(collection(db, 'users'), limit(200)),
      (snap) => {
        setCustomers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Customers listener notice:', error);
        }
      }
    );

    const unsubAdmins = onSnapshot(
      query(collection(db, 'admins'), limit(50)),
      (snap) => {
        setAdminRecords(
          snap.docs.map((d) => {
            const raw = d.data() as Partial<AdminUserRecord>;
            return {
              uid: d.id,
              email: raw.email || '',
              displayName: raw.displayName || '',
              inviteId: raw.inviteId,
              role: (raw.role as AdminRole) || 'super_admin',
              permissions: Array.isArray(raw.permissions)
                ? (raw.permissions as AdminPermission[])
                : ['products', 'orders', 'customers', 'marketing'],
              isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
              createdAt: raw.createdAt,
              updatedAt: raw.updatedAt,
            };
          })
        );
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Admins listener notice:', error);
        }
      }
    );

    const unsubStockMovements = onSnapshot(
      query(collection(db, 'stockMovements'), limit(150)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<StockMovement, 'id'>),
        }));
        list.sort((a, b) => {
          const at = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bt = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bt - at;
        });
        setStockMovements(list);
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Stock movements listener notice:', error);
        }
      }
    );

    return () => {
      unsubCoupons();
      unsubCustomers();
      unsubAdmins();
      unsubStockMovements();
    };
  }, [authReady, isAdmin, recheckFirestoreConnection]);

  // Super Admin exclusive listeners (Admin Invites & Activity Logs)
  useEffect(() => {
    if (!authReady || !isSuperAdmin) {
      setAdminInvites([]);
      setActivityLogs([]);
      return;
    }

    const unsubInvites = onSnapshot(
      query(collection(db, 'adminInvites'), limit(50)),
      (snap) => {
        setAdminInvites(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AdminInvite, 'id'>),
          }))
        );
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Admin invites listener notice:', error);
        }
      }
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'activityLogs'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ActivityLog, 'id'>),
        }));
        list.sort((a, b) => {
          const at = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bt = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bt - at;
        });
        setActivityLogs(list);
      },
      (error) => {
        if (isFirestoreConnectionError(error)) {
          void recheckFirestoreConnection();
        } else {
          console.warn('Activity logs listener notice:', error);
        }
      }
    );

    return () => {
      unsubInvites();
      unsubLogs();
    };
  }, [authReady, isSuperAdmin, recheckFirestoreConnection]);

  useEffect(() => {
    if (firestoreProducts.length > 0 && !catalogInitialized) {
      setCatalogInitialized(true);
      try {
        localStorage.setItem('ghani_catalog_initialized', '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [firestoreProducts.length, catalogInitialized]);

  const markCatalogInitialized = useCallback(() => {
    setCatalogInitialized(true);
    try {
      localStorage.setItem('ghani_catalog_initialized', '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const isUsingSeedProducts =
    productsLoaded && firestoreProducts.length === 0 && !catalogInitialized;

  const products = useMemo(() => {
    if (!productsLoaded) {
      return DEFAULT_PRODUCTS;
    }
    if (firestoreProducts.length === 0) {
      return catalogInitialized ? [] : DEFAULT_PRODUCTS;
    }
    return firestoreProducts.filter((p) => p.isActive);
  }, [firestoreProducts, productsLoaded, catalogInitialized]);

  const allProductsForAdmin = useMemo(() => {
    if (firestoreProducts.length > 0) {
      return firestoreProducts;
    }
    return catalogInitialized ? [] : DEFAULT_PRODUCTS;
  }, [firestoreProducts, catalogInitialized]);

  const categories = useMemo(() => {
    if (!categoriesLoaded || firestoreCategories.length === 0) {
      return DEFAULT_CATEGORIES;
    }
    return firestoreCategories.filter((c) => c.isActive);
  }, [firestoreCategories, categoriesLoaded]);

  const allCategoriesForAdmin = useMemo(() => {
    return firestoreCategories.length > 0 ? firestoreCategories : DEFAULT_CATEGORIES;
  }, [firestoreCategories]);

  const brands = useMemo(() => {
    if (!brandsLoaded || firestoreBrands.length === 0) {
      return DEFAULT_BRANDS;
    }
    return firestoreBrands.filter((b) => b.isActive);
  }, [firestoreBrands, brandsLoaded]);

  const allBrandsForAdmin = useMemo(() => {
    return firestoreBrands.length > 0 ? firestoreBrands : DEFAULT_BRANDS;
  }, [firestoreBrands]);

  const campaigns = useMemo(() => {
    if (!campaignsLoaded || firestoreCampaigns.length === 0) {
      return DEFAULT_CAMPAIGNS;
    }
    return firestoreCampaigns.filter((c) => c.isActive);
  }, [firestoreCampaigns, campaignsLoaded]);

  const allCampaignsForAdmin = useMemo(() => {
    return firestoreCampaigns.length > 0 ? firestoreCampaigns : DEFAULT_CAMPAIGNS;
  }, [firestoreCampaigns]);

  const cmsPages = useMemo(() => {
    const map = new Map<string, CmsPage>();
    for (const def of DEFAULT_CMS_PAGES) {
      map.set(def.slug, def);
    }
    for (const live of firestorePages) {
      map.set(live.slug, live);
    }
    return Array.from(map.values());
  }, [firestorePages]);

  const adminUids = useMemo(() => adminRecords.map((a) => a.uid), [adminRecords]);

  const reviews = useMemo(() => {
    return firestoreReviews.length > 0 ? [...firestoreReviews, ...DEFAULT_REVIEWS] : DEFAULT_REVIEWS;
  }, [firestoreReviews]);

  const favorites = useMemo(() => {
    return userProfile ? userProfile.favorites : localFavorites;
  }, [userProfile, localFavorites]);

  const legacyNonPkrProducts = useMemo(() => {
    return firestoreProducts.filter(
      (p) => p.currencyCode !== 'PKR' && p.discountedPrice > 0 && p.discountedPrice < 2500
    );
  }, [firestoreProducts]);

  const formatPrice = useCallback(
    (amount: number, overrideCurrencyCode?: string) => {
      const useUsdLegacy = overrideCurrencyCode === 'USD';
      const symbol = useUsdLegacy
        ? '$'
        : settings.currencySymbol && settings.currencySymbol.trim() !== '$'
          ? settings.currencySymbol
          : 'Rs. ';
      const numeric = Number.isFinite(amount) ? amount : 0;
      const hasFraction = numeric % 1 !== 0 && !symbol.toLowerCase().includes('rs');
      return `${symbol}${numeric.toLocaleString('en-US', {
        minimumFractionDigits: hasFraction ? 2 : 0,
        maximumFractionDigits: hasFraction ? 2 : 0,
      })}`;
    },
    [settings.currencySymbol]
  );

  // Cart Calculations
  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      return Math.round(((subtotal * appliedCoupon.discountValue) / 100) * 100) / 100;
    }
    return Math.min(subtotal, appliedCoupon.discountValue);
  }, [appliedCoupon, subtotal]);

  const deliveryCharge = useMemo(() => {
    if (cart.length === 0) return 0;
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    if (settings.freeDeliveryThreshold > 0 && afterDiscount >= settings.freeDeliveryThreshold) {
      return 0;
    }
    const activeAreas = (settings.deliveryAreas || []).filter((a) => a.isActive);
    const chosenArea = activeAreas.find((a) => a.id === selectedDeliveryAreaId);
    return chosenArea ? chosenArea.fee : settings.standardDeliveryFee;
  }, [cart.length, subtotal, discountAmount, settings, selectedDeliveryAreaId]);

  const finalTotal = useMemo(
    () => Math.max(0, subtotal - discountAmount + deliveryCharge),
    [subtotal, discountAmount, deliveryCharge]
  );

  const openCatalogWithFilter = useCallback((partial: Partial<CatalogFilterState>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
    setView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openCmsPage = useCallback((slug: CmsPageSlug) => {
    setActivePageSlug(slug);
    setView('page');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addToCart = useCallback(
    (product: Product, color?: string, storage?: string, quantity = 1) => {
      if (product.stock <= 0) {
        notify('This item is currently out of stock.', 'error');
        return;
      }
      const chosenColor = color || product.colors[0] || 'Standard';
      const chosenStorage = storage || product.storageOptions[0] || 'Standard';
      const key = `${product.id}__${chosenColor}__${chosenStorage}`;

      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i));
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            brand: product.brand,
            image: product.images[0] || '',
            price: product.discountedPrice,
            originalPrice: product.originalPrice,
            quantity: Math.min(product.stock, quantity),
            maxStock: product.stock,
            color: chosenColor,
            storage: chosenStorage,
          },
        ];
      });
      notify(`Added ${product.name} to your bag.`, 'success');
      setCartOpen(true);
    },
    [notify]
  );

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const updateCartQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, quantity: Math.min(item.maxStock, quantity) } : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const applyCouponCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (!code) {
        return { ok: false, message: 'Enter a coupon code.' };
      }

      let found: Coupon | null = null;
      try {
        const snap = await getDoc(doc(db, 'coupons', code));
        if (snap.exists()) {
          const data = snap.data() as Omit<Coupon, 'id'>;
          if (data.isActive) {
            found = { id: snap.id, ...data };
          }
        }
      } catch {
        // fallback check below if rules/offline
      }

      if (!found && isUsingSeedProducts) {
        found = DEFAULT_COUPONS.find((c) => c.code === code && c.isActive) ?? null;
      }

      if (!found) {
        return { ok: false, message: `Coupon "${code}" is invalid or expired.` };
      }

      if (subtotal < found.minOrderAmount) {
        return {
          ok: false,
          message: `Minimum order of ${formatPrice(found.minOrderAmount)} required for ${found.code}.`,
        };
      }

      setAppliedCoupon(found);
      notify(`Coupon ${found.code} applied.`, 'success');
      return { ok: true, message: `${found.code} applied: ${found.description}` };
    },
    [subtotal, isUsingSeedProducts, formatPrice, notify]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const toggleFavorite = useCallback(
    async (productId: string) => {
      const exists = favorites.includes(productId);
      const next = exists
        ? favorites.filter((id) => id !== productId)
        : [...favorites, productId].slice(0, 50);

      setLocalFavorites(next);
      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            favorites: next,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      notify(exists ? 'Removed from favorites.' : 'Saved to favorites.', 'info');
    },
    [favorites, user, notify]
  );

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, googleProvider);
      const snapshot = await syncUserAndAdminState(cred.user);
      const email = (snapshot?.email || getResolvedUserEmail(cred.user) || cred.user.email || '').trim().toLowerCase();
      const isOwner = email === ADMIN_EMAIL.toLowerCase();
      if (isOwner) {
        setView('admin');
        notify('Welcome back, Super Admin.', 'success');
      } else {
        setView((prev) => (prev === 'admin' ? 'account' : prev === 'checkout' ? 'checkout' : 'account'));
        notify(`Signed in as ${cred.user.displayName || 'Customer'}.`, 'success');
      }
      return auth.currentUser ?? cred.user;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch (redirectErr) {
          const parsedRedirect = parseFirebaseAuthError(redirectErr);
          setAuthError(parsedRedirect);
          notify(parsedRedirect.message, 'error');
          return null;
        }
      }
      const parsed = parseFirebaseAuthError(error);
      setAuthError(parsed);
      notify(parsed.message, 'error');
      return null;
    }
  }, [syncUserAndAdminState, notify]);

  const signInWithGoogleRedirect = useCallback(async () => {
    setAuthError(null);
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await signInWithRedirect(auth, googleProvider);
    } catch (error) {
      const parsed = parseFirebaseAuthError(error);
      setAuthError(parsed);
      notify(parsed.message, 'error');
    }
  }, [notify]);

  const signInWithEmail = useCallback(
    async (rawEmail: string, password: string) => {
      setAuthError(null);
      const email = rawEmail.trim();
      if (!email || !password) {
        const parsed = parseFirebaseAuthError(new Error('Please enter both your email and password.'));
        setAuthError(parsed);
        notify(parsed.message, 'error');
        return null;
      }
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const snapshot = await syncUserAndAdminState(cred.user);
        const resolved = (snapshot?.email || getResolvedUserEmail(cred.user) || cred.user.email || '').trim().toLowerCase();
        const isOwner = resolved === ADMIN_EMAIL.toLowerCase();
        if (isOwner) {
          setView('admin');
          notify('Welcome back, Super Admin.', 'success');
        } else {
          setView((prev) => (prev === 'admin' ? 'account' : prev === 'checkout' ? 'checkout' : 'account'));
          notify(`Signed in as ${cred.user.displayName || 'Customer'}.`, 'success');
        }
        return auth.currentUser ?? cred.user;
      } catch (error) {
        const parsed = parseFirebaseAuthError(error);
        setAuthError(parsed);
        notify(parsed.message, 'error');
        return null;
      }
    },
    [syncUserAndAdminState, notify]
  );

  const signUpWithEmail = useCallback(
    async (rawDisplayName: string, rawEmail: string, password: string) => {
      setAuthError(null);
      const displayName = rawDisplayName.trim().slice(0, 100);
      const email = rawEmail.trim();
      if (!displayName || !email || password.length < 6) {
        const parsed = parseFirebaseAuthError(
          new Error('Enter your full name, a valid email, and a password of at least 6 characters.')
        );
        setAuthError(parsed);
        notify(parsed.message, 'error');
        return null;
      }
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        try {
          await updateProfile(cred.user, { displayName });
        } catch {
          // non-blocking profile display name update
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // non-blocking verification email send
        }
        await syncUserAndAdminState(cred.user);
        setView('account');
        notify(`Account created for ${displayName}.`, 'success');
        return auth.currentUser ?? cred.user;
      } catch (error) {
        const parsed = parseFirebaseAuthError(error);
        setAuthError(parsed);
        notify(parsed.message, 'error');
        return null;
      }
    },
    [syncUserAndAdminState, notify]
  );

  const sendPasswordReset = useCallback(
    async (rawEmail: string): Promise<boolean> => {
      setAuthError(null);
      const email = rawEmail.trim();
      if (!email || !email.includes('@')) {
        const parsed = parseFirebaseAuthError(new Error('Please enter a valid email address.'));
        setAuthError(parsed);
        notify(parsed.message, 'error');
        return false;
      }
      try {
        await sendPasswordResetEmail(auth, email);
        notify('Password reset link sent to your email inbox.', 'success');
        return true;
      } catch (error) {
        const parsed = parseFirebaseAuthError(error);
        setAuthError(parsed);
        notify(parsed.message, 'error');
        return false;
      }
    },
    [notify]
  );

  const switchGoogleAccount = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, googleProvider);
      const snapshot = await syncUserAndAdminState(cred.user);
      const email = snapshot?.email || getResolvedUserEmail(cred.user);
      const label = isOwnerAccountEmail(email)
        ? 'Ghani Owner (Super Admin)'
        : formatSafeEmail(email) || cred.user.displayName || 'User';
      notify(`Switched account to ${label}.`, 'success');
      return auth.currentUser ?? cred.user;
    } catch (error) {
      const parsed = parseFirebaseAuthError(error);
      setAuthError(parsed);
      notify(parsed.message, 'error');
      return null;
    }
  }, [syncUserAndAdminState, notify]);

  const reauthenticateWithGoogle = useCallback(async () => {
    setAuthError(null);
    const current = auth.currentUser;
    if (!current) {
      return await signInWithGoogle();
    }
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      let activeUser: User = current;
      try {
        const cred = await reauthenticateWithPopup(current, googleProvider);
        activeUser = cred.user;
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        if (
          code === 'auth/user-mismatch' ||
          code === 'auth/credential-already-in-use' ||
          code === 'auth/operation-not-allowed'
        ) {
          await signOut(auth);
          const freshCred = await signInWithPopup(auth, googleProvider);
          activeUser = freshCred.user;
        } else {
          throw err;
        }
      }

      const snapshot = await syncUserAndAdminState(activeUser);
      const email = snapshot?.email || getResolvedUserEmail(activeUser);
      const label = formatSafeIdentityName(activeUser.displayName, email);
      if (snapshot?.isAccountVerified) {
        notify(`Google authentication verified for ${label}.`, 'success');
      } else {
        notify(`Re-authenticated ${label}, but verification is still pending.`, 'info');
      }
      return auth.currentUser ?? activeUser;
    } catch (error) {
      const parsed = parseFirebaseAuthError(error);
      setAuthError(parsed);
      notify(parsed.message, 'error');
      return null;
    }
  }, [signInWithGoogle, syncUserAndAdminState, notify]);

  const refreshAuthSession = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return null;
    const snapshot = await syncUserAndAdminState(current);
    const label = formatSafeIdentityName(current.displayName, snapshot?.email);
    if (snapshot?.isAccountVerified) {
      notify(`Session & token refreshed for ${label}.`, 'success');
    } else {
      notify('Session refreshed. Sign in with a verified Google account to verify.', 'info');
    }
    return snapshot;
  }, [syncUserAndAdminState, notify]);

  const sendVerificationEmailToUser = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      notify('Sign in first to send a verification email.', 'error');
      return;
    }
    try {
      await sendEmailVerification(current);
      const targetLabel = isOwnerAccountEmail(current.email)
        ? 'your authorized owner account'
        : current.email || 'your email';
      notify(`Verification link sent to ${targetLabel}.`, 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to send verification email.';
      notify(msg, 'error');
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setView('home');
    notify('Signed out successfully.', 'info');
  }, [notify]);

  const updateCustomerProfile = useCallback(
    async (updates: {
      displayName: string;
      phone: string;
      country: string;
      city: string;
      address: string;
      savedAddresses?: SavedAddress[];
    }) => {
      if (!user) throw new Error('Please sign in first.');
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: updates.displayName.trim().slice(0, 100),
          phone: updates.phone.trim().slice(0, 30),
          country: updates.country.trim().slice(0, 80),
          city: updates.city.trim().slice(0, 80),
          address: updates.address.trim().slice(0, 350),
          ...(updates.savedAddresses !== undefined
            ? { savedAddresses: updates.savedAddresses.slice(0, 5) }
            : {}),
          updatedAt: serverTimestamp(),
        });
        notify('Account profile updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, notify]
  );

  const createGatewayPaymentIntent = useCallback(
    async (amountPkr: number, paymentMethod: PaymentMethod, orderNumber: string) => {
      if (!user) throw new Error('Sign in required to initialize payment.');
      const idToken = await user.getIdToken(true);
      const res = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          amountPkr,
          paymentMethod,
          orderNumber,
        }),
      });
      const json = (await res.json()) as {
        clientSecret?: string;
        paymentIntentId?: string;
        error?: string;
      };
      if (!res.ok || !json.clientSecret || !json.paymentIntentId) {
        throw new Error(json.error || 'Unable to start payment session.');
      }
      return {
        clientSecret: json.clientSecret,
        paymentIntentId: json.paymentIntentId,
      };
    },
    [user]
  );

  const verifyGatewayPayment = useCallback(
    async (paymentIntentId: string, expectedAmountPkr: number, requestedMethod: PaymentMethod) => {
      if (!user) throw new Error('Sign in required to verify payment.');
      const idToken = await user.getIdToken(true);
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          paymentIntentId,
          expectedAmountPkr,
          requestedMethod,
        }),
      });
      const json = (await res.json()) as {
        verified?: boolean;
        transactionRef?: string;
        gatewayProvider?: string;
        paymentBrand?: string;
        cardLast4?: string;
        error?: string;
      };
      if (!res.ok || !json.verified || !json.transactionRef) {
        throw new Error(json.error || 'Payment verification failed on server.');
      }
      return {
        transactionRef: json.transactionRef,
        gatewayProvider: json.gatewayProvider || 'Stripe',
        paymentBrand: json.paymentBrand || 'Card',
        cardLast4: json.cardLast4 || '',
      };
    },
    [user]
  );

  const placeOrder = useCallback(
    async (payload: CheckoutPayload): Promise<Order> => {
      if (!user) {
        throw new Error('Please sign in or create an account to place and track your order.');
      }
      if (userProfile?.isBlocked) {
        throw new Error('Your account has been restricted by store administration. Contact support.');
      }
      if (cart.length === 0) {
        throw new Error('Your shopping bag is empty.');
      }

      const now = new Date();
      const datePart = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
      const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
      const orderNumber = payload.orderNumberOverride || `GHN-${datePart}-${randPart}`;
      const orderId = orderNumber.toLowerCase();

      const isOnlineGatewayMethod =
        payload.paymentMethod === 'Debit Card' ||
        payload.paymentMethod === 'Credit Card' ||
        payload.paymentMethod === 'Apple Pay';

      const paymentStatus: PaymentStatus =
        payload.paymentMeta?.paymentStatus || (isOnlineGatewayMethod ? 'paid' : 'pending');

      const orderItemsSnapshot = cart.slice(0, 30).map((item) => ({
        productId: item.productId,
        name: item.name.slice(0, 160),
        brand: item.brand.slice(0, 60),
        image: item.image.slice(0, 1000),
        price: item.price,
        quantity: item.quantity,
        color: item.color.slice(0, 60),
        storage: item.storage.slice(0, 40),
      }));

      const initialStatus: OrderStatus = paymentStatus === 'paid' ? 'Confirmed' : 'New Order';
      const deductImmediately = initialStatus === 'Confirmed';

      // Aggregate quantities per productId so multi-variant items never double-overwrite
      const qtyByProduct = new Map<string, { name: string; qty: number }>();
      for (const item of orderItemsSnapshot) {
        const prev = qtyByProduct.get(item.productId);
        qtyByProduct.set(item.productId, {
          name: item.name,
          qty: (prev?.qty || 0) + Math.max(1, Math.floor(Number(item.quantity) || 1)),
        });
      }

      const orderDoc = {
        orderNumber,
        userId: user.uid,
        customerName: payload.customerName.trim().slice(0, 120),
        customerPhone: payload.customerPhone.trim().slice(0, 30),
        customerEmail: formatSafeEmail(payload.customerEmail.trim(), 'concierge@ghanionlineshop.com').slice(0, 150),
        country: payload.country.trim().slice(0, 80),
        city: payload.city.trim().slice(0, 80),
        address: payload.address.trim().slice(0, 350),
        orderNotes: payload.orderNotes.trim().slice(0, 500),
        paymentMethod: payload.paymentMethod,
        currencyCode: 'PKR',
        paymentStatus,
        refundStatus: 'none' as RefundStatus,
        ...(payload.paymentMeta?.transactionRef
          ? { transactionRef: payload.paymentMeta.transactionRef.slice(0, 120) }
          : {}),
        ...(payload.paymentMeta?.gatewayProvider
          ? { gatewayProvider: payload.paymentMeta.gatewayProvider.slice(0, 60) }
          : {}),
        ...(payload.paymentMeta?.paymentBrand
          ? { paymentBrand: payload.paymentMeta.paymentBrand.slice(0, 60) }
          : {}),
        ...(payload.paymentMeta?.cardLast4
          ? { cardLast4: payload.paymentMeta.cardLast4.slice(0, 8) }
          : {}),
        items: orderItemsSnapshot,
        subtotal,
        discountAmount,
        couponCode: appliedCoupon ? appliedCoupon.code : '',
        deliveryCharge,
        totalAmount: finalTotal,
        status: initialStatus,
        stockDeducted: deductImmediately,
        stockRestored: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const path = `orders/${orderId}`;
      const txId = `tx-${orderId}`;
      const actorLabel = formatSafeEmail(
        resolvedUserEmail || user.email,
        'Ghani Owner (Protected)'
      ) || 'Customer';

      try {
        await runTransaction(db, async (tx) => {
          const orderRef = doc(db, 'orders', orderId);
          const existingOrder = await tx.get(orderRef);
          if (existingOrder.exists()) {
            throw new Error(`Order ${orderNumber} already exists.`);
          }

          const productReads: Array<{
            pid: string;
            name: string;
            qty: number;
            ref: ReturnType<typeof doc>;
            snap: Awaited<ReturnType<typeof tx.get>>;
            deductRef: ReturnType<typeof doc>;
            deductExists: boolean;
          }> = [];

          for (const [pid, info] of qtyByProduct.entries()) {
            const pRef = doc(db, 'products', pid);
            const pSnap = await tx.get(pRef);
            const deductRef = doc(db, 'stockMovements', `sm-deduct-${orderId}-${pid}`);
            const deductSnap = await tx.get(deductRef);
            productReads.push({
              pid,
              name: info.name,
              qty: info.qty,
              ref: pRef,
              snap: pSnap,
              deductRef,
              deductExists: deductSnap.exists(),
            });
          }

          if (deductImmediately) {
            for (const entry of productReads) {
              if (entry.snap.exists()) {
                const liveStock = Math.max(0, Math.floor(Number((entry.snap.data() as Product).stock ?? 0)));
                if (liveStock < entry.qty) {
                  throw new Error(
                    `Insufficient stock for "${entry.name}". Only ${liveStock} unit(s) available.`
                  );
                }
              }
            }
          }

          tx.set(orderRef, orderDoc);
          tx.set(doc(db, 'transactions', txId), {
            userId: user.uid,
            orderId,
            orderNumber,
            amount: finalTotal,
            currencyCode: 'PKR',
            paymentMethod: payload.paymentMethod,
            gatewayProvider:
              payload.paymentMeta?.gatewayProvider ||
              (isOnlineGatewayMethod ? settings.paymentConfig?.cardGatewayProvider || 'Stripe' : 'Manual'),
            transactionRef: payload.paymentMeta?.transactionRef || orderNumber,
            paymentBrand: payload.paymentMeta?.paymentBrand || payload.paymentMethod,
            cardLast4: payload.paymentMeta?.cardLast4 || '',
            paymentStatus,
            refundStatus: 'none' as RefundStatus,
            refundedAmount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (deductImmediately) {
            for (const entry of productReads) {
              if (entry.snap.exists() && !entry.deductExists) {
                const liveStock = Math.max(0, Math.floor(Number((entry.snap.data() as Product).stock ?? 0)));
                const nextStock = Math.max(0, liveStock - entry.qty);
                tx.update(entry.ref, {
                  stock: nextStock,
                  updatedAt: serverTimestamp(),
                });
                tx.set(entry.deductRef, {
                  productId: entry.pid,
                  productName: entry.name.slice(0, 160),
                  movementType: 'order_deduction' as StockMovementType,
                  previousStock: liveStock,
                  delta: nextStock - liveStock,
                  newStock: nextStock,
                  reason: `Order ${orderNumber} placed & paid`,
                  referenceId: orderId,
                  actorUid: user.uid,
                  actorLabel: actorLabel.slice(0, 150),
                  createdAt: serverTimestamp(),
                });
              }
            }
          }
        });
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('Insufficient stock')) {
          notify(error.message, 'error');
          throw error;
        }
        handleFirestoreError(error, OperationType.CREATE, path);
      }

      clearCart();
      notify(`Order ${orderNumber} placed successfully.`, 'success');

      return {
        id: orderId,
        ...orderDoc,
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
        updatedAt: { seconds: Math.floor(Date.now() / 1000) },
      };
    },
    [
      user,
      resolvedUserEmail,
      authSnapshot,
      userProfile,
      cart,
      subtotal,
      discountAmount,
      appliedCoupon,
      deliveryCharge,
      finalTotal,
      settings.paymentConfig,
      clearCart,
      notify,
    ]
  );

  const cancelOwnOrder = useCallback(
    async (orderId: string) => {
      if (!user) return;
      const path = `orders/${orderId}`;
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
        notify('Order cancelled.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, notify]
  );

  const issueOrderRefund = useCallback(
    async (order: Order) => {
      if (!canAccessModule('orders') || !user) return;
      if (!order.transactionRef) {
        notify('This order does not have a gateway transaction reference to refund.', 'error');
        return;
      }
      try {
        const idToken = await user.getIdToken(true);
        const resp = await fetch('/api/payments/refund', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            transactionRef: order.transactionRef,
            amountPkr: order.totalAmount,
          }),
        });
        const data = (await resp.json()) as {
          refunded?: boolean;
          refundId?: string;
          refundStatus?: string;
          refundedAmountPkr?: number;
          error?: string;
        };
        if (!resp.ok || !data.refunded) {
          throw new Error(data.error || 'Refund failed at payment gateway.');
        }

        const actorLabel = formatSafeEmail(
          resolvedUserEmail || user.email,
          'Ghani Owner (Protected)'
        ) || 'Admin';

        await runTransaction(db, async (tx) => {
          const orderRef = doc(db, 'orders', order.id);
          const orderSnap = await tx.get(orderRef);
          const txRef = doc(db, 'transactions', `tx-${order.id}`);
          const txSnap = await tx.get(txRef);

          const liveOrder = (orderSnap.exists() ? orderSnap.data() : order) as Order;
          const qtyByProduct = new Map<string, { name: string; qty: number }>();
          for (const item of liveOrder.items || []) {
            const prev = qtyByProduct.get(item.productId);
            qtyByProduct.set(item.productId, {
              name: item.name,
              qty: (prev?.qty || 0) + Math.max(1, Math.floor(Number(item.quantity) || 1)),
            });
          }

          const restorePlan: Array<{
            pid: string;
            name: string;
            qty: number;
            pRef: ReturnType<typeof doc>;
            pSnap: Awaited<ReturnType<typeof tx.get>>;
            deductSnap: Awaited<ReturnType<typeof tx.get>>;
            restoreRef: ReturnType<typeof doc>;
            restoreSnap: Awaited<ReturnType<typeof tx.get>>;
          }> = [];

          for (const [pid, info] of qtyByProduct.entries()) {
            const pRef = doc(db, 'products', pid);
            const pSnap = await tx.get(pRef);
            const deductSnap = await tx.get(
              doc(db, 'stockMovements', `sm-deduct-${order.id}-${pid}`)
            );
            const restoreRef = doc(db, 'stockMovements', `sm-restore-${order.id}-${pid}`);
            const restoreSnap = await tx.get(restoreRef);
            restorePlan.push({
              pid,
              name: info.name,
              qty: info.qty,
              pRef,
              pSnap,
              deductSnap,
              restoreRef,
              restoreSnap,
            });
          }

          let restoredAny = Boolean(liveOrder.stockRestored);
          for (const entry of restorePlan) {
            if (entry.deductSnap.exists() && !entry.restoreSnap.exists() && entry.pSnap.exists()) {
              const liveStock = Math.max(0, Math.floor(Number((entry.pSnap.data() as Product).stock ?? 0)));
              const deductedQty = Math.abs(
                Number((entry.deductSnap.data() as StockMovement).delta ?? entry.qty)
              ) || entry.qty;
              const nextStock = liveStock + deductedQty;
              tx.update(entry.pRef, {
                stock: nextStock,
                updatedAt: serverTimestamp(),
              });
              tx.set(entry.restoreRef, {
                productId: entry.pid,
                productName: entry.name.slice(0, 160),
                movementType: 'order_restoration' as StockMovementType,
                previousStock: liveStock,
                delta: deductedQty,
                newStock: nextStock,
                reason: `Refunded order ${liveOrder.orderNumber}`,
                referenceId: order.id,
                actorUid: user.uid,
                actorLabel: actorLabel.slice(0, 150),
                createdAt: serverTimestamp(),
              });
              restoredAny = true;
            }
          }

          tx.update(orderRef, {
            paymentStatus: 'refunded',
            refundStatus: 'refunded',
            refundedAmount: data.refundedAmountPkr || order.totalAmount,
            status: 'Cancelled',
            ...(restoredAny ? { stockRestored: true } : {}),
            updatedAt: serverTimestamp(),
          });

          if (txSnap.exists()) {
            tx.update(txRef, {
              paymentStatus: 'refunded',
              refundStatus: 'refunded',
              refundedAmount: data.refundedAmountPkr || order.totalAmount,
              refundRef: data.refundId || '',
              updatedAt: serverTimestamp(),
            });
          }
        });

        void logActivity(
          'Issued Gateway Refund',
          `Refunded ${formatPrice(data.refundedAmountPkr || order.totalAmount)} for ${order.orderNumber} (${data.refundId || order.transactionRef})`
        );
        notify(`Refund processed for ${order.orderNumber}.`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Refund failed.';
        notify(msg, 'error');
        throw err;
      }
    },
    [canAccessModule, user, resolvedUserEmail, logActivity, formatPrice, notify]
  );

  const submitReview = useCallback(
    async (productId: string, rating: number, comment: string) => {
      if (!user) {
        notify('Please sign in to submit a review.', 'error');
        return;
      }
      if (userProfile?.isBlocked) {
        notify('Your account is currently restricted from posting reviews.', 'error');
        return;
      }
      const reviewId = `rev-${user.uid.slice(0, 12)}-${Date.now()}`;
      const path = `reviews/${reviewId}`;
      try {
        await setDoc(doc(db, 'reviews', reviewId), {
          productId,
          userId: user.uid,
          authorName: (userProfile?.displayName || user.displayName || 'Customer').slice(0, 100),
          rating: Math.max(1, Math.min(5, Math.round(rating))),
          comment: comment.trim().slice(0, 1000),
          isPublished: true,
          createdAt: serverTimestamp(),
        });
        notify('Thank you — your review is now published.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, userProfile, notify]
  );

  const subscribeNewsletter = useCallback(
    async (email: string): Promise<{ ok: boolean; message: string }> => {
      const cleaned = email.trim().toLowerCase().slice(0, 150);
      if (!cleaned.includes('@') || cleaned.length < 5) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (!user) {
        return {
          ok: false,
          message: 'Please sign in to link newsletter alerts to your account.',
        };
      }
      const subId = `sub-${user.uid}`;
      const path = `subscribers/${subId}`;
      try {
        await setDoc(doc(db, 'subscribers', subId), {
          userId: user.uid,
          email: cleaned,
          createdAt: serverTimestamp(),
        });
        notify('Subscribed to GHANI-ONLINE STORE VIP drops.', 'success');
        return { ok: true, message: 'Subscribed to VIP releases and exclusive offers.' };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, authSnapshot, notify]
  );

  // Admin: Seed Official Storefront Catalog
  const seedOfficialCatalog = useCallback(async () => {
    if (!isSuperAdmin) {
      notify('Only Super Admin can publish the baseline catalog.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      for (const cat of DEFAULT_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          displayOrder: cat.displayOrder,
          isActive: cat.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const br of DEFAULT_BRANDS) {
        batch.set(doc(db, 'brands', br.id), {
          name: br.name,
          category: br.category,
          tagline: br.tagline,
          isFeatured: br.isFeatured,
          isActive: br.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of DEFAULT_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), {
          name: prod.name,
          brand: prod.brand,
          category: prod.category,
          description: prod.description,
          originalPrice: prod.originalPrice,
          discountedPrice: prod.discountedPrice,
          stock: prod.stock,
          images: prod.images,
          specifications: prod.specifications,
          colors: prod.colors,
          storageOptions: prod.storageOptions,
          rating: prod.rating,
          reviewCount: prod.reviewCount,
          featured: prod.featured,
          bestSeller: prod.bestSeller,
          newArrival: prod.newArrival,
          trending: prod.trending,
          specialOffer: prod.specialOffer,
          isActive: prod.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const coupon of DEFAULT_COUPONS) {
        batch.set(doc(db, 'coupons', coupon.code), {
          code: coupon.code,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          minOrderAmount: coupon.minOrderAmount,
          description: coupon.description,
          isActive: coupon.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const camp of DEFAULT_CAMPAIGNS) {
        batch.set(doc(db, 'campaigns', camp.id), {
          title: camp.title,
          subtitle: camp.subtitle,
          badgeText: camp.badgeText,
          imageUrl: camp.imageUrl,
          ctaText: camp.ctaText,
          targetCategory: camp.targetCategory,
          endDate: camp.endDate,
          isActive: camp.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const pg of DEFAULT_CMS_PAGES) {
        batch.set(doc(db, 'pages', pg.id), {
          slug: pg.slug,
          title: pg.title,
          subtitle: pg.subtitle,
          body: pg.body,
          isPublished: pg.isPublished,
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'settings', 'storefront'), {
        ...DEFAULT_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      markCatalogInitialized();
      void logActivity('Catalog Seeded', 'Published official products, categories, brands, campaigns, pages & settings.');
      notify('Official catalog, brands, campaigns, pages & settings published to Firebase.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
    }
  }, [isSuperAdmin, logActivity, notify, markCatalogInitialized]);

  const ensureSeedCatalogMaterialized = useCallback(
    async (excludeProductId?: string) => {
      if (firestoreProducts.length > 0 || catalogInitialized) return;
      const batch = writeBatch(db);
      for (const prod of DEFAULT_PRODUCTS) {
        if (excludeProductId && prod.id === excludeProductId) continue;
        batch.set(doc(db, 'products', prod.id), {
          name: prod.name,
          brand: prod.brand,
          category: prod.category,
          description: prod.description,
          currencyCode: prod.currencyCode || 'PKR',
          originalPrice: prod.originalPrice,
          discountedPrice: prod.discountedPrice,
          stock: Math.max(0, Math.floor(Number(prod.stock) || 0)),
          images: prod.images,
          specifications: prod.specifications,
          colors: prod.colors,
          storageOptions: prod.storageOptions,
          rating: prod.rating,
          reviewCount: prod.reviewCount,
          featured: prod.featured,
          bestSeller: prod.bestSeller,
          newArrival: prod.newArrival,
          trending: prod.trending,
          specialOffer: prod.specialOffer,
          isActive: prod.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      markCatalogInitialized();
    },
    [firestoreProducts.length, catalogInitialized, markCatalogInitialized]
  );

  const migrateProductPricesToPkr = useCallback(
    async (exchangeRate: number, productIds?: string[]) => {
      if (!isSuperAdmin) {
        notify('Only Super Admin can execute currency price migrations.', 'error');
        return;
      }
      const rate = Number(exchangeRate);
      if (!Number.isFinite(rate) || rate < 1 || rate > 10000) {
        notify('Enter a valid conversion rate.', 'error');
        return;
      }
      const targets = productIds
        ? firestoreProducts.filter((p) => productIds.includes(p.id))
        : legacyNonPkrProducts;

      if (targets.length === 0) {
        notify('No products selected for PKR price conversion.', 'info');
        return;
      }

      const batch = writeBatch(db);
      for (const prod of targets.slice(0, 150)) {
        const nextOriginal = Math.round(prod.originalPrice * rate);
        const nextDiscounted = Math.min(nextOriginal, Math.round(prod.discountedPrice * rate));
        const nextPurchase =
          prod.purchasePrice !== undefined ? Math.round(prod.purchasePrice * rate) : undefined;
        batch.update(doc(db, 'products', prod.id), {
          originalPrice: nextOriginal,
          discountedPrice: nextDiscounted,
          ...(nextPurchase !== undefined ? { purchasePrice: nextPurchase } : {}),
          currencyCode: 'PKR',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      void logActivity(
        'Migrated Prices to PKR',
        `Converted ${targets.length} products using rate ${rate}x`
      );
      notify(`Converted ${targets.length} product prices to PKR.`, 'success');
    },
    [isSuperAdmin, firestoreProducts, legacyNonPkrProducts, logActivity, notify]
  );

  const saveProduct = useCallback(
    async (
      input: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'stock'> & {
        id?: string;
        stock?: number;
      },
      options?: {
        preserveExistingStock?: boolean;
        stockReason?: string;
      }
    ) => {
      if (!canAccessModule('products') || !user) {
        notify('You do not have permission to manage products.', 'error');
        return;
      }
      if (firestoreStatus === 'unconfigured' || firestoreStatus === 'offline') {
        const msg =
          firestoreStatus === 'unconfigured'
            ? 'Cloud Firestore is not enabled yet on your Firebase project. Enable Firestore first to save products.'
            : 'Cannot save product while offline. Check your connection and retry.';
        notify(msg, 'error');
        throw new Error(msg);
      }

      const cleanName = (input.name || '').trim().slice(0, 160);
      const cleanBrand = (input.brand || '').trim().slice(0, 60);
      const cleanCategory = (input.category || '').trim().slice(0, 60);
      const cleanDescription = (input.description || '').trim().slice(0, 3000);
      const modelNumber = (input.modelNumber || '').trim().slice(0, 80);

      if (cleanName.length < 2) {
        const msg = 'Product name must be at least 2 characters.';
        notify(msg, 'error');
        throw new Error(msg);
      }
      if (cleanDescription.length < 5) {
        const msg = 'Product description must be at least 5 characters.';
        notify(msg, 'error');
        throw new Error(msg);
      }
      const origPrice = Number(input.originalPrice);
      const discPrice = Number(input.discountedPrice);
      if (!Number.isFinite(origPrice) || origPrice <= 0) {
        const msg = 'Selling price must be greater than 0.';
        notify(msg, 'error');
        throw new Error(msg);
      }
      if (!Number.isFinite(discPrice) || discPrice < 0 || discPrice > origPrice) {
        const msg = 'Discount price must be between 0 and the regular selling price.';
        notify(msg, 'error');
        throw new Error(msg);
      }

      const isEditMode = Boolean(input.id && /^[a-zA-Z0-9_-]+$/.test(input.id));
      const lockKey = isEditMode ? `edit:${input.id}` : `create:${cleanName.toLowerCase()}`;
      if (savingProductLockRef.current.has(lockKey)) {
        return;
      }
      savingProductLockRef.current.add(lockKey);

      try {
        // Duplicate product check on creation
        if (!isEditMode) {
          const duplicate = allProductsForAdmin.find((p) => {
            const sameName = p.name.trim().toLowerCase() === cleanName.toLowerCase();
            const sameModel =
              modelNumber !== '' &&
              (p.modelNumber || '').trim().toLowerCase() === modelNumber.toLowerCase() &&
              p.brand.trim().toLowerCase() === cleanBrand.toLowerCase();
            return sameName || sameModel;
          });
          if (duplicate) {
            const msg = `A product matching "${duplicate.name}" already exists. Edit the existing product instead of creating a duplicate.`;
            notify(msg, 'error');
            throw new Error(msg);
          }
        }

        // Materialize seed catalog cleanly first if editing a seed product before initial publish
        if (isUsingSeedProducts && isEditMode && input.id) {
          const isSeedItem = DEFAULT_PRODUCTS.some((d) => d.id === input.id);
          if (isSeedItem) {
            await ensureSeedCatalogMaterialized();
          }
        }

        const productId = isEditMode
          ? (input.id as string)
          : `${slugifyId(cleanName)}-${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 5)}`;
        const productRef = doc(db, 'products', productId);
        const path = `products/${productId}`;

        const nameUr = (input.nameUr || '').trim().slice(0, 180);
        const nameAr = (input.nameAr || '').trim().slice(0, 180);
        const descriptionUr = (input.descriptionUr || '').trim().slice(0, 3000);
        const descriptionAr = (input.descriptionAr || '').trim().slice(0, 3000);
        const purchasePrice =
          input.purchasePrice !== undefined &&
          input.purchasePrice !== null &&
          Number.isFinite(Number(input.purchasePrice))
            ? Math.max(0, Number(input.purchasePrice))
            : undefined;
        const ramOptions = Array.isArray(input.ramOptions)
          ? input.ramOptions.map((r) => r.trim().slice(0, 40)).filter(Boolean).slice(0, 10)
          : undefined;
        const images = (Array.isArray(input.images) ? input.images : [])
          .map((u) => u.trim().slice(0, 1000))
          .filter(Boolean)
          .slice(0, 8);
        if (images.length === 0) {
          const msg = 'Add at least one product image before saving.';
          notify(msg, 'error');
          throw new Error(msg);
        }

        const actorLabel =
          formatSafeEmail(resolvedUserEmail || user.email, 'Ghani Owner (Protected)') || 'Admin';

        const result = await runTransaction(db, async (tx) => {
          const existingSnap = await tx.get(productRef);
          const exists = existingSnap.exists();
          const existingData = exists ? (existingSnap.data() as Partial<Product>) : null;
          const liveStock = exists ? Math.max(0, Math.floor(Number(existingData?.stock ?? 0))) : 0;

          const hasValidStockInput =
            input.stock !== undefined &&
            input.stock !== null &&
            Number.isFinite(Number(input.stock)) &&
            Number(input.stock) >= 0;

          let nextStock: number;
          if (exists) {
            // Preserve live Firestore stock unless an explicit valid stock change was requested
            if (options?.preserveExistingStock || !hasValidStockInput) {
              nextStock = liveStock;
            } else {
              nextStock = Math.max(0, Math.floor(Number(input.stock)));
            }
          } else {
            if (!hasValidStockInput) {
              throw new Error('Enter a valid starting stock quantity (0 or greater).');
            }
            nextStock = Math.max(0, Math.floor(Number(input.stock)));
          }

          const payload = {
            name: cleanName,
            ...(nameUr ? { nameUr } : {}),
            ...(nameAr ? { nameAr } : {}),
            ...(modelNumber ? { modelNumber } : {}),
            brand: cleanBrand || 'Ghani',
            category: cleanCategory || 'Apple iPhone',
            description: cleanDescription,
            ...(descriptionUr ? { descriptionUr } : {}),
            ...(descriptionAr ? { descriptionAr } : {}),
            currencyCode: input.currencyCode || 'PKR',
            ...(purchasePrice !== undefined ? { purchasePrice } : {}),
            originalPrice: origPrice,
            discountedPrice: discPrice,
            stock: nextStock,
            images,
            specifications: input.specifications || {},
            colors: (input.colors || []).map((c) => c.trim().slice(0, 60)).filter(Boolean).slice(0, 12),
            ...(ramOptions ? { ramOptions } : {}),
            storageOptions: (input.storageOptions || [])
              .map((s) => s.trim().slice(0, 40))
              .filter(Boolean)
              .slice(0, 10),
            rating: Number.isFinite(Number(input.rating))
              ? Number(input.rating)
              : existingData?.rating ?? 4.8,
            reviewCount: Number.isFinite(Number(input.reviewCount))
              ? Number(input.reviewCount)
              : existingData?.reviewCount ?? 0,
            featured: Boolean(input.featured),
            bestSeller: Boolean(input.bestSeller),
            newArrival: Boolean(input.newArrival),
            trending: Boolean(input.trending),
            specialOffer: Boolean(input.specialOffer),
            isActive: Boolean(input.isActive),
            createdAt: exists && existingData?.createdAt ? existingData.createdAt : serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          tx.set(productRef, payload);

          if (!exists && nextStock > 0) {
            const moveId = `sm-init-${productId}-${Date.now().toString(36)}`;
            tx.set(doc(db, 'stockMovements', moveId), {
              productId,
              productName: cleanName,
              movementType: 'initial_stock' as StockMovementType,
              previousStock: 0,
              delta: nextStock,
              newStock: nextStock,
              reason: 'Initial stock on product creation',
              actorUid: user.uid,
              actorLabel: actorLabel.slice(0, 150),
              createdAt: serverTimestamp(),
            });
          } else if (exists && nextStock !== liveStock) {
            const moveId = `sm-edit-${productId}-${Date.now().toString(36)}`;
            tx.set(doc(db, 'stockMovements', moveId), {
              productId,
              productName: cleanName,
              movementType: 'manual_edit' as StockMovementType,
              previousStock: liveStock,
              delta: nextStock - liveStock,
              newStock: nextStock,
              reason: (options?.stockReason || 'Updated stock in Product Editor').slice(0, 300),
              actorUid: user.uid,
              actorLabel: actorLabel.slice(0, 150),
              createdAt: serverTimestamp(),
            });
          }

          return { exists, nextStock, liveStock, discPrice };
        });

        markCatalogInitialized();
        void logActivity(
          result.exists ? 'Updated Product' : 'Created Product',
          `${cleanName} (${formatPrice(result.discPrice)}, stock: ${result.nextStock})`
        );
        notify(
          result.exists
            ? `Product "${cleanName}" updated (stock preserved: ${result.nextStock}).`
            : `Product "${cleanName}" created and published.`,
          'success'
        );
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Unable to save product. Please try again.';
        if (!msg.startsWith('{"error":')) {
          notify(msg, 'error');
        }
        handleFirestoreError(error, OperationType.WRITE, `products/${input.id || 'new'}`);
      } finally {
        savingProductLockRef.current.delete(lockKey);
      }
    },
    [
      canAccessModule,
      user,
      resolvedUserEmail,
      firestoreStatus,
      allProductsForAdmin,
      isUsingSeedProducts,
      ensureSeedCatalogMaterialized,
      markCatalogInitialized,
      logActivity,
      formatPrice,
      notify,
    ]
  );

  const updateProductPartial = useCallback(
    async (
      productId: string,
      updates: Partial<
        Pick<
          Product,
          | 'featured'
          | 'bestSeller'
          | 'newArrival'
          | 'trending'
          | 'specialOffer'
          | 'isActive'
          | 'discountedPrice'
        >
      >,
      actionLabel = 'Updated Product'
    ) => {
      if (!canAccessModule('products') || !user) return;
      if (stockMutationLockRef.current.has(`partial:${productId}`)) return;
      stockMutationLockRef.current.add(`partial:${productId}`);
      const path = `products/${productId}`;
      try {
        if (isUsingSeedProducts && DEFAULT_PRODUCTS.some((d) => d.id === productId)) {
          await ensureSeedCatalogMaterialized();
        }
        const safeUpdates: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (updates.featured !== undefined) safeUpdates.featured = Boolean(updates.featured);
        if (updates.bestSeller !== undefined) safeUpdates.bestSeller = Boolean(updates.bestSeller);
        if (updates.newArrival !== undefined) safeUpdates.newArrival = Boolean(updates.newArrival);
        if (updates.trending !== undefined) safeUpdates.trending = Boolean(updates.trending);
        if (updates.specialOffer !== undefined) safeUpdates.specialOffer = Boolean(updates.specialOffer);
        if (updates.isActive !== undefined) safeUpdates.isActive = Boolean(updates.isActive);
        if (
          updates.discountedPrice !== undefined &&
          Number.isFinite(Number(updates.discountedPrice)) &&
          Number(updates.discountedPrice) >= 0
        ) {
          safeUpdates.discountedPrice = Number(updates.discountedPrice);
        }
        await updateDoc(doc(db, 'products', productId), safeUpdates);
        markCatalogInitialized();
        void logActivity(actionLabel, `Product ${productId} flags/offer updated (stock untouched)`);
        notify('Product updated (stock preserved).', 'success');
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to update product.';
        notify(msg, 'error');
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        stockMutationLockRef.current.delete(`partial:${productId}`);
      }
    },
    [
      canAccessModule,
      user,
      isUsingSeedProducts,
      ensureSeedCatalogMaterialized,
      markCatalogInitialized,
      logActivity,
      notify,
    ]
  );

  const adjustProductStock = useCallback(
    async (
      productId: string,
      params: { mode: 'set' | 'delta'; value: number; reason?: string }
    ): Promise<number> => {
      if (!canAccessModule('products') || !user) {
        throw new Error('Permission denied.');
      }
      if (!Number.isFinite(Number(params.value))) {
        const msg = 'Enter a valid numeric stock quantity.';
        notify(msg, 'error');
        throw new Error(msg);
      }
      if (stockMutationLockRef.current.has(`stock:${productId}`)) {
        return 0;
      }
      stockMutationLockRef.current.add(`stock:${productId}`);
      const path = `products/${productId}`;
      try {
        if (isUsingSeedProducts && DEFAULT_PRODUCTS.some((d) => d.id === productId)) {
          await ensureSeedCatalogMaterialized();
        }
        const actorLabel =
          formatSafeEmail(resolvedUserEmail || user.email, 'Ghani Owner (Protected)') || 'Admin';

        const outcome = await runTransaction(db, async (tx) => {
          const pRef = doc(db, 'products', productId);
          const pSnap = await tx.get(pRef);
          if (!pSnap.exists()) {
            throw new Error('Product no longer exists in database.');
          }
          const pData = pSnap.data() as Product;
          const prevStock = Math.max(0, Math.floor(Number(pData.stock ?? 0)));
          const nextStock =
            params.mode === 'delta'
              ? Math.max(0, prevStock + Math.trunc(Number(params.value)))
              : Math.max(0, Math.floor(Number(params.value)));

          if (nextStock === prevStock) {
            return { changed: false, prevStock, nextStock, name: pData.name };
          }

          tx.update(pRef, {
            stock: nextStock,
            updatedAt: serverTimestamp(),
          });

          const moveId = `sm-adj-${productId}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
          tx.set(doc(db, 'stockMovements', moveId), {
            productId,
            productName: (pData.name || productId).slice(0, 160),
            movementType: 'manual_adjustment' as StockMovementType,
            previousStock: prevStock,
            delta: nextStock - prevStock,
            newStock: nextStock,
            reason: (params.reason || 'Manual inventory stock update').slice(0, 300),
            actorUid: user.uid,
            actorLabel: actorLabel.slice(0, 150),
            createdAt: serverTimestamp(),
          });

          return { changed: true, prevStock, nextStock, name: pData.name };
        });

        if (outcome.changed) {
          markCatalogInitialized();
          void logActivity(
            'Adjusted Inventory Stock',
            `${outcome.name}: ${outcome.prevStock} -> ${outcome.nextStock}`
          );
          notify(
            `Stock for "${outcome.name}" updated: ${outcome.prevStock} -> ${outcome.nextStock}.`,
            'success'
          );
        }
        return outcome.nextStock;
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Stock adjustment failed.';
        notify(msg, 'error');
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        stockMutationLockRef.current.delete(`stock:${productId}`);
      }
    },
    [
      canAccessModule,
      user,
      resolvedUserEmail,
      isUsingSeedProducts,
      ensureSeedCatalogMaterialized,
      markCatalogInitialized,
      logActivity,
      notify,
    ]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!canAccessModule('products') || !user) return;
      if (deletingProductLockRef.current.has(productId)) return;
      deletingProductLockRef.current.add(productId);
      const path = `products/${productId}`;
      try {
        if (isUsingSeedProducts && DEFAULT_PRODUCTS.some((d) => d.id === productId)) {
          const targetSeed = DEFAULT_PRODUCTS.find((d) => d.id === productId);
          await ensureSeedCatalogMaterialized(productId);
          const actorLabel =
            formatSafeEmail(resolvedUserEmail || user.email, 'Ghani Owner (Protected)') || 'Admin';
          if (targetSeed) {
            await setDoc(
              doc(
                db,
                'stockMovements',
                `sm-del-${productId}-${Date.now().toString(36)}`
              ),
              {
                productId,
                productName: targetSeed.name.slice(0, 160),
                movementType: 'product_deleted' as StockMovementType,
                previousStock: Math.max(0, Math.floor(Number(targetSeed.stock ?? 0))),
                delta: 0,
                newStock: 0,
                reason: 'Product deleted from catalog (other products untouched)',
                actorUid: user.uid,
                actorLabel: actorLabel.slice(0, 150),
                createdAt: serverTimestamp(),
              }
            );
          }
          if (selectedProduct?.id === productId) setSelectedProduct(null);
          void logActivity('Deleted Product', `Removed product ${productId}`);
          notify('Selected product deleted. All other products and stock are untouched.', 'info');
          return;
        }

        const actorLabel =
          formatSafeEmail(resolvedUserEmail || user.email, 'Ghani Owner (Protected)') || 'Admin';

        const deletedInfo = await runTransaction(db, async (tx) => {
          const pRef = doc(db, 'products', productId);
          const pSnap = await tx.get(pRef);
          if (!pSnap.exists()) {
            throw new Error('This product has already been deleted.');
          }
          const pData = pSnap.data() as Product;
          const finalStock = Math.max(0, Math.floor(Number(pData.stock ?? 0)));
          tx.delete(pRef);

          const moveId = `sm-del-${productId}-${Date.now().toString(36)}`;
          tx.set(doc(db, 'stockMovements', moveId), {
            productId,
            productName: (pData.name || productId).slice(0, 160),
            movementType: 'product_deleted' as StockMovementType,
            previousStock: finalStock,
            delta: 0,
            newStock: 0,
            reason: 'Product deleted from catalog (other products untouched)',
            actorUid: user.uid,
            actorLabel: actorLabel.slice(0, 150),
            createdAt: serverTimestamp(),
          });

          return { name: pData.name || productId, finalStock };
        });

        markCatalogInitialized();
        if (selectedProduct?.id === productId) {
          setSelectedProduct(null);
        }
        void logActivity(
          'Deleted Product',
          `Removed "${deletedInfo.name}" (${productId}, last stock: ${deletedInfo.finalStock})`
        );
        notify(`"${deletedInfo.name}" removed from catalog.`, 'info');
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to delete product.';
        notify(msg, 'error');
        handleFirestoreError(error, OperationType.DELETE, path);
      } finally {
        deletingProductLockRef.current.delete(productId);
      }
    },
    [
      canAccessModule,
      user,
      resolvedUserEmail,
      isUsingSeedProducts,
      ensureSeedCatalogMaterialized,
      markCatalogInitialized,
      selectedProduct?.id,
      logActivity,
      notify,
    ]
  );

  const uploadProductImage = useCallback(
    async (file: File, folder: string): Promise<string> => {
      if (!file.type.startsWith('image/')) {
        throw new Error('Only image files can be uploaded.');
      }
      if (file.size > 15 * 1024 * 1024) {
        throw new Error('Image size must be 15 MB or smaller.');
      }
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', 'ghani_store');
        formData.append('folder', 'ghani_online_shop');

        const res = await fetch('https://api.cloudinary.com/v1_1/jvvi2ios/image/upload', {
          method: 'POST',
          body: formData,
        });
        const data = (await res.json()) as { secure_url?: string; error?: { message?: string } };
        if (res.ok && data.secure_url) {
          return data.secure_url;
        }
        throw new Error(data.error?.message || 'Cloudinary upload failed.');
      } catch (err) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const normalizedFolder = (folder || 'uploads').replace(/[^a-zA-Z0-9/_-]/g, '');
        const storagePath = `products/${normalizedFolder}/${Date.now()}_${safeName}`;
        const storageRef = ref(storage, storagePath);
        const snap = await uploadBytes(storageRef, file, {
          contentType: file.type || 'image/jpeg',
        });
        return await getDownloadURL(snap.ref);
      }
    },
    []
  );

  const saveCategory = useCallback(
    async (input: Omit<Category, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!canAccessModule('categories')) return;
      const slug = slugifyId(input.slug || input.name);
      const categoryId = input.id && /^[a-zA-Z0-9_-]+$/.test(input.id) ? input.id : slug;
      const path = `categories/${categoryId}`;
      try {
        const existingSnap = await getDoc(doc(db, 'categories', categoryId));
        await setDoc(doc(db, 'categories', categoryId), {
          name: input.name.trim().slice(0, 60),
          slug,
          description: input.description.trim().slice(0, 300),
          displayOrder: Number(input.displayOrder) || 1,
          isActive: Boolean(input.isActive),
          createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        void logActivity('Saved Category', `${input.name} (order ${input.displayOrder})`);
        notify('Category saved.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      if (!canAccessModule('categories')) return;
      try {
        await deleteDoc(doc(db, 'categories', categoryId));
        void logActivity('Deleted Category', `Removed category ${categoryId}`);
        notify('Category deleted.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const saveBrand = useCallback(
    async (input: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!canAccessModule('products')) return;
      const brandId = input.id && /^[a-zA-Z0-9_-]+$/.test(input.id) ? input.id : slugifyId(input.name);
      const path = `brands/${brandId}`;
      try {
        const existingSnap = await getDoc(doc(db, 'brands', brandId));
        await setDoc(doc(db, 'brands', brandId), {
          name: input.name.trim().slice(0, 60),
          category: (input.category || input.name).trim().slice(0, 60),
          tagline: input.tagline.trim().slice(0, 120),
          isFeatured: Boolean(input.isFeatured),
          isActive: Boolean(input.isActive),
          createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        void logActivity('Saved Brand', `${input.name}`);
        notify('Brand saved.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const deleteBrand = useCallback(
    async (brandId: string) => {
      if (!canAccessModule('products')) return;
      try {
        await deleteDoc(doc(db, 'brands', brandId));
        void logActivity('Deleted Brand', `Removed brand ${brandId}`);
        notify('Brand deleted.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `brands/${brandId}`);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const applyOrderStatusTransitionTransaction = useCallback(
    async (
      orderId: string,
      nextStatus: OrderStatus,
      extraOrderFields?: Record<string, unknown>
    ): Promise<Order> => {
      if (!user) throw new Error('Authentication required.');
      const actorLabel =
        formatSafeEmail(resolvedUserEmail || user.email, 'Ghani Owner (Protected)') || 'Admin';
      const activeStatuses: OrderStatus[] = ['Confirmed', 'Processing', 'Shipped', 'Delivered'];
      const shouldDeduct = activeStatuses.includes(nextStatus);
      const shouldRestore = nextStatus === 'Cancelled';

      return await runTransaction(db, async (tx) => {
        const orderRef = doc(db, 'orders', orderId);
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) {
          throw new Error('Order record not found.');
        }
        const liveOrder = { id: orderSnap.id, ...(orderSnap.data() as Omit<Order, 'id'>) };
        const qtyByProduct = new Map<string, { name: string; qty: number }>();
        for (const item of liveOrder.items || []) {
          const prev = qtyByProduct.get(item.productId);
          qtyByProduct.set(item.productId, {
            name: item.name,
            qty: (prev?.qty || 0) + Math.max(1, Math.floor(Number(item.quantity) || 1)),
          });
        }

        const itemPlans: Array<{
          pid: string;
          name: string;
          qty: number;
          pRef: ReturnType<typeof doc>;
          pSnap: Awaited<ReturnType<typeof tx.get>>;
          deductRef: ReturnType<typeof doc>;
          deductSnap: Awaited<ReturnType<typeof tx.get>>;
          restoreRef: ReturnType<typeof doc>;
          restoreSnap: Awaited<ReturnType<typeof tx.get>>;
        }> = [];

        for (const [pid, info] of qtyByProduct.entries()) {
          const pRef = doc(db, 'products', pid);
          const pSnap = await tx.get(pRef);
          const deductRef = doc(db, 'stockMovements', `sm-deduct-${orderId}-${pid}`);
          const deductSnap = await tx.get(deductRef);
          const restoreRef = doc(db, 'stockMovements', `sm-restore-${orderId}-${pid}`);
          const restoreSnap = await tx.get(restoreRef);
          itemPlans.push({
            pid,
            name: info.name,
            qty: info.qty,
            pRef,
            pSnap,
            deductRef,
            deductSnap,
            restoreRef,
            restoreSnap,
          });
        }

        let stockDeductedFlag = Boolean(liveOrder.stockDeducted);
        let stockRestoredFlag = Boolean(liveOrder.stockRestored);

        if (shouldDeduct && stockDeductedFlag && stockRestoredFlag) {
          throw new Error(
            'This cancelled order already restored inventory stock. Create a new order to deduct stock again.'
          );
        }

        if (shouldDeduct && !stockDeductedFlag) {
          for (const entry of itemPlans) {
            if (!entry.deductSnap.exists() && entry.pSnap.exists()) {
              const liveStock = Math.max(0, Math.floor(Number((entry.pSnap.data() as Product).stock ?? 0)));
              const nextStock = Math.max(0, liveStock - entry.qty);
              tx.update(entry.pRef, {
                stock: nextStock,
                updatedAt: serverTimestamp(),
              });
              tx.set(entry.deductRef, {
                productId: entry.pid,
                productName: entry.name.slice(0, 160),
                movementType: 'order_deduction' as StockMovementType,
                previousStock: liveStock,
                delta: nextStock - liveStock,
                newStock: nextStock,
                reason: `Order ${liveOrder.orderNumber} -> ${nextStatus}`,
                referenceId: orderId,
                actorUid: user.uid,
                actorLabel: actorLabel.slice(0, 150),
                createdAt: serverTimestamp(),
              });
            }
          }
          stockDeductedFlag = true;
          stockRestoredFlag = false;
        } else if (shouldRestore && stockDeductedFlag && !stockRestoredFlag) {
          for (const entry of itemPlans) {
            if (entry.deductSnap.exists() && !entry.restoreSnap.exists() && entry.pSnap.exists()) {
              const liveStock = Math.max(0, Math.floor(Number((entry.pSnap.data() as Product).stock ?? 0)));
              const deductedQty =
                Math.abs(Number((entry.deductSnap.data() as StockMovement).delta ?? entry.qty)) ||
                entry.qty;
              const nextStock = liveStock + deductedQty;
              tx.update(entry.pRef, {
                stock: nextStock,
                updatedAt: serverTimestamp(),
              });
              tx.set(entry.restoreRef, {
                productId: entry.pid,
                productName: entry.name.slice(0, 160),
                movementType: 'order_restoration' as StockMovementType,
                previousStock: liveStock,
                delta: deductedQty,
                newStock: nextStock,
                reason: `Order ${liveOrder.orderNumber} cancelled`,
                referenceId: orderId,
                actorUid: user.uid,
                actorLabel: actorLabel.slice(0, 150),
                createdAt: serverTimestamp(),
              });
            }
          }
          stockRestoredFlag = true;
        }

        tx.update(orderRef, {
          ...(extraOrderFields || {}),
          status: nextStatus,
          stockDeducted: stockDeductedFlag,
          stockRestored: stockRestoredFlag,
          updatedAt: serverTimestamp(),
        });

        return liveOrder;
      });
    },
    [user, resolvedUserEmail]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (!canAccessModule('orders')) return;
      const path = `orders/${orderId}`;
      try {
        const updatedOrder = await applyOrderStatusTransitionTransaction(orderId, status);
        void logActivity('Order Status Updated', `${updatedOrder.orderNumber || orderId} -> ${status}`);
        notify(`Order updated to "${status}".`, 'success');
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to update order status.';
        notify(msg, 'error');
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [canAccessModule, applyOrderStatusTransitionTransaction, logActivity, notify]
  );

  const editOrderDetails = useCallback(
    async (
      orderId: string,
      updates: {
        customerName: string;
        customerPhone: string;
        customerEmail: string;
        country: string;
        city: string;
        address: string;
        orderNotes: string;
        deliveryCharge: number;
        discountAmount: number;
        status: OrderStatus;
      }
    ) => {
      if (!canAccessModule('orders')) return;
      const existing = orders.find((o) => o.id === orderId);
      if (!existing) return;
      const nextDelivery = Math.max(0, Number(updates.deliveryCharge) || 0);
      const nextDiscount = Math.max(0, Number(updates.discountAmount) || 0);
      const nextTotal = Math.max(0, existing.subtotal - nextDiscount + nextDelivery);

      const path = `orders/${orderId}`;
      try {
        await applyOrderStatusTransitionTransaction(orderId, updates.status, {
          customerName: updates.customerName.trim().slice(0, 120),
          customerPhone: updates.customerPhone.trim().slice(0, 30),
          customerEmail: updates.customerEmail.trim().slice(0, 150),
          country: updates.country.trim().slice(0, 80),
          city: updates.city.trim().slice(0, 80),
          address: updates.address.trim().slice(0, 350),
          orderNotes: updates.orderNotes.trim().slice(0, 500),
          deliveryCharge: nextDelivery,
          discountAmount: nextDiscount,
          totalAmount: nextTotal,
        });
        void logActivity('Edited Order', `Modified details for ${existing.orderNumber} (${updates.status})`);
        notify(`Order ${existing.orderNumber} updated.`, 'success');
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to save order changes.';
        notify(msg, 'error');
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [canAccessModule, orders, applyOrderStatusTransitionTransaction, logActivity, notify]
  );

  const deleteOrder = useCallback(
    async (orderId: string) => {
      if (!isSuperAdmin) {
        notify('Only Super Admin can permanently delete orders.', 'error');
        return;
      }
      try {
        await deleteDoc(doc(db, 'orders', orderId));
        void logActivity('Deleted Order', `Permanently removed order ${orderId}`);
        notify('Order deleted.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
      }
    },
    [isSuperAdmin, logActivity, notify]
  );

  const updateCustomerByAdmin = useCallback(
    async (
      uid: string,
      updates: {
        displayName: string;
        phone: string;
        country: string;
        city: string;
        address: string;
        isBlocked: boolean;
      }
    ) => {
      if (!canAccessModule('customers')) return;
      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          displayName: updates.displayName.trim().slice(0, 100),
          phone: updates.phone.trim().slice(0, 30),
          country: updates.country.trim().slice(0, 80),
          city: updates.city.trim().slice(0, 80),
          address: updates.address.trim().slice(0, 350),
          isBlocked: Boolean(updates.isBlocked),
          updatedAt: serverTimestamp(),
        });
        void logActivity(
          updates.isBlocked ? 'Blocked Customer' : 'Updated Customer',
          `Customer ${updates.displayName} (${uid}) · blocked=${updates.isBlocked}`
        );
        notify('Customer account updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const saveCoupon = useCallback(
    async (input: Omit<Coupon, 'createdAt' | 'updatedAt'>) => {
      if (!canAccessModule('coupons')) return;
      const code = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);
      const path = `coupons/${code}`;
      try {
        const existingSnap = await getDoc(doc(db, 'coupons', code));
        await setDoc(doc(db, 'coupons', code), {
          code,
          discountType: input.discountType,
          discountValue: Number(input.discountValue),
          minOrderAmount: Math.max(0, Number(input.minOrderAmount)),
          description: input.description.trim().slice(0, 200),
          isActive: Boolean(input.isActive),
          createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        void logActivity('Saved Coupon', `${code} (${input.discountType} ${input.discountValue})`);
        notify(`Coupon ${code} saved.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      if (!canAccessModule('coupons')) return;
      try {
        await deleteDoc(doc(db, 'coupons', couponId));
        void logActivity('Deleted Coupon', `Removed coupon ${couponId}`);
        notify('Coupon deleted.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `coupons/${couponId}`);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const saveCampaign = useCallback(
    async (input: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!canAccessModule('offers')) return;
      const campaignId = input.id && /^[a-zA-Z0-9_-]+$/.test(input.id)
        ? input.id
        : `${slugifyId(input.title)}-${Math.random().toString(36).slice(2, 5)}`;
      const path = `campaigns/${campaignId}`;
      try {
        const existingSnap = await getDoc(doc(db, 'campaigns', campaignId));
        await setDoc(doc(db, 'campaigns', campaignId), {
          title: input.title.trim().slice(0, 140),
          subtitle: input.subtitle.trim().slice(0, 300),
          badgeText: input.badgeText.trim().slice(0, 60),
          imageUrl: input.imageUrl.trim().slice(0, 1000),
          ctaText: (input.ctaText || 'Shop Offer').trim().slice(0, 40),
          targetCategory: (input.targetCategory || 'All').trim().slice(0, 60),
          endDate: (input.endDate || '2026-12-31').trim().slice(0, 40),
          isActive: Boolean(input.isActive),
          createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        void logActivity('Saved Campaign', `${input.title}`);
        notify('Promotional campaign saved.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const deleteCampaign = useCallback(
    async (campaignId: string) => {
      if (!canAccessModule('offers')) return;
      try {
        await deleteDoc(doc(db, 'campaigns', campaignId));
        void logActivity('Deleted Campaign', `Removed campaign ${campaignId}`);
        notify('Campaign deleted.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `campaigns/${campaignId}`);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const saveCmsPage = useCallback(
    async (input: Omit<CmsPage, 'updatedAt'>) => {
      if (!isSuperAdmin) {
        notify('Only Super Admin can edit storefront CMS pages.', 'error');
        return;
      }
      const pageId = slugifyId(input.slug || input.id);
      const path = `pages/${pageId}`;
      try {
        await setDoc(doc(db, 'pages', pageId), {
          slug: pageId,
          title: input.title.trim().slice(0, 160),
          subtitle: input.subtitle.trim().slice(0, 300),
          body: input.body.trim().slice(0, 10000),
          isPublished: Boolean(input.isPublished),
          updatedAt: serverTimestamp(),
        });
        void logActivity('Updated CMS Page', `Saved /${pageId} ("${input.title}")`);
        notify(`"${input.title}" page updated.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [isSuperAdmin, logActivity, notify]
  );

  const saveSettings = useCallback(
    async (input: Omit<StoreSettings, 'updatedAt'>) => {
      if (!isSuperAdmin) {
        notify('Only Super Admin can modify global storefront settings.', 'error');
        return;
      }
      const wa = input.whatsappNumber.trim().slice(0, 30);
      const safeWa = wa.length >= 5 ? wa : '971501234567';
      try {
        await setDoc(doc(db, 'settings', 'storefront'), {
          whatsappNumber: safeWa,
          standardDeliveryFee: Math.max(0, Number(input.standardDeliveryFee) || 0),
          freeDeliveryThreshold: Math.max(0, Number(input.freeDeliveryThreshold) || 0),
          bankAccountDetails: (input.bankAccountDetails || '').trim().slice(0, 500),
          announcementText: (input.announcementText || '').trim().slice(0, 160),
          currencySymbol: (input.currencySymbol || 'Rs. ').trim().slice(0, 8) || 'Rs. ',
          currencyCode: (input.currencyCode || 'PKR').trim().slice(0, 8) || 'PKR',
          storeName: (input.storeName || 'GHANI-ONLINE STORE').trim().slice(0, 80),
          logoUrl: resolveSafeLogoUrl(input.logoUrl).slice(0, 1000),
          primaryColor: (input.primaryColor || '#09090B').trim().slice(0, 20),
          accentColor: (input.accentColor || '#DC2626').trim().slice(0, 20),
          backgroundColor: (input.backgroundColor || '#FFFFFF').trim().slice(0, 20),
          fontFamily: (input.fontFamily || 'luxury').trim().slice(0, 60),
          navConfig: input.navConfig || DEFAULT_SETTINGS.navConfig,
          heroEyebrow: (input.heroEyebrow || '').trim().slice(0, 80),
          heroTitle: (input.heroTitle || '').trim().slice(0, 160),
          heroSubtitle: (input.heroSubtitle || '').trim().slice(0, 400),
          heroImage: (input.heroImage || '').trim().slice(0, 1000),
          heroSlides: (input.heroSlides || DEFAULT_SETTINGS.heroSlides || []).slice(0, 6),
          sectionTitles: input.sectionTitles || DEFAULT_SETTINGS.sectionTitles,
          sectionVisibility: input.sectionVisibility || DEFAULT_SETTINGS.sectionVisibility,
          footerTagline: (input.footerTagline || '').trim().slice(0, 300),
          footerCopyright: (input.footerCopyright || '').trim().slice(0, 200),
          contactPhone: (input.contactPhone || '').trim().slice(0, 40),
          contactEmail: (input.contactEmail || '').trim().slice(0, 150),
          storeAddress: (input.storeAddress || '').trim().slice(0, 250),
          whatsappEnabled: input.whatsappEnabled !== undefined ? Boolean(input.whatsappEnabled) : true,
          whatsappMessage: (input.whatsappMessage || DEFAULT_SETTINGS.whatsappMessage || '').trim().slice(0, 300),
          socialLinks: input.socialLinks || DEFAULT_SETTINGS.socialLinks,
          paymentConfig: input.paymentConfig || DEFAULT_SETTINGS.paymentConfig,
          deliveryAreas: (input.deliveryAreas || DEFAULT_SETTINGS.deliveryAreas || []).slice(0, 25),
          estimatedDeliveryTime: (input.estimatedDeliveryTime || '').trim().slice(0, 80),
          maintenanceMode: Boolean(input.maintenanceMode),
          maintenanceMessage: (input.maintenanceMessage || '').trim().slice(0, 400),
          updatedAt: serverTimestamp(),
        });
        void logActivity('Saved Store Settings', `Updated storefront configuration (maintenance=${Boolean(input.maintenanceMode)})`);
        notify('Storefront configuration saved and live.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/storefront');
      }
    },
    [isSuperAdmin, logActivity, notify]
  );

  const saveAdminRole = useCallback(
    async (record: {
      uid: string;
      email: string;
      displayName?: string;
      role: AdminRole;
      permissions: AdminPermission[];
      isActive: boolean;
    }) => {
      if (!isSuperAdmin) {
        notify('Only Super Admin can assign admin roles.', 'error');
        return;
      }
      const path = `admins/${record.uid}`;
      try {
        const existingSnap = await getDoc(doc(db, 'admins', record.uid));
        const safeLabel = formatSafeEmail(record.email, 'Ghani Owner');
        await setDoc(doc(db, 'admins', record.uid), {
          uid: record.uid,
          email: record.email.trim().toLowerCase().slice(0, 150),
          displayName: (record.displayName || '').trim().slice(0, 100),
          role: record.role,
          permissions: record.role === 'staff' ? record.permissions : ['products', 'orders', 'customers', 'marketing'],
          isActive: Boolean(record.isActive),
          createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        void logActivity('Updated Admin Role', `${safeLabel} -> ${record.role} (active=${record.isActive})`);
        notify(`Saved ${record.role.replace('_', ' ')} role for ${safeLabel}.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [isSuperAdmin, logActivity, notify]
  );

  const grantAdminAccess = useCallback(
    async (
      uid: string,
      email: string,
      role: AdminRole = 'manager',
      permissions: AdminPermission[] = ['products', 'orders', 'customers', 'marketing'],
      displayName = ''
    ) => {
      await saveAdminRole({ uid, email, displayName, role, permissions, isActive: true });
    },
    [saveAdminRole]
  );

  const revokeAdminAccess = useCallback(
    async (uid: string) => {
      if (!isSuperAdmin) return;
      try {
        await deleteDoc(doc(db, 'admins', uid));
        void logActivity('Revoked Admin', `Removed admin access for ${uid}`);
        notify('Admin access revoked.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
      }
    },
    [isSuperAdmin, logActivity, notify]
  );

  const inviteAdminByEmail = useCallback(
    async (invite: {
      email: string;
      displayName: string;
      role: AdminRole;
      permissions: AdminPermission[];
    }) => {
      if (!isSuperAdmin) return;
      const emailLower = invite.email.trim().toLowerCase().slice(0, 150);
      const inviteId = `inv-${slugifyId(emailLower)}`;
      const path = `adminInvites/${inviteId}`;
      try {
        await setDoc(doc(db, 'adminInvites', inviteId), {
          email: emailLower,
          displayName: invite.displayName.trim().slice(0, 100),
          role: invite.role,
          permissions: invite.role === 'staff' ? invite.permissions : ['products', 'orders', 'customers', 'marketing'],
          isActive: true,
          createdAt: serverTimestamp(),
        });
        void logActivity('Invited Admin', `Created invite for ${emailLower} as ${invite.role}`);
        notify(`Admin invite created for ${emailLower}. They will receive ${invite.role} access upon Google sign-in.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [isSuperAdmin, logActivity, notify]
  );

  const revokeAdminInvite = useCallback(
    async (inviteId: string) => {
      if (!isSuperAdmin) return;
      try {
        await deleteDoc(doc(db, 'adminInvites', inviteId));
        void logActivity('Revoked Admin Invite', `Deleted invite ${inviteId}`);
        notify('Admin invite removed.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `adminInvites/${inviteId}`);
      }
    },
    [isSuperAdmin, logActivity, notify]
  );

  const deleteReview = useCallback(
    async (reviewId: string) => {
      if (!isSuperAdmin && adminRole !== 'manager') return;
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
        void logActivity('Deleted Review', `Removed review ${reviewId}`);
        notify('Review removed.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
      }
    },
    [isSuperAdmin, adminRole, logActivity, notify]
  );

  const updateAdminProfileName = useCallback(
    async (displayName: string) => {
      if (!user) return;
      await updateProfile(user, { displayName: displayName.trim().slice(0, 100) });
      if (selfAdminDoc) {
        await updateDoc(doc(db, 'admins', user.uid), {
          displayName: displayName.trim().slice(0, 100),
          updatedAt: serverTimestamp(),
        });
      }
      void logActivity('Updated Admin Profile', `Changed display name to ${displayName}`);
      notify('Admin display name updated.', 'success');
    },
    [user, selfAdminDoc, logActivity, notify]
  );

  const sendAdminPasswordReset = useCallback(async () => {
    if (!user?.email) return;
    try {
      await sendPasswordResetEmail(auth, user.email);
      const safeTarget = isOwnerAccountEmail(user.email)
        ? 'your authorized owner account'
        : user.email;
      void logActivity('Password Reset Email Sent', `Triggered Firebase password reset for ${safeTarget}`);
      notify(`Security link dispatched to ${safeTarget}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset email.';
      notify(msg, 'error');
    }
  }, [user, logActivity, notify]);

  const exportBackupJson = useCallback((): string => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      storeName: settings.storeName || 'GHANI-ONLINE STORE',
      settings,
      products: allProductsForAdmin,
      categories: allCategoriesForAdmin,
      brands: allBrandsForAdmin,
      coupons,
      campaigns: allCampaignsForAdmin,
      pages: cmsPages,
    };
    void logActivity('Exported Store Backup', `Downloaded JSON backup (${allProductsForAdmin.length} products)`);
    return JSON.stringify(snapshot, null, 2);
  }, [
    settings,
    allProductsForAdmin,
    allCategoriesForAdmin,
    allBrandsForAdmin,
    coupons,
    allCampaignsForAdmin,
    cmsPages,
    logActivity,
  ]);

  const restoreBackupJson = useCallback(
    async (jsonText: string) => {
      if (!isSuperAdmin) {
        notify('Only Super Admin can restore store backups.', 'error');
        return;
      }
      const parsed = JSON.parse(jsonText) as {
        settings?: Partial<StoreSettings>;
        products?: Product[];
        categories?: Category[];
        brands?: Brand[];
        coupons?: Coupon[];
        campaigns?: Campaign[];
        pages?: CmsPage[];
      };

      const batch = writeBatch(db);
      if (parsed.settings) {
        const merged = mergeSettingsWithDefaults(parsed.settings);
        const { updatedAt: _omit, ...rest } = merged;
        batch.set(doc(db, 'settings', 'storefront'), {
          ...rest,
          updatedAt: serverTimestamp(),
        });
      }
      for (const cat of (parsed.categories || []).slice(0, 60)) {
        if (!cat.id || !cat.name) continue;
        batch.set(doc(db, 'categories', slugifyId(cat.id)), {
          name: cat.name.slice(0, 60),
          slug: slugifyId(cat.slug || cat.name),
          description: (cat.description || '').slice(0, 300),
          displayOrder: Number(cat.displayOrder) || 1,
          isActive: Boolean(cat.isActive),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const br of (parsed.brands || []).slice(0, 60)) {
        if (!br.id || !br.name) continue;
        batch.set(doc(db, 'brands', slugifyId(br.id)), {
          name: br.name.slice(0, 60),
          category: (br.category || br.name).slice(0, 60),
          tagline: (br.tagline || '').slice(0, 120),
          isFeatured: Boolean(br.isFeatured),
          isActive: Boolean(br.isActive),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of (parsed.products || []).slice(0, 150)) {
        if (!prod.id || !prod.name) continue;
        batch.set(doc(db, 'products', slugifyId(prod.id)), {
          name: prod.name.slice(0, 160),
          brand: (prod.brand || 'Ghani').slice(0, 60),
          category: (prod.category || 'Apple iPhone').slice(0, 60),
          description: (prod.description || 'Official sealed product').slice(0, 3000),
          originalPrice: Number(prod.originalPrice) || 100,
          discountedPrice: Number(prod.discountedPrice) || 100,
          stock: Math.max(0, Number(prod.stock) || 0),
          images: Array.isArray(prod.images) && prod.images.length > 0 ? prod.images.slice(0, 8) : [DEFAULT_PRODUCTS[0].images[0]],
          specifications: prod.specifications || {},
          colors: Array.isArray(prod.colors) ? prod.colors.slice(0, 12) : [],
          storageOptions: Array.isArray(prod.storageOptions) ? prod.storageOptions.slice(0, 10) : [],
          rating: Number(prod.rating) || 4.8,
          reviewCount: Number(prod.reviewCount) || 0,
          featured: Boolean(prod.featured),
          bestSeller: Boolean(prod.bestSeller),
          newArrival: Boolean(prod.newArrival),
          trending: Boolean(prod.trending),
          specialOffer: Boolean(prod.specialOffer),
          isActive: Boolean(prod.isActive),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const cp of (parsed.coupons || []).slice(0, 40)) {
        if (!cp.code) continue;
        const code = cp.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        batch.set(doc(db, 'coupons', code), {
          code,
          discountType: cp.discountType === 'fixed' ? 'fixed' : 'percentage',
          discountValue: Number(cp.discountValue) || 10,
          minOrderAmount: Math.max(0, Number(cp.minOrderAmount) || 0),
          description: (cp.description || '').slice(0, 200),
          isActive: Boolean(cp.isActive),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const camp of (parsed.campaigns || []).slice(0, 30)) {
        if (!camp.id || !camp.title) continue;
        batch.set(doc(db, 'campaigns', slugifyId(camp.id)), {
          title: camp.title.slice(0, 140),
          subtitle: (camp.subtitle || '').slice(0, 300),
          badgeText: (camp.badgeText || '').slice(0, 60),
          imageUrl: (camp.imageUrl || '').slice(0, 1000),
          ctaText: (camp.ctaText || 'Shop Now').slice(0, 40),
          targetCategory: (camp.targetCategory || 'All').slice(0, 60),
          endDate: (camp.endDate || '2026-12-31').slice(0, 40),
          isActive: Boolean(camp.isActive),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const pg of (parsed.pages || []).slice(0, 10)) {
        if (!pg.slug || !pg.title) continue;
        const slug = slugifyId(pg.slug);
        batch.set(doc(db, 'pages', slug), {
          slug,
          title: pg.title.slice(0, 160),
          subtitle: (pg.subtitle || '').slice(0, 300),
          body: (pg.body || '').slice(0, 10000),
          isPublished: Boolean(pg.isPublished),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      void logActivity('Restored Store Backup', 'Applied JSON backup snapshot to Firestore');
      notify('Store backup restored to Firebase.', 'success');
    },
    [isSuperAdmin, logActivity, notify]
  );

  const value: StoreContextValue = {
    authReady,
    user,
    authSnapshot,
    authError,
    clearAuthError,
    resolvedUserEmail,
    isAdmin,
    isSuperAdmin,
    adminRole,
    adminPermissions,
    canAccessModule,
    userProfile,
    products,
    allProductsForAdmin,
    categories,
    allCategoriesForAdmin,
    brands,
    allBrandsForAdmin,
    campaigns,
    allCampaignsForAdmin,
    cmsPages,
    orders,
    transactions,
    customers,
    coupons,
    reviews,
    firestoreReviewsList: firestoreReviews,
    adminRecords,
    adminInvites,
    adminUids,
    activityLogs,
    stockMovements,
    settings,
    isUsingSeedProducts,
    legacyNonPkrProducts,
    gatewayStatus,
    refreshGatewayStatus,
    firestoreStatus,
    recheckFirestoreConnection,
    language,
    setLanguage,
    isRtl,
    t,
    tCategory,
    tOrderStatus,
    tPaymentMethod,
    tPaymentStatus,
    tRefundStatus,
    getLocalizedProduct,
    view,
    setView,
    activePageSlug,
    openCmsPage,
    selectedProduct,
    setSelectedProduct,
    cartOpen,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    filters,
    setFilters,
    openCatalogWithFilter,
    cart,
    cartCount,
    subtotal,
    appliedCoupon,
    discountAmount,
    selectedDeliveryAreaId,
    setSelectedDeliveryAreaId,
    deliveryCharge,
    finalTotal,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    applyCouponCode,
    removeCoupon,
    favorites,
    toggleFavorite,
    signInWithGoogle,
    signInWithGoogleRedirect,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    switchGoogleAccount,
    reauthenticateWithGoogle,
    refreshAuthSession,
    sendVerificationEmailToUser,
    signOutUser,
    updateCustomerProfile,
    createGatewayPaymentIntent,
    verifyGatewayPayment,
    placeOrder,
    cancelOwnOrder,
    issueOrderRefund,
    submitReview,
    subscribeNewsletter,
    seedOfficialCatalog,
    migrateProductPricesToPkr,
    saveProduct,
    updateProductPartial,
    adjustProductStock,
    deleteProduct,
    uploadProductImage,
    saveCategory,
    deleteCategory,
    saveBrand,
    deleteBrand,
    updateOrderStatus,
    editOrderDetails,
    deleteOrder,
    updateCustomerByAdmin,
    saveCoupon,
    deleteCoupon,
    saveCampaign,
    deleteCampaign,
    saveCmsPage,
    saveSettings,
    grantAdminAccess,
    saveAdminRole,
    revokeAdminAccess,
    inviteAdminByEmail,
    revokeAdminInvite,
    deleteReview,
    updateAdminProfileName,
    sendAdminPasswordReset,
    exportBackupJson,
    restoreBackupJson,
    toasts,
    notify,
    dismissToast,
    formatPrice,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
