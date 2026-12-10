from contextlib import asynccontextmanager
from typing import List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from database import (
    create_order_record,
    fetch_discounts,
    fetch_order,
    fetch_orders_by_customer,
    fetch_product,
    fetch_products,
    init_db,
    upsert_customer,
)
from models import (
    DiscountRule,
    OrderCreateRequest,
    OrderResponse,
    PricingRequest,
    PricingResponse,
    Product,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Farmers Made API",
    description="Backend pricing, discount validation, and order API for Farmers Made",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def compute_authoritative_pricing(req: PricingRequest) -> PricingResponse:
    products_map = {p["product_id"]: p for p in fetch_products()}
    discounts = fetch_discounts()

    total_weight_kg = 0.0
    total_quantity = 0
    subtotal = 0.0
    breakdown = []

    for item in req.items:
        if item.quantity <= 0 or item.weight_kg <= 0:
            continue
        product = products_map.get(item.product_id)
        if not product:
            raise HTTPException(
                status_code=400, detail=f"Unknown product_id: {item.product_id}"
            )
        line_sub = round(item.weight_kg * product["price_per_kg"], 2)
        total_weight_kg += item.weight_kg
        total_quantity += item.quantity
        subtotal += line_sub
        breakdown.append(
            {
                "product_id": product["product_id"],
                "product_name": product["product_name"],
                "quantity": item.quantity,
                "weight_kg": round(item.weight_kg, 3),
                "price_per_kg": product["price_per_kg"],
                "subtotal": line_sub,
            }
        )

    total_weight_kg = round(total_weight_kg, 3)
    subtotal = round(subtotal, 2)

    # Apply highest matching weight discount tier (never apply twice)
    matched_rule = None
    for rule in discounts:
        min_w = rule["min_weight_kg"]
        max_w = rule["max_weight_kg"]
        if total_weight_kg >= min_w and (max_w is None or total_weight_kg < max_w):
            matched_rule = rule

    discount_pct = matched_rule["discount_percentage"] if matched_rule else 0.0
    discount_amount = round(subtotal * (discount_pct / 100.0), 2)
    final_amount = round(max(0.0, subtotal - discount_amount), 2)
    rule_name = matched_rule["rule_name"] if matched_rule else None

    savings_msg = (
        f"You saved ₹{discount_amount:.2f} with Farmers Made!"
        if discount_amount > 0
        else "Pour 2.0+ kg to unlock 5% Farmers Made harvest discount!"
    )

    return PricingResponse(
        total_weight_kg=total_weight_kg,
        total_quantity=total_quantity,
        subtotal=subtotal,
        discount_rule_name=rule_name,
        discount_percentage=discount_pct,
        discount_amount=discount_amount,
        final_amount=final_amount,
        savings_message=savings_msg,
        breakdown=breakdown,
    )


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "farmers-made-api"}


@app.get("/api/products", response_model=List[Product])
def get_products():
    return fetch_products()


@app.get("/api/products/{product_id}", response_model=Product)
def get_product(product_id: str):
    product = fetch_product(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@app.get("/api/discounts", response_model=List[DiscountRule])
def get_discounts():
    return fetch_discounts()


@app.post("/api/pricing/calculate", response_model=PricingResponse)
def calculate_pricing(req: PricingRequest):
    return compute_authoritative_pricing(req)


@app.post("/api/orders", response_model=OrderResponse)
def create_order(req: OrderCreateRequest):
    pricing = compute_authoritative_pricing(PricingRequest(items=req.items))
    if pricing.total_quantity <= 0 or pricing.total_weight_kg <= 0:
        raise HTTPException(
            status_code=400, detail="Cannot create an order with an empty basket."
        )

    customer_id = upsert_customer(
        name=req.customer.name,
        phone=req.customer.phone,
        email=req.customer.email,
        address=req.customer.address,
    )

    order = create_order_record(
        customer_id=customer_id,
        customer_name=req.customer.name,
        breakdown=[b.model_dump() for b in pricing.breakdown],
        total_weight_kg=pricing.total_weight_kg,
        total_quantity=pricing.total_quantity,
        subtotal=pricing.subtotal,
        discount=pricing.discount_amount,
        discount_rule_name=pricing.discount_rule_name,
        final_amount=pricing.final_amount,
        delivery_method=req.delivery_method,
        payment_method=req.payment_method,
        basket_size=req.basket_size,
    )
    return order


@app.get("/api/orders/{order_id}", response_model=OrderResponse)
def get_order(order_id: str):
    order = fetch_order(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@app.get("/api/orders/customer/{customer_id}", response_model=List[OrderResponse])
def get_customer_orders(customer_id: str):
    return fetch_orders_by_customer(customer_id)
