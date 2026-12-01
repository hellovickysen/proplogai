import Link from 'next/link';
import TradeDebrief from '@/components/landing/TradeDebrief';
import DeferredMotion from '@/components/landing/DeferredMotion';
import { gradientBtn } from '@/components/landing/LandingData';

export default function HeroSection() {
  return (
    <section className="debrief-hero" aria-labelledby="landing-heading">
      <div className="debrief-layout">
        <div className="hero-copy">
          <p className="debrief-kicker"><i aria-hidden="true" />Prop firm trading journal</p>
          <h1 id="landing-heading" className="font-display">
            Still losing funded accounts{' '}<br />
            to the <span>same <span className="whitespace-nowrap">three mistakes?</span></span>
          </h1>
          <p className="debrief-intro">
            You don&apos;t have a strategy problem. You have a <strong>psychology problem</strong> — and it&apos;s invisible until you track it.
            Propol, your AI Trading Performance Coach, finds the patterns costing you funded accounts — using only your own journal data.
          </p>
          <div className="debrief-actions">
            <Link href="https://proplogai.com/login?mode=signup" className="cta-glow hero-primary gap-1.5" style={gradientBtn}>
              Find your blind spot — free <span aria-hidden="true">→</span>
            </Link>
            <a href="https://proplogai.com/#the-pattern" className="debrief-story-link">See the pattern <span aria-hidden="true">↓</span></a>
          </div>
          <p className="debrief-fineprint">No credit card. No commitment. Takes 60 seconds.</p>
        </div>
        <div className="debrief-stack"><TradeDebrief /></div>
      </div>
      <DeferredMotion />
    </section>
  );
}
