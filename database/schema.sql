-- VeroMart PostgreSQL Database Schema
-- Matches Drizzle ORM schema in src/db/schema.ts

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'customer', -- 'customer' | 'admin'
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category_name TEXT NOT NULL,
  category_image TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  featured_brand TEXT NOT NULL DEFAULT '',
  accent_bg TEXT NOT NULL DEFAULT 'from-slate-900 to-slate-800',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  product_name TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  brand TEXT NOT NULL,
  original_price INTEGER NOT NULL,
  selling_price INTEGER NOT NULL,
  discount INTEGER NOT NULL DEFAULT 0,
  stock_quantity INTEGER NOT NULL DEFAULT 20,
  product_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  visual_type TEXT NOT NULL DEFAULT 'headphones',
  primary_color TEXT NOT NULL DEFAULT '#1e293b',
  secondary_color TEXT NOT NULL DEFAULT '#94a3b8',
  variant_label TEXT NOT NULL DEFAULT 'Option',
  variants JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  delivery_info TEXT NOT NULL DEFAULT 'FREE delivery Tomorrow',
  fast_delivery BOOLEAN NOT NULL DEFAULT TRUE,
  rating DOUBLE PRECISION NOT NULL DEFAULT 4.7,
  review_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  rating INTEGER NOT NULL,
  title TEXT NOT NULL,
  comment TEXT NOT NULL,
  verified_purchase BOOLEAN NOT NULL DEFAULT TRUE,
  helpful_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  delivery_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT '',
  pincode TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'WhatsApp Order Confirmation',
  subtotal INTEGER NOT NULL,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  delivery_charge INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL,
  order_status TEXT NOT NULL DEFAULT 'Pending Confirmation',
  whatsapp_confirmed_sent BOOLEAN NOT NULL DEFAULT FALSE,
  whatsapp_message TEXT NOT NULL DEFAULT '',
  return_reason TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_slug TEXT NOT NULL,
  product_name TEXT NOT NULL,
  brand TEXT NOT NULL,
  variant_label TEXT NOT NULL DEFAULT 'Standard',
  quantity INTEGER NOT NULL,
  price INTEGER NOT NULL,
  total_price INTEGER NOT NULL,
  product_image TEXT NOT NULL DEFAULT '',
  visual_type TEXT NOT NULL DEFAULT 'headphones',
  primary_color TEXT NOT NULL DEFAULT '#1e293b',
  secondary_color TEXT NOT NULL DEFAULT '#94a3b8'
);

CREATE TABLE IF NOT EXISTS wishlist (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS wishlist_user_product_idx ON wishlist(user_id, product_id);

CREATE TABLE IF NOT EXISTS admin_settings (
  id SERIAL PRIMARY KEY,
  whatsapp_number TEXT NOT NULL DEFAULT '917766997472',
  default_order_message TEXT NOT NULL DEFAULT 'Please confirm this order.',
  store_name TEXT NOT NULL DEFAULT 'VeroMart Store',
  store_email TEXT NOT NULL DEFAULT 'support@veromart.in',
  delivery_charge INTEGER NOT NULL DEFAULT 99,
  free_delivery_threshold INTEGER NOT NULL DEFAULT 999,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Access Control Summary (Enforced in Express API middleware: src/middleware/auth.ts):
-- * Public read: categories, products, product_reviews, public settings.
-- * Authenticated user: /api/auth/profile, /api/wishlist/*, customer order history.
-- * Admin-only (role = 'admin'): product/category CRUD, /api/admin/*, /api/orders/:id/status.
