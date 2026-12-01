'use client';

import { useEffect, useRef } from 'react';

// The field runs once per mount and advances only while it is on screen.
export default function WorkspaceParticles() {
  const canvas = useRef(null);
  useEffect(() => {
    const node = canvas.current;
    const ctx = node.getContext('2d');
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width, height, frame, previous = null, elapsed = 0, visible = false;
    const duration = 2600;
    function paint(t) {
      ctx.clearRect(0, 0, width, height);
      const columns = width < 260 ? 17 : 31;
      for (let band = 0; band < 5; band++) {
        ctx.beginPath();
        for (let i = 0; i < columns; i++) {
          const u = i / (columns - 1);
          const x = width * u;
          const y = height * (.15 + band * .14 + .12 * Math.sin(u * 6 + band * .42 + t) + .14 * Math.cos(u * 3 + t * .55));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          ctx.fillStyle = band % 2 ? 'rgba(145,239,218,.75)' : 'rgba(172,159,255,.82)';
          ctx.fillRect(x, y, i % 4 ? 1.35 : 2, i % 4 ? 1.35 : 2);
        }
        ctx.strokeStyle = band % 2 ? 'rgba(108,222,217,.19)' : 'rgba(171,150,244,.22)';
        ctx.lineWidth = .8;
        ctx.stroke();
      }
    }
    function tick(time) {
      frame = 0;
      if (previous === null) previous = time;
      const delta = time - previous;
      if (delta >= 1000 / 30) {
        elapsed = Math.min(duration, elapsed + delta);
        previous = time;
        paint(Math.sin(elapsed / duration * Math.PI / 2) * 1.8);
      }
      if (elapsed < duration) frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = null;
      if (reduced.matches) { paint(1.8); return; }
      if (visible && !document.hidden && elapsed < duration) frame = requestAnimationFrame(tick);
    }
    function size() {
      width = node.clientWidth;
      height = node.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      node.width = Math.round(width * dpr);
      node.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(reduced.matches ? 1.8 : Math.sin(elapsed / duration * Math.PI / 2) * 1.8);
    }
    const resize = new ResizeObserver(size);
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    resize.observe(node);
    intersection.observe(node);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    size();
    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
    };
  }, []);
  return <canvas ref={canvas} className="ws-particles" aria-hidden="true" />;
}
