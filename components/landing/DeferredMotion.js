'use client';

import dynamic from 'next/dynamic';

const LandingMotion = dynamic(
  () => import('./LandingMotion').then((mod) => ({ default: mod.LandingMotion })),
  { ssr: false }
);

/**
 * Enhance the visible trade plot and scroll reveals after hydration.
 * The chart, view switch and signup link are available in the initial HTML.
 */
export default function DeferredMotion() {
  return <LandingMotion />;
}
