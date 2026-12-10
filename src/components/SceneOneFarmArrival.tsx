import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface SceneOneProps {
  onExploreClick: () => void;
}

const FRAMES = [
  {
    src: '/assets/lorry-moving.jpg',
    alt: 'Harvest lorry loaded with tomatoes moving along a sunlit farm road',
    caption: '01 · Harvested at Dawn on Our Tomato Farm',
    origin: '55% 55%',
  },
  {
    src: '/assets/lorry-arriving.jpg',
    alt: 'Farm lorry pulling up beside sorting table lined with grey perforated crates',
    caption: '02 · Lorry Arriving at the Sorting Facility',
    origin: '50% 55%',
  },
  {
    src: '/assets/lorry-tilting.jpg',
    alt: 'Lorry hydraulic bed tilting as tomatoes slide down chute toward crates',
    caption: '03 · Hydraulic Bed Tilting & Tailgate Opening',
    origin: '50% 60%',
  },
  {
    src: '/assets/lorry-pouring.jpg',
    alt: 'Farm lorry pouring glossy ripe tomatoes into grey perforated agricultural crates',
    caption: '04 · Pouring Fresh Tomatoes Into Perforated Crates',
    origin: '50% 60%',
  },
  {
    src: '/assets/market-trays.jpg',
    alt: 'Grey perforated agricultural crates brimming with fresh red tomatoes on oak table',
    caption: '05 · Ready at the Interactive Sorting Table',
    origin: '50% 50%',
  },
];

export default function SceneOneFarmArrival({ onExploreClick }: SceneOneProps) {
  const pinSectionRef = useRef<HTMLElement>(null);
  const ambientCanvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = pinSectionRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: '+=2600',
      pin: true,
      scrub: 0.45,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        setProgress(self.progress);
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  // Subtle 60fps golden-hour sun motes & road speed streaks so frames feel alive like video
  useEffect(() => {
    const canvas = ambientCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const motes = Array.from({ length: 36 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + Math.random() * 2.4,
      vx: -0.0008 - Math.random() * 0.0014,
      vy: -0.0002 + Math.random() * 0.0004,
      alpha: 0.15 + Math.random() * 0.35,
    }));

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const p = progressRef.current;
      ctx.clearRect(0, 0, w, h);

      // Warm golden-hour sunbeam from top-left
      const sunGrad = ctx.createRadialGradient(w * 0.18, h * 0.18, 20, w * 0.18, h * 0.18, w * 0.55);
      sunGrad.addColorStop(0, 'rgba(255, 224, 166, 0.16)');
      sunGrad.addColorStop(1, 'rgba(255, 224, 166, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);

      const speedBoost = p < 0.35 ? 2.4 : 0.7;
      for (const m of motes) {
        m.x += m.vx * speedBoost;
        m.y += m.vy;
        if (m.x < -0.02) m.x = 1.02;
        if (m.y < -0.02) m.y = 1.02;
        if (m.y > 1.02) m.y = -0.02;

        ctx.fillStyle = `rgba(255, 238, 198, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Continuous 5-frame cross-dissolve interpolation
  const scaled = progress * (FRAMES.length - 1);
  const activeIdx = Math.min(FRAMES.length - 1, Math.floor(scaled));
  const stageCaption = FRAMES[activeIdx].caption;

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
      {FRAMES.map((frame, i) => {
        const dist = Math.abs(scaled - i);
        const opacity = Math.max(0, 1 - dist);
        const zoom = 1.02 + Math.max(0, 1 - dist) * 0.08 + (i === 0 ? progress * 0.08 : 0);
        return (
          <div
            key={frame.src}
            style={{
              position: 'absolute',
              inset: 0,
              opacity,
              overflow: 'hidden',
              pointerEvents: 'none',
            }}
          >
            <img
              src={frame.src}
              alt={frame.alt}
              className={i === 0 ? 'lorry-drive-motion' : undefined}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${zoom})`,
                transformOrigin: frame.origin,
              }}
            />
          </div>
        );
      })}

      {/* Warm Editorial Vignette + Live Golden-Hour Dust & Motion Canvas */}
      <canvas
        ref={ambientCanvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />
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
