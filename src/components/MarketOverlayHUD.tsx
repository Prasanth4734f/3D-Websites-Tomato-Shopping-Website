import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Scale,
  ShoppingBag,
  Tag,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import {
  BASKET_SIZES,
  TRAY_POSITIONS_X,
  useMarketStore,
} from '../store/marketStore';
import type { BasketSizeId } from '../types/market';

interface MarketOverlayHUDProps {
  onOpenCheckout: () => void;
}

export default function MarketOverlayHUD({ onOpenCheckout }: MarketOverlayHUDProps) {
  const {
    products,
    selectedProductId,
    hoveredProductId,
    selectProduct,
    stage,
    setStage,
    basketSize,
    setBasketSize,
    basketX,
    lidOpen,
    collectedTomatoes,
    clearBasket,
    removeLastTomato,
    setIsPouringBack,
    pricing,
    attachPaperTag,
  } = useMarketStore();

  const selectedIdx = products.findIndex((p) => p.product_id === selectedProductId);
  const selectedProduct = products[selectedIdx];
  const hoveredProduct = products.find((p) => p.product_id === hoveredProductId);
  const selectedTrayX = TRAY_POSITIONS_X[selectedIdx] ?? 0;
  const isAligned = Math.abs(basketX - selectedTrayX) < 0.45;

  const spec = BASKET_SIZES[basketSize];
  const count = collectedTomatoes.length;
  const fillPct = Math.min(100, Math.round((count / spec.maxCount) * 100));
  const nearCapacity = fillPct >= 80;
  const isGatewayStage = stage === 'weighing' || stage === 'packaging' || stage === 'checkout';

  return (
    <>
      {/* Top-Left Subtle Hover / Active Product Info Card */}
      <AnimatePresence>
        {!isGatewayStage && (hoveredProduct || selectedProduct) && (
          <motion.div
            key={(hoveredProduct || selectedProduct)?.product_id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            style={{
              position: 'absolute',
              top: '16px',
              left: '16px',
              zIndex: 20,
              maxWidth: '275px',
              background: 'rgba(255, 252, 247, 0.92)',
              backdropFilter: 'blur(10px)',
              borderRadius: '16px',
              padding: '12px 15px',
              border: '1px solid rgba(90, 68, 44, 0.16)',
              boxShadow: '0 8px 24px rgba(30, 20, 10, 0.08)',
            }}
          >
            {(() => {
              const p = hoveredProduct || selectedProduct!;
              return (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4a6b3b' }}>
                      {p.variety}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#c92a1d' }}>
                      ₹{p.price_per_kg}/kg
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1d1a16', marginBottom: '4px' }}>
                    {p.product_name}
                  </div>
                  <p style={{ fontSize: '0.76rem', color: '#5e5347', lineHeight: 1.4, marginBottom: '8px' }}>
                    {p.description}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.71rem', color: '#6b5e50' }}>
                      Stock: {p.availability} pcs · ~{p.average_tomato_mass_g}g/pc
                    </span>
                    {hoveredProduct && hoveredProduct.product_id !== selectedProductId && (
                      <button
                        type="button"
                        onClick={() => selectProduct(hoveredProduct.product_id)}
                        style={{
                          background: '#c92a1d',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '999px',
                          padding: '5px 10px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        START PICKING
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top-Right: Compact Floating Pill during Pouring -> Expands into Weigh & Bill Digital Gateway */}
      {!isGatewayStage ? (
        <motion.div
          layout
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            zIndex: 20,
            background: 'rgba(255, 252, 247, 0.94)',
            backdropFilter: 'blur(12px)',
            borderRadius: '999px',
            padding: '8px 10px 8px 16px',
            border: '1px solid rgba(90, 68, 44, 0.18)',
            boxShadow: '0 10px 26px rgba(30, 20, 10, 0.12)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Scale size={16} color="#3a6b42" />
            <div>
              <div className="font-mono" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1d1a16', lineHeight: 1.1 }}>
                {(pricing?.total_weight_kg ?? 0).toFixed(2)} kg · ₹{(pricing?.final_amount ?? 0).toFixed(2)}
              </div>
              <div style={{ fontSize: '0.68rem', color: nearCapacity ? '#b91c1c' : '#6b5e50', fontWeight: 600 }}>
                {count} / {spec.maxCount} pcs ({fillPct}%)
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={count === 0}
            onClick={() => setStage('weighing')}
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              border: 'none',
              background: count === 0 ? '#d8cebd' : '#c92a1d',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: count === 0 ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: count === 0 ? 'none' : '0 4px 12px rgba(201, 42, 29, 0.28)',
            }}
          >
            <Receipt size={14} /> Bill <ArrowRight size={14} />
          </button>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            zIndex: 20,
            width: '286px',
            background: 'rgba(255, 252, 247, 0.96)',
            backdropFilter: 'blur(12px)',
            borderRadius: '20px',
            padding: '16px',
            border: '1px solid rgba(90, 68, 44, 0.18)',
            boxShadow: '0 14px 36px rgba(30, 20, 10, 0.15)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.86rem' }}>
              <Scale size={16} color="#3a6b42" />
              {stage === 'weighing' ? 'Digital Weigh & Bill Gateway' : 'Farmers Made Cover Packed'}
            </span>
            <span style={{ fontSize: '0.74rem', color: '#6b5e50', fontWeight: 600 }}>
              {count} pcs
            </span>
          </div>

          <div
            style={{
              background: '#13281d',
              color: '#41e894',
              borderRadius: '12px',
              padding: '11px 13px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
            }}
          >
            <div>
              <div style={{ fontSize: '0.65rem', opacity: 0.78, textTransform: 'uppercase' }}>Scale Weight</div>
              <div className="font-mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                {(pricing?.total_weight_kg ?? 0).toFixed(2)} kg
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.65rem', opacity: 0.78, textTransform: 'uppercase' }}>Bill Total</div>
              <div className="font-mono" style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff' }}>
                ₹{(pricing?.final_amount ?? 0).toFixed(2)}
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.78rem', display: 'grid', gap: '4px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#5c5044' }}>
              <span>Subtotal</span>
              <span className="font-mono">₹{(pricing?.subtotal ?? 0).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2c6b3b', fontWeight: 600 }}>
              <span>Farm Discount</span>
              <span className="font-mono">-₹{(pricing?.discount_amount ?? 0).toFixed(2)}</span>
            </div>
            <div
              style={{
                marginTop: '4px',
                padding: '6px 8px',
                borderRadius: '8px',
                background: (pricing?.discount_amount ?? 0) > 0 ? '#e6f4ea' : '#f6efe3',
                color: (pricing?.discount_amount ?? 0) > 0 ? '#1e562b' : '#645749',
                fontWeight: 600,
                fontSize: '0.73rem',
              }}
            >
              {pricing?.savings_message}
            </div>
          </div>

          <div style={{ display: 'grid', gap: '7px' }}>
            {stage === 'weighing' && (
              <button
                type="button"
                onClick={attachPaperTag}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#8a5c2d',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Tag size={14} /> Pack into Farmers Made Cover →
              </button>
            )}

            {stage === 'packaging' && (
              <button
                type="button"
                onClick={onOpenCheckout}
                style={{
                  padding: '11px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#c92a1d',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <ShoppingBag size={14} /> TAKE MY FARM BASKET
              </button>
            )}

            <button
              type="button"
              onClick={() => setStage('pouring')}
              style={{
                padding: '7px 10px',
                borderRadius: '10px',
                border: '1px solid #cbbca3',
                background: '#faf5eb',
                color: '#3f352b',
                fontWeight: 600,
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              ← Back to Pour More
            </button>
          </div>
        </motion.div>
      )}

      {/* Bottom Minimal Interactive Cue (Pure Direct 3D Interaction) */}
      {!isGatewayStage && (
        <div
          style={{
            position: 'absolute',
            bottom: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            background: 'rgba(255, 252, 247, 0.92)',
            backdropFilter: 'blur(12px)',
            borderRadius: '999px',
            padding: '9px 18px',
            border: '1px solid rgba(90, 68, 44, 0.16)',
            boxShadow: '0 8px 24px rgba(30, 20, 10, 0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
            justifyContent: 'center',
            maxWidth: '94vw',
          }}
        >
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#2b241d' }}>
            {isAligned ? (
              <span style={{ color: '#2c6b3b', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <CheckCircle2 size={14} /> Basket Aligned · Drag 3D Tray Lid to Pour ({Math.round(lidOpen * 100)}%)
              </span>
            ) : (
              <span style={{ color: '#b45309', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span>
                  {basketX < selectedTrayX
                    ? 'Wrong position · Move Basket Right → under the green target'
                    : 'Wrong position · ← Move Basket Left under the green target'}
                </span>
                <button
                  type="button"
                  onClick={() => useMarketStore.getState().setBasketX(selectedTrayX)}
                  style={{
                    background: '#2e7d32',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '3px 9px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Place Here
                </button>
              </span>
            )}
          </span>

          {nearCapacity && (
            <span style={{ color: '#b91c1c', fontSize: '0.74rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <AlertTriangle size={13} /> Near capacity
            </span>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {(['small', 'medium', 'large'] as BasketSizeId[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setBasketSize(sz)}
                style={{
                  padding: '3px 9px',
                  borderRadius: '999px',
                  border: basketSize === sz ? '1.5px solid #1d1a16' : '1px solid #d5c8b2',
                  background: basketSize === sz ? '#1d1a16' : '#faf5eb',
                  color: basketSize === sz ? '#fff' : '#3f352b',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'capitalize',
                  cursor: 'pointer',
                }}
              >
                {sz}
              </button>
            ))}
          </div>

          {count > 0 && (
            <>
              <button
                type="button"
                onClick={removeLastTomato}
                onPointerDown={() => setIsPouringBack(true)}
                onPointerUp={() => setIsPouringBack(false)}
                onPointerLeave={() => setIsPouringBack(false)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: '#fdf2e9',
                  border: '1px solid #d47f2a',
                  color: '#9a4d0e',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  touchAction: 'none',
                }}
              >
                <RotateCcw size={12} /> Hold to Pour Back ↑
              </button>
              <button
                type="button"
                onClick={clearBasket}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'none',
                  border: 'none',
                  color: '#a82218',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={13} /> Clear
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
