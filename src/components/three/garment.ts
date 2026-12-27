import * as THREE from "three";

/**
 * Procedural garment geometry — an oversized tee / hoodie silhouette drawn as a
 * 2D pattern, extruded, then bulged along Z so it reads as a padded, worn
 * object rather than a flat cut-out. All cloth folds are generated from a
 * deterministic hash so the shape is stable between renders.
 */

export type GarmentKind = "tee" | "hoodie";

function hash(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

function buildShape(kind: GarmentKind) {
  const s = new THREE.Shape();
  const hoodie = kind === "hoodie";

  // shoulder / neck
  const neckHalf = hoodie ? 12 : 11;
  const shoulderX = hoodie ? 27 : 25;
  const shoulderY = hoodie ? 34 : 33;
  // sleeve
  const sleeveOut = hoodie ? 46 : 44;
  const sleeveTopY = hoodie ? 22 : 20;
  const sleeveEndY = hoodie ? -6 : 2;
  const sleeveInnerY = hoodie ? -2 : 6;
  const armX = hoodie ? 27 : 26;
  // body
  const hemY = hoodie ? -42 : -36;
  const hemX = hoodie ? 30 : 28;

  s.moveTo(-neckHalf, 35);
  s.quadraticCurveTo(0, hoodie ? 26 : 27, neckHalf, 35);
  s.lineTo(shoulderX, shoulderY);
  s.lineTo(sleeveOut, sleeveTopY);
  s.lineTo(sleeveOut - 8, sleeveEndY);
  s.lineTo(armX + 4, sleeveInnerY);
  s.lineTo(hemX, hemY + 4);
  s.quadraticCurveTo(0, hemY - 6, -hemX, hemY + 4);
  s.lineTo(-armX - 4, sleeveInnerY);
  s.lineTo(-sleeveOut + 8, sleeveEndY);
  s.lineTo(-sleeveOut, sleeveTopY);
  s.lineTo(-shoulderX, shoulderY);
  s.closePath();
  return s;
}

export function buildGarmentGeometry(kind: GarmentKind) {
  const shape = buildShape(kind);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 9,
    bevelEnabled: true,
    bevelThickness: 3.4,
    bevelSize: 3.2,
    bevelOffset: 0,
    bevelSegments: 6,
    curveSegments: 26,
    steps: 1,
  });

  geo.translate(0, 0, -4.5);
  geo.scale(0.036, 0.036, 0.036);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = 1.7;
  const halfH = 1.55;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = THREE.MathUtils.clamp(v.x / halfW, -1.4, 1.4);
    const ny = THREE.MathUtils.clamp(v.y / halfH, -1.4, 1.4);
    // pillow bulge: strongest at the centre of the panel, zero at the seams
    const k = Math.max(0, 1 - (nx * nx * 0.55 + ny * ny * 0.4));
    const bulge = 0.45 + 1.35 * k;
    // cloth folds
    const fold =
      Math.sin(v.x * 4.1 + v.y * 1.7) * 0.06 +
      Math.sin(v.y * 6.3 - v.x * 2.2) * 0.045 +
      (hash(i) - 0.5) * 0.02;
    v.z = v.z * bulge + fold * k;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

/** Subtle woven texture used as a bump map on every garment. */
export function makeFabricBump(size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const weave =
        128 +
        Math.sin(x * 1.9) * 26 +
        Math.sin(y * 2.3) * 26 +
        (hash(x * 3.7 + y * 11.3) - 0.5) * 54;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = weave;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  return tex;
}

/** Chest print — the VINZOLA wordmark rendered to a canvas texture. */
export function makePrintTexture(lines: string[], color = "#F4F4F5") {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const size = Math.min(190, Math.floor(760 / Math.max(...lines.map((l) => l.length))));
  lines.forEach((line, i) => {
    const y = h / 2 + (i - (lines.length - 1) / 2) * (size * 1.06);
    ctx.font = `900 ${size}px Archivo, "Arial Black", sans-serif`;
    ctx.fillText(line, w / 2, y);
  });

  // hairline rule under the wordmark
  ctx.fillRect(w / 2 - 150, h / 2 + (lines.length * size) / 2 + 26, 300, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  return tex;
}

export function makeHoodGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-16, 0);
  shape.quadraticCurveTo(-20, 26, 0, 34);
  shape.quadraticCurveTo(20, 26, 16, 0);
  shape.quadraticCurveTo(0, 8, -16, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 14,
    bevelEnabled: true,
    bevelThickness: 4,
    bevelSize: 4,
    bevelSegments: 5,
    curveSegments: 24,
    steps: 1,
  });
  geo.translate(0, 0, -7);
  geo.scale(0.036, 0.036, 0.036);
  return geo;
}

export function makePocketGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-22, 12);
  shape.lineTo(22, 12);
  shape.lineTo(26, -14);
  shape.lineTo(-26, -14);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 4,
    bevelEnabled: true,
    bevelThickness: 1.6,
    bevelSize: 1.6,
    bevelSegments: 3,
    steps: 1,
  });
  geo.scale(0.036, 0.036, 0.036);
  return geo;
}
