import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import List, Optional, Tuple

DB_PATH = os.path.join(os.path.dirname(__file__), "farmers_made.db")

SEED_PRODUCTS = [
    {
        "product_id": "premium-red",
        "product_name": "Premium Red Tomatoes",
        "variety": "Hybrid Vine-Ripened",
        "description": "Firm, glossy, high-brix red tomatoes harvested at peak ripeness for salads and everyday cooking.",
        "price_per_kg": 40.0,
        "average_tomato_mass_g": 120.0,
        "availability": 240,
        "product_image": "/assets/market-trays.jpg",
        "color_hex": "#c92a1d",
        "highlight_hex": "#eb5747",
        "active": 1,
    },
    {
        "product_id": "farm-fresh",
        "product_name": "Farm Fresh Tomatoes",
        "variety": "Field Roma Plum",
        "description": "Classic meaty plum tomatoes grown in open sunlight, ideal for rich curries, purees, and roasting.",
        "price_per_kg": 30.0,
        "average_tomato_mass_g": 105.0,
        "availability": 300,
        "product_image": "/assets/crate-reference.jpg",
        "color_hex": "#b82418",
        "highlight_hex": "#df4938",
        "active": 1,
    },
    {
        "product_id": "organic",
        "product_name": "Organic Tomatoes",
        "variety": "Certified Heirloom",
        "description": "Zero-pesticide, compost-nourished heirloom tomatoes with deep aroma and balanced sweetness.",
        "price_per_kg": 50.0,
        "average_tomato_mass_g": 135.0,
        "availability": 180,
        "product_image": "/assets/lorry-pouring.jpg",
        "color_hex": "#a81d15",
        "highlight_hex": "#d94134",
        "active": 1,
    },
    {
        "product_id": "country",
        "product_name": "Country Tomatoes",
        "variety": "Desi / Local Tangy",
        "description": "Traditional ribbed country tomatoes prized for their bright tangy flavour and juicy pulp.",
        "price_per_kg": 35.0,
        "average_tomato_mass_g": 95.0,
        "availability": 260,
        "product_image": "/assets/lorry-moving.jpg",
        "color_hex": "#d43b24",
        "highlight_hex": "#f26b4e",
        "active": 1,
    },
]

SEED_DISCOUNTS = [
    {
        "discount_id": "disc-1-2",
        "rule_name": "Standard Farm Pick (1–2 kg)",
        "min_weight_kg": 1.0,
        "max_weight_kg": 2.0,
        "discount_percentage": 0.0,
        "active": 1,
    },
    {
        "discount_id": "disc-2-5",
        "rule_name": "5% Harvest Saver (2–5 kg)",
        "min_weight_kg": 2.0,
        "max_weight_kg": 5.0,
        "discount_percentage": 5.0,
        "active": 1,
    },
    {
        "discount_id": "disc-5-10",
        "rule_name": "10% Crate Saver (5–10 kg)",
        "min_weight_kg": 5.0,
        "max_weight_kg": 10.0,
        "discount_percentage": 10.0,
        "active": 1,
    },
    {
        "discount_id": "disc-10-plus",
        "rule_name": "15% Farm Wholesale (10+ kg)",
        "min_weight_kg": 10.0,
        "max_weight_kg": None,
        "discount_percentage": 15.0,
        "active": 1,
    },
]


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS products (
            product_id TEXT PRIMARY KEY,
            product_name TEXT NOT NULL,
            variety TEXT NOT NULL,
            description TEXT NOT NULL,
            price_per_kg REAL NOT NULL,
            average_tomato_mass_g REAL NOT NULL,
            availability INTEGER NOT NULL,
            product_image TEXT NOT NULL,
            color_hex TEXT NOT NULL,
            highlight_hex TEXT NOT NULL,
            active INTEGER NOT NULL DEFAULT 1
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS discounts (
            discount_id TEXT PRIMARY KEY,
            rule_name TEXT NOT NULL,
            min_weight_kg REAL NOT NULL,
            max_weight_kg REAL,
            discount_percentage REAL NOT NULL,
            active INTEGER NOT NULL DEFAULT 1
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS customers (
            customer_id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT NOT NULL,
            address TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS orders (
            order_id TEXT PRIMARY KEY,
            customer_id TEXT NOT NULL,
            customer_name TEXT NOT NULL,
            product_breakdown TEXT NOT NULL,
            total_weight_kg REAL NOT NULL,
            total_quantity INTEGER NOT NULL,
            subtotal REAL NOT NULL,
            discount REAL NOT NULL,
            discount_rule_name TEXT,
            final_amount REAL NOT NULL,
            delivery_method TEXT NOT NULL,
            payment_method TEXT NOT NULL,
            basket_size TEXT NOT NULL,
            order_status TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )

    for p in SEED_PRODUCTS:
        cur.execute(
            """
            INSERT OR IGNORE INTO products (
                product_id, product_name, variety, description, price_per_kg,
                average_tomato_mass_g, availability, product_image,
                color_hex, highlight_hex, active
            ) VALUES (
                :product_id, :product_name, :variety, :description, :price_per_kg,
                :average_tomato_mass_g, :availability, :product_image,
                :color_hex, :highlight_hex, :active
            )
            """,
            p,
        )

    for d in SEED_DISCOUNTS:
        cur.execute(
            """
            INSERT OR IGNORE INTO discounts (
                discount_id, rule_name, min_weight_kg, max_weight_kg,
                discount_percentage, active
            ) VALUES (
                :discount_id, :rule_name, :min_weight_kg, :max_weight_kg,
                :discount_percentage, :active
            )
            """,
            d,
        )

    conn.commit()
    conn.close()


def fetch_products() -> List[dict]:
    conn = get_conn()
    rows = conn.execute("SELECT * FROM products WHERE active = 1").fetchall()
    conn.close()
    return [dict(r, active=bool(r["active"])) for r in rows]


def fetch_product(product_id: str) -> Optional[dict]:
    conn = get_conn()
    row = conn.execute(
        "SELECT * FROM products WHERE product_id = ? AND active = 1", (product_id,)
    ).fetchone()
    conn.close()
    return dict(row, active=bool(row["active"])) if row else None


def fetch_discounts() -> List[dict]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM discounts WHERE active = 1 ORDER BY min_weight_kg ASC"
    ).fetchall()
    conn.close()
    return [dict(r, active=bool(r["active"])) for r in rows]


def upsert_customer(name: str, phone: str, email: str, address: str) -> str:
    conn = get_conn()
    existing = conn.execute(
        "SELECT customer_id FROM customers WHERE email = ?", (email,)
    ).fetchone()
    if existing:
        cid = existing["customer_id"]
        conn.execute(
            "UPDATE customers SET name = ?, phone = ?, address = ? WHERE customer_id = ?",
            (name, phone, address, cid),
        )
    else:
        cid = f"cust-{uuid.uuid4().hex[:8]}"
        conn.execute(
            "INSERT INTO customers (customer_id, name, phone, email, address) VALUES (?, ?, ?, ?, ?)",
            (cid, name, phone, email, address),
        )
    conn.commit()
    conn.close()
    return cid


def create_order_record(
    customer_id: str,
    customer_name: str,
    breakdown: List[dict],
    total_weight_kg: float,
    total_quantity: int,
    subtotal: float,
    discount: float,
    discount_rule_name: Optional[str],
    final_amount: float,
    delivery_method: str,
    payment_method: str,
    basket_size: str,
) -> dict:
    order_id = f"FM-{uuid.uuid4().hex[:8].upper()}"
    created_at = datetime.now(timezone.utc).isoformat()
    status = "CONFIRMED_COD" if payment_method == "cod" else "CONFIRMED_UPI"

    conn = get_conn()
    conn.execute(
        """
        INSERT INTO orders (
            order_id, customer_id, customer_name, product_breakdown,
            total_weight_kg, total_quantity, subtotal, discount,
            discount_rule_name, final_amount, delivery_method,
            payment_method, basket_size, order_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            order_id,
            customer_id,
            customer_name,
            json.dumps(breakdown),
            total_weight_kg,
            total_quantity,
            subtotal,
            discount,
            discount_rule_name,
            final_amount,
            delivery_method,
            payment_method,
            basket_size,
            status,
            created_at,
        ),
    )
    conn.commit()
    conn.close()

    return {
        "order_id": order_id,
        "customer_id": customer_id,
        "customer_name": customer_name,
        "product_breakdown": breakdown,
        "total_weight_kg": total_weight_kg,
        "total_quantity": total_quantity,
        "subtotal": subtotal,
        "discount": discount,
        "discount_rule_name": discount_rule_name,
        "final_amount": final_amount,
        "delivery_method": delivery_method,
        "payment_method": payment_method,
        "basket_size": basket_size,
        "order_status": status,
        "created_at": created_at,
    }


def fetch_order(order_id: str) -> Optional[dict]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM orders WHERE order_id = ?", (order_id,)).fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    d["product_breakdown"] = json.loads(d["product_breakdown"])
    return d


def fetch_orders_by_customer(customer_id: str) -> List[dict]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC",
        (customer_id,),
    ).fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        d["product_breakdown"] = json.loads(d["product_breakdown"])
        result.append(d)
    return result
