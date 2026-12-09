import React from 'react';
import { Plus, Minus, Trash2, Heart, CheckCircle2, ShoppingBag, Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';
import { ProductCard } from './ProductCard';
import { formatINR } from '../utils/currency';

export const CartPage: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    products,
    productMap,
    whatsappSettings,
    updateCartQty,
    removeFromCart,
    toggleWishlist,
    isWishlisted,
    startCartCheckout,
    navigate,
  } = useStore();

  const shippingCost =
    cartSubtotal >= whatsappSettings.freeDeliveryThreshold || cartSubtotal === 0
      ? 0
      : whatsappSettings.deliveryCharge;
  const recommended = products.filter((p) => p.tags.includes('bestseller')).slice(0, 4);

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-6 space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Cart Items Box */}
        <section className="lg:col-span-9 bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6">
          <div className="flex items-end justify-between border-b border-slate-200 pb-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">Shopping Cart</h1>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {cartCount} {cartCount === 1 ? 'item' : 'items'} in your cart
              </p>
            </div>
            <span className="hidden sm:block text-xs font-semibold text-slate-500">Price</span>
          </div>

          {cart.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-lg font-bold text-slate-900">Your VeroMart Cart is empty</p>
              <p className="text-sm text-slate-600 mt-1">
                Check your Wishlist or browse today&apos;s deals for great finds.
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="px-5 py-2.5 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-sm font-bold cursor-pointer"
                >
                  Continue Shopping
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'wishlist' })}
                  className="px-5 py-2.5 rounded-md border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer"
                >
                  View Wishlist
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {cart.map((item) => {
                const p = productMap[item.productId];
                if (!p) return null;
                const variant = p.variants.find((v) => v.id === item.variantId);
                const unitPrice = p.price + (variant?.priceDelta || 0);
                const saved = isWishlisted(p.id);

                return (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="py-5 flex flex-col sm:flex-row gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'product', id: p.id })}
                      className="w-28 h-24 rounded-md overflow-hidden border border-slate-200 shrink-0 cursor-pointer"
                    >
                      <ProductVisual
                        imageUrl={p.imageUrl}
                        visualType={p.visualType}
                        primaryColor={variant?.colorHex || p.primaryColor}
                        secondaryColor={p.secondaryColor}
                        title={p.title}
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'product', id: p.id })}
                            className="text-left text-base font-bold text-slate-900 hover:text-amber-700 cursor-pointer"
                          >
                            {p.title}
                          </button>
                          <p className="text-xs text-emerald-700 font-semibold mt-1">In Stock</p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {p.variantLabel}: <span className="font-semibold">{item.variantLabel}</span>
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">{p.deliveryInfo}</p>
                        </div>

                        <p className="text-base font-extrabold text-slate-900 tabular-nums shrink-0">
                          {formatINR(unitPrice * item.quantity)}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        <div className="inline-flex items-center border border-slate-300 rounded-md overflow-hidden bg-slate-50">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(item.productId, item.variantId, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="px-2.5 py-1.5 hover:bg-slate-200 text-slate-800 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-bold tabular-nums text-slate-900">
                            Qty: {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(item.productId, item.variantId, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="px-2.5 py-1.5 hover:bg-slate-200 text-slate-800 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.variantId)}
                          className="text-xs font-medium text-sky-700 hover:text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!saved) toggleWishlist(p.id);
                            removeFromCart(item.productId, item.variantId);
                          }}
                          className="text-xs font-medium text-sky-700 hover:text-amber-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>Save for later</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="pt-4 text-right">
                <p className="text-lg font-medium text-slate-900 tabular-nums">
                  Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'}):{' '}
                  <strong className="font-extrabold">{formatINR(cartSubtotal)}</strong>
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Summary Box */}
        <aside className="lg:col-span-3 bg-white rounded-lg border border-slate-200/80 p-5 space-y-4 lg:sticky lg:top-28">
          {cartSubtotal >= whatsappSettings.freeDeliveryThreshold ? (
            <div className="flex items-start gap-2 text-xs text-emerald-700 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Your order qualifies for FREE Next-Day Delivery!</span>
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              Free shipping unlocks at {formatINR(whatsappSettings.freeDeliveryThreshold)}. Standard
              shipping is {formatINR(whatsappSettings.deliveryCharge)}.
            </p>
          )}

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Items ({cartCount})</span>
              <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span className="tabular-nums">
                {shippingCost === 0 ? 'FREE' : formatINR(shippingCost)}
              </span>
            </div>
            <hr className="border-slate-200 my-2" />
            <div className="flex justify-between text-base font-extrabold text-slate-900">
              <span>Estimated Total</span>
              <span className="tabular-nums">{formatINR(cartSubtotal + shippingCost)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={startCartCheckout}
            className="w-full py-2.5 px-4 rounded-md bg-[#15803D] hover:bg-[#166534] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Checkout via WhatsApp
          </button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <Lock className="w-3.5 h-3.5" />
            <span>Secure encrypted checkout</span>
          </div>
        </aside>
      </div>

      {/* Recommendations */}
      <section className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
          Customers also added
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {recommended.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
};
