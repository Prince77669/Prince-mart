import React, { useState } from 'react';
import {
  Package,
  RotateCcw,
  Truck,
  CheckCircle2,
  X,
  Clock,
  MessageCircle,
  ExternalLink,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order, OrderStatus } from '../types/store';
import { buildWhatsAppUrl, formatINR } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

export const OrdersPage: React.FC = () => {
  const {
    orders,
    productMap,
    addToCart,
    navigate,
    requestOrderReturn,
    markOrderWhatsAppSent,
    whatsappSettings,
  } = useStore();
  const [returningOrder, setReturningOrder] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState('Item no longer needed');

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returningOrder) return;
    await requestOrderReturn(returningOrder.id, returnReason);
    setReturningOrder(null);
  };

  const statusSteps: OrderStatus[] = [
    'Pending Confirmation',
    'Confirmed',
    'Processing',
    'Shipped',
    'Out for Delivery',
    'Delivered',
  ];

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Returns &amp; Orders</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track WhatsApp order requests, check confirmation status, or request a return.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ page: 'admin' })}
            className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer"
          >
            Admin Order Desk
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="px-4 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-xs font-bold text-slate-900 cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-base font-bold text-slate-900">No orders placed yet</p>
          <p className="text-sm text-slate-600 mt-1">
            When you confirm an order via WhatsApp, tracking details will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const currentStepIdx =
              order.status === 'Cancelled'
                ? -1
                : Math.max(0, statusSteps.indexOf(order.status));

            const waUrl = order.whatsappMessage
              ? buildWhatsAppUrl(whatsappSettings.whatsappNumber, order.whatsappMessage)
              : '';

            return (
              <article
                key={order.id}
                className="bg-white rounded-lg border border-slate-200 overflow-hidden"
              >
                {/* Order Header */}
                <div className="bg-slate-100 px-5 py-3.5 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500 uppercase font-semibold">Order Placed</p>
                    <p className="text-slate-900 font-medium mt-0.5">{order.placedAt}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase font-semibold">Total</p>
                    <p className="text-slate-900 font-bold tabular-nums mt-0.5">
                      {formatINR(order.total)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase font-semibold">Deliver To</p>
                    <p className="text-slate-900 font-medium mt-0.5 truncate">
                      {order.shippingAddress.fullName} · {order.shippingAddress.city}
                      {order.shippingAddress.state ? `, ${order.shippingAddress.state}` : ''}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{order.paymentMethod}</p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-slate-500 uppercase font-semibold">Order #</p>
                    <p className="text-slate-900 font-mono-num font-semibold mt-0.5">{order.id}</p>
                  </div>
                </div>

                {/* Status & Timeline */}
                <div className="px-5 py-4 border-b border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {order.status === 'Cancelled' ? (
                        <XCircle className="w-4 h-4 text-rose-600" />
                      ) : order.status === 'Pending Confirmation' ? (
                        <Clock className="w-4 h-4 text-amber-600" />
                      ) : order.status === 'Delivered' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Truck className="w-4 h-4 text-sky-700" />
                      )}
                      <span className="text-sm font-bold text-slate-900">
                        {order.status} — {order.deliveryEstimate}
                      </span>
                    </div>

                    <div className="text-xs">
                      {order.whatsappConfirmedSent ? (
                        <span className="font-semibold text-emerald-700">
                          Order request sent to WhatsApp
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-700">
                          WhatsApp message still needs to be sent
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action notice if customer opened WhatsApp but hasn't confirmed sending yet */}
                  {!order.whatsappConfirmedSent && waUrl && order.status === 'Pending Confirmation' && (
                    <div className="p-3 rounded-md bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700">
                        Haven&apos;t sent the WhatsApp message yet? Open WhatsApp and tap Send.
                      </span>
                      <div className="flex items-center gap-2">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded bg-[#15803D] text-white font-bold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Open WhatsApp</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => markOrderWhatsAppSent(order.id)}
                          className="px-3 py-1.5 rounded border border-slate-300 bg-white font-semibold text-slate-800 cursor-pointer"
                        >
                          I Sent It
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 6-Stage Progress Steps */}
                  {order.status !== 'Cancelled' && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-1">
                      {statusSteps.map((step, idx) => (
                        <div key={step} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              idx <= currentStepIdx ? 'bg-emerald-600' : 'bg-slate-200'
                            }`}
                          />
                          <p
                            className={`text-[10px] truncate ${
                              idx <= currentStepIdx
                                ? 'font-bold text-slate-900'
                                : 'text-slate-400'
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Items */}
                <div className="divide-y divide-slate-100 px-5">
                  {order.items.map((item) => {
                    const catalogProduct = productMap[item.productId];
                    return (
                      <div
                        key={`${item.productId}-${item.variantLabel}`}
                        className="py-4 flex flex-col sm:flex-row sm:items-center gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => navigate({ page: 'product', id: item.productId })}
                          className="w-20 h-16 rounded overflow-hidden border border-slate-200 shrink-0 cursor-pointer"
                        >
                          <ProductVisual
                            imageUrl={item.imageUrl}
                            visualType={item.visualType}
                            primaryColor={item.primaryColor}
                            secondaryColor={item.secondaryColor}
                            title={item.title}
                          />
                        </button>

                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'product', id: item.productId })}
                            className="text-left text-sm font-bold text-sky-700 hover:text-amber-700 hover:underline cursor-pointer"
                          >
                            {item.title}
                          </button>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.brand} · {item.variantLabel} · Qty {item.quantity}
                          </p>
                          <p className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                            {formatINR(item.price)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {catalogProduct && (
                            <button
                              type="button"
                              onClick={() => addToCart(catalogProduct, undefined, 1, true)}
                              className="px-3.5 py-1.5 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold cursor-pointer"
                            >
                              Buy it again
                            </button>
                          )}
                          {order.status !== 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => setReturningOrder(order)}
                              className="px-3.5 py-1.5 rounded-md border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Cancel / Return</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Return / Cancel Modal */}
      {returningOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setReturningOrder(null)}
          />
          <form
            onSubmit={handleConfirmReturn}
            className="relative z-10 w-full max-w-md bg-white rounded-lg shadow-2xl border border-slate-200 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Cancel or Return Order #{returningOrder.id}
              </h2>
              <button
                type="button"
                onClick={() => setReturningOrder(null)}
                className="p-1 rounded hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Select a reason below to submit your return or cancellation request.
            </p>
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="Item no longer needed">Item no longer needed</option>
              <option value="Wrong size or variant ordered">Wrong size or variant ordered</option>
              <option value="Arrived damaged or defective">Arrived damaged or defective</option>
              <option value="Better price found elsewhere">Better price found elsewhere</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReturningOrder(null)}
                className="px-4 py-2 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold cursor-pointer"
              >
                Confirm Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
