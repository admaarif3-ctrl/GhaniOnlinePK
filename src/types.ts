export type LanguageCode = 'en' | 'ur' | 'ar';

export type OrderStatus =
  | 'New Order'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod =
  | 'Cash on Delivery'
  | 'Bank Transfer'
  | 'Debit Card'
  | 'Credit Card'
  | 'Apple Pay'
  | 'Online Card Payment';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type RefundStatus = 'none' | 'requested' | 'refunded' | 'failed';

export type AppView =
  | 'home'
  | 'catalog'
  | 'checkout'
  | 'account'
  | 'admin'
  | 'page';

export type CmsPageSlug = 'about' | 'contact' | 'privacy' | 'terms';

export type AdminRole = 'super_admin' | 'manager' | 'staff';

export type AdminPermission = 'products' | 'orders' | 'customers' | 'marketing';

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName?: string;
  inviteId?: string;
  role: AdminRole;
  permissions: AdminPermission[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminInvite {
  id: string;
  email: string;
  displayName?: string;
  role: AdminRole;
  permissions: AdminPermission[];
  isActive: boolean;
  createdAt?: unknown;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  details: string;
  logType: 'action' | 'login';
  createdAt?: unknown;
}

export type StockMovementType =
  | 'initial_stock'
  | 'manual_adjustment'
  | 'manual_edit'
  | 'order_deduction'
  | 'order_restoration'
  | 'product_deleted';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  movementType: StockMovementType;
  previousStock: number;
  delta: number;
  newStock: number;
  reason: string;
  referenceId?: string;
  actorUid: string;
  actorLabel: string;
  createdAt?: unknown;
}

export interface ProductSpecifications {
  display?: string;
  processor?: string;
  camera?: string;
  battery?: string;
  connectivity?: string;
  warranty?: string;
  [key: string]: string | undefined;
}

export interface Product {
  id: string;
  name: string;
  nameUr?: string;
  nameAr?: string;
  modelNumber?: string;
  brand: string;
  category: string;
  description: string;
  descriptionUr?: string;
  descriptionAr?: string;
  currencyCode?: string;
  purchasePrice?: number;
  originalPrice: number;
  discountedPrice: number;
  stock: number;
  images: string[];
  specifications: ProductSpecifications;
  colors: string[];
  ramOptions?: string[];
  storageOptions: string[];
  condition?: 'New' | 'Used';
  batteryHealth?: string;
  rating: number;
  reviewCount: number;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  trending: boolean;
  specialOffer: boolean;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Brand {
  id: string;
  name: string;
  category: string;
  tagline: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Campaign {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  imageUrl: string;
  ctaText: string;
  targetCategory: string;
  endDate: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  body: string;
  isPublished: boolean;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  originalPrice: number;
  quantity: number;
  maxStock: number;
  color: string;
  storage: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  country: string;
  city: string;
  street: string;
  isDefault: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  address: string;
  savedAddresses: SavedAddress[];
  favorites: string[];
  role: 'customer';
  isBlocked?: boolean;
  preferredLanguage?: LanguageCode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  quantity: number;
  color: string;
  storage: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  country: string;
  city: string;
  address: string;
  orderNotes: string;
  paymentMethod: PaymentMethod;
  currencyCode?: string;
  paymentStatus?: PaymentStatus;
  refundStatus?: RefundStatus;
  transactionRef?: string;
  gatewayProvider?: string;
  paymentBrand?: string;
  cardLast4?: string;
  refundedAmount?: number;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode: string;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  stockDeducted?: boolean;
  stockRestored?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  orderId: string;
  orderNumber: string;
  amount: number;
  currencyCode: string;
  paymentMethod: PaymentMethod;
  gatewayProvider: string;
  transactionRef: string;
  paymentBrand?: string;
  cardLast4?: string;
  paymentStatus: PaymentStatus;
  refundStatus: RefundStatus;
  refundedAmount?: number;
  refundRef?: string;
  errorMessage?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  description: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  isPublished: boolean;
  createdAt?: unknown;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  ctaLabel: string;
  targetCategory: string;
}

export interface DeliveryArea {
  id: string;
  region: string;
  fee: number;
  estimatedTime: string;
  isActive: boolean;
}

export interface PaymentConfig {
  enableCOD: boolean;
  enableBankTransfer: boolean;
  enableOnlineCard: boolean;
  enableDebitCard?: boolean;
  enableCreditCard?: boolean;
  enableApplePay?: boolean;
  cardGatewayProvider: string;
  cardPublicKey: string;
  cardInstructions: string;
  appleMerchantId?: string;
  appleMerchantName?: string;
  applePayInstructions?: string;
}

export interface SocialLinks {
  instagram: string;
  facebook: string;
  tiktok: string;
  youtube: string;
  twitter: string;
}

export interface SectionTitles {
  categoriesEyebrow: string;
  categoriesHeading: string;
  collectionsEyebrow: string;
  brandsEyebrow: string;
  brandsHeading: string;
  reviewsEyebrow: string;
  reviewsHeading: string;
  newsletterEyebrow: string;
  newsletterHeading: string;
  newsletterSubtitle: string;
}

export interface SectionVisibility {
  hero: boolean;
  campaigns: boolean;
  categories: boolean;
  collections: boolean;
  brands: boolean;
  reviews: boolean;
  newsletter: boolean;
}

export type StoreFontPreset = 'luxury' | 'modern' | 'editorial' | 'tech';

export interface NavConfig {
  homeLabel: string;
  shopLabel: string;
  offersLabel: string;
  aboutLabel: string;
  contactLabel: string;
  accountLabel: string;
  showOffers: boolean;
  showAbout: boolean;
  showContact: boolean;
}

export interface StoreSettings {
  whatsappNumber: string;
  standardDeliveryFee: number;
  freeDeliveryThreshold: number;
  bankAccountDetails: string;
  announcementText: string;
  currencySymbol: string;
  currencyCode?: string;
  storeName?: string;
  logoUrl?: string;
  primaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  fontFamily?: StoreFontPreset;
  navConfig?: NavConfig;
  heroEyebrow?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroImage?: string;
  heroSlides?: HeroSlide[];
  sectionTitles?: SectionTitles;
  sectionVisibility?: SectionVisibility;
  footerTagline?: string;
  footerCopyright?: string;
  contactPhone?: string;
  contactEmail?: string;
  storeAddress?: string;
  whatsappEnabled?: boolean;
  whatsappMessage?: string;
  socialLinks?: SocialLinks;
  paymentConfig?: PaymentConfig;
  deliveryAreas?: DeliveryArea[];
  estimatedDeliveryTime?: string;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  updatedAt?: unknown;
}
