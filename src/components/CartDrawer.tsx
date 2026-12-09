import React from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';
import { formatINR } from '../utils/currency';

export const CartDrawer: React.FC = () => {
  const {
    isCartDrawerOpen,
    setCartDrawerOpen,
    cart,
    cartCount,
    cartSubtotal,
    productMap,
    whatsappSettings,
    updateCartQty,
    removeFromCart,
    startCartCheckout,
    navigate,
  } = useStore();

  if (!isCartDrawerOpen) return null;

  const freeShippingThreshold = whatsappSettings.freeDeliveryThreshold;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-[#131921] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-base font-bold">
              Shopping Cart <span className="tabular-nums text-amber-400">({cartCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart drawer"
            className="p-1.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Bar */}
        {cart.length > 0 && (
          <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs">
            {remainingForFreeShipping === 0 ? (
              <p className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Your order qualifies for FREE Next-Day Delivery!</span>
              </p>
            ) : (
              <p className="text-slate-700">
                Add{' '}
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatINR(remainingForFreeShipping)}
                </span>{' '}
                more for <span className="font-semibold text-emerald-700">FREE Delivery</span>.
              </p>
            )}
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200 px-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-base font-bold text-slate-900">Your VeroMart Cart is empty</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Explore today&apos;s deals or browse our 13 departments to add items.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate({ page: 'deals' });
                }}
                className="mt-5 px-5 py-2.5 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold cursor-pointer"
              >
                Shop Today&apos;s Deals
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const p = productMap[item.productId];
              if (!p) return null;
              const variant = p.variants.find((v) => v.id === item.variantId);
              const unitPrice = p.price + (variant?.priceDelta || 0);

              return (
                <div key={`${item.productId}-${item.variantId}`} className="py-4 flex gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate({ page: 'product', id: p.id });
                    }}
                    className="w-20 h-20 rounded-md overflow-hidden border border-slate-200 shrink-0 cursor-pointer"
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
                    <button
                      type="button"
                      onClick={() => {
                        setCartDrawerOpen(false);
                        navigate({ page: 'product', id: p.id });
                      }}
                      className="text-left text-xs font-bold text-slate-900 hover:text-amber-700 line-clamp-2 cursor-pointer"
                    >
                      {p.title}
                    </button>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.variantLabel}</p>
                    <p className="text-sm font-extrabold text-slate-900 tabular-nums mt-1">
                      {formatINR(unitPrice * item.quantity)}
                    </p>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-slate-300 rounded-md overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.productId, item.variantId, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="px-2 py-1 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.productId, item.variantId, item.quantity + 1)
                          }
                          aria-label="Increase quantity"
                          className="px-2 py-1 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantId)}
                        aria-label="Remove item"
                        className="text-xs text-slate-500 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 font-medium">
                Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})
              </span>
              <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                {formatINR(cartSubtotal)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate({ page: 'cart' });
                }}
                className="py-2.5 px-3 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold cursor-pointer"
              >
                View Full Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  startCartCheckout();
                }}
                className="py-2.5 px-3 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
