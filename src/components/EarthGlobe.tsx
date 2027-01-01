import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry, Position } from 'geojson';
import landData from 'world-atlas/land-50m.json';
import { Globe, Pause, Play, RotateCcw } from 'lucide-react';
import type { NetworkArc, NetworkNode } from '../data/portfolioData';

export type GlobeViewPreset = 'global' | 'india' | 'europe' | 'americas';
export type ArcFilter = 'all' | 'telemetry' | 'alert';

interface EarthGlobeProps {
  nodes: NetworkNode[];
  arcs: NetworkArc[];
  className?: string;
}

const EARTH_RADIUS = 1.65;

// Pre-allocated math helpers outside animation loop
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();

function latLonToVec3(latDeg: number, lonDeg: number, radius: number, out = new THREE.Vector3()): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

const VIEW_PRESETS: Record<GlobeViewPreset, { label: string; lat: number; lon: number; dist: number }> = {
  global: { label: 'Global', lat: 18, lon: 74, dist: 5.25 },
  india: { label: 'India', lat: 16, lon: 78, dist: 4.55 },
  europe: { label: 'Europe', lat: 46, lon: 14, dist: 4.65 },
  americas: { label: 'Americas', lat: 24, lon: -72, dist: 5.1 },
};

// Fast seamless-in-longitude hash noise for organic biomes, terrain bump & clouds
function hash2(ix: number, iy: number) {
  const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number, periodX: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;
  const a = hash2(x0, iy);
  const b = hash2(x1, iy);
  const c = hash2(x0, iy + 1);
  const d = hash2(x1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(u: number, v: number, baseFreqX: number, baseFreqY: number, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let fx = baseFreqX;
  let fy = baseFreqY;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(u * fx, v * fy, Math.round(fx)) * amp;
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

function clampByte(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function drawRing(ctx: CanvasRenderingContext2D, ring: Position[], width: number, height: number) {
  if (ring.length < 2) return;
  let prevLon = ring[0][0];
  ctx.moveTo(((ring[0][0] + 180) / 360) * width, ((90 - ring[0][1]) / 180) * height);
  for (let i = 1; i < ring.length; i++) {
    const lon = ring[i][0];
    const lat = ring[i][1];
    const x = ((lon + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    if (Math.abs(lon - prevLon) > 180) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    prevLon = lon;
  }
}

// Major real-world city light clusters (lon, lat, intensity) for NASA Black Marble night-side realism
const CITY_LIGHTS: Array<[number, number, number]> = [
  [77.59, 12.97, 1.0], // Bangalore
  [72.88, 19.07, 0.96], // Mumbai
  [77.21, 28.61, 1.0], // Delhi
  [80.27, 13.08, 0.88], // Chennai
  [78.48, 17.38, 0.85], // Hyderabad
  [88.36, 22.57, 0.82], // Kolkata
  [72.57, 23.02, 0.78], // Ahmedabad
  [73.86, 18.52, 0.76], // Pune
  [76.27, 9.93, 0.7], // Kochi
  [103.82, 1.35, 0.98], // Singapore
  [100.5, 13.75, 0.78], // Bangkok
  [106.85, -6.21, 0.82], // Jakarta
  [120.98, 14.6, 0.78], // Manila
  [114.17, 22.32, 0.98], // Hong Kong
  [121.47, 31.23, 1.0], // Shanghai
  [116.4, 39.9, 0.98], // Beijing
  [126.97, 37.56, 0.94], // Seoul
  [139.69, 35.69, 1.0], // Tokyo
  [135.5, 34.69, 0.88], // Osaka
  [151.21, -33.87, 0.84], // Sydney
  [144.96, -37.81, 0.74], // Melbourne
  [55.27, 25.2, 0.95], // Dubai
  [46.67, 24.71, 0.76], // Riyadh
  [51.39, 35.69, 0.74], // Tehran
  [31.24, 30.04, 0.9], // Cairo
  [3.38, 6.52, 0.72], // Lagos
  [28.04, -26.2, 0.74], // Johannesburg
  [37.62, 55.75, 0.9], // Moscow
  [30.36, 59.93, 0.74], // St Petersburg
  [28.98, 41.01, 0.84], // Istanbul
  [13.4, 52.52, 0.88], // Berlin
  [8.68, 50.11, 0.88], // Frankfurt
  [4.9, 52.37, 0.86], // Amsterdam
  [2.35, 48.86, 0.98], // Paris
  [-0.13, 51.51, 1.0], // London
  [-3.7, 40.42, 0.82], // Madrid
  [9.19, 45.46, 0.86], // Milan
  [12.5, 41.9, 0.82], // Rome
  [-74.0, 40.71, 1.0], // New York
  [-71.06, 42.36, 0.82], // Boston
  [-77.04, 38.9, 0.88], // DC / Virginia
  [-80.19, 25.76, 0.8], // Miami
  [-84.39, 33.75, 0.82], // Atlanta
  [-87.63, 41.88, 0.88], // Chicago
  [-96.8, 32.78, 0.82], // Dallas
  [-95.36, 29.76, 0.82], // Houston
  [-118.24, 34.05, 0.96], // LA
  [-122.42, 37.77, 0.88], // SF
  [-122.33, 47.61, 0.78], // Seattle
  [-79.38, 43.65, 0.84], // Toronto
  [-46.63, -23.55, 0.9], // São Paulo
  [-43.17, -22.91, 0.82], // Rio
  [-58.38, -34.6, 0.78], // Buenos Aires
  [-99.13, 19.43, 0.86], // Mexico City
];

function createRealisticEarthTextures(maxAnisotropy: number) {
  const width = 2048;
  const height = 1024;

  // 1. Build crisp land silhouette mask from real world-atlas 50m coastlines
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mCtx = maskCanvas.getContext('2d')!;
  mCtx.fillStyle = '#000000';
  mCtx.fillRect(0, 0, width, height);

  const topo = landData as unknown as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land) as FeatureCollection<Geometry>;

  mCtx.fillStyle = '#ffffff';
  for (const feat of land.features) {
    const geom = feat.geometry;
    if (!geom) continue;
    mCtx.beginPath();
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) drawRing(mCtx, ring, width, height);
    } else if (geom.type === 'MultiPolygon') {
      for (const polygon of geom.coordinates) {
        for (const ring of polygon) drawRing(mCtx, ring, width, height);
      }
    }
    mCtx.fill();
  }

  // 2. Render procedural biome & ocean shading at 1024x512 for speed, then blend with crisp mask
  const bw = 1024;
  const bh = 512;
  const biomeCanvas = document.createElement('canvas');
  biomeCanvas.width = bw;
  biomeCanvas.height = bh;
  const bCtx = biomeCanvas.getContext('2d')!;
  const biomeImg = bCtx.createImageData(bw, bh);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = bw;
  roughCanvas.height = bh;
  const rCtx = roughCanvas.getContext('2d')!;
  const roughImg = rCtx.createImageData(bw, bh);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = bw;
  bumpCanvas.height = bh;
  const bpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bpCtx.createImageData(bw, bh);

  // Sample downscaled land mask for fast pixel classification
  const smallMaskCanvas = document.createElement('canvas');
  smallMaskCanvas.width = bw;
  smallMaskCanvas.height = bh;
  const smCtx = smallMaskCanvas.getContext('2d')!;
  smCtx.drawImage(maskCanvas, 0, 0, bw, bh);
  const smData = smCtx.getImageData(0, 0, bw, bh).data;

  for (let y = 0; y < bh; y++) {
    const v = y / bh;
    const lat = 90 - v * 180;
    const absLat = Math.abs(lat);
    for (let x = 0; x < bw; x++) {
      const u = x / bw;
      const lon = u * 360 - 180;
      const idx = (y * bw + x) * 4;
      const isLand = smData[idx] > 115;

      const n1 = fbm(u, v, 10, 5, 4);
      const n2 = fbm(u + 0.37, v + 0.19, 24, 12, 3);

      if (!isLand) {
        // Rich satellite-grade deep ocean trenches with natural sapphire gradients
        const eq = Math.max(0, 1 - absLat / 80);
        const depth = n1 * 0.62 + n2 * 0.38;
        const trench = Math.max(0, 0.45 - n1) * 1.4;
        const r = lerp(3, 12, eq) + depth * 8 - trench * 4;
        const g = lerp(18, 52, eq) + depth * 19 - trench * 9;
        const b = lerp(46, 106, eq) + depth * 34 - trench * 14;
        biomeImg.data[idx] = clampByte(r);
        biomeImg.data[idx + 1] = clampByte(g);
        biomeImg.data[idx + 2] = clampByte(b);
        biomeImg.data[idx + 3] = 255;

        // Water mask: bright (255) = glossy ocean for realistic sunglint
        roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = 255;
        roughImg.data[idx + 3] = 255;

        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = 24;
        bumpImg.data[idx + 3] = 255;
      } else {
        // Realistic land biomes by latitude, noise & regional arid belts
        const polar = Math.max(0, (absLat - 64) / 20);
        const isGreenland = lon > -72 && lon < -12 && lat > 60;
        const ice = Math.min(1, Math.max(polar + (n1 - 0.52) * 0.36, isGreenland ? (lat - 58) / 13 : 0));

        // Authentic desert belt (Sahara, Arabia, Central Asia, Outback, SW US)
        const sahara = lat > 14 && lat < 34 && lon > -17 && lon < 60;
        const outback = lat < -19 && lat > -32 && lon > 116 && lon < 144;
        const centralAsia = lat > 34 && lat < 48 && lon > 52 && lon < 108;
        const swUs = lat > 26 && lat < 38 && lon > -118 && lon < -100;
        const aridBase = sahara || outback || centralAsia || swUs ? 0.78 : Math.max(0, 1 - Math.abs(absLat - 26) / 14) * 0.25;
        const arid = Math.min(1, Math.max(0, aridBase + (n2 - 0.48) * 0.44));

        // Natural Blue Marble olive/emerald forest base
        let r = lerp(24, 56, n1);
        let g = lerp(58, 96, n1);
        let b = lerp(30, 50, n1);

        // Tropical lush darkening near equator
        if (absLat < 16) {
          const trop = 1 - absLat / 16;
          r = lerp(r, 15, trop * 0.5);
          g = lerp(g, 60, trop * 0.42);
          b = lerp(b, 24, trop * 0.35);
        }

        // Boreal muted taiga further north
        if (lat > 48 && lat < 68) {
          const boreal = (lat - 48) / 20;
          r = lerp(r, 34, boreal * 0.4);
          g = lerp(g, 64, boreal * 0.35);
          b = lerp(b, 42, boreal * 0.35);
        }

        // Blend desert sands
        r = lerp(r, 178 + (n2 - 0.5) * 34, arid * 0.88);
        g = lerp(g, 150 + (n2 - 0.5) * 28, arid * 0.88);
        b = lerp(b, 102 + (n2 - 0.5) * 24, arid * 0.88);

        // Himalayas / Andes elevation & snow ridges
        const isHimalaya = lat > 26 && lat < 38 && lon > 70 && lon < 104;
        const isAndes = lon > -78 && lon < -66 && lat < 10 && lat > -50;
        const ridgeBoost = isHimalaya ? 0.24 : isAndes ? 0.16 : 0;
        const mtn = Math.max(0, (n2 + ridgeBoost - 0.6) / 0.28) * (1 - ice);
        r = lerp(r, 128, Math.min(1, mtn * 0.72));
        g = lerp(g, 122, Math.min(1, mtn * 0.72));
        b = lerp(b, 114, Math.min(1, mtn * 0.72));
        if (mtn > 0.76 && (isHimalaya || isAndes)) {
          const snow = (mtn - 0.76) * 3.0;
          r = lerp(r, 228, Math.min(1, snow));
          g = lerp(g, 236, Math.min(1, snow));
          b = lerp(b, 244, Math.min(1, snow));
        }

        // Polar ice & snowcaps
        if (ice > 0.05) {
          r = lerp(r, 224, Math.min(1, ice * 1.32));
          g = lerp(g, 234, Math.min(1, ice * 1.32));
          b = lerp(b, 246, Math.min(1, ice * 1.32));
        }

        biomeImg.data[idx] = clampByte(r);
        biomeImg.data[idx + 1] = clampByte(g);
        biomeImg.data[idx + 2] = clampByte(b);
        biomeImg.data[idx + 3] = 255;

        // Water mask: dark (0) = matte continent
        roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = 0;
        roughImg.data[idx + 3] = 255;

        const elev = clampByte(88 + (n1 * 85 + n2 * 82) + ridgeBoost * 180);
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = elev;
        bumpImg.data[idx + 3] = 255;
      }
    }
  }

  bCtx.putImageData(biomeImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);
  bpCtx.putImageData(bumpImg, 0, 0);

  // 3. Final high-res natural albedo canvas with soft shallow turquoise coastal shelf
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d')!;
  cCtx.drawImage(biomeCanvas, 0, 0, width, height);

  cCtx.save();
  cCtx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
  cCtx.lineWidth = 4.2;
  cCtx.lineJoin = 'round';
  for (const feat of land.features) {
    const geom = feat.geometry;
    if (!geom) continue;
    cCtx.beginPath();
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) drawRing(cCtx, ring, width, height);
    } else if (geom.type === 'MultiPolygon') {
      for (const polygon of geom.coordinates) {
        for (const ring of polygon) drawRing(cCtx, ring, width, height);
      }
    }
    cCtx.stroke();
  }
  cCtx.restore();

  // 4. Warm golden NASA Black Marble night-side city lights
  const emCanvas = document.createElement('canvas');
  emCanvas.width = 1024;
  emCanvas.height = 512;
  const eCtx = emCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 1024, 512);

  // Faint warm road corridors between neighboring cities
  eCtx.save();
  eCtx.lineWidth = 0.85;
  for (let i = 0; i < CITY_LIGHTS.length; i++) {
    const [lonA, latA] = CITY_LIGHTS[i];
    for (let j = i + 1; j < CITY_LIGHTS.length; j++) {
      const [lonB, latB] = CITY_LIGHTS[j];
      const d = Math.hypot(lonA - lonB, latA - latB);
      if (d < 16) {
        const ax = ((lonA + 180) / 360) * 1024;
        const ay = ((90 - latA) / 180) * 512;
        const bx = ((lonB + 180) / 360) * 1024;
        const by = ((90 - latB) / 180) * 512;
        eCtx.strokeStyle = `rgba(255, 198, 112, ${(1 - d / 16) * 0.28})`;
        eCtx.beginPath();
        eCtx.moveTo(ax, ay);
        eCtx.lineTo(bx, by);
        eCtx.stroke();
      }
    }
  }
  eCtx.restore();

  for (const [lon, lat, intensity] of CITY_LIGHTS) {
    const cx = ((lon + 180) / 360) * 1024;
    const cy = ((90 - lat) / 180) * 512;
    const rad = 11.5 * intensity;
    const grad = eCtx.createRadialGradient(cx, cy, 0.4, cx, cy, rad);
    grad.addColorStop(0, `rgba(255, 232, 178, ${intensity})`);
    grad.addColorStop(0.24, `rgba(255, 196, 104, ${0.7 * intensity})`);
    grad.addColorStop(0.55, `rgba(235, 146, 60, ${0.22 * intensity})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    eCtx.fillStyle = grad;
    eCtx.beginPath();
    eCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    eCtx.fill();
  }

  // Scattered subtle city constellations inside landmasses
  eCtx.save();
  for (let i = 0; i < 950; i++) {
    const rx = Math.floor(hash2(i, 7.1) * 1024);
    const ry = Math.floor(hash2(i, 19.3) * 512);
    const idx = (ry * 1024 + rx) * 4;
    const lat = 90 - (ry / 512) * 180;
    if (smData[idx] > 180 && Math.abs(lat) < 60 && Math.abs(lat) > 5) {
      const sz = hash2(i, 3.7) > 0.72 ? 1.8 : 1.1;
      eCtx.fillStyle = `rgba(255, 212, 136, ${(0.32 + hash2(i, 11.3) * 0.5).toFixed(2)})`;
      eCtx.fillRect(rx, ry, sz, sz);
    }
  }
  eCtx.restore();

  // 5. Realistic natural white drifting clouds
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const clCtx = cloudCanvas.getContext('2d')!;
  const clImg = clCtx.createImageData(1024, 512);
  for (let y = 0; y < 512; y++) {
    const v = y / 512;
    const latBands = 0.62 + 0.38 * Math.sin(v * Math.PI * 6.0);
    for (let x = 0; x < 1024; x++) {
      const u = x / 1024;
      const wisp = fbm(u + 0.13, v + 0.42, 7, 5, 4);
      const swirl = fbm(u + wisp * 0.18, v + wisp * 0.11, 16, 9, 4);
      const detail = fbm(u - swirl * 0.08, v + 0.21, 28, 14, 2);
      const raw = (swirl * 0.74 + detail * 0.26) * latBands;
      const alpha = Math.max(0, (raw - 0.44) * 2.85);
      const idx = (y * 1024 + x) * 4;
      clImg.data[idx] = 244;
      clImg.data[idx + 1] = 248;
      clImg.data[idx + 2] = 255;
      clImg.data[idx + 3] = clampByte(Math.min(1, alpha) * 210);
    }
  }
  clCtx.putImageData(clImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;

  const waterMap = new THREE.CanvasTexture(roughCanvas);
  waterMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.anisotropy = maxAnisotropy;

  return { colorMap, waterMap, bumpMap, emissiveMap, cloudMap };
}

function createDeepSpaceStars() {
  const count = 1600;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 14 + Math.random() * 28;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const temp = Math.random();
    const brightness = 0.55 + Math.random() * 0.45;
    if (temp > 0.78) {
      // Cool blue giant star tint
      colors[i * 3] = brightness * 0.78;
      colors[i * 3 + 1] = brightness * 0.89;
      colors[i * 3 + 2] = brightness;
    } else if (temp < 0.16) {
      // Subtle warm golden star tint
      colors[i * 3] = brightness;
      colors[i * 3 + 1] = brightness * 0.9;
      colors[i * 3 + 2] = brightness * 0.76;
    } else {
      colors[i * 3] = brightness * 0.95;
      colors[i * 3 + 1] = brightness * 0.97;
      colors[i * 3 + 2] = brightness;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.055,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    sizeAttenuation: true,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

export default function EarthGlobe({ nodes, arcs, className = '' }: EarthGlobeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(nodes[0] ?? null);
  const [arcFilter, setArcFilter] = useState<ArcFilter>('all');
  const [autoRotate, setAutoRotate] = useState(true);
  const [activePreset, setActivePreset] = useState<GlobeViewPreset>('global');
  const [webglError, setWebglError] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  const arcFilterRef = useRef(arcFilter);
  const presetTriggerRef = useRef<{ preset: GlobeViewPreset; active: boolean }>({
    preset: 'global',
    active: false,
  });
  const selectNodeRef = useRef(setSelectedNode);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    arcFilterRef.current = arcFilter;
  }, [arcFilter]);

  useEffect(() => {
    selectNodeRef.current = setSelectedNode;
  }, []);

  const handleSelectPreset = (preset: GlobeViewPreset) => {
    setActivePreset(preset);
    presetTriggerRef.current = { preset, active: true };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 560;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x04060a, 0);

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 120);
    latLonToVec3(VIEW_PRESETS.global.lat, VIEW_PRESETS.global.lon, VIEW_PRESETS.global.dist, camera.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.rotateSpeed = 0.6;

    const onControlStart = () => {
      presetTriggerRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Realistic orbital sunlight + subtle cool space fill
    scene.add(new THREE.HemisphereLight(0xbfdfff, 0x0b1220, 0.52));
    const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.85);
    sunLight.position.set(8, 3.8, 6.5);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.05);
    rimLight.position.set(-7, 2.5, -6);
    scene.add(rimLight);

    const stars = createDeepSpaceStars();
    scene.add(stars);

    // Tilted Earth Axis Group (authentic 14° visual axial tilt)
    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = THREE.MathUtils.degToRad(14);
    scene.add(globeGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { colorMap, waterMap, bumpMap, emissiveMap, cloudMap } = createRealisticEarthTextures(maxAniso);

    // Fixed orbital sunlight direction in world space (dramatic ISS crescent illumination)
    const sunDirWorld = new THREE.Vector3(0.84, 0.34, 0.42).normalize();

    // 1. Photorealistic Earth Surface Shader (true day/night terminator, twilight glow, ocean sunglint & night-only city lights)
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 96, 96);
    const earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorMap: { value: colorMap },
        uWaterMap: { value: waterMap },
        uBumpMap: { value: bumpMap },
        uCityMap: { value: emissiveMap },
        uSunDir: { value: sunDirWorld },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uColorMap;
        uniform sampler2D uWaterMap;
        uniform sampler2D uBumpMap;
        uniform sampler2D uCityMap;
        uniform vec3 uSunDir;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);

          vec3 albedo = texture2D(uColorMap, vUv).rgb;
          float waterMask = texture2D(uWaterMap, vUv).r;
          vec3 cityLights = texture2D(uCityMap, vUv).rgb;

          // Subtle terrain relief shading from elevation bump derivatives
          float h = texture2D(uBumpMap, vUv).r;
          float hR = texture2D(uBumpMap, vUv + vec2(0.001, 0.0)).r;
          float hU = texture2D(uBumpMap, vUv + vec2(0.0, 0.002)).r;
          float relief = clamp((h - hR) * 2.2 + (h - hU) * 1.4, -0.18, 0.22) * (1.0 - waterMask);

          float NdotL = dot(N, L);
          float dayFactor = smoothstep(-0.14, 0.22, NdotL);
          float diffuse = max(NdotL, 0.0);

          // Warm sunset twilight glow along the day/night terminator
          float twilight = smoothstep(-0.22, 0.02, NdotL) * (1.0 - smoothstep(0.02, 0.28, NdotL));
          vec3 twilightColor = vec3(1.0, 0.48, 0.16) * twilight * 0.28;

          vec3 nightAmbient = albedo * vec3(0.06, 0.095, 0.165);
          vec3 dayLit = (albedo * (0.3 + diffuse * 1.2 + relief)) + twilightColor;

          // Realistic ocean sunglint
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 48.0) * waterMask * dayFactor;
          vec3 oceanGlint = vec3(0.9, 0.96, 1.0) * spec * 0.65;

          // Warm golden city lights strictly on the dark night side
          float nightMask = smoothstep(0.12, -0.22, NdotL);
          vec3 nightGlow = cityLights * (1.0 - waterMask * 0.85) * nightMask * 1.42;

          // Natural Rayleigh blue atmospheric limb scattering
          float rim = pow(1.0 - max(0.0, dot(N, V)), 3.2);
          float rimSun = smoothstep(-0.25, 0.55, NdotL);
          vec3 atmoRim = vec3(0.28, 0.68, 1.0) * rim * (0.16 + 0.72 * rimSun);

          vec3 color = mix(nightAmbient, dayLit, dayFactor) + oceanGlint + nightGlow + atmoRim;
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // 2. Soft Cloud Drop-Shadow Layer
    const cloudShadowGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.005, 64, 64);
    const cloudShadowMat = new THREE.MeshBasicMaterial({
      map: cloudMap,
      color: 0x020611,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    const cloudShadowMesh = new THREE.Mesh(cloudShadowGeo, cloudShadowMat);
    globeGroup.add(cloudShadowMesh);

    // 3. Drifting Realistic White Cloud Layer lit by the sun
    const cloudGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.018, 64, 64);
    const cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uCloudMap: { value: cloudMap },
        uSunDir: { value: sunDirWorld },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uCloudMap;
        uniform vec3 uSunDir;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vec4 c = texture2D(uCloudMap, vUv);
          float NdotL = dot(normalize(vWorldNormal), normalize(uSunDir));
          float day = smoothstep(-0.18, 0.28, NdotL);
          float twilight = smoothstep(-0.22, 0.04, NdotL) * (1.0 - smoothstep(0.04, 0.28, NdotL));
          vec3 col = mix(vec3(0.09, 0.13, 0.22), vec3(0.97, 0.98, 1.0), day);
          col += vec3(1.0, 0.56, 0.28) * twilight * 0.2;
          gl_FragColor = vec4(col, c.a * mix(0.26, 0.72, day));
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    globeGroup.add(cloudMesh);

    // 4. Outer Natural Blue Atmospheric Horizon Halo
    const outerAtmoGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.15, 64, 64);
    const outerAtmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDirWorld },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vWorldNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vWorldNormal;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = pow(0.68 - dot(vNormal, viewDir), 3.8);
          fresnel = clamp(fresnel, 0.0, 1.0);
          float sunWrap = smoothstep(-0.35, 0.65, dot(normalize(vWorldNormal), normalize(uSunDir)));
          vec3 halo = mix(vec3(0.09, 0.24, 0.52), vec3(0.32, 0.74, 1.0), sunWrap) * fresnel;
          gl_FragColor = vec4(halo, fresnel * (0.34 + 0.58 * sunWrap));
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    globeGroup.add(new THREE.Mesh(outerAtmoGeo, outerAtmoMat));

    // Clean minimalist City Node Beacons (no cluttered sci-fi rings)
    const nodePosMap = new Map<string, THREE.Vector3>();
    const pickTargets: THREE.Mesh[] = [];

    const baseRingGeo = new THREE.RingGeometry(0.016, 0.028, 24);
    const dotGeo = new THREE.SphereGeometry(0.015, 12, 12);
    const hitGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    const hubCoreMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const linkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const alertMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const ringLinkMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
    const ringAlertMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });

    nodes.forEach((node) => {
      const surfacePos = latLonToVec3(node.lat, node.lon, EARTH_RADIUS * 1.006);
      nodePosMap.set(node.id, surfacePos);

      const markerGroup = new THREE.Group();
      markerGroup.position.copy(surfacePos);
      _quat.setFromUnitVectors(_up, _vecA.copy(surfacePos).normalize());
      markerGroup.quaternion.copy(_quat);

      const isAlert = node.kind === 'alert';
      const isHub = node.kind === 'hub';

      const bRing = new THREE.Mesh(baseRingGeo, isAlert ? ringAlertMat : ringLinkMat);
      bRing.rotation.x = -Math.PI / 2;
      bRing.position.y = 0.004;
      if (isHub) bRing.scale.setScalar(1.65);
      markerGroup.add(bRing);

      const dot = new THREE.Mesh(dotGeo, isAlert ? alertMat : isHub ? hubCoreMat : linkMat);
      dot.position.y = isHub ? 0.026 : 0.014;
      dot.scale.setScalar(isHub ? 1.4 : 0.95);
      markerGroup.add(dot);

      const hitProxy = new THREE.Mesh(hitGeo, hitMat);
      hitProxy.position.y = 0.025;
      hitProxy.layers.set(1);
      hitProxy.userData = { node };
      markerGroup.add(hitProxy);
      pickTargets.push(hitProxy);

      globeGroup.add(markerGroup);
    });

    // Subtle realistic satellite network arcs with clean traveling light pulses
    interface ArcVisual {
      type: 'telemetry' | 'alert';
      tube: THREE.Mesh;
      packet: THREE.Mesh;
      tail: THREE.Mesh;
      curve: THREE.CatmullRomCurve3;
      speed: number;
      phase: number;
    }

    const arcVisuals: ArcVisual[] = [];
    const arcLinkMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.34, depthWrite: false });
    const arcAlertMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.42, depthWrite: false });
    const packetGeo = new THREE.SphereGeometry(0.014, 10, 10);
    const tailGeo = new THREE.SphereGeometry(0.0085, 8, 8);
    const packetWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const packetAmberMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const tailLinkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 });
    const tailAlertMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 });

    arcs.forEach((arc, idx) => {
      const fromPos = nodePosMap.get(arc.from);
      const toPos = nodePosMap.get(arc.to);
      if (!fromPos || !toPos) return;

      const mid1 = _vecA.copy(fromPos).lerp(toPos, 0.25).normalize().multiplyScalar(EARTH_RADIUS + arc.arcHeight * 0.72);
      const midTop = _vecB.copy(fromPos).lerp(toPos, 0.5).normalize().multiplyScalar(EARTH_RADIUS + arc.arcHeight);
      const mid2 = _vecC.copy(fromPos).lerp(toPos, 0.75).normalize().multiplyScalar(EARTH_RADIUS + arc.arcHeight * 0.72);

      const curve = new THREE.CatmullRomCurve3([fromPos.clone(), mid1.clone(), midTop.clone(), mid2.clone(), toPos.clone()]);
      const tubeGeo = new THREE.TubeGeometry(curve, 52, arc.type === 'alert' ? 0.0034 : 0.0026, 5, false);
      const tube = new THREE.Mesh(tubeGeo, arc.type === 'alert' ? arcAlertMat : arcLinkMat);
      globeGroup.add(tube);

      const packet = new THREE.Mesh(packetGeo, arc.type === 'alert' ? packetAmberMat : packetWhiteMat);
      const tail = new THREE.Mesh(tailGeo, arc.type === 'alert' ? tailAlertMat : tailLinkMat);
      globeGroup.add(packet);
      globeGroup.add(tail);

      arcVisuals.push({
        type: arc.type,
        tube,
        packet,
        tail,
        curve,
        speed: arc.speed,
        phase: (idx * 0.37) % 1,
      });
    });

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let lastPointerMove = 0;
    const updatePointerCoords = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastPointerMove < 40) return;
      lastPointerMove = now;
      updatePointerCoords(e);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointerCoords(e);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length > 0) {
        selectNodeRef.current(hits[0].object.userData.node as NetworkNode);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Smooth continuous full 360° automatic rotation of realistic Earth & drifting clouds
      if (autoRotateRef.current && !presetTriggerRef.current.active) {
        globeGroup.rotation.y = (globeGroup.rotation.y + dt * 0.16) % (Math.PI * 2);
      }
      cloudMesh.rotation.y += dt * 0.025;
      cloudShadowMesh.rotation.y = cloudMesh.rotation.y + 0.012;
      stars.rotation.y += dt * 0.004;

      if (presetTriggerRef.current.active) {
        const p = VIEW_PRESETS[presetTriggerRef.current.preset];
        const targetLon = p.lon + THREE.MathUtils.radToDeg(globeGroup.rotation.y);
        latLonToVec3(p.lat, targetLon, p.dist, _targetCamPos);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 4.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 4.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 4.2, dt);
        if (camera.position.distanceTo(_targetCamPos) < 0.03) {
          presetTriggerRef.current.active = false;
        }
      }

      const filter = arcFilterRef.current;
      for (let i = 0; i < arcVisuals.length; i++) {
        const v = arcVisuals[i];
        const visible = filter === 'all' || filter === v.type;
        v.tube.visible = visible;
        v.packet.visible = visible;
        v.tail.visible = visible;
        if (visible) {
          v.phase = (v.phase + dt * v.speed) % 1;
          v.curve.getPointAt(v.phase, _vecA);
          v.packet.position.copy(_vecA);
          v.curve.getPointAt((v.phase - 0.032 + 1) % 1, _vecB);
          v.tail.position.copy(_vecB);
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      colorMap.dispose();
      waterMap.dispose();
      bumpMap.dispose();
      emissiveMap.dispose();
      cloudMap.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [nodes, arcs]);

  return (
    <div className={`relative flex h-full w-full flex-col ${className}`}>
      {/* Unobstructed Photorealistic 3D Earth Viewport */}
      <div className="relative min-h-[380px] flex-1 sm:min-h-[460px] lg:min-h-[520px]">
        <div
          ref={mountRef}
          className="h-full w-full"
          aria-label="Realistic automatically rotating 3D Earth with live orbital network routes"
        />

        {webglError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#080C14] px-6 text-center">
            <Globe className="mb-3 h-10 w-10 text-[#38BDF8]" />
            <p className="text-sm font-medium text-white">Interactive Earth unavailable on this browser.</p>
          </div>
        )}

        {/* Quiet minimal selected node caption */}
        {selectedNode && (
          <div className="absolute bottom-3 left-3 z-10 max-w-xs rounded-2xl border border-white/10 bg-[#05080F]/88 px-4 py-3 sm:bottom-4 sm:left-4">
            <p className="font-mono text-[11px] text-[#94A3B8]">
              {selectedNode.city}, {selectedNode.country}{' '}
              <span className="text-[#38BDF8]">· {selectedNode.kind === 'alert' ? 'Sim Alert' : 'Node'}</span>
            </p>
            <p className="mt-0.5 text-xs font-medium text-white">{selectedNode.role}</p>
          </div>
        )}
      </div>

      {/* Whisper-quiet ultra-modern control bar below Earth */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-between">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((r) => !r)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
          >
            {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{autoRotate ? 'Auto-Rotating' : 'Paused'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectPreset('global')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            aria-label="Reset camera"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-0.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'telemetry', label: 'Links' },
              { id: 'alert', label: 'Alerts' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setArcFilter(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                arcFilter === f.id ? 'bg-white text-[#04060A]' : 'text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-1 sm:flex">
          {(Object.keys(VIEW_PRESETS) as GlobeViewPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectPreset(key)}
              className={`rounded-full px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                activePreset === key
                  ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {VIEW_PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
