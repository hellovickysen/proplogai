'use client';

import { useEffect, useState } from 'react';
import CookieBanner from './CookieBanner';

export default function LandingPageControls() {
  // Before enhancement the link is available below the footer.
  const [pastHero, setPastHero] = useState(null);

  useEffect(() => {
    const hero = document.getElementById('landing-heading')?.closest('section');
    if (!hero || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      setPastHero(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing-page-controls" data-floating={pastHero !== null}>
      {pastHero !== false && (
        <a className="landing-back-to-top" href="#landing-top" title="Back to top">
          <span className="back-to-top-arrow" aria-hidden="true">↑</span>
          <span className="sr-only lg:not-sr-only">Back to top</span>
        </a>
      )}
      <CookieBanner />
    </div>
  );
}
