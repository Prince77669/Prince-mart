import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, ShieldCheck, Truck, RotateCcw, Award } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/products';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { formatINR } from '../utils/currency';
import { ProductCard } from './ProductCard';
import { ProductVisual } from './ProductVisual';

interface CarouselSectionProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  products: Product[];
}

const ProductCarouselSection: React.FC<CarouselSectionProps> = ({
  title,
  subtitle,
  actionLabel,
  onAction,
  products,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const distance = scrollRef.current.clientWidth * 0.78;
    scrollRef.current.scrollBy({ left: dir === 'left' ? -distance : distance, behavior: 'smooth' });
  };

  return (
    <section className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="text-sm text-slate-600 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="text-sm font-semibold text-sky-700 hover:text-amber-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label={`Scroll ${title} left`}
              className="w-8 h-8 rounded-md border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label={`Scroll ${title} right`}
              className="w-8 h-8 rounded-md border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-1 snap-x snap-mandatory"
      >
        {products.map((p) => (
          <div
            key={p.id}
            className="w-[240px] sm:w-[255px] shrink-0 snap-start"
          >
            <ProductCard product={p} compact />
          </div>
        ))}
      </div>
    </section>
  );
};

export const HomePage: React.FC = () => {
  const { navigate, recentlyViewed, products, productMap, categories, whatsappSettings } =
    useStore();
  const [heroIndex, setHeroIndex] = useState(0);

  const heroSlides = [
    {
      kicker: 'Winter Flagship Showcase',
      headline: 'Precision Tech & Modern Living Essentials',
      body: 'Save up to 28% across studio audio, aluminum workstations, automatic chronographs, and barista coffee stations.',
      ctaLabel: "Shop Today's Deals",
      onCta: () => navigate({ page: 'deals' }),
      secondaryLabel: 'Explore Electronics',
      onSecondary: () => navigate({ page: 'category', slug: 'electronics' }),
      image: HERO_BANNER_IMAGE,
    },
    {
      kicker: 'Barista & Culinary Edit',
      headline: 'Bring Specialty Café Craft To Your Counter',
      body: 'Dual-boiler PID espresso machines, enameled cast iron cookware, and high-torque blenders with free next-day delivery.',
      ctaLabel: 'Shop Home & Kitchen',
      onCta: () => navigate({ page: 'category', slug: 'home-kitchen' }),
      secondaryLabel: 'Shop Furniture',
      onSecondary: () => navigate({ page: 'category', slug: 'furniture' }),
      image: '/src/assets/images/product_espresso_kitchen_1796841473147.jpg',
    },
    {
      kicker: 'Swiss Movement & Botanical Care',
      headline: 'Curated Luxury Accessories & Daily Rituals',
      body: 'Automatic tachymeter chronographs, Italian calfskin sneakers, and dermatologist-formulated serums.',
      ctaLabel: 'Browse Watches',
      onCta: () => navigate({ page: 'category', slug: 'watches' }),
      secondaryLabel: 'Explore Beauty',
      onSecondary: () => navigate({ page: 'category', slug: 'beauty-personal-care' }),
      image: '/src/assets/images/product_luxury_watch_leather_1796841473094.jpg',
    },
  ];

  const activeSlide = heroSlides[heroIndex];

  const dealsProducts = products.filter((p) => p.tags.includes('deal')).slice(0, 10);
  const trendingProducts = products.filter((p) => p.tags.includes('trending')).slice(0, 10);
  const bestSellers = products.filter((p) => p.tags.includes('bestseller')).slice(0, 10);
  const recommendedProducts = products.filter((p) => p.tags.includes('recommended')).slice(0, 10);
  const newArrivals = products.filter((p) => p.tags.includes('new_arrival')).slice(0, 10);
  const recentProducts = recentlyViewed
    .map((id) => productMap[id])
    .filter((p): p is Product => Boolean(p));

  const featuredBrands = [
    { name: 'SoundCore Pro', category: 'electronics' as const, note: 'Acoustic Engineering' },
    { name: 'ZenithBook', category: 'laptops-computers' as const, note: 'Aluminum Workstations' },
    { name: 'Aether', category: 'mobiles-tablets' as const, note: 'Titanium 5G Flagships' },
    { name: 'Helvetia', category: 'watches' as const, note: 'Automatic Chronographs' },
    { name: 'CremaLab', category: 'home-kitchen' as const, note: 'Dual-Boiler Espresso' },
    { name: 'Lumière Botanicals', category: 'beauty-personal-care' as const, note: 'Clinical Skincare' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Large Promotional Hero Banner */}
      <section className="relative bg-[#0f172a] text-white overflow-hidden">
        <div className="max-w-[1440px] mx-auto relative min-h-[380px] lg:min-h-[440px] flex items-center">
          {/* Background Image with Contrast Scrim */}
          <img
            src={activeSlide.image}
            alt={activeSlide.headline}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-70 transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f172a]/95 via-[#0f172a]/75 to-[#0f172a]/20" />

          {/* Hero Content */}
          <div className="relative z-10 px-6 sm:px-10 lg:px-14 py-12 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
              {activeSlide.kicker}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] text-balance">
              {activeSlide.headline}
            </h1>
            <p className="mt-3.5 text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
              {activeSlide.body}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={activeSlide.onCta}
                className="px-6 py-3 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {activeSlide.ctaLabel}
              </button>
              <button
                type="button"
                onClick={activeSlide.onSecondary}
                className="px-5 py-3 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {activeSlide.secondaryLabel}
              </button>
            </div>
          </div>

          {/* Slide Navigation Controls */}
          <button
            type="button"
            onClick={() => setHeroIndex((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
            aria-label="Previous hero banner"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setHeroIndex((prev) => (prev + 1) % heroSlides.length)}
            aria-label="Next hero banner"
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Slide Indicators */}
          <div className="absolute bottom-4 left-6 sm:left-14 z-10 flex items-center gap-2">
            {heroSlides.map((s, idx) => (
              <button
                key={s.kicker}
                type="button"
                onClick={() => setHeroIndex(idx)}
                aria-label={`View slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === heroIndex ? 'w-8 bg-amber-400' : 'w-3 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 space-y-6">
        {/* Trust Guarantees Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-white rounded-lg border border-slate-200/80 p-4">
          <div className="flex items-center gap-3">
            <Truck className="w-5 h-5 text-sky-700 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900">Fast Free Delivery</p>
              <p className="text-xs text-slate-500">
                Free next-day shipping over {formatINR(whatsappSettings.freeDeliveryThreshold)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <RotateCcw className="w-5 h-5 text-sky-700 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900">30-Day Easy Returns</p>
              <p className="text-xs text-slate-500">Instant drop-off &amp; prepaid labels</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-sky-700 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900">Verified Authentic</p>
              <p className="text-xs text-slate-500">Manufacturer warranty included</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-sky-700 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900">Price Match Promise</p>
              <p className="text-xs text-slate-500">Transparent everyday pricing</p>
            </div>
          </div>
        </section>

        {/* Top Categories Showcase (All 13 Categories) */}
        <section className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Top Categories
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Explore all 13 curated shopping departments
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3">
            {categories.map((cat) => {
              const sample = products.find((p) => p.category === cat.slug);
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => navigate({ page: 'category', slug: cat.slug })}
                  className="group text-left rounded-lg border border-slate-200 hover:border-amber-500 bg-slate-50/70 hover:bg-white p-2.5 transition-all cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] w-full rounded overflow-hidden bg-stone-100 mb-2">
                    {sample && (
                      <ProductVisual
                        imageUrl={sample.imageUrl}
                        visualType={sample.visualType}
                        primaryColor={sample.primaryColor}
                        secondaryColor={sample.secondaryColor}
                        title={cat.name}
                      />
                    )}
                  </div>
                  <span className="text-xs font-bold text-slate-900 group-hover:text-amber-700 leading-tight line-clamp-2">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Today's Deals Horizontal Carousel */}
        <ProductCarouselSection
          title="Today's Deals"
          subtitle="Limited-time savings up to 28% off retail price"
          actionLabel="See all deals"
          onAction={() => navigate({ page: 'deals' })}
          products={dealsProducts}
        />

        {/* Trending Products Horizontal Carousel */}
        <ProductCarouselSection
          title="Trending Now"
          subtitle="Most searched items across VeroMart this week"
          actionLabel="Explore Electronics"
          onAction={() => navigate({ page: 'category', slug: 'electronics' })}
          products={trendingProducts}
        />

        {/* Best Sellers Grid (4-5 products per row on desktop) */}
        <section className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Best Sellers
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Top-rated customer favorites backed by verified reviews
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'search', query: '', category: 'all' })}
              className="text-sm font-semibold text-sky-700 hover:text-amber-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Browse entire catalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Featured Brands Strip */}
        <section className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mb-4">
            Featured Brands
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {featuredBrands.map((brand) => (
              <button
                key={brand.name}
                type="button"
                onClick={() => navigate({ page: 'category', slug: brand.category })}
                className="p-4 rounded-lg border border-slate-200 hover:border-slate-900 bg-slate-50 hover:bg-white text-left transition-all cursor-pointer group"
              >
                <p className="font-display text-sm font-extrabold text-slate-900 group-hover:text-amber-700">
                  {brand.name}
                </p>
                <p className="text-xs text-slate-500 mt-1">{brand.note}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Recommended Products Carousel */}
        <ProductCarouselSection
          title="Recommended For You"
          subtitle="Handpicked essentials across tech, home, and wardrobe"
          products={recommendedProducts}
        />

        {/* New Arrivals Carousel */}
        <ProductCarouselSection
          title="New Arrivals"
          subtitle="Latest releases added to our marketplace"
          products={newArrivals}
        />

        {/* Recently Viewed Products */}
        {recentProducts.length > 0 && (
          <ProductCarouselSection
            title="Recently Viewed Products"
            subtitle="Pick up right where you left off"
            products={recentProducts}
          />
        )}
      </div>
    </div>
  );
};
