export type BasketSizeId = 'small' | 'medium' | 'large';

export interface BasketSizeSpec {
  id: BasketSizeId;
  label: string;
  maxCount: number;
  maxWeightKg: number;
  width: number;
  depth: number;
  height: number;
}

export interface Product {
  product_id: string;
  product_name: string;
  variety: string;
  description: string;
  price_per_kg: number;
  average_tomato_mass_g: number;
  availability: number;
  product_image: string;
  color_hex: string;
  highlight_hex: string;
  active: boolean;
}

export interface DiscountRule {
  discount_id: string;
  rule_name: string;
  min_weight_kg: number;
  max_weight_kg: number | null;
  discount_percentage: number;
  active: boolean;
}

export interface CollectedTomato {
  id: string;
  productId: string;
  massKg: number;
  colorHex: string;
  radius: number;
}

export interface ItemBreakdown {
  product_id: string;
  product_name: string;
  quantity: number;
  weight_kg: number;
  price_per_kg: number;
  subtotal: number;
}

export interface PricingResponse {
  total_weight_kg: number;
  total_quantity: number;
  subtotal: number;
  discount_rule_name: string | null;
  discount_percentage: number;
  discount_amount: number;
  final_amount: number;
  savings_message: string;
  breakdown: ItemBreakdown[];
}

export interface OrderResponse {
  order_id: string;
  customer_id: string;
  customer_name: string;
  product_breakdown: ItemBreakdown[];
  total_weight_kg: number;
  total_quantity: number;
  subtotal: number;
  discount: number;
  discount_rule_name: string | null;
  final_amount: number;
  delivery_method: string;
  payment_method: string;
  basket_size: string;
  order_status: string;
  created_at: string;
}

export type MarketStage = 'sorting' | 'pouring' | 'weighing' | 'packaging' | 'checkout';
