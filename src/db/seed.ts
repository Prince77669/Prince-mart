import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminSettings,
  categories,
  productReviews,
  products,
} from './schema.ts';
import { CATEGORIES } from '../data/categories.ts';
import { PRODUCTS } from '../data/products.ts';
import { toINR } from '../utils/currency.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const slugToId: Record<string, number> = {};

  for (const cat of CATEGORIES) {
    const sample = PRODUCTS.find((p) => p.category === cat.slug);
    const [upserted] = await db
      .insert(categories)
      .values({
        slug: cat.slug,
        categoryName: cat.name,
        categoryImage: sample?.imageUrl || '',
        description: cat.description,
        tagline: cat.tagline,
        featuredBrand: cat.featuredBrand,
        accentBg: cat.accentBg,
      })
      .onConflictDoUpdate({
        target: categories.slug,
        set: {
          categoryName: cat.name,
          description: cat.description,
          tagline: cat.tagline,
          featuredBrand: cat.featuredBrand,
          accentBg: cat.accentBg,
        },
      })
      .returning();
    slugToId[cat.slug] = upserted.id;
  }

  for (const p of PRODUCTS) {
    const categoryId = slugToId[p.category];
    if (!categoryId) continue;

    const originalINR = toINR(p.originalPrice);
    const sellingINR = toINR(p.price);
    const variantsINR = p.variants.map((v) => ({
      ...v,
      priceDelta: v.priceDelta ? toINR(v.priceDelta) : 0,
    }));

    const [insertedProd] = await db
      .insert(products)
      .values({
        slug: p.id,
        sku: p.sku,
        productName: p.title,
        description: p.description,
        categoryId,
        brand: p.brand,
        originalPrice: originalINR,
        sellingPrice: sellingINR,
        discount: p.discountPercent,
        stockQuantity: p.stockCount,
        productImages: p.imageUrl ? [p.imageUrl] : [],
        visualType: p.visualType,
        primaryColor: p.primaryColor,
        secondaryColor: p.secondaryColor,
        variantLabel: p.variantLabel,
        variants: variantsINR,
        highlights: p.highlights,
        specs: p.specs,
        tags: p.tags,
        deliveryInfo: p.deliveryInfo,
        fastDelivery: p.fastDelivery,
        rating: p.rating,
        reviewCount: p.reviewCount,
      })
      .onConflictDoNothing()
      .returning();

    if (insertedProd && p.reviews.length > 0) {
      for (const r of p.reviews) {
        await db.insert(productReviews).values({
          productId: insertedProd.id,
          author: r.author,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          verifiedPurchase: r.verifiedPurchase,
          helpfulCount: r.helpfulCount,
        });
      }
    }
  }

  // Ensure computer peripherals belong to the dedicated Computers category
  if (slugToId['computers']) {
    for (const slug of ['comp-studio-monitor', 'comp-keycraft-keyboard', 'comp-macmini-workstation']) {
      await db
        .update(products)
        .set({ categoryId: slugToId['computers'] })
        .where(eq(products.slug, slug));
    }
  }

  const [{ count: settingsCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(adminSettings);

  if (settingsCount === 0) {
    await db.insert(adminSettings).values({
      whatsappNumber: '917766997472',
      defaultOrderMessage: 'Please confirm this order.',
      storeName: 'VeroMart Store',
      storeEmail: 'support@veromart.in',
      deliveryCharge: 99,
      freeDeliveryThreshold: 999,
    });
  }
}
