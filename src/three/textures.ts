import * as THREE from 'three';

// Organic ribbed tomato geometry (slightly oblate spheroid with subtle lobes)
export function createOrganicTomatoGeometry(radius = 0.115): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 22, 18);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const angle = Math.atan2(v.z, v.x);
    const yNorm = v.y / radius;
    // Subtle 5-lobe organic variation + slight shoulder dimple at top
    const lobe = 1 + 0.035 * Math.cos(angle * 5) * (1 - Math.abs(yNorm) * 0.6);
    const squashY = yNorm > 0.72 ? 0.84 : 0.88;
    v.x *= lobe;
    v.z *= lobe;
    v.y *= squashY;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Grey perforated agricultural produce crate texture (diffuse + alpha cutout)
export function createAgriculturalCrateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6c727a';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle matte polypropylene micro-grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }

  // Top & bottom molded structural rims
  ctx.fillStyle = '#585e66';
  ctx.fillRect(0, 0, 512, 28);
  ctx.fillRect(0, 228, 512, 28);

  // Vertical structural ribs
  ctx.fillStyle = '#60666e';
  [0, 118, 244, 370, 486].forEach((x) => {
    ctx.fillRect(x, 0, 26, 256);
  });

  // Ventilation slots (dark recesses)
  const drawSlots = (startX: number, endX: number) => {
    for (let x = startX; x < endX; x += 13) {
      for (let y = 40; y < 214; y += 34) {
        ctx.fillStyle = '#201e1d';
        ctx.fillRect(x, y, 6, 25);
        ctx.fillStyle = '#4e535a';
        ctx.fillRect(x + 6, y, 2, 25);
      }
    }
  };
  drawSlots(32, 112);
  drawSlots(150, 238);
  drawSlots(276, 364);
  drawSlots(402, 480);

  // Farm crate batch label
  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(156, 36, 66, 22);
  ctx.fillStyle = '#1954a6';
  ctx.fillRect(160, 40, 58, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Tilled agricultural soil texture
export function createSoilTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4a3525';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    const shade = Math.random();
    ctx.fillStyle =
      shade > 0.66
        ? 'rgba(110, 82, 56, 0.35)'
        : shade > 0.33
          ? 'rgba(55, 38, 24, 0.45)'
          : 'rgba(30, 20, 12, 0.4)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 4, 2 + Math.random() * 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.needsUpdate = true;
  return tex;
}

// Kraft paper "FARMERS MADE" packaging tag texture
export function createKraftPaperTagTexture(params: {
  weightKg: number;
  pricePerKg: number;
  discountAmount: number;
  finalAmount: number;
  varietySummary: string;
}): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 400;
  const ctx = canvas.getContext('2d')!;

  // Natural brown kraft paper gradient
  const grad = ctx.createLinearGradient(0, 0, 560, 400);
  grad.addColorStop(0, '#dfc396');
  grad.addColorStop(0.5, '#d1af7a');
  grad.addColorStop(1, '#c29b63');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 560, 400);

  // Subtle paper fiber speckles
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90, 60, 30, 0.08)' : 'rgba(255, 245, 225, 0.08)';
    ctx.fillRect(Math.random() * 560, Math.random() * 400, 2, 1.5);
  }

  // Folded corner shadow at bottom-right
  ctx.fillStyle = 'rgba(70, 45, 20, 0.16)';
  ctx.beginPath();
  ctx.moveTo(500, 400);
  ctx.lineTo(560, 340);
  ctx.lineTo(560, 400);
  ctx.closePath();
  ctx.fill();

  // Perforated border
  ctx.strokeStyle = '#6b4a26';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 7]);
  ctx.strokeRect(18, 18, 524, 364);
  ctx.setLineDash([]);

  // Twine eyelet hole
  ctx.fillStyle = '#5c3f20';
  ctx.beginPath();
  ctx.arc(280, 42, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5efe2';
  ctx.beginPath();
  ctx.arc(280, 42, 6, 0, Math.PI * 2);
  ctx.fill();

  // Header
  ctx.fillStyle = '#1d1a16';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FARMERS MADE', 280, 96);

  ctx.fillStyle = '#a82218';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('FRESH FARM TOMATOES', 280, 124);

  // Divider line
  ctx.strokeStyle = 'rgba(80, 52, 24, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 142);
  ctx.lineTo(512, 142);
  ctx.stroke();

  // Line items
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3b2814';
  ctx.font = '600 21px sans-serif';
  ctx.fillText(params.varietySummary.slice(0, 34), 48, 178);

  ctx.font = '600 22px monospace';
  ctx.fillText(`Weight:   ${params.weightKg.toFixed(2)} KG`, 48, 218);
  ctx.fillText(`Price:    ₹${params.pricePerKg.toFixed(0)}/KG`, 48, 250);
  ctx.fillStyle = '#24582f';
  ctx.fillText(`Discount: -₹${params.discountAmount.toFixed(2)}`, 48, 282);

  // Total highlight box
  ctx.fillStyle = '#1d1a16';
  ctx.fillRect(48, 300, 464, 46);
  ctx.fillStyle = '#fffaf0';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`TOTAL:    ₹${params.finalAmount.toFixed(2)}`, 66, 332);

  // Footer tagline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4e361c';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('"Freshly Packed. Direct From Farmers."', 280, 370);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
