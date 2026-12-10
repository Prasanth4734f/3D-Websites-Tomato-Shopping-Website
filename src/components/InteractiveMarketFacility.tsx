import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import { Physics, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import {
  BASKET_SIZES,
  TRAY_POSITIONS_X,
  useMarketStore,
} from '../store/marketStore';
import {
  createAgriculturalCrateTexture,
  createKraftPaperTagTexture,
  createOrganicTomatoGeometry,
} from '../three/textures';
import type { Product } from '../types/market';

const TABLE_Y = 1.8;
const TRAY_W = 1.62;
const TRAY_D = 1.42;
const HOLE_SIZE = 0.5;
const SCALE_X = 4.65;

interface ActiveDrop {
  id: string;
  productId: string;
  massKg: number;
  colorHex: string;
  radius: number;
  spawnPos: [number, number, number];
}

// Locked camera that smoothly focuses on active stage / selected tray
function MarketCameraRig() {
  const { products, selectedProductId, stage } = useMarketStore();
  const lookTarget = useRef(new THREE.Vector3(0, 1.2, 0));

  useFrame(({ camera }) => {
    const idx = Math.max(
      0,
      products.findIndex((p) => p.product_id === selectedProductId)
    );
    const trayX = TRAY_POSITIONS_X[idx] ?? 0;

    let camX = 0;
    let camY = 4.15;
    let camZ = 9.6;
    let lookX = 0;
    let lookY = 0.95;

    if (stage === 'pouring') {
      camX = trayX * 0.45;
      camY = 3.7;
      camZ = 8.4;
      lookX = trayX * 0.48;
      lookY = 0.95;
    } else if (stage === 'weighing' || stage === 'packaging' || stage === 'checkout') {
      camX = SCALE_X - 0.55;
      camY = 2.05;
      camZ = 3.85;
      lookX = SCALE_X;
      lookY = 0.55;
    }

    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.07);
    lookTarget.current.lerp(new THREE.Vector3(lookX, lookY, 0), 0.07);
    camera.lookAt(lookTarget.current);
  });

  return null;
}

// Instanced static tomato pile inside each crate for 60fps performance
function CrateTomatoPile({
  productId,
  colorHex,
  highlightHex,
  tomatoGeo,
}: {
  productId: string;
  colorHex: string;
  highlightHex: string;
  tomatoGeo: THREE.BufferGeometry;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const collectedTomatoes = useMarketStore((s) => s.collectedTomatoes);
  const pouredCount = collectedTomatoes.filter((t) => t.productId === productId).length;
  const totalCount = 38;
  const visibleCount = Math.max(6, totalCount - pouredCount);

  useEffect(() => {
    if (!ref.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < totalCount; i++) {
      if (i >= visibleCount) {
        dummy.position.set(0, -50, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        ref.current.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const col = i % 5;
      const row = Math.floor(i / 5) % 4;
      const layer = Math.floor(i / 20);
      const x = -0.5 + col * 0.25 + (Math.random() - 0.5) * 0.05;
      const z = -0.4 + row * 0.26 + (Math.random() - 0.5) * 0.05;
      const y = TABLE_Y + 0.19 + layer * 0.18 + Math.random() * 0.05;
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
      const s = 0.92 + Math.random() * 0.18;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      color.set(i % 3 === 0 ? highlightHex : colorHex);
      ref.current.setColorAt(i, color);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [colorHex, highlightHex, visibleCount]);

  return (
    <instancedMesh ref={ref} args={[tomatoGeo, undefined, totalCount]} castShadow receiveShadow>
      <meshPhysicalMaterial roughness={0.16} clearcoat={0.85} clearcoatRoughness={0.12} />
    </instancedMesh>
  );
}

// Individual grey perforated agricultural crate with bottom hole & draggable lid
function AgriculturalCrate({
  product,
  index,
  crateTex,
  tomatoGeo,
}: {
  product: Product;
  index: number;
  crateTex: THREE.CanvasTexture;
  tomatoGeo: THREE.BufferGeometry;
}) {
  const {
    selectedProductId,
    hoveredProductId,
    setHoveredProductId,
    selectProduct,
    lidOpen,
    setLidOpen,
  } = useMarketStore();

  const xPos = TRAY_POSITIONS_X[index] ?? 0;
  const isSelected = selectedProductId === product.product_id;
  const isHovered = hoveredProductId === product.product_id;
  const activeLid = isSelected ? lidOpen : 0;

  const draggingRef = useRef(false);
  const startClientXRef = useRef(0);
  const startLidRef = useRef(0);
  const { gl } = useThree();

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = (e.clientX - startClientXRef.current) / 130;
      setLidOpen(startLidRef.current + dx);
    };
    const onUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      gl.domElement.style.cursor = 'auto';
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [gl, setLidOpen]);

  const handleLidDown = (e: any) => {
    e.stopPropagation();
    if (!isSelected) {
      selectProduct(product.product_id);
      return;
    }
    const cx = e.nativeEvent?.clientX ?? e.clientX ?? 0;
    draggingRef.current = true;
    startClientXRef.current = cx;
    startLidRef.current = lidOpen;
    gl.domElement.style.cursor = 'grabbing';
  };

  const sideW = (TRAY_W - HOLE_SIZE) / 2;
  const frontD = (TRAY_D - HOLE_SIZE) / 2;
  const lidSlideX = activeLid * 0.56;

  return (
    <group
      position={[xPos, 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredProductId(product.product_id);
      }}
      onPointerOut={() => setHoveredProductId(null)}
      onClick={(e) => {
        e.stopPropagation();
        selectProduct(product.product_id);
      }}
    >
      {/* Crate Floor around Center Opening */}
      <mesh position={[-(HOLE_SIZE / 2 + sideW / 2), TABLE_Y + 0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[sideW, 0.07, TRAY_D]} />
        <meshStandardMaterial color="#626870" roughness={0.65} />
      </mesh>
      <mesh position={[HOLE_SIZE / 2 + sideW / 2, TABLE_Y + 0.04, 0]} receiveShadow castShadow>
        <boxGeometry args={[sideW, 0.07, TRAY_D]} />
        <meshStandardMaterial color="#626870" roughness={0.65} />
      </mesh>
      <mesh position={[0, TABLE_Y + 0.04, HOLE_SIZE / 2 + frontD / 2]} receiveShadow castShadow>
        <boxGeometry args={[HOLE_SIZE, 0.07, frontD]} />
        <meshStandardMaterial color="#626870" roughness={0.65} />
      </mesh>
      <mesh position={[0, TABLE_Y + 0.04, -(HOLE_SIZE / 2 + frontD / 2)]} receiveShadow castShadow>
        <boxGeometry args={[HOLE_SIZE, 0.07, frontD]} />
        <meshStandardMaterial color="#626870" roughness={0.65} />
      </mesh>

      {/* 4 Grey Perforated Crate Walls */}
      <mesh position={[0, TABLE_Y + 0.27, TRAY_D / 2 - 0.035]} castShadow receiveShadow>
        <boxGeometry args={[TRAY_W, 0.46, 0.06]} />
        <meshStandardMaterial
          map={crateTex}
          roughness={0.55}
          emissive={isSelected || isHovered ? '#2c1812' : '#000000'}
        />
      </mesh>
      <mesh position={[0, TABLE_Y + 0.27, -(TRAY_D / 2 - 0.035)]} castShadow receiveShadow>
        <boxGeometry args={[TRAY_W, 0.46, 0.06]} />
        <meshStandardMaterial map={crateTex} roughness={0.55} />
      </mesh>
      <mesh position={[-(TRAY_W / 2 - 0.035), TABLE_Y + 0.27, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.46, TRAY_D]} />
        <meshStandardMaterial map={crateTex} roughness={0.55} />
      </mesh>
      <mesh position={[TRAY_W / 2 - 0.035, TABLE_Y + 0.27, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.46, TRAY_D]} />
        <meshStandardMaterial map={crateTex} roughness={0.55} />
      </mesh>

      {/* Sliding Lid Track Rails (open underneath the crate) */}
      <mesh position={[0.25, TABLE_Y - 0.06, HOLE_SIZE / 2 + 0.05]}>
        <boxGeometry args={[1.25, 0.04, 0.05]} />
        <meshStandardMaterial color="#3c4046" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0.25, TABLE_Y - 0.06, -(HOLE_SIZE / 2 + 0.05)]}>
        <boxGeometry args={[1.25, 0.04, 0.05]} />
        <meshStandardMaterial color="#3c4046" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Draggable Sliding Lid + Unobstructed Front Handle */}
      <group
        position={[lidSlideX, TABLE_Y - 0.05, 0]}
        onPointerDown={handleLidDown}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (isSelected) gl.domElement.style.cursor = 'grab';
        }}
        onPointerOut={() => {
          if (!draggingRef.current) gl.domElement.style.cursor = 'auto';
        }}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[HOLE_SIZE + 0.18, 0.06, HOLE_SIZE + 0.16]} />
          <meshStandardMaterial
            color={isSelected ? '#d47f2a' : '#7b8087'}
            metalness={0.35}
            roughness={0.38}
          />
        </mesh>
        {/* Connecting Rod extending clear in front of the table beam */}
        <mesh position={[0.08, -0.04, 0.56]} castShadow>
          <boxGeometry args={[0.1, 0.05, 0.64]} />
          <meshStandardMaterial color="#42474d" metalness={0.65} roughness={0.3} />
        </mesh>
        {/* Large Brass Pull Handle in front of the table (z = 0.88, 100% unobstructed) */}
        <mesh position={[0.08, -0.04, 0.9]} castShadow>
          <boxGeometry args={[0.38, 0.12, 0.2]} />
          <meshStandardMaterial color="#ebb844" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Generous invisible hit-box for effortless mouse & touch grabbing */}
        <mesh position={[0.08, -0.02, 0.9]} visible={false}>
          <boxGeometry args={[0.62, 0.36, 0.44]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
        {isSelected && (
          <Html position={[0.08, -0.22, 0.98]} center distanceFactor={8}>
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                draggingRef.current = true;
                startClientXRef.current = e.clientX;
                startLidRef.current = lidOpen;
                gl.domElement.style.cursor = 'grabbing';
              }}
              style={{
                background: activeLid > 0.12 ? '#2c6b3b' : '#c92a1d',
                color: '#fff',
                padding: '4px 11px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
                cursor: 'grab',
                userSelect: 'none',
                touchAction: 'none',
              }}
            >
              {activeLid > 0.12
                ? `Pouring (${Math.round(activeLid * 100)}%) · ← Drag to Close`
                : 'Drag Lid →'}
            </div>
          </Html>
        )}
      </group>

      {/* Instanced Tomatoes inside Crate (depletes visually as poured) */}
      <CrateTomatoPile
        productId={product.product_id}
        colorHex={product.color_hex}
        highlightHex={product.highlight_hex}
        tomatoGeo={tomatoGeo}
      />

      {/* Crate Top Variety Tag */}
      <Html position={[0, TABLE_Y + 0.64, 0]} center distanceFactor={8}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            selectProduct(product.product_id);
          }}
          style={{
            background: isSelected ? '#c92a1d' : 'rgba(255, 250, 242, 0.94)',
            color: isSelected ? '#fff' : '#1d1a16',
            border: isSelected ? '2px solid #fff' : '1px solid rgba(70,50,30,0.22)',
            borderRadius: '999px',
            padding: '4px 10px',
            fontSize: '11px',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.14)',
          }}
        >
          {product.product_name.replace(' Tomatoes', '')} · ₹{product.price_per_kg}/kg
        </button>
      </Html>
    </group>
  );
}

// Active physics-driven falling tomato
function FallingTomato({
  drop,
  tomatoGeo,
  basketTargetX,
  basketWidth,
  basketDepth,
  onCollected,
}: {
  drop: ActiveDrop;
  tomatoGeo: THREE.BufferGeometry;
  basketTargetX: number;
  basketWidth: number;
  basketDepth: number;
  onCollected: (drop: ActiveDrop) => void;
}) {
  const rbRef = useRef<any>(null);
  const collectedRef = useRef(false);

  useFrame(() => {
    if (!rbRef.current || collectedRef.current) return;
    const p = rbRef.current.translation();
    if (
      p.y < 0.68 &&
      p.y > 0.1 &&
      Math.abs(p.x - basketTargetX) < basketWidth * 0.5 &&
      Math.abs(p.z) < basketDepth * 0.5
    ) {
      collectedRef.current = true;
      onCollected(drop);
    }
  });

  return (
    <RigidBody
      ref={rbRef}
      position={drop.spawnPos}
      colliders="ball"
      restitution={0.2}
      friction={0.5}
    >
      <mesh geometry={tomatoGeo} castShadow>
        <meshPhysicalMaterial
          color={drop.colorHex}
          roughness={0.16}
          clearcoat={0.85}
          clearcoatRoughness={0.12}
        />
      </mesh>
    </RigidBody>
  );
}

// Draggable Ground Basket + Animated Kraft Paper Tag + Collected Tomatoes
function InteractiveGroundBasket({
  crateTex,
  tomatoGeo,
  isAligned,
  selectedTrayX,
}: {
  crateTex: THREE.CanvasTexture;
  tomatoGeo: THREE.BufferGeometry;
  isAligned: boolean;
  selectedTrayX: number;
}) {
  const {
    basketX,
    setBasketX,
    basketSize,
    collectedTomatoes,
    removeTomatoFromBasket,
    removeLastTomato,
    isPouringBack,
    setIsPouringBack,
    stage,
    pricing,
    paperTagAttached,
  } = useMarketStore();

  const spec = BASKET_SIZES[basketSize];
  const groupRef = useRef<any>(null);
  const basketTiltRef = useRef<THREE.Group>(null);
  const pourBackTimerRef = useRef(0);
  const draggingRef = useRef(false);
  const startClientXRef = useRef(0);
  const startBasketXRef = useRef(0);
  const [tagDropY, setTagDropY] = useState(1.2);
  const { gl } = useThree();

  const targetX =
    stage === 'weighing' || stage === 'packaging' || stage === 'checkout'
      ? SCALE_X
      : basketX;
  const targetY =
    stage === 'weighing' || stage === 'packaging' || stage === 'checkout' ? 0.16 : 0;

  const weightKg = pricing?.total_weight_kg ?? 0;
  const totalRs = pricing?.final_amount ?? 0;

  useFrame((_, delta) => {
    if (groupRef.current) {
      const cur = groupRef.current.translation();
      const nx = THREE.MathUtils.lerp(cur.x, targetX, 0.18);
      const ny = THREE.MathUtils.lerp(cur.y, targetY, 0.18);
      groupRef.current.setNextKinematicTranslation({ x: nx, y: ny, z: 0 });
    }
    if (basketTiltRef.current) {
      const targetTilt = isPouringBack && collectedTomatoes.length > 0 ? -0.32 : 0;
      basketTiltRef.current.rotation.z = THREE.MathUtils.lerp(
        basketTiltRef.current.rotation.z,
        targetTilt,
        0.16
      );
    }
    if (isPouringBack) {
      if (collectedTomatoes.length === 0) {
        setIsPouringBack(false);
      } else {
        pourBackTimerRef.current += delta;
        if (pourBackTimerRef.current >= 0.22) {
          pourBackTimerRef.current = 0;
          removeLastTomato();
        }
      }
    }
    if (paperTagAttached) {
      setTagDropY((y) => THREE.MathUtils.lerp(y, spec.height * 0.56, 0.1));
    } else {
      setTagDropY(1.2);
    }
  });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = (e.clientX - startClientXRef.current) / 95;
      setBasketX(startBasketXRef.current + dx);
    };
    const onUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      gl.domElement.style.cursor = 'auto';
      // Gentle magnetic snap when released close to the selected tray hole
      const currentX = useMarketStore.getState().basketX;
      if (Math.abs(currentX - selectedTrayX) < 0.55) {
        setBasketX(selectedTrayX);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [gl, setBasketX, selectedTrayX]);

  const handleBasketDown = (e: any) => {
    if (stage !== 'sorting' && stage !== 'pouring') return;
    e.stopPropagation();
    draggingRef.current = true;
    startClientXRef.current = e.clientX;
    startBasketXRef.current = basketX;
    gl.domElement.style.cursor = 'grabbing';
  };

  const tagTexture = useMemo(() => {
    const w = pricing?.total_weight_kg ?? 0;
    const avgPrice =
      pricing && pricing.total_weight_kg > 0
        ? pricing.subtotal / pricing.total_weight_kg
        : 40;
    const disc = pricing?.discount_amount ?? 0;
    const finalAmt = pricing?.final_amount ?? 0;
    const varietySummary =
      pricing && pricing.breakdown.length > 0
        ? pricing.breakdown.map((b) => `${b.product_name.replace(' Tomatoes', '')} (${b.quantity})`).join(', ')
        : 'Fresh Farm Tomatoes';

    return createKraftPaperTagTexture({
      weightKg: w,
      pricePerKg: avgPrice,
      discountAmount: disc,
      finalAmount: finalAmt,
      varietySummary,
    });
  }, [pricing]);

  return (
    <RigidBody
      ref={groupRef}
      type="kinematicPosition"
      position={[targetX, targetY, 0]}
    >
      {/* Invisible Ground Raycast Plane for 1:1 Smooth Basket Dragging */}
      {draggingRef.current && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.02, 0]}
          onPointerMove={(e) => {
            e.stopPropagation();
            setBasketX(e.point.x);
          }}
        >
          <planeGeometry args={[20, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      <group
        onPointerDown={handleBasketDown}
        onPointerOver={() => {
          if (stage === 'sorting' || stage === 'pouring') gl.domElement.style.cursor = 'grab';
        }}
        onPointerOut={() => {
          if (!draggingRef.current) gl.domElement.style.cursor = 'auto';
        }}
      >
        {/* Alignment Indicator Ring on Floor */}
        {(stage === 'sorting' || stage === 'pouring') && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
              <ringGeometry args={[spec.width * 0.56, spec.width * 0.64, 32]} />
              <meshBasicMaterial color={isAligned ? '#2e7d32' : '#d97706'} />
            </mesh>
            {!isAligned && (
              <Html position={[0, spec.height + 0.35, 0]} center distanceFactor={8}>
                <div
                  style={{
                    background: '#b45309',
                    color: '#fff',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    pointerEvents: 'none',
                  }}
                >
                  {targetX < selectedTrayX ? 'Move Right →' : '← Move Left'}
                </div>
              </Html>
            )}
          </>
        )}

        {/* Mobile Ground Digital Scale Pad directly under the Basket */}
        {(stage === 'sorting' || stage === 'pouring') && (
          <group position={[0, 0, 0]}>
            <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
              <boxGeometry args={[spec.width + 0.24, 0.09, spec.depth + 0.24]} />
              <meshStandardMaterial color="#23272c" metalness={0.55} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.095, 0]} receiveShadow>
              <boxGeometry args={[spec.width + 0.1, 0.02, spec.depth + 0.1]} />
              <meshStandardMaterial color="#cfd5dc" metalness={0.75} roughness={0.22} />
            </mesh>
            {/* Front Live Digital LCD Screen under Tray */}
            <mesh position={[0, 0.05, spec.depth / 2 + 0.13]}>
              <boxGeometry args={[0.82, 0.085, 0.02]} />
              <meshStandardMaterial color="#0f261a" emissive="#0a2e1b" emissiveIntensity={0.75} />
            </mesh>
            <Text
              position={[0, 0.05, spec.depth / 2 + 0.145]}
              fontSize={0.052}
              color="#3df096"
              anchorX="center"
              anchorY="middle"
            >
              {`${weightKg.toFixed(2)} kg  |  ₹${totalRs.toFixed(0)}`}
            </Text>
          </group>
        )}

        {/* Basket Mesh Group (tilts when pouring tomatoes back to tray) */}
        <group ref={basketTiltRef}>
          {/* Basket Floor (resting on top of the ground scale) */}
          <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
            <boxGeometry args={[spec.width, 0.06, spec.depth]} />
            <meshStandardMaterial color="#5c626a" roughness={0.65} />
          </mesh>

          {/* Basket Perforated Walls */}
          <mesh position={[0, spec.height * 0.5 + 0.09, spec.depth / 2]} castShadow receiveShadow>
            <boxGeometry args={[spec.width, spec.height, 0.05]} />
            <meshStandardMaterial map={crateTex} roughness={0.55} />
          </mesh>
          <mesh position={[0, spec.height * 0.5 + 0.09, -spec.depth / 2]} castShadow receiveShadow>
            <boxGeometry args={[spec.width, spec.height, 0.05]} />
            <meshStandardMaterial map={crateTex} roughness={0.55} />
          </mesh>
          <mesh position={[-spec.width / 2, spec.height * 0.5 + 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.05, spec.height, spec.depth]} />
            <meshStandardMaterial map={crateTex} roughness={0.55} />
          </mesh>
          <mesh position={[spec.width / 2, spec.height * 0.5 + 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.05, spec.height, spec.depth]} />
            <meshStandardMaterial map={crateTex} roughness={0.55} />
          </mesh>

          {/* Collected Tomatoes Stacked Inside Basket (Click any tomato to remove) */}
          {collectedTomatoes.map((t, idx) => {
            const cols = Math.max(3, Math.floor(spec.width / 0.22));
            const col = idx % cols;
            const row = Math.floor(idx / cols) % 3;
            const layer = Math.floor(idx / (cols * 3));
            const px = -spec.width * 0.34 + col * 0.21;
            const pz = -spec.depth * 0.28 + row * 0.22;
            const py = 0.24 + layer * 0.17;
            return (
              <mesh
                key={t.id}
                geometry={tomatoGeo}
                position={[px, py, pz]}
                onClick={(e) => {
                  e.stopPropagation();
                  removeTomatoFromBasket(t.id);
                }}
                castShadow
              >
                <meshPhysicalMaterial
                  color={t.colorHex}
                  roughness={0.16}
                  clearcoat={0.85}
                  clearcoatRoughness={0.12}
                />
              </mesh>
            );
          })}
        </group>

        {/* Animated Kraft Paper "FARMERS MADE" Tag */}
        {paperTagAttached && (
          <group position={[0, tagDropY, spec.depth / 2 + 0.04]} rotation={[-0.08, 0, 0.03]}>
            {/* Twine Attachment String */}
            <mesh position={[0, 0.25, -0.02]}>
              <cylinderGeometry args={[0.008, 0.008, 0.16, 8]} />
              <meshStandardMaterial color="#6e5332" />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[0.62, 0.44, 0.014]} />
              <meshStandardMaterial map={tagTexture} roughness={0.88} />
            </mesh>
          </group>
        )}
      </group>
    </RigidBody>
  );
}

// Stainless-Steel Digital Weighing Scale
function DigitalWeighingScale() {
  const { pricing } = useMarketStore();
  const weightKg = pricing?.total_weight_kg ?? 0;

  return (
    <group position={[SCALE_X, 0, 0]}>
      {/* Stainless-Steel Base */}
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 0.14, 1.3]} />
        <meshStandardMaterial color="#bfc6cd" metalness={0.78} roughness={0.26} />
      </mesh>
      {/* Weighing Platter */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.24, 0.03, 1.12]} />
        <meshStandardMaterial color="#dce1e6" metalness={0.85} roughness={0.18} />
      </mesh>
      {/* Front LCD Display */}
      <mesh position={[0, 0.08, 0.66]}>
        <boxGeometry args={[0.72, 0.11, 0.03]} />
        <meshStandardMaterial color="#0f261a" emissive="#0a2e1b" emissiveIntensity={0.7} />
      </mesh>
      <Text
        position={[0, 0.08, 0.68]}
        fontSize={0.07}
        color="#3df096"
        anchorX="center"
        anchorY="middle"
      >
        {`${weightKg.toFixed(2)} kg`}
      </Text>
    </group>
  );
}

function PouringSimulation({
  tomatoGeo,
  isAligned,
}: {
  tomatoGeo: THREE.BufferGeometry;
  isAligned: boolean;
}) {
  const {
    products,
    selectedProductId,
    lidOpen,
    basketX,
    basketSize,
    collectedTomatoes,
    addTomatoToBasket,
    stage,
  } = useMarketStore();

  const [activeDrops, setActiveDrops] = useState<ActiveDrop[]>([]);
  const spawnTimerRef = useRef(0);
  const dropCounterRef = useRef(1);

  const selectedIdx = products.findIndex((p) => p.product_id === selectedProductId);
  const activeProduct = products[selectedIdx];
  const spec = BASKET_SIZES[basketSize];

  useFrame((_, delta) => {
    if (
      stage !== 'pouring' ||
      !activeProduct ||
      lidOpen <= 0.06 ||
      !isAligned ||
      collectedTomatoes.length + activeDrops.length >= spec.maxCount
    ) {
      return;
    }

    // Pour rate scales with lid opening (0.55s at slight open -> 0.16s at full open)
    const interval = Math.max(0.16, 0.62 - lidOpen * 0.46);
    spawnTimerRef.current += delta;

    if (spawnTimerRef.current >= interval) {
      spawnTimerRef.current = 0;
      const trayX = TRAY_POSITIONS_X[selectedIdx] ?? 0;
      const massG =
        activeProduct.average_tomato_mass_g * (0.88 + Math.random() * 0.24);
      const id = `drop-${dropCounterRef.current++}`;
      const newDrop: ActiveDrop = {
        id,
        productId: activeProduct.product_id,
        massKg: massG / 1000,
        colorHex: Math.random() > 0.4 ? activeProduct.color_hex : activeProduct.highlight_hex,
        radius: 0.11,
        spawnPos: [
          trayX + (Math.random() - 0.5) * 0.16,
          TABLE_Y + 0.06,
          (Math.random() - 0.5) * 0.16,
        ],
      };
      setActiveDrops((prev) => [...prev.slice(-16), newDrop]);
    }
  });

  const handleCollected = (drop: ActiveDrop) => {
    setActiveDrops((prev) => prev.filter((d) => d.id !== drop.id));
    addTomatoToBasket({
      id: drop.id,
      productId: drop.productId,
      massKg: drop.massKg,
      colorHex: drop.colorHex,
      radius: drop.radius,
    });
  };

  return (
    <>
      {activeDrops.map((drop) => (
        <FallingTomato
          key={drop.id}
          drop={drop}
          tomatoGeo={tomatoGeo}
          basketTargetX={basketX}
          basketWidth={spec.width}
          basketDepth={spec.depth}
          onCollected={handleCollected}
        />
      ))}
    </>
  );
}

export default function InteractiveMarketFacility() {
  const { products, selectedProductId, basketX } = useMarketStore();
  const crateTex = useMemo(() => createAgriculturalCrateTexture(), []);
  const tomatoGeo = useMemo(() => createOrganicTomatoGeometry(0.112), []);

  const selectedIdx = products.findIndex((p) => p.product_id === selectedProductId);
  const selectedTrayX = TRAY_POSITIONS_X[selectedIdx] ?? 0;
  const isAligned = Math.abs(basketX - selectedTrayX) < 0.45;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', touchAction: 'none' }}>
      <Canvas shadows camera={{ position: [0, 3.55, 6.9], fov: 44 }}>
        <color attach="background" args={['#f4ede0']} />
        <ambientLight intensity={0.8} />
        <hemisphereLight args={['#ffffff', '#8c7456', 0.45]} />
        <directionalLight
          position={[6, 11, 7]}
          intensity={1.55}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />

        <MarketCameraRig />

        <Physics gravity={[0, -9.81, 0]}>
          {/* Market Floor */}
          <RigidBody type="fixed" friction={0.85}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
              <planeGeometry args={[50, 30]} />
              <meshStandardMaterial color="#ddd2be" roughness={0.92} />
            </mesh>
          </RigidBody>

          {/* Open-Center Industrial Sorting Table Rack (so bottom holes & lids are fully visible & accessible) */}
          <group>
            {/* Front & Back Oak Support Beams */}
            <mesh position={[0, TABLE_Y - 0.05, 0.66]} receiveShadow castShadow>
              <boxGeometry args={[8.8, 0.09, 0.34]} />
              <meshStandardMaterial color="#87613d" roughness={0.78} />
            </mesh>
            <mesh position={[0, TABLE_Y - 0.05, -0.66]} receiveShadow castShadow>
              <boxGeometry args={[8.8, 0.09, 0.34]} />
              <meshStandardMaterial color="#87613d" roughness={0.78} />
            </mesh>
            {/* End Cross-Braces */}
            <mesh position={[-4.2, TABLE_Y - 0.05, 0]} receiveShadow castShadow>
              <boxGeometry args={[0.28, 0.09, 1.66]} />
              <meshStandardMaterial color="#6e4d2e" roughness={0.8} />
            </mesh>
            <mesh position={[4.2, TABLE_Y - 0.05, 0]} receiveShadow castShadow>
              <boxGeometry args={[0.28, 0.09, 1.66]} />
              <meshStandardMaterial color="#6e4d2e" roughness={0.8} />
            </mesh>
            {/* Steel Legs */}
            {[
              [-4.1, TABLE_Y / 2 - 0.04, 0.72],
              [4.1, TABLE_Y / 2 - 0.04, 0.72],
              [-4.1, TABLE_Y / 2 - 0.04, -0.72],
              [4.1, TABLE_Y / 2 - 0.04, -0.72],
            ].map((pos, i) => (
              <mesh key={i} position={pos as [number, number, number]} castShadow receiveShadow>
                <boxGeometry args={[0.14, TABLE_Y - 0.08, 0.14]} />
                <meshStandardMaterial color="#3c4046" metalness={0.55} roughness={0.4} />
              </mesh>
            ))}
          </group>

          {/* 4 Perforated Grey Agricultural Crates */}
          {products.map((product, idx) => (
            <AgriculturalCrate
              key={product.product_id}
              product={product}
              index={idx}
              crateTex={crateTex}
              tomatoGeo={tomatoGeo}
            />
          ))}

          {/* Ground Basket + Paper Tag + Collected Tomatoes */}
          <InteractiveGroundBasket
            crateTex={crateTex}
            tomatoGeo={tomatoGeo}
            isAligned={isAligned}
            selectedTrayX={selectedTrayX}
          />

          {/* Target Drop-Zone Marker on Ground when Basket is Misaligned */}
          {!isAligned && (
            <group position={[selectedTrayX, 0.012, 0]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.42, 0.5, 32]} />
                <meshBasicMaterial color="#2e7d32" />
              </mesh>
              <Html position={[0, 0.25, 0]} center distanceFactor={8}>
                <button
                  type="button"
                  onClick={() => useMarketStore.getState().setBasketX(selectedTrayX)}
                  style={{
                    background: '#2e7d32',
                    color: '#fff',
                    border: '2px solid #fff',
                    borderRadius: '999px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.22)',
                  }}
                >
                  Place Here ↓
                </button>
              </Html>
            </group>
          )}

          {/* Stainless-Steel Digital Scale */}
          <DigitalWeighingScale />

          {/* Active Pouring Simulation */}
          <PouringSimulation tomatoGeo={tomatoGeo} isAligned={isAligned} />
        </Physics>
      </Canvas>
    </div>
  );
}
