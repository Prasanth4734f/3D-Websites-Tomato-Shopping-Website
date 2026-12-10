from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class Product(BaseModel):
    product_id: str
    product_name: str
    variety: str
    description: str
    price_per_kg: float
    average_tomato_mass_g: float
    availability: int
    product_image: str
    color_hex: str
    highlight_hex: str
    active: bool = True


class DiscountRule(BaseModel):
    discount_id: str
    rule_name: str
    min_weight_kg: float
    max_weight_kg: Optional[float] = None
    discount_percentage: float
    active: bool = True


class BasketItemInput(BaseModel):
    product_id: str
    quantity: int = Field(ge=0)
    weight_kg: float = Field(ge=0.0)


class PricingRequest(BaseModel):
    items: List[BasketItemInput]


class ItemBreakdown(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    weight_kg: float
    price_per_kg: float
    subtotal: float


class PricingResponse(BaseModel):
    total_weight_kg: float
    total_quantity: int
    subtotal: float
    discount_rule_name: Optional[str] = None
    discount_percentage: float
    discount_amount: float
    final_amount: float
    savings_message: str
    breakdown: List[ItemBreakdown]


class CustomerInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=6, max_length=25)
    email: str = Field(min_length=5, max_length=120)
    address: str = Field(min_length=5, max_length=400)


class OrderCreateRequest(BaseModel):
    customer: CustomerInput
    items: List[BasketItemInput]
    delivery_method: Literal["delivery", "pickup"] = "delivery"
    payment_method: Literal["cod", "upi"] = "cod"
    basket_size: Literal["small", "medium", "large"] = "medium"


class OrderResponse(BaseModel):
    order_id: str
    customer_id: str
    customer_name: str
    product_breakdown: List[ItemBreakdown]
    total_weight_kg: float
    total_quantity: int
    subtotal: float
    discount: float
    discount_rule_name: Optional[str] = None
    final_amount: float
    delivery_method: str
    payment_method: str
    basket_size: str
    order_status: str
    created_at: str
