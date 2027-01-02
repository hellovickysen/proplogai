'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { analyticsChange, isRedwickPath, startRedwickAnalytics } from '@/lib/redwick/analytics.mjs';

export default function SiteAnalytics({gtmId}) {
  const pathname = usePathname();
  const redwick = isRedwickPath(pathname);
  const privateAccess = pathname==='/redwick/access'||pathname==='/admin/redwick'||pathname==='/admin/redwick/orders';
  const previous = useRef(null);

  useEffect(() => {
    if (!pathname || privateAccess) return;
    if (previous.current !== null && previous.current !== redwick) {
      // Keep the standalone RedWick analytics choice separate from the journal's GTM.
      window.location.reload();
      return;
    }
    previous.current = redwick;
    if (redwick) {
      startRedwickAnalytics();
      window.addEventListener(analyticsChange,startRedwickAnalytics);
      return () => window.removeEventListener(analyticsChange,startRedwickAnalytics);
    }
    if (!gtmId || document.getElementById('proplogai-gtm')) return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    const script = document.createElement('script');
    script.id = 'proplogai-gtm';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(gtmId);
    document.head.appendChild(script);
  },[pathname,redwick,gtmId,privateAccess]);

  if (!pathname || privateAccess || redwick || !gtmId) return null;
  return <noscript><iframe src={'https://www.googletagmanager.com/ns.html?id='+gtmId}
    height="0" width="0" style={{display:'none',visibility:'hidden'}}/></noscript>;
}
