import React, { useState } from 'react';
import {
  User,
  MapPin,
  Heart,
  CheckCircle2,
  X,
  ArrowUp,
  Mail,
  Package,
  ShieldCheck,
  AlertCircle,
  Loader2,
  LogOut,
  Trash2,
  KeyRound,
  FileText,
  Globe,
  MessageCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { InfoTopic } from '../types/store';
import { ProductCard } from './ProductCard';
import { buildWhatsAppUrl, formatINR, sanitizeWhatsAppNumber } from '../utils/currency';

export const AccountPage: React.FC = () => {
  const {
    user,
    authLoading,
    signInWithEmail,
    registerWithEmail,
    signInWithGooglePopup,
    requestPasswordReset,
    signOut,
    updateDefaultAddress,
    savedAddresses,
    removeSavedAddress,
    orders,
    wishlist,
    navigate,
  } = useStore();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [addrForm, setAddrForm] = useState(user.defaultAddress);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setResetNotice('');
    setSubmitting(true);
    try {
      if (authTab === 'forgot') {
        const res = await requestPasswordReset(email);
        if (!res.ok) {
          setAuthError(res.error || 'Could not send reset email');
        } else {
          setResetNotice(
            res.message ||
              'If an account exists for that email, password reset instructions have been sent.'
          );
        }
        return;
      }
      const res =
        authTab === 'login'
          ? await signInWithEmail(email, password)
          : await registerWithEmail({ fullName, email, phone, password });
      if (!res.ok) {
        setAuthError(res.error || 'Authentication failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setResetNotice('');
    setSubmitting(true);
    try {
      const res = await signInWithGooglePopup();
      if (!res.ok && res.error) {
        setAuthError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    updateDefaultAddress(addrForm);
  };

  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 flex items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
        <span>Checking account session...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      <h1 className="font-display text-2xl font-bold text-slate-900">Your Account</h1>

      {!user.isSignedIn ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {authTab === 'forgot' ? (
                  <KeyRound className="w-5 h-5 text-amber-600" />
                ) : (
                  <User className="w-5 h-5 text-amber-600" />
                )}
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {authTab === 'login'
                    ? 'Sign In'
                    : authTab === 'register'
                      ? 'Create Account'
                      : 'Reset Password'}
                </h2>
              </div>
              <div className="flex rounded-md border border-slate-200 overflow-hidden text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError('');
                    setResetNotice('');
                  }}
                  className={`px-3 py-1 cursor-pointer ${
                    authTab === 'login' ? 'bg-[#131921] text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setAuthError('');
                    setResetNotice('');
                  }}
                  className={`px-3 py-1 cursor-pointer ${
                    authTab === 'register' ? 'bg-[#131921] text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  Register
                </button>
              </div>
            </div>

            {authTab !== 'forgot' && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleSignIn}
                  className="w-full py-2.5 px-4 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue with Google</span>
                </button>

                <div className="relative flex items-center justify-center">
                  <hr className="w-full border-slate-200" />
                  <span className="bg-white px-2 text-[11px] text-slate-400 uppercase font-semibold">
                    or email
                  </span>
                </div>
              </>
            )}

            {authError && (
              <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {resetNotice && (
              <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{resetNotice}</span>
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-3">
              {authTab === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              {authTab !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">Password *</label>
                    {authTab === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('forgot');
                          setAuthError('');
                          setResetNotice('');
                        }}
                        className="text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-md bg-amber-400 hover:bg-amber-500 disabled:opacity-60 text-slate-900 font-bold text-sm cursor-pointer"
              >
                {submitting
                  ? 'Please wait...'
                  : authTab === 'login'
                    ? 'Sign In to VeroMart'
                    : authTab === 'register'
                      ? 'Create VeroMart Account'
                      : 'Send Password Reset Link'}
              </button>

              {authTab === 'forgot' && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError('');
                    setResetNotice('');
                  }}
                  className="w-full text-center text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Back to Sign In
                </button>
              )}
            </form>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Quick Shortcuts</h2>
            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'orders' })}
                className="p-3.5 rounded-md border border-slate-200 hover:border-amber-500 text-left flex items-center gap-3 cursor-pointer"
              >
                <Package className="w-5 h-5 text-sky-700" />
                <div>
                  <p className="text-sm font-bold text-slate-900">Your Orders ({orders.length})</p>
                  <p className="text-xs text-slate-500">Track WhatsApp order requests &amp; returns</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'wishlist' })}
                className="p-3.5 rounded-md border border-slate-200 hover:border-amber-500 text-left flex items-center gap-3 cursor-pointer"
              >
                <Heart className="w-5 h-5 text-rose-600" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Your Wishlist ({wishlist.length})
                  </p>
                  <p className="text-xs text-slate-500">Saved items for future checkout</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'admin' })}
                className="p-3.5 rounded-md border border-emerald-200 hover:border-emerald-600 bg-emerald-50/40 text-left flex items-center gap-3 cursor-pointer"
              >
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <div>
                  <p className="text-sm font-bold text-slate-900">Admin Dashboard (Store &amp; WhatsApp)</p>
                  <p className="text-xs text-slate-500">Manage products, WhatsApp number &amp; orders</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Signed-in Profile Header */}
          <div className="bg-white rounded-lg border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#131921] text-amber-400 font-bold text-lg flex items-center justify-center">
                {user.name[0]?.toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900">{user.name}</h2>
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-bold uppercase text-slate-700">
                    {user.role}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {user.email} · Synced with PostgreSQL
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 rounded-md border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Account Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => navigate({ page: 'orders' })}
              className="bg-white rounded-lg border border-slate-200 hover:border-amber-500 p-5 text-left flex items-start gap-3 cursor-pointer"
            >
              <Package className="w-5 h-5 text-sky-700 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">Orders &amp; Returns</p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {orders.length} active or past orders
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'wishlist' })}
              className="bg-white rounded-lg border border-slate-200 hover:border-amber-500 p-5 text-left flex items-start gap-3 cursor-pointer"
            >
              <Heart className="w-5 h-5 text-rose-600 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">Saved Wishlist</p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {wishlist.length} saved items
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'admin' })}
              className="bg-white rounded-lg border border-emerald-200 hover:border-emerald-600 p-5 text-left flex items-start gap-3 cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5 text-emerald-700 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-900">Admin Dashboard</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {user.role === 'admin'
                    ? 'Open product, order & WhatsApp controls'
                    : 'Requires store administrator access'}
                </p>
              </div>
            </button>
          </div>

          {/* Default Delivery Address Form */}
          <form
            onSubmit={handleSaveAddress}
            className="bg-white rounded-lg border border-slate-200 p-6 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-slate-900">
              Default Delivery Address
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Street</label>
                <input
                  type="text"
                  value={addrForm.street}
                  onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                  <input
                    type="text"
                    value={addrForm.postalCode}
                    onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-xs cursor-pointer"
            >
              Save Default Address
            </button>
          </form>

          {/* Saved Address Book */}
          {savedAddresses.length > 0 && (
            <section className="bg-white rounded-lg border border-slate-200 p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Saved Addresses ({savedAddresses.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedAddresses.map((addr, idx) => (
                  <div
                    key={`${addr.street}-${addr.postalCode}-${idx}`}
                    className="p-3.5 rounded-md border border-slate-200 text-xs space-y-1 flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{addr.fullName || user.name}</p>
                      <p className="text-slate-600">{addr.street}</p>
                      <p className="text-slate-600">
                        {addr.city}, {addr.state} - {addr.postalCode}
                      </p>
                      {addr.phone && <p className="text-slate-500">{addr.phone}</p>}
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setAddrForm(addr);
                          updateDefaultAddress(addr);
                        }}
                        className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                      >
                        Use Default
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSavedAddress(idx)}
                        className="text-[11px] text-rose-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export const WishlistPage: React.FC = () => {
  const { wishlist, productMap, navigate } = useStore();
  const savedProducts = wishlist
    .map((id) => productMap[id])
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Your Wishlist</h1>
          <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
            {savedProducts.length} saved {savedProducts.length === 1 ? 'item' : 'items'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'deals' })}
          className="px-4 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold cursor-pointer"
        >
          Browse Today&apos;s Deals
        </button>
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
          <Heart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-base font-bold text-slate-900">Your Wishlist is empty</p>
          <p className="text-sm text-slate-600 mt-1">
            Tap the heart icon on any product card to save favorites for later.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="mt-5 px-5 py-2.5 rounded-md bg-[#131921] text-white text-xs font-bold cursor-pointer"
          >
            Discover Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
};

export const CustomerServicePage: React.FC = () => {
  const { navigate, showToast, whatsappSettings } = useStore();
  const [topic, setTopic] = useState('Order & Delivery');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const faqs = [
    {
      q: 'How does WhatsApp Order Confirmation work?',
      a: 'Add items to your cart or click Buy Now, enter your Full Name, Mobile Number, Delivery Address, City, and PIN Code, and tap CONFIRM ORDER ON WHATSAPP. A pre-filled order message opens in WhatsApp so you can send it directly to our store without online payment.',
    },
    {
      q: 'When does my order status change from Pending Confirmation?',
      a: 'All WhatsApp order requests start as Pending Confirmation. Once you send the message in WhatsApp and our seller verifies availability, your order is manually updated to Confirmed, Processing, Shipped, and Delivered.',
    },
    {
      q: 'How fast is Free Next-Day Delivery?',
      a: `All orders of ${formatINR(whatsappSettings.freeDeliveryThreshold)} or more qualify for free delivery across eligible PIN codes. Standard orders ship for ${formatINR(whatsappSettings.deliveryCharge)}.`,
    },
    {
      q: 'How do 30-day free returns work?',
      a: 'Open Returns & Orders from the top header, select any order, and submit a return or cancellation request in one step.',
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSent(true);
    setMessage('');
    showToast('Support ticket submitted — response within 2 hours');
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      <section className="bg-[#131921] text-white rounded-lg p-6 sm:p-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          VeroMart Customer Service
        </h1>
        <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
          Manage your orders, start a return, or send a direct message to our specialist team at{' '}
          {whatsappSettings.storeEmail}.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'orders' })}
            className="px-4 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold cursor-pointer"
          >
            Track or Return an Order
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'account' })}
            className="px-4 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
          >
            Manage Delivery Address
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-lg border border-slate-200 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-slate-200">
            {faqs.map((item) => (
              <div key={item.q} className="py-3.5 first:pt-0 last:pb-0">
                <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-lg border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-amber-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">Contact Support</h2>
          </div>

          {sent ? (
            <div className="p-4 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Request Received</span>
              </div>
              <p>A VeroMart support specialist will reply to your account email shortly.</p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="font-bold underline cursor-pointer"
              >
                Send another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                >
                  <option>Order &amp; Delivery</option>
                  <option>Returns &amp; Refunds</option>
                  <option>Warranty &amp; Product Support</option>
                  <option>WhatsApp Order Status</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  How can we help?
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Include your order # or product question..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-sm cursor-pointer"
              >
                Send Support Message
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-slate-400" />
            <span>Protected by VeroMart Buyer Guarantee</span>
          </div>
        </section>
      </div>
    </div>
  );
};

export const LocationModal: React.FC = () => {
  const { isLocationModalOpen, setLocationModalOpen, deliveryLocation, setDeliveryLocation } =
    useStore();
  const [city, setCity] = useState(deliveryLocation.city);
  const [state, setState] = useState(deliveryLocation.state);
  const [postalCode, setPostalCode] = useState(deliveryLocation.postalCode);
  const [country, setCountry] = useState(deliveryLocation.country);

  if (!isLocationModalOpen) return null;

  const presets = [
    { city: 'Bengaluru', state: 'KA', postalCode: '560001', country: 'India' },
    { city: 'Mumbai', state: 'MH', postalCode: '400001', country: 'India' },
    { city: 'New Delhi', state: 'DL', postalCode: '110001', country: 'India' },
    { city: 'Hyderabad', state: 'TS', postalCode: '500001', country: 'India' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim() || !postalCode.trim()) return;
    setDeliveryLocation({
      city: city.trim(),
      state: state.trim(),
      postalCode: postalCode.trim(),
      country: country.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/60"
        onClick={() => setLocationModalOpen(false)}
      />
      <div className="relative z-10 w-full max-w-md bg-white rounded-lg shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-[#131921] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-sm font-bold">Choose your delivery location</h2>
          </div>
          <button
            type="button"
            onClick={() => setLocationModalOpen(false)}
            className="p-1 rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600">
            Delivery speed and next-day eligibility adjust based on your postal code.
          </p>

          <div className="grid grid-cols-2 gap-2">
            {presets.map((p) => (
              <button
                key={p.postalCode}
                type="button"
                onClick={() => setDeliveryLocation(p)}
                className="px-3 py-2 rounded border border-slate-200 hover:border-amber-500 text-left text-xs cursor-pointer"
              >
                <p className="font-bold text-slate-900">
                  {p.city}, {p.state}
                </p>
                <p className="text-slate-500 tabular-nums">{p.postalCode}</p>
              </button>
            ))}
          </div>

          <hr className="border-slate-200" />

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Postal / ZIP
              </label>
              <input
                type="text"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                State / Region
              </label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-xs cursor-pointer"
          >
            Update Location
          </button>
        </form>
      </div>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-3 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-[#131921] text-white px-4 py-3 rounded-lg shadow-xl border border-slate-700 flex items-center justify-between gap-3 text-xs"
        >
          <span className="font-medium leading-snug">{toast.message}</span>
          <div className="flex items-center gap-2 shrink-0">
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  dismissToast(toast.id);
                }}
                className="font-bold text-amber-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export const InfoPolicyPage: React.FC<{ topic: InfoTopic }> = ({ topic }) => {
  const { navigate, whatsappSettings } = useStore();
  const waPhone = sanitizeWhatsAppNumber(whatsappSettings.whatsappNumber);
  const waChatUrl = buildWhatsAppUrl(
    whatsappSettings.whatsappNumber,
    `Hello ${whatsappSettings.businessName}, I have a quick inquiry.`
  );

  const contentMap: Record<
    InfoTopic,
    { title: string; subtitle: string; sections: { heading: string; body: string }[] }
  > = {
    about: {
      title: `About ${whatsappSettings.businessName}`,
      subtitle: 'Curated electronics, fashion, home essentials, and transparent WhatsApp-direct ordering across India.',
      sections: [
        {
          heading: 'Our Mission',
          body: `${whatsappSettings.businessName} combines Amazon-inspired discovery, verified brand catalogs, and fast INR checkout with human-first WhatsApp confirmation — so you never worry about failed payment gateways before speaking with our fulfillment team.`,
        },
        {
          heading: 'Nationwide Delivery',
          body: 'We fulfill orders across Bengaluru, Mumbai, New Delhi, Hyderabad, Pune, Chennai, and 18,000+ Indian PIN codes with live tracking from Pending Confirmation through Delivered.',
        },
      ],
    },
    contact: {
      title: 'Contact Us',
      subtitle: 'Direct support via WhatsApp or email 7 days a week.',
      sections: [
        {
          heading: 'WhatsApp Order & Support Desk',
          body: `Message us directly on WhatsApp at +${waPhone} for order confirmations, sizing help, GST invoices, or delivery updates.`,
        },
        {
          heading: 'Customer Care Email',
          body: `Reach our support specialists anytime at ${whatsappSettings.storeEmail} — average response time under 2 business hours.`,
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'How VeroMart protects your personal and order information.',
      sections: [
        {
          heading: 'Data We Collect',
          body: 'We only collect your name, mobile number, delivery address, PIN code, and optional email to process and fulfill your requested orders.',
        },
        {
          heading: 'Security & Storage',
          body: 'All order records are stored securely in PostgreSQL, passwords use salted scrypt hashing, and we never sell or rent customer details to third-party advertisers.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      subtitle: 'Clear terms governing storefront orders and WhatsApp confirmation.',
      sections: [
        {
          heading: 'Order Confirmation',
          body: 'Submitting an order on checkout records your request with status Pending Confirmation. Your order is confirmed only after you send the pre-filled WhatsApp message and our team verifies availability.',
        },
        {
          heading: 'Pricing & Currency',
          body: 'All displayed prices are in Indian Rupees (₹ INR) inclusive of applicable taxes unless noted otherwise.',
        },
      ],
    },
    returns: {
      title: 'Return & Cancellation Policy',
      subtitle: 'Hassle-free 30-day returns and instant cancellations before dispatch.',
      sections: [
        {
          heading: '30-Day Return Window',
          body: 'Eligible products in original unused packaging can be returned within 30 days of delivery directly from your Returns & Orders page.',
        },
        {
          heading: 'Order Cancellations',
          body: 'Orders in Pending Confirmation or Confirmed status can be cancelled immediately from Returns & Orders or by messaging our WhatsApp desk.',
        },
      ],
    },
    shipping: {
      title: 'Shipping & Delivery Policy',
      subtitle: `Free shipping on orders above ${formatINR(whatsappSettings.freeDeliveryThreshold)}.`,
      sections: [
        {
          heading: 'Delivery Charges',
          body: `Orders totaling ${formatINR(whatsappSettings.freeDeliveryThreshold)} or above ship FREE anywhere in India. Standard delivery below that threshold is ${formatINR(whatsappSettings.deliveryCharge)}.`,
        },
        {
          heading: 'Order Tracking Stages',
          body: 'Follow every step in real time: Pending Confirmation → Confirmed → Processing → Shipped → Out for Delivery → Delivered.',
        },
      ],
    },
  };

  const doc = contentMap[topic];

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-5 py-8 space-y-6">
      <div className="bg-[#131921] text-white rounded-lg p-6 sm:p-8">
        <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
          <FileText className="w-4 h-4" />
          <span>Store Policy &amp; Information</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">{doc.title}</h1>
        <p className="text-sm text-slate-300 mt-1.5">{doc.subtitle}</p>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 p-6 sm:p-8 space-y-6">
        {doc.sections.map((s) => (
          <div key={s.heading} className="space-y-1.5">
            <h2 className="font-display text-lg font-bold text-slate-900">{s.heading}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{s.body}</p>
          </div>
        ))}

        <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-3">
          <a
            href={waChatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-md bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat on WhatsApp (+{waPhone})</span>
          </a>
          <button
            type="button"
            onClick={() => navigate({ page: 'customer-service' })}
            className="px-4 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold cursor-pointer"
          >
            Customer Support Center
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="px-4 py-2 rounded-md border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
          >
            Back to Storefront
          </button>
        </div>
      </div>
    </div>
  );
};

export const Footer: React.FC = () => {
  const { navigate, categories, whatsappSettings } = useStore();
  const waChatUrl = buildWhatsAppUrl(
    whatsappSettings.whatsappNumber,
    `Hello ${whatsappSettings.businessName}!`
  );

  return (
    <footer className="mt-12 bg-[#131921] text-slate-300">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="w-full py-3 bg-[#232F3E] hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <ArrowUp className="w-3.5 h-3.5" />
        <span>Back to top</span>
      </button>

      <div className="max-w-[1440px] mx-auto px-5 py-10 grid grid-cols-2 md:grid-cols-5 gap-8 text-xs">
        <div>
          <h3 className="text-sm font-bold text-white mb-3">Shop Departments</h3>
          <ul className="space-y-2">
            {categories.slice(0, 7).map((c) => (
              <li key={c.slug}>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'category', slug: c.slug })}
                  className="hover:text-white hover:underline cursor-pointer text-left"
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">More Categories</h3>
          <ul className="space-y-2">
            {categories.slice(7).map((c) => (
              <li key={c.slug}>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'category', slug: c.slug })}
                  className="hover:text-white hover:underline cursor-pointer text-left"
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">Your Account</h3>
          <ul className="space-y-2">
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'account' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                My Account
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'orders' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Returns &amp; Orders
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'wishlist' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Saved Wishlist
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'cart' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Shopping Cart
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'deals' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Today&apos;s Deals
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">Customer Policies</h3>
          <ul className="space-y-2">
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'info', topic: 'about' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                About Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'info', topic: 'contact' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Contact Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'customer-service' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Customer Support
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'info', topic: 'privacy' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'info', topic: 'terms' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'info', topic: 'returns' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Return Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'info', topic: 'shipping' })}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Shipping Policy
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">Connect &amp; Admin</h3>
          <ul className="space-y-2">
            <li>
              <a
                href={waChatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white hover:underline inline-flex items-center gap-1.5 text-emerald-400 font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp (+{sanitizeWhatsAppNumber(whatsappSettings.whatsappNumber)})</span>
              </a>
            </li>
            <li>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white hover:underline inline-flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Instagram</span>
              </a>
            </li>
            <li>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white hover:underline inline-flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Facebook</span>
              </a>
            </li>
            <li>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white hover:underline inline-flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>X (Twitter)</span>
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'admin' })}
                className="hover:text-white hover:underline text-amber-400 font-semibold cursor-pointer"
              >
                Admin Dashboard
              </button>
            </li>
            <li className="text-slate-400 pt-1">
              Free Delivery at {formatINR(whatsappSettings.freeDeliveryThreshold)}+
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-5 text-center text-xs text-slate-400">
        <span className="font-display font-bold text-white mr-2">
          Vero<span className="text-amber-400">Mart</span>
        </span>
        <span>&copy; 2026 {whatsappSettings.businessName}. All rights reserved.</span>
      </div>
    </footer>
  );
};
