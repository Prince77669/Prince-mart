import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MessageCircle,
  Settings,
  Package,
  CheckCircle2,
  Clock,
  Save,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Tag,
  IndianRupee,
  RefreshCw,
  AlertCircle,
  Loader2,
  Boxes,
  X,
  Download,
} from 'lucide-react';
import { mapServerOrder, useStore } from '../context/StoreContext';
import {
  AdminDashboardSummary,
  Order,
  OrderStatus,
  Product,
} from '../types/store';
import { buildWhatsAppUrl, formatINR, sanitizeWhatsAppNumber } from '../utils/currency';
import { ProductVisual } from './ProductVisual';
import { authFetch } from '../lib/firebase';

const ALL_STATUSES: OrderStatus[] = [
  'Pending Confirmation',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  'Pending Confirmation': 'bg-amber-50 text-amber-800 border-amber-300',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-300',
  Processing: 'bg-indigo-50 text-indigo-800 border-indigo-300',
  Shipped: 'bg-violet-50 text-violet-800 border-violet-300',
  'Out for Delivery': 'bg-teal-50 text-teal-800 border-teal-300',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-300',
};

type AdminTab = 'orders' | 'products' | 'categories' | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    authLoading,
    signInWithEmail,
    registerWithEmail,
    signInWithGooglePopup,
    claimAdminAccess,
    signOut,
    categories,
    whatsappSettings,
    updateWhatsAppSettings,
    refreshCatalog,
    showToast,
  } = useStore();

  // Auth gate state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginName, setLoginName] = useState('');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authErr, setAuthErr] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Admin workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Settings form state
  const [waNumber, setWaNumber] = useState(whatsappSettings.whatsappNumber);
  const [defaultMsg, setDefaultMsg] = useState(whatsappSettings.defaultOrderMessage);
  const [businessName, setBusinessName] = useState(whatsappSettings.businessName);
  const [storeEmail, setStoreEmail] = useState(whatsappSettings.storeEmail);
  const [deliveryCharge, setDeliveryCharge] = useState(String(whatsappSettings.deliveryCharge));
  const [freeThreshold, setFreeThreshold] = useState(
    String(whatsappSettings.freeDeliveryThreshold)
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Product management state
  const [productSearch, setProductSearch] = useState('');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCatSlug, setProdCatSlug] = useState('electronics');
  const [prodOriginalPrice, setProdOriginalPrice] = useState('');
  const [prodSellingPrice, setProdSellingPrice] = useState('');
  const [prodStock, setProdStock] = useState('25');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category management state
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  useEffect(() => {
    setWaNumber(whatsappSettings.whatsappNumber);
    setDefaultMsg(whatsappSettings.defaultOrderMessage);
    setBusinessName(whatsappSettings.businessName);
    setStoreEmail(whatsappSettings.storeEmail);
    setDeliveryCharge(String(whatsappSettings.deliveryCharge));
    setFreeThreshold(String(whatsappSettings.freeDeliveryThreshold));
  }, [whatsappSettings]);

  const loadAdminWorkspace = useCallback(async () => {
    if (!user.isSignedIn || user.role !== 'admin') return;
    setLoadingAdminData(true);
    try {
      const [dashRes, ordRes, prodRes, setRes] = await Promise.all([
        authFetch('/api/admin/dashboard'),
        authFetch('/api/admin/orders'),
        authFetch('/api/admin/products'),
        authFetch('/api/admin/settings'),
      ]);

      if (dashRes.ok) {
        const dashData = (await dashRes.json()) as { summary?: AdminDashboardSummary };
        if (dashData.summary) setSummary(dashData.summary);
      }
      if (ordRes.ok) {
        const ordData = (await ordRes.json()) as { orders?: Parameters<typeof mapServerOrder>[0][] };
        if (Array.isArray(ordData.orders)) {
          setAdminOrders(ordData.orders.map(mapServerOrder));
        }
      }
      if (prodRes.ok) {
        const prodData = (await prodRes.json()) as { products?: Product[] };
        if (Array.isArray(prodData.products)) {
          setAdminProducts(prodData.products);
        }
      }
      if (setRes.ok) {
        const setData = (await setRes.json()) as {
          settings?: {
            whatsappNumber: string;
            defaultOrderMessage: string;
            storeName: string;
            storeEmail: string;
            deliveryCharge: number;
            freeDeliveryThreshold: number;
          };
        };
        if (setData.settings) {
          setWaNumber(setData.settings.whatsappNumber);
          setDefaultMsg(setData.settings.defaultOrderMessage);
          setBusinessName(setData.settings.storeName);
          setStoreEmail(setData.settings.storeEmail);
          setDeliveryCharge(String(setData.settings.deliveryCharge));
          setFreeThreshold(String(setData.settings.freeDeliveryThreshold));
        }
      }
    } catch (err) {
      console.error('Failed to load admin workspace:', err);
      showToast('Failed to load admin data');
    } finally {
      setLoadingAdminData(false);
    }
  }, [user.isSignedIn, user.role, showToast]);

  useEffect(() => {
    if (user.isSignedIn && user.role === 'admin') {
      void loadAdminWorkspace();
    }
  }, [user.isSignedIn, user.role, loadAdminWorkspace]);

  const sanitizedPreview = sanitizeWhatsAppNumber(waNumber);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthBusy(true);
    try {
      const res = isRegisterMode
        ? await registerWithEmail({
            fullName: loginName || 'Store Admin',
            email: loginEmail,
            password: loginPassword,
          })
        : await signInWithEmail(loginEmail, loginPassword);
      if (!res.ok) setAuthErr(res.error || 'Authentication failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleAdmin = async () => {
    setAuthErr('');
    setAuthBusy(true);
    try {
      const res = await signInWithGooglePopup();
      if (!res.ok && res.error) setAuthErr(res.error);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleClaimAdmin = async () => {
    setAuthErr('');
    setAuthBusy(true);
    try {
      const res = await claimAdminAccess();
      if (!res.ok && res.error) setAuthErr(res.error);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sanitizedPreview.length < 8) {
      showToast('Please enter a valid WhatsApp number including country code');
      return;
    }
    setSavingSettings(true);
    try {
      await updateWhatsAppSettings({
        whatsappNumber: sanitizedPreview,
        defaultOrderMessage: defaultMsg.trim() || 'Please confirm this order.',
        businessName: businessName.trim() || 'VeroMart Store',
        storeEmail: storeEmail.trim() || 'support@veromart.in',
        deliveryCharge: Math.max(0, Math.round(Number(deliveryCharge) || 0)),
        freeDeliveryThreshold: Math.max(0, Math.round(Number(freeThreshold) || 0)),
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateOrderStatus = async (orderNumber: string, nextStatus: OrderStatus) => {
    const res = await authFetch(`/api/orders/${encodeURIComponent(orderNumber)}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      showToast('Failed to update order status');
      return;
    }
    setAdminOrders((prev) =>
      prev.map((o) => (o.id === orderNumber ? { ...o, status: nextStatus } : o))
    );
    showToast(`Order #${orderNumber} updated to ${nextStatus}`);
    void loadAdminWorkspace();
  };

  const openCreateProductModal = () => {
    setEditingProduct(null);
    setProdName('');
    setProdBrand('');
    setProdCatSlug(categories[0]?.slug || 'electronics');
    setProdOriginalPrice('2999');
    setProdSellingPrice('2499');
    setProdStock('25');
    setProdDesc('');
    setProdImageUrl('');
    setProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.title);
    setProdBrand(p.brand);
    setProdCatSlug(p.category);
    setProdOriginalPrice(String(p.originalPrice));
    setProdSellingPrice(String(p.price));
    setProdStock(String(p.stockCount));
    setProdDesc(p.description);
    setProdImageUrl(p.imageUrl || '');
    setProductModalOpen(true);
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3.5 * 1024 * 1024) {
      showToast('Image must be under 3.5MB');
      return;
    }
    setUploadingImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      const res = await authFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        showToast(data.error || 'Upload failed');
        return;
      }
      setProdImageUrl(data.url);
      showToast('Product image uploaded');
    } catch {
      showToast('Could not upload image');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const sell = Number(prodSellingPrice);
    const orig = Number(prodOriginalPrice || prodSellingPrice);
    const stock = Number(prodStock);
    if (!prodName.trim() || !prodBrand.trim() || !Number.isFinite(sell) || sell <= 0) {
      showToast('Provide product name, brand, and positive selling price');
      return;
    }
    setSavingProduct(true);
    try {
      const payload = {
        productName: prodName.trim(),
        brand: prodBrand.trim(),
        categorySlug: prodCatSlug,
        originalPrice: Math.max(orig, sell),
        sellingPrice: sell,
        stockQuantity: Math.max(0, Math.round(stock)),
        description: prodDesc.trim(),
        productImages: prodImageUrl.trim() ? [prodImageUrl.trim()] : [],
      };
      const url = editingProduct
        ? `/api/products/${encodeURIComponent(editingProduct.dbId || editingProduct.id)}`
        : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error || 'Failed to save product');
        return;
      }
      showToast(editingProduct ? 'Product updated in PostgreSQL' : 'New product added');
      setProductModalOpen(false);
      await Promise.all([loadAdminWorkspace(), refreshCatalog()]);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    const res = await authFetch(`/api/products/${encodeURIComponent(p.dbId || p.id)}`, {
      method: 'DELETE',
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      showToast(data.error || 'Could not delete product');
      return;
    }
    showToast(`Deleted "${p.title}"`);
    await Promise.all([loadAdminWorkspace(), refreshCatalog()]);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const derivedSlug =
      catSlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
      catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setSavingCat(true);
    try {
      const res = await authFetch('/api/categories', {
        method: 'POST',
        body: JSON.stringify({
          categoryName: catName.trim(),
          slug: derivedSlug,
          description: catDesc.trim(),
        }),
      });
      if (!res.ok) {
        showToast('Failed to create category');
        return;
      }
      setCatName('');
      setCatSlug('');
      setCatDesc('');
      showToast('Category created');
      await refreshCatalog();
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (id?: number) => {
    if (!id) return;
    const res = await authFetch(`/api/categories/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      showToast('Could not delete category');
      return;
    }
    showToast('Category removed');
    await Promise.all([refreshCatalog(), loadAdminWorkspace()]);
  };

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'All') return adminOrders;
    return adminOrders.filter((o) => o.status === statusFilter);
  }, [adminOrders, statusFilter]);

  const filteredAdminProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return adminProducts;
    return adminProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [adminProducts, productSearch]);

  const copyOrderText = async (orderId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(orderId);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast('Copy unavailable');
    }
  };

  // Auth / Role Gate
  if (authLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 flex items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
        <span>Verifying session...</span>
      </div>
    );
  }

  if (!user.isSignedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-700" />
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900">
                Admin Dashboard Sign In
              </h1>
              <p className="text-xs text-slate-500">
                Sign in with an administrator account to manage orders, products &amp; WhatsApp
                settings.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleAdmin}
            className="w-full py-2.5 px-4 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-bold text-xs cursor-pointer"
          >
            Continue with Google
          </button>

          <div className="relative flex items-center justify-center">
            <hr className="w-full border-slate-200" />
            <span className="bg-white px-2 text-[11px] text-slate-400 uppercase font-semibold">
              or email
            </span>
          </div>

          {authErr && (
            <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authErr}</span>
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="space-y-3">
            {isRegisterMode && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder="Store Owner"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@veromart.in"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 rounded-md bg-[#131921] hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
            >
              {authBusy ? 'Signing in...' : isRegisterMode ? 'Create Admin Account' : 'Sign In'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setIsRegisterMode((v) => !v);
              setAuthErr('');
            }}
            className="w-full text-center text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
          >
            {isRegisterMode ? 'Already have an account? Sign In' : 'First time setup? Register Admin'}
          </button>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900">
                Administrator Privileges Required
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Signed in as <strong>{user.email}</strong> (role: <code>{user.role}</code>). Only
                the store administrator can manage orders, inventory, and WhatsApp configuration.
              </p>
            </div>
          </div>

          {authErr && (
            <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {authErr}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={authBusy}
              onClick={handleClaimAdmin}
              className="px-4 py-2 rounded-md bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer"
            >
              Verify Store Owner Access
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 rounded-md border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-6 space-y-6">
      {/* Admin Header */}
      <div className="bg-[#131921] text-white rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Store Operations · PostgreSQL Live
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-0.5">
            Admin Dashboard &amp; WhatsApp Order Desk
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Signed in as {user.email} · Manage orders, inventory, categories, and WhatsApp settings.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-300">Active WhatsApp Destination</p>
            <p className="font-mono-num text-sm font-bold text-emerald-400 mt-0.5">
              +{sanitizeWhatsAppNumber(whatsappSettings.whatsappNumber)}
            </p>
          </div>
          <a
            href="/api/download-source"
            download="veromart-ecommerce-source.zip"
            className="px-3 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download ZIP</span>
          </a>
          <button
            type="button"
            onClick={() => void loadAdminWorkspace()}
            disabled={loadingAdminData}
            className="px-3 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Row: 6 Core Storefront KPIs */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500">Total Orders</p>
          <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {summary?.totalOrders ?? adminOrders.length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-amber-700">Pending Orders</p>
          <p className="text-xl font-extrabold text-amber-700 tabular-nums mt-1">
            {summary?.pendingOrders ?? 0}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-sky-700">Confirmed Orders</p>
          <p className="text-xl font-extrabold text-sky-700 tabular-nums mt-1">
            {summary?.confirmedOrders ?? 0}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500">Total Products</p>
          <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {summary?.totalProducts ?? adminProducts.length}
          </p>
          {(summary?.lowStockProducts ?? 0) > 0 && (
            <p className="text-[10px] font-semibold text-rose-700 mt-0.5">
              {summary?.lowStockProducts} low stock (&le;10)
            </p>
          )}
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500">Total Customers</p>
          <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {summary?.totalCustomers ?? 0}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-emerald-700" />
            <span>Total Revenue</span>
          </p>
          <p className="text-xl font-extrabold text-emerald-700 tabular-nums mt-1">
            {formatINR(summary?.totalRevenue ?? summary?.totalSales ?? 0)}
          </p>
        </div>
      </section>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto no-scrollbar">
        {[
          { id: 'orders' as const, label: 'Orders & WhatsApp', icon: Package },
          { id: 'products' as const, label: 'Products & Inventory', icon: Boxes },
          { id: 'categories' as const, label: 'Categories', icon: Tag },
          { id: 'settings' as const, label: 'WhatsApp & Store Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-bold inline-flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'border-amber-500 text-slate-950 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ORDERS & WHATSAPP */}
      {activeTab === 'orders' && (
        <section className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Customer Order Requests
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                Showing {filteredOrders.length} of {adminOrders.length} orders
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(['All', ...ALL_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    statusFilter === status
                      ? 'bg-[#131921] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-lg border border-slate-200 p-10 text-center">
              <p className="text-sm font-bold text-slate-900">No orders in this status</p>
              <p className="text-xs text-slate-500 mt-1">
                New WhatsApp order requests submitted at checkout appear here from PostgreSQL.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const replyUrl = buildWhatsAppUrl(
                  order.shippingAddress.phone,
                  `Hello ${order.shippingAddress.fullName}, your ${whatsappSettings.businessName} order #${order.id} (${formatINR(order.total)}) is now: ${order.status}.`
                );

                return (
                  <article
                    key={order.id}
                    className="bg-white rounded-lg border border-slate-200 overflow-hidden"
                  >
                    <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono-num text-sm font-bold text-slate-900">
                          #{order.id}
                        </span>
                        <span className="text-xs text-slate-500">{order.placedAt}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded border text-xs font-bold ${
                            STATUS_BADGE_CLASS[order.status]
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {order.status === 'Pending Confirmation' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateOrderStatus(order.id, 'Confirmed')}
                            className="px-3 py-1.5 rounded-md bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirm Order</span>
                          </button>
                        )}

                        <select
                          aria-label={`Change status for order ${order.id}`}
                          value={order.status}
                          onChange={(e) =>
                            void handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                        >
                          {ALL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="px-5 py-4 grid grid-cols-1 md:grid-cols-2 gap-4 border-b border-slate-100 text-xs">
                      <div className="space-y-1">
                        <p className="font-bold text-slate-500 uppercase">Customer Details</p>
                        <p className="text-sm font-bold text-slate-900">
                          {order.shippingAddress.fullName}
                        </p>
                        <p className="text-slate-700 font-mono-num">
                          {order.shippingAddress.phone}
                        </p>
                        <p className="text-slate-600">
                          {order.shippingAddress.street}, {order.shippingAddress.city}
                          {order.shippingAddress.state ? `, ${order.shippingAddress.state}` : ''} -{' '}
                          {order.shippingAddress.postalCode}
                        </p>
                        <p className="text-slate-500">Method: {order.paymentMethod}</p>
                      </div>

                      <div className="space-y-1.5 md:text-right">
                        <p className="font-bold text-slate-500 uppercase">Order Summary</p>
                        <p className="text-lg font-extrabold text-slate-900 tabular-nums">
                          {formatINR(order.total)}
                        </p>
                        <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                          {order.whatsappConfirmedSent ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700 font-semibold">
                                Order request sent to WhatsApp
                              </span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>WhatsApp opened — awaiting customer send</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 divide-y divide-slate-100">
                      {order.items.map((item) => (
                        <div
                          key={`${item.productId}-${item.variantLabel}`}
                          className="py-3 flex items-center gap-3.5"
                        >
                          <div className="w-14 h-12 rounded overflow-hidden border border-slate-200 shrink-0">
                            <ProductVisual
                              imageUrl={item.imageUrl}
                              visualType={item.visualType}
                              primaryColor={item.primaryColor}
                              secondaryColor={item.secondaryColor}
                              title={item.title}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {item.variantLabel} · Qty {item.quantity} × {formatINR(item.price)}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-slate-900 tabular-nums shrink-0">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <a
                        href={replyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Message Customer on WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      {order.whatsappMessage && (
                        <button
                          type="button"
                          onClick={() => copyOrderText(order.id, order.whatsappMessage)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {copiedId === order.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === order.id ? 'Copied' : 'Copy Order Message'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: PRODUCTS & INVENTORY */}
      {activeTab === 'products' && (
        <section className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search products by name, brand, or SKU..."
              className="flex-1 min-w-[220px] max-w-md px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="button"
              onClick={openCreateProductModal}
              className="px-4 py-2 rounded-md bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">MRP / Selling</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdminProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-10 rounded overflow-hidden border border-slate-200 shrink-0">
                          <ProductVisual
                            imageUrl={p.imageUrl}
                            visualType={p.visualType}
                            primaryColor={p.primaryColor}
                            secondaryColor={p.secondaryColor}
                            title={p.title}
                          />
                        </div>
                        <div className="min-w-0 max-w-xs">
                          <p className="font-bold text-slate-900 truncate">{p.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.brand} · <span className="font-mono-num">{p.sku}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{p.categoryName || p.category}</td>
                    <td className="py-3 px-4 tabular-nums">
                      <p className="font-bold text-slate-900">{formatINR(p.price)}</p>
                      {p.originalPrice > p.price && (
                        <p className="text-[11px] text-slate-400 line-through">
                          {formatINR(p.originalPrice)} (-{p.discountPercent}%)
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 tabular-nums">
                      <span
                        className={`font-bold ${
                          p.stockCount <= 10 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {p.stockCount} units
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditProductModal(p)}
                        className="px-2.5 py-1.5 rounded border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p)}
                        className="px-2.5 py-1.5 rounded border border-rose-200 hover:bg-rose-50 text-rose-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: CATEGORIES */}
      {activeTab === 'categories' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddCategory}
            className="lg:col-span-4 bg-white rounded-lg border border-slate-200 p-5 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">Add Category</h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Smart Home & Security"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                URL Slug (optional)
              </label>
              <input
                type="text"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="smart-home"
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={savingCat}
              className="w-full py-2.5 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold cursor-pointer"
            >
              {savingCat ? 'Saving...' : 'Create Category'}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200 divide-y divide-slate-200">
            {categories.map((cat) => (
              <div key={cat.slug} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">{cat.name}</p>
                  <p className="text-xs text-slate-500 font-mono-num">/{cat.slug}</p>
                  {cat.description && (
                    <p className="text-xs text-slate-600 mt-1">{cat.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteCategory(cat.id)}
                  className="px-2.5 py-1.5 rounded border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: WHATSAPP & STORE SETTINGS */}
      {activeTab === 'settings' && (
        <section className="max-w-2xl bg-white rounded-lg border border-slate-200 p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Settings className="w-5 h-5 text-emerald-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              WhatsApp &amp; Store Checkout Settings
            </h2>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="admin-wa-number"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Seller WhatsApp Number (with country code) *
                </label>
                <input
                  id="admin-wa-number"
                  type="text"
                  required
                  value={waNumber}
                  onChange={(e) => setWaNumber(e.target.value)}
                  placeholder="917766997472"
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Active link:{' '}
                  <span className="font-mono-num text-emerald-700">
                    wa.me/{sanitizedPreview || '...'}
                  </span>
                </p>
              </div>

              <div>
                <label
                  htmlFor="admin-store-name"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Store Name *
                </label>
                <input
                  id="admin-store-name"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-store-email"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Store Support Email
                </label>
                <input
                  id="admin-store-email"
                  type="email"
                  value={storeEmail}
                  onChange={(e) => setStoreEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Delivery Charge (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={deliveryCharge}
                    onChange={(e) => setDeliveryCharge(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Free Delivery At (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={freeThreshold}
                    onChange={(e) => setFreeThreshold(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-default-msg"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Default Order Closing Message
              </label>
              <textarea
                id="admin-default-msg"
                rows={3}
                value={defaultMsg}
                onChange={(e) => setDefaultMsg(e.target.value)}
                placeholder="Please confirm this order."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-5 py-2.5 rounded-md bg-[#15803D] hover:bg-[#166534] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingSettings ? 'Saving...' : 'Save Settings to PostgreSQL'}</span>
              </button>

              <a
                href={buildWhatsAppUrl(
                  sanitizedPreview || whatsappSettings.whatsappNumber,
                  `Test message for ${businessName}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-sky-700 hover:text-amber-700 inline-flex items-center gap-1.5"
              >
                <span>Test WhatsApp Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </form>
        </section>
      )}

      {/* PRODUCT CREATE / EDIT MODAL */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setProductModalOpen(false)}
          />
          <form
            onSubmit={handleSaveProduct}
            className="relative z-10 w-full max-w-lg bg-white rounded-lg shadow-2xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1 rounded hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Brand *</label>
                <input
                  type="text"
                  required
                  value={prodBrand}
                  onChange={(e) => setProdBrand(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                <select
                  value={prodCatSlug}
                  onChange={(e) => setProdCatSlug(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={prodSellingPrice}
                  onChange={(e) => setProdSellingPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Original Price / MRP (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={prodOriginalPrice}
                  onChange={(e) => setProdOriginalPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Stock Quantity *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Upload Image
                </label>
                <label className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-md bg-slate-50 hover:bg-slate-100 flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImg ? 'Uploading...' : 'Choose Image File'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageFileSelect}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Image URL (auto-filled on upload)
                </label>
                <input
                  type="text"
                  value={prodImageUrl}
                  onChange={(e) => setProdImageUrl(e.target.value)}
                  placeholder="/uploads/..."
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="px-5 py-2 rounded-md bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer"
              >
                {savingProduct ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
