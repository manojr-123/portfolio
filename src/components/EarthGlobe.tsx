import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry, Position } from 'geojson';
import landData from 'world-atlas/land-50m.json';
import { Pause, Play, RotateCcw, Globe } from 'lucide-react';
import type { NetworkArc, NetworkNode } from '../data/portfolioData';

export type ArcFilter = 'all' | 'alert' | 'telemetry';

interface EarthGlobeProps {
  nodes: NetworkNode[];
  arcs: NetworkArc[];
  className?: string;
}

const EARTH_RADIUS = 1.42;
const ORBIT_RING_OUTER = EARTH_RADIUS * 1.38;
const FOV_DEG = 38;
// Ensure the entire Earth + tilted golden orbital rings fit cleanly inside the square frame
const FIT_DIST = ((ORBIT_RING_OUTER * 1.03) / Math.sin(THREE.MathUtils.degToRad(FOV_DEG / 2))) * 1.02;

// Major populated regions for realistic golden city-light clusters
const CITY_LIGHT_HUBS: Array<[number, number, number]> = [
  // [lat, lon, clusterIntensity]
  [12.97, 77.59, 1.0], // Bangalore
  [19.07, 72.87, 0.95], // Mumbai
  [28.61, 77.21, 1.0], // Delhi
  [22.57, 88.36, 0.85], // Kolkata
  [13.08, 80.27, 0.8], // Chennai
  [17.38, 78.48, 0.8], // Hyderabad
  [1.35, 103.82, 0.95], // Singapore
  [3.14, 101.68, 0.7], // KL
  [13.75, 100.5, 0.75], // Bangkok
  [22.32, 114.17, 1.0], // Hong Kong
  [31.23, 121.47, 1.0], // Shanghai
  [39.9, 116.4, 1.0], // Beijing
  [35.68, 139.65, 1.0], // Tokyo
  [37.56, 126.97, 0.95], // Seoul
  [25.2, 55.27, 0.95], // Dubai
  [24.71, 46.67, 0.8], // Riyadh
  [30.04, 31.24, 0.95], // Cairo
  [41.01, 28.97, 0.9], // Istanbul
  [55.75, 37.62, 0.95], // Moscow
  [52.52, 13.4, 0.9], // Berlin
  [50.11, 8.68, 0.95], // Frankfurt
  [48.85, 2.35, 1.0], // Paris
  [51.51, -0.13, 1.0], // London
  [40.42, -3.7, 0.8], // Madrid
  [41.9, 12.49, 0.85], // Rome
  [52.37, 4.9, 0.85], // Amsterdam
  [59.33, 18.06, 0.7], // Stockholm
  [40.71, -74.0, 1.0], // New York
  [39.04, -77.49, 0.9], // Ashburn / DC
  [42.36, -71.06, 0.8], // Boston
  [41.88, -87.63, 0.9], // Chicago
  [29.76, -95.37, 0.9], // Houston
  [32.78, -96.8, 0.85], // Dallas
  [25.76, -80.19, 0.85], // Miami
  [34.05, -118.24, 1.0], // LA
  [37.77, -122.42, 0.95], // San Francisco
  [47.6, -122.33, 0.8], // Seattle
  [43.65, -79.38, 0.85], // Toronto
  [19.43, -99.13, 0.9], // Mexico City
  [4.71, -74.07, 0.75], // Bogota
  [-23.55, -46.63, 1.0], // Sao Paulo
  [-22.9, -43.17, 0.85], // Rio
  [-34.6, -58.38, 0.85], // Buenos Aires
  [-33.45, -70.66, 0.7], // Santiago
  [6.52, 3.38, 0.8], // Lagos
  [-26.2, 28.04, 0.8], // Johannesburg
  [-33.92, 18.42, 0.7], // Cape Town
  [-1.29, 36.82, 0.7], // Nairobi
  [-33.87, 151.21, 0.9], // Sydney
  [-37.81, 144.96, 0.8], // Melbourne
  [-31.95, 115.86, 0.6], // Perth
  [14.6, 120.98, 0.85], // Manila
  [-6.2, 106.85, 0.85], // Jakarta
];

// Deterministic pseudo-random helper so textures look crisp & consistent across reloads
function hash2(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _pointer = new THREE.Vector2();
const _downPos = { x: 0, y: 0 };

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

function drawRing(ctx: CanvasRenderingContext2D, ring: Position[], width: number, height: number) {
  if (ring.length < 2) return;
  let prevLon = ring[0][0];
  ctx.moveTo(((ring[0][0] + 180) / 360) * width, ((90 - ring[0][1]) / 180) * height);
  for (let i = 1; i < ring.length; i++) {
    const lon = ring[i][0];
    const lat = ring[i][1];
    const x = ((lon + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    if (Math.abs(lon - prevLon) > 180) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    prevLon = lon;
  }
}

function traceLandPaths(ctx: CanvasRenderingContext2D, land: FeatureCollection<Geometry>, width: number, height: number) {
  for (const feat of land.features) {
    const geom = feat.geometry;
    if (!geom) continue;
    ctx.beginPath();
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) drawRing(ctx, ring, width, height);
    } else if (geom.type === 'MultiPolygon') {
      for (const polygon of geom.coordinates) {
        for (const ring of polygon) drawRing(ctx, ring, width, height);
      }
    }
    ctx.fill();
  }
}

function strokeLandPaths(ctx: CanvasRenderingContext2D, land: FeatureCollection<Geometry>, width: number, height: number) {
  for (const feat of land.features) {
    const geom = feat.geometry;
    if (!geom) continue;
    ctx.beginPath();
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) drawRing(ctx, ring, width, height);
    } else if (geom.type === 'MultiPolygon') {
      for (const polygon of geom.coordinates) {
        for (const ring of polygon) drawRing(ctx, ring, width, height);
      }
    }
    ctx.stroke();
  }
}

/**
 * Generates the Jarvis-style dark emerald cyber Earth texture with crisp teal-emerald coastlines,
 * subtle tech latitude/longitude grid lines, and warm golden city-light clusters.
 */
function createCyberEarthTexture(maxAnisotropy: number) {
  const width = 1024;
  const height = 512;

  const topo = landData as unknown as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land) as FeatureCollection<Geometry>;

  // 1. Land silhouette mask
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mCtx = maskCanvas.getContext('2d')!;
  mCtx.fillStyle = '#000';
  mCtx.fillRect(0, 0, width, height);
  mCtx.fillStyle = '#fff';
  traceLandPaths(mCtx, land, width, height);
  const maskData = mCtx.getImageData(0, 0, width, height).data;

  // 2. Main cyber Earth texture
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep translucent emerald-obsidian ocean base
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#042019');
  oceanGrad.addColorStop(0.5, '#03130f');
  oceanGrad.addColorStop(1, '#042019');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle holographic latitude / longitude network lines
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.12)';
  ctx.lineWidth = 0.7;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Deep emerald landmass fill
  ctx.save();
  ctx.fillStyle = '#073b2d';
  traceLandPaths(ctx, land, width, height);
  ctx.restore();

  // Inner fine emerald cyber dot matrix over land for futuristic Jarvis texture
  ctx.fillStyle = 'rgba(52, 211, 153, 0.34)';
  for (let y = 4; y < height - 4; y += 5) {
    const lat = 90 - (y / height) * 180;
    const cosLat = Math.max(0.28, Math.cos(THREE.MathUtils.degToRad(lat)));
    const stepX = Math.min(18, 5 / cosLat);
    for (let x = 2; x < width; x += stepX) {
      const idx = (Math.floor(y) * width + Math.floor(x)) * 4;
      if (maskData[idx] > 120) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
  }

  // Luminous emerald outer coastline glow + sharp crisp inner rim
  ctx.save();
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  strokeLandPaths(ctx, land, width, height);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.9)';
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  strokeLandPaths(ctx, land, width, height);
  ctx.restore();

  // Subtle golden coastal edge highlights
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
  ctx.lineWidth = 0.7;
  strokeLandPaths(ctx, land, width, height);
  ctx.restore();

  // Delicate ocean cyber-web connecting distant hubs across continents
  ctx.save();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
  ctx.lineWidth = 0.65;
  for (let i = 0; i < CITY_LIGHT_HUBS.length; i += 2) {
    const [latA, lonA] = CITY_LIGHT_HUBS[i];
    const [latB, lonB] = CITY_LIGHT_HUBS[(i + 7) % CITY_LIGHT_HUBS.length];
    if (Math.abs(lonA - lonB) > 155) continue;
    const x1 = ((lonA + 180) / 360) * width;
    const y1 = ((90 - latA) / 180) * height;
    const x2 = ((lonB + 180) / 360) * width;
    const y2 = ((90 - latB) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 18, x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  // Warm golden city-light clusters (matching the Cyber Earth Network GIF aesthetic!)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  CITY_LIGHT_HUBS.forEach(([lat, lon, power], hubIdx) => {
    const cx = ((lon + 180) / 360) * width;
    const cy = ((90 - lat) / 180) * height;

    // Soft warm amber halo glow
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 13 * power + 4);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    grad.addColorStop(0.32, 'rgba(245, 158, 11, 0.42)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 13 * power + 4, 0, Math.PI * 2);
    ctx.fill();

    // Scattered crisp tiny golden pinpoint lights around each hub
    const dotCount = Math.floor(14 + power * 18);
    for (let d = 0; d < dotCount; d++) {
      const seed = hubIdx * 100 + d;
      const angle = hash2(seed) * Math.PI * 2;
      const dist = Math.pow(hash2(seed + 13), 1.4) * (16 * power + 6);
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist * 0.72;
      const ix = Math.max(0, Math.min(width - 1, Math.floor(px)));
      const iy = Math.max(0, Math.min(height - 1, Math.floor(py)));
      const onLand = maskData[(iy * width + ix) * 4] > 80;
      if (onLand || d < 5) {
        const size = d < 3 ? 1.8 : 0.9 + hash2(seed + 7) * 0.9;
        ctx.fillStyle = d % 3 === 0 ? 'rgba(255, 251, 235, 0.92)' : 'rgba(251, 191, 36, 0.78)';
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  ctx.restore();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  return map;
}

/**
 * Generates a soft radial glow texture used for subtle nebula clouds & star sprites.
 */
function createGlowSpriteTexture(innerColor: string, midColor: string) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.35, midColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a crisp curved shader tube for live cyber attack / telemetry wave arcs.
 */
function createAnimatedArcMaterial(colorHex: number, isAlert: boolean) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uHeadColor: { value: new THREE.Color(isAlert ? 0xfffbeb : 0xecfdf5) },
      uProgress: { value: 0 },
      uOpacity: { value: 1 },
      uTrail: { value: isAlert ? 0.34 : 0.42 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uHeadColor;
      uniform float uProgress;
      uniform float uOpacity;
      uniform float uTrail;
      varying vec2 vUv;

      void main() {
        float dist = uProgress - vUv.x;
        // Faint persistent route rail
        float baseRail = 0.08;
        // Glowing travelling pulse wave behind head
        float pulse = smoothstep(uTrail, 0.0, dist) * step(0.0, dist);
        // Hot bright leading spark
        float head = smoothstep(0.055, 0.0, abs(vUv.x - uProgress));
        float alpha = (baseRail + pulse * 0.92 + head * 1.1) * uOpacity;
        vec3 col = mix(uColor, uHeadColor, clamp(head * 1.2 + pulse * 0.25, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export default function EarthGlobe({ nodes, arcs, className = '' }: EarthGlobeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(nodes[0] ?? null);
  const [lastEventLabel, setLastEventLabel] = useState<string>('Global threat mesh active');
  const [arcFilter, setArcFilter] = useState<ArcFilter>('all');
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  const arcFilterRef = useRef(arcFilter);
  const resetTriggerRef = useRef(false);
  const onSelectNodeRef = useRef(setSelectedNode);
  const onEventLabelRef = useRef(setLastEventLabel);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    arcFilterRef.current = arcFilter;
  }, [arcFilter]);

  useEffect(() => {
    onSelectNodeRef.current = setSelectedNode;
    onEventLabelRef.current = setLastEventLabel;
  }, []);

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
        powerPreference: 'default',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const rect = container.getBoundingClientRect();
    const initialSide = Math.max(240, Math.min(rect.width || 440, rect.height || 440));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(initialSide, initialSide);
    renderer.setClearColor(0x010403, 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.1, 100);
    // Start centered on India / Middle East / Europe so Manoj's Bangalore hub greets visitors
    latLonToVec3(16, 72, FIT_DIST, camera.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.rotateSpeed = 0.55;
    controls.minPolarAngle = THREE.MathUtils.degToRad(32);
    controls.maxPolarAngle = THREE.MathUtils.degToRad(148);
    // Allow smooth vertical page scrolling on phones while horizontal drags rotate the globe
    renderer.domElement.style.touchAction = 'pan-y';

    let userInteracting = false;
    let resumeTimer = 0;
    const onControlStart = () => {
      userInteracting = true;
      window.clearTimeout(resumeTimer);
      resetTriggerRef.current = false;
    };
    const onControlEnd = () => {
      resumeTimer = window.setTimeout(() => {
        userInteracting = false;
      }, 900);
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // ─── DEEP SPACE STARFIELD + SUBTLE EMERALD & GOLD NEBULA ───
    const starCount = 340;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 10 + hash2(i * 3.1) * 14;
      const theta = hash2(i * 7.7) * Math.PI * 2;
      const phi = Math.acos(2 * hash2(i * 11.3) - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tint = hash2(i * 19.9);
      if (tint < 0.28) {
        // Warm golden star
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.88;
        starColors[i * 3 + 2] = 0.56;
      } else if (tint < 0.55) {
        // Emerald-white star
        starColors[i * 3] = 0.65;
        starColors[i * 3 + 1] = 1.0;
        starColors[i * 3 + 2] = 0.85;
      } else {
        // Crisp cool white star
        starColors[i * 3] = 0.92;
        starColors[i * 3 + 1] = 0.96;
        starColors[i * 3 + 2] = 1.0;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Subtle deep-space nebula glow sprites anchored in screen-aligned background space
    const goldNebulaTex = createGlowSpriteTexture('rgba(245, 158, 11, 0.28)', 'rgba(180, 83, 9, 0.08)');
    const emeraldNebulaTex = createGlowSpriteTexture('rgba(16, 185, 129, 0.24)', 'rgba(6, 95, 70, 0.06)');
    const sunGlintTex = createGlowSpriteTexture('rgba(255, 251, 235, 0.95)', 'rgba(251, 191, 36, 0.34)');

    const nebulaGroup = new THREE.Group();
    const goldNebula = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: goldNebulaTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    goldNebula.scale.set(5.4, 5.4, 1);
    goldNebula.position.set(-2.3, -1.7, -4.5);
    nebulaGroup.add(goldNebula);

    const emeraldNebula = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: emeraldNebulaTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    emeraldNebula.scale.set(6.2, 6.2, 1);
    emeraldNebula.position.set(2.4, 1.4, -4.8);
    nebulaGroup.add(emeraldNebula);

    // Subtle golden solar limb flare peeking behind left edge of Earth (matches reference GIF!)
    const sunGlint = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: sunGlintTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })
    );
    sunGlint.scale.set(1.55, 1.55, 1);
    sunGlint.position.set(-EARTH_RADIUS * 0.98, EARTH_RADIUS * 0.18, -FIT_DIST + 0.2);
    camera.add(sunGlint);
    scene.add(camera);
    scene.add(nebulaGroup);

    // ─── ROTATING CYBER EARTH GROUP ───
    const earthTiltGroup = new THREE.Group();
    earthTiltGroup.rotation.z = THREE.MathUtils.degToRad(14);
    scene.add(earthTiltGroup);

    const globeGroup = new THREE.Group();
    earthTiltGroup.add(globeGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const earthTex = createCyberEarthTexture(maxAniso);

    // 1. Subtle back-side continents showing softly through dark obsidian core
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 56, 56);
    const backEarthMat = new THREE.MeshBasicMaterial({
      map: earthTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.BackSide,
    });
    const backEarth = new THREE.Mesh(earthGeo, backEarthMat);
    backEarth.renderOrder = 0;
    globeGroup.add(backEarth);

    // 2. Dark translucent obsidian-emerald core sphere
    const coreGeo = new THREE.SphereGeometry(EARTH_RADIUS * 0.992, 48, 48);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x02120d,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.renderOrder = 1;
    globeGroup.add(coreMesh);

    // 3. Front emerald & golden city-lights cyber world map
    const frontEarthMat = new THREE.MeshBasicMaterial({
      map: earthTex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const frontEarth = new THREE.Mesh(earthGeo, frontEarthMat);
    frontEarth.renderOrder = 2;
    globeGroup.add(frontEarth);

    // Raycast target sphere for "tap anywhere on Earth" radar scan action
    const earthPickGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.01, 24, 24);
    const earthPickMesh = new THREE.Mesh(earthPickGeo, new THREE.MeshBasicMaterial({ visible: false }));
    earthPickMesh.layers.set(2);
    globeGroup.add(earthPickMesh);

    // 4. Razor-sharp emerald-green Fresnel horizon rim shader (NO blurry big blue ball!)
    const rimGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.028, 48, 48);
    const rimMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorInner: { value: new THREE.Color(0x34d399) },
        uColorOuter: { value: new THREE.Color(0xfbbf24) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorInner;
        uniform vec3 uColorOuter;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = 1.0 - max(0.0, dot(viewDir, vNormal));
          float edge = pow(rim, 3.8);
          float warmHint = smoothstep(0.2, 0.9, max(0.0, -vNormal.x * 0.7 + vNormal.y * 0.4));
          vec3 col = mix(uColorInner, uColorOuter, warmHint * 0.35);
          gl_FragColor = vec4(col, edge * 0.85);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.renderOrder = 3;
    earthTiltGroup.add(rimMesh);

    // ─── ORBITING GOLDEN & EMERALD TELEMETRY RINGS (Matches Demo GIF!) ───
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    const makeOrbitRing = (
      radius: number,
      tube: number,
      color: number,
      opacity: number,
      tiltX: number,
      tiltZ: number
    ) => {
      const ringHolder = new THREE.Group();
      ringHolder.rotation.x = tiltX;
      ringHolder.rotation.z = tiltZ;
      const torusGeo = new THREE.TorusGeometry(radius, tube, 8, 128);
      const torusMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      ringHolder.add(new THREE.Mesh(torusGeo, torusMat));
      return ringHolder;
    };

    // Primary golden tilted energy orbit ring with moving bright comet glint
    const goldOrbit1 = makeOrbitRing(EARTH_RADIUS * 1.32, 0.006, 0xfbbf24, 0.72, Math.PI * 0.42, -0.22);
    const cometGeo = new THREE.SphereGeometry(0.03, 10, 10);
    const cometMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const comet1 = new THREE.Mesh(cometGeo, cometMat);
    goldOrbit1.add(comet1);
    orbitGroup.add(goldOrbit1);

    // Secondary delicate golden orbit ring at crossing angle
    const goldOrbit2 = makeOrbitRing(EARTH_RADIUS * 1.27, 0.0035, 0xf59e0b, 0.36, Math.PI * 0.56, 0.34);
    const comet2 = new THREE.Mesh(cometGeo, new THREE.MeshBasicMaterial({ color: 0xfde68a }));
    comet2.scale.setScalar(0.75);
    goldOrbit2.add(comet2);
    orbitGroup.add(goldOrbit2);

    // Subtle faint emerald outer HUD radar ring
    const emeraldOrbit = makeOrbitRing(EARTH_RADIUS * 1.18, 0.003, 0x34d399, 0.25, Math.PI * 0.14, -0.1);
    orbitGroup.add(emeraldOrbit);

    // ─── INTERACTIVE COUNTRY HUB MARKERS ───
    const nodePosMap = new Map<string, THREE.Vector3>();
    const nodePickTargets: THREE.Mesh[] = [];
    const markerRings: Array<{ mesh: THREE.Mesh; baseScale: number; phase: number }> = [];

    const dotGeo = new THREE.SphereGeometry(0.026, 12, 12);
    const ringGeo = new THREE.RingGeometry(0.036, 0.056, 28);
    const hitGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const emeraldDotMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });
    const goldDotMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    nodes.forEach((node, idx) => {
      const pos = latLonToVec3(node.lat, node.lon, EARTH_RADIUS * 1.012);
      nodePosMap.set(node.id, pos);

      const g = new THREE.Group();
      g.position.copy(pos);
      _quat.setFromUnitVectors(_up, _vecA.copy(pos).normalize());
      g.quaternion.copy(_quat);

      const isAlert = node.kind === 'alert';
      const isHub = node.kind === 'hub';

      const dot = new THREE.Mesh(dotGeo, isAlert ? goldDotMat : emeraldDotMat);
      dot.position.y = isHub ? 0.014 : 0.008;
      dot.scale.setScalar(isHub ? 1.45 : 0.95);
      g.add(dot);

      const halo = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: isAlert ? 0xfbbf24 : 0x34d399,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.01;
      g.add(halo);
      markerRings.push({ mesh: halo, baseScale: isHub ? 1.5 : 1.0, phase: idx * 0.6 });

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.y = 0.02;
      hit.layers.set(1);
      hit.userData = { node };
      g.add(hit);
      nodePickTargets.push(hit);

      globeGroup.add(g);
    });

    // ─── SURFACE SHOCKWAVE RIPPLES (Triggered on arc impacts & user taps!) ───
    interface RippleEffect {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      age: number;
      duration: number;
      maxScale: number;
    }
    const activeRipples: RippleEffect[] = [];
    const rippleGeo = new THREE.RingGeometry(0.03, 0.046, 36);

    const spawnRipple = (localPos: THREE.Vector3, colorHex: number, maxScale = 3.8, duration = 1.45) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.copy(localPos).multiplyScalar(1.012);
      _quat.setFromUnitVectors(_vecC.set(0, 0, 1), _vecB.copy(localPos).normalize());
      mesh.quaternion.copy(_quat);
      globeGroup.add(mesh);
      activeRipples.push({ mesh, mat, age: 0, duration, maxScale });
    };

    // ─── LIVE SIMULTANEOUS COUNTRY-TO-COUNTRY CYBER ATTACK WAVE ARCS ───
    interface LiveArc {
      type: 'alert' | 'telemetry';
      fromId: string;
      toId: string;
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      tube: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      progress: number;
      speed: number;
      delay: number;
      impacted: boolean;
      oneShot?: boolean;
    }

    const liveArcs: LiveArc[] = [];
    const buildArc = (
      fromPos: THREE.Vector3,
      toPos: THREE.Vector3,
      type: 'alert' | 'telemetry',
      height: number,
      speed: number,
      initialDelay: number,
      fromId = '',
      toId = '',
      oneShot = false
    ) => {
      const dist = fromPos.distanceTo(toPos);
      const lift = Math.max(0.24, Math.min(0.66, height + dist * 0.14));
      const mid1 = _vecA.copy(fromPos).lerp(toPos, 0.25).normalize().multiplyScalar(EARTH_RADIUS + lift * 0.72);
      const midTop = _vecB.copy(fromPos).lerp(toPos, 0.5).normalize().multiplyScalar(EARTH_RADIUS + lift);
      const mid2 = _vecC.copy(fromPos).lerp(toPos, 0.75).normalize().multiplyScalar(EARTH_RADIUS + lift * 0.72);
      const curve = new THREE.CatmullRomCurve3([
        fromPos.clone(),
        mid1.clone(),
        midTop.clone(),
        mid2.clone(),
        toPos.clone(),
      ]);
      const geo = new THREE.TubeGeometry(curve, 44, type === 'alert' ? 0.0085 : 0.006, 6, false);
      const mat = createAnimatedArcMaterial(type === 'alert' ? 0xfbbf24 : 0x34d399, type === 'alert');
      const tube = new THREE.Mesh(geo, mat);
      globeGroup.add(tube);

      const obj: LiveArc = {
        type,
        fromId,
        toId,
        fromPos: fromPos.clone(),
        toPos: toPos.clone(),
        tube,
        mat,
        progress: -0.1,
        speed,
        delay: initialDelay,
        impacted: false,
        oneShot,
      };
      liveArcs.push(obj);
      return obj;
    };

    arcs.forEach((arc, idx) => {
      const fromPos = nodePosMap.get(arc.from);
      const toPos = nodePosMap.get(arc.to);
      if (!fromPos || !toPos) return;
      buildArc(
        fromPos,
        toPos,
        arc.type,
        arc.arcHeight,
        0.24 + (idx % 4) * 0.055,
        (idx * 0.42) % 2.4,
        arc.from,
        arc.to,
        false
      );
    });

    // Extra live global cross-fire arcs so countries attack simultaneously in all hemispheres
    const bangalorePos = nodePosMap.get('bangalore');
    if (bangalorePos) {
      const extras: Array<[number, number, 'alert' | 'telemetry', number]> = [
        [37.77, -122.42, 'alert', 0.3], // San Francisco
        [55.75, 37.62, 'alert', 0.8], // Moscow
        [37.56, 126.97, 'telemetry', 1.2], // Seoul
        [-26.2, 28.04, 'alert', 1.7], // Johannesburg
      ];
      extras.forEach(([lat, lon, type, delay], i) => {
        const origin = latLonToVec3(lat, lon, EARTH_RADIUS * 1.012);
        buildArc(origin, bangalorePos, type, 0.28, 0.26 + i * 0.04, delay, '', 'bangalore', false);
      });
    }

    // ─── INTERACTIVE POINTER / TOUCH HANDLERS ───
    const raycaster = new THREE.Raycaster();
    const updatePointer = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      _pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      _downPos.x = e.clientX;
      _downPos.y = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
      raycaster.layers.set(1);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(nodePickTargets, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - _downPos.x, e.clientY - _downPos.y);
      if (moved > 7) return; // User was dragging/rotating the globe

      updatePointer(e);

      // 1. Check country hub marker click/tap
      raycaster.layers.set(1);
      raycaster.setFromCamera(_pointer, camera);
      const hubHits = raycaster.intersectObjects(nodePickTargets, false);
      if (hubHits.length > 0) {
        const targetNode = hubHits[0].object.userData.node as NetworkNode;
        const targetPos = nodePosMap.get(targetNode.id);
        onSelectNodeRef.current(targetNode);
        onEventLabelRef.current(
          targetNode.kind === 'alert'
            ? `Alert Trace · ${targetNode.city}`
            : `SOC Telemetry · ${targetNode.city}`
        );

        if (targetPos) {
          spawnRipple(targetPos, targetNode.kind === 'alert' ? 0xfbbf24 : 0x34d399, 5.2, 1.5);
          // Launch 3 simultaneous burst attack/telemetry arcs toward the tapped country!
          const otherNodes = nodes.filter((n) => n.id !== targetNode.id).slice(0, 3);
          otherNodes.forEach((orig, idx) => {
            const origPos = nodePosMap.get(orig.id);
            if (!origPos) return;
            buildArc(
              origPos,
              targetPos,
              idx === 0 || targetNode.kind === 'alert' ? 'alert' : 'telemetry',
              0.34,
              0.68,
              idx * 0.14,
              orig.id,
              targetNode.id,
              true
            );
          });
        }
        return;
      }

      // 2. Tap anywhere else on the Earth sphere -> sonar radar pulse + live trace to Bangalore hub!
      raycaster.layers.set(2);
      raycaster.setFromCamera(_pointer, camera);
      const globeHits = raycaster.intersectObject(earthPickMesh, false);
      if (globeHits.length > 0) {
        const localHit = globeGroup.worldToLocal(globeHits[0].point.clone());
        spawnRipple(localHit, 0x34d399, 4.5, 1.35);
        onEventLabelRef.current('Live radar scan · Trace routed to SOC Hub');
        if (bangalorePos) {
          buildArc(localHit, bangalorePos, 'alert', 0.3, 0.72, 0, '', 'bangalore', true);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const side = Math.max(220, Math.min(entry.contentRect.width, entry.contentRect.height));
      camera.aspect = 1;
      camera.updateProjectionMatrix();
      renderer.setSize(side, side, false);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    const _resetTarget = new THREE.Vector3();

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
      elapsed += dt;

      // Slow, majestic real-planet 360° rotation
      if (autoRotateRef.current && !userInteracting) {
        globeGroup.rotation.y = (globeGroup.rotation.y + dt * 0.088) % (Math.PI * 2);
      }

      // Gentle counter-drift of deep stars & tilted orbital rings
      starField.rotation.y += dt * 0.004;
      goldOrbit1.rotation.z = -0.22 + Math.sin(elapsed * 0.16) * 0.05;
      goldOrbit2.rotation.z = 0.34 - Math.sin(elapsed * 0.12) * 0.04;
      emeraldOrbit.rotation.y += dt * 0.04;

      // Move bright golden comets smoothly around the orbital energy rings
      const a1 = elapsed * 0.42;
      comet1.position.set(Math.cos(a1) * EARTH_RADIUS * 1.32, Math.sin(a1) * EARTH_RADIUS * 1.32, 0);
      const a2 = -elapsed * 0.31 + 2.2;
      comet2.position.set(Math.cos(a2) * EARTH_RADIUS * 1.27, Math.sin(a2) * EARTH_RADIUS * 1.27, 0);

      // Gentle breathing glow on city marker halos
      for (let i = 0; i < markerRings.length; i++) {
        const mr = markerRings[i];
        const pulse = 0.85 + 0.38 * (0.5 + 0.5 * Math.sin(elapsed * 2.2 + mr.phase));
        mr.mesh.scale.setScalar(mr.baseScale * pulse);
      }

      // Reset camera smoothly if requested
      if (resetTriggerRef.current) {
        latLonToVec3(16, 72 + THREE.MathUtils.radToDeg(globeGroup.rotation.y), FIT_DIST, _resetTarget);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _resetTarget.x, 4.0, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _resetTarget.y, 4.0, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _resetTarget.z, 4.0, dt);
        if (camera.position.distanceTo(_resetTarget) < 0.04) {
          resetTriggerRef.current = false;
        }
      }

      // Advance simultaneous country-to-country attack wave arcs
      const filter = arcFilterRef.current;
      for (let i = liveArcs.length - 1; i >= 0; i--) {
        const arc = liveArcs[i];
        const show = filter === 'all' || filter === arc.type;
        arc.tube.visible = show;
        if (!show) continue;

        if (arc.delay > 0) {
          arc.delay -= dt;
          arc.mat.uniforms.uOpacity.value = 0.14;
          continue;
        }

        arc.mat.uniforms.uOpacity.value = arc.oneShot ? 1.0 : 0.9;
        arc.progress += dt * arc.speed;
        arc.mat.uniforms.uProgress.value = arc.progress;

        // Spawn golden/emerald impact shockwave ring when the attack beam strikes target country
        if (!arc.impacted && arc.progress >= 0.96) {
          arc.impacted = true;
          spawnRipple(arc.toPos, arc.type === 'alert' ? 0xfbbf24 : 0x34d399, arc.oneShot ? 4.8 : 3.2, 1.3);
        }

        if (arc.progress > 1.38) {
          if (arc.oneShot) {
            globeGroup.remove(arc.tube);
            arc.tube.geometry.dispose();
            arc.mat.dispose();
            liveArcs.splice(i, 1);
          } else {
            arc.progress = -0.05;
            arc.delay = 0.4 + Math.random() * 1.6;
            arc.impacted = false;
          }
        }
      }

      // Advance expanding shockwave ripples on the Earth surface
      for (let i = activeRipples.length - 1; i >= 0; i--) {
        const rip = activeRipples[i];
        rip.age += dt;
        const t = rip.age / rip.duration;
        if (t >= 1) {
          globeGroup.remove(rip.mesh);
          rip.mat.dispose();
          activeRipples.splice(i, 1);
        } else {
          const ease = 1 - Math.pow(1 - t, 3);
          rip.mesh.scale.setScalar(1 + ease * rip.maxScale);
          rip.mat.opacity = (1 - t) * 0.92;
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
      window.clearTimeout(resumeTimer);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      earthTex.dispose();
      goldNebulaTex.dispose();
      emeraldNebulaTex.dispose();
      sunGlintTex.dispose();
      rippleGeo.dispose();
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.LineSegments ||
          obj instanceof THREE.Sprite
        ) {
          if (!(obj instanceof THREE.Sprite)) {
            obj.geometry?.dispose();
          }
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [nodes, arcs]);

  return (
    <div className={`relative flex w-full flex-col items-center ${className}`}>
      {/* Clean square space frame so Earth, orbiting golden rings & attack waves fit on every screen */}
      <div className="relative mx-auto aspect-square w-full max-w-[360px] overflow-hidden rounded-[26px] border border-emerald-400/20 bg-[#010403] shadow-[0_28px_80px_-24px_rgba(16,185,129,0.28)] sm:max-w-[460px] md:max-w-[480px] lg:max-w-[520px]">
        <div
          ref={mountRef}
          className="h-full w-full"
          aria-label="Interactive 360-degree rotating green and gold cyber security Earth network with live attack wave arcs"
        />

        {webglError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#010403] px-6 text-center">
            <Globe className="mb-3 h-10 w-10 text-emerald-400" />
            <p className="text-sm font-medium text-white">Interactive Cyber Earth unavailable on this device.</p>
          </div>
        )}
      </div>

      {/* Compact unobstructed status + control bar neatly below the globe */}
      <div className="mt-3 flex w-full max-w-[360px] flex-col gap-2.5 sm:max-w-[460px] md:max-w-[480px] lg:max-w-[520px]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="truncate font-mono text-[11px] text-emerald-300">
              {selectedNode ? `${selectedNode.city}, ${selectedNode.country}` : 'Global Grid'}
              <span className="mx-1.5 text-slate-600">·</span>
              <span className="text-amber-300">{lastEventLabel}</span>
            </p>
            <p className="text-[11px] text-slate-500">
              Drag to turn 360° · Tap any country to trace attacks
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((r) => !r)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-950/30 px-3 text-xs font-medium text-emerald-100 transition-colors hover:border-emerald-300/45 whitespace-nowrap"
            >
              {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{autoRotate ? 'Rotating' : 'Paused'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetTriggerRef.current = true;
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
              aria-label="Reset globe view"
              title="Reset view"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-0.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'alert', label: 'Attacks' },
                { id: 'telemetry', label: 'Defense' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setArcFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  arcFilter === f.id
                    ? f.id === 'alert'
                      ? 'bg-amber-400 text-[#090806]'
                      : 'bg-emerald-400 text-[#02120d]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
