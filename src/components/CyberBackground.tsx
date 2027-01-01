import { useEffect, useRef } from 'react';

interface NodePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export default function CyberBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let rafId = 0;

    const nodeCount = Math.min(44, Math.max(24, Math.floor((width * height) / 36000)));
    const nodes: NodePoint[] = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: (Math.random() - 0.5) * 0.24,
      r: 1.1 + Math.random() * 1.4,
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const getAccentRgb = () => {
      const val = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim();
      return val || '59, 130, 246';
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const rgb = getAccentRgb();
      const maxDist = 148;

      // Connect nearby nodes with hairline threat-mesh vectors
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!prefersReduced) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < -10) a.x = width + 10;
          if (a.x > width + 10) a.x = -10;
          if (a.y < -10) a.y = height + 10;
          if (a.y > height + 10) a.y = -10;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.17;
            ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw crisp subtle node dots
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        ctx.fillStyle = `rgba(${rgb}, 0.34)`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    drawFrame();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* Pure obsidian-black base radial depth */}
      <div className="cyber-base-depth absolute inset-0" />

      {/* Top horizon atmospheric glow synced with active theme */}
      <div className="ambient-horizon absolute inset-x-0 top-0 h-[660px]" />

      {/* Subtle micro dot-matrix + tactical cyber grid masked smoothly toward edges */}
      <div className="cyber-grid-layer absolute inset-0" />

      {/* Subtle drifting hex blueprint overlay */}
      <div className="cyber-hex-layer absolute inset-0" />

      {/* Minimal slow radar light sweep */}
      <div className="cyber-scan-beam absolute inset-x-0 top-0 h-44" />

      {/* Side atmospheric ambient glows for futuristic depth */}
      <div className="cyber-orb-left absolute -left-32 top-[28%] h-[460px] w-[460px] rounded-full" />
      <div className="cyber-orb-right absolute -right-40 bottom-[10%] h-[520px] w-[520px] rounded-full" />

      {/* Ultra-lightweight drifting threat-mesh constellation */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-90" />

      {/* Soft cinematic edge vignette so black background frames all content cleanly */}
      <div className="cyber-vignette absolute inset-0" />
    </div>
  );
}
