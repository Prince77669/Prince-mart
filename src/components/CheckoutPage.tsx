import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageCircle,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  MapPin,
  User,
  Phone,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  ArrowLeft,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Address, CartItem, Order, OrderItem } from '../types/store';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatINR,
  sanitizeWhatsAppNumber,
} from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface CheckoutPageProps {
  buyNowItem?: CartItem;
  orderId?: string;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ buyNowItem, orderId }) => {
  const {
    cart,
    user,
    productMap,
    catalogLoading,
    deliveryLocation,
    clearCart,
    updateCartQty,
    placeWhatsAppOrder,
    markOrderWhatsAppSent,
    lastOrderResult,
    clearLastOrderResult,
    fetchOrderByNumber,
    whatsappSettings,
    navigate,
    showToast,
  } = useStore();

  const [buyNowQty, setBuyNowQty] = useState<number>(() => Math.max(1, buyNowItem?.quantity || 1));

  useEffect(() => {
    if (buyNowItem) {
      setBuyNowQty(Math.max(1, buyNowItem.quantity || 1));
    }
  }, [buyNowItem?.productId, buyNowItem?.variantId, buyNowItem?.quantity]);

  const effectiveBuyNow: CartItem | undefined = useMemo(() => {
    if (!buyNowItem) return undefined;
    return {
      ...buyNowItem,
      quantity: Math.max(1, buyNowQty),
    };
  }, [buyNowItem, buyNowQty]);

  const checkoutItems: CartItem[] = effectiveBuyNow ? [effectiveBuyNow] : cart;

  const [fullName, setFullName] = useState(
    user.defaultAddress.fullName || (user.isSignedIn ? user.name : '')
  );
  const [mobileNumber, setMobileNumber] = useState(
    user.defaultAddress.phone || user.phone || ''
  );
  const [customerEmail, setCustomerEmail] = useState(user.email || '');
  const [street, setStreet] = useState(user.defaultAddress.street || '');
  const [city, setCity] = useState(user.defaultAddress.city || deliveryLocation.city || '');
  const [stateName, setStateName] = useState(
    user.defaultAddress.state || deliveryLocation.state || 'Karnataka'
  );
  const [pinCode, setPinCode] = useState(
    user.defaultAddress.postalCode || deliveryLocation.postalCode || ''
  );
  const [paymentMethod, setPaymentMethod] = useState<string>('Direct WhatsApp Confirmation');

  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const formErrorRef = useRef<HTMLDivElement>(null);

  const [createdOrder, setCreatedOrder] = useState<Order | null>(() => {
    if (orderId && lastOrderResult?.order.id === orderId) {
      return lastOrderResult.order;
    }
    return null;
  });
  const [serverWhatsappUrl, setServerWhatsappUrl] = useState<string>(() => {
    if (orderId && lastOrderResult?.order.id === orderId) {
      return lastOrderResult.whatsappUrl;
    }
    return '';
  });
  const [loadingOrderLookup, setLoadingOrderLookup] = useState(false);
  const [orderLookupFailed, setOrderLookupFailed] = useState(false);
  const [whatsappOpenedAt, setWhatsappOpenedAt] = useState<number | null>(null);
  const [returnedFromWhatsApp, setReturnedFromWhatsApp] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const hiddenAnchorRef = useRef<HTMLAnchorElement>(null);

  // Restore Order Success state when refreshing or navigating directly to #checkout?order=VM-...
  useEffect(() => {
    if (!orderId) {
      setOrderLookupFailed(false);
      setLoadingOrderLookup(false);
      return;
    }

    if (createdOrder?.id === orderId) return;

    if (lastOrderResult?.order.id === orderId) {
      setCreatedOrder(lastOrderResult.order);
      setServerWhatsappUrl(lastOrderResult.whatsappUrl);
      setOrderLookupFailed(false);
      return;
    }

    let cancelled = false;
    setLoadingOrderLookup(true);
    setOrderLookupFailed(false);
    void fetchOrderByNumber(orderId).then((fetched) => {
      if (cancelled) return;
      setLoadingOrderLookup(false);
      if (fetched) {
        setCreatedOrder(fetched);
        setServerWhatsappUrl(
          buildWhatsAppUrl(whatsappSettings.whatsappNumber, fetched.whatsappMessage)
        );
      } else {
        setOrderLookupFailed(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [orderId, createdOrder?.id, lastOrderResult, fetchOrderByNumber, whatsappSettings.whatsappNumber]);

  // Clear local createdOrder when switching back to a fresh Buy Now or Cart checkout
  useEffect(() => {
    if (!orderId && createdOrder) {
      setCreatedOrder(null);
      setServerWhatsappUrl('');
      setReturnedFromWhatsApp(false);
      setWhatsappOpenedAt(null);
    }
  }, [orderId, createdOrder]);

  // Build orderItems from live product catalog with snapshot fallback so Buy Now is NEVER empty
  const orderItems: OrderItem[] = useMemo(() => {
    return checkoutItems
      .map((item): OrderItem | null => {
        const p = productMap[item.productId];
        if (p) {
          const variant = p.variants.find((v) => v.id === item.variantId);
          const unitPrice = p.price + (variant?.priceDelta || 0);
          return {
            productId: p.id,
            title: p.title,
            brand: p.brand,
            variantLabel: variant?.label || item.variantLabel || 'Standard',
            price: unitPrice,
            quantity: item.quantity,
            imageUrl: p.imageUrl,
            visualType: p.visualType,
            primaryColor: variant?.colorHex || p.primaryColor,
            secondaryColor: p.secondaryColor,
          };
        }

        if (item.title && typeof item.unitPrice === 'number' && item.unitPrice > 0) {
          return {
            productId: item.productId,
            title: item.title,
            brand: item.brand || 'VeroMart',
            variantLabel: item.variantLabel || 'Standard',
            price: item.unitPrice,
            quantity: item.quantity,
            imageUrl: item.imageUrl,
            visualType: item.visualType || 'headphones',
            primaryColor: item.primaryColor || '#1e293b',
            secondaryColor: item.secondaryColor || '#94a3b8',
          };
        }

        return null;
      })
      .filter((x): x is OrderItem => x !== null);
  }, [checkoutItems, productMap]);

  const subtotal = useMemo(
    () => orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [orderItems]
  );
  const promoDiscount = promoApplied ? Math.round(subtotal * 0.1) : 0;
  const shipping =
    subtotal >= whatsappSettings.freeDeliveryThreshold || subtotal === 0
      ? 0
      : whatsappSettings.deliveryCharge;
  const totalAmount = Math.max(0, subtotal - promoDiscount + shipping);

  const liveWhatsAppMessage = useMemo(() => {
    return buildWhatsAppOrderMessage({
      orderNumber: '[Generated on Confirm]',
      customerName: fullName.trim() || '[Name]',
      customerPhone: mobileNumber.trim() || '[Phone]',
      deliveryAddress: street.trim() || '[Address]',
      city: city.trim() || '',
      state: stateName.trim() || '',
      pinCode: pinCode.trim() || '',
      items: orderItems,
      subtotal,
      discountAmount: promoDiscount,
      deliveryCharge: shipping,
      totalAmount,
      defaultOrderMessage: whatsappSettings.defaultOrderMessage,
    });
  }, [
    fullName,
    mobileNumber,
    street,
    city,
    stateName,
    pinCode,
    orderItems,
    subtotal,
    promoDiscount,
    shipping,
    totalAmount,
    whatsappSettings.defaultOrderMessage,
  ]);

  // Detect when customer returns from WhatsApp tab/app to mark message as sent (status stays Pending Confirmation)
  useEffect(() => {
    if (!createdOrder || !whatsappOpenedAt || returnedFromWhatsApp) return;

    const handleReturn = () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - whatsappOpenedAt >= 1200) {
        setReturnedFromWhatsApp(true);
        void markOrderWhatsAppSent(createdOrder.id);
      }
    };

    window.addEventListener('focus', handleReturn);
    document.addEventListener('visibilitychange', handleReturn);
    return () => {
      window.removeEventListener('focus', handleReturn);
      document.removeEventListener('visibilitychange', handleReturn);
    };
  }, [createdOrder, whatsappOpenedAt, returnedFromWhatsApp, markOrderWhatsAppSent]);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoInput.trim().toUpperCase() === 'SAVE10') {
      setPromoApplied(true);
      showToast('10% promo discount applied');
    } else {
      showToast('Try promo code SAVE10 for 10% off');
    }
  };

  const openWhatsAppTab = (url: string) => {
    if (hiddenAnchorRef.current) {
      hiddenAnchorRef.current.href = url;
      hiddenAnchorRef.current.click();
    }
  };

  const showValidationError = (msg: string) => {
    setFormError(msg);
    window.setTimeout(() => {
      formErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 30);
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setFormError('');

    if (orderItems.length === 0) {
      showValidationError('No valid products selected for checkout.');
      return;
    }

    if (fullName.trim().length < 2) {
      showValidationError('Please enter your Full Name.');
      return;
    }

    const phoneDigits = sanitizeWhatsAppNumber(mobileNumber);
    if (phoneDigits.length < 10) {
      showValidationError('Please enter a valid 10-digit Mobile Number.');
      return;
    }

    if (street.trim().length < 5) {
      showValidationError('Please enter your complete Delivery Address.');
      return;
    }

    if (city.trim().length < 2 || stateName.trim().length < 2) {
      showValidationError('Please enter both City and State.');
      return;
    }

    const cleanPin = pinCode.trim().replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanPin)) {
      showValidationError('Please enter a valid 6-digit PIN Code.');
      return;
    }

    const destinationDigits = sanitizeWhatsAppNumber(whatsappSettings.whatsappNumber);
    if (!destinationDigits) {
      showValidationError(
        'Store WhatsApp number is not configured yet. Please set it in Admin Dashboard.'
      );
      return;
    }

    const shippingAddress: Address = {
      fullName: fullName.trim(),
      phone: mobileNumber.trim(),
      street: street.trim(),
      city: city.trim(),
      state: stateName.trim(),
      postalCode: cleanPin,
      country: deliveryLocation.country || 'India',
    };

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const { order, whatsappUrl } = await placeWhatsAppOrder({
        items: checkoutItems,
        shippingAddress,
        customerEmail: customerEmail.trim(),
        paymentMethod,
        promoCode: promoApplied ? 'SAVE10' : '',
      });

      if (!effectiveBuyNow) {
        clearCart();
      }

      setCreatedOrder(order);
      setServerWhatsappUrl(whatsappUrl);
      setWhatsappOpenedAt(Date.now());
      navigate({ page: 'checkout', orderId: order.id });
      openWhatsAppTab(whatsappUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save order. Please try again.';
      showValidationError(msg);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleManualSentConfirm = async () => {
    if (!createdOrder) return;
    setReturnedFromWhatsApp(true);
    await markOrderWhatsAppSent(createdOrder.id);
    showToast('Order message confirmed — awaiting seller verification');
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 1800);
    } catch {
      showToast('Select the message text to copy');
    }
  };

  // Loading state while looking up an order ID after page reload
  if (orderId && loadingOrderLookup && !createdOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-lg border border-slate-200 p-8 space-y-3">
          <Loader2 className="w-8 h-8 text-emerald-700 animate-spin mx-auto" />
          <h1 className="font-display text-lg font-bold text-slate-900">
            Loading Order #{orderId}...
          </h1>
          <p className="text-xs text-slate-500">Retrieving your saved order confirmation.</p>
        </div>
      </div>
    );
  }

  if (orderId && orderLookupFailed && !createdOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-lg border border-slate-200 p-8 space-y-4">
          <AlertCircle className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">
            Order #{orderId} Not Found
          </h1>
          <p className="text-sm text-slate-600">
            We could not retrieve this order confirmation. You can view your order history or return
            to the storefront.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                clearLastOrderResult();
                navigate({ page: 'orders' });
              }}
              className="px-4 py-2.5 rounded-md bg-[#131921] text-white text-sm font-semibold cursor-pointer"
            >
              My Orders
            </button>
            <button
              type="button"
              onClick={() => {
                clearLastOrderResult();
                navigate({ page: 'home' });
              }}
              className="px-4 py-2.5 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-sm font-bold cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Order Success Page (Section 5)
  if (createdOrder) {
    const destinationNumber = sanitizeWhatsAppNumber(
      whatsappSettings.whatsappNumber || '917766997472'
    );
    const waUrl =
      serverWhatsappUrl ||
      buildWhatsAppUrl(destinationNumber, createdOrder.whatsappMessage);

    return (
      <div className="max-w-3xl mx-auto px-3 sm:px-5 py-8">
        <a
          ref={hiddenAnchorRef}
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden"
          aria-hidden="true"
        >
          Open WhatsApp
        </a>

        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
          {/* Green Success Banner */}
          <div className="flex flex-col sm:flex-row items-start gap-4 p-5 rounded-lg bg-emerald-50 border border-emerald-200">
            <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="flex-1">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-emerald-900 tracking-tight">
                ORDER REQUEST CREATED SUCCESSFULLY
              </h1>
              <p className="text-sm text-slate-700 mt-1">
                Order ID:{' '}
                <span className="font-mono-num font-extrabold text-slate-900">
                  #{createdOrder.id}
                </span>{' '}
                · Status:{' '}
                <span className="font-bold text-amber-800">{createdOrder.status}</span>
              </p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {returnedFromWhatsApp
                  ? 'Your order request has been forwarded to WhatsApp. Our team will verify availability and confirm shortly.'
                  : 'Your order is saved in our database. Click "SEND ORDER TO WHATSAPP" below and press SEND inside WhatsApp to notify our store (+917766997472).'}
              </p>
            </div>
          </div>

          {/* Primary WhatsApp Button & Secondary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setWhatsappOpenedAt(Date.now())}
              className="px-6 py-3 rounded-md bg-[#15803D] hover:bg-[#166534] text-white text-sm font-extrabold tracking-wide inline-flex items-center gap-2.5 shadow-sm transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              <span>SEND ORDER TO WHATSAPP</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            {!returnedFromWhatsApp && (
              <button
                type="button"
                onClick={handleManualSentConfirm}
                className="px-4 py-3 rounded-md border border-emerald-700 text-emerald-800 hover:bg-emerald-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>I Sent the Message on WhatsApp</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate({ page: 'orders' })}
              className="px-4 py-3 rounded-md bg-[#131921] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              View Order Status
            </button>

            <button
              type="button"
              onClick={() => {
                clearLastOrderResult();
                navigate({ page: 'home' });
              }}
              className="px-4 py-3 rounded-md border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>

          {/* Customer & Order Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-md bg-slate-50 border border-slate-200 text-xs">
            <div className="space-y-1">
              <p className="font-bold text-slate-900 uppercase tracking-wider">Customer Details</p>
              <p className="text-slate-900 font-bold text-sm">
                {createdOrder.shippingAddress.fullName}
              </p>
              <p className="text-slate-700 font-medium">{createdOrder.shippingAddress.phone}</p>
              <p className="text-slate-600">
                {createdOrder.shippingAddress.street}, {createdOrder.shippingAddress.city}
                {createdOrder.shippingAddress.state
                  ? `, ${createdOrder.shippingAddress.state}`
                  : ''}{' '}
                - {createdOrder.shippingAddress.postalCode}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-slate-900 uppercase tracking-wider">Order Summary</p>
              <p className="text-slate-600">
                Order ID:{' '}
                <span className="font-mono-num font-bold text-slate-900">#{createdOrder.id}</span>
              </p>
              <p className="text-slate-600">
                WhatsApp Recipient:{' '}
                <span className="font-semibold text-slate-900">+{destinationNumber}</span>
              </p>
              {createdOrder.discount > 0 && (
                <p className="text-emerald-700 font-semibold tabular-nums">
                  Discount: -{formatINR(createdOrder.discount)}
                </p>
              )}
              <p className="text-slate-600 tabular-nums">
                Delivery:{' '}
                {createdOrder.shipping === 0 ? 'FREE' : formatINR(createdOrder.shipping)}
              </p>
              <p className="text-emerald-800 font-extrabold text-base tabular-nums pt-0.5">
                Total Amount: {formatINR(createdOrder.total)}
              </p>
            </div>
          </div>

          {/* Ordered Product(s) with Image, Title, Quantity & Total */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Ordered Items ({createdOrder.items.reduce((sum, i) => sum + i.quantity, 0)})
            </p>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md px-4 bg-white">
              {createdOrder.items.map((item) => (
                <div
                  key={`${item.productId}-${item.variantLabel}`}
                  className="py-3.5 flex items-center gap-4"
                >
                  <div className="w-20 h-16 rounded-md overflow-hidden border border-slate-200 shrink-0 bg-stone-50">
                    <ProductVisual
                      imageUrl={item.imageUrl}
                      visualType={item.visualType}
                      primaryColor={item.primaryColor}
                      secondaryColor={item.secondaryColor}
                      title={item.title}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 line-clamp-2">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.variantLabel} · Qty:{' '}
                      <strong className="text-slate-900">{item.quantity}</strong> ×{' '}
                      {formatINR(item.price)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold tabular-nums text-slate-900 shrink-0">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pre-filled Message Copy Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-700">WhatsApp Order Message</p>
              <button
                type="button"
                onClick={() => handleCopyMessage(createdOrder.whatsappMessage)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-amber-700 cursor-pointer"
              >
                {copiedMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedMsg ? 'Copied' : 'Copy Message'}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-md bg-slate-900 text-slate-100 text-xs whitespace-pre-wrap font-mono leading-relaxed">
              {createdOrder.whatsappMessage}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  // Wait cleanly if checkout items exist in URL/state and catalog hasn't finished initial load and no snapshot yet
  if (checkoutItems.length > 0 && orderItems.length === 0 && catalogLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-lg border border-slate-200 p-8 space-y-3">
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin mx-auto" />
          <h1 className="font-display text-lg font-bold text-slate-900">
            Preparing your checkout...
          </h1>
          <p className="text-xs text-slate-500">Loading product pricing and stock availability.</p>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0 || orderItems.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14 text-center">
        <div className="bg-white rounded-lg border border-slate-200 p-8 space-y-4">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-slate-900">Your checkout is empty</h1>
          <p className="text-sm text-slate-600">
            Select a product and click Buy Now or add items to your shopping cart first.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="mt-2 px-5 py-2.5 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-sm cursor-pointer"
          >
            Browse Storefront
          </button>
        </div>
      </div>
    );
  }

  const destinationDisplay = sanitizeWhatsAppNumber(
    whatsappSettings.whatsappNumber || '917766997472'
  );

  return (
    <div className="max-w-[1320px] mx-auto px-3 sm:px-5 py-6">
      <a
        ref={hiddenAnchorRef}
        href="#whatsapp"
        target="_blank"
        rel="noopener noreferrer"
        className="hidden"
        aria-hidden="true"
      >
        WhatsApp Redirect
      </a>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-slate-200">
        <div>
          <button
            type="button"
            onClick={() =>
              effectiveBuyNow
                ? navigate({ page: 'product', id: effectiveBuyNow.productId })
                : navigate({ page: 'cart' })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-amber-700 mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{effectiveBuyNow ? 'Back to Product' : 'Back to Shopping Cart'}</span>
          </button>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            WhatsApp Order Checkout
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Enter your delivery details and confirm directly with our store on WhatsApp — no online
            payment required.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <MessageCircle className="w-4 h-4" />
          <span>WhatsApp Order Desk: +{destinationDisplay}</span>
        </div>
      </div>

      <form
        noValidate
        onSubmit={handleConfirmOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Column: Customer Delivery Details + Selected Products */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-slate-700" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                1. Customer &amp; Delivery Details
              </h2>
            </div>

            {formError && (
              <div
                ref={formErrorRef}
                role="alert"
                className="p-3.5 rounded-md bg-rose-50 border border-rose-300 text-xs font-bold text-rose-700 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="co-fullname"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Full Name *
                </label>
                <input
                  id="co-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="co-mobile" className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    id="co-mobile"
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="co-email"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Email Address (Optional, for order updates)
                </label>
                <input
                  id="co-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="co-address"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Delivery Address *
                </label>
                <textarea
                  id="co-address"
                  rows={2}
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="House/Flat No., Building, Street, Landmark"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="co-city" className="block text-xs font-bold text-slate-700 mb-1">
                  City *
                </label>
                <input
                  id="co-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="co-state" className="block text-xs font-bold text-slate-700 mb-1">
                  State *
                </label>
                <input
                  id="co-state"
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Karnataka"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="co-pin" className="block text-xs font-bold text-slate-700 mb-1">
                  PIN Code *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    id="co-pin"
                    type="text"
                    required
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="560001"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 pt-2">
                <p className="block text-xs font-bold text-slate-700 mb-2">
                  Confirmation &amp; Payment Preference
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      id: 'Direct WhatsApp Confirmation',
                      title: 'Direct WhatsApp Confirmation',
                      desc: `Send order directly to +${destinationDisplay} & arrange UPI/payment on confirmation`,
                    },
                    {
                      id: 'Cash on Delivery (Confirm via WhatsApp)',
                      title: 'Cash on Delivery (WhatsApp)',
                      desc: 'Confirm via WhatsApp now and pay in cash when your order arrives',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.id}
                      className={`p-3 rounded-md border text-xs cursor-pointer transition-colors ${
                        paymentMethod === opt.id
                          ? 'border-emerald-600 bg-emerald-50/50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-slate-900">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={opt.id}
                          checked={paymentMethod === opt.id}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="text-emerald-600 focus:ring-emerald-600"
                        />
                        <span>{opt.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 pl-5">{opt.desc}</p>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 2. Selected Products List with Quantity Controls */}
          <section className="bg-white rounded-lg border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              2. Selected Products ({orderItems.reduce((s, i) => s + i.quantity, 0)})
            </h2>

            <div className="divide-y divide-slate-200">
              {orderItems.map((item, idx) => {
                const sourceItem = checkoutItems[idx];
                const maxStock = productMap[item.productId]?.stockCount || 10;
                return (
                  <div
                    key={`${item.productId}-${item.variantLabel}`}
                    className="py-3.5 first:pt-0 last:pb-0 flex gap-4 items-center"
                  >
                    <div className="w-20 h-16 rounded-md overflow-hidden border border-slate-200 shrink-0 bg-stone-50">
                      <ProductVisual
                        imageUrl={item.imageUrl}
                        visualType={item.visualType}
                        primaryColor={item.primaryColor}
                        secondaryColor={item.secondaryColor}
                        title={item.title}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 line-clamp-2">{item.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.brand} · {item.variantLabel}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center border border-slate-300 rounded-md overflow-hidden bg-slate-50">
                          <button
                            type="button"
                            onClick={() => {
                              if (effectiveBuyNow) {
                                setBuyNowQty((q) => Math.max(1, q - 1));
                              } else if (sourceItem) {
                                updateCartQty(
                                  sourceItem.productId,
                                  sourceItem.variantId,
                                  Math.max(1, item.quantity - 1)
                                );
                              }
                            }}
                            aria-label="Decrease quantity"
                            className="px-2 py-1 hover:bg-slate-200 text-slate-800 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-bold tabular-nums text-slate-900">
                            Qty: {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (effectiveBuyNow) {
                                setBuyNowQty((q) => Math.min(maxStock, q + 1));
                              } else if (sourceItem) {
                                updateCartQty(
                                  sourceItem.productId,
                                  sourceItem.variantId,
                                  Math.min(maxStock, item.quantity + 1)
                                );
                              }
                            }}
                            aria-label="Increase quantity"
                            className="px-2 py-1 hover:bg-slate-200 text-slate-800 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-xs text-slate-600 tabular-nums">
                          Unit Price: <strong>{formatINR(item.price)}</strong>
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-extrabold text-slate-900 tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Final Order Summary + Prominent Green CONFIRM ORDER CTA */}
        <aside className="lg:col-span-5 bg-white rounded-lg border border-slate-300 p-5 sm:p-6 space-y-5 lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-bold text-slate-900">Final Order Summary</h2>

          {/* Customer Summary Preview */}
          <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 text-xs space-y-1">
            <p className="font-bold text-slate-800 uppercase tracking-wider">Deliver To</p>
            <p className="text-slate-900 font-semibold">
              {fullName.trim() || 'Enter your Full Name'}
              {mobileNumber.trim() ? ` · ${mobileNumber.trim()}` : ''}
            </p>
            <p className="text-slate-600">
              {street.trim() || 'Enter Delivery Address'}
              {city.trim() ? `, ${city.trim()}` : ''}
              {stateName.trim() ? `, ${stateName.trim()}` : ''}
              {pinCode.trim() ? ` - ${pinCode.trim()}` : ''}
            </p>
            <p className="text-emerald-700 font-semibold pt-0.5">{paymentMethod}</p>
          </div>

          {/* Promo Code */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Promo Code (try <span className="font-mono-num">SAVE10</span>)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Enter SAVE10"
                className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="px-3 py-1.5 rounded-md border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>

          {/* Totals Breakdown */}
          <div className="space-y-2 text-sm border-t border-slate-200 pt-3">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal</span>
              <span className="tabular-nums font-semibold">{formatINR(subtotal)}</span>
            </div>
            {promoDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Promo Discount (10%)</span>
                <span className="tabular-nums">-{formatINR(promoDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charges</span>
              <span className="tabular-nums font-semibold">
                {shipping === 0 ? 'FREE' : formatINR(shipping)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-slate-900 border-t border-slate-200 pt-2.5">
              <span>Total Amount</span>
              <span className="tabular-nums text-emerald-800">{formatINR(totalAmount)}</span>
            </div>
          </div>

          {/* Prominent Green Confirm Button named CONFIRM ORDER */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-4 rounded-md bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-extrabold text-sm tracking-wide flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>SAVING ORDER &amp; OPENING WHATSAPP...</span>
              </>
            ) : (
              <>
                <MessageCircle className="w-5 h-5" />
                <span>CONFIRM ORDER</span>
              </>
            )}
          </button>

          <p className="text-[11px] text-slate-600 text-center leading-relaxed bg-amber-50 border border-amber-200 rounded-md p-2.5">
            Clicking <strong>CONFIRM ORDER</strong> verifies backend prices, saves your order as{' '}
            <strong>Pending Confirmation</strong>, and opens WhatsApp to{' '}
            <strong>+{destinationDisplay}</strong>.
          </p>

          {/* Live WhatsApp Message Preview */}
          <details className="border border-slate-200 rounded-md bg-slate-50">
            <summary className="px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
              Preview pre-filled WhatsApp message
            </summary>
            <pre className="px-3 pb-3 pt-1 text-[11px] text-slate-700 whitespace-pre-wrap font-mono leading-relaxed border-t border-slate-200">
              {liveWhatsAppMessage}
            </pre>
          </details>

          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Pay on confirmation or delivery · 30-day easy returns</span>
          </div>
        </aside>
      </form>
    </div>
  );
};
