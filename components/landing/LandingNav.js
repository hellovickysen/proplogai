"use client";

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import styles from './LandingNav.module.css';

const gradientBtn = { background: 'linear-gradient(120deg,#a78bfa,#22d3ee)' };

const tools = { label: 'Tools', href: '/tools', element: Link };
const about = { label: 'About', href: '/about', element: Link };

export default function LandingNav({ logo, ctaLabel = 'Start free', pricingHref = '/pricing', blogHref = '/blogs' }) {
  const navLogo = logo || <Logo size={32} rounded="rounded-lg" wordmarkClassName="font-display text-lg font-bold tracking-tight" />;
  const pricing = { label: 'Pricing', href: pricingHref, element: 'a' };
  const blog = { label: 'Blog', href: blogHref, element: 'a', newTabOnMobile: true };
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function closeAtDesktopWidth() {
      if (!toggleRef.current?.getClientRects().length) setOpen(false);
    }
    function closeOnPageScroll() { setOpen(false); }
    window.addEventListener('resize', closeAtDesktopWidth);
    window.addEventListener('scroll', closeOnPageScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', closeAtDesktopWidth);
      window.removeEventListener('scroll', closeOnPageScroll);
    };
  }, [open]);

  function dismissMenu() {
    setOpen(false);
    toggleRef.current?.focus({ preventScroll: true });
  }

  return (
    <nav aria-label="Main navigation" className="relative z-20">
      {/* ─── Desktop Nav ─── */}
      <div className="landing-nav-wide hidden justify-center px-10 py-5 sm:flex">
        <div className="flex items-center justify-between gap-2 rounded-full border border-white/[0.08] bg-[#0a0a14]/90 backdrop-blur-md px-5 py-2 shadow-[0_2px_24px_rgba(0,0,0,0.3)]">
        <Link href="/" aria-label="PropLogAI home">{navLogo}</Link>
        <div className="flex items-center gap-1.5">
          {[tools, blog, pricing, about].map(({ label, href, element: Destination }) => (
            <Destination key={label} href={href} className="rounded-full px-4 py-2 text-sm text-white/50 transition-colors hover:text-white">
              {label}
            </Destination>
          ))}


          <Link
            href="/login"
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white/70 transition-colors hover:border-white/20 hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" y1="12" x2="3" y2="12" />
            </svg>
            Sign In
          </Link>
          <Link
            href="/login?mode=signup"
            className="cta-glow rounded-full px-5 py-2 text-sm font-semibold text-[#08080f]"
            style={gradientBtn}
          >
            {ctaLabel}
          </Link>
        </div>
        </div>
      </div>

      {/* ─── Mobile Nav Bar ─── */}
      <div
        className="landing-nav-compact flex items-center justify-between px-4 py-3.5 sm:hidden sm:px-10"
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(event) => {
          if (open && event.key === 'Escape') {
            event.preventDefault();
            dismissMenu();
          }
        }}
      >
        <Link href="/" className={styles.brand} aria-label="PropLogAI home" onClick={() => setOpen(false)}>{navLogo}</Link>
        <div className="flex items-center gap-1">
          <Link href="/login" className={styles.signIn} onClick={() => setOpen(false)}>
            Sign in
          </Link>
          <button
            type="button"
            ref={toggleRef}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setOpen(current => !current);
            }}
            className={styles.toggle}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls={menuId}
          >
            {open ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            )}
          </button>
        </div>
        {open && <div className={styles.backdrop} onClick={dismissMenu} aria-hidden="true" />}
        <div id={menuId} className={styles.panel} hidden={!open} role="group" aria-label="Navigation menu">
          <ul className={styles.destinations}>
            {[tools, pricing, blog, about].map(({ label, href, newTabOnMobile }) => (
              <li key={label}>
                <a href={href} onClick={() => setOpen(false)}
                  target={newTabOnMobile ? '_blank' : undefined}
                  rel={newTabOnMobile ? 'noopener noreferrer' : undefined}
                >
                  {label}
                  {newTabOnMobile ? <span className={styles.external} aria-hidden="true">↗</span> : <span className={styles.chevron} aria-hidden="true" />}
                </a>
              </li>
            ))}
          </ul>
          <div className={styles.action}>

            <Link href="/login?mode=signup" onClick={() => setOpen(false)} style={gradientBtn}>
              {ctaLabel} <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
