export type CategorySlug =
  | 'electronics'
  | 'mobiles-tablets'
  | 'laptops-computers'
  | 'computers'
  | 'fashion-clothing'
  | 'shoes'
  | 'watches'
  | 'home-kitchen'
  | 'furniture'
  | 'beauty-personal-care'
  | 'sports-fitness'
  | 'books'
  | 'toys-games'
  | 'automotive'
  | (string & {});

export interface CategoryInfo {
  id?: number;
  slug: CategorySlug;
  name: string;
  shortName: string;
  categoryImage?: string;
  tagline: string;
  description: string;
  featuredBrand: string;
  accentBg: string;
}

export type ProductTag = 'trending' | 'bestseller' | 'deal' | 'recommended' | 'new_arrival';

export type VisualType =
  | 'headphones'
  | 'camera'
  | 'speaker'
  | 'oled-tv'
  | 'smartphone'
  | 'tablet'
  | 'ereader'
  | 'powerbank'
  | 'laptop'
  | 'monitor'
  | 'keyboard'
  | 'desktop'
  | 'jacket'
  | 'shirt'
  | 'dress'
  | 'hoodie'
  | 'sneakers'
  | 'running-shoe'
  | 'boots'
  | 'loafers'
  | 'chronograph'
  | 'smartwatch'
  | 'diver-watch'
  | 'dress-watch'
  | 'espresso'
  | 'airfryer'
  | 'blender'
  | 'cookware'
  | 'lounge-chair'
  | 'desk'
  | 'sofa'
  | 'lamp'
  | 'serum'
  | 'cream'
  | 'hairdryer'
  | 'fragrance'
  | 'dumbbell'
  | 'yogamat'
  | 'fitness-bike'
  | 'backpack'
  | 'book-hardcover'
  | 'book-design'
  | 'book-cookbook'
  | 'book-sci-fi'
  | 'boardgame'
  | 'building-set'
  | 'drone'
  | 'puzzle'
  | 'dashcam'
  | 'car-charger'
  | 'car-vacuum'
  | 'tire-inflator';

export interface ProductVariant {
  id: string;
  label: string;
  colorHex?: string;
  priceDelta?: number;
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
}

export interface Product {
  id: string;
  dbId?: number;
  sku: string;
  title: string;
  brand: string;
  category: CategorySlug;
  categoryId?: number;
  categoryName?: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  deliveryInfo: string;
  fastDelivery: boolean;
  inStock: boolean;
  stockCount: number;
  imageUrl?: string;
  productImages?: string[];
  visualType: VisualType;
  primaryColor: string;
  secondaryColor: string;
  variants: ProductVariant[];
  variantLabel: string;
  highlights: string[];
  description: string;
  specs: Record<string, string>;
  tags: ProductTag[];
  reviews: ProductReview[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  variantLabel: string;
  quantity: number;
  title?: string;
  brand?: string;
  unitPrice?: number;
  imageUrl?: string;
  visualType?: VisualType;
  primaryColor?: string;
  secondaryColor?: string;
}

export interface DeliveryLocation {
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Address {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface UserProfile {
  isSignedIn: boolean;
  id?: number;
  uid?: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  memberSince: string;
  defaultAddress: Address;
}

export interface OrderItem {
  productId: string;
  title: string;
  brand: string;
  variantLabel: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  visualType: VisualType;
  primaryColor: string;
  secondaryColor: string;
}

export type OrderStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface Order {
  id: string;
  dbId?: number;
  placedAt: string;
  deliveryEstimate: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  paymentMethod: string;
  shippingAddress: Address;
  whatsappConfirmedSent: boolean;
  whatsappMessage: string;
  returnReason?: string | null;
}

export interface WhatsAppSettings {
  whatsappNumber: string;
  defaultOrderMessage: string;
  businessName: string;
  storeEmail: string;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
}

export interface AdminDashboardSummary {
  totalSales: number;
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  totalProducts: number;
  totalCustomers: number;
  lowStockProducts: number;
}

export type InfoTopic =
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'returns'
  | 'shipping';

export type RouteState =
  | { page: 'home' }
  | { page: 'category'; slug: CategorySlug }
  | { page: 'deals' }
  | { page: 'search'; query: string; category: CategorySlug | 'all' }
  | { page: 'product'; id: string }
  | { page: 'cart' }
  | { page: 'checkout'; buyNowItem?: CartItem; orderId?: string }
  | { page: 'orders' }
  | { page: 'wishlist' }
  | { page: 'account' }
  | { page: 'customer-service' }
  | { page: 'admin' }
  | { page: 'info'; topic: InfoTopic };
