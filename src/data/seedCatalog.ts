import type {
  Brand,
  Campaign,
  Category,
  CmsPage,
  Coupon,
  Product,
  Review,
  StoreSettings,
} from '../types';

export const OFFICIAL_LOGO_URL = '/assets/ghani-official-logo.jpg';

export function resolveSafeLogoUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return OFFICIAL_LOGO_URL;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('blob:') ||
    lower.startsWith('data:') ||
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('ghanionlinepk.vercel.app') ||
    lower.includes('ghanionlineshop') ||
    lower.startsWith('/src/') ||
    trimmed === '/assets/aistudio/logo.png_19439f91.jpg'
  ) {
    return OFFICIAL_LOGO_URL;
  }
  if (trimmed.startsWith('/assets/') || lower.startsWith('https://')) {
    return trimmed;
  }
  return OFFICIAL_LOGO_URL;
}

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_flagship_smartphones_1797408475834.jpg';

export const STUDIO_GALLERY_IMAGES = [
  {
    label: 'Titanium Flagship Phone',
    url: '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
  },
  {
    label: 'Phantom Ultra Smartphone',
    url: '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
  },
  {
    label: 'Champagne Gold Smartwatch',
    url: '/src/assets/images/product_smartwatch_gold_1797408476579.jpg',
  },
  {
    label: 'Pearl Wireless Earbuds',
    url: '/src/assets/images/product_wireless_earbuds_1797408476886.jpg',
  },
  {
    label: '100W GaN Charger & MagSafe',
    url: '/src/assets/images/product_accessories_charger_1797408477610.jpg',
  },
  {
    label: 'Obsidian Flagship Trio',
    url: '/src/assets/images/hero_flagship_smartphones_1797408475834.jpg',
  },
];

export const DEFAULT_SETTINGS: StoreSettings = {
  whatsappNumber: '923001234567',
  standardDeliveryFee: 250,
  freeDeliveryThreshold: 15000,
  bankAccountDetails:
    'GHANI-ONLINE STORE · Meezan Bank / HBL · IBAN: PK36MEZN0002810104920140 · Reference your Order Number',
  announcementText:
    'GHANI-ONLINE STORE · All iPhone, Android Phones, Accessories & Luxury Watches · Free Delivery Rs. 15,000+',
  currencySymbol: 'Rs. ',
  currencyCode: 'PKR',
  storeName: 'GHANI-ONLINE STORE',
  logoUrl: OFFICIAL_LOGO_URL,
  primaryColor: '#09090B',
  accentColor: '#DC2626',
  backgroundColor: '#FFFFFF',
  fontFamily: 'luxury',
  navConfig: {
    homeLabel: 'Home',
    shopLabel: 'Shop All',
    offersLabel: 'Offers',
    aboutLabel: 'About',
    contactLabel: 'Contact',
    accountLabel: 'Account',
    showOffers: true,
    showAbout: true,
    showContact: true,
  },
  heroEyebrow: 'All iPhone · Android Phones · Accessories · Luxury Watches',
  heroTitle: 'All iPhone, Android Phones, Accessories & Luxury Watches',
  heroSubtitle:
    'Welcome to GHANI-ONLINE STORE. Sealed Apple iPhone, Android flagships, mobile accessories, and luxury watches in Pakistan (PKR) with Cash on Delivery and Bank Transfer.',
  heroImage: HERO_BANNER_IMAGE,
  heroSlides: [
    {
      id: 'slide-flagship',
      eyebrow: 'Official Flagship Destination',
      title: 'Flagship Smartphones & Precision Electronics',
      subtitle:
        'Curated Apple iPhone, Samsung Galaxy Ultra, Xiaomi Leica, and Titanium Wearables. Sealed official stock with express delivery and Cash on Delivery.',
      image: HERO_BANNER_IMAGE,
      ctaLabel: 'Shop Now',
      targetCategory: 'All',
    },
    {
      id: 'slide-iphone',
      eyebrow: 'Grade 5 Titanium · A18 Pro',
      title: 'iPhone 16 Pro Max Titanium Series',
      subtitle:
        '4K 120fps Dolby Vision capture, ProMotion 120Hz display, and instant express courier dispatch across all delivery zones.',
      image: '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
      ctaLabel: 'Explore Apple iPhone',
      targetCategory: 'Apple iPhone',
    },
    {
      id: 'slide-wearables',
      eyebrow: 'Sapphire & Acoustic Craft',
      title: 'Titanium Smart Watches & Spatial Audio',
      subtitle:
        'Precision GPS wearables, active noise-canceling AirPods Pro, and 100W GaN charging kits built for everyday endurance.',
      image: '/src/assets/images/product_smartwatch_gold_1797408476579.jpg',
      ctaLabel: 'Shop Wearables',
      targetCategory: 'Smart Watches',
    },
  ],
  sectionTitles: {
    categoriesEyebrow: 'Departments',
    categoriesHeading: 'Shop by Category',
    collectionsEyebrow: 'Curated Hardware',
    brandsEyebrow: 'Authorized Partners',
    brandsHeading: 'Featured Brands',
    reviewsEyebrow: 'Verified Buyers',
    reviewsHeading: 'Customer Reviews',
    newsletterEyebrow: 'Priority Access',
    newsletterHeading: 'Stay ahead of flagship drops & private coupons',
    newsletterSubtitle:
      'Receive launch notifications for new iPhone, Galaxy Ultra, and limited edition audio hardware.',
  },
  sectionVisibility: {
    hero: true,
    campaigns: true,
    categories: true,
    collections: true,
    brands: true,
    reviews: true,
    newsletter: true,
  },
  footerTagline:
    'GHANI-ONLINE STORE — All iPhone, Android Phones, Accessories and Luxury Watches delivered with official sealed warranty.',
  footerCopyright: 'GHANI-ONLINE STORE · Official Sealed Inventory · Verified Warranty',
  contactPhone: '+92 300 123 4567',
  contactEmail: 'concierge@ghanionlineshop.com',
  storeAddress: 'Hafeez Center & Hall Road Flagship Pavilion, Lahore, Pakistan',
  whatsappEnabled: true,
  whatsappMessage:
    'Hello GHANI-ONLINE STORE! I would like assistance with an iPhone, Android phone, accessory, or luxury watch.',
  socialLinks: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    tiktok: 'https://tiktok.com',
    youtube: 'https://youtube.com',
    twitter: 'https://x.com',
  },
  paymentConfig: {
    enableCOD: true,
    enableBankTransfer: true,
    enableOnlineCard: false,
    enableDebitCard: false,
    enableCreditCard: false,
    enableApplePay: false,
    cardGatewayProvider: 'Stripe',
    cardPublicKey: '',
    cardInstructions:
      'Pay securely in Pakistani Rupees (PKR) using your Visa or Mastercard Debit or Credit Card.',
    appleMerchantId: '',
    appleMerchantName: 'GHANI-ONLINE STORE',
    applePayInstructions:
      'Express biometric Apple Pay checkout supported on Safari across iPhone, iPad, and Mac.',
  },
  deliveryAreas: [
    {
      id: 'area-lahore-karachi-isb',
      region: 'Lahore, Karachi & Islamabad Express',
      fee: 250,
      estimatedTime: 'Same-day / 24 hours',
      isActive: true,
    },
    {
      id: 'area-punjab-sindh',
      region: 'Punjab & Sindh Major Cities',
      fee: 350,
      estimatedTime: '1–2 Business Days',
      isActive: true,
    },
    {
      id: 'area-nationwide',
      region: 'Nationwide Insured Courier (Pakistan)',
      fee: 500,
      estimatedTime: '2–4 Business Days',
      isActive: true,
    },
  ],
  estimatedDeliveryTime: 'Same-day to 48 hours express courier',
  maintenanceMode: false,
  maintenanceMessage:
    'GHANI-ONLINE STORE is currently undergoing scheduled inventory and system maintenance. We will be back online shortly.',
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'apple-iphone', name: 'Apple iPhone', slug: 'apple-iphone', description: 'Flagship Apple smartphones with ProRes and Titanium build', displayOrder: 1, isActive: true },
  { id: 'samsung', name: 'Samsung', slug: 'samsung', description: 'Galaxy S Ultra, Z Fold, and AMOLED flagship devices', displayOrder: 2, isActive: true },
  { id: 'xiaomi', name: 'Xiaomi', slug: 'xiaomi', description: 'Leica optics smartphones and HyperOS flagships', displayOrder: 3, isActive: true },
  { id: 'oppo', name: 'Oppo', slug: 'oppo', description: 'Find X & Reno precision portrait smartphones', displayOrder: 4, isActive: true },
  { id: 'vivo', name: 'Vivo', slug: 'vivo', description: 'ZEISS co-engineered imaging smartphones', displayOrder: 5, isActive: true },
  { id: 'tecno', name: 'Tecno', slug: 'tecno', description: 'Phantom foldable and Camon series smartphones', displayOrder: 6, isActive: true },
  { id: 'infinix', name: 'Infinix', slug: 'infinix', description: 'GT & Zero high-refresh performance devices', displayOrder: 7, isActive: true },
  { id: 'realme', name: 'Realme', slug: 'realme', description: 'GT flagship killer and ultra-fast charging phones', displayOrder: 8, isActive: true },
  { id: 'smart-watches', name: 'Smart Watches', slug: 'smart-watches', description: 'Titanium & sapphire wearable timepieces', displayOrder: 9, isActive: true },
  { id: 'airpods-earbuds', name: 'AirPods & Earbuds', slug: 'airpods-earbuds', description: 'Active noise-canceling spatial wireless audio', displayOrder: 10, isActive: true },
  { id: 'mobile-accessories', name: 'Mobile Accessories', slug: 'mobile-accessories', description: 'MagSafe power banks, aramid cases, and stands', displayOrder: 11, isActive: true },
  { id: 'chargers-cables', name: 'Chargers & Cables', slug: 'chargers-cables', description: 'GaN 100W fast chargers and braided USB-C cables', displayOrder: 12, isActive: true },
];

export const DEFAULT_BRANDS: Brand[] = [
  { id: 'apple', name: 'Apple', category: 'Apple iPhone', tagline: 'Titanium & Silicon', isFeatured: true, isActive: true },
  { id: 'samsung', name: 'Samsung', category: 'Samsung', tagline: 'Galaxy AI & Ultra', isFeatured: true, isActive: true },
  { id: 'xiaomi', name: 'Xiaomi', category: 'Xiaomi', tagline: 'Leica Optical Lab', isFeatured: true, isActive: true },
  { id: 'oppo', name: 'Oppo', category: 'Oppo', tagline: 'Hasselblad Imaging', isFeatured: true, isActive: true },
  { id: 'vivo', name: 'Vivo', category: 'Vivo', tagline: 'ZEISS Optics', isFeatured: true, isActive: true },
  { id: 'tecno', name: 'Tecno', category: 'Tecno', tagline: 'Foldable Innovation', isFeatured: true, isActive: true },
  { id: 'infinix', name: 'Infinix', category: 'Infinix', tagline: 'Creator Speed', isFeatured: true, isActive: true },
  { id: 'realme', name: 'Realme', category: 'Realme', tagline: 'GT Performance', isFeatured: true, isActive: true },
];

export const DEFAULT_CAMPAIGNS: Campaign[] = [
  {
    id: 'titanium-launch-week',
    title: 'Titanium Flagship Upgrade Event',
    subtitle: 'Save up to 12% on sealed iPhone 16 Pro Max and Galaxy S25 Ultra units plus complimentary express courier.',
    badgeText: 'Limited-Time Offer',
    imageUrl: '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
    ctaText: 'Shop Flagships',
    targetCategory: 'Samsung',
    endDate: '2026-12-31',
    isActive: true,
  },
  {
    id: 'audio-charging-bundle',
    title: 'Studio Audio & 100W GaN Power',
    subtitle: 'Pair AirPods Pro USB-C with our anodized 100W GaN Fast Charger kit. Use GHANI10 at checkout.',
    badgeText: 'Storefront Promo',
    imageUrl: '/src/assets/images/product_wireless_earbuds_1797408476886.jpg',
    ctaText: 'Explore Audio',
    targetCategory: 'AirPods & Earbuds',
    endDate: '2026-12-31',
    isActive: true,
  },
];

export const DEFAULT_CMS_PAGES: CmsPage[] = [
  {
    id: 'about',
    slug: 'about',
    title: 'About GHANI-ONLINE STORE',
    subtitle: 'All iPhone, Android Phones, Accessories, and Luxury Watches curated with official sealed warranty.',
    body: `GHANI-ONLINE STORE was founded with a singular standard: every Apple iPhone, Android flagship smartphone, luxury timepiece, and mobile accessory we ship is 100% authentic, factory-sealed, and backed by verifiable warranty.

From Apple iPhone Titanium and Samsung Galaxy S Ultra to Xiaomi Leica, Oppo Hasselblad, Vivo ZEISS, and luxury watches, we curate premier mobile hardware alongside precision GaN charging accessories.

Why Shop With GHANI-ONLINE STORE:
• Official Factory-Sealed Inventory — Zero refurbished surprises or grey-market compromises.
• Express Doorstep Delivery — Same-day dispatch in major metro regions with live tracking.
• Flexible Payment Options — Cash on Delivery upon inspection and verified Bank Transfer ready anytime (with optional Card / Apple Pay when enabled).`,
    isPublished: true,
  },
  {
    id: 'contact',
    slug: 'contact',
    title: 'Contact & Concierge Support',
    subtitle: 'Direct specialist support for device inquiries, bulk corporate orders, warranty claims, and order tracking.',
    body: `Our flagship specialists are ready to assist you 7 days a week via WhatsApp, phone, or email.

Need help selecting storage capacities, checking live stock availability, or updating a delivery window? Message our WhatsApp concierge with your Order Number for priority assistance.

Business & Wholesale Inquiries:
Corporate fleet orders and VIP trade-in quotes are handled directly by our management desk. Reach out via email or visit our main showroom pavilion during business hours (10:00 AM – 10:00 PM).`,
    isPublished: true,
  },
  {
    id: 'privacy',
    slug: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'How GHANI-ONLINE STORE safeguards your personal profile, order history, and delivery details.',
    body: `GHANI-ONLINE STORE respects your privacy and isolates all personal customer information within authenticated, role-protected storage.

1. Information We Collect
We collect only the details necessary to process and deliver your electronics orders: your name, verified email address, mobile contact number, delivery destination, and order history.

2. Payment Security
Orders work seamlessly via Cash on Delivery and Bank Transfer, and any optional card or Apple Pay transactions are processed through tokenized PCI-compliant gateway sessions. GHANI-ONLINE STORE never collects or stores raw card numbers or CVV codes.

3. Account Security & Control
Customers can update saved delivery addresses, manage favorites, and review past invoices anytime inside My Account.`,
    isPublished: true,
  },
  {
    id: 'terms',
    slug: 'terms',
    title: 'Terms & Conditions',
    subtitle: 'Official warranty coverage, Cash on Delivery verification, return eligibility, and fulfillment terms.',
    body: `By placing an order with GHANI-ONLINE STORE, you agree to the following terms of sale and service:

1. Product Authenticity & Warranty
All devices are delivered factory-sealed with official manufacturer or certified regional warranty coverage as specified on each product page.

2. Orders & Pricing in PKR
All prices and active coupon discounts are confirmed in Pakistani Rupees (PKR) at checkout. Orders placed via Cash on Delivery or Bank Transfer undergo verification prior to courier dispatch.

3. Returns & Exchanges
Unopened, factory-sealed items may be returned or exchanged within 7 days of delivery. Approved online card or Apple Pay refunds are issued back to the original payment method.`,
    isPublished: true,
  },
];

export const DEFAULT_COUPONS: Coupon[] = [
  {
    id: 'GHANI10',
    code: 'GHANI10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 15000,
    description: '10% off orders above Rs. 15,000',
    isActive: true,
  },
  {
    id: 'VIP50',
    code: 'VIP50',
    discountType: 'fixed',
    discountValue: 5000,
    minOrderAmount: 100000,
    description: 'Rs. 5,000 instant savings on flagship devices over Rs. 100,000',
    isActive: true,
  },
  {
    id: 'WELCOME15',
    code: 'WELCOME15',
    discountType: 'fixed',
    discountValue: 2000,
    minOrderAmount: 12000,
    description: 'Rs. 2,000 off accessories and audio over Rs. 12,000',
    isActive: true,
  },
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'iphone-16-pro-max',
    name: 'iPhone 16 Pro Max Titanium',
    brand: 'Apple',
    category: 'Apple iPhone',
    description:
      'Forged in Grade 5 titanium with the A18 Pro chip, 4K 120fps Dolby Vision capture, Camera Control, and our longest battery life ever in an iPhone.',
    currencyCode: 'PKR',
    originalPrice: 419999,
    discountedPrice: 389999,
    stock: 18,
    images: [
      '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
      '/src/assets/images/hero_flagship_smartphones_1797408475834.jpg',
    ],
    specifications: {
      display: '6.9" Super Retina XDR ProMotion 120Hz',
      processor: 'Apple A18 Pro (3nm 6-core GPU)',
      camera: '48MP Fusion + 48MP Ultra Wide + 5x Telephoto',
      battery: '4,685 mAh · 45W USB-C & 25W MagSafe',
      connectivity: '5G · Wi-Fi 7 · USB 3.2 Gen 2 · Dual eSIM',
      warranty: '1 Year Official International Warranty',
    },
    colors: ['Natural Titanium', 'Desert Titanium', 'Black Titanium', 'White Titanium'],
    storageOptions: ['256GB', '512GB', '1TB'],
    rating: 4.9,
    reviewCount: 142,
    featured: true,
    bestSeller: true,
    newArrival: true,
    trending: true,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'samsung-galaxy-s25-ultra',
    name: 'Samsung Galaxy S25 Ultra',
    brand: 'Samsung',
    category: 'Samsung',
    description:
      'Precision titanium frame housing an integrated S Pen, 200MP quad-telephoto ProVisual Engine, and anti-reflective Gorilla Armor 2 glass.',
    currencyCode: 'PKR',
    originalPrice: 399999,
    discountedPrice: 359999,
    stock: 22,
    images: [
      '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
      '/src/assets/images/hero_flagship_smartphones_1797408475834.jpg',
    ],
    specifications: {
      display: '6.9" Dynamic LTPO AMOLED 2X · 2600 nits',
      processor: 'Snapdragon 8 Elite for Galaxy',
      camera: '200MP Main + 50MP Periscope 5x + 50MP UW',
      battery: '5,000 mAh · 45W Wired · Wireless PowerShare',
      connectivity: '5G · Wi-Fi 7 · UWB · Integrated S Pen',
      warranty: '1 Year Ghani Certified Warranty',
    },
    colors: ['Titanium Black', 'Titanium Gray', 'Titanium Silverblue'],
    storageOptions: ['256GB', '512GB', '1TB'],
    rating: 4.8,
    reviewCount: 98,
    featured: true,
    bestSeller: true,
    newArrival: true,
    trending: true,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'ghani-chrono-watch-ultra',
    name: 'Apple Watch Ultra 2 — Gold Edition',
    brand: 'Apple',
    category: 'Smart Watches',
    description:
      'Aerospace-grade titanium and sapphire crystal smartwatch engineered for endurance, dual-frequency GPS, ECG telemetry, and 72-hour low-power mode.',
    currencyCode: 'PKR',
    originalPrice: 249999,
    discountedPrice: 229999,
    stock: 15,
    images: [
      '/src/assets/images/product_smartwatch_gold_1797408476579.jpg',
      '/src/assets/images/hero_flagship_smartphones_1797408475834.jpg',
    ],
    specifications: {
      display: '49mm LTPO2 OLED Sapphire Crystal · 3000 nits',
      processor: 'S9 SiP 64-bit Dual-Core + 4-Core Neural Engine',
      camera: 'Wrist-based ECG, SpO2 & Sleep Apnea Alerts',
      battery: 'Up to 36 hrs normal · 72 hrs Low Power',
      connectivity: 'LTE + GPS Dual-Frequency L1/L5 · 100m WR',
      warranty: '1 Year Official Warranty',
    },
    colors: ['Champagne Gold Titanium', 'Obsidian Titanium'],
    storageOptions: ['49mm GPS + Cellular'],
    rating: 4.9,
    reviewCount: 74,
    featured: true,
    bestSeller: true,
    newArrival: false,
    trending: true,
    specialOffer: false,
    isActive: true,
  },
  {
    id: 'airpods-pro-2-usbc',
    name: 'AirPods Pro (2nd Gen) USB-C',
    brand: 'Apple',
    category: 'AirPods & Earbuds',
    description:
      'Studio-caliber Active Noise Cancellation powered by the H2 chip, Adaptive Audio, Personalized Spatial Audio, and Precision Finding MagSafe case.',
    currencyCode: 'PKR',
    originalPrice: 74999,
    discountedPrice: 64999,
    stock: 40,
    images: [
      '/src/assets/images/product_wireless_earbuds_1797408476886.jpg',
      '/src/assets/images/hero_flagship_smartphones_1797408475834.jpg',
    ],
    specifications: {
      display: 'MagSafe Charging Case with U1 Speaker',
      processor: 'Apple H2 Headphone Chip',
      camera: '2x Active Noise Cancellation + Transparency',
      battery: '6 hrs listening · 30 hrs total with Case',
      connectivity: 'Bluetooth 5.3 · Lossless Audio (Vision Pro)',
      warranty: '1 Year Official Apple Warranty',
    },
    colors: ['Pearl White', 'Matte Obsidian Edition'],
    storageOptions: ['USB-C MagSafe'],
    rating: 4.9,
    reviewCount: 210,
    featured: true,
    bestSeller: true,
    newArrival: false,
    trending: true,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'xiaomi-15-ultra-leica',
    name: 'Xiaomi 15 Ultra Leica Edition',
    brand: 'Xiaomi',
    category: 'Xiaomi',
    description:
      'Co-engineered with Leica Summilux optics featuring a 1-inch main sensor, 200MP periscope telephoto, and 90W HyperCharge.',
    currencyCode: 'PKR',
    originalPrice: 319999,
    discountedPrice: 289999,
    stock: 14,
    images: [
      '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
      '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
    ],
    specifications: {
      display: '6.73" 2K LTPO AMOLED 120Hz · 3200 nits',
      processor: 'Snapdragon 8 Elite (3nm)',
      camera: '50MP 1-inch Leica Main + 200MP 4.3x Telephoto',
      battery: '5,410 mAh · 90W Wired + 80W Wireless',
      connectivity: '5G · Wi-Fi 7 · IR Blaster · IP68',
      warranty: '1 Year Global Warranty',
    },
    colors: ['Obsidian Black', 'Silver Chrome'],
    storageOptions: ['256GB', '512GB'],
    rating: 4.8,
    reviewCount: 53,
    featured: true,
    bestSeller: false,
    newArrival: true,
    trending: true,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'oppo-find-x8-pro',
    name: 'Oppo Find X8 Pro Hasselblad',
    brand: 'Oppo',
    category: 'Oppo',
    description:
      'Dual-periscope Hasselblad Master Camera system with quick-capture shutter button and ultra-dense Silicon-Carbon 5,910 mAh battery.',
    currencyCode: 'PKR',
    originalPrice: 289999,
    discountedPrice: 259999,
    stock: 11,
    images: [
      '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
      '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
    ],
    specifications: {
      display: '6.78" Micro-Curved LTPO AMOLED 120Hz',
      processor: 'MediaTek Dimensity 9400',
      camera: 'Quad 50MP Hasselblad Dual Periscope (3x & 6x)',
      battery: '5,910 mAh · 80W SuperVOOC + 50W AirVOOC',
      connectivity: '5G · Wi-Fi 7 · IP69 Water Resistance',
      warranty: '1 Year Official Warranty',
    },
    colors: ['Space Black', 'Pearl White'],
    storageOptions: ['256GB', '512GB'],
    rating: 4.7,
    reviewCount: 38,
    featured: false,
    bestSeller: false,
    newArrival: true,
    trending: false,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'vivo-x200-pro-zeiss',
    name: 'Vivo X200 Pro ZEISS APO',
    brand: 'Vivo',
    category: 'Vivo',
    description:
      'Equipped with the V3+ imaging chip and 200MP ZEISS APO telephoto lens for crisp concert, portrait, and low-light photography.',
    currencyCode: 'PKR',
    originalPrice: 279999,
    discountedPrice: 249999,
    stock: 16,
    images: [
      '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
      '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
    ],
    specifications: {
      display: '6.78" Zeiss Master Color LTPO AMOLED',
      processor: 'Dimensity 9400 + V3+ Imaging Chip',
      camera: '50MP Sony LYT-818 + 200MP ZEISS APO Telephoto',
      battery: '6,000 mAh · 90W FlashCharge',
      connectivity: '5G · Wi-Fi 7 · IP68/IP69',
      warranty: '1 Year Official Warranty',
    },
    colors: ['Titanium Gray', 'Carbon Black'],
    storageOptions: ['256GB', '512GB'],
    rating: 4.8,
    reviewCount: 41,
    featured: false,
    bestSeller: true,
    newArrival: true,
    trending: true,
    specialOffer: false,
    isActive: true,
  },
  {
    id: 'tecno-phantom-v-fold2',
    name: 'Tecno Phantom V Fold2 5G',
    brand: 'Tecno',
    category: 'Tecno',
    description:
      'Ultra-slim aerospace-hinge foldable flagship with dual 120Hz LTPO displays, LOEWE-inspired vegan finish, and Universal Tone portrait imaging.',
    currencyCode: 'PKR',
    originalPrice: 269999,
    discountedPrice: 234999,
    stock: 9,
    images: [
      '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
      '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
    ],
    specifications: {
      display: '7.85" 2K+ Foldable AMOLED + 6.42" Cover',
      processor: 'Dimensity 9000+ 5G Flagship SoC',
      camera: '50MP Main + 50MP 2x Portrait + 50MP UW',
      battery: '5,750 mAh · 70W Ultra Charge + 15W Wireless',
      connectivity: '5G · Dual SIM · Stylus Compatible',
      warranty: '1 Year Official Tecno Care',
    },
    colors: ['Karst Green', 'Rippling Blue'],
    storageOptions: ['512GB'],
    rating: 4.6,
    reviewCount: 27,
    featured: false,
    bestSeller: false,
    newArrival: true,
    trending: false,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'infinix-zero-ultra-40',
    name: 'Infinix Zero 40 5G Pro',
    brand: 'Infinix',
    category: 'Infinix',
    description:
      'Built for creators with 4K 60fps front and rear stabilization, GoPro mode integration, 144Hz curved AMOLED, and 20W magnetic wireless charging.',
    currencyCode: 'PKR',
    originalPrice: 129999,
    discountedPrice: 114999,
    stock: 25,
    images: [
      '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
      '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
    ],
    specifications: {
      display: '6.78" 144Hz 3D Curved AMOLED',
      processor: 'MediaTek Dimensity 8200 Ultimate',
      camera: '108MP OIS + 50MP UW + 50MP Selfie 4K60',
      battery: '5,000 mAh · 45W Wired + 20W Wireless MagCharge',
      connectivity: '5G · JBL Dual Speakers · NFC',
      warranty: '1 Year Official Warranty',
    },
    colors: ['Rock Black', 'Titanium'],
    storageOptions: ['256GB', '512GB'],
    rating: 4.6,
    reviewCount: 64,
    featured: false,
    bestSeller: true,
    newArrival: false,
    trending: true,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'realme-gt-7-pro',
    name: 'Realme GT 7 Pro',
    brand: 'Realme',
    category: 'Realme',
    description:
      'Underwater photography IP69 flagship powered by Snapdragon 8 Elite, 6,500 mAh Titan battery, and blazing 120W SuperVOOC charging.',
    currencyCode: 'PKR',
    originalPrice: 219999,
    discountedPrice: 194999,
    stock: 19,
    images: [
      '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
      '/src/assets/images/product_samsung_ultra_1797408476294.jpg',
    ],
    specifications: {
      display: '6.78" Eco² OLED Plus · 6500 nits Peak',
      processor: 'Snapdragon 8 Elite (3nm)',
      camera: '50MP Sony IMX906 OIS + 50MP 3x Periscope',
      battery: '6,500 mAh · 120W Ultra Charge (14 mins 50%)',
      connectivity: '5G · Wi-Fi 7 · IP69 Underwater Mode',
      warranty: '1 Year Official Warranty',
    },
    colors: ['Mars Orange', 'Galaxy Grey'],
    storageOptions: ['256GB', '512GB'],
    rating: 4.8,
    reviewCount: 49,
    featured: false,
    bestSeller: false,
    newArrival: true,
    trending: true,
    specialOffer: false,
    isActive: true,
  },
  {
    id: 'ghani-gan-100w-charger-kit',
    name: 'Ghani Pro 100W GaN Charger & Braided Cable',
    brand: 'Ghani Essentials',
    category: 'Chargers & Cables',
    description:
      'Anodized obsidian & champagne gold 3-port 100W GaN PD 3.1 desktop wall adapter paired with a 2m Kevlar-braided 240W USB-C cable.',
    currencyCode: 'PKR',
    originalPrice: 24999,
    discountedPrice: 18999,
    stock: 65,
    images: [
      '/src/assets/images/product_accessories_charger_1797408477610.jpg',
    ],
    specifications: {
      display: 'Anodized Aluminum Thermal Chassis',
      processor: 'GaN-III Smart Power Allocation IC',
      camera: '2x USB-C PD 3.1 (100W) + 1x USB-A QC 3.0',
      battery: 'Charges MacBook Pro & iPhone 16 simultaneously',
      connectivity: 'Includes 2m 240W Braided USB-C to USB-C Cable',
      warranty: '2 Year Replacement Warranty',
    },
    colors: ['Obsidian Gold', 'Matte Black'],
    storageOptions: ['100W US/UK/EU Kit'],
    rating: 4.9,
    reviewCount: 118,
    featured: true,
    bestSeller: true,
    newArrival: false,
    trending: true,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'magsafe-gold-powerbank-10k',
    name: 'Obsidian Gold 10,000mAh MagSafe Power Bank',
    brand: 'Ghani Essentials',
    category: 'Mobile Accessories',
    description:
      'Ultra-thin 12mm CNC-chamfered magnetic wireless power bank supporting Qi2 15W snap-on charging and 30W bidirectional USB-C fast charge.',
    currencyCode: 'PKR',
    originalPrice: 21999,
    discountedPrice: 16499,
    stock: 52,
    images: [
      '/src/assets/images/product_accessories_charger_1797408477610.jpg',
    ],
    specifications: {
      display: 'LED Precision Battery Indicator',
      processor: 'Qi2 Certified 15W Magnetic Alignment',
      camera: 'N52 Neodymium Array · Pass-Through Charging',
      battery: '10,000 mAh High-Density Li-Polymer',
      connectivity: 'USB-C 30W PD In/Out + Qi2 Wireless',
      warranty: '18 Month Replacement Warranty',
    },
    colors: ['Obsidian & Gold', 'Graphite'],
    storageOptions: ['10,000mAh Qi2'],
    rating: 4.8,
    reviewCount: 86,
    featured: false,
    bestSeller: true,
    newArrival: true,
    trending: false,
    specialOffer: true,
    isActive: true,
  },
  {
    id: 'iphone-16-pro-titanium',
    name: 'Apple iPhone 16 Pro',
    brand: 'Apple',
    category: 'Apple iPhone',
    description:
      'Compact 6.3-inch Super Retina XDR flagship with A18 Pro silicon, 5x tetraprism telephoto camera, and studio-quality four-mic array.',
    currencyCode: 'PKR',
    originalPrice: 349999,
    discountedPrice: 319999,
    stock: 20,
    images: [
      '/src/assets/images/product_iphone_titanium_1797408476746.jpg',
    ],
    specifications: {
      display: '6.3" Super Retina XDR 120Hz',
      processor: 'Apple A18 Pro',
      camera: '48MP Fusion + 48MP UW + 5x Telephoto',
      battery: 'Up to 27 hrs video playback',
      connectivity: '5G · Wi-Fi 7 · MagSafe 25W',
      warranty: '1 Year Official Apple Warranty',
    },
    colors: ['Natural Titanium', 'Desert Titanium', 'Black Titanium'],
    storageOptions: ['128GB', '256GB', '512GB'],
    rating: 4.9,
    reviewCount: 89,
    featured: false,
    bestSeller: true,
    newArrival: true,
    trending: false,
    specialOffer: false,
    isActive: true,
  },
  {
    id: 'galaxy-watch-ultra-titanium',
    name: 'Samsung Galaxy Watch Ultra',
    brand: 'Samsung',
    category: 'Smart Watches',
    description:
      'Cushion-design titanium smartwatch built with BioActive Sensor, AI energy score tracking, and 10ATM rugged endurance.',
    currencyCode: 'PKR',
    originalPrice: 189999,
    discountedPrice: 169999,
    stock: 13,
    images: [
      '/src/assets/images/product_smartwatch_gold_1797408476579.jpg',
    ],
    specifications: {
      display: '47mm Super AMOLED Sapphire Crystal',
      processor: 'Exynos W1000 (3nm 5-Core)',
      camera: 'BioActive Heart Rate, ECG & Body Composition',
      battery: '590 mAh · Up to 100 hrs Power Saving',
      connectivity: 'LTE + Dual-Frequency GPS · 10ATM',
      warranty: '1 Year Official Samsung Warranty',
    },
    colors: ['Titanium Gray', 'Titanium Silver'],
    storageOptions: ['47mm LTE'],
    rating: 4.8,
    reviewCount: 44,
    featured: false,
    bestSeller: false,
    newArrival: true,
    trending: true,
    specialOffer: true,
    isActive: true,
  },
];

export const DEFAULT_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    productId: 'iphone-16-pro-max',
    userId: 'verified-buyer-1',
    authorName: 'Tariq Al-Mansoor',
    rating: 5,
    comment: 'Ordered the Natural Titanium 512GB with Cash on Delivery. Sealed official unit arrived within 24 hours with crisp packaging.',
    isPublished: true,
  },
  {
    id: 'rev-2',
    productId: 'samsung-galaxy-s25-ultra',
    userId: 'verified-buyer-2',
    authorName: 'Zainab Khalid',
    rating: 5,
    comment: 'Upgraded from S23 Ultra. The anti-reflective screen and S Pen responsiveness are unmatched, and WhatsApp order updates were instant.',
    isPublished: true,
  },
  {
    id: 'rev-3',
    productId: 'ghani-chrono-watch-ultra',
    userId: 'verified-buyer-3',
    authorName: 'Omar Farooq',
    rating: 5,
    comment: 'Genuine flagship timepiece with international warranty verification right out of the box. GHANI-ONLINE STORE is my go-to store.',
    isPublished: true,
  },
];

export const FEATURED_BRANDS = DEFAULT_BRANDS;
