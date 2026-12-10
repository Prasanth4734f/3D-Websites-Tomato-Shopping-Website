import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createOrganicTomatoGeometry } from './textures';

interface LorryProps {
  position?: [number, number, number];
  rotationY?: number;
  wheelSpin?: number;
  bedTilt?: number;
}

export function RealisticLorry({
  position = [0, 0, 0],
  rotationY = 0,
  wheelSpin = 0,
  bedTilt = 0,
}: LorryProps) {
  const cargoMeshRef = useRef<THREE.InstancedMesh>(null);
  const tomatoGeo = useMemo(() => createOrganicTomatoGeometry(0.145), []);
  const cargoCount = 140;

  useEffect(() => {
    if (!cargoMeshRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < cargoCount; i++) {
      const col = i % 10;
      const row = Math.floor(i / 10) % 5;
      const layer = Math.floor(i / 50);
      const x = -1.55 + col * 0.34 + (Math.random() - 0.5) * 0.08;
      const z = -0.78 + row * 0.38 + (Math.random() - 0.5) * 0.08;
      const y = 0.24 + layer * 0.24 + Math.random() * 0.07;
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
      const s = 0.9 + Math.random() * 0.25;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      cargoMeshRef.current.setMatrixAt(i, dummy.matrix);
    }
    cargoMeshRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  const wheelPositions: [number, number, number][] = [
    [-1.55, 0.44, 1.05],
    [-1.55, 0.44, -1.05],
    [0.15, 0.44, 1.05],
    [0.15, 0.44, -1.05],
    [2.05, 0.44, 1.05],
    [2.05, 0.44, -1.05],
  ];

  // Negative Z rotation lifts the cab-side (+X) up and dumps out the rear (-X)
  const dumpAngle = -Math.abs(bedTilt);
  const tailgateSwing = Math.min(0.85, Math.abs(bedTilt) * 2.1);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Steel Chassis Frame */}
      <mesh position={[0.25, 0.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 0.24, 1.95]} />
        <meshStandardMaterial color="#23262b" roughness={0.65} metalness={0.5} />
      </mesh>

      {/* Side Fuel Tank & Mudguards */}
      <mesh position={[1.05, 0.55, 0.98]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.72, 16]} />
        <meshStandardMaterial color="#8f969e" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Hydraulic Lift Piston (visible when bed tilts) */}
      {Math.abs(bedTilt) > 0.02 && (
        <mesh position={[0.45, 0.9 + Math.abs(bedTilt) * 0.9, 0]} rotation={[0, 0, -0.22]}>
          <cylinderGeometry args={[0.08, 0.1, 0.6 + Math.abs(bedTilt) * 2.2, 12]} />
          <meshStandardMaterial color="#cfd5dc" metalness={0.85} roughness={0.2} />
        </mesh>
      )}

      {/* Detailed Cab */}
      <group position={[2.05, 1.38, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.65, 1.38, 2.08]} />
          <meshPhysicalMaterial color="#f2efe9" roughness={0.28} metalness={0.15} clearcoat={0.6} />
        </mesh>
        <mesh position={[0.88, -0.25, 0]} rotation={[0, 0, -0.18]} castShadow>
          <boxGeometry args={[0.48, 0.85, 2.04]} />
          <meshPhysicalMaterial color="#f2efe9" roughness={0.28} clearcoat={0.6} />
        </mesh>
        <mesh position={[0.82, 0.24, 0]} rotation={[0, 0, -0.1]}>
          <boxGeometry args={[0.06, 0.68, 1.82]} />
          <meshPhysicalMaterial color="#1e2d38" roughness={0.08} metalness={0.4} clearcoat={1} />
        </mesh>
        {/* Side Mirrors */}
        <mesh position={[0.68, 0.22, 1.18]} castShadow>
          <boxGeometry args={[0.08, 0.34, 0.14]} />
          <meshStandardMaterial color="#1d1f22" roughness={0.5} />
        </mesh>
        <mesh position={[0.68, 0.22, -1.18]} castShadow>
          <boxGeometry args={[0.08, 0.34, 0.14]} />
          <meshStandardMaterial color="#1d1f22" roughness={0.5} />
        </mesh>
        {/* Side Windows */}
        <mesh position={[0.18, 0.24, 1.05]}>
          <boxGeometry args={[0.88, 0.56, 0.03]} />
          <meshPhysicalMaterial color="#1e2d38" roughness={0.08} clearcoat={1} />
        </mesh>
        <mesh position={[0.18, 0.24, -1.05]}>
          <boxGeometry args={[0.88, 0.56, 0.03]} />
          <meshPhysicalMaterial color="#1e2d38" roughness={0.08} clearcoat={1} />
        </mesh>
        <mesh position={[1.1, -0.35, 0]}>
          <boxGeometry args={[0.06, 0.42, 1.35]} />
          <meshStandardMaterial color="#2c3036" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[1.1, -0.45, 0.78]}>
          <boxGeometry args={[0.06, 0.16, 0.24]} />
          <meshStandardMaterial color="#fff6d6" emissive="#ffe599" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[1.1, -0.45, -0.78]}>
          <boxGeometry args={[0.06, 0.16, 0.24]} />
          <meshStandardMaterial color="#fff6d6" emissive="#ffe599" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0.2, -0.25, 1.05]}>
          <boxGeometry args={[0.75, 0.18, 0.02]} />
          <meshStandardMaterial color="#c92a1d" roughness={0.4} />
        </mesh>
      </group>

      {/* Hinged Rear-Tilting Agricultural Cargo Bed (Pivots at Rear Hinge x = -2.4) */}
      <group position={[-2.4, 0.92, 0]} rotation={[0, 0, dumpAngle]}>
        <group position={[1.62, 0, 0]}>
          {/* Bed Floor */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3.7, 0.14, 2.12]} />
            <meshStandardMaterial color="#464d54" metalness={0.45} roughness={0.55} />
          </mesh>
          {/* Side Walls */}
          <mesh position={[0, 0.44, 1.02]} castShadow receiveShadow>
            <boxGeometry args={[3.7, 0.76, 0.1]} />
            <meshStandardMaterial color="#3c6e47" roughness={0.55} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.44, -1.02]} castShadow receiveShadow>
            <boxGeometry args={[3.7, 0.76, 0.1]} />
            <meshStandardMaterial color="#3c6e47" roughness={0.55} metalness={0.2} />
          </mesh>
          {/* Front Wall */}
          <mesh position={[1.8, 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.76, 2.06]} />
            <meshStandardMaterial color="#3c6e47" roughness={0.55} metalness={0.2} />
          </mesh>
          {/* Hinged Rear Tailgate (Swings open at top hinge when dumping) */}
          <group position={[-1.82, 0.76, 0]} rotation={[0, 0, -tailgateSwing]}>
            <mesh position={[0, -0.34, 0]} castShadow>
              <boxGeometry args={[0.08, 0.68, 2.02]} />
              <meshStandardMaterial color="#2f5938" roughness={0.55} metalness={0.25} />
            </mesh>
          </group>

          {/* 140 Instanced Glossy Tomatoes inside Lorry Bed */}
          <instancedMesh ref={cargoMeshRef} args={[tomatoGeo, undefined, cargoCount]} castShadow>
            <meshPhysicalMaterial
              color="#c92a1d"
              roughness={0.16}
              clearcoat={0.85}
              clearcoatRoughness={0.12}
            />
          </instancedMesh>
        </group>
      </group>

      {/* 6 Wheels with Rubber Tires & Steel Hubs */}
      {wheelPositions.map((pos, idx) => (
        <group key={idx} position={pos} rotation={[0, 0, -wheelSpin]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.44, 0.44, 0.34, 24]} />
            <meshStandardMaterial color="#1d1f22" roughness={0.88} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.36, 16]} />
            <meshStandardMaterial color="#b9c0c7" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
