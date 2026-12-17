import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronLeft,
  ChevronRight,
  Check,
  Edit3,
  Eye,
  EyeOff,
  History,
  ImagePlus,
  Minus,
  Package,
  Plus,
  Smartphone,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStore, type AdminModuleKey } from '../../context/StoreContext';
import type { Brand, Category, Product, StockMovementType } from '../../types';
import { ProductImage } from '../ProductVisual';

interface AdminCatalogSectionProps {
  mode: 'products' | 'add_mobile' | 'categories' | 'brands' | 'inventory' | 'reviews';
  onNavigateTab?: (tab: AdminModuleKey) => void;
  onRequestConfirm: (title: string, message: string, onConfirm: () => Promise<void>) => void;
}

const RAM_PRESETS = ['4GB', '6GB', '8GB', '12GB', '16GB', '24GB'];
const STORAGE_PRESETS = ['64GB', '128GB', '256GB', '512GB', '1TB', '2TB'];
const COLOR_PRESETS = [
  'Obsidian Black',
  'Natural Titanium',
  'Titanium Silver',
  'Desert Gold',
  'Midnight Blue',
  'Pearl White',
];

function parseCsvList(input: string): string[] {
  return input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function toggleChipValue(currentCsv: string, chip: string): string {
  const list = parseCsvList(currentCsv);
  const exists = list.some((item) => item.toLowerCase() === chip.toLowerCase());
  const next = exists
    ? list.filter((item) => item.toLowerCase() !== chip.toLowerCase())
    : [...list, chip];
  return next.join(', ');
}

export function AdminCatalogSection({
  mode,
  onNavigateTab,
  onRequestConfirm,
}: AdminCatalogSectionProps) {
  const {
    allProductsForAdmin,
    allCategoriesForAdmin,
    allBrandsForAdmin,
    firestoreReviewsList,
    stockMovements,
    saveProduct,
    updateProductPartial,
    adjustProductStock,
    deleteProduct,
    uploadProductImage,
    saveCategory,
    deleteCategory,
    saveBrand,
    deleteBrand,
    deleteReview,
    formatPrice,
    legacyNonPkrProducts,
    isSuperAdmin,
    notify,
  } = useStore();

  // Products & Inventory Filters
  const [prodSearch, setProdSearch] = useState('');
  const [prodCategoryFilter, setProdCategoryFilter] = useState('All');
  const [invFilter, setInvFilter] = useState<'all' | 'low' | 'out' | 'published' | 'hidden'>('all');
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null);
  const [movementProductFilter, setMovementProductFilter] = useState<string>('All');
  const savingFormRef = useRef(false);
  const stockLockRef = useRef<Set<string>>(new Set());
  const initialEditStockRef = useRef<number | null>(null);

  // Shared Product / Add Mobile Form State
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [pName, setPName] = useState('');
  const [pNameUr, setPNameUr] = useState('');
  const [pNameAr, setPNameAr] = useState('');
  const [pModelNumber, setPModelNumber] = useState('');
  const [pBrand, setPBrand] = useState(allBrandsForAdmin[0]?.name || 'Apple');
  const [useCustomBrand, setUseCustomBrand] = useState(false);
  const [pCategory, setPCategory] = useState(allCategoriesForAdmin[0]?.name || 'Apple iPhone');
  const [pDescription, setPDescription] = useState('');
  const [pDescriptionUr, setPDescriptionUr] = useState('');
  const [pDescriptionAr, setPDescriptionAr] = useState('');
  const [pPurchasePrice, setPPurchasePrice] = useState('215000');
  const [pOriginalPrice, setPOriginalPrice] = useState('285000');
  const [pDiscountedPrice, setPDiscountedPrice] = useState('259000');
  const [pStock, setPStock] = useState('15');
  const [pCondition, setPCondition] = useState<'New' | 'Used'>('New');
  const [pBatteryHealth, setPBatteryHealth] = useState('');
  const [pColors, setPColors] = useState('Obsidian Black, Natural Titanium');
  const [pRam, setPRam] = useState('8GB, 12GB');
  const [pStorage, setPStorage] = useState('256GB, 512GB');
  const [pImages, setPImages] = useState<string[]>([]);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [pSpecs, setPSpecs] = useState({
    display: '',
    processor: '',
    ram: '',
    camera: '',
    battery: '',
    connectivity: '',
    warranty: '1 Year Official Warranty',
  });
  const [pFlags, setPFlags] = useState({
    featured: false,
    bestSeller: false,
    newArrival: true,
    trending: false,
    specialOffer: false,
    isActive: true,
  });
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('1');
  const [catActive, setCatActive] = useState(true);
  const [editingCatId, setEditingCatId] = useState<string | undefined>(undefined);

  // Brand Form
  const [brandName, setBrandName] = useState('');
  const [brandCategory, setBrandCategory] = useState('Apple iPhone');
  const [brandTagline, setBrandTagline] = useState('');
  const [brandFeatured, setBrandFeatured] = useState(true);
  const [brandActive, setBrandActive] = useState(true);
  const [editingBrandId, setEditingBrandId] = useState<string | undefined>(undefined);

  const resetFormToBlank = () => {
    initialEditStockRef.current = null;
    setEditingProduct(null);
    setPName('');
    setPNameUr('');
    setPNameAr('');
    setPModelNumber('');
    setPBrand(allBrandsForAdmin[0]?.name || 'Apple');
    setUseCustomBrand(false);
    setPCategory(allCategoriesForAdmin[0]?.name || 'Apple iPhone');
    setPDescription('');
    setPDescriptionUr('');
    setPDescriptionAr('');
    setPPurchasePrice('215000');
    setPOriginalPrice('285000');
    setPDiscountedPrice('259000');
    setPStock('15');
    setPCondition('New');
    setPBatteryHealth('');
    setPColors('Obsidian Black, Natural Titanium');
    setPRam('8GB, 12GB');
    setPStorage('256GB, 512GB');
    setPImages([]);
    setPSpecs({
      display: '',
      processor: '',
      ram: '',
      camera: '',
      battery: '',
      connectivity: '',
      warranty: '1 Year Official Warranty',
    });
    setPFlags({
      featured: false,
      bestSeller: false,
      newArrival: true,
      trending: false,
      specialOffer: false,
      isActive: true,
    });
  };

  // Ensure blank slate whenever entering dedicated 'add_mobile' mode from another product edit
  React.useEffect(() => {
    if (mode === 'add_mobile') {
      resetFormToBlank();
    }
  }, [mode]);

  const openNewProductModal = () => {
    resetFormToBlank();
    setEditingProduct({});
  };

  const openEditProductModal = (prod: Product) => {
    initialEditStockRef.current = Math.max(0, Math.floor(Number(prod.stock ?? 0)));
    setEditingProduct(prod);
    setPName(prod.name);
    setPNameUr(prod.nameUr || '');
    setPNameAr(prod.nameAr || '');
    setPModelNumber(prod.modelNumber || '');
    const knownBrand = allBrandsForAdmin.some(
      (b) => b.name.toLowerCase() === prod.brand.toLowerCase()
    );
    setUseCustomBrand(!knownBrand);
    setPBrand(prod.brand);
    setPCategory(prod.category);
    setPDescription(prod.description);
    setPDescriptionUr(prod.descriptionUr || '');
    setPDescriptionAr(prod.descriptionAr || '');
    setPPurchasePrice(prod.purchasePrice !== undefined ? String(prod.purchasePrice) : '');
    setPOriginalPrice(String(prod.originalPrice));
    setPDiscountedPrice(String(prod.discountedPrice));
    setPStock(String(initialEditStockRef.current));
    setPCondition(prod.condition || 'New');
    setPBatteryHealth(prod.batteryHealth || '');
    setPColors(prod.colors.join(', '));
    setPRam((prod.ramOptions || []).join(', '));
    setPStorage(prod.storageOptions.join(', '));
    setPImages(prod.images.length > 0 ? prod.images : []);
    setPSpecs({
      display: prod.specifications.display || '',
      processor: prod.specifications.processor || '',
      ram: prod.specifications.ram || '',
      camera: prod.specifications.camera || '',
      battery: prod.specifications.battery || '',
      connectivity: prod.specifications.connectivity || '',
      warranty: prod.specifications.warranty || '1 Year Official Warranty',
    });
    setPFlags({
      featured: prod.featured,
      bestSeller: prod.bestSeller,
      newArrival: prod.newArrival,
      trending: prod.trending,
      specialOffer: prod.specialOffer,
      isActive: prod.isActive,
    });
  };

  const startCamera = async () => {
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      notify('Unable to access camera. Check device camera permissions or use file upload.', 'error');
      setShowCameraModal(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setShowCameraModal(false);
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `camera_capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
      setUploadingImg(true);
      try {
        const url = await uploadProductImage(file, editingProduct?.id || 'mobiles');
        setPImages((prev) => [...prev.slice(0, 7), url]);
        notify('Photo captured & uploaded to Cloudinary successfully.', 'success');
        stopCamera();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed.';
        notify(msg, 'error');
      } finally {
        setUploadingImg(false);
      }
    }, 'image/jpeg', 0.92);
  };

  const moveImage = (index: number, direction: 'left' | 'right') => {
    const nextIdx = direction === 'left' ? index - 1 : index + 1;
    if (nextIdx < 0 || nextIdx >= pImages.length) return;
    const copy = [...pImages];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setPImages(copy);
  };

  const handleSaveProductSubmit = async (e: React.FormEvent, stayOnPage = false) => {
    e.preventDefault();
    if (savingFormRef.current) return;

    const cleanName = pName.trim();
    const cleanDescription = pDescription.trim();
    const parsedOriginal = Number(pOriginalPrice);
    const parsedDiscounted =
      pDiscountedPrice.trim() === '' ? parsedOriginal : Number(pDiscountedPrice);
    const parsedPurchase =
      pPurchasePrice.trim() === '' ? undefined : Number(pPurchasePrice);

    if (cleanName.length < 2) {
      notify('Product name must be at least 2 characters.', 'error');
      return;
    }
    if (cleanDescription.length < 5) {
      notify('Product description must be at least 5 characters.', 'error');
      return;
    }
    if (!Number.isFinite(parsedOriginal) || parsedOriginal <= 0) {
      notify('Regular selling price must be greater than 0.', 'error');
      return;
    }
    if (!Number.isFinite(parsedDiscounted) || parsedDiscounted < 0 || parsedDiscounted > parsedOriginal) {
      notify('Discount price must be between 0 and the regular selling price.', 'error');
      return;
    }
    if (parsedPurchase !== undefined && (!Number.isFinite(parsedPurchase) || parsedPurchase < 0)) {
      notify('Purchase price must be 0 or greater.', 'error');
      return;
    }
    if (pImages.length === 0) {
      notify('Add at least one product image before saving.', 'error');
      return;
    }

    const isEditingExisting = Boolean(editingProduct?.id);
    const trimmedStock = pStock.trim();
    const parsedStockNum = trimmedStock === '' ? NaN : Math.floor(Number(trimmedStock));

    if (!isEditingExisting) {
      if (trimmedStock === '' || !Number.isFinite(parsedStockNum) || parsedStockNum < 0) {
        notify('Enter a valid starting stock quantity (0 or greater).', 'error');
        return;
      }
    } else if (trimmedStock !== '' && (!Number.isFinite(parsedStockNum) || parsedStockNum < 0)) {
      notify('Stock quantity must be 0 or greater.', 'error');
      return;
    }

    // Preserve live Firestore stock whenever editing a product and stock wasn't explicitly changed
    const stockExplicitlyChanged =
      isEditingExisting &&
      trimmedStock !== '' &&
      Number.isFinite(parsedStockNum) &&
      initialEditStockRef.current !== null &&
      parsedStockNum !== initialEditStockRef.current;

    const cleanedSpecs: Record<string, string> = {};
    Object.entries(pSpecs).forEach(([k, v]) => {
      if (v.trim()) cleanedSpecs[k] = v.trim();
    });
    const parsedRam = parseCsvList(pRam);
    if (!cleanedSpecs.ram && parsedRam.length > 0) {
      cleanedSpecs.ram = parsedRam.join(' / ');
    }

    savingFormRef.current = true;
    setSavingProduct(true);
    try {
      await saveProduct(
        {
          id: editingProduct?.id,
          name: cleanName,
          nameUr: pNameUr.trim() || undefined,
          nameAr: pNameAr.trim() || undefined,
          modelNumber: pModelNumber.trim() || undefined,
          brand: pBrand.trim() || 'Apple',
          category: pCategory,
          description: cleanDescription,
          descriptionUr: pDescriptionUr.trim() || undefined,
          descriptionAr: pDescriptionAr.trim() || undefined,
          purchasePrice: parsedPurchase !== undefined ? Math.max(0, parsedPurchase) : undefined,
          originalPrice: parsedOriginal,
          discountedPrice: parsedDiscounted,
          currencyCode: 'PKR',
          ...(isEditingExisting
            ? stockExplicitlyChanged
              ? { stock: parsedStockNum }
              : { stock: undefined }
            : { stock: parsedStockNum }),
          images: pImages.length > 0 ? pImages : ['https://images.unsplash.com/photo-1511707171634-5f897ff02aa9'],
          condition: pCondition,
          batteryHealth: pBatteryHealth.trim() || undefined,
          specifications: cleanedSpecs,
          colors: parseCsvList(pColors),
          ramOptions: parsedRam,
          storageOptions: parseCsvList(pStorage),
          rating: editingProduct?.rating ?? 4.9,
          reviewCount: editingProduct?.reviewCount ?? 1,
          ...pFlags,
        },
        isEditingExisting
          ? {
              preserveExistingStock: !stockExplicitlyChanged,
              stockReason: stockExplicitlyChanged
                ? 'Updated stock inside Product Editor'
                : undefined,
            }
          : undefined
      );

      if (mode === 'add_mobile') {
        resetFormToBlank();
        if (!stayOnPage && onNavigateTab) {
          onNavigateTab('products');
        }
      } else {
        initialEditStockRef.current = null;
        setEditingProduct(null);
      }
    } catch {
      // Keep modal/form intact so the admin never loses edits on validation or Firestore error
    } finally {
      savingFormRef.current = false;
      setSavingProduct(false);
    }
  };

  const handleToggleProductField = async (
    prod: Product,
    field: 'featured' | 'bestSeller' | 'isActive',
    actionLabel: string
  ) => {
    if (updatingProductId === prod.id) return;
    setUpdatingProductId(prod.id);
    try {
      await updateProductPartial(
        prod.id,
        { [field]: !prod[field] },
        actionLabel
      );
    } catch {
      // Notification handled by StoreContext
    } finally {
      setUpdatingProductId(null);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return allProductsForAdmin.filter((p) => {
      if (prodCategoryFilter !== 'All' && p.category !== prodCategoryFilter) return false;
      if (q && !`${p.name} ${p.modelNumber || ''} ${p.brand} ${p.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allProductsForAdmin, prodSearch, prodCategoryFilter]);

  const inventoryItems = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return allProductsForAdmin.filter((p) => {
      if (invFilter === 'low' && !(p.stock > 0 && p.stock <= 5)) return false;
      if (invFilter === 'out' && p.stock > 0) return false;
      if (invFilter === 'published' && !p.isActive) return false;
      if (invFilter === 'hidden' && p.isActive) return false;
      if (q && !`${p.name} ${p.modelNumber || ''} ${p.brand} ${p.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allProductsForAdmin, prodSearch, invFilter]);

  const inventorySummary = useMemo(() => {
    const totalUnits = allProductsForAdmin.reduce((s, p) => s + (p.stock || 0), 0);
    const outOfStock = allProductsForAdmin.filter((p) => p.stock <= 0).length;
    const lowStock = allProductsForAdmin.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const retailValue = allProductsForAdmin.reduce(
      (s, p) => s + (p.stock || 0) * (p.discountedPrice || 0),
      0
    );
    return { totalUnits, outOfStock, lowStock, retailValue };
  }, [allProductsForAdmin]);

  const renderProductFormFields = () => {
    const origNum = Number(pOriginalPrice) || 0;
    const discNum = Number(pDiscountedPrice) || 0;
    const costNum = Number(pPurchasePrice) || 0;
    const discountPct = origNum > 0 && discNum < origNum ? Math.round(((origNum - discNum) / origNum) * 100) : 0;
    const margin = discNum > 0 && costNum > 0 ? discNum - costNum : null;

    return (
      <>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Mobile / Product Name *</label>
            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="e.g. iPhone 16 Pro Max, Galaxy S25 Ultra"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Model Number</label>
            <input
              type="text"
              value={pModelNumber}
              onChange={(e) => setPModelNumber(e.target.value)}
              placeholder="e.g. A3296 / SM-S938B"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm font-mono"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold">Brand *</label>
              <button
                type="button"
                onClick={() => setUseCustomBrand((v) => !v)}
                className="text-[11px] font-medium text-[#DC2626] hover:underline cursor-pointer"
              >
                {useCustomBrand ? 'Choose Existing' : '+ Custom Brand'}
              </button>
            </div>
            {useCustomBrand || allBrandsForAdmin.length === 0 ? (
              <input
                type="text"
                required
                value={pBrand}
                onChange={(e) => setPBrand(e.target.value)}
                placeholder="Enter brand name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
              />
            ) : (
              <select
                value={pBrand}
                onChange={(e) => setPBrand(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm bg-white"
              >
                {allBrandsForAdmin.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Category *</label>
            <select
              value={pCategory}
              onChange={(e) => setPCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm bg-white"
            >
              {allCategoriesForAdmin.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Available Quantity (Stock) {!editingProduct?.id ? '*' : ''}
            </label>
            <input
              type="number"
              required={!editingProduct?.id}
              min={0}
              value={pStock}
              onChange={(e) => setPStock(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
            {editingProduct?.id && (
              <p className="text-[11px] text-[#71717A] mt-1">
                Live stock: <span className="font-semibold text-[#09090B]">{editingProduct.stock ?? 0}</span>. Leave unchanged to preserve live stock while editing details.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Condition *</label>
            <select
              value={pCondition}
              onChange={(e) => setPCondition(e.target.value as 'New' | 'Used')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm bg-white"
            >
              <option value="New">Brand New (Box Pack)</option>
              <option value="Used">Used / PTA Approved / Pinned</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Battery Health (Optional)</label>
            <input
              type="text"
              value={pBatteryHealth}
              onChange={(e) => setPBatteryHealth(e.target.value)}
              placeholder="e.g. 95% / Original"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>

          {/* Pricing Section (PKR) */}
          <div>
            <label className="block text-xs font-semibold mb-1">Purchase Price (Cost in PKR)</label>
            <input
              type="number"
              min={0}
              step="any"
              value={pPurchasePrice}
              onChange={(e) => setPPurchasePrice(e.target.value)}
              placeholder="Wholesale / Cost (Rs.)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm ltr-price"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Selling Price (Regular PKR) *</label>
            <input
              type="number"
              required
              min={1}
              step="any"
              value={pOriginalPrice}
              onChange={(e) => setPOriginalPrice(e.target.value)}
              placeholder="e.g. 285000"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm ltr-price"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Discount Price (Live PKR Price){' '}
              {discountPct > 0 && (
                <span className="text-emerald-700 font-semibold">(-{discountPct}%)</span>
              )}
            </label>
            <input
              type="number"
              required
              min={0}
              step="any"
              value={pDiscountedPrice}
              onChange={(e) => setPDiscountedPrice(e.target.value)}
              placeholder="e.g. 259000"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm ltr-price"
            />
            {margin !== null && (
              <p className="text-[11px] text-[#71717A] mt-1">
                Est. profit per unit:{' '}
                <span className={`${margin >= 0 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'} ltr-price`}>
                  {formatPrice(margin)}
                </span>
              </p>
            )}
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold mb-1">Description (English) *</label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={pDescription}
              onChange={(e) => setPDescription(e.target.value)}
              placeholder="Highlight key flagship features, camera system, processor, and warranty details..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
            />
          </div>

          {/* Optional Urdu & Arabic Product Translations */}
          <div className="sm:col-span-2 lg:col-span-3 p-4 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">
              Urdu &amp; Arabic Product Translations (Optional)
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium mb-1">Urdu Product Name</label>
                <input
                  type="text"
                  dir="rtl"
                  value={pNameUr}
                  onChange={(e) => setPNameUr(e.target.value)}
                  placeholder="اردو میں پروڈکٹ کا نام (اختیاری)"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Arabic Product Name</label>
                <input
                  type="text"
                  dir="rtl"
                  value={pNameAr}
                  onChange={(e) => setPNameAr(e.target.value)}
                  placeholder="اسم المنتج بالعربية (اختياري)"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Urdu Description</label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={pDescriptionUr}
                  onChange={(e) => setPDescriptionUr(e.target.value)}
                  placeholder="اردو میں مختصر تفصیل..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Arabic Description</label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={pDescriptionAr}
                  onChange={(e) => setPDescriptionAr(e.target.value)}
                  placeholder="وصف مختصر باللغة العربية..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RAM, Storage & Color Variants */}
        <div className="pt-4 border-t border-[#E4E4E7] grid lg:grid-cols-3 gap-5">
          <div className="space-y-2">
            <label className="block text-xs font-semibold">RAM Options</label>
            <div className="flex flex-wrap gap-1.5">
              {RAM_PRESETS.map((ram) => {
                const active = parseCsvList(pRam).some((r) => r.toLowerCase() === ram.toLowerCase());
                return (
                  <button
                    key={ram}
                    type="button"
                    onClick={() => setPRam((prev) => toggleChipValue(prev, ram))}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                      active
                        ? 'bg-[#09090B] text-white border-[#DC2626]'
                        : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7]'
                    }`}
                  >
                    {ram}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={pRam}
              onChange={(e) => setPRam(e.target.value)}
              placeholder="e.g. 8GB, 12GB, 16GB"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold">Storage Options</label>
            <div className="flex flex-wrap gap-1.5">
              {STORAGE_PRESETS.map((st) => {
                const active = parseCsvList(pStorage).some(
                  (s) => s.toLowerCase() === st.toLowerCase()
                );
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPStorage((prev) => toggleChipValue(prev, st))}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                      active
                        ? 'bg-[#09090B] text-white border-[#DC2626]'
                        : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7]'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={pStorage}
              onChange={(e) => setPStorage(e.target.value)}
              placeholder="e.g. 128GB, 256GB, 512GB"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold">Color Options</label>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_PRESETS.map((clr) => {
                const active = parseCsvList(pColors).some(
                  (c) => c.toLowerCase() === clr.toLowerCase()
                );
                return (
                  <button
                    key={clr}
                    type="button"
                    onClick={() => setPColors((prev) => toggleChipValue(prev, clr))}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                      active
                        ? 'bg-[#09090B] text-white border-[#09090B]'
                        : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7]'
                    }`}
                  >
                    {clr}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={pColors}
              onChange={(e) => setPColors(e.target.value)}
              placeholder="e.g. Natural Titanium, Black"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
            />
          </div>
        </div>

        {/* Multi-Image Upload, Camera & Gallery */}
        <div className="pt-4 border-t border-[#E4E4E7] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#09090B]">
                Product Photos ({pImages.length}/8)
              </p>
              <p className="text-[11px] text-[#71717A]">
                First image is the main storefront picture. Use camera or choose files from your device.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Take Photo (Camera)
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] cursor-pointer">
                <Upload className="w-4 h-4" />
                {uploadingImg ? 'Uploading...' : 'Choose from Gallery / Computer'}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0) return;
                    setUploadingImg(true);
                    let count = 0;
                    try {
                      for (const file of files.slice(0, 8)) {
                        const url = await uploadProductImage(file, editingProduct?.id || 'mobiles');
                        setPImages((prev) => [...prev.slice(0, 7), url]);
                        count++;
                      }
                      if (count > 0) notify(`${count} image(s) uploaded via Cloudinary.`, 'success');
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : 'Upload failed.';
                      notify(msg, 'error');
                    } finally {
                      setUploadingImg(false);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {pImages.length === 0 ? (
            <div className="p-8 rounded-2xl border-2 border-dashed border-[#E4E4E7] bg-[#FAFAFA] text-center space-y-2">
              <Camera className="w-8 h-8 text-[#A1A1AA] mx-auto" />
              <p className="text-xs font-semibold text-[#09090B]">No photos added yet</p>
              <p className="text-[11px] text-[#71717A]">
                Capture photos with your camera or select pictures from your gallery.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {pImages.map((img, i) => (
                <div
                  key={`${img}-${i}`}
                  className="relative group aspect-[4/3] rounded-xl overflow-hidden border border-[#E4E4E7] bg-[#F4F4F5]"
                >
                  <ProductImage src={img} alt={`Product ${i + 1}`} />
                  {i === 0 && (
                    <span className="absolute top-2 start-2 px-2 py-0.5 rounded bg-[#09090B] text-white text-[10px] font-bold">
                      Main Photo
                    </span>
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => moveImage(i, 'left')}
                        title="Move Left"
                        className="p-1.5 rounded-lg bg-white text-[#09090B] hover:bg-zinc-100 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {i < pImages.length - 1 && (
                      <button
                        type="button"
                        onClick={() => moveImage(i, 'right')}
                        title="Move Right"
                        className="p-1.5 rounded-lg bg-white text-[#09090B] hover:bg-zinc-100 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPImages((prev) => prev.filter((_, idx) => idx !== i))}
                      title="Delete Photo"
                      className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Camera Modal */}
        {showCameraModal && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={stopCamera}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#09090B] border border-white/15 rounded-2xl max-w-lg w-full p-6 text-white space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#DC2626]" />
                  Take Product Photo
                </h3>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-black relative border border-white/10">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 rounded-lg border border-white/20 text-xs font-semibold text-zinc-300 hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={uploadingImg}
                  onClick={() => void capturePhoto()}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] disabled:opacity-50 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {uploadingImg ? 'Uploading to Cloudinary...' : 'Capture & Upload Photo'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Technical Specifications */}
        <div className="pt-4 border-t border-[#E4E4E7]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] mb-3">
            Technical Specifications
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(pSpecs).map(([key, val]) => (
              <div key={key}>
                <label className="block text-xs font-semibold capitalize mb-1">{key}</label>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => setPSpecs((prev) => ({ ...prev, [key]: e.target.value }))}
                  placeholder={
                    key === 'display'
                      ? 'e.g. 6.9" LTPO OLED 120Hz'
                      : key === 'processor'
                      ? 'e.g. A18 Pro / Snapdragon 8 Elite'
                      : key === 'camera'
                      ? 'e.g. 48MP Triple ProRAW'
                      : key === 'battery'
                      ? 'e.g. 5000mAh 45W Fast Charge'
                      : ''
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Merchandising & Visibility Flags */}
        <div className="pt-4 border-t border-[#E4E4E7] flex flex-wrap items-center gap-4 text-xs font-medium">
          {(
            [
              ['isActive', 'Publish Immediately on Live Website'],
              ['featured', 'Featured'],
              ['bestSeller', 'Best Seller'],
              ['newArrival', 'New Arrival'],
              ['trending', 'Trending'],
              ['specialOffer', 'Special Offer'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pFlags[k]}
                onChange={(e) => setPFlags((prev) => ({ ...prev, [k]: e.target.checked }))}
              />
              <span className={k === 'isActive' ? 'font-semibold text-emerald-800' : ''}>
                {label}
              </span>
            </label>
          ))}
        </div>
      </>
    );
  };

  // ==================== 3. ADD NEW MOBILE (DEDICATED FORM) ====================
  if (mode === 'add_mobile') {
    return (
      <form
        onSubmit={(e) => void handleSaveProductSubmit(e, false)}
        className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 space-y-6 max-w-5xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#09090B] text-[#EF4444] flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#09090B]">
                Add New Mobile or Electronics Product
              </h2>
              <p className="text-xs text-[#71717A]">
                Published items immediately go live on your GHANI-ONLINE STORE storefront.
              </p>
            </div>
          </div>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="px-3.5 py-2 rounded-lg border border-[#E4E4E7] text-xs font-semibold text-[#52525B] hover:text-[#09090B] cursor-pointer"
            >
              View All Products ({allProductsForAdmin.length})
            </button>
          )}
        </div>

        {renderProductFormFields()}

        <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-[#E4E4E7]">
          <button
            type="button"
            onClick={resetFormToBlank}
            className="px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-xs font-medium cursor-pointer"
          >
            Reset Form
          </button>
          <button
            type="button"
            disabled={savingProduct}
            onClick={(e) => {
              const form = e.currentTarget.form;
              if (form && form.reportValidity()) {
                void handleSaveProductSubmit(e as unknown as React.FormEvent, true);
              }
            }}
            className="px-5 py-2.5 rounded-lg border border-[#09090B] text-xs font-semibold text-[#09090B] hover:bg-[#F4F4F5] disabled:opacity-60 cursor-pointer"
          >
            {savingProduct ? 'Saving...' : 'Save & Add Another'}
          </button>
          <button
            type="submit"
            disabled={savingProduct}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] disabled:opacity-60 cursor-pointer"
          >
            <Check className="w-4 h-4 text-[#EF4444]" />
            {savingProduct ? 'Publishing...' : 'Save & Publish Mobile'}
          </button>
        </div>
      </form>
    );
  }

  // ==================== REVIEWS MODERATION ====================
  if (mode === 'reviews') {
    return (
      <div className="bg-white border border-[#E4E4E7] rounded-2xl divide-y divide-[#F4F4F5]">
        {firestoreReviewsList.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#71717A]">
            No customer-submitted reviews in Firestore yet.
          </p>
        ) : (
          firestoreReviewsList.map((rev) => (
            <div key={rev.id} className="p-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#09090B] flex items-center gap-2">
                  <span>{rev.authorName}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-[#DC2626]">
                    <Star className="w-3.5 h-3.5 fill-[#DC2626] text-[#DC2626]" />
                    {rev.rating}.0 / 5
                  </span>
                </p>
                <p className="text-xs text-[#71717A] mb-1">Product ID: {rev.productId}</p>
                <p className="text-sm text-[#3F3F46]">{rev.comment}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onRequestConfirm(
                    'Delete Customer Review',
                    `Remove review by ${rev.authorName}?`,
                    () => deleteReview(rev.id)
                  )
                }
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                aria-label="Delete review"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    );
  }

  // ==================== 4. CATEGORIES MANAGEMENT ====================
  if (mode === 'categories') {
    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-2xl divide-y divide-[#F4F4F5]">
          {allCategoriesForAdmin.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-sm text-[#09090B]">
                  {c.displayOrder}. {c.name}{' '}
                  {!c.isActive && <span className="text-xs text-red-600">(Hidden)</span>}
                </p>
                <p className="text-xs text-[#71717A]">{c.description}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(c.id);
                    setCatName(c.name);
                    setCatDesc(c.description);
                    setCatOrder(String(c.displayOrder));
                    setCatActive(c.isActive);
                  }}
                  className="p-2 rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRequestConfirm(
                      'Delete Category',
                      `Delete category "${c.name}"?`,
                      () => deleteCategory(c.id)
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
            await saveCategory({
              id: editingCatId,
              name: catName,
              slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              description: catDesc,
              displayOrder: Number(catOrder) || 1,
              isActive: catActive,
            } as Omit<Category, 'createdAt' | 'updatedAt'>);
            setEditingCatId(undefined);
            setCatName('');
            setCatDesc('');
            setCatActive(true);
          }}
          className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#09090B]">
            {editingCatId ? 'Edit Category' : 'Add Category'}
          </h2>
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Category Name"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
          <input
            type="text"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Short description"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
          <input
            type="number"
            min={1}
            value={catOrder}
            onChange={(e) => setCatOrder(e.target.value)}
            placeholder="Display order"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={catActive}
              onChange={(e) => setCatActive(e.target.checked)}
            />
            Category Published on Storefront
          </label>
          <div className="flex gap-2">
            {editingCatId && (
              <button
                type="button"
                onClick={() => {
                  setEditingCatId(undefined);
                  setCatName('');
                  setCatDesc('');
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
              Save Category
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ==================== 5. BRANDS MANAGEMENT ====================
  if (mode === 'brands') {
    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-2xl divide-y divide-[#F4F4F5]">
          {allBrandsForAdmin.map((br) => (
            <div key={br.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-sm text-[#09090B]">
                  {br.name}{' '}
                  <span className="text-xs font-normal text-[#71717A]">· {br.tagline}</span>
                </p>
                <p className="text-xs text-[#71717A]">
                  Category: {br.category} · {br.isFeatured ? 'Featured on Homepage' : 'Standard'} ·{' '}
                  {br.isActive ? 'Active' : 'Hidden'}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBrandId(br.id);
                    setBrandName(br.name);
                    setBrandCategory(br.category);
                    setBrandTagline(br.tagline);
                    setBrandFeatured(br.isFeatured);
                    setBrandActive(br.isActive);
                  }}
                  className="p-2 rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRequestConfirm(
                      'Delete Brand',
                      `Remove brand "${br.name}"?`,
                      () => deleteBrand(br.id)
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
            await saveBrand({
              id: editingBrandId,
              name: brandName,
              category: brandCategory,
              tagline: brandTagline,
              isFeatured: brandFeatured,
              isActive: brandActive,
            } as Omit<Brand, 'createdAt' | 'updatedAt'>);
            setEditingBrandId(undefined);
            setBrandName('');
            setBrandTagline('');
          }}
          className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#09090B]">
            {editingBrandId ? 'Edit Brand' : 'Add Brand'}
          </h2>
          <input
            type="text"
            required
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Brand Name (e.g. Apple, Samsung, Google)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
          <input
            type="text"
            value={brandTagline}
            onChange={(e) => setBrandTagline(e.target.value)}
            placeholder="Tagline (e.g. Titanium & Silicon)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
          <input
            type="text"
            value={brandCategory}
            onChange={(e) => setBrandCategory(e.target.value)}
            placeholder="Primary Category"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm"
          />
          <div className="flex flex-wrap gap-4 text-xs font-medium">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={brandFeatured}
                onChange={(e) => setBrandFeatured(e.target.checked)}
              />
              Featured on Homepage
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={brandActive}
                onChange={(e) => setBrandActive(e.target.checked)}
              />
              Active
            </label>
          </div>
          <div className="flex gap-2">
            {editingBrandId && (
              <button
                type="button"
                onClick={() => {
                  setEditingBrandId(undefined);
                  setBrandName('');
                  setBrandTagline('');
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
              Save Brand
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ==================== 6. INVENTORY MANAGEMENT ====================
  if (mode === 'inventory') {
    const commitStockUpdate = async (
      prod: Product,
      params: { mode: 'set' | 'delta'; value: number; reason: string }
    ) => {
      if (stockLockRef.current.has(prod.id)) return;
      if (!Number.isFinite(params.value)) {
        notify('Enter a valid stock number.', 'error');
        return;
      }
      stockLockRef.current.add(prod.id);
      setUpdatingStockId(prod.id);
      try {
        await adjustProductStock(prod.id, params);
        setStockDrafts((prev) => {
          const copy = { ...prev };
          delete copy[prod.id];
          return copy;
        });
      } catch {
        // Notification handled by StoreContext
      } finally {
        stockLockRef.current.delete(prod.id);
        setUpdatingStockId(null);
      }
    };

    const filteredMovements = stockMovements.filter(
      (m) => movementProductFilter === 'All' || m.productId === movementProductFilter
    );

    const movementBadge = (type: StockMovementType) => {
      switch (type) {
        case 'initial_stock':
          return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        case 'manual_adjustment':
        case 'manual_edit':
          return 'bg-blue-50 text-blue-700 border-blue-200';
        case 'order_deduction':
          return 'bg-amber-50 text-amber-800 border-amber-200';
        case 'order_restoration':
          return 'bg-emerald-50 text-emerald-800 border-emerald-200';
        case 'product_deleted':
          return 'bg-red-50 text-red-700 border-red-200';
      }
    };

    const movementLabel = (type: StockMovementType) => {
      switch (type) {
        case 'initial_stock':
          return 'Initial Stock';
        case 'manual_adjustment':
          return 'Inventory Adjustment';
        case 'manual_edit':
          return 'Product Edit';
        case 'order_deduction':
          return 'Order Deduction';
        case 'order_restoration':
          return 'Order Restored';
        case 'product_deleted':
          return 'Product Deleted';
      }
    };

    const formatTimestamp = (ts: unknown) => {
      if (!ts) return 'Just now';
      if (typeof ts === 'object' && ts !== null) {
        const maybe = ts as { toDate?: () => Date; seconds?: number };
        if (typeof maybe.toDate === 'function') {
          return maybe.toDate().toLocaleString();
        }
        if (typeof maybe.seconds === 'number') {
          return new Date(maybe.seconds * 1000).toLocaleString();
        }
      }
      return 'Just now';
    };

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Total Stock Units</p>
            <p className="font-display text-2xl font-semibold text-[#09090B] mt-1 tabular-nums">
              {inventorySummary.totalUnits}
            </p>
          </div>
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wider text-[#71717A]">Inventory Retail Value</p>
            <p className="font-display text-2xl font-semibold text-[#09090B] mt-1 tabular-nums">
              {formatPrice(inventorySummary.retailValue)}
            </p>
          </div>
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wider text-amber-700">Low Stock (&le; 5)</p>
            <p className="font-display text-2xl font-semibold text-amber-700 mt-1 tabular-nums">
              {inventorySummary.lowStock}
            </p>
          </div>
          <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wider text-red-600">Out of Stock</p>
            <p className="font-display text-2xl font-semibold text-red-600 mt-1 tabular-nums">
              {inventorySummary.outOfStock}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={prodSearch}
            onChange={(e) => setProdSearch(e.target.value)}
            placeholder="Search SKU, mobile name, or model #..."
            className="w-full sm:w-72 px-4 py-2.5 rounded-lg bg-white border border-[#E4E4E7] text-sm"
          />
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All Items'],
                ['low', 'Low Stock'],
                ['out', 'Out of Stock'],
                ['published', 'Published'],
                ['hidden', 'Hidden'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setInvFilter(k)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  invFilter === k
                    ? 'bg-[#09090B] text-white border-[#09090B]'
                    : 'bg-white text-[#52525B] border-[#E4E4E7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-xs uppercase text-[#71717A]">
              <tr>
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">Model / Brand</th>
                <th className="py-3.5 px-4">Unit Price</th>
                <th className="py-3.5 px-4">Stock Level</th>
                <th className="py-3.5 px-4">Adjust Quantity (Atomic)</th>
                <th className="py-3.5 px-4 text-right">Visibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              {inventoryItems.map((prod) => {
                const draftVal = stockDrafts[prod.id] ?? String(prod.stock);
                const dirty = draftVal !== String(prod.stock);
                const rowBusy = updatingStockId === prod.id;
                return (
                  <tr key={prod.id} className="hover:bg-[#FAFAFA]">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-9 rounded-lg overflow-hidden bg-[#F4F4F5] shrink-0">
                          <ProductImage src={prod.images[0]} alt={prod.name} />
                        </div>
                        <span className="font-semibold text-[#09090B]">{prod.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#52525B]">
                      {prod.brand} {prod.modelNumber ? `· ${prod.modelNumber}` : ''}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-medium">
                      {formatPrice(prod.discountedPrice)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {prod.stock <= 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Out of Stock
                        </span>
                      ) : prod.stock <= 5 ? (
                        <span className="font-semibold text-amber-700">{prod.stock} Low Stock</span>
                      ) : (
                        <span className="font-semibold text-emerald-700">{prod.stock} In Stock</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={rowBusy || prod.stock <= 0}
                          onClick={() =>
                            void commitStockUpdate(prod, {
                              mode: 'delta',
                              value: -1,
                              reason: 'Quick -1 adjustment in Inventory',
                            })
                          }
                          className="p-1.5 rounded border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          disabled={rowBusy}
                          value={draftVal}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({ ...prev, [prod.id]: e.target.value }))
                          }
                          className="w-16 px-2 py-1 rounded border border-[#E4E4E7] text-xs text-center tabular-nums"
                        />
                        <button
                          type="button"
                          disabled={rowBusy}
                          onClick={() =>
                            void commitStockUpdate(prod, {
                              mode: 'delta',
                              value: 1,
                              reason: 'Quick +1 adjustment in Inventory',
                            })
                          }
                          className="p-1.5 rounded border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        {dirty && (
                          <button
                            type="button"
                            disabled={rowBusy}
                            onClick={() => {
                              const target = Number(draftVal);
                              if (draftVal.trim() === '' || !Number.isFinite(target) || target < 0) {
                                notify('Enter a valid stock quantity (0 or greater).', 'error');
                                return;
                              }
                              void commitStockUpdate(prod, {
                                mode: 'set',
                                value: Math.floor(target),
                                reason: 'Direct stock count update in Inventory',
                              });
                            }}
                            className="px-2.5 py-1 rounded bg-[#09090B] text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                          >
                            {rowBusy ? '...' : 'Save'}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={updatingProductId === prod.id}
                        onClick={() =>
                          void handleToggleProductField(
                            prod,
                            'isActive',
                            prod.isActive ? 'Hid Product' : 'Published Product'
                          )
                        }
                        className={`inline-flex items-center gap-1 text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                          prod.isActive ? 'text-emerald-700' : 'text-[#71717A]'
                        }`}
                      >
                        {prod.isActive ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                        {prod.isActive ? 'Published' : 'Hidden'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {inventoryItems.length === 0 && (
            <div className="p-10 text-center text-xs text-[#71717A] flex flex-col items-center gap-2">
              <Package className="w-5 h-5" />
              No inventory items match the selected filter.
            </div>
          )}
        </div>

        {/* Atomic Stock Movement History Ledger */}
        <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-3 bg-[#FAFAFA]">
            <div className="flex items-center gap-2.5">
              <History className="w-4 h-4 text-[#DC2626]" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#09090B]">
                  Stock Movement History ({filteredMovements.length})
                </h3>
                <p className="text-xs text-[#71717A]">
                  Immutable ledger of every atomic stock adjustment, product edit, order deduction, restoration, and deletion.
                </p>
              </div>
            </div>
            <select
              value={movementProductFilter}
              onChange={(e) => setMovementProductFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E4E4E7] bg-white text-xs font-medium cursor-pointer"
            >
              <option value="All">All Products</option>
              {allProductsForAdmin.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-[11px] uppercase text-[#71717A]">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4 text-right">Prev</th>
                  <th className="py-3 px-4 text-right">Change</th>
                  <th className="py-3 px-4 text-right">New Stock</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4 text-right">Recorded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#71717A]">
                      No stock movements recorded yet. Stock edits, order confirmations, and deletions will appear here automatically.
                    </td>
                  </tr>
                ) : (
                  filteredMovements.slice(0, 60).map((mv) => (
                    <tr key={mv.id} className="hover:bg-[#FAFAFA]">
                      <td className="py-3 px-4 font-semibold text-[#09090B]">{mv.productName}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${movementBadge(
                            mv.movementType
                          )}`}
                        >
                          {movementLabel(mv.movementType)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-[#52525B]">
                        {mv.previousStock}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        <span
                          className={
                            mv.delta > 0
                              ? 'text-emerald-700'
                              : mv.delta < 0
                              ? 'text-red-600'
                              : 'text-[#71717A]'
                          }
                        >
                          {mv.delta > 0 ? `+${mv.delta}` : mv.delta}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#09090B]">
                        {mv.newStock}
                      </td>
                      <td className="py-3 px-4 text-[#52525B] max-w-xs truncate" title={mv.reason}>
                        {mv.reason}
                      </td>
                      <td className="py-3 px-4 text-[#71717A]">{mv.actorLabel}</td>
                      <td className="py-3 px-4 text-right text-[#71717A] whitespace-nowrap">
                        {formatTimestamp(mv.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 2. PRODUCTS MANAGEMENT ====================
  return (
    <div className="space-y-4">
      {isSuperAdmin && legacyNonPkrProducts.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <p className="font-semibold">
                {legacyNonPkrProducts.length} product record{legacyNonPkrProducts.length > 1 ? 's' : ''} may still use legacy non-PKR pricing
              </p>
              <p className="text-amber-800 mt-0.5">
                Existing Firestore prices have been preserved untouched. Review them or convert explicitly in General Settings.
              </p>
            </div>
          </div>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('general')}
              className="px-3.5 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] cursor-pointer"
            >
              Review PKR Conversion Tool
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={prodSearch}
            onChange={(e) => setProdSearch(e.target.value)}
            placeholder="Search products, model #, brand..."
            className="w-full sm:w-72 px-4 py-2.5 rounded-lg bg-white border border-[#E4E4E7] text-sm"
          />
          <select
            value={prodCategoryFilter}
            onChange={(e) => setProdCategoryFilter(e.target.value)}
            className="px-4 py-2.5 rounded-lg bg-white border border-[#E4E4E7] text-sm cursor-pointer"
          >
            <option value="All">All Categories</option>
            {allCategoriesForAdmin.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => (onNavigateTab ? onNavigateTab('add_mobile') : openNewProductModal())}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#EF4444]" />
          Add New Mobile
        </button>
      </div>

      <div className="bg-white border border-[#E4E4E7] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-xs uppercase text-[#71717A]">
            <tr>
              <th className="py-3.5 px-4">Product</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Pricing</th>
              <th className="py-3.5 px-4">Stock</th>
              <th className="py-3.5 px-4">Merchandising</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F4F5]">
            {filteredProducts.map((prod) => (
              <tr key={prod.id} className="hover:bg-[#FAFAFA]">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#F4F4F5] shrink-0">
                      <ProductImage src={prod.images[0]} alt={prod.name} />
                    </div>
                    <div>
                      <p className="font-semibold text-[#09090B]">{prod.name}</p>
                      <p className="text-xs text-[#71717A]">
                        {prod.brand}
                        {prod.modelNumber ? ` · ${prod.modelNumber}` : ''}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-xs text-[#52525B]">{prod.category}</td>
                <td className="py-3.5 px-4 tabular-nums">
                  <p className="font-semibold text-[#09090B]">{formatPrice(prod.discountedPrice)}</p>
                  {prod.originalPrice > prod.discountedPrice && (
                    <p className="text-xs text-[#A1A1AA] line-through">
                      {formatPrice(prod.originalPrice)}
                    </p>
                  )}
                </td>
                <td className="py-3.5 px-4 tabular-nums">
                  <span className={prod.stock <= 5 ? 'text-amber-700 font-semibold' : ''}>
                    {prod.stock}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={updatingProductId === prod.id}
                      onClick={() =>
                        void handleToggleProductField(
                          prod,
                          'featured',
                          prod.featured ? 'Removed Featured Flag' : 'Marked Product Featured'
                        )
                      }
                      className={`px-2 py-1 rounded border text-[11px] font-medium disabled:opacity-50 cursor-pointer ${
                        prod.featured
                          ? 'bg-[#09090B] text-white border-[#DC2626]'
                          : 'bg-white text-[#71717A] border-[#E4E4E7]'
                      }`}
                    >
                      Featured
                    </button>
                    <button
                      type="button"
                      disabled={updatingProductId === prod.id}
                      onClick={() =>
                        void handleToggleProductField(
                          prod,
                          'bestSeller',
                          prod.bestSeller ? 'Removed Best Seller Flag' : 'Marked Product Best Seller'
                        )
                      }
                      className={`px-2 py-1 rounded border text-[11px] font-medium disabled:opacity-50 cursor-pointer ${
                        prod.bestSeller
                          ? 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]'
                          : 'bg-white text-[#71717A] border-[#E4E4E7]'
                      }`}
                    >
                      Best Seller
                    </button>
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <button
                    type="button"
                    disabled={updatingProductId === prod.id}
                    onClick={() =>
                      void handleToggleProductField(
                        prod,
                        'isActive',
                        prod.isActive ? 'Hid Product' : 'Published Product'
                      )
                    }
                    className={`inline-flex items-center gap-1 text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                      prod.isActive ? 'text-emerald-700' : 'text-[#71717A]'
                    }`}
                  >
                    {prod.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {prod.isActive ? 'Published' : 'Hidden'}
                  </button>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1">
                  <button
                    type="button"
                    onClick={() => openEditProductModal(prod)}
                    className="p-2 rounded-lg text-[#09090B] hover:bg-[#F4F4F5] cursor-pointer"
                    aria-label={`Edit ${prod.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm(
                        'Delete Product',
                        `Permanently remove "${prod.name}" from your catalog? All other products and stock levels will remain untouched.`,
                        async () => {
                          await deleteProduct(prod.id);
                          if (editingProduct?.id === prod.id) {
                            initialEditStockRef.current = null;
                            setEditingProduct(null);
                          }
                        }
                      )
                    }
                    className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label={`Delete ${prod.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Edit Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !savingProduct && setEditingProduct(null)}
        >
          <form
            onSubmit={(e) => void handleSaveProductSubmit(e, false)}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E4E4E7] max-w-4xl w-full p-6 sm:p-8 max-h-[92vh] overflow-y-auto space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7]">
              <h2 className="font-display text-xl font-semibold text-[#09090B]">
                {editingProduct.id ? `Edit ${editingProduct.name}` : 'Add New Product'}
              </h2>
              <button
                type="button"
                disabled={savingProduct}
                onClick={() => setEditingProduct(null)}
                className="p-2 rounded-lg hover:bg-[#F4F4F5] disabled:opacity-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderProductFormFields()}

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E4E4E7]">
              <button
                type="button"
                disabled={savingProduct}
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="px-6 py-2.5 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#27272A] disabled:opacity-60 cursor-pointer"
              >
                {savingProduct ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
