import Link from 'next/link';
import ElitePrice from '@/components/landing/ElitePrice';
import { FEATURES, PLANS } from '@/lib/plans';
import { gradientText, gradientBtn } from '@/components/landing/LandingData';

const basicHighlights = [
  'Unlimited trade logging and P&L calendar',
  'Prop firm fees and payouts',
  `Up to ${FEATURES.custom_setups.basic} custom setups`,
  `${FEATURES.ai_analysis.basic} AI trade analyses and ${FEATURES.coach_report.basic} coach review per month`,
  `${FEATURES.trophy_uploads.basic} Trophy Wall uploads`,
];
const eliteHighlights = [
  'Everything in Basic',
  `${FEATURES.ai_analysis.elite} AI trade analyses and ${FEATURES.coach_report.elite} coach reviews per month`,
  `Up to ${FEATURES.accounts_limit.elite} trading accounts`,
  `CSV export and up to ${FEATURES.screenshots_per_trade.elite} screenshots per trade`,
  'Unlimited custom setups and Trophy Wall uploads',
];

export default function PricingSection() {
  return (
    <section id="pricing" className="px-4 py-20 sm:px-10" data-reveal>
      <div className="mx-auto max-w-4xl">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            Simple pricing for <span style={gradientText}>serious traders</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm text-white/55">
            Start with the free journal. Choose Elite when you want more coaching reviews, accounts and room for screenshots.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Free tier */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8">
            <div className="font-mono text-xs uppercase tracking-wider text-white/40">Basic</div>
            <div className="mt-2 font-display text-3xl font-bold">$0</div>
            <div className="mt-1 text-sm text-white/40">Forever</div>
            <Link href="/login?mode=signup" className="mt-6 block w-full rounded-xl border border-white/15 bg-white/5 py-3 text-center text-sm font-semibold text-white/80 transition hover:border-white/25 hover:bg-white/10 hover:text-white">
              Start free →
            </Link>
            <ul className="mt-8 space-y-3">
              {basicHighlights.map(feature => (
                <li key={feature} className="flex items-start gap-2.5 text-sm text-white/60">
                  <span aria-hidden="true" className="mt-0.5 text-white/30">✓</span>{feature}
                </li>
              ))}
            </ul>
          </div>

          {/* Pro tier */}
          <div className="relative rounded-2xl border border-violet-400/25 bg-gradient-to-b from-violet-500/[0.08] to-cyan-500/[0.03] p-8">
            <div className="font-mono text-xs uppercase tracking-wider text-violet-300/60">Elite</div>
            <ElitePrice monthly={PLANS.elite.priceMonthly} yearlyMonthly={PLANS.elite.priceYearly} />
            <Link href="/login?mode=signup" className="cta-glow mt-6 block w-full rounded-xl py-3 text-center text-sm font-semibold text-[#08080f] transition-transform hover:-translate-y-0.5" style={gradientBtn}>
              Start free, upgrade later
            </Link>
            <ul className="mt-8 space-y-3">
              {eliteHighlights.map(feature => (
                <li key={feature} className="flex items-start gap-2.5 text-sm text-white/80">
                  <span aria-hidden="true" className="mt-0.5 text-violet-400">✓</span>{feature}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="plan-compare"><a href="/pricing#feature-comparison">Compare all plan features <span aria-hidden="true">→</span></a></p>
      </div>
    </section>
  );
}
