import React, { useState, useRef, useEffect } from 'react';
import {
  MapPin,
  Search,
  ShoppingCart,
  Menu,
  X,
  ChevronRight,
  Heart,
  User,
  Package,
  ChevronDown,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CategorySlug } from '../types/store';
import { formatINR } from '../utils/currency';

export const Header: React.FC = () => {
  const {
    route,
    navigate,
    products,
    categories,
    cartCount,
    wishlist,
    deliveryLocation,
    user,
    setCartDrawerOpen,
    isCategoryMenuOpen,
    setCategoryMenuOpen,
    setLocationModalOpen,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState(
    route.page === 'search' ? route.query : ''
  );
  const [searchCat, setSearchCat] = useState<CategorySlug | 'all'>(
    route.page === 'search' ? route.category : 'all'
  );
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (route.page === 'search') {
      setSearchQuery(route.query);
      setSearchCat(route.category);
    }
  }, [route]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions =
    searchQuery.trim().length >= 2
      ? products.filter((p) => {
          const matchesCat = searchCat === 'all' || p.category === searchCat;
          const q = searchQuery.toLowerCase();
          return (
            matchesCat &&
            (p.title.toLowerCase().includes(q) ||
              p.brand.toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q))
          );
        }).slice(0, 6)
      : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    navigate({ page: 'search', query: searchQuery.trim(), category: searchCat });
  };

  const navShortcuts: { label: string; action: () => void; active: boolean }[] = [
    {
      label: "Today's Deals",
      action: () => navigate({ page: 'deals' }),
      active: route.page === 'deals',
    },
    {
      label: 'Electronics',
      action: () => navigate({ page: 'category', slug: 'electronics' }),
      active: route.page === 'category' && route.slug === 'electronics',
    },
    {
      label: 'Mobiles',
      action: () => navigate({ page: 'category', slug: 'mobiles-tablets' }),
      active: route.page === 'category' && route.slug === 'mobiles-tablets',
    },
    {
      label: 'Fashion',
      action: () => navigate({ page: 'category', slug: 'fashion-clothing' }),
      active: route.page === 'category' && route.slug === 'fashion-clothing',
    },
    {
      label: 'Computers',
      action: () => navigate({ page: 'category', slug: 'computers' }),
      active: route.page === 'category' && route.slug === 'computers',
    },
    {
      label: 'Home & Kitchen',
      action: () => navigate({ page: 'category', slug: 'home-kitchen' }),
      active: route.page === 'category' && route.slug === 'home-kitchen',
    },
    {
      label: 'Beauty',
      action: () => navigate({ page: 'category', slug: 'beauty-personal-care' }),
      active: route.page === 'category' && route.slug === 'beauty-personal-care',
    },
    {
      label: 'Sports',
      action: () => navigate({ page: 'category', slug: 'sports-fitness' }),
      active: route.page === 'category' && route.slug === 'sports-fitness',
    },
    {
      label: 'Books',
      action: () => navigate({ page: 'category', slug: 'books' }),
      active: route.page === 'category' && route.slug === 'books',
    },
    {
      label: 'Admin Dashboard',
      action: () => navigate({ page: 'admin' }),
      active: route.page === 'admin',
    },
  ];

  return (
    <>
      <header className="md:sticky md:top-0 z-40 shadow-md">
        {/* Main Dark Navy Header */}
        <div className="bg-[#131921] text-white">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap lg:flex-nowrap items-center gap-3 lg:gap-4">
            {/* Logo + Mobile Menu */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCategoryMenuOpen(true)}
                className="lg:hidden p-2 rounded hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Open categories menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'home' })}
                className="flex items-baseline gap-1 px-2 py-1 rounded hover:outline hover:outline-1 hover:outline-white/40 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                  Prince<span className="text-amber-400">Mart</span>
                </span>
              </button>
            </div>

            {/* Deliver to Location Selector */}
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:outline hover:outline-1 hover:outline-white/40 text-left transition-all cursor-pointer shrink-0"
            >
              <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
              <div className="leading-tight">
                <span className="block text-[11px] text-slate-300 whitespace-nowrap">
                  Deliver to {user.isSignedIn ? user.name.split(' ')[0] : 'you'}
                </span>
                <span className="block text-xs font-semibold text-white whitespace-nowrap">
                  {deliveryLocation.city} {deliveryLocation.postalCode}
                </span>
              </div>
            </button>

            {/* Large Search Bar */}
            <div
              ref={searchBoxRef}
              className="relative order-last lg:order-none w-full lg:flex-1"
            >
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-stretch h-10 rounded-md overflow-hidden bg-white ring-2 ring-transparent focus-within:ring-amber-400 transition-shadow"
              >
                {/* Category Dropdown */}
                <div className="relative hidden sm:flex items-center bg-slate-100 border-r border-slate-200 text-slate-700 hover:bg-slate-200 transition-colors shrink-0">
                  <select
                    aria-label="Search category"
                    value={searchCat}
                    onChange={(e) => setSearchCat(e.target.value as CategorySlug | 'all')}
                    className="appearance-none bg-transparent pl-3 pr-7 py-2 text-xs font-medium text-slate-700 focus:outline-none cursor-pointer max-w-[140px] truncate"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2 pointer-events-none" />
                </div>

                {/* Search Input */}
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Search PrinceMart for electronics, fashion, watches, home..."
                  className="flex-1 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
                />

                {/* Search Submit Button */}
                <button
                  type="submit"
                  aria-label="Search"
                  className="px-4 bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Search className="w-5 h-5" />
                </button>
              </form>

              {/* Autocomplete Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-11 bg-white text-slate-900 rounded-md shadow-xl border border-slate-200 overflow-hidden z-50">
                  {suggestions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setShowSuggestions(false);
                        navigate({ page: 'product', id: p.id });
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3 border-b border-slate-100 last:border-none cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{p.title}</p>
                        <p className="text-xs text-slate-500">
                          {p.brand} · in {categories.find((c) => c.slug === p.category)?.name}
                        </p>
                      </div>
                      <span className="text-sm font-semibold tabular-nums text-slate-900 shrink-0">
                        {formatINR(p.price)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Utility Controls */}
            <div className="ml-auto flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Account / Sign In */}
              <button
                type="button"
                onClick={() => navigate({ page: 'account' })}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:outline hover:outline-1 hover:outline-white/40 text-left transition-all cursor-pointer shrink-0"
              >
                <User className="w-4 h-4 text-slate-300 sm:hidden" />
                <div className="hidden sm:block leading-tight">
                  <span className="block text-[11px] text-slate-300 whitespace-nowrap">
                    {user.isSignedIn ? `Hello, ${user.name.split(' ')[0]}` : 'Hello, Sign in'}
                  </span>
                  <span className="block text-xs font-semibold text-white whitespace-nowrap">
                    My Account
                  </span>
                </div>
              </button>

              {/* Returns & Orders */}
              <button
                type="button"
                onClick={() => navigate({ page: 'orders' })}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:outline hover:outline-1 hover:outline-white/40 text-left transition-all cursor-pointer shrink-0"
                aria-label="Returns and Orders"
              >
                <Package className="w-4 h-4 text-slate-300 sm:hidden" />
                <div className="hidden sm:block leading-tight">
                  <span className="block text-[11px] text-slate-300 whitespace-nowrap">Returns</span>
                  <span className="block text-xs font-semibold text-white whitespace-nowrap">
                    &amp; Orders
                  </span>
                </div>
              </button>

              {/* Wishlist */}
              <button
                type="button"
                onClick={() => navigate({ page: 'wishlist' })}
                className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:outline hover:outline-1 hover:outline-white/40 transition-all cursor-pointer shrink-0"
                aria-label="Wishlist"
              >
                <Heart className="w-5 h-5 text-slate-200" />
                {wishlist.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-amber-400 text-slate-900 text-[10px] font-bold tabular-nums flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
              </button>

              {/* Shopping Cart */}
              <button
                type="button"
                onClick={() => setCartDrawerOpen(true)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:outline hover:outline-1 hover:outline-white/40 transition-all cursor-pointer shrink-0"
                aria-label="Open Shopping Cart"
              >
                <div className="relative">
                  <ShoppingCart className="w-6 h-6 text-white" />
                  <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold tabular-nums flex items-center justify-center">
                    {cartCount}
                  </span>
                </div>
                <span className="hidden md:inline text-xs font-semibold text-white whitespace-nowrap mt-2">
                  Cart
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Bar */}
        <nav
          aria-label="Store categories and links"
          className="bg-[#232F3E] text-white border-t border-white/10"
        >
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 flex items-center gap-1 overflow-x-auto no-scrollbar py-1.5">
            <button
              type="button"
              onClick={() => setCategoryMenuOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
              <span>All Categories</span>
            </button>

            <span className="h-4 w-px bg-white/20 mx-1 shrink-0" aria-hidden="true" />

            {navShortcuts.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  item.active
                    ? 'bg-white/15 text-amber-300 font-semibold'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      {/* Slide-out All Categories Mega-Drawer */}
      {isCategoryMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setCategoryMenuOpen(false)}
          />
          <aside className="relative w-full max-w-xs sm:max-w-sm bg-white text-slate-900 h-full shadow-2xl flex flex-col z-10">
            <div className="bg-[#131921] text-white px-5 py-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setCategoryMenuOpen(false);
                  navigate({ page: 'account' });
                }}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center font-bold text-sm">
                  {user.isSignedIn ? user.name[0]?.toUpperCase() : <User className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-sm font-bold">
                    {user.isSignedIn ? `Hello, ${user.name}` : 'Hello, Sign in'}
                  </p>
                  <p className="text-xs text-slate-300">Manage account &amp; orders</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setCategoryMenuOpen(false)}
                className="p-1.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close categories drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              <div className="py-3">
                <p className="px-5 pb-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Shop By Department
                </p>
                {categories.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => navigate({ page: 'category', slug: cat.slug })}
                    className="w-full px-5 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 hover:text-amber-700 flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>{cat.name}</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                ))}
              </div>

              <div className="py-3">
                <p className="px-5 pb-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Programs &amp; Help
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'deals' })}
                  className="w-full px-5 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                >
                  <span>Today&apos;s Deals</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'wishlist' })}
                  className="w-full px-5 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                >
                  <span>Saved Wishlist ({wishlist.length})</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'orders' })}
                  className="w-full px-5 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                >
                  <span>Returns &amp; Orders</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'customer-service' })}
                  className="w-full px-5 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                >
                  <span>Customer Service</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'admin' })}
                  className="w-full px-5 py-2.5 text-left text-sm font-semibold text-emerald-700 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                >
                  <span>Admin Dashboard (WhatsApp)</span>
                  <ChevronRight className="w-4 h-4 text-emerald-600" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
