'use client';

import { useEffect, useRef, useState } from 'react';

export function LandingMotion() {
  const marker = useRef(null);
  const visited = useRef(new WeakSet());
  const [reducedMotion, setReducedMotion] = useState(null);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyPreference = () => setReducedMotion(preference.matches);
    applyPreference();
    preference.addEventListener('change', applyPreference);
    return () => preference.removeEventListener('change', applyPreference);
  }, []);

  useEffect(() => {
    if (reducedMotion === null) return;
    const page = marker.current.closest('main');
    page.dataset.motion = reducedMotion ? 'off' : 'on';
    if (reducedMotion || !('IntersectionObserver' in window)) return;

    const plot = page.querySelector('.debrief-plot');
    const replay = new IntersectionObserver(([entry]) => {
      plot.dataset.inView = String(entry.isIntersecting);
    });
    if (plot) replay.observe(plot);

    const animations = new Set();
    function animate(element, frames, duration, delay = 0) {
      if (!element.animate) return;
      const effect = element.animate(frames, {duration, delay, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards'});
      animations.add(effect);
      effect.onfinish = () => animations.delete(effect);
    }
    const entrances = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const item = entry.target;
        entrances.unobserve(item);
        visited.current.add(item);
        const delay = Math.min(parseFloat(item.style.getPropertyValue('--reveal-delay')) || 0, 160);
        animate(item, [{opacity: 0.56, transform: 'translateY(13px)'}, {opacity: 1, transform: 'none'}], 460, delay);
        if (item.matches('[data-chart-reveal]')) {
          const plot = item.querySelector('[data-session-bars], .product-image');
          if (plot) animate(plot, [{clipPath: 'inset(0 98% 0 0)'}, {clipPath: 'inset(0)'}], 950, 60);
        }
      }
    }, {threshold: 0.02});

    for (const item of page.querySelectorAll('[data-reveal]')) {
      if (!visited.current.has(item)) entrances.observe(item);
    }
    return () => {
      replay.disconnect();
      entrances.disconnect();
      animations.forEach(effect => effect.cancel());
    };
  }, [reducedMotion]);

  return <span ref={marker} hidden />;
}
