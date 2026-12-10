import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  ShoppingBag,
  Truck,
  Store,
  QrCode,
  ShieldCheck,
  ArrowLeft,
  Smartphone,
} from 'lucide-react';
import { createOrderApi } from '../api/marketApi';
import { useMarketStore } from '../store/marketStore';

interface CheckoutDrawerProps {
  onClose: () => void;
}

export default function CheckoutDrawer({ onClose }: CheckoutDrawerProps) {
  const {
    collectedTomatoes,
    pricing,
    basketSize,
    lastOrder,
    setLastOrder,
    clearBasket,
    setStage,
  } = useMarketStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'delivery' | 'pickup'>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('cod');
  const [upiStep, setUpiStep] = useState<'form' | 'gateway'>('form');
  const [upiApp, setUpiApp] = useState<'GPay' | 'PhonePe' | 'Paytm' | 'BHIM'>('GPay');
  const [upiId, setUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const submitOrderToBackend = async () => {
    setErrorMsg(null);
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

    setSubmitting(true);
    try {
      const order = await createOrderApi({
        customer: { name, phone, email, address },
        items,
        delivery_method: deliveryMethod,
        payment_method: paymentMethod,
        basket_size: basketSize,
      });
      setLastOrder(order);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to create order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === 'upi') {
      setUpiStep('gateway');
      return;
    }
    await submitOrderToBackend();
  };

  const handleDone = () => {
    setLastOrder(null);
    setUpiStep('form');
    clearBasket();
    setStage('sorting');
    onClose();
  };

  const payable = (pricing?.final_amount ?? 0).toFixed(2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Farmers Made Final Checkout"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999999,
        background: 'rgba(22, 18, 13, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '18px',
      }}
    >
      <div
        style={{
          background: '#fffcf5',
          borderRadius: '22px',
          maxWidth: '560px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '24px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
          border: '1px solid rgba(100, 70, 40, 0.18)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#c92a1d', letterSpacing: '0.08em' }}>
              {upiStep === 'gateway' && !lastOrder
                ? 'FARMERS MADE · UPI PAYMENT GATEWAY'
                : 'FARMERS MADE · CHECKOUT COUNTER'}
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>
              {lastOrder
                ? 'Harvest Order Confirmed'
                : upiStep === 'gateway'
                  ? `Pay ₹${payable} via UPI`
                  : 'Take Your Farm Basket Home'}
            </h2>
          </div>
          <button
            type="button"
            onClick={lastOrder ? handleDone : onClose}
            style={{
              background: '#f2eadb',
              border: 'none',
              borderRadius: '50%',
              width: 34,
              height: 34,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {lastOrder ? (
          <div style={{ display: 'grid', gap: '14px' }}>
            <div style={{ textAlign: 'center', padding: '16px', background: '#edf7ef', borderRadius: '14px' }}>
              <CheckCircle2 size={44} color="#2c6b3b" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontWeight: 700, fontSize: '1.08rem', color: '#1e4d28' }}>
                Order {lastOrder.order_id} Verified &amp; Placed
              </div>
              <div style={{ fontSize: '0.84rem', color: '#3b5c42', marginTop: '4px' }}>
                Status: {lastOrder.order_status} · Basket: {lastOrder.basket_size.toUpperCase()}
              </div>
            </div>

            <div className="kraft-tag" style={{ borderRadius: '14px', padding: '14px 16px' }}>
              <div style={{ fontWeight: 700, marginBottom: '6px' }}>FARMERS MADE · PACKED LABEL</div>
              {lastOrder.product_breakdown.map((b) => (
                <div key={b.product_id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                  <span>{b.product_name} ({b.quantity} pcs, {b.weight_kg.toFixed(2)} kg)</span>
                  <span className="font-mono">₹{b.subtotal.toFixed(2)}</span>
                </div>
              ))}
              <div style={{ borderTop: '1px dashed rgba(80,50,20,0.35)', marginTop: '8px', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Final Paid ({lastOrder.payment_method.toUpperCase()})</span>
                <span className="font-mono">₹{lastOrder.final_amount.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDone}
              style={{
                padding: '12px',
                borderRadius: '12px',
                border: 'none',
                background: '#1d1a16',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Start Another Basket
            </button>
          </div>
        ) : upiStep === 'gateway' ? (
          <div style={{ display: 'grid', gap: '14px' }}>
            {/* UPI Merchant & Amount Banner */}
            <div
              style={{
                background: '#13281d',
                color: '#fff',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', color: '#8de8b8', fontWeight: 700 }}>
                  MERCHANT: FARMERS MADE
                </div>
                <div className="font-mono" style={{ fontSize: '0.86rem', opacity: 0.9 }}>
                  farmersmade@upi
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', opacity: 0.75 }}>Amount Due</div>
                <div className="font-mono" style={{ fontSize: '1.45rem', fontWeight: 700, color: '#41e894' }}>
                  ₹{payable}
                </div>
              </div>
            </div>

            {/* Simulated Scannable UPI QR & App Selector */}
            <div
              style={{
                background: '#f7f1e5',
                borderRadius: '16px',
                padding: '16px',
                border: '1px solid rgba(100,70,40,0.16)',
                display: 'grid',
                justifyItems: 'center',
                gap: '10px',
              }}
            >
              <div
                style={{
                  background: '#fff',
                  padding: '14px',
                  borderRadius: '14px',
                  border: '2px solid #1d1a16',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <QrCode size={116} color="#1d1a16" strokeWidth={1.6} />
              </div>
              <div style={{ fontSize: '0.78rem', color: '#5c5044', fontWeight: 600 }}>
                Scan with any UPI app or choose below
              </div>

              <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                {(['GPay', 'PhonePe', 'Paytm', 'BHIM'] as const).map((app) => (
                  <button
                    key={app}
                    type="button"
                    onClick={() => setUpiApp(app)}
                    style={{
                      flex: 1,
                      padding: '8px 6px',
                      borderRadius: '10px',
                      border: upiApp === app ? '2px solid #2c6b3b' : '1px solid #d2c3aa',
                      background: upiApp === app ? '#edf7ef' : '#fff',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    <Smartphone size={13} /> {app}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              placeholder={`Enter ${upiApp} UPI ID (e.g. name@okaxis)`}
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              style={{
                padding: '11px 12px',
                borderRadius: '10px',
                border: '1px solid #d2c3aa',
                fontSize: '0.88rem',
              }}
            />

            {errorMsg && (
              <div style={{ color: '#b91c1c', fontSize: '0.82rem', fontWeight: 600 }}>
                {errorMsg}
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setUpiStep('form')}
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid #cbbca3',
                  background: '#faf5eb',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={submitOrderToBackend}
                style={{
                  flex: 1,
                  padding: '13px',
                  borderRadius: '12px',
                  border: 'none',
                  background: '#2c6b3b',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: submitting ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <ShieldCheck size={18} />
                {submitting ? 'Verifying UPI Payment...' : `Verify & Pay ₹${payable}`}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} style={{ display: 'grid', gap: '14px' }}>
            {/* Basket Breakdown */}
            <div className="kraft-tag" style={{ borderRadius: '14px', padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.9rem', marginBottom: '8px' }}>
                <span>FARMERS MADE · {basketSize.toUpperCase()} BASKET</span>
                <span className="font-mono">{(pricing?.total_weight_kg ?? 0).toFixed(2)} kg</span>
              </div>
              {pricing?.breakdown.map((b) => (
                <div key={b.product_id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#47331d', marginBottom: '4px' }}>
                  <span>{b.product_name} ({b.quantity} pcs · ₹{b.price_per_kg}/kg)</span>
                  <span className="font-mono">₹{b.subtotal.toFixed(2)}</span>
                </div>
              ))}
              <div style={{ borderTop: '1px dashed rgba(80,50,20,0.3)', marginTop: '8px', paddingTop: '8px', fontSize: '0.84rem', display: 'grid', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#24582f', fontWeight: 600 }}>
                  <span>{pricing?.discount_rule_name || 'Harvest Discount'}</span>
                  <span className="font-mono">-₹{(pricing?.discount_amount ?? 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1rem' }}>
                  <span>Payable Total</span>
                  <span className="font-mono">₹{payable}</span>
                </div>
              </div>
            </div>

            {/* Delivery / Pickup Toggle */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setDeliveryMethod('delivery')}
                style={{
                  padding: '10px',
                  borderRadius: '10px',
                  border: deliveryMethod === 'delivery' ? '2px solid #3a6b42' : '1px solid #d4c6af',
                  background: deliveryMethod === 'delivery' ? '#edf7ef' : '#faf6ee',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Truck size={15} /> Home Delivery
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMethod('pickup')}
                style={{
                  padding: '10px',
                  borderRadius: '10px',
                  border: deliveryMethod === 'pickup' ? '2px solid #3a6b42' : '1px solid #d4c6af',
                  background: deliveryMethod === 'pickup' ? '#edf7ef' : '#faf6ee',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Store size={15} /> Farm Pickup
              </button>
            </div>

            {/* Customer Details */}
            <div style={{ display: 'grid', gap: '8px' }}>
              <input
                required
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #d2c3aa', fontSize: '0.88rem' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  required
                  placeholder="Phone Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #d2c3aa', fontSize: '0.88rem' }}
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #d2c3aa', fontSize: '0.88rem' }}
                />
              </div>
              <textarea
                required
                rows={2}
                placeholder={deliveryMethod === 'delivery' ? 'Delivery Address' : 'Pickup Notes / Preferred Slot'}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #d2c3aa', fontSize: '0.88rem', resize: 'vertical' }}
              />
            </div>

            {/* Payment Mode: Cash on Delivery or UPI Payments */}
            <div style={{ display: 'flex', gap: '8px', fontSize: '0.82rem' }}>
              <label style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 10px', borderRadius: '10px', border: paymentMethod === 'cod' ? '2px solid #3a6b42' : '1px solid #d2c3aa', background: paymentMethod === 'cod' ? '#edf7ef' : '#fff', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                />
                Cash on Delivery
              </label>
              <label style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 10px', borderRadius: '10px', border: paymentMethod === 'upi' ? '2px solid #3a6b42' : '1px solid #d2c3aa', background: paymentMethod === 'upi' ? '#edf7ef' : '#fff', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'upi'}
                  onChange={() => setPaymentMethod('upi')}
                />
                UPI Payments
              </label>
            </div>

            {errorMsg && (
              <div style={{ color: '#b91c1c', fontSize: '0.82rem', fontWeight: 600 }}>
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '13px',
                borderRadius: '12px',
                border: 'none',
                background: '#c92a1d',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.96rem',
                cursor: submitting ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <ShoppingBag size={18} />
              {submitting
                ? 'Validating with Server...'
                : paymentMethod === 'upi'
                  ? `Proceed to UPI Gateway · ₹${payable}`
                  : `Confirm Order · ₹${payable}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
