import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Address,
  CartItem,
  CategoryInfo,
  CategorySlug,
  DeliveryLocation,
  InfoTopic,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductReview,
  RouteState,
  UserProfile,
  VisualType,
  WhatsAppSettings,
} from '../types/store';
import { CATEGORIES } from '../data/categories';
import { PRODUCTS as BUNDLED_PRODUCTS } from '../data/products';
import {
  FREE_DELIVERY_THRESHOLD_INR,
  STANDARD_DELIVERY_FEE_INR,
  toINR,
} from '../utils/currency';
import {
  auth,
  authFetch,
  getInMemorySessionToken,
  logOutFirebase,
  resetFirebasePassword,
  setInMemorySessionToken,
  signInWithGoogle,
} from '../lib/firebase';

const STORAGE_KEYS = {
  CART: 'veromart_cart_v2',
  WISHLIST: 'veromart_wishlist_v2',
  RECENT: 'veromart_recent_v2',
  LOCATION: 'veromart_location_v2',
  ADDRESS: 'veromart_address_v2',
  ADDRESSES: 'veromart_addresses_v1',
  GUEST_ORDERS: 'veromart_guest_order_numbers_v1',
  BUY_NOW: 'veromart_buy_now_v1',
  LAST_ORDER: 'veromart_last_order_v1',
};

const INITIAL_INR_PRODUCTS: Product[] = BUNDLED_PRODUCTS.map((p) => ({
  ...p,
  price: toINR(p.price),
  originalPrice: toINR(p.originalPrice),
  variants: p.variants.map((v) => ({
    ...v,
    priceDelta: v.priceDelta ? toINR(v.priceDelta) : 0,
  })),
}));

const DEFAULT_WHATSAPP_SETTINGS: WhatsAppSettings = {
  whatsappNumber: '917766997472',
  defaultOrderMessage: 'Please confirm this order.',
  businessName: 'VeroMart Store',
  storeEmail: 'support@veromart.in',
  deliveryCharge: STANDARD_DELIVERY_FEE_INR,
  freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD_INR,
};

const DEFAULT_LOCATION: DeliveryLocation = {
  city: 'Bengaluru',
  state: 'KA',
  postalCode: '560001',
  country: 'India',
};

const DEFAULT_ADDRESS: Address = {
  fullName: '',
  phone: '',
  street: '',
  city: 'Bengaluru',
  state: 'KA',
  postalCode: '560001',
  country: 'India',
};

const DEFAULT_USER: UserProfile = {
  isSignedIn: false,
  name: 'Guest Shopper',
  email: '',
  phone: '',
  role: 'customer',
  memberSince: '2026',
  defaultAddress: DEFAULT_ADDRESS,
};

function loadStoredBuyNowItem(): CartItem | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BUY_NOW);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as CartItem;
    return parsed && parsed.productId ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function saveStoredBuyNowItem(item: CartItem | undefined) {
  try {
    if (item) {
      localStorage.setItem(STORAGE_KEYS.BUY_NOW, JSON.stringify(item));
    } else {
      localStorage.removeItem(STORAGE_KEYS.BUY_NOW);
    }
  } catch {
    // ignore storage errors
  }
}

function loadStoredLastOrder(): { order: Order; whatsappUrl: string } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LAST_ORDER);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { order?: Order; whatsappUrl?: string };
    return parsed && parsed.order?.id ? { order: parsed.order, whatsappUrl: parsed.whatsappUrl || '' } : null;
  } catch {
    return null;
  }
}

function saveStoredLastOrder(data: { order: Order; whatsappUrl: string } | null) {
  try {
    if (data) {
      localStorage.setItem(STORAGE_KEYS.LAST_ORDER, JSON.stringify(data));
    } else {
      localStorage.removeItem(STORAGE_KEYS.LAST_ORDER);
    }
  } catch {
    // ignore storage errors
  }
}

function parseHashToRoute(): RouteState {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash || hash === 'home') return { page: 'home' };
  if (hash === 'deals') return { page: 'deals' };
  if (hash === 'cart') return { page: 'cart' };
  if (hash === 'orders') return { page: 'orders' };
  if (hash === 'wishlist') return { page: 'wishlist' };
  if (hash === 'account') return { page: 'account' };
  if (hash === 'customer-service') return { page: 'customer-service' };
  if (hash === 'admin') return { page: 'admin' };

  if (hash === 'checkout' || hash.startsWith('checkout?')) {
    const queryStr = hash.includes('?') ? hash.split('?')[1] : '';
    const params = new URLSearchParams(queryStr);
    const orderId = params.get('order') || undefined;
    const productId = params.get('buyNow') || undefined;
    const variantId = params.get('variant') || 'default';
    const qtyRaw = Number(params.get('qty') || '1');
    const quantity = Number.isFinite(qtyRaw) && qtyRaw >= 1 ? Math.round(qtyRaw) : 1;

    if (orderId) {
      return { page: 'checkout', orderId };
    }

    const stored = loadStoredBuyNowItem();
    if (productId) {
      if (stored && stored.productId === productId) {
        return {
          page: 'checkout',
          buyNowItem: { ...stored, variantId: variantId || stored.variantId, quantity },
        };
      }
      return {
        page: 'checkout',
        buyNowItem: {
          productId,
          variantId,
          variantLabel: params.get('label') || 'Standard',
          quantity,
        },
      };
    }

    if (stored) {
      return { page: 'checkout', buyNowItem: stored };
    }
    return { page: 'checkout' };
  }

  if (hash.startsWith('category/')) {
    const slug = hash.slice('category/'.length) as CategorySlug;
    if (slug) return { page: 'category', slug };
  }

  if (hash.startsWith('product/')) {
    const id = hash.slice('product/'.length);
    if (id) return { page: 'product', id };
  }

  if (hash.startsWith('info/')) {
    const topic = hash.slice('info/'.length) as InfoTopic;
    if (['about', 'contact', 'privacy', 'terms', 'returns', 'shipping'].includes(topic)) {
      return { page: 'info', topic };
    }
  }

  if (hash.startsWith('search')) {
    const queryStr = hash.includes('?') ? hash.split('?')[1] : '';
    const params = new URLSearchParams(queryStr);
    const q = params.get('q') || '';
    const cat = (params.get('cat') as CategorySlug | 'all') || 'all';
    return { page: 'search', query: q, category: cat };
  }

  return { page: 'home' };
}

function routeToHash(route: RouteState): string {
  switch (route.page) {
    case 'home':
      return '#home';
    case 'deals':
      return '#deals';
    case 'cart':
      return '#cart';
    case 'checkout': {
      const params = new URLSearchParams();
      if (route.orderId) {
        params.set('order', route.orderId);
      } else if (route.buyNowItem) {
        params.set('buyNow', route.buyNowItem.productId);
        params.set('variant', route.buyNowItem.variantId);
        params.set('qty', String(route.buyNowItem.quantity));
      }
      const qs = params.toString();
      return qs ? `#checkout?${qs}` : '#checkout';
    }
    case 'orders':
      return '#orders';
    case 'wishlist':
      return '#wishlist';
    case 'account':
      return '#account';
    case 'customer-service':
      return '#customer-service';
    case 'admin':
      return '#admin';
    case 'info':
      return `#info/${route.topic}`;
    case 'category':
      return `#category/${route.slug}`;
    case 'product':
      return `#product/${route.id}`;
    case 'search': {
      const params = new URLSearchParams();
      if (route.query) params.set('q', route.query);
      if (route.category && route.category !== 'all') params.set('cat', route.category);
      return `#search?${params.toString()}`;
    }
  }
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

interface ServerOrderItem {
  productSlug: string;
  productName: string;
  brand: string;
  variantLabel: string;
  price: number;
  quantity: number;
  productImage: string;
  visualType: string;
  primaryColor: string;
  secondaryColor: string;
}

interface ServerOrderRow {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  city: string;
  state?: string;
  pincode: string;
  paymentMethod?: string;
  subtotal: number;
  discountAmount: number;
  deliveryCharge: number;
  totalAmount: number;
  orderStatus: string;
  whatsappConfirmedSent: boolean;
  whatsappMessage: string;
  returnReason?: string | null;
  createdAt: string;
  items: ServerOrderItem[];
}

function getEstimateByStatus(status: OrderStatus, returnReason?: string | null): string {
  switch (status) {
    case 'Pending Confirmation':
      return 'Pending seller confirmation on WhatsApp';
    case 'Confirmed':
      return 'Confirmed — Preparing for dispatch';
    case 'Processing':
      return 'Processing at fulfillment center';
    case 'Shipped':
      return 'Shipped — Arriving within 2–3 days';
    case 'Out for Delivery':
      return 'Out for delivery today';
    case 'Delivered':
      return 'Delivered';
    case 'Cancelled':
      return returnReason ? `Cancelled (${returnReason})` : 'Order Cancelled';
  }
}

export function mapServerOrder(row: ServerOrderRow): Order {
  const status = (row.orderStatus as OrderStatus) || 'Pending Confirmation';
  const placedDate = row.createdAt ? new Date(row.createdAt) : new Date();
  const placedAt = Number.isNaN(placedDate.getTime())
    ? 'Recent'
    : placedDate.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });

  const items: OrderItem[] = (row.items || []).map((i) => ({
    productId: i.productSlug,
    title: i.productName,
    brand: i.brand,
    variantLabel: i.variantLabel || 'Standard',
    price: i.price,
    quantity: i.quantity,
    imageUrl: i.productImage || undefined,
    visualType: (i.visualType as VisualType) || 'headphones',
    primaryColor: i.primaryColor || '#1e293b',
    secondaryColor: i.secondaryColor || '#94a3b8',
  }));

  return {
    id: row.orderNumber,
    dbId: row.id,
    placedAt,
    deliveryEstimate: getEstimateByStatus(status, row.returnReason),
    status,
    items,
    subtotal: row.subtotal,
    discount: row.discountAmount || 0,
    shipping: row.deliveryCharge || 0,
    total: row.totalAmount,
    paymentMethod: row.paymentMethod || 'WhatsApp Order Confirmation',
    shippingAddress: {
      fullName: row.customerName,
      phone: row.customerPhone,
      street: row.deliveryAddress,
      city: row.city,
      state: row.state || '',
      postalCode: row.pincode,
      country: 'India',
    },
    whatsappConfirmedSent: Boolean(row.whatsappConfirmedSent),
    whatsappMessage: row.whatsappMessage || '',
    returnReason: row.returnReason,
  };
}

export interface ToastMessage {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface StoreContextValue {
  route: RouteState;
  navigate: (next: RouteState) => void;
  products: Product[];
  productMap: Record<string, Product>;
  categories: CategoryInfo[];
  categoryMap: Record<string, CategoryInfo>;
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  isCategoryMenuOpen: boolean;
  setCategoryMenuOpen: (open: boolean) => void;
  isLocationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  addToCart: (product: Product, variantId?: string, quantity?: number, openDrawer?: boolean) => void;
  startBuyNow: (product: Product, variantId?: string, quantity?: number) => boolean;
  startCartCheckout: () => void;
  lastOrderResult: { order: Order; whatsappUrl: string } | null;
  clearLastOrderResult: () => void;
  fetchOrderByNumber: (orderNumber: string) => Promise<Order | null>;
  updateCartQty: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  recentlyViewed: string[];
  trackProductView: (productId: string) => void;
  deliveryLocation: DeliveryLocation;
  setDeliveryLocation: (loc: DeliveryLocation) => void;
  user: UserProfile;
  authLoading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerWithEmail: (params: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  signInWithGooglePopup: () => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (
    email: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  claimAdminAccess: () => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateDefaultAddress: (addr: Address) => void;
  savedAddresses: Address[];
  addSavedAddress: (addr: Address) => void;
  removeSavedAddress: (index: number) => void;
  orders: Order[];
  refreshOrders: () => Promise<void>;
  placeWhatsAppOrder: (params: {
    items: CartItem[];
    shippingAddress: Address;
    customerEmail?: string;
    paymentMethod?: string;
    promoCode?: string;
  }) => Promise<{ order: Order; whatsappUrl: string; whatsappMessage: string }>;
  markOrderWhatsAppSent: (orderId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  requestOrderReturn: (orderId: string, reason: string) => Promise<void>;
  whatsappSettings: WhatsAppSettings;
  updateWhatsAppSettings: (settings: WhatsAppSettings) => Promise<boolean>;
  getReviewsForProduct: (productId: string) => ProductReview[];
  addReview: (
    productId: string,
    review: Omit<ProductReview, 'id' | 'date' | 'verifiedPurchase' | 'helpfulCount'>
  ) => Promise<void>;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
  showToast: (message: string, actionLabel?: string, onAction?: () => void) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RouteState>(() => parseHashToRoute());
  const [products, setProducts] = useState<Product[]>(INITIAL_INR_PRODUCTS);
  const [categories, setCategories] = useState<CategoryInfo[]>(CATEGORIES);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);

  const [cart, setCart] = useState<CartItem[]>(() => loadJSON<CartItem[]>(STORAGE_KEYS.CART, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadJSON<string[]>(STORAGE_KEYS.WISHLIST, [])
  );
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    loadJSON<string[]>(STORAGE_KEYS.RECENT, [
      'elec-anc-headphones',
      'comp-zenithbook-16',
      'watch-helvetia-chrono',
      'home-espresso-station',
      'beau-luminance-serum',
    ])
  );
  const [deliveryLocation, setDeliveryLocationState] = useState<DeliveryLocation>(() =>
    loadJSON<DeliveryLocation>(STORAGE_KEYS.LOCATION, DEFAULT_LOCATION)
  );
  const [savedAddress, setSavedAddress] = useState<Address>(() =>
    loadJSON<Address>(STORAGE_KEYS.ADDRESS, DEFAULT_ADDRESS)
  );
  const [savedAddresses, setSavedAddresses] = useState<Address[]>(() => {
    const list = loadJSON<Address[]>(STORAGE_KEYS.ADDRESSES, []);
    if (list.length > 0) return list;
    const initial = loadJSON<Address>(STORAGE_KEYS.ADDRESS, DEFAULT_ADDRESS);
    return initial.street ? [initial] : [];
  });
  const [guestOrderNumbers, setGuestOrderNumbers] = useState<string[]>(() =>
    loadJSON<string[]>(STORAGE_KEYS.GUEST_ORDERS, [])
  );

  const [user, setUser] = useState<UserProfile>(() => ({
    ...DEFAULT_USER,
    defaultAddress: loadJSON<Address>(STORAGE_KEYS.ADDRESS, DEFAULT_ADDRESS),
  }));
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [lastOrderResult, setLastOrderResult] = useState<{ order: Order; whatsappUrl: string } | null>(
    () => loadStoredLastOrder()
  );
  const [whatsappSettings, setWhatsappSettings] =
    useState<WhatsAppSettings>(DEFAULT_WHATSAPP_SETTINGS);

  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [isCategoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const productMap = useMemo(() => {
    return products.reduce<Record<string, Product>>((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});
  }, [products]);

  const categoryMap = useMemo(() => {
    return categories.reduce<Record<string, CategoryInfo>>((acc, c) => {
      acc[c.slug] = c;
      return acc;
    }, {});
  }, [categories]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, actionLabel?: string, onAction?: () => void) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, actionLabel, onAction }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const [catRes, prodRes, setRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/products'),
        fetch('/api/settings/public'),
      ]);

      if (catRes.ok) {
        const catData = (await catRes.json()) as { categories?: CategoryInfo[] };
        if (Array.isArray(catData.categories) && catData.categories.length > 0) {
          setCategories(catData.categories);
        }
      }

      if (prodRes.ok) {
        const prodData = (await prodRes.json()) as { products?: Product[] };
        if (Array.isArray(prodData.products)) {
          setProducts(prodData.products);
        }
      }

      if (setRes.ok) {
        const setData = (await setRes.json()) as { settings?: Partial<WhatsAppSettings> };
        if (setData.settings) {
          setWhatsappSettings((prev) => ({ ...prev, ...setData.settings }));
        }
      }
    } catch (err) {
      console.error('Failed to refresh storefront catalog:', err);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshOrders = useCallback(
    async (explicitNumbers?: string[]) => {
      try {
        const nums = explicitNumbers ?? guestOrderNumbers;
        const query = nums.length > 0 ? `?orderNumbers=${encodeURIComponent(nums.join(','))}` : '';
        const res = await authFetch(`/api/orders${query}`);
        if (res.ok) {
          const data = (await res.json()) as { orders?: ServerOrderRow[] };
          if (Array.isArray(data.orders)) {
            setOrders(data.orders.map(mapServerOrder));
          }
        }
      } catch (err) {
        console.error('Failed to load orders:', err);
      }
    },
    [guestOrderNumbers]
  );

  const syncAuthenticatedProfile = useCallback(async () => {
    try {
      const res = await authFetch('/api/auth/profile');
      if (!res.ok) return false;
      const data = (await res.json()) as {
        user?: {
          id: number;
          uid: string;
          email: string;
          fullName: string;
          phone: string;
          role: 'customer' | 'admin';
        };
      };
      if (!data.user) return false;

      setUser((prev) => ({
        ...prev,
        isSignedIn: true,
        id: data.user!.id,
        uid: data.user!.uid,
        name: data.user!.fullName,
        email: data.user!.email,
        phone: data.user!.phone,
        role: data.user!.role,
      }));

      // Hydrate server wishlist
      const wishRes = await authFetch('/api/wishlist');
      if (wishRes.ok) {
        const wishData = (await wishRes.json()) as {
          items?: { productSlug: string }[];
        };
        if (Array.isArray(wishData.items)) {
          setWishlist(wishData.items.map((w) => w.productSlug));
        }
      }

      await refreshOrders();
      return true;
    } catch (err) {
      console.error('Failed to sync authenticated profile:', err);
      return false;
    }
  }, [refreshOrders]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      try {
        if (fbUser) {
          setInMemorySessionToken(null);
          await syncAuthenticatedProfile();
        } else if (!getInMemorySessionToken()) {
          setUser((prev) => ({
            ...DEFAULT_USER,
            defaultAddress: prev.defaultAddress,
          }));
          await refreshOrders();
        }
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, [syncAuthenticatedProfile, refreshOrders]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashToRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!user.isSignedIn) {
      localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
    }
  }, [wishlist, user.isSignedIn]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RECENT, JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOCATION, JSON.stringify(deliveryLocation));
  }, [deliveryLocation]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ADDRESS, JSON.stringify(savedAddress));
  }, [savedAddress]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ADDRESSES, JSON.stringify(savedAddresses));
  }, [savedAddresses]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GUEST_ORDERS, JSON.stringify(guestOrderNumbers));
  }, [guestOrderNumbers]);

  const navigate = useCallback((next: RouteState) => {
    if (next.page === 'checkout') {
      if (next.buyNowItem) {
        saveStoredBuyNowItem(next.buyNowItem);
        saveStoredLastOrder(null);
        setLastOrderResult(null);
      } else if (!next.orderId) {
        saveStoredBuyNowItem(undefined);
        saveStoredLastOrder(null);
        setLastOrderResult(null);
      }
    }
    setRoute(next);
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setCategoryMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearLastOrderResult = useCallback(() => {
    saveStoredLastOrder(null);
    setLastOrderResult(null);
  }, []);

  const startBuyNow = useCallback(
    (product: Product, variantId?: string, quantity = 1): boolean => {
      if (!product || !product.id || !product.title || product.price <= 0) {
        showToast('Invalid product details. Please refresh and try again.');
        return false;
      }
      if (!product.inStock || product.stockCount <= 0) {
        showToast(`"${product.title}" is currently out of stock.`);
        return false;
      }
      const chosenVariant =
        product.variants.find((v) => v.id === variantId) || product.variants[0];
      const safeQty = Math.max(1, Math.min(product.stockCount, Math.round(Number(quantity) || 1)));
      const unitPrice = product.price + (chosenVariant?.priceDelta || 0);

      const buyNowItem: CartItem = {
        productId: product.id,
        variantId: chosenVariant?.id || 'default',
        variantLabel: chosenVariant?.label || 'Standard',
        quantity: safeQty,
        title: product.title,
        brand: product.brand,
        unitPrice,
        imageUrl: product.imageUrl,
        visualType: product.visualType,
        primaryColor: chosenVariant?.colorHex || product.primaryColor,
        secondaryColor: product.secondaryColor,
      };

      navigate({ page: 'checkout', buyNowItem });
      return true;
    },
    [navigate, showToast]
  );

  const startCartCheckout = useCallback(() => {
    saveStoredBuyNowItem(undefined);
    saveStoredLastOrder(null);
    setLastOrderResult(null);
    navigate({ page: 'checkout' });
  }, [navigate]);

  const fetchOrderByNumber = useCallback(async (orderNumber: string): Promise<Order | null> => {
    try {
      const res = await authFetch(`/api/orders/${encodeURIComponent(orderNumber)}`);
      if (!res.ok) return null;
      const data = (await res.json()) as { order?: ServerOrderRow };
      if (!data.order) return null;
      return mapServerOrder(data.order);
    } catch {
      return null;
    }
  }, []);

  const trackProductView = useCallback((productId: string) => {
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 10));
  }, []);

  const addToCart = useCallback(
    (product: Product, variantId?: string, quantity = 1, openDrawer = false) => {
      const chosenVariant =
        product.variants.find((v) => v.id === variantId) || product.variants[0];
      const vId = chosenVariant?.id || 'default';
      const vLabel = chosenVariant?.label || 'Standard';
      const unitPrice = product.price + (chosenVariant?.priceDelta || 0);

      setCart((prev) => {
        const idx = prev.findIndex((i) => i.productId === product.id && i.variantId === vId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + quantity };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            variantId: vId,
            variantLabel: vLabel,
            quantity,
            title: product.title,
            brand: product.brand,
            unitPrice,
            imageUrl: product.imageUrl,
            visualType: product.visualType,
            primaryColor: chosenVariant?.colorHex || product.primaryColor,
            secondaryColor: product.secondaryColor,
          },
        ];
      });

      if (openDrawer) {
        setCartDrawerOpen(true);
      } else {
        showToast(`Added "${product.title.slice(0, 34)}..." to cart`, 'View Cart', () =>
          setCartDrawerOpen(true)
        );
      }
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: string, variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId && i.variantId === variantId ? { ...i, quantity } : i
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: string, variantId: string) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlist.includes(productId);
      if (exists) {
        setWishlist((prev) => prev.filter((id) => id !== productId));
        showToast('Removed from your Wishlist');
        if (user.isSignedIn) {
          await authFetch(`/api/wishlist/${encodeURIComponent(productId)}`, {
            method: 'DELETE',
          }).catch(() => undefined);
        }
      } else {
        setWishlist((prev) => [productId, ...prev]);
        showToast('Saved to your Wishlist', 'View Wishlist', () => navigate({ page: 'wishlist' }));
        if (user.isSignedIn) {
          await authFetch('/api/wishlist', {
            method: 'POST',
            body: JSON.stringify({ productId }),
          }).catch(() => undefined);
        }
      }
    },
    [wishlist, user.isSignedIn, navigate, showToast]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const setDeliveryLocation = useCallback(
    (loc: DeliveryLocation) => {
      setDeliveryLocationState(loc);
      setLocationModalOpen(false);
      showToast(`Delivery location updated to ${loc.city}, ${loc.postalCode}`);
    },
    [showToast]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: { fullName: string };
          error?: string;
        };
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'Sign in failed' };
        }
        setInMemorySessionToken(data.token);
        await syncAuthenticatedProfile();
        showToast(`Welcome back, ${data.user?.fullName || email}`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while signing in' };
      }
    },
    [syncAuthenticatedProfile, showToast]
  );

  const registerWithEmail = useCallback(
    async (params: {
      fullName: string;
      email: string;
      phone?: string;
      password: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: { fullName: string };
          error?: string;
        };
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'Registration failed' };
        }
        setInMemorySessionToken(data.token);
        await syncAuthenticatedProfile();
        showToast(`Welcome to VeroMart, ${data.user?.fullName || params.fullName}`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while creating account' };
      }
    },
    [syncAuthenticatedProfile, showToast]
  );

  const signInWithGooglePopup = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      setInMemorySessionToken(null);
      await signInWithGoogle();
      const synced = await syncAuthenticatedProfile();
      if (!synced) {
        return { ok: false, error: 'Could not verify profile with server' };
      }
      showToast('Signed in with Google');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In cancelled or failed';
      return { ok: false, error: msg };
    }
  }, [syncAuthenticatedProfile, showToast]);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; message?: string; error?: string }> => {
      try {
        const cleanEmail = email.trim();
        if (!cleanEmail || !cleanEmail.includes('@')) {
          return { ok: false, error: 'Please enter a valid email address.' };
        }
        await resetFirebasePassword(cleanEmail).catch(() => undefined);
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail }),
        });
        const data = (await res.json()) as { message?: string; error?: string };
        if (!res.ok) {
          return { ok: false, error: data.error || 'Could not process reset request' };
        }
        showToast('Password reset instructions sent if the account exists');
        return { ok: true, message: data.message };
      } catch {
        return { ok: false, error: 'Network error while requesting password reset' };
      }
    },
    [showToast]
  );

  const claimAdminAccess = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await authFetch('/api/auth/claim-admin', { method: 'POST' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not claim admin role' };
      }
      await syncAuthenticatedProfile();
      showToast('Administrator privileges verified');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to contact server' };
    }
  }, [syncAuthenticatedProfile, showToast]);

  const signOut = useCallback(async () => {
    setInMemorySessionToken(null);
    await logOutFirebase().catch(() => undefined);
    setUser((prev) => ({
      ...DEFAULT_USER,
      defaultAddress: prev.defaultAddress,
    }));
    setWishlist(loadJSON<string[]>(STORAGE_KEYS.WISHLIST, []));
    await refreshOrders();
    showToast('You have signed out');
  }, [refreshOrders, showToast]);

  const updateDefaultAddress = useCallback(
    (addr: Address) => {
      setSavedAddress(addr);
      setUser((prev) => ({ ...prev, defaultAddress: addr }));
      setSavedAddresses((prev) => {
        const key = `${addr.street.trim().toLowerCase()}|${addr.postalCode.trim()}`;
        const filtered = prev.filter(
          (a) => `${a.street.trim().toLowerCase()}|${a.postalCode.trim()}` !== key
        );
        return [addr, ...filtered].slice(0, 6);
      });
      setDeliveryLocationState({
        city: addr.city,
        state: addr.state,
        postalCode: addr.postalCode,
        country: addr.country,
      });
      showToast('Default delivery address saved');
    },
    [showToast]
  );

  const addSavedAddress = useCallback(
    (addr: Address) => {
      setSavedAddresses((prev) => [addr, ...prev].slice(0, 6));
      showToast('Address added to your address book');
    },
    [showToast]
  );

  const removeSavedAddress = useCallback(
    (index: number) => {
      setSavedAddresses((prev) => prev.filter((_, idx) => idx !== index));
      showToast('Address removed');
    },
    [showToast]
  );

  const placeWhatsAppOrder = useCallback(
    async ({
      items,
      shippingAddress,
      customerEmail,
      paymentMethod,
      promoCode,
    }: {
      items: CartItem[];
      shippingAddress: Address;
      customerEmail?: string;
      paymentMethod?: string;
      promoCode?: string;
    }) => {
      const res = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: shippingAddress.fullName,
          customerPhone: shippingAddress.phone,
          customerEmail: (customerEmail || user.email || '').trim(),
          deliveryAddress: shippingAddress.street,
          city: shippingAddress.city,
          state: shippingAddress.state,
          pincode: shippingAddress.postalCode,
          paymentMethod: paymentMethod || 'WhatsApp Order Confirmation',
          promoCode: promoCode || '',
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const data = (await res.json()) as {
        order?: ServerOrderRow;
        whatsappUrl?: string;
        whatsappMessage?: string;
        error?: string;
      };

      if (!res.ok || !data.order || !data.whatsappUrl) {
        throw new Error(data.error || 'Failed to submit order request');
      }

      const mapped = mapServerOrder(data.order);
      setOrders((prev) => [mapped, ...prev.filter((o) => o.id !== mapped.id)]);

      const savedPayload = {
        order: mapped,
        whatsappUrl: data.whatsappUrl,
      };
      saveStoredLastOrder(savedPayload);
      setLastOrderResult(savedPayload);
      saveStoredBuyNowItem(undefined);

      if (!user.isSignedIn) {
        setGuestOrderNumbers((prev) => [
          mapped.id,
          ...prev.filter((n) => n !== mapped.id),
        ].slice(0, 30));
      }

      void refreshCatalog();

      return {
        order: mapped,
        whatsappUrl: data.whatsappUrl,
        whatsappMessage: data.whatsappMessage || mapped.whatsappMessage,
      };
    },
    [user.email, user.isSignedIn, refreshCatalog]
  );

  const markOrderWhatsAppSent = useCallback(async (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, whatsappConfirmedSent: true } : o))
    );
    setLastOrderResult((prev) => {
      if (!prev || prev.order.id !== orderId) return prev;
      const updated = { ...prev, order: { ...prev.order, whatsappConfirmedSent: true } };
      saveStoredLastOrder(updated);
      return updated;
    });
    await fetch(`/api/orders/${encodeURIComponent(orderId)}/whatsapp-sent`, {
      method: 'PUT',
    }).catch(() => undefined);
  }, []);

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const res = await authFetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || 'Failed to update order status');
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                deliveryEstimate: getEstimateByStatus(status, o.returnReason),
              }
            : o
        )
      );
      showToast(`Order ${orderId} updated to ${status}`);
    },
    [showToast]
  );

  const requestOrderReturn = useCallback(
    async (orderId: string, reason: string) => {
      const res = await authFetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) {
        showToast('Failed to submit return request');
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'Cancelled',
                deliveryEstimate: `Cancelled (${reason})`,
                returnReason: reason,
              }
            : o
        )
      );
      showToast(`Return request submitted for order ${orderId}`);
    },
    [showToast]
  );

  const updateWhatsAppSettings = useCallback(
    async (settings: WhatsAppSettings): Promise<boolean> => {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          whatsappNumber: settings.whatsappNumber,
          defaultOrderMessage: settings.defaultOrderMessage,
          storeName: settings.businessName,
          storeEmail: settings.storeEmail,
          deliveryCharge: settings.deliveryCharge,
          freeDeliveryThreshold: settings.freeDeliveryThreshold,
        }),
      });
      const data = (await res.json()) as {
        settings?: {
          whatsappNumber: string;
          defaultOrderMessage: string;
          storeName: string;
          storeEmail: string;
          deliveryCharge: number;
          freeDeliveryThreshold: number;
        };
        error?: string;
      };
      if (!res.ok || !data.settings) {
        showToast(data.error || 'Failed to save store settings');
        return false;
      }
      setWhatsappSettings({
        whatsappNumber: data.settings.whatsappNumber,
        defaultOrderMessage: data.settings.defaultOrderMessage,
        businessName: data.settings.storeName,
        storeEmail: data.settings.storeEmail,
        deliveryCharge: data.settings.deliveryCharge,
        freeDeliveryThreshold: data.settings.freeDeliveryThreshold,
      });
      showToast('Store & WhatsApp settings saved to PostgreSQL');
      return true;
    },
    [showToast]
  );

  const getReviewsForProduct = useCallback(
    (productId: string) => {
      return productMap[productId]?.reviews || [];
    },
    [productMap]
  );

  const addReview = useCallback(
    async (
      productId: string,
      review: Omit<ProductReview, 'id' | 'date' | 'verifiedPurchase' | 'helpfulCount'>
    ) => {
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(review),
      });
      if (!res.ok) {
        showToast('Could not submit review. Please try again.');
        return;
      }
      const data = (await res.json()) as { review?: ProductReview };
      if (data.review) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === productId
              ? {
                  ...p,
                  reviewCount: p.reviewCount + 1,
                  reviews: [data.review!, ...p.reviews],
                }
              : p
          )
        );
      }
      showToast('Thank you! Your review has been published.');
    },
    [showToast]
  );

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const p = productMap[item.productId];
        if (!p) return sum;
        const variant = p.variants.find((v) => v.id === item.variantId);
        return sum + (p.price + (variant?.priceDelta || 0)) * item.quantity;
      }, 0),
    [cart, productMap]
  );

  const value: StoreContextValue = {
    route,
    navigate,
    products,
    productMap,
    categories,
    categoryMap,
    catalogLoading,
    refreshCatalog,
    cart,
    cartCount,
    cartSubtotal,
    isCartDrawerOpen,
    setCartDrawerOpen,
    isCategoryMenuOpen,
    setCategoryMenuOpen,
    isLocationModalOpen,
    setLocationModalOpen,
    addToCart,
    startBuyNow,
    startCartCheckout,
    lastOrderResult,
    clearLastOrderResult,
    fetchOrderByNumber,
    updateCartQty,
    removeFromCart,
    clearCart,
    wishlist,
    toggleWishlist,
    isWishlisted,
    recentlyViewed,
    trackProductView,
    deliveryLocation,
    setDeliveryLocation,
    user,
    authLoading,
    signInWithEmail,
    registerWithEmail,
    signInWithGooglePopup,
    requestPasswordReset,
    claimAdminAccess,
    signOut,
    updateDefaultAddress,
    savedAddresses,
    addSavedAddress,
    removeSavedAddress,
    orders,
    refreshOrders,
    placeWhatsAppOrder,
    markOrderWhatsAppSent,
    updateOrderStatus,
    requestOrderReturn,
    whatsappSettings,
    updateWhatsAppSettings,
    getReviewsForProduct,
    addReview,
    toasts,
    dismissToast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
