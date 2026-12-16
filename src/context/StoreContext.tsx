import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithPopup,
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
  db,
  getResolvedUserEmail,
  googleProvider,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import {
  DEFAULT_BRANDS,
  DEFAULT_CAMPAIGNS,
  DEFAULT_CATEGORIES,
  DEFAULT_CMS_PAGES,
  DEFAULT_COUPONS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SETTINGS,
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
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Review,
  SavedAddress,
  StoreSettings,
  UserProfile,
} from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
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
  customers: UserProfile[];
  coupons: Coupon[];
  reviews: Review[];
  firestoreReviewsList: Review[];
  adminRecords: AdminUserRecord[];
  adminInvites: AdminInvite[];
  adminUids: string[];
  activityLogs: ActivityLog[];
  settings: StoreSettings;
  isUsingSeedProducts: boolean;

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
  switchGoogleAccount: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  updateCustomerProfile: (updates: {
    displayName: string;
    phone: string;
    country: string;
    city: string;
    address: string;
    savedAddresses?: SavedAddress[];
  }) => Promise<void>;

  placeOrder: (payload: CheckoutPayload) => Promise<Order>;
  cancelOwnOrder: (orderId: string) => Promise<void>;
  submitReview: (productId: string, rating: number, comment: string) => Promise<void>;
  subscribeNewsletter: (email: string) => Promise<{ ok: boolean; message: string }>;

  // Admin & Super Admin Operations
  seedOfficialCatalog: () => Promise<void>;
  saveProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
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
  formatPrice: (amount: number) => string;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'ghani_online_shop_cart_v1';
const FAVORITES_STORAGE_KEY = 'ghani_online_shop_favs_v1';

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
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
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
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [adminRecords, setAdminRecords] = useState<AdminUserRecord[]>([]);
  const [adminInvites, setAdminInvites] = useState<AdminInvite[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  const [view, setView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash === '#admin' || window.location.search.includes('admin=1')) {
        return 'admin';
      }
    }
    return 'home';
  });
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
  const resolvedUserEmail = useMemo(() => getResolvedUserEmail(user), [user]);

  const isBootstrappedOwner = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return resolvedUserEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  }, [user, resolvedUserEmail]);

  const adminRole: AdminRole | null = useMemo(() => {
    if (!user || !user.emailVerified) return null;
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

  // Write Audit / Login Activity Log
  const logActivity = useCallback(
    async (
      action: string,
      details: string,
      logType: 'action' | 'login' = 'action',
      actorOverride?: { uid: string; email: string; role: string }
    ) => {
      const actorUid = actorOverride?.uid || user?.uid;
      const actorEmail = actorOverride?.email || user?.email;
      const actorRole = actorOverride?.role || adminRole || 'admin';
      if (!actorUid || !actorEmail) return;
      const logId = `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'activityLogs', logId), {
          actorUid,
          actorEmail: actorEmail.slice(0, 150),
          actorRole: String(actorRole).slice(0, 40),
          action: action.slice(0, 120),
          details: details.slice(0, 500),
          logType,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking audit log write
      }
    },
    [user, adminRole]
  );

  // Auth listener, profile provisioning, invite claim & login audit
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const resolvedEmail = getResolvedUserEmail(nextUser);
        const emailLower = resolvedEmail.toLowerCase();
        const isOwnerAccount = nextUser.emailVerified && emailLower === ADMIN_EMAIL.toLowerCase();
        let resolvedRole: AdminRole | null = isOwnerAccount ? 'super_admin' : null;

        try {
          const adminRef = doc(db, 'admins', nextUser.uid);
          const adminSnap = await getDoc(adminRef);
          if (adminSnap.exists()) {
            const data = adminSnap.data() as Partial<AdminUserRecord>;
            const normalized: AdminUserRecord = {
              uid: nextUser.uid,
              email: data.email || resolvedEmail || '',
              displayName: data.displayName || nextUser.displayName || '',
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
            if (normalized.isActive) {
              resolvedRole = resolvedRole || normalized.role;
            }
          } else if (isOwnerAccount) {
            // Ensure initial owner admaarif3@gmail.com has a live Super Admin record in Firestore
            const ownerAdminRecord: AdminUserRecord = {
              uid: nextUser.uid,
              email: emailLower,
              displayName: (nextUser.displayName || 'Store Owner').slice(0, 100),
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
          } else if (nextUser.emailVerified && emailLower) {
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
                  uid: nextUser.uid,
                  email: emailLower,
                  displayName: (nextUser.displayName || invData.displayName || 'Admin Staff').slice(0, 100),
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

        if (resolvedRole && nextUser.emailVerified) {
          const loginSessionKey = `ghani_admin_login_logged_${nextUser.uid}`;
          if (!sessionStorage.getItem(loginSessionKey)) {
            sessionStorage.setItem(loginSessionKey, '1');
            void logActivity(
              'Admin Sign-In',
              `${nextUser.email || nextUser.uid} signed in with role ${resolvedRole}`,
              'login',
              {
                uid: nextUser.uid,
                email: nextUser.email || 'admin@ghanishop.com',
                role: resolvedRole,
              }
            );
          }
        }

        if (nextUser.emailVerified) {
          const userRef = doc(db, 'users', nextUser.uid);
          try {
            const snap = await getDoc(userRef);
            if (!snap.exists()) {
              const newProfile = {
                uid: nextUser.uid,
                displayName: (nextUser.displayName || 'Valued Customer').slice(0, 100),
                email: (nextUser.email || 'customer@ghanishop.com').slice(0, 150),
                phone: '',
                country: '',
                city: '',
                address: '',
                savedAddresses: [],
                favorites: localFavorites.slice(0, 50),
                role: 'customer',
                isBlocked: false,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };
              await setDoc(userRef, newProfile);
            }
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, `users/${nextUser.uid}`);
          }
        }
      } else {
        setSelfAdminDoc(null);
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // User profile live listener
  useEffect(() => {
    if (!authReady || !user) return;
    const path = `users/${user.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsub;
  }, [authReady, user?.uid]);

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
        setFirestoreProducts(list);
        setProductsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [isAdmin]);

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
        setFirestoreCategories(list);
        setCategoriesLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [isAdmin]);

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
        setFirestoreBrands(list);
        setBrandsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [isAdmin]);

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
        setFirestoreCampaigns(list);
        setCampaignsLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [isAdmin]);

  // CMS Pages listener
  useEffect(() => {
    const path = 'pages';
    const q = isAdmin
      ? query(collection(db, path), limit(20))
      : query(collection(db, path), where('isPublished', '==', true), limit(20));

    const unsub = onSnapshot(
      q,
      (snap) => {
        setFirestorePages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CmsPage, 'id'>) })));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [isAdmin]);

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
        setFirestoreReviews(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, []);

  // Storefront settings listener
  useEffect(() => {
    const path = 'settings/storefront';
    const unsub = onSnapshot(
      doc(db, 'settings', 'storefront'),
      (snap) => {
        if (snap.exists()) {
          setSettings(mergeSettingsWithDefaults(snap.data() as StoreSettings));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsub;
  }, []);

  // Initialize selected delivery area once settings load
  useEffect(() => {
    const activeAreas = (settings.deliveryAreas || []).filter((a) => a.isActive);
    if (activeAreas.length > 0 && !activeAreas.some((a) => a.id === selectedDeliveryAreaId)) {
      setSelectedDeliveryAreaId(activeAreas[0].id);
    }
  }, [settings.deliveryAreas, selectedDeliveryAreaId]);

  // Orders listener (auth-gated)
  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      return;
    }
    const path = 'orders';
    const q = isAdmin
      ? query(collection(db, path), limit(250))
      : query(collection(db, path), where('userId', '==', user.uid), limit(100));

    const unsub = onSnapshot(
      q,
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
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, user?.uid, isAdmin]);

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
        handleFirestoreError(error, OperationType.LIST, 'coupons');
      }
    );

    const unsubCustomers = onSnapshot(
      query(collection(db, 'users'), limit(200)),
      (snap) => {
        setCustomers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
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
        handleFirestoreError(error, OperationType.LIST, 'admins');
      }
    );

    return () => {
      unsubCoupons();
      unsubCustomers();
      unsubAdmins();
    };
  }, [authReady, isAdmin]);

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
        handleFirestoreError(error, OperationType.LIST, 'adminInvites');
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
        handleFirestoreError(error, OperationType.LIST, 'activityLogs');
      }
    );

    return () => {
      unsubInvites();
      unsubLogs();
    };
  }, [authReady, isSuperAdmin]);

  const isUsingSeedProducts = productsLoaded && firestoreProducts.length === 0;

  const products = useMemo(() => {
    if (!productsLoaded || firestoreProducts.length === 0) {
      return DEFAULT_PRODUCTS;
    }
    return firestoreProducts.filter((p) => p.isActive);
  }, [firestoreProducts, productsLoaded]);

  const allProductsForAdmin = useMemo(() => {
    return firestoreProducts.length > 0 ? firestoreProducts : DEFAULT_PRODUCTS;
  }, [firestoreProducts]);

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

  const formatPrice = useCallback(
    (amount: number) => {
      const symbol = settings.currencySymbol || '$';
      return `${symbol}${amount.toLocaleString('en-US', {
        minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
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
      if (user && user.emailVerified) {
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
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, googleProvider);
      const email = getResolvedUserEmail(cred.user);
      notify(`Signed in as ${email || cred.user.displayName || 'User'}.`, 'success');
      return cred.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled or failed.';
      notify(msg, 'error');
      return null;
    }
  }, [notify]);

  const switchGoogleAccount = useCallback(async () => {
    try {
      await signOut(auth);
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, googleProvider);
      const email = getResolvedUserEmail(cred.user);
      notify(`Switched account to ${email || cred.user.displayName || 'User'}.`, 'success');
      return cred.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Account switch cancelled or failed.';
      notify(msg, 'error');
      return null;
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

  const placeOrder = useCallback(
    async (payload: CheckoutPayload): Promise<Order> => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in with Google to place and track your order.');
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
      const orderNumber = `GHN-${datePart}-${randPart}`;
      const orderId = orderNumber.toLowerCase();

      const orderDoc = {
        orderNumber,
        userId: user.uid,
        customerName: payload.customerName.trim().slice(0, 120),
        customerPhone: payload.customerPhone.trim().slice(0, 30),
        customerEmail: payload.customerEmail.trim().slice(0, 150),
        country: payload.country.trim().slice(0, 80),
        city: payload.city.trim().slice(0, 80),
        address: payload.address.trim().slice(0, 350),
        orderNotes: payload.orderNotes.trim().slice(0, 500),
        paymentMethod: payload.paymentMethod,
        items: cart.slice(0, 30).map((item) => ({
          productId: item.productId,
          name: item.name.slice(0, 160),
          brand: item.brand.slice(0, 60),
          image: item.image.slice(0, 1000),
          price: item.price,
          quantity: item.quantity,
          color: item.color.slice(0, 60),
          storage: item.storage.slice(0, 40),
        })),
        subtotal,
        discountAmount,
        couponCode: appliedCoupon ? appliedCoupon.code : '',
        deliveryCharge,
        totalAmount: finalTotal,
        status: 'New Order' as OrderStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const path = `orders/${orderId}`;
      try {
        await setDoc(doc(db, 'orders', orderId), orderDoc);
      } catch (error) {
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
    [user, userProfile, cart, subtotal, discountAmount, appliedCoupon, deliveryCharge, finalTotal, clearCart, notify]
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

  const submitReview = useCallback(
    async (productId: string, rating: number, comment: string) => {
      if (!user || !user.emailVerified) {
        notify('Please sign in with Google to submit a review.', 'error');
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
      if (!user || !user.emailVerified) {
        return {
          ok: false,
          message: 'Please sign in with Google to link newsletter alerts to your account.',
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
        notify('Subscribed to Ghani Online Shop VIP drops.', 'success');
        return { ok: true, message: 'Subscribed to VIP releases and exclusive offers.' };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, notify]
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
      void logActivity('Catalog Seeded', 'Published official products, categories, brands, campaigns, pages & settings.');
      notify('Official catalog, brands, campaigns, pages & settings published to Firebase.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
    }
  }, [isSuperAdmin, logActivity, notify]);

  const saveProduct = useCallback(
    async (input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!canAccessModule('products')) return;
      const productId = input.id && /^[a-zA-Z0-9_-]+$/.test(input.id)
        ? input.id
        : `${slugifyId(input.name)}-${Math.random().toString(36).slice(2, 6)}`;
      const path = `products/${productId}`;
      try {
        const existingSnap = await getDoc(doc(db, 'products', productId));
        const modelNumber = (input.modelNumber || '').trim().slice(0, 80);
        const purchasePrice =
          input.purchasePrice !== undefined && !Number.isNaN(Number(input.purchasePrice))
            ? Math.max(0, Number(input.purchasePrice))
            : undefined;
        const ramOptions = Array.isArray(input.ramOptions)
          ? input.ramOptions.map((r) => r.trim().slice(0, 40)).filter(Boolean).slice(0, 10)
          : undefined;

        const payload = {
          name: input.name.trim().slice(0, 160),
          ...(modelNumber ? { modelNumber } : {}),
          brand: input.brand.trim().slice(0, 60),
          category: input.category.trim().slice(0, 60),
          description: input.description.trim().slice(0, 3000),
          ...(purchasePrice !== undefined ? { purchasePrice } : {}),
          originalPrice: Number(input.originalPrice),
          discountedPrice: Math.min(Number(input.originalPrice), Number(input.discountedPrice)),
          stock: Math.max(0, Math.floor(Number(input.stock))),
          images: input.images.slice(0, 8),
          specifications: input.specifications,
          colors: input.colors.slice(0, 12),
          ...(ramOptions ? { ramOptions } : {}),
          storageOptions: input.storageOptions.slice(0, 10),
          rating: Number(input.rating) || 4.8,
          reviewCount: Number(input.reviewCount) || 0,
          featured: Boolean(input.featured),
          bestSeller: Boolean(input.bestSeller),
          newArrival: Boolean(input.newArrival),
          trending: Boolean(input.trending),
          specialOffer: Boolean(input.specialOffer),
          isActive: Boolean(input.isActive),
          createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'products', productId), payload);
        void logActivity(
          existingSnap.exists() ? 'Updated Product' : 'Created Product',
          `${payload.name} (${formatPrice(payload.discountedPrice)}, stock: ${payload.stock})`
        );
        notify(existingSnap.exists() ? 'Product updated.' : 'Product created.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [canAccessModule, logActivity, formatPrice, notify]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!canAccessModule('products')) return;
      const path = `products/${productId}`;
      try {
        await deleteDoc(doc(db, 'products', productId));
        void logActivity('Deleted Product', `Removed product ${productId}`);
        notify('Product removed from catalog.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [canAccessModule, logActivity, notify]
  );

  const uploadProductImage = useCallback(
    async (file: File, folder: string): Promise<string> => {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storageRef = ref(storage, `products/${folder || 'uploads'}/${Date.now()}_${safeName}`);
      const snap = await uploadBytes(storageRef, file);
      return await getDownloadURL(snap.ref);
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

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (!canAccessModule('orders')) return;
      const path = `orders/${orderId}`;
      try {
        const orderObj = orders.find((o) => o.id === orderId);
        await updateDoc(doc(db, 'orders', orderId), {
          status,
          updatedAt: serverTimestamp(),
        });

        // Automatically decrement stock in Firestore when moving from New Order -> Confirmed
        if (orderObj && orderObj.status === 'New Order' && status === 'Confirmed') {
          for (const item of orderObj.items) {
            const pRef = doc(db, 'products', item.productId);
            const pSnap = await getDoc(pRef);
            if (pSnap.exists()) {
              const currentStock = Number(pSnap.data().stock ?? 0);
              const nextStock = Math.max(0, currentStock - item.quantity);
              await updateDoc(pRef, {
                stock: nextStock,
                updatedAt: serverTimestamp(),
              });
            }
          }
        }
        void logActivity('Order Status Updated', `${orderObj?.orderNumber || orderId} -> ${status}`);
        notify(`Order updated to "${status}".`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [canAccessModule, orders, logActivity, notify]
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
        await updateDoc(doc(db, 'orders', orderId), {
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
          status: updates.status,
          updatedAt: serverTimestamp(),
        });
        void logActivity('Edited Order', `Modified details for ${existing.orderNumber} (${updates.status})`);
        notify(`Order ${existing.orderNumber} updated.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [canAccessModule, orders, logActivity, notify]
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
          currencySymbol: (input.currencySymbol || '$').trim().slice(0, 8) || '$',
          storeName: (input.storeName || 'Ghani Online Shop').trim().slice(0, 80),
          logoUrl: (input.logoUrl || '').trim().slice(0, 1000),
          primaryColor: (input.primaryColor || '#111113').trim().slice(0, 20),
          accentColor: (input.accentColor || '#C69C46').trim().slice(0, 20),
          backgroundColor: (input.backgroundColor || '#FAFAFA').trim().slice(0, 20),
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
        void logActivity('Updated Admin Role', `${record.email} -> ${record.role} (active=${record.isActive})`);
        notify(`Saved ${record.role.replace('_', ' ')} role for ${record.email}.`, 'success');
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
      void logActivity('Password Reset Email Sent', `Triggered Firebase password reset for ${user.email}`);
      notify(`Security link dispatched to ${user.email}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset email.';
      notify(msg, 'error');
    }
  }, [user, logActivity, notify]);

  const exportBackupJson = useCallback((): string => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      storeName: settings.storeName || 'Ghani Online Shop',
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
    customers,
    coupons,
    reviews,
    firestoreReviewsList: firestoreReviews,
    adminRecords,
    adminInvites,
    adminUids,
    activityLogs,
    settings,
    isUsingSeedProducts,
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
    switchGoogleAccount,
    signOutUser,
    updateCustomerProfile,
    placeOrder,
    cancelOwnOrder,
    submitReview,
    subscribeNewsletter,
    seedOfficialCatalog,
    saveProduct,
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
