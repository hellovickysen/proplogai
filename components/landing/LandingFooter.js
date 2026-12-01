import Link from 'next/link';

const gradientText = { background: 'linear-gradient(120deg,#a78bfa,#22d3ee)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };

const journalGuides = [
  ['Pre-trade discipline checklist', 'trading-discipline-checklist'],
  ['Weekly trading review template', 'weekly-trading-review-template'],
  ['How to calculate prop firm ROI', 'prop-firm-roi-calculator'],
];

export default function LandingFooter({ showGuides = false }) {
  return (
    <footer id="site-footer" className="landing-footer border-t border-white/[0.06] bg-[#05050a]">
      <div className="footer-shell mx-auto max-w-6xl px-6 pt-16 pb-8 sm:px-10">

        {/* Branding and resources */}
        <div className="footer-top grid gap-12 lg:grid-cols-[1.3fr_1fr] items-start">
          {/* Left: Logo + big heading */}
          <div className="footer-brand">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span
                className="grid flex-shrink-0 place-items-center rounded-lg"
                style={{ width: 32, height: 32, background: 'linear-gradient(135deg,#a78bfa,#22d3ee)' }}
              >
                <svg width="32" height="32" viewBox="0 0 100 100" aria-hidden="true">
                  <polygon points="22,42 50,49 50,75 22,69" fill="#08080f" />
                  <polygon points="78,42 50,49 50,75 78,69" fill="#08080f" />
                  <polyline points="50,49 63,39 74,27" fill="none" stroke="#08080f" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="74" cy="27" r="4.5" fill="#08080f" />
                </svg>
              </span>
              <span className="font-display text-base font-semibold">
                PropLog<span style={gradientText}>AI</span>
              </span>
            </Link>

            <h2 className="mt-8 max-w-md text-[26px] font-bold leading-[1.3] tracking-tight text-white/90 sm:text-[30px]">
              Your AI&#8209;powered trading <span>performance coach.</span>
            </h2>
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-white/35">
              Analyze your journal, track your discipline, and build better trading habits with AI coaching that finds the patterns you can&apos;t see.
            </p>
          </div>

          {/* Resources */}
          <div className="footer-subscribe flex items-start lg:justify-end">
            <div className="footer-newsletter w-full max-w-sm rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
              <p className="footer-newsletter-label mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-violet-400/70">
                {showGuides ? 'From the PropLogAI blog' : 'Weekly Trading Insights'}
              </p>
              <div className="footer-newsletter-body">
                <h3 className="footer-newsletter-title mb-1.5 text-[15px] font-semibold leading-snug text-white">
                  {showGuides ? 'For your next session.' : 'One useful read for the week ahead.'}
                </h3>
                {showGuides ? (
                  <ul className="footer-guide-links mt-3.5">
                    {journalGuides.map(([title, slug]) => (
                      <li key={slug} className="border-t border-[#334456]">
                        <a href={'https://proplogai.com/blogs/' + slug} className="flex min-h-11 items-center justify-between gap-3 text-start text-sm text-[#c8d5e4] underline-offset-4 hover:text-[#85eadc] hover:underline focus-visible:outline-cyan-300">
                          {title}<span aria-hidden="true" className="text-[#85eadc]">↗</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <>
                    <p className="footer-newsletter-description mb-5 text-xs text-white/35">
                      Trading psychology tips, discipline strategies, and platform updates.
                    </p>
                    <div className="footer-fields flex flex-col gap-3">
                      <input
                        type="email"
                        aria-label="Email address for weekly trading insights"
                        autoComplete="email"
                        placeholder="you@domain.com"
                        className="min-w-0 rounded-lg border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-white/25 focus:border-violet-400/40"
                      />
                      <button
                        className="w-full rounded-lg py-2.5 text-sm font-bold text-[#08080f]"
                        style={{ background: 'linear-gradient(120deg,#a78bfa,#22d3ee)' }}
                      >
                        Subscribe
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Divider ── */}
        <div className="footer-divider my-10 border-t border-white/[0.06]" />

        {/* ── Row 2: Link columns ── */}
        <div className="footer-links grid grid-cols-2 gap-y-8 gap-x-6 sm:grid-cols-3">
          {/* Product */}
          <div>
            <h4 className="mb-5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/25">
              Product
            </h4>
            <ul className="space-y-3.5">
              <li><Link href="/dashboard" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Dashboard</Link></li>
              <li><Link href="/trading-journal" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Free Trading Journal</Link></li>
              <li><Link href="/pricing" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Pricing</Link></li>
              <li><Link href="/dashboard/coach" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Propol AI Coach</Link></li>
              <li><Link href="/login?mode=signup" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Sign Up</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="mb-5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/25">
              Support
            </h4>
            <ul className="space-y-3.5">
              <li><Link href="/contact" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Contact</Link></li>
              <li><Link href="/refund-policy" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Refund Policy</Link></li>
              <li><a href="mailto:support@proplogai.com" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Email Support</a></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="mb-5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/25">
              Legal
            </h4>
            <ul className="space-y-3.5">
              <li><Link href="/privacy" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="text-[13px] text-white/50 hover:text-white/80 transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="footer-legal mt-10 border-t border-white/[0.06] pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/20">
            &copy; {new Date().getFullYear()} PropLogAI. All rights reserved.
          </p>
          <p className="text-xs text-white/15">
            PropLogAI does not provide financial or investment advice.
          </p>
        </div>
      </div>
    </footer>
  );
}
