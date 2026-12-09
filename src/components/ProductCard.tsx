import React, { useState } from 'react';
import { Heart, Check, ShoppingCart, Truck } from 'lucide-react';
import { Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';
import { StarRating } from './StarRating';
import { formatINR } from '../utils/currency';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, compact = false }) => {
  const { navigate, addToCart, startBuyNow, toggleWishlist, isWishlisted } = useStore();
  const [justAdded, setJustAdded] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const outOfStock = !product.inStock || product.stockCount <= 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    addToCart(product, product.variants[0]?.id, 1, false);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    startBuyNow(product, product.variants[0]?.id, 1);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  return (
    <article className="group bg-white rounded-lg border border-slate-200/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col overflow-hidden">
      {/* Image Stage */}
      <div
        onClick={() => navigate({ page: 'product', id: product.id })}
        className={`relative w-full ${compact ? 'aspect-[4/3]' : 'aspect-[4/3]'} cursor-pointer overflow-hidden bg-stone-50`}
      >
        <ProductVisual
          imageUrl={product.imageUrl}
          visualType={product.visualType}
          primaryColor={product.primaryColor}
          secondaryColor={product.secondaryColor}
          title={product.title}
        />

        {/* Wishlist Icon Button */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-sm border border-slate-200/70 flex items-center justify-center transition-colors cursor-pointer z-10"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted ? 'fill-rose-600 text-rose-600' : 'text-slate-600 hover:text-rose-600'
            }`}
          />
        </button>

        {/* Subtle Single Discount Text Tag */}
        {product.discountPercent >= 15 && (
          <span className="absolute top-2.5 left-2.5 bg-rose-700 text-white text-[11px] font-semibold px-2 py-0.5 rounded-sm tabular-nums">
            -{product.discountPercent}%
          </span>
        )}
      </div>

      {/* Card Content */}
      <div className="p-3.5 flex-1 flex flex-col">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
          {product.brand}
        </p>

        <h3
          onClick={() => navigate({ page: 'product', id: product.id })}
          className="mt-1 text-sm font-semibold text-slate-900 leading-snug line-clamp-2 hover:text-amber-700 cursor-pointer transition-colors min-h-[2.5rem]"
        >
          {product.title}
        </h3>

        <div className="mt-1.5">
          <StarRating
            rating={product.rating}
            reviewCount={product.reviewCount}
            onClick={() => navigate({ page: 'product', id: product.id })}
          />
        </div>

        {/* Pricing Block */}
        <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
          <span className="text-lg font-bold text-slate-900 tabular-nums">
            {formatINR(product.price)}
          </span>
          {product.originalPrice > product.price && (
            <>
              <span className="text-xs text-slate-500 line-through tabular-nums">
                {formatINR(product.originalPrice)}
              </span>
              <span className="text-xs font-semibold text-rose-700 tabular-nums">
                Save {product.discountPercent}%
              </span>
            </>
          )}
        </div>

        {/* Delivery Info */}
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
          <Truck className="w-3.5 h-3.5 text-sky-700 shrink-0" />
          <span className="truncate">{product.deliveryInfo}</span>
        </div>

        {/* Actions */}
        <div className="mt-auto pt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={handleAdd}
            className={`flex-1 py-2 px-2.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              justAdded
                ? 'bg-emerald-700 text-white'
                : 'bg-amber-400 hover:bg-amber-500 text-slate-900'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            className="py-2 px-3 rounded-md text-xs font-semibold bg-[#131921] hover:bg-slate-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
};
