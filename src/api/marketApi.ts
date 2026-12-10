import type {
  BasketSizeId,
  DiscountRule,
  OrderResponse,
  PricingResponse,
  Product,
} from '../types/market';

export async function fetchProductsApi(): Promise<Product[]> {
  const res = await fetch('/api/products');
  if (!res.ok) throw new Error('Failed to load products');
  return res.json();
}

export async function fetchDiscountsApi(): Promise<DiscountRule[]> {
  const res = await fetch('/api/discounts');
  if (!res.ok) throw new Error('Failed to load discounts');
  return res.json();
}

export async function calculatePricingApi(
  items: { product_id: string; quantity: number; weight_kg: number }[]
): Promise<PricingResponse> {
  const res = await fetch('/api/pricing/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) throw new Error('Failed to calculate pricing');
  return res.json();
}

export async function createOrderApi(payload: {
  customer: {
    name: string;
    phone: string;
    email: string;
    address: string;
  };
  items: { product_id: string; quantity: number; weight_kg: number }[];
  delivery_method: 'delivery' | 'pickup';
  payment_method: 'cod' | 'upi';
  basket_size: BasketSizeId;
}): Promise<OrderResponse> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Order creation failed' }));
    const msg = Array.isArray(err.detail)
      ? err.detail.map((d: any) => `${d.loc?.slice(-1)[0] || 'field'}: ${d.msg}`).join(', ')
      : err.detail || 'Order creation failed';
    throw new Error(msg);
  }
  return res.json();
}
