'use client';

import { useEffect, useRef } from 'react';
import { attributionFromLocation } from '@/lib/redwick/attribution.mjs';

export function currentAttribution() {
  return attributionFromLocation(window.location.search, document.referrer);
}

export function trackWaitlist(event, properties = {}) {
  const {source, medium, campaign} = currentAttribution();
  // GTM consumes these custom events if its container is configured.
  window.dataLayer = window.dataLayer || [];
  const entry = {
    event, redwick_source:source, redwick_medium:medium,
    redwick_campaign:campaign, ...properties
  };
  window.dataLayer.push(entry);
  if (process.env.NODE_ENV === 'development') console.debug('[GoldPulse tracking]', JSON.stringify(entry));
}

export default function WaitlistTracking() {
  const viewed = useRef(false);
  useEffect(() => {
    if (!viewed.current) {
      trackWaitlist('redwick_waitlist_view');
      viewed.current = true;
    }
    function clicked(event) {
      const link = event.target.closest?.('[data-waitlist-cta]');
      if (link) trackWaitlist('redwick_waitlist_cta', {redwick_cta_location:link.dataset.waitlistCta});
    }
    document.addEventListener('click', clicked);
    return () => document.removeEventListener('click', clicked);
  }, []);
  return null;
}
