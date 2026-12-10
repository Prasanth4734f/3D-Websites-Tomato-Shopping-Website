import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface SceneOneProps {
  onExploreClick: () => void;
}

export default function SceneOneFarmArrival({ onExploreClick }: SceneOneProps) {
  const pinSectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = pinSectionRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: '+=2200',
      pin: true,
      scrub: 0.55,
      onUpdate: (self) => {
        setProgress(self.progress);
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  // Photorealistic 3-stage crossfade driven by GSAP ScrollTrigger
  const stage1Opacity = progress < 0.34 ? 1 : Math.max(0, 1 - (progress - 0.34) / 0.16);
  const stage2Opacity =
    progress < 0.3
      ? 0
      : progress < 0.46
        ? (progress - 0.3) / 0.16
        : progress < 0.74
          ? 1
          : Math.max(0, 1 - (progress - 0.74) / 0.16);
  const stage3Opacity = progress < 0.7 ? 0 : Math.min(1, (progress - 0.7) / 0.18);

  // Smooth locked cinematic camera pan & push-in
  const scale1 = 1.03 + progress * 0.16;
  const translateX1 = -progress * 28;
  const scale2 = 1.02 + Math.max(0, progress - 0.3) * 0.16;
  const scale3 = 1.0 + Math.max(0, progress - 0.7) * 0.14;

  const stageCaption =
    progress < 0.15
      ? '01 · Harvested at Dawn on Our Tomato Farm'
      : progress < 0.45
        ? '02 · Lorry Arriving From the Fields'
        : progress < 0.8
          ? '03 · Pouring Fresh Tomatoes Into Perforated Crates'
          : '04 · Ready at the Interactive Sorting Table';

  return (
    <section
      ref={pinSectionRef}
      style={{
        height: '100vh',
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        background: '#161310',
      }}
    >
      {/* Layer 1: Photorealistic Moving Lorry from Fields */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: stage1Opacity,
          overflow: 'hidden',
        }}
      >
        <img
          src="/assets/lorry-moving.jpg"
          alt="Harvest lorry loaded with tomatoes moving along a sunlit farm road"
          className="lorry-drive-motion"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale1}) translate3d(${translateX1}px, 0, 0)`,
            transformOrigin: '55% 55%',
          }}
        />
      </div>

      {/* Layer 2: Photorealistic Lorry Pouring Tomatoes into Grey Perforated Crates */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: stage2Opacity,
          overflow: 'hidden',
        }}
      >
        <img
          src="/assets/lorry-pouring.jpg"
          alt="Farm lorry pouring glossy ripe tomatoes into grey perforated agricultural crates"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale2})`,
            transformOrigin: '50% 60%',
          }}
        />
      </div>

      {/* Layer 3: Photorealistic Filled Crates on Sorting Table */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: stage3Opacity,
          overflow: 'hidden',
        }}
      >
        <img
          src="/assets/market-trays.jpg"
          alt="Grey perforated agricultural crates brimming with fresh red tomatoes on oak table"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale3})`,
            transformOrigin: '50% 50%',
          }}
        />
      </div>

      {/* Warm Editorial Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(20,16,12,0.45) 0%, rgba(20,16,12,0.06) 42%, rgba(20,16,12,0.72) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Brand Header */}
      <header
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 20,
          padding: '22px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: '50%',
              background: '#c92a1d',
              boxShadow: '0 0 12px rgba(201,42,29,0.8)',
            }}
          />
          <span
            style={{
              color: '#fffaf2',
              fontSize: '1.18rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            FARMERS MADE
          </span>
        </div>

        <button
          type="button"
          onClick={onExploreClick}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#fffaf2',
            color: '#1d1a16',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '999px',
            fontWeight: 700,
            fontSize: '0.82rem',
            letterSpacing: '0.06em',
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
          }}
        >
          EXPLORE THE FARM
          <ArrowDown size={14} />
        </button>
      </header>

      {/* Bottom Editorial Title & Scroll Sequence Indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: '34px',
          left: '32px',
          right: '32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '20px',
          pointerEvents: 'none',
        }}
      >
        <div style={{ maxWidth: '580px' }}>
          <div
            style={{
              color: '#f8d5a3',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              marginBottom: '8px',
            }}
          >
            {stageCaption}
          </div>
          <h1
            style={{
              color: '#fffaf2',
              fontSize: 'clamp(1.9rem, 3.8vw, 3.1rem)',
              fontWeight: 700,
              lineHeight: 1.1,
              marginBottom: '10px',
              textShadow: '0 4px 20px rgba(0,0,0,0.4)',
            }}
          >
            Fresh From Our Farms. Straight To Your Basket.
          </h1>
          <p
            style={{
              color: 'rgba(255, 250, 242, 0.9)',
              fontSize: '1rem',
              lineHeight: 1.5,
            }}
          >
            Choose your tomatoes. Pour your quantity. Pay for exactly what you take.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <span
            style={{
              color: 'rgba(255,250,242,0.88)',
              fontSize: '0.76rem',
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            Scroll to Unload ({Math.round(progress * 100)}%)
          </span>
          <div
            style={{
              width: '170px',
              height: '4px',
              background: 'rgba(255,255,255,0.24)',
              borderRadius: '999px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.round(progress * 100)}%`,
                height: '100%',
                background: '#c92a1d',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
