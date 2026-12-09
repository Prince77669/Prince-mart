import { OrderItem } from '../types/store';

export const FREE_DELIVERY_THRESHOLD_INR = 999;
export const STANDARD_DELIVERY_FEE_INR = 99;

/**
 * Converts base catalog pricing to clean whole-rupee INR values.
 */
export function toINR(basePrice: number): number {
  return Math.round(basePrice * 80);
}

/**
 * Formats an INR amount cleanly with Indian numbering and ₹ symbol.
 */
export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/**
 * Strips formatting characters so WhatsApp Click-to-Chat URLs receive digits only.
 */
export function sanitizeWhatsAppNumber(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

/**
 * Generates the standardized pre-filled WhatsApp order message.
 */
export function buildWhatsAppOrderMessage(params: {
  orderNumber?: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  state?: string;
  pinCode: string;
  items: OrderItem[];
  subtotal?: number;
  discountAmount?: number;
  deliveryCharge?: number;
  totalAmount: number;
  defaultOrderMessage?: string;
}): string {
  const fullAddress = [
    params.deliveryAddress.trim(),
    params.city.trim(),
    params.state?.trim(),
  ]
    .filter(Boolean)
    .join(', ') + (params.pinCode.trim() ? ` - ${params.pinCode.trim()}` : '');

  const isSingle = params.items.length === 1;
  const itemBlocks = params.items
    .map((item, idx) => {
      const label =
        item.variantLabel && item.variantLabel !== 'Standard'
          ? `${item.title} (${item.variantLabel})`
          : item.title;
      const productPrefix = isSingle ? 'Product' : `Product ${idx + 1}`;
      return `${productPrefix}: ${label}\nQuantity: ${item.quantity}\nPrice: ${formatINR(item.price)}`;
    })
    .join('\n\n');

  const lines = [
    'NEW ORDER!',
    '',
    `Order ID: ${params.orderNumber || 'Generated on confirm'}`,
    '',
    `Customer Name: ${params.customerName.trim()}`,
    `Mobile: ${params.customerPhone.trim()}`,
    `Address: ${fullAddress}`,
    '',
    itemBlocks,
    '',
  ];

  if (!isSingle && params.subtotal !== undefined) {
    lines.push(`Subtotal: ${formatINR(params.subtotal)}`);
  }
  if ((params.discountAmount ?? 0) > 0) {
    lines.push(`Discount: -${formatINR(params.discountAmount!)}`);
  }
  if ((params.deliveryCharge ?? 0) > 0) {
    lines.push(`Delivery Charges: ${formatINR(params.deliveryCharge!)}`);
  }

  lines.push(`Total Amount: ${formatINR(params.totalAmount)}`);
  lines.push('');
  lines.push('Order Status: Pending Confirmation.');

  return lines.join('\n');
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = sanitizeWhatsAppNumber(phoneNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
