import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, X, ChevronRight, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CategorySlug } from '../types/store';
import { ProductCard } from './ProductCard';

type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'rating' | 'discount';

interface CategoryPageProps {
  mode: 'category' | 'deals' | 'search';
  slug?: CategorySlug;
  searchQuery?: string;
  searchCategory?: CategorySlug | 'all';
}

export const CategoryPage: React.FC<CategoryPageProps> = ({
  mode,
  slug,
  searchQuery = '',
  searchCategory = 'all',
}) => {
  const { navigate, products, categories, categoryMap } = useStore();

  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<'all' | 'under50' | '50to150' | '150to500' | 'over500'>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [fastDeliveryOnly, setFastDeliveryOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const categoryInfo = slug ? categoryMap[slug] : undefined;

  const baseProducts = useMemo(() => {
    if (mode === 'category' && slug) {
      return products.filter((p) => p.category === slug);
    }
    if (mode === 'deals') {
      return products.filter((p) => p.discountPercent >= 20);
    }
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch = searchCategory === 'all' || p.category === searchCategory;
      if (!q) return catMatch;
      return (
        catMatch &&
        (p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (categoryMap[p.category]?.name || '').toLowerCase().includes(q))
      );
    });
  }, [mode, slug, searchQuery, searchCategory, products, categoryMap]);

  const availableBrands = useMemo(() => {
    return Array.from(new Set(baseProducts.map((p) => p.brand))).sort();
  }, [baseProducts]);

  const filteredProducts = useMemo(() => {
    const list = baseProducts.filter((p) => {
      const priceINR = p.price;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      if (minRating > 0 && p.rating < minRating) return false;
      if (minDiscount > 0 && p.discountPercent < minDiscount) return false;
      if (inStockOnly && (!p.inStock || p.stockCount <= 0)) return false;
      if (fastDeliveryOnly && !p.fastDelivery) return false;
      if (priceRange === 'under50' && priceINR >= 4000) return false;
      if (priceRange === '50to150' && (priceINR < 4000 || priceINR > 12000)) return false;
      if (priceRange === '150to500' && (priceINR < 12000 || priceINR > 40000)) return false;
      if (priceRange === 'over500' && priceINR <= 40000) return false;
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'newest':
        sorted.sort((a, b) => {
          const aNew = a.tags.includes('new_arrival') ? 1 : 0;
          const bNew = b.tags.includes('new_arrival') ? 1 : 0;
          if (bNew !== aNew) return bNew - aNew;
          return (b.dbId ?? 0) - (a.dbId ?? 0);
        });
        break;
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'discount':
        sorted.sort((a, b) => b.discountPercent - a.discountPercent);
        break;
      default:
        break;
    }
    return sorted;
  }, [
    baseProducts,
    selectedBrands,
    minRating,
    minDiscount,
    inStockOnly,
    fastDeliveryOnly,
    priceRange,
    sortBy,
  ]);

  const resetFilters = () => {
    setSelectedBrands([]);
    setPriceRange('all');
    setMinRating(0);
    setMinDiscount(0);
    setInStockOnly(false);
    setFastDeliveryOnly(false);
    setSortBy('featured');
  };

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const pageTitle =
    mode === 'category' && categoryInfo
      ? categoryInfo.name
      : mode === 'deals'
        ? "Today's Deals & Top Markdowns"
        : searchQuery
          ? `Results for "${searchQuery}"`
          : 'All Products';

  const pageDesc =
    mode === 'category' && categoryInfo
      ? categoryInfo.description
      : mode === 'deals'
        ? 'Verified markdowns of 20% or more across all 14 shopping departments.'
        : 'Filter by department, brand, discount, availability, rating, and delivery speed.';

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Refine Results</h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-semibold text-sky-700 hover:text-amber-700 cursor-pointer"
        >
          Clear all
        </button>
      </div>

      {/* Category Switcher when browsing Deals/Search */}
      {mode !== 'category' && (
        <div>
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Department
          </h4>
          <ul className="space-y-1">
            {categories.map((c) => (
              <li key={c.slug}>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'category', slug: c.slug })}
                  className="text-xs text-slate-700 hover:text-amber-700 hover:underline py-0.5 text-left cursor-pointer"
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Availability & Delivery Speed */}
      <div className="space-y-2">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Availability &amp; Delivery
        </h4>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded border-slate-300 text-amber-500 focus:ring-amber-400"
          />
          <span>In Stock Only</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={fastDeliveryOnly}
            onChange={(e) => setFastDeliveryOnly(e.target.checked)}
            className="rounded border-slate-300 text-amber-500 focus:ring-amber-400"
          />
          <span>FREE Next-Day Delivery</span>
        </label>
      </div>

      {/* Discount Filter */}
      <div>
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
          Discount
        </h4>
        <div className="space-y-1 text-xs">
          {[
            { val: 0, label: 'All Discounts' },
            { val: 10, label: '10% Off or more' },
            { val: 20, label: '20% Off or more' },
            { val: 25, label: '25% Off or more' },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => setMinDiscount(opt.val)}
              className={`block w-full text-left py-0.5 cursor-pointer ${
                minDiscount === opt.val
                  ? 'font-bold text-amber-700'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Price</h4>
        <div className="space-y-1.5 text-sm">
          {[
            { id: 'all', label: 'Any Price' },
            { id: 'under50', label: 'Under ₹4,000' },
            { id: '50to150', label: '₹4,000 to ₹12,000' },
            { id: '150to500', label: '₹12,000 to ₹40,000' },
            { id: 'over500', label: '₹40,000 & Above' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPriceRange(opt.id as typeof priceRange)}
              className={`block w-full text-left text-xs py-1 cursor-pointer ${
                priceRange === opt.id
                  ? 'font-bold text-amber-700'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Rating */}
      <div>
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
          Avg. Customer Review
        </h4>
        <div className="space-y-1.5">
          {[4.5, 4, 0].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setMinRating(val)}
              className={`flex items-center gap-1.5 text-xs py-0.5 cursor-pointer ${
                minRating === val ? 'font-bold text-amber-700' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {val > 0 ? (
                <>
                  <span className="inline-flex items-center">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 mr-0.5" />
                    {val}+
                  </span>
                  <span>&amp; Up</span>
                </>
              ) : (
                <span>All Ratings</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Brands */}
      {availableBrands.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Brand
          </h4>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {availableBrands.map((brand) => (
              <label key={brand} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(brand)}
                  onChange={() => toggleBrand(brand)}
                  className="rounded border-slate-300 text-amber-500 focus:ring-amber-400"
                />
                <span className="truncate">{brand}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-6 space-y-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="hover:text-amber-700 hover:underline cursor-pointer"
        >
          Home
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-slate-800">{pageTitle}</span>
      </nav>

      {/* Department Banner */}
      <section
        className={`rounded-lg p-6 sm:p-8 text-white bg-gradient-to-r ${
          categoryInfo ? categoryInfo.accentBg : 'from-slate-900 to-slate-800'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              {pageTitle}
            </h1>
            <p className="mt-1.5 text-sm text-slate-200 max-w-2xl">{pageDesc}</p>
          </div>
          <div className="text-left md:text-right shrink-0">
            <p className="text-xs text-slate-300">Showing results</p>
            <p className="text-lg font-bold tabular-nums text-amber-400">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'}
            </p>
          </div>
        </div>
      </section>

      {/* Quick Category Pills Bar (functional interactive tabs) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => {
          const isActive = mode === 'category' && slug === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                resetFilters();
                navigate({ page: 'category', slug: cat.slug });
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#131921] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Main Two-Column Catalog Layout */}
      <div className="flex items-start gap-6">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block w-60 shrink-0 bg-white rounded-lg border border-slate-200/80 p-4 sticky top-28">
          {FilterPanel}
        </aside>

        {/* Results Column */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Toolbar */}
          <div className="bg-white rounded-lg border border-slate-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>
              <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
                <span className="font-semibold text-slate-900">{filteredProducts.length}</span> items
                found
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-slate-600">
                Sort by:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Avg. Customer Review</option>
                <option value="discount">Biggest Discount</option>
              </select>
            </div>
          </div>

          {/* Product Grid: 4–5 products per row on desktop */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-slate-200 p-10 text-center">
              <p className="text-base font-bold text-slate-900">No matching products found</p>
              <p className="text-sm text-slate-600 mt-1">
                Try clearing your active filters or browsing another category.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-5 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold text-sm cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-full bg-white h-full p-5 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Filter Products</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
};
