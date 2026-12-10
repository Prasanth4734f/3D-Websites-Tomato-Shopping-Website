import React, { useEffect, useRef, useState } from 'react';
import SceneOneFarmArrival from './components/SceneOneFarmArrival';
import InteractiveMarketFacility from './components/InteractiveMarketFacility';
import MarketOverlayHUD from './components/MarketOverlayHUD';
import CheckoutDrawer from './components/CheckoutDrawer';
import { useMarketStore } from './store/marketStore';

export default function App() {
  const marketRef = useRef<HTMLElement>(null);
  const { loadInitialData } = useMarketStore();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleExploreFarm = () => {
    const el = marketRef.current;
    if (el) {
      window.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8f4ec', fontFamily: "'Inter', 'DM Sans', sans-serif" }}>
      {/* MODE A: Pinned GSAP ScrollTrigger 3D Farm Arrival & Unloading */}
      <SceneOneFarmArrival onExploreClick={handleExploreFarm} />

      {/* MODE B: Interactive 3D Sorting Facility, Pouring, Weighing & Packaging */}
      <section
        ref={marketRef}
        id="market-facility"
        style={{
          position: 'relative',
          height: '100vh',
          minHeight: '620px',
          width: '100%',
          overflow: 'hidden',
          background: '#f4ede0',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
      >
        <InteractiveMarketFacility />
        <MarketOverlayHUD onOpenCheckout={() => setCheckoutOpen(true)} />
      </section>

      {checkoutOpen && <CheckoutDrawer onClose={() => setCheckoutOpen(false)} />}
    </div>
  );
}
