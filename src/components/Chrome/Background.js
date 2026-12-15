import React, { useEffect, useRef } from 'react';
import './Background.css';
import { prefersReducedMotion, isFinePointer } from '../../lib/hooks';

/**
 * Ambient layers, all GPU-composited (transform/opacity only):
 *  1. two drifting aurora blobs
 *  2. a fading dot grid
 *  3. an interactive constellation canvas (also reacts to the cursor)
 */
const Background = () => {
  const canvasRef = useRef(null);
  const glowRef = useRef(null);

  // Soft glow that trails the cursor.
  useEffect(() => {
    if (!isFinePointer()) return undefined;
    const el = glowRef.current;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 3;
    let cx = x;
    let cy = y;
    let raf;
    const onMove = e => {
      x = e.clientX;
      y = e.clientY;
    };
    const loop = () => {
      cx += (x - cx) * 0.06;
      cy += (y - cy) * 0.06;
      el.style.transform = `translate3d(${cx - 300}px, ${cy - 300}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Constellation canvas — cheap: ~60 nodes, O(n²) neighbour pass capped by distance.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const canvas = canvasRef.current;
    // Phones get a sparse, static-ish field; large screens get the full show.
    const ctx = canvas.getContext && canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined; // e.g. jsdom, or canvas blocked by the browser
    const smallScreen = () =>
      typeof window.matchMedia !== 'function' || window.innerWidth <= 700 || !isFinePointer();
    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let nodes = [];
    let raf;
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = smallScreen() ? 18 : Math.min(60, Math.round((w * h) / 26000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.4 + 0.6,
      }));
    };

    const isDark = () => document.documentElement.dataset.theme !== 'light';

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const dark = isDark();
      const dot = dark ? 'rgba(190,190,255,' : 'rgba(70,60,160,';
      const link = dark ? '150,140,255,' : '90,80,200,';
      const LINK = w < 700 ? 100 : 130;

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;

        const mdx = n.x - mouse.x;
        const mdy = n.y - mouse.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < 150) {
          const push = (150 - mdist) / 150;
          n.x += (mdx / (mdist || 1)) * push * 1.4;
          n.y += (mdy / (mdist || 1)) * push * 1.4;
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `${dot}${mdist < 150 ? 0.9 : 0.5})`;
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j += 1) {
          const o = nodes[j];
          const dx = n.x - o.x;
          const dy = n.y - o.y;
          const d = dx * dx + dy * dy;
          if (d < LINK * LINK) {
            const a = 1 - Math.sqrt(d) / LINK;
            ctx.strokeStyle = `${link}${(a * (dark ? 0.28 : 0.22)).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(o.x, o.y);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };

    const onMove = e => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = null;
      } else if (!raf) {
        raf = requestAnimationFrame(draw);
      }
    };

    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="bg" aria-hidden="true">
      <div className="bg-aura bg-aura--1" />
      <div className="bg-aura bg-aura--2" />
      <div className="bg-grid" />
      <canvas ref={canvasRef} className="bg-canvas" />
      <div ref={glowRef} className="bg-cursor-glow" />
      <div className="bg-noise" />
    </div>
  );
};

export default Background;
