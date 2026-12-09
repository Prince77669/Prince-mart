import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export interface ProductVariantRow {
  id: string;
  label: string;
  colorHex?: string;
  priceDelta?: number;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').default('').notNull(),
  passwordHash: text('password_hash'),
  role: text('role').default('customer').notNull(), // 'customer' | 'admin'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  categoryName: text('category_name').notNull(),
  categoryImage: text('category_image').default('').notNull(),
  description: text('description').default('').notNull(),
  tagline: text('tagline').default('').notNull(),
  featuredBrand: text('featured_brand').default('').notNull(),
  accentBg: text('accent_bg').default('from-slate-900 to-slate-800').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  sku: text('sku').notNull().unique(),
  productName: text('product_name').notNull(),
  description: text('description').notNull(),
  categoryId: integer('category_id')
    .references(() => categories.id, { onDelete: 'cascade' })
    .notNull(),
  brand: text('brand').notNull(),
  originalPrice: integer('original_price').notNull(),
  sellingPrice: integer('selling_price').notNull(),
  discount: integer('discount').default(0).notNull(),
  stockQuantity: integer('stock_quantity').default(20).notNull(),
  productImages: jsonb('product_images').$type<string[]>().default([]).notNull(),
  visualType: text('visual_type').default('headphones').notNull(),
  primaryColor: text('primary_color').default('#1e293b').notNull(),
  secondaryColor: text('secondary_color').default('#94a3b8').notNull(),
  variantLabel: text('variant_label').default('Option').notNull(),
  variants: jsonb('variants').$type<ProductVariantRow[]>().default([]).notNull(),
  highlights: jsonb('highlights').$type<string[]>().default([]).notNull(),
  specs: jsonb('specs').$type<Record<string, string>>().default({}).notNull(),
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  deliveryInfo: text('delivery_info').default('FREE delivery Tomorrow').notNull(),
  fastDelivery: boolean('fast_delivery').default(true).notNull(),
  rating: doublePrecision('rating').default(4.7).notNull(),
  reviewCount: integer('review_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productReviews = pgTable('product_reviews', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  author: text('author').notNull(),
  rating: integer('rating').notNull(),
  title: text('title').notNull(),
  comment: text('comment').notNull(),
  verifiedPurchase: boolean('verified_purchase').default(true).notNull(),
  helpfulCount: integer('helpful_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email').default('').notNull(),
  deliveryAddress: text('delivery_address').notNull(),
  city: text('city').notNull(),
  state: text('state').default('').notNull(),
  pincode: text('pincode').notNull(),
  paymentMethod: text('payment_method')
    .default('WhatsApp Order Confirmation')
    .notNull(),
  subtotal: integer('subtotal').notNull(),
  discountAmount: integer('discount_amount').default(0).notNull(),
  deliveryCharge: integer('delivery_charge').default(0).notNull(),
  totalAmount: integer('total_amount').notNull(),
  orderStatus: text('order_status').default('Pending Confirmation').notNull(),
  whatsappConfirmedSent: boolean('whatsapp_confirmed_sent').default(false).notNull(),
  whatsappMessage: text('whatsapp_message').default('').notNull(),
  returnReason: text('return_reason'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'restrict' })
    .notNull(),
  productSlug: text('product_slug').notNull(),
  productName: text('product_name').notNull(),
  brand: text('brand').notNull(),
  variantLabel: text('variant_label').default('Standard').notNull(),
  quantity: integer('quantity').notNull(),
  price: integer('price').notNull(),
  totalPrice: integer('total_price').notNull(),
  productImage: text('product_image').default('').notNull(),
  visualType: text('visual_type').default('headphones').notNull(),
  primaryColor: text('primary_color').default('#1e293b').notNull(),
  secondaryColor: text('secondary_color').default('#94a3b8').notNull(),
});

export const wishlist = pgTable(
  'wishlist',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('wishlist_user_product_idx').on(table.userId, table.productId)]
);

export const adminSettings = pgTable('admin_settings', {
  id: serial('id').primaryKey(),
  whatsappNumber: text('whatsapp_number').default('917766997472').notNull(),
  defaultOrderMessage: text('default_order_message')
    .default('Please confirm this order.')
    .notNull(),
  storeName: text('store_name').default('VeroMart Store').notNull(),
  storeEmail: text('store_email').default('support@veromart.in').notNull(),
  deliveryCharge: integer('delivery_charge').default(99).notNull(),
  freeDeliveryThreshold: integer('free_delivery_threshold').default(999).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  reviews: many(productReviews),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));
