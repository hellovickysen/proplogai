import Link from 'next/link';
import { gradientBtn } from '@/components/landing/LandingData';

export default function BottomSection() {
  return (
    <>
      {/* ═══════════════ FAQ ═══════════════ */}
      <section id="faq" className="landing-faq" aria-labelledby="faq-heading">
        <div className="faq-inner">
          <header className="faq-intro">
            <h2 id="faq-heading">Common <em>questions.</em></h2>
            <Link href="/contact">Ask the PropLogAI team <span aria-hidden="true">↗</span></Link>
          </header>
          <div className="faq-list">
            {[
              { q: 'Can I start free?', a: 'Yes. Basic is free and includes unlimited trade logging, the P&L calendar, and the prop firm expense tracker.' },
              { q: 'Why no broker auto-import?', a: 'Deliberate choice. Manual logging forces you to reflect on every trade — the emotion, the setup, the decision. That reflection is where discipline is built. Auto-import skips it.' },
              { q: 'Is my trading data secure?', a: 'All data is encrypted at rest (AES-256) and in transit (TLS 1.2+). We never ask for broker credentials and never sell your data.' },
              { q: 'Can I cancel anytime?', a: 'Yes. No contracts, no commitments. Downgrade to Basic anytime and keep all your trade data.' },
              { q: 'How is Propol different from ChatGPT?', a: 'Propol is your AI Trading Performance Coach — it analyzes YOUR journal, YOUR emotions, YOUR discipline. It never gives financial advice or trading signals. It finds the patterns in your own data that you can\'t see.' },
              { q: 'Does Propol give trading advice?', a: 'No. Propol is an educational tool that analyzes your journal, behavior, and adherence to your own trading plan. It does not provide financial, investment, or trading advice of any kind.' },
            ].map((faq, i) => (
              <details key={faq.q} name="landing-faq" open={i === 0}>
                <summary>{faq.q}<span className="faq-toggle" aria-hidden="true" /></summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="start-journal" className="closing-section" aria-labelledby="closing-heading">
        <div className="closing-wrap">
          <div>
            <h2 id="closing-heading">Start with <em>your last trade.</em></h2>
            <p>Log the setup, the risk and how you felt. That first entry gives your next review somewhere to start.</p>
            <div className="closing-links">
              <Link href="/login?mode=signup" className="hero-primary cta-glow" style={gradientBtn}>Start my free journal <span aria-hidden="true">&nbsp;↗</span></Link>
              <Link href="/contact">Contact us <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
          <aside>
            <span className="note-meta">Your first journal prompt</span>
            <blockquote>“If this trade had closed in a loss, would I still be happy with the entry?”</blockquote>
            {process.env.MARKETING_SIGNUP_ENABLED === 'true' && (
              <Link href="/newsletter" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#91efda] hover:underline">
                Get a free weekly journal prompt <span aria-hidden="true">→</span>
              </Link>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
