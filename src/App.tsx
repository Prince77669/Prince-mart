import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { CategoryPage } from './components/CategoryPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { CartDrawer } from './components/CartDrawer';
import { CartPage } from './components/CartPage';
import { CheckoutPage } from './components/CheckoutPage';
import { OrdersPage } from './components/OrdersPage';
import {
  AccountPage,
  CustomerServicePage,
  Footer,
  InfoPolicyPage,
  LocationModal,
  ToastContainer,
  WishlistPage,
} from './components/AccountAndUtilityPages';
import { AdminDashboardPage } from './components/AdminDashboardPage';

const StorefrontRouter: React.FC = () => {
  const { route } = useStore();

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'category':
        return <CategoryPage mode="category" slug={route.slug} />;
      case 'deals':
        return <CategoryPage mode="deals" />;
      case 'search':
        return (
          <CategoryPage
            mode="search"
            searchQuery={route.query}
            searchCategory={route.category}
          />
        );
      case 'product':
        return <ProductDetailPage productId={route.id} />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutPage buyNowItem={route.buyNowItem} orderId={route.orderId} />;
      case 'orders':
        return <OrdersPage />;
      case 'wishlist':
        return <WishlistPage />;
      case 'account':
        return <AccountPage />;
      case 'customer-service':
        return <CustomerServicePage />;
      case 'admin':
        return <AdminDashboardPage />;
      case 'info':
        return <InfoPolicyPage topic={route.topic} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f5f8] text-slate-900">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <CartDrawer />
      <LocationModal />
      <ToastContainer />
    </div>
  );
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected application error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f3f5f8] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-lg border border-slate-200 p-6 text-center space-y-3 shadow-xs">
            <h1 className="text-lg font-bold text-slate-900">Something went wrong</h1>
            <p className="text-xs text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.hash = '#home';
              }}
              className="px-4 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold text-xs cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <StoreProvider>
        <StorefrontRouter />
      </StoreProvider>
    </AppErrorBoundary>
  );
}
