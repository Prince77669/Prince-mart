import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';

import { db } from './src/db/index.ts';
import {
  adminSettings,
  categories,
  orderItems,
  orders,
  productReviews,
  products,
  users,
  wishlist,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  type AuthRequest,
  getOrCreateDbUser,
  hashPassword,
  optionalAuth,
  requireAdmin,
  requireAuth,
  signSessionToken,
  verifyPassword,
} from './src/middleware/auth.ts';

dotenv.config();

const VALID_ORDER_STATUSES = [
  'Pending Confirmation',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');

function sanitizeDigits(value: string): string {
  return value.replace(/[^\d]/g, '');
}

function formatINRServer(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function buildServerWhatsAppMessage(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  pincode: string;
  items: { productName: string; variantLabel: string; quantity: number; price: number }[];
  subtotal: number;
  discountAmount: number;
  deliveryCharge: number;
  totalAmount: number;
  defaultOrderMessage: string;
}): string {
  const fullAddress =
    [params.deliveryAddress, params.city, params.state].filter(Boolean).join(', ') +
    (params.pincode ? ` - ${params.pincode}` : '');

  const isSingle = params.items.length === 1;
  const productLines = params.items
    .map((item, idx) => {
      const label =
        item.variantLabel && item.variantLabel !== 'Standard'
          ? `${item.productName} (${item.variantLabel})`
          : item.productName;
      const productPrefix = isSingle ? 'Product' : `Product ${idx + 1}`;
      return `${productPrefix}: ${label}\nQuantity: ${item.quantity}\nPrice: ${formatINRServer(item.price)}`;
    })
    .join('\n\n');

  const lines = [
    'NEW ORDER!',
    '',
    `Order ID: ${params.orderNumber}`,
    '',
    `Customer Name: ${params.customerName}`,
    `Mobile: ${params.customerPhone}`,
    `Address: ${fullAddress}`,
    '',
    productLines,
    '',
  ];

  if (!isSingle) {
    lines.push(`Subtotal: ${formatINRServer(params.subtotal)}`);
  }
  if (params.discountAmount > 0) {
    lines.push(`Discount: -${formatINRServer(params.discountAmount)}`);
  }
  if (params.deliveryCharge > 0) {
    lines.push(`Delivery Charges: ${formatINRServer(params.deliveryCharge)}`);
  }

  lines.push(`Total Amount: ${formatINRServer(params.totalAmount)}`);
  lines.push('');
  lines.push('Order Status: Pending Confirmation.');

  return lines.join('\n');
}

function mapProductRow(
  p: typeof products.$inferSelect,
  catMap: Record<number, typeof categories.$inferSelect>,
  reviewsList: (typeof productReviews.$inferSelect)[] = []
) {
  const cat = catMap[p.categoryId];
  return {
    id: p.slug,
    dbId: p.id,
    sku: p.sku,
    title: p.productName,
    brand: p.brand,
    category: cat?.slug || 'electronics',
    categoryId: p.categoryId,
    categoryName: cat?.categoryName || 'Electronics',
    price: p.sellingPrice,
    originalPrice: p.originalPrice,
    discountPercent: p.discount,
    rating: p.rating,
    reviewCount: p.reviewCount,
    deliveryInfo: p.deliveryInfo,
    fastDelivery: p.fastDelivery,
    inStock: p.stockQuantity > 0,
    stockCount: p.stockQuantity,
    imageUrl: p.productImages[0] || undefined,
    productImages: p.productImages,
    visualType: p.visualType,
    primaryColor: p.primaryColor,
    secondaryColor: p.secondaryColor,
    variants: p.variants,
    variantLabel: p.variantLabel,
    highlights: p.highlights,
    description: p.description,
    specs: p.specs,
    tags: p.tags,
    reviews: reviewsList.map((r) => ({
      id: String(r.id),
      author: r.author,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      date: r.createdAt.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      verifiedPurchase: r.verifiedPurchase,
      helpfulCount: r.helpfulCount,
    })),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set<string>(['http://localhost:3000', 'http://127.0.0.1:3000']);
  if (process.env['APP_URL']) {
    try {
      allowedOrigins.add(new URL(process.env['APP_URL']).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin) || origin.endsWith('.run.app') || origin.endsWith('.vercel.app')) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '6mb' }));

  const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly.' },
  });

  const strictLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Rate limit exceeded. Please wait before retrying.' },
  });

  app.use('/api', generalLimiter);

  const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
  const ASSETS_DIR = path.resolve(process.cwd(), 'src', 'assets');
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOAD_DIR));
  app.use('/src/assets', express.static(ASSETS_DIR));
  app.use('/assets', express.static(ASSETS_DIR));
  app.use(express.static(PUBLIC_DIR));

  // Direct ZIP Download Endpoint for complete project source export
  app.get('/api/download-source', (_req, res) => {
    const zipPath = path.resolve(PUBLIC_DIR, 'veromart-ecommerce-source.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Source archive is not generated yet.' });
      return;
    }
    res.download(zipPath, 'veromart-ecommerce-source.zip');
  });

  // Health endpoint
  app.get('/api/health', async (_req, res) => {
    res.json({ status: 'ok', service: 'veromart-api' });
  });

  // ==========================================
  // AUTH & USER ENDPOINTS
  // ==========================================
  app.post('/api/auth/register', strictLimiter, async (req, res) => {
    try {
      await ensureSeeded();
      const { fullName, email, phone, password } = req.body as {
        fullName?: string;
        email?: string;
        phone?: string;
        password?: string;
      };

      if (!fullName || !email || !password || password.length < 6) {
        res.status(400).json({
          error: 'Full name, valid email, and password (min 6 characters) are required.',
        });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);
      if (existing.length > 0) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const [{ adminCount }] = await db
        .select({ adminCount: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.role, 'admin'));

      const configuredAdmin = (process.env['ADMIN_EMAIL'] || '').trim().toLowerCase();
      const isAdmin =
        adminCount === 0 ||
        normalizedEmail === 'logicxpk@gmail.com' ||
        (Boolean(configuredAdmin) && normalizedEmail === configuredAdmin);

      const uid = `vm-user-${crypto.randomUUID()}`;
      const passwordHash = hashPassword(password);

      const [created] = await db
        .insert(users)
        .values({
          uid,
          fullName: fullName.trim(),
          email: normalizedEmail,
          phone: (phone || '').trim(),
          passwordHash,
          role: isAdmin ? 'admin' : 'customer',
        })
        .returning();

      const token = signSessionToken({ uid: created.uid, email: created.email });
      res.status(201).json({
        token,
        user: {
          id: created.id,
          uid: created.uid,
          fullName: created.fullName,
          email: created.email,
          phone: created.phone,
          role: created.role,
        },
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
  });

  app.post('/api/auth/login', strictLimiter, async (req, res) => {
    try {
      await ensureSeeded();
      const { email, password } = req.body as { email?: string; password?: string };
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const found = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);
      if (found.length === 0 || !found[0].passwordHash) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const userRow = found[0];
      if (!userRow.passwordHash || !verifyPassword(password, userRow.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signSessionToken({ uid: userRow.uid, email: userRow.email });
      res.json({
        token,
        user: {
          id: userRow.id,
          uid: userRow.uid,
          fullName: userRow.fullName,
          email: userRow.email,
          phone: userRow.phone,
          role: userRow.role,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Sign in failed. Please try again.' });
    }
  });

  app.get('/api/auth/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      res.json({ user: req.authUser });
    } catch (error) {
      console.error('Profile error:', error);
      res.status(500).json({ error: 'Failed to load profile' });
    }
  });

  app.post('/api/auth/forgot-password', strictLimiter, async (req, res) => {
    try {
      await ensureSeeded();
      const { email } = req.body as { email?: string };
      if (!email || !email.includes('@')) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      // Generic confirmation prevents user-enumeration while confirming receipt
      res.json({
        sent: true,
        message:
          'If an account is registered for that email, password reset instructions have been sent.',
      });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ error: 'Could not process password reset request.' });
    }
  });

  app.post('/api/auth/claim-admin', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const caller = req.authUser!;
      if (caller.role === 'admin') {
        res.json({ user: caller });
        return;
      }

      const [{ adminCount }] = await db
        .select({ adminCount: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.role, 'admin'));

      const configuredAdmin = (process.env['ADMIN_EMAIL'] || '').trim().toLowerCase();
      const canClaim =
        adminCount === 0 ||
        caller.email.toLowerCase() === 'logicxpk@gmail.com' ||
        (Boolean(configuredAdmin) && caller.email.toLowerCase() === configuredAdmin);

      if (!canClaim) {
        res.status(403).json({ error: 'An administrator account has already been claimed.' });
        return;
      }

      const [updated] = await db
        .update(users)
        .set({ role: 'admin' })
        .where(eq(users.id, caller.id))
        .returning();

      res.json({
        user: {
          id: updated.id,
          uid: updated.uid,
          email: updated.email,
          fullName: updated.fullName,
          phone: updated.phone,
          role: updated.role,
        },
      });
    } catch (error) {
      console.error('Claim admin error:', error);
      res.status(500).json({ error: 'Failed to verify admin status.' });
    }
  });

  // ==========================================
  // CATEGORY APIs
  // ==========================================
  app.get('/api/categories', async (_req, res) => {
    try {
      await ensureSeeded();
      const rows = await db.select().from(categories).orderBy(categories.id);
      res.json({
        categories: rows.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.categoryName,
          shortName: c.categoryName.split(' & ')[0],
          categoryImage: c.categoryImage,
          tagline: c.tagline,
          description: c.description,
          featuredBrand: c.featuredBrand,
          accentBg: c.accentBg,
        })),
      });
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ error: 'Failed to load categories' });
    }
  });

  app.post('/api/categories', requireAdmin, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const { slug, categoryName, description, categoryImage, tagline, featuredBrand } = req.body as {
        slug?: string;
        categoryName?: string;
        description?: string;
        categoryImage?: string;
        tagline?: string;
        featuredBrand?: string;
      };
      if (!categoryName || !slug) {
        res.status(400).json({ error: 'categoryName and slug are required' });
        return;
      }
      const [created] = await db
        .insert(categories)
        .values({
          slug: slug.trim().toLowerCase(),
          categoryName: categoryName.trim(),
          description: (description || '').trim(),
          categoryImage: (categoryImage || '').trim(),
          tagline: (tagline || '').trim(),
          featuredBrand: (featuredBrand || '').trim(),
        })
        .returning();
      res.status(201).json({ category: created });
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ error: 'Failed to create category' });
    }
  });

  app.put('/api/categories/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid category ID' });
        return;
      }
      const { categoryName, description, categoryImage } = req.body as {
        categoryName?: string;
        description?: string;
        categoryImage?: string;
      };
      const [updated] = await db
        .update(categories)
        .set({
          ...(categoryName ? { categoryName: categoryName.trim() } : {}),
          ...(description !== undefined ? { description: description.trim() } : {}),
          ...(categoryImage !== undefined ? { categoryImage: categoryImage.trim() } : {}),
        })
        .where(eq(categories.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Category not found' });
        return;
      }
      res.json({ category: updated });
    } catch (error) {
      console.error('Update category error:', error);
      res.status(500).json({ error: 'Failed to update category' });
    }
  });

  app.delete('/api/categories/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid category ID' });
        return;
      }
      await db.delete(categories).where(eq(categories.id, id));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(500).json({ error: 'Failed to delete category' });
    }
  });

  // ==========================================
  // PRODUCT APIs
  // ==========================================
  app.get('/api/products/search', async (req, res) => {
    try {
      await ensureSeeded();
      const q = String(req.query.q || '').trim();
      const catSlug = String(req.query.category || 'all').trim();

      const catRows = await db.select().from(categories);
      const catMap = Object.fromEntries(catRows.map((c) => [c.id, c]));
      const catBySlug = Object.fromEntries(catRows.map((c) => [c.slug, c]));

      const conditions = [];
      if (catSlug !== 'all' && catBySlug[catSlug]) {
        conditions.push(eq(products.categoryId, catBySlug[catSlug].id));
      }
      if (q) {
        const pattern = `%${q}%`;
        conditions.push(
          or(
            ilike(products.productName, pattern),
            ilike(products.brand, pattern),
            ilike(products.description, pattern)
          )
        );
      }

      const rows =
        conditions.length > 0
          ? await db
              .select()
              .from(products)
              .where(and(...conditions))
          : await db.select().from(products);

      res.json({ products: rows.map((p) => mapProductRow(p, catMap)) });
    } catch (error) {
      console.error('Search products error:', error);
      res.status(500).json({ error: 'Search failed' });
    }
  });

  app.get('/api/products', async (req, res) => {
    try {
      await ensureSeeded();
      const categoryFilter = req.query.category ? String(req.query.category) : null;
      const catRows = await db.select().from(categories);
      const catMap = Object.fromEntries(catRows.map((c) => [c.id, c]));
      const catBySlug = Object.fromEntries(catRows.map((c) => [c.slug, c]));

      const rows =
        categoryFilter && categoryFilter !== 'all' && catBySlug[categoryFilter]
          ? await db
              .select()
              .from(products)
              .where(eq(products.categoryId, catBySlug[categoryFilter].id))
              .orderBy(products.id)
          : await db.select().from(products).orderBy(products.id);

      const allReviews = await db
        .select()
        .from(productReviews)
        .orderBy(desc(productReviews.createdAt));

      const reviewsByProd: Record<number, (typeof productReviews.$inferSelect)[]> = {};
      for (const r of allReviews) {
        if (!reviewsByProd[r.productId]) reviewsByProd[r.productId] = [];
        reviewsByProd[r.productId].push(r);
      }

      res.json({
        products: rows.map((p) => mapProductRow(p, catMap, reviewsByProd[p.id] || [])),
      });
    } catch (error) {
      console.error('Get products error:', error);
      res.status(500).json({ error: 'Failed to load products' });
    }
  });

  app.get('/api/products/:id', async (req, res) => {
    try {
      await ensureSeeded();
      const param = req.params.id;
      const numericId = /^\d+$/.test(param) ? Number(param) : null;

      const found =
        numericId !== null
          ? await db.select().from(products).where(eq(products.id, numericId)).limit(1)
          : await db.select().from(products).where(eq(products.slug, param)).limit(1);

      if (found.length === 0) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      const p = found[0];
      const catRows = await db.select().from(categories).where(eq(categories.id, p.categoryId));
      const catMap = Object.fromEntries(catRows.map((c) => [c.id, c]));
      const revs = await db
        .select()
        .from(productReviews)
        .where(eq(productReviews.productId, p.id))
        .orderBy(desc(productReviews.createdAt));

      res.json({ product: mapProductRow(p, catMap, revs) });
    } catch (error) {
      console.error('Get product error:', error);
      res.status(500).json({ error: 'Failed to load product details' });
    }
  });

  app.post('/api/products', requireAdmin, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const body = req.body as {
        productName?: string;
        description?: string;
        categorySlug?: string;
        categoryId?: number;
        brand?: string;
        originalPrice?: number;
        sellingPrice?: number;
        stockQuantity?: number;
        productImages?: string[];
        visualType?: string;
        highlights?: string[];
      };

      if (!body.productName || !body.brand || !body.sellingPrice || body.sellingPrice <= 0) {
        res.status(400).json({
          error: 'Product name, brand, and valid selling price are required.',
        });
        return;
      }

      const catRows = await db.select().from(categories);
      let targetCat = catRows.find((c) => c.id === Number(body.categoryId));
      if (!targetCat && body.categorySlug) {
        targetCat = catRows.find((c) => c.slug === body.categorySlug);
      }
      if (!targetCat) targetCat = catRows[0];

      const orig = Math.max(Number(body.originalPrice || body.sellingPrice), Number(body.sellingPrice));
      const sell = Number(body.sellingPrice);
      const discount = orig > sell ? Math.round(((orig - sell) / orig) * 100) : 0;

      const slugBase = body.productName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
      const slug = `${slugBase}-${Date.now().toString(36)}`;
      const sku = `VM-${Date.now().toString(36).toUpperCase()}`;

      const [created] = await db
        .insert(products)
        .values({
          slug,
          sku,
          productName: body.productName.trim(),
          description: (body.description || 'Quality verified product from VeroMart.').trim(),
          categoryId: targetCat.id,
          brand: body.brand.trim(),
          originalPrice: Math.round(orig),
          sellingPrice: Math.round(sell),
          discount,
          stockQuantity: Math.max(0, Number(body.stockQuantity ?? 20)),
          productImages: Array.isArray(body.productImages) ? body.productImages : [],
          visualType: body.visualType || 'headphones',
          variants: [{ id: 'default', label: 'Standard Edition', priceDelta: 0 }],
          variantLabel: 'Edition',
          highlights:
            Array.isArray(body.highlights) && body.highlights.length > 0
              ? body.highlights
              : ['Verified authentic product', '30-day return guarantee'],
          specs: { Brand: body.brand.trim(), SKU: sku },
          tags: ['new_arrival'],
        })
        .returning();

      const catMap = Object.fromEntries(catRows.map((c) => [c.id, c]));
      res.status(201).json({ product: mapProductRow(created, catMap) });
    } catch (error) {
      console.error('Create product error:', error);
      res.status(500).json({ error: 'Failed to create product' });
    }
  });

  app.put('/api/products/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const param = req.params.id;
      const numericId = /^\d+$/.test(param) ? Number(param) : null;
      const existing =
        numericId !== null
          ? await db.select().from(products).where(eq(products.id, numericId)).limit(1)
          : await db.select().from(products).where(eq(products.slug, param)).limit(1);

      if (existing.length === 0) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      const current = existing[0];

      const body = req.body as {
        productName?: string;
        description?: string;
        brand?: string;
        originalPrice?: number;
        sellingPrice?: number;
        stockQuantity?: number;
        productImages?: string[];
        categorySlug?: string;
      };

      let categoryId = current.categoryId;
      if (body.categorySlug) {
        const cat = await db
          .select()
          .from(categories)
          .where(eq(categories.slug, body.categorySlug))
          .limit(1);
        if (cat[0]) categoryId = cat[0].id;
      }

      const nextSelling =
        body.sellingPrice !== undefined ? Math.round(Number(body.sellingPrice)) : current.sellingPrice;
      const nextOriginal =
        body.originalPrice !== undefined
          ? Math.max(Math.round(Number(body.originalPrice)), nextSelling)
          : Math.max(current.originalPrice, nextSelling);
      const nextDiscount =
        nextOriginal > nextSelling
          ? Math.round(((nextOriginal - nextSelling) / nextOriginal) * 100)
          : 0;

      const [updated] = await db
        .update(products)
        .set({
          categoryId,
          productName: body.productName ? body.productName.trim() : current.productName,
          description: body.description !== undefined ? body.description.trim() : current.description,
          brand: body.brand ? body.brand.trim() : current.brand,
          originalPrice: nextOriginal,
          sellingPrice: nextSelling,
          discount: nextDiscount,
          stockQuantity:
            body.stockQuantity !== undefined
              ? Math.max(0, Math.round(Number(body.stockQuantity)))
              : current.stockQuantity,
          productImages: Array.isArray(body.productImages)
            ? body.productImages
            : current.productImages,
        })
        .where(eq(products.id, current.id))
        .returning();

      const catRows = await db.select().from(categories);
      const catMap = Object.fromEntries(catRows.map((c) => [c.id, c]));
      res.json({ product: mapProductRow(updated, catMap) });
    } catch (error) {
      console.error('Update product error:', error);
      res.status(500).json({ error: 'Failed to update product' });
    }
  });

  app.delete('/api/products/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const param = req.params.id;
      const numericId = /^\d+$/.test(param) ? Number(param) : null;
      const existing =
        numericId !== null
          ? await db.select().from(products).where(eq(products.id, numericId)).limit(1)
          : await db.select().from(products).where(eq(products.slug, param)).limit(1);

      if (existing.length === 0) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      await db.delete(products).where(eq(products.id, existing[0].id));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete product error:', error);
      res.status(500).json({
        error: 'Cannot delete product with existing order history. Set stock to 0 instead.',
      });
    }
  });

  app.post('/api/products/:id/reviews', async (req, res) => {
    try {
      await ensureSeeded();
      const param = req.params.id;
      const numericId = /^\d+$/.test(param) ? Number(param) : null;
      const existing =
        numericId !== null
          ? await db.select().from(products).where(eq(products.id, numericId)).limit(1)
          : await db.select().from(products).where(eq(products.slug, param)).limit(1);

      if (existing.length === 0) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      const { author, rating, title, comment } = req.body as {
        author?: string;
        rating?: number;
        title?: string;
        comment?: string;
      };
      if (!title?.trim() || !comment?.trim()) {
        res.status(400).json({ error: 'Review title and comment are required.' });
        return;
      }
      const clampedRating = Math.min(5, Math.max(1, Math.round(Number(rating || 5))));

      const [created] = await db
        .insert(productReviews)
        .values({
          productId: existing[0].id,
          author: author?.trim() || 'Verified Customer',
          rating: clampedRating,
          title: title.trim(),
          comment: comment.trim(),
          verifiedPurchase: true,
        })
        .returning();

      await db
        .update(products)
        .set({ reviewCount: existing[0].reviewCount + 1 })
        .where(eq(products.id, existing[0].id));

      res.status(201).json({
        review: {
          id: String(created.id),
          author: created.author,
          rating: created.rating,
          title: created.title,
          comment: created.comment,
          date: created.createdAt.toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          }),
          verifiedPurchase: created.verifiedPurchase,
          helpfulCount: created.helpfulCount,
        },
      });
    } catch (error) {
      console.error('Create review error:', error);
      res.status(500).json({ error: 'Failed to submit review' });
    }
  });

  // ==========================================
  // WISHLIST APIs (Authenticated)
  // ==========================================
  app.get('/api/wishlist', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const rows = await db
        .select({
          wishlistId: wishlist.id,
          productSlug: products.slug,
          productId: products.id,
        })
        .from(wishlist)
        .innerJoin(products, eq(wishlist.productId, products.id))
        .where(eq(wishlist.userId, req.authUser!.id));

      res.json({ items: rows });
    } catch (error) {
      console.error('Get wishlist error:', error);
      res.status(500).json({ error: 'Failed to fetch wishlist' });
    }
  });

  app.post('/api/wishlist', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const { productId } = req.body as { productId?: string | number };
      if (!productId) {
        res.status(400).json({ error: 'productId is required' });
        return;
      }

      const prod =
        typeof productId === 'number' || /^\d+$/.test(String(productId))
          ? await db
              .select()
              .from(products)
              .where(eq(products.id, Number(productId)))
              .limit(1)
          : await db
              .select()
              .from(products)
              .where(eq(products.slug, String(productId)))
              .limit(1);

      if (prod.length === 0) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      await db
        .insert(wishlist)
        .values({ userId: req.authUser!.id, productId: prod[0].id })
        .onConflictDoNothing();

      res.status(201).json({ productSlug: prod[0].slug });
    } catch (error) {
      console.error('Add wishlist error:', error);
      res.status(500).json({ error: 'Failed to save to wishlist' });
    }
  });

  app.delete('/api/wishlist/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const param = req.params.id;
      const userId = req.authUser!.id;
      if (/^\d+$/.test(param)) {
        const num = Number(param);
        await db
          .delete(wishlist)
          .where(
            and(
              eq(wishlist.userId, userId),
              or(eq(wishlist.id, num), eq(wishlist.productId, num))
            )
          );
      } else {
        const prod = await db
          .select()
          .from(products)
          .where(eq(products.slug, param))
          .limit(1);
        if (prod[0]) {
          await db
            .delete(wishlist)
            .where(and(eq(wishlist.userId, userId), eq(wishlist.productId, prod[0].id)));
        }
      }
      res.json({ removed: true });
    } catch (error) {
      console.error('Delete wishlist error:', error);
      res.status(500).json({ error: 'Failed to remove from wishlist' });
    }
  });

  // ==========================================
  // PUBLIC SETTINGS (for Checkout WhatsApp link & Delivery Charge)
  // ==========================================
  app.get('/api/settings/public', async (_req, res) => {
    try {
      await ensureSeeded();
      const rows = await db.select().from(adminSettings).limit(1);
      const s = rows[0];
      res.json({
        settings: {
          whatsappNumber: s.whatsappNumber,
          defaultOrderMessage: s.defaultOrderMessage,
          businessName: s.storeName,
          storeEmail: s.storeEmail,
          deliveryCharge: s.deliveryCharge,
          freeDeliveryThreshold: s.freeDeliveryThreshold,
        },
      });
    } catch (error) {
      console.error('Public settings error:', error);
      res.status(500).json({ error: 'Failed to load store settings' });
    }
  });

  // ==========================================
  // ORDER & WHATSAPP BACKEND APIs
  // ==========================================
  app.post('/api/orders', strictLimiter, optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const body = req.body as {
        customerName?: string;
        customerPhone?: string;
        customerEmail?: string;
        deliveryAddress?: string;
        city?: string;
        state?: string;
        pincode?: string;
        paymentMethod?: string;
        promoCode?: string;
        items?: { productId: string | number; variantId?: string; quantity: number }[];
      };

      const customerName = (body.customerName || '').trim();
      const customerPhone = (body.customerPhone || '').trim();
      const deliveryAddress = (body.deliveryAddress || '').trim();
      const city = (body.city || '').trim();
      const state = (body.state || '').trim();
      const pincode = (body.pincode || '').trim().replace(/\s+/g, '');
      const paymentMethod = (body.paymentMethod || 'WhatsApp Order Confirmation').trim();

      if (customerName.length < 2) {
        res.status(400).json({ error: 'Please enter your Full Name.' });
        return;
      }
      if (sanitizeDigits(customerPhone).length < 10) {
        res.status(400).json({ error: 'Please enter a valid 10-digit Mobile Number.' });
        return;
      }
      if (deliveryAddress.length < 5 || !city) {
        res.status(400).json({
          error: 'Please enter your complete Delivery Address and City.',
        });
        return;
      }
      if (!/^\d{6}$/.test(pincode)) {
        res.status(400).json({ error: 'Please enter a valid 6-digit PIN Code.' });
        return;
      }

      if (!Array.isArray(body.items) || body.items.length === 0) {
        res.status(400).json({ error: 'Order must contain at least one product.' });
        return;
      }

      const settingsRows = await db.select().from(adminSettings).limit(1);
      const settings = settingsRows[0];
      const waDigits = sanitizeDigits(settings.whatsappNumber);
      if (!waDigits) {
        res.status(400).json({ error: 'Store WhatsApp number is not configured.' });
        return;
      }

      const result = await db.transaction(async (tx) => {
        const verifiedItems: {
          productId: number;
          productSlug: string;
          productName: string;
          brand: string;
          variantLabel: string;
          quantity: number;
          price: number;
          totalPrice: number;
          productImage: string;
          visualType: string;
          primaryColor: string;
          secondaryColor: string;
        }[] = [];

        for (const reqItem of body.items!) {
          const qty = Math.max(1, Math.min(50, Math.round(Number(reqItem.quantity || 1))));
          const isNumeric =
            typeof reqItem.productId === 'number' || /^\d+$/.test(String(reqItem.productId));

          const prodRows = isNumeric
            ? await tx
                .select()
                .from(products)
                .where(eq(products.id, Number(reqItem.productId)))
                .limit(1)
            : await tx
                .select()
                .from(products)
                .where(eq(products.slug, String(reqItem.productId)))
                .limit(1);

          if (prodRows.length === 0) {
            throw new Error(`PRODUCT_NOT_FOUND:${String(reqItem.productId)}`);
          }
          const prod = prodRows[0];

          if (prod.stockQuantity < qty) {
            throw new Error(`INSUFFICIENT_STOCK:${prod.productName}`);
          }

          const chosenVariant =
            prod.variants.find((v) => v.id === reqItem.variantId) || prod.variants[0];
          const unitPrice = prod.sellingPrice + (chosenVariant?.priceDelta || 0);
          const lineTotal = unitPrice * qty;

          // Atomic stock check & decrement
          const updatedStock = await tx
            .update(products)
            .set({ stockQuantity: sql`${products.stockQuantity} - ${qty}` })
            .where(and(eq(products.id, prod.id), sql`${products.stockQuantity} >= ${qty}`))
            .returning();

          if (updatedStock.length === 0) {
            throw new Error(`INSUFFICIENT_STOCK:${prod.productName}`);
          }

          verifiedItems.push({
            productId: prod.id,
            productSlug: prod.slug,
            productName: prod.productName,
            brand: prod.brand,
            variantLabel: chosenVariant?.label || 'Standard',
            quantity: qty,
            price: unitPrice,
            totalPrice: lineTotal,
            productImage: prod.productImages[0] || '',
            visualType: prod.visualType,
            primaryColor: prod.primaryColor,
            secondaryColor: prod.secondaryColor,
          });
        }

        const subtotal = verifiedItems.reduce((sum, i) => sum + i.totalPrice, 0);
        const promoDiscount =
          body.promoCode && body.promoCode.trim().toUpperCase() === 'SAVE10'
            ? Math.round(subtotal * 0.1)
            : 0;
        const deliveryCharge =
          subtotal >= settings.freeDeliveryThreshold || subtotal === 0
            ? 0
            : settings.deliveryCharge;
        const totalAmount = Math.max(0, subtotal - promoDiscount + deliveryCharge);

        const orderNumber = `VM-${Math.floor(100000 + Math.random() * 899999)}-${Math.floor(
          10 + Math.random() * 89
        )}`;

        const whatsappMessage = buildServerWhatsAppMessage({
          orderNumber,
          customerName,
          customerPhone,
          deliveryAddress,
          city,
          state,
          pincode,
          items: verifiedItems,
          subtotal,
          discountAmount: promoDiscount,
          deliveryCharge,
          totalAmount,
          defaultOrderMessage: settings.defaultOrderMessage,
        });

        const [createdOrder] = await tx
          .insert(orders)
          .values({
            orderNumber,
            userId: req.authUser?.id ?? null,
            customerName,
            customerPhone,
            customerEmail: (body.customerEmail || req.authUser?.email || '').trim(),
            deliveryAddress,
            city,
            state,
            pincode,
            paymentMethod,
            subtotal,
            discountAmount: promoDiscount,
            deliveryCharge,
            totalAmount,
            orderStatus: 'Pending Confirmation',
            whatsappConfirmedSent: false,
            whatsappMessage,
          })
          .returning();

        for (const item of verifiedItems) {
          await tx.insert(orderItems).values({
            orderId: createdOrder.id,
            productId: item.productId,
            productSlug: item.productSlug,
            productName: item.productName,
            brand: item.brand,
            variantLabel: item.variantLabel,
            quantity: item.quantity,
            price: item.price,
            totalPrice: item.totalPrice,
            productImage: item.productImage,
            visualType: item.visualType,
            primaryColor: item.primaryColor,
            secondaryColor: item.secondaryColor,
          });
        }

        const whatsappUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(whatsappMessage)}`;

        return {
          order: {
            ...createdOrder,
            items: verifiedItems,
          },
          whatsappUrl,
          whatsappMessage,
        };
      });

      res.status(201).json(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.startsWith('PRODUCT_NOT_FOUND:')) {
          res.status(404).json({ error: 'One or more products were not found.' });
          return;
        }
        if (error.message.startsWith('INSUFFICIENT_STOCK:')) {
          const item = error.message.split(':')[1] || 'Item';
          res.status(409).json({ error: `Insufficient stock available for ${item}.` });
          return;
        }
      }
      console.error('Create order error:', error);
      res.status(500).json({ error: 'Failed to place order. Please try again.' });
    }
  });

  app.get('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const orderNumbersParam = req.query.orderNumbers
        ? String(req.query.orderNumbers)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      let orderRows: (typeof orders.$inferSelect)[] = [];
      if (req.authUser) {
        orderRows = await db
          .select()
          .from(orders)
          .where(eq(orders.userId, req.authUser.id))
          .orderBy(desc(orders.createdAt));
      } else if (orderNumbersParam.length > 0) {
        const all = await db.select().from(orders).orderBy(desc(orders.createdAt));
        const set = new Set(orderNumbersParam);
        orderRows = all.filter((o) => set.has(o.orderNumber));
      }

      if (orderRows.length === 0) {
        res.json({ orders: [] });
        return;
      }

      const allItems = await db.select().from(orderItems);
      const itemsByOrder: Record<number, (typeof orderItems.$inferSelect)[]> = {};
      for (const item of allItems) {
        if (!itemsByOrder[item.orderId]) itemsByOrder[item.orderId] = [];
        itemsByOrder[item.orderId].push(item);
      }

      res.json({
        orders: orderRows.map((o) => ({
          ...o,
          items: itemsByOrder[o.id] || [],
        })),
      });
    } catch (error) {
      console.error('Get orders error:', error);
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });

  app.get('/api/orders/:id', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const param = req.params.id;
      const numericId = /^\d+$/.test(param) ? Number(param) : null;
      const found =
        numericId !== null
          ? await db.select().from(orders).where(eq(orders.id, numericId)).limit(1)
          : await db.select().from(orders).where(eq(orders.orderNumber, param)).limit(1);

      if (found.length === 0) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      const order = found[0];
      if (
        order.userId &&
        req.authUser &&
        req.authUser.role !== 'admin' &&
        order.userId !== req.authUser.id
      ) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      res.json({ order: { ...order, items } });
    } catch (error) {
      console.error('Get single order error:', error);
      res.status(500).json({ error: 'Failed to fetch order' });
    }
  });

  app.put('/api/orders/:id/whatsapp-sent', async (req, res) => {
    try {
      const param = req.params.id;
      const numericId = /^\d+$/.test(param) ? Number(param) : null;
      const found =
        numericId !== null
          ? await db.select().from(orders).where(eq(orders.id, numericId)).limit(1)
          : await db.select().from(orders).where(eq(orders.orderNumber, param)).limit(1);

      if (found.length === 0) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }

      // IMPORTANT: Only marks whatsappConfirmedSent = true; never auto-confirms orderStatus!
      const [updated] = await db
        .update(orders)
        .set({ whatsappConfirmedSent: true })
        .where(eq(orders.id, found[0].id))
        .returning();

      res.json({ order: updated });
    } catch (error) {
      console.error('Mark WhatsApp sent error:', error);
      res.status(500).json({ error: 'Failed to update WhatsApp status' });
    }
  });

  app.put('/api/orders/:id/status', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const param = req.params.id;
      const { status, returnReason } = req.body as { status?: string; returnReason?: string };
      if (!status || !VALID_ORDER_STATUSES.includes(status as (typeof VALID_ORDER_STATUSES)[number])) {
        res.status(400).json({ error: 'Invalid order status' });
        return;
      }

      const numericId = /^\d+$/.test(param) ? Number(param) : null;
      const found =
        numericId !== null
          ? await db.select().from(orders).where(eq(orders.id, numericId)).limit(1)
          : await db.select().from(orders).where(eq(orders.orderNumber, param)).limit(1);

      if (found.length === 0) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }

      const [updated] = await db
        .update(orders)
        .set({
          orderStatus: status,
          ...(returnReason !== undefined ? { returnReason } : {}),
        })
        .where(eq(orders.id, found[0].id))
        .returning();

      res.json({ order: updated });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json({ error: 'Failed to update order status' });
    }
  });

  app.delete('/api/orders/:id', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const param = req.params.id;
      const numericId = /^\d+$/.test(param) ? Number(param) : null;
      const found =
        numericId !== null
          ? await db.select().from(orders).where(eq(orders.id, numericId)).limit(1)
          : await db.select().from(orders).where(eq(orders.orderNumber, param)).limit(1);

      if (found.length === 0) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }

      const order = found[0];
      if (req.authUser?.role === 'admin') {
        await db.delete(orders).where(eq(orders.id, order.id));
        res.json({ deleted: true });
        return;
      }

      // Customer cancellation updates status to Cancelled
      const reason = String(req.body?.reason || 'Cancelled by customer');
      const [cancelled] = await db
        .update(orders)
        .set({ orderStatus: 'Cancelled', returnReason: reason })
        .where(eq(orders.id, order.id))
        .returning();

      res.json({ order: cancelled });
    } catch (error) {
      console.error('Delete/Cancel order error:', error);
      res.status(500).json({ error: 'Failed to cancel order' });
    }
  });

  // ==========================================
  // ADMIN DASHBOARD APIs (Protected by requireAdmin)
  // ==========================================
  app.get('/api/admin/dashboard', requireAdmin, async (_req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const allOrders = await db.select().from(orders);
      const allProducts = await db.select().from(products);
      const [{ customerCount }] = await db
        .select({ customerCount: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.role, 'customer'));

      const nonCancelled = allOrders.filter((o) => o.orderStatus !== 'Cancelled');
      const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.totalAmount, 0);
      const pendingOrders = allOrders.filter((o) => o.orderStatus === 'Pending Confirmation').length;
      const confirmedOrders = allOrders.filter((o) => o.orderStatus === 'Confirmed').length;
      const activeOrders = allOrders.filter((o) =>
        ['Confirmed', 'Processing', 'Shipped', 'Out for Delivery'].includes(o.orderStatus)
      ).length;
      const deliveredOrders = allOrders.filter((o) => o.orderStatus === 'Delivered').length;
      const lowStockProducts = allProducts.filter((p) => p.stockQuantity <= 10).length;

      res.json({
        summary: {
          totalSales: totalRevenue,
          totalRevenue,
          totalOrders: allOrders.length,
          pendingOrders,
          confirmedOrders,
          activeOrders,
          deliveredOrders,
          totalProducts: allProducts.length,
          totalCustomers: customerCount,
          lowStockProducts,
        },
      });
    } catch (error) {
      console.error('Admin dashboard error:', error);
      res.status(500).json({ error: 'Failed to load dashboard summary' });
    }
  });

  app.get('/api/admin/orders', requireAdmin, async (_req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const orderRows = await db.select().from(orders).orderBy(desc(orders.createdAt));
      const allItems = await db.select().from(orderItems);
      const itemsByOrder: Record<number, (typeof orderItems.$inferSelect)[]> = {};
      for (const item of allItems) {
        if (!itemsByOrder[item.orderId]) itemsByOrder[item.orderId] = [];
        itemsByOrder[item.orderId].push(item);
      }

      res.json({
        orders: orderRows.map((o) => ({
          ...o,
          items: itemsByOrder[o.id] || [],
        })),
      });
    } catch (error) {
      console.error('Admin orders error:', error);
      res.status(500).json({ error: 'Failed to load admin orders' });
    }
  });

  app.get('/api/admin/products', requireAdmin, async (_req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const catRows = await db.select().from(categories);
      const catMap = Object.fromEntries(catRows.map((c) => [c.id, c]));
      const rows = await db.select().from(products).orderBy(desc(products.id));
      res.json({ products: rows.map((p) => mapProductRow(p, catMap)) });
    } catch (error) {
      console.error('Admin products error:', error);
      res.status(500).json({ error: 'Failed to load admin products' });
    }
  });

  app.get('/api/admin/settings', requireAdmin, async (_req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const rows = await db.select().from(adminSettings).limit(1);
      res.json({ settings: rows[0] });
    } catch (error) {
      console.error('Get admin settings error:', error);
      res.status(500).json({ error: 'Failed to load settings' });
    }
  });

  app.put('/api/admin/settings', requireAdmin, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const body = req.body as {
        whatsappNumber?: string;
        defaultOrderMessage?: string;
        storeName?: string;
        storeEmail?: string;
        deliveryCharge?: number;
        freeDeliveryThreshold?: number;
      };

      const rows = await db.select().from(adminSettings).limit(1);
      const current = rows[0];

      const cleanDigits = body.whatsappNumber
        ? sanitizeDigits(body.whatsappNumber)
        : current.whatsappNumber;

      if (cleanDigits.length < 8) {
        res.status(400).json({ error: 'Valid WhatsApp number with country code is required.' });
        return;
      }

      const [updated] = await db
        .update(adminSettings)
        .set({
          whatsappNumber: cleanDigits,
          defaultOrderMessage:
            body.defaultOrderMessage !== undefined
              ? body.defaultOrderMessage.trim()
              : current.defaultOrderMessage,
          storeName: body.storeName ? body.storeName.trim() : current.storeName,
          storeEmail: body.storeEmail ? body.storeEmail.trim() : current.storeEmail,
          deliveryCharge:
            body.deliveryCharge !== undefined
              ? Math.max(0, Math.round(Number(body.deliveryCharge)))
              : current.deliveryCharge,
          freeDeliveryThreshold:
            body.freeDeliveryThreshold !== undefined
              ? Math.max(0, Math.round(Number(body.freeDeliveryThreshold)))
              : current.freeDeliveryThreshold,
          updatedAt: new Date(),
        })
        .where(eq(adminSettings.id, current.id))
        .returning();

      res.json({ settings: updated });
    } catch (error) {
      console.error('Update admin settings error:', error);
      res.status(500).json({ error: 'Failed to update settings' });
    }
  });

  app.post('/api/admin/upload', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
      if (!dataUrl || typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'Image dataUrl is required' });
        return;
      }

      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported' });
        return;
      }

      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 4 * 1024 * 1024) {
        res.status(400).json({ error: 'Image exceeds 4MB size limit' });
        return;
      }

      const safeStem = (filename || 'product')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 32) || 'product';
      const finalName = `${safeStem}-${Date.now()}.${ext}`;
      const resolvedPath = path.resolve(UPLOAD_DIR, finalName);

      if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid file path' });
        return;
      }

      fs.writeFileSync(resolvedPath, buffer);
      res.status(201).json({ url: `/uploads/${finalName}` });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Failed to upload product image' });
    }
  });

  // Unknown API route safeguard (never return HTML for /api/*)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Frontend Hosting (Vite dev middleware or production dist)
  const isProd = process.env['NODE_ENV'] === 'production' || process.argv.includes('--prod');
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`VeroMart full-stack server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
