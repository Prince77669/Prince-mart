import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Heart,
  MapPin,
  ShieldCheck,
  Truck,
  Check,
  RotateCcw,
  Star,
  Lock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';
import { StarRating } from './StarRating';
import { ProductCard } from './ProductCard';
import { formatINR } from '../utils/currency';

interface ProductDetailPageProps {
  productId: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productId }) => {
  const {
    navigate,
    products,
    productMap,
    categoryMap,
    whatsappSettings,
    addToCart,
    startBuyNow,
    toggleWishlist,
    isWishlisted,
    deliveryLocation,
    setLocationModalOpen,
    trackProductView,
    getReviewsForProduct,
    addReview,
    user,
  } = useStore();

  const product = productMap[productId];

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product?.variants[0]?.id || 'default'
  );
  const [selectedAngle, setSelectedAngle] = useState<'front' | 'angle' | 'detail'>('front');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Review Form State
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthor, setReviewAuthor] = useState(user.isSignedIn ? user.name : '');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    if (product) {
      trackProductView(product.id);
      setSelectedVariantId(product.variants[0]?.id || 'default');
      setSelectedAngle('front');
      setQuantity(1);
      setShowReviewForm(false);
    }
  }, [productId, product, trackProductView]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Product Not Found</h1>
        <p className="text-sm text-slate-600 mt-2">
          The requested item could not be found in our catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="mt-5 px-5 py-2.5 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold text-sm cursor-pointer"
        >
          Return to Storefront
        </button>
      </div>
    );
  }

  const category = categoryMap[product.category];
  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const unitPrice = product.price + (activeVariant?.priceDelta || 0);
  const unitOriginalPrice = product.originalPrice + (activeVariant?.priceDelta || 0);
  const savings = Math.max(0, unitOriginalPrice - unitPrice);
  const wishlisted = isWishlisted(product.id);

  const reviews = getReviewsForProduct(product.id);
  const totalReviewsCount = product.reviewCount;
  const relatedProducts = products.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 5);

  const galleryAngles: { id: 'front' | 'angle' | 'detail'; label: string }[] = [
    { id: 'front', label: 'Studio Front' },
    { id: 'angle', label: 'Perspective' },
    { id: 'detail', label: 'Macro Detail' },
  ];

  const handleAddToCart = () => {
    addToCart(product, activeVariant?.id, quantity, false);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1500);
  };

  const handleBuyNow = () => {
    startBuyNow(product, activeVariant?.id, quantity);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTitle.trim() || !reviewComment.trim()) return;
    await addReview(product.id, {
      author: reviewAuthor.trim() || 'Verified VeroMart Customer',
      rating: reviewRating,
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
    });
    setReviewTitle('');
    setReviewComment('');
    setShowReviewForm(false);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-6 space-y-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
      >
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="hover:text-amber-700 hover:underline cursor-pointer"
        >
          Home
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={() => navigate({ page: 'category', slug: product.category })}
          className="hover:text-amber-700 hover:underline cursor-pointer"
        >
          {category?.name || product.categoryName || product.category}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-700 font-medium truncate max-w-md">{product.title}</span>
      </nav>

      {/* Main 3-Column PDP Architecture */}
      <section className="bg-white rounded-lg border border-slate-200/80 p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Multi-Image Gallery (5 cols) */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 flex flex-col-reverse sm:flex-row gap-3">
            {/* Thumbnails */}
            <div className="flex sm:flex-col gap-2.5 shrink-0">
              {galleryAngles.map((ang) => {
                const active = selectedAngle === ang.id;
                return (
                  <button
                    key={ang.id}
                    type="button"
                    onClick={() => setSelectedAngle(ang.id)}
                    aria-label={ang.label}
                    className={`w-16 h-16 rounded-md overflow-hidden border-2 transition-all cursor-pointer ${
                      active
                        ? 'border-amber-500 ring-2 ring-amber-200'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <ProductVisual
                      imageUrl={product.imageUrl}
                      visualType={product.visualType}
                      primaryColor={activeVariant?.colorHex || product.primaryColor}
                      secondaryColor={product.secondaryColor}
                      title={`${product.title} - ${ang.label}`}
                      angle={ang.id}
                    />
                  </button>
                );
              })}
            </div>

            {/* Primary Large Gallery Viewer */}
            <div className="flex-1 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200/70 bg-stone-50 relative group">
              <ProductVisual
                imageUrl={product.imageUrl}
                visualType={product.visualType}
                primaryColor={activeVariant?.colorHex || product.primaryColor}
                secondaryColor={product.secondaryColor}
                title={product.title}
                angle={selectedAngle}
              />
              <span className="absolute bottom-3 left-3 bg-white/90 text-slate-700 text-[11px] font-medium px-2.5 py-1 rounded border border-slate-200">
                {galleryAngles.find((a) => a.id === selectedAngle)?.label} · {activeVariant?.label}
              </span>
            </div>
          </div>

          {/* Center Column: Product Details, Variants, Highlights & Specs (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div>
              <button
                type="button"
                onClick={() => navigate({ page: 'search', query: product.brand, category: 'all' })}
                className="text-xs font-semibold uppercase tracking-wider text-sky-700 hover:text-amber-700 hover:underline cursor-pointer"
              >
                Visit the {product.brand} Store
              </button>
              <h1 className="mt-1 font-display text-2xl sm:text-[26px] font-bold text-slate-900 leading-snug text-balance">
                {product.title}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <StarRating
                  rating={product.rating}
                  reviewCount={totalReviewsCount}
                  size="md"
                  onClick={() => {
                    document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs text-slate-600 font-mono-num">SKU: {product.sku}</span>
              </div>
            </div>

            <hr className="border-slate-200" />

            {/* Price & Discount Block */}
            <div>
              <div className="flex items-baseline gap-2.5">
                {product.discountPercent > 0 && (
                  <span className="text-2xl font-medium text-rose-700 tabular-nums">
                    -{product.discountPercent}%
                  </span>
                )}
                <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                  {formatINR(unitPrice)}
                </span>
              </div>
              {unitOriginalPrice > unitPrice && (
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  List Price:{' '}
                  <span className="line-through">{formatINR(unitOriginalPrice)}</span> · You save{' '}
                  <span className="font-semibold text-rose-700">{formatINR(savings)}</span>
                </p>
              )}
              <p className="mt-1 text-xs text-slate-600">
                Inclusive of manufacturer warranty &amp; 30-day return coverage.
              </p>
            </div>

            {/* Variant Selector */}
            {product.variants.length > 0 && (
              <div>
                <p className="text-xs text-slate-600 mb-2">
                  {product.variantLabel}:{' '}
                  <span className="font-bold text-slate-900">{activeVariant?.label}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const selected = variant.id === activeVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`px-3 py-2 rounded-md text-xs font-semibold border flex items-center gap-2 transition-all cursor-pointer ${
                          selected
                            ? 'border-amber-600 bg-amber-50/70 text-slate-900 ring-1 ring-amber-500'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-500'
                        }`}
                      >
                        {variant.colorHex && (
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: variant.colorHex }}
                          />
                        )}
                        <span>{variant.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <hr className="border-slate-200" />

            {/* About This Item */}
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">About this item</h2>
              <p className="text-sm text-slate-700 leading-relaxed mb-3">{product.description}</p>
              <ul className="space-y-1.5 list-disc pl-4 text-sm text-slate-700">
                {product.highlights.map((item) => (
                  <li key={item} className="leading-snug">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Technical Specifications */}
            <div className="pt-2">
              <h2 className="text-sm font-bold text-slate-900 mb-2">Specifications</h2>
              <div className="border border-slate-200 rounded-md overflow-hidden divide-y divide-slate-200">
                {Object.entries(product.specs).map(([key, val]) => (
                  <div key={key} className="grid grid-cols-5 text-xs">
                    <div className="col-span-2 bg-slate-50 px-3 py-2 font-semibold text-slate-700">
                      {key}
                    </div>
                    <div className="col-span-3 px-3 py-2 text-slate-900 tabular-nums">{val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module / Buy Box (3 cols) */}
          <div className="lg:col-span-3 lg:sticky lg:top-28">
            <div className="rounded-lg border border-slate-300 bg-white p-5 space-y-4">
              <div>
                <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                  {formatINR(unitPrice)}
                </p>
                <div className="mt-2 flex items-start gap-2 text-xs text-slate-700">
                  <Truck className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">{product.deliveryInfo}</strong> on orders
                    over {formatINR(whatsappSettings.freeDeliveryThreshold)}. Order via WhatsApp in
                    seconds.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLocationModalOpen(true)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-sky-700 hover:text-amber-700 hover:underline cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Deliver to {deliveryLocation.city} {deliveryLocation.postalCode}
                  </span>
                </button>
              </div>

              <div>
                <p
                  className={`text-sm font-bold ${
                    product.stockCount > 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {product.stockCount > 0
                    ? `In Stock (${product.stockCount} ready to ship)`
                    : 'Currently Out of Stock'}
                </p>
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center justify-between border border-slate-200 rounded-md px-3 py-2 bg-slate-50">
                <label htmlFor="pdp-qty" className="text-xs font-semibold text-slate-700">
                  Quantity
                </label>
                <select
                  id="pdp-qty"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1 text-xs font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <option key={num} value={num}>
                      {num}
                    </option>
                  ))}
                </select>
              </div>

              {/* Primary CTAs */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className={`w-full py-2.5 px-4 rounded-md font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    addedFeedback
                      ? 'bg-emerald-700 text-white'
                      : 'bg-amber-400 hover:bg-amber-500 text-slate-900'
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added to Cart</span>
                    </>
                  ) : (
                    <span>Add to Cart</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="w-full py-2.5 px-4 rounded-md bg-[#131921] hover:bg-slate-800 text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  Buy Now
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="w-full py-2 px-4 rounded-md border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      wishlisted ? 'fill-rose-600 text-rose-600' : 'text-slate-600'
                    }`}
                  />
                  <span>{wishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Ships from</span>
                  <span className="font-medium text-slate-900">VeroMart Fulfillment</span>
                </div>
                <div className="flex justify-between">
                  <span>Sold by</span>
                  <span className="font-medium text-slate-900">{product.brand} Official</span>
                </div>
                <div className="flex items-center gap-1.5 pt-1 text-slate-600">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>256-bit SSL encrypted checkout</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  <span>Eligible for 30-day free returns</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
                  <span>Official brand warranty included</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews Section */}
      <section
        id="reviews-section"
        className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Rating Summary Column */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">Customer Reviews</h2>
            <div className="flex items-center gap-3">
              <StarRating rating={product.rating} size="md" />
              <span className="text-base font-bold text-slate-900 tabular-nums">
                {product.rating} out of 5
              </span>
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              {totalReviewsCount.toLocaleString()} global verified ratings
            </p>

            {/* Rating Distribution Bars */}
            <div className="space-y-2 pt-2">
              {[
                { stars: 5, pct: 78 },
                { stars: 4, pct: 15 },
                { stars: 3, pct: 4 },
                { stars: 2, pct: 2 },
                { stars: 1, pct: 1 },
              ].map((row) => (
                <div key={row.stars} className="flex items-center gap-2.5 text-xs">
                  <span className="w-11 text-sky-700 font-medium tabular-nums">
                    {row.stars} star
                  </span>
                  <div className="flex-1 h-2.5 rounded bg-slate-100 overflow-hidden border border-slate-200/60">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-9 text-right text-slate-600 tabular-nums">{row.pct}%</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200">
              <p className="text-sm font-bold text-slate-900">Review this product</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Share your experience with other shoppers.
              </p>
              <button
                type="button"
                onClick={() => setShowReviewForm((prev) => !prev)}
                className="mt-3 w-full py-2 px-4 rounded-md border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-900 transition-colors cursor-pointer"
              >
                {showReviewForm ? 'Cancel Review' : 'Write a Customer Review'}
              </button>
            </div>
          </div>

          {/* Reviews List & Form Column */}
          <div className="lg:col-span-8 space-y-6">
            {showReviewForm && (
              <form
                onSubmit={handleReviewSubmit}
                className="p-5 rounded-lg bg-slate-50 border border-slate-200 space-y-4"
              >
                <h3 className="text-sm font-bold text-slate-900">Create Review</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Overall Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1 cursor-pointer"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= reviewRating
                              ? 'fill-amber-400 text-amber-500'
                              : 'fill-slate-200 text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="rev-author"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Your Name
                    </label>
                    <input
                      id="rev-author"
                      type="text"
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rev-title"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Review Headline
                    </label>
                    <input
                      id="rev-title"
                      type="text"
                      required
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="What is most important to know?"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rev-body"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Written Review
                  </label>
                  <textarea
                    id="rev-body"
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="What did you like or dislike? How was the build quality?"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-xs cursor-pointer"
                >
                  Submit Review
                </button>
              </form>
            )}

            <div className="divide-y divide-slate-200">
              {reviews.length > 0 ? (
                reviews.map((rev) => (
                  <article key={rev.id} className="py-4 first:pt-0">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center">
                        {rev.author[0]?.toUpperCase()}
                      </div>
                      <span className="text-sm font-semibold text-slate-900">{rev.author}</span>
                      {rev.verifiedPurchase && (
                        <span className="text-xs font-semibold text-amber-700">
                          · Verified Purchase
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <StarRating rating={rev.rating} />
                      <h3 className="text-sm font-bold text-slate-900">{rev.title}</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Reviewed on {rev.date}</p>
                    <p className="mt-2 text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                  </article>
                ))
              ) : (
                <div className="py-6 text-sm text-slate-600">
                  Be the first customer to write a detailed review for this product.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold text-slate-900 mb-4">
            Related Products in {category?.name || product.categoryName || product.category}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
