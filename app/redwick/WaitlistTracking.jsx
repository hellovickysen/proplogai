'use client';

import { useEffect, useRef } from 'react';
import { analyticsChange, analyticsPreference, sendRedwickEvent } from '@/lib/redwick/analytics.mjs';
import { attributionFromLocation } from '@/lib/redwick/attribution.mjs';

export function currentAttribution() {
  return attributionFromLocation(window.location.search, document.referrer);
}

export function trackWaitlist(event, properties = {}) {
  const {source, medium, campaign} = currentAttribution();
  return sendRedwickEvent(event,{
    redwick_source:source, redwick_medium:medium,
    redwick_campaign:campaign, ...properties
  });
}

export default function WaitlistTracking() {
  const viewed = useRef(false);
  useEffect(() => {
    function recordView() {
      if (!viewed.current && analyticsPreference() === 'granted') {
        viewed.current = trackWaitlist('redwick_waitlist_view');
      }
    }
    recordView();
    window.addEventListener(analyticsChange,recordView);
    function clicked(event) {
      const link = event.target.closest?.('[data-waitlist-cta]');
      if (link) trackWaitlist('redwick_waitlist_cta', {redwick_cta_location:link.dataset.waitlistCta});
    }
    document.addEventListener('click', clicked);
    return () => { document.removeEventListener('click', clicked); window.removeEventListener(analyticsChange,recordView); };
  }, []);
  return null;
}
