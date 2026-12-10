import { create } from 'zustand';
import {
  calculatePricingApi,
  fetchDiscountsApi,
  fetchProductsApi,
} from '../api/marketApi';
import type {
  BasketSizeId,
  BasketSizeSpec,
  CollectedTomato,
  DiscountRule,
  MarketStage,
  OrderResponse,
  PricingResponse,
  Product,
} from '../types/market';

export const BASKET_SIZES: Record<BasketSizeId, BasketSizeSpec> = {
  small: {
    id: 'small',
    label: 'Small Basket (1.8 kg)',
    maxCount: 16,
    maxWeightKg: 1.8,
    width: 0.78,
    depth: 0.72,
    height: 0.44,
  },
  medium: {
    id: 'medium',
    label: 'Medium Basket (3.8 kg)',
    maxCount: 32,
    maxWeightKg: 3.8,
    width: 0.98,
    depth: 0.88,
    height: 0.54,
  },
  large: {
    id: 'large',
    label: 'Large Farm Basket (7.5 kg)',
    maxCount: 62,
    maxWeightKg: 7.5,
    width: 1.18,
    depth: 1.02,
    height: 0.62,
  },
};

export const TRAY_POSITIONS_X = [-3.0, -1.0, 1.0, 3.0];

interface MarketState {
  products: Product[];
  discounts: DiscountRule[];
  isLoadingData: boolean;
  selectedProductId: string | null;
  hoveredProductId: string | null;
  stage: MarketStage;
  basketSize: BasketSizeId;
  basketX: number;
  lidOpen: number; // 0..1
  collectedTomatoes: CollectedTomato[];
  pricing: PricingResponse | null;
  lastOrder: OrderResponse | null;
  paperTagAttached: boolean;
  isPouringBack: boolean;

  loadInitialData: () => Promise<void>;
  setHoveredProductId: (id: string | null) => void;
  selectProduct: (id: string) => void;
  setStage: (stage: MarketStage) => void;
  setBasketSize: (size: BasketSizeId) => void;
  setBasketX: (x: number) => void;
  setLidOpen: (open: number) => void;
  setIsPouringBack: (pouringBack: boolean) => void;
  addTomatoToBasket: (tomato: CollectedTomato) => void;
  removeTomatoFromBasket: (tomatoId: string) => void;
  removeLastTomato: () => void;
  clearBasket: () => void;
  attachPaperTag: () => void;
  setLastOrder: (order: OrderResponse | null) => void;
  recalculatePricing: () => Promise<void>;
}

function computeLocalPricing(
  tomatoes: CollectedTomato[],
  products: Product[],
  discounts: DiscountRule[]
): PricingResponse {
  const byProduct = new Map<string, { quantity: number; weight_kg: number }>();
  for (const t of tomatoes) {
    const cur = byProduct.get(t.productId) || { quantity: 0, weight_kg: 0 };
    cur.quantity += 1;
    cur.weight_kg += t.massKg;
    byProduct.set(t.productId, cur);
  }

  let totalWeight = 0;
  let totalQty = 0;
  let subtotal = 0;
  const breakdown: PricingResponse['breakdown'] = [];

  for (const [pid, agg] of byProduct.entries()) {
    const prod = products.find((p) => p.product_id === pid);
    if (!prod) continue;
    const w = Math.round(agg.weight_kg * 1000) / 1000;
    const sub = Math.round(w * prod.price_per_kg * 100) / 100;
    totalWeight += w;
    totalQty += agg.quantity;
    subtotal += sub;
    breakdown.push({
      product_id: pid,
      product_name: prod.product_name,
      quantity: agg.quantity,
      weight_kg: w,
      price_per_kg: prod.price_per_kg,
      subtotal: sub,
    });
  }

  totalWeight = Math.round(totalWeight * 1000) / 1000;
  subtotal = Math.round(subtotal * 100) / 100;

  let matched: DiscountRule | null = null;
  for (const rule of discounts) {
    if (
      rule.active &&
      totalWeight >= rule.min_weight_kg &&
      (rule.max_weight_kg === null || totalWeight < rule.max_weight_kg)
    ) {
      matched = rule;
    }
  }

  const pct = matched ? matched.discount_percentage : 0;
  const discAmt = Math.round(subtotal * (pct / 100) * 100) / 100;
  const finalAmt = Math.round(Math.max(0, subtotal - discAmt) * 100) / 100;

  return {
    total_weight_kg: totalWeight,
    total_quantity: totalQty,
    subtotal,
    discount_rule_name: matched ? matched.rule_name : null,
    discount_percentage: pct,
    discount_amount: discAmt,
    final_amount: finalAmt,
    savings_message:
      discAmt > 0
        ? `You saved ₹${discAmt.toFixed(2)} with Farmers Made!`
        : 'Pour 2.0+ kg to unlock 5% Farmers Made harvest discount!',
    breakdown,
  };
}

export const useMarketStore = create<MarketState>((set, get) => ({
  products: [],
  discounts: [],
  isLoadingData: false,
  selectedProductId: 'premium-red',
  hoveredProductId: null,
  stage: 'sorting',
  basketSize: 'medium',
  basketX: TRAY_POSITIONS_X[0],
  lidOpen: 0,
  collectedTomatoes: [],
  pricing: null,
  lastOrder: null,
  paperTagAttached: false,
  isPouringBack: false,

  loadInitialData: async () => {
    set({ isLoadingData: true });
    try {
      const [products, discounts] = await Promise.all([
        fetchProductsApi(),
        fetchDiscountsApi(),
      ]);
      const initialPricing = computeLocalPricing([], products, discounts);
      set({
        products,
        discounts,
        selectedProductId: products[0]?.product_id || 'premium-red',
        pricing: initialPricing,
        isLoadingData: false,
      });
    } catch {
      set({ isLoadingData: false });
    }
  },

  setHoveredProductId: (id) => set({ hoveredProductId: id }),

  selectProduct: (id) => {
    set({ selectedProductId: id, lidOpen: 0, stage: 'pouring' });
  },

  setStage: (stage) => {
    set({
      stage,
      lidOpen: 0,
      paperTagAttached: stage === 'packaging' || stage === 'checkout',
    });
  },

  setBasketSize: (size) => set({ basketSize: size }),

  setBasketX: (x) => set({ basketX: Math.max(-3.6, Math.min(3.6, x)) }),

  setLidOpen: (open) =>
    set((state) => ({
      lidOpen: Math.max(0, Math.min(1, open)),
      stage: open > 0.06 && state.stage === 'sorting' ? 'pouring' : state.stage,
    })),

  setIsPouringBack: (pouringBack) => set({ isPouringBack: pouringBack }),

  addTomatoToBasket: (tomato) => {
    const { collectedTomatoes, basketSize, products, discounts } = get();
    if (collectedTomatoes.some((t) => t.id === tomato.id)) return;
    const spec = BASKET_SIZES[basketSize];
    if (collectedTomatoes.length >= spec.maxCount) return;

    const next = [...collectedTomatoes, tomato];
    const local = computeLocalPricing(next, products, discounts);
    set({ collectedTomatoes: next, pricing: local });
    get().recalculatePricing();
  },

  removeTomatoFromBasket: (tomatoId) => {
    const { collectedTomatoes, products, discounts } = get();
    const next = collectedTomatoes.filter((t) => t.id !== tomatoId);
    const local = computeLocalPricing(next, products, discounts);
    set({ collectedTomatoes: next, pricing: local });
    get().recalculatePricing();
  },

  removeLastTomato: () => {
    const { collectedTomatoes, products, discounts } = get();
    if (collectedTomatoes.length === 0) return;
    const next = collectedTomatoes.slice(0, -1);
    const local = computeLocalPricing(next, products, discounts);
    set({ collectedTomatoes: next, pricing: local });
    get().recalculatePricing();
  },

  clearBasket: () => {
    const { products, discounts } = get();
    set({
      collectedTomatoes: [],
      lidOpen: 0,
      paperTagAttached: false,
      pricing: computeLocalPricing([], products, discounts),
    });
  },

  attachPaperTag: () => set({ paperTagAttached: true, stage: 'packaging' }),

  setLastOrder: (order) => set({ lastOrder: order }),

  recalculatePricing: async () => {
    const { collectedTomatoes, products } = get();
    const byProduct = new Map<string, { quantity: number; weight_kg: number }>();
    for (const t of collectedTomatoes) {
      const cur = byProduct.get(t.productId) || { quantity: 0, weight_kg: 0 };
      cur.quantity += 1;
      cur.weight_kg += t.massKg;
      byProduct.set(t.productId, cur);
    }
    const items = Array.from(byProduct.entries()).map(([product_id, v]) => ({
      product_id,
      quantity: v.quantity,
      weight_kg: Math.round(v.weight_kg * 1000) / 1000,
    }));
    if (items.length === 0 || products.length === 0) return;
    try {
      const validated = await calculatePricingApi(items);
      set({ pricing: validated });
    } catch {
      // Keep local preview if backend is temporarily unreachable
    }
  },
}));
