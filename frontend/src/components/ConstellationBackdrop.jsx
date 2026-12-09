import React, { useEffect, useRef } from 'react';

const NODE_SEEDS = [
  { x: 0.14, y: 0.18, r: 2.2, vx: 0.14, vy: 0.09 },
  { x: 0.34, y: 0.14, r: 2.8, vx: -0.1, vy: 0.12 },
  { x: 0.62, y: 0.21, r: 2.0, vx: 0.12, vy: -0.08 },
  { x: 0.84, y: 0.15, r: 2.6, vx: -0.13, vy: 0.1 },
  { x: 0.22, y: 0.38, r: 2.4, vx: 0.09, vy: -0.11 },
  { x: 0.48, y: 0.34, r: 3.1, vx: -0.11, vy: -0.09 },
  { x: 0.74, y: 0.39, r: 2.3, vx: 0.08, vy: 0.13 },
  { x: 0.9, y: 0.48, r: 2.0, vx: -0.12, vy: 0.07 },
  { x: 0.12, y: 0.62, r: 2.7, vx: 0.11, vy: 0.1 },
  { x: 0.37, y: 0.57, r: 2.1, vx: -0.09, vy: 0.12 },
  { x: 0.64, y: 0.61, r: 2.9, vx: 0.1, vy: -0.1 },
  { x: 0.81, y: 0.72, r: 2.2, vx: -0.08, vy: -0.12 },
  { x: 0.21, y: 0.82, r: 2.5, vx: 0.13, vy: -0.07 },
  { x: 0.46, y: 0.86, r: 2.0, vx: -0.12, vy: 0.08 },
  { x: 0.68, y: 0.84, r: 2.4, vx: 0.09, vy: 0.11 },
];

const LINK_DISTANCE = 175;

/**
 * Low-opacity animated constellation backdrop (nodes + connecting lines) for the Sign-Up left panel.
 */
export default function ConstellationBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext?.('2d');
    if (!canvas || !ctx) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let animationId = null;

    const nodes = NODE_SEEDS.map((seed) => ({
      ...seed,
      px: seed.x * 640,
      py: seed.y * 780,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      const nextWidth = parent?.clientWidth || 640;
      const nextHeight = parent?.clientHeight || 780;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const hadSize = width > 0 && height > 0;
      const prevWidth = width || 640;
      const prevHeight = height || 780;

      width = nextWidth;
      height = nextHeight;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      nodes.forEach((node, idx) => {
        if (!hadSize) {
          node.px = NODE_SEEDS[idx].x * width;
          node.py = NODE_SEEDS[idx].y * height;
        } else {
          node.px = (node.px / prevWidth) * width;
          node.py = (node.py / prevHeight) * height;
        }
      });
    };

    const drawFrame = (animate) => {
      ctx.clearRect(0, 0, width, height);

      if (animate) {
        nodes.forEach((node) => {
          node.px += node.vx;
          node.py += node.vy;
          if (node.px < 16 || node.px > width - 16) node.vx *= -1;
          if (node.py < 16 || node.py > height - 16) node.vy *= -1;
        });
      }

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.px - b.px;
          const dy = a.py - b.py;
          const dist = Math.hypot(dx, dy);
          if (dist < LINK_DISTANCE) {
            const strength = 1 - dist / LINK_DISTANCE;
            ctx.beginPath();
            ctx.moveTo(a.px, a.py);
            ctx.lineTo(b.px, b.py);
            ctx.strokeStyle = `rgba(191, 225, 211, ${(strength * 0.85).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      nodes.forEach((node, idx) => {
        if (idx % 3 === 0) {
          ctx.beginPath();
          ctx.arc(node.px, node.py, node.r * 2.6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(242, 201, 107, 0.35)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(node.px, node.py, node.r, 0, Math.PI * 2);
        ctx.fillStyle = '#dff3eb';
        ctx.fill();
      });

      if (animate) {
        animationId = window.requestAnimationFrame(() => drawFrame(true));
      }
    };

    resize();
    drawFrame(!prefersReducedMotion);

    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (animationId !== null) {
        window.cancelAnimationFrame(animationId);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="register-constellation-canvas" aria-hidden="true" />;
}
