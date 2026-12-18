import Link from 'next/link';
import { notFound } from 'next/navigation';
import Logo from '@/components/Logo';
import Newsletter from '@/components/landing/Newsletter';

const title = 'Weekly Trading Insights | PropLogAI';
const description = 'One free trading journal exercise each week. See a sample and learn how to review the decisions behind your trades.';
const url = 'https://proplogai.com/newsletter';

export const metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, type: 'website', siteName: 'PropLogAI' },
  twitter: { card: 'summary', title, description },
};

export default function NewsletterPage() {
  if (process.env.MARKETING_SIGNUP_ENABLED !== 'true') notFound();

  return (
    <div className="flex min-h-screen flex-col bg-[#090d16] text-slate-100"
      style={{ backgroundImage: 'radial-gradient(ellipse at 80% 36%, #203b4166, transparent 48%), radial-gradient(ellipse at 12% 10%, #2a244766, transparent 50%)' }}>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-6 sm:px-10">
        <Link href="/" aria-label="PropLogAI home"><Logo /></Link>
        <Link href="/tools" className="text-sm text-slate-300 hover:text-white">Free tools <span aria-hidden="true">↗</span></Link>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 py-10 sm:px-10 sm:py-16 lg:grid-cols-[1.06fr_1fr] lg:gap-16">
        <section id="subscribe" aria-labelledby="headline" className="mx-auto w-full min-w-0 max-w-xl scroll-mt-5">
          <p className="flex items-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#91efda]">
            <span aria-hidden="true" className="h-2 w-2 rotate-45 border border-current" /> Weekly Trading Insights
          </p>
          <h1 id="headline" className="mt-5 text-[clamp(2.5rem,5.4vw,4.6rem)] font-semibold leading-[1.06] tracking-[-0.055em]">
            One trade.<br /><span className="text-[#c6b1ff]">One question.</span>
          </h1>
          <p className="mb-7 mt-6 max-w-md text-base leading-relaxed text-slate-300 sm:text-lg">
            Confirm your email to get a free, printable trading journal checklist. Each week, get one two-minute exercise you can use in any journal.
          </p>
          <Newsletter standalone />
          <a href="#sample" className="mt-5 inline-block text-sm text-[#91efda] underline underline-offset-4 lg:hidden">Read a sample first ↓</a>
        </section>

        <article id="sample" aria-labelledby="sample-title" className="relative mx-auto w-full min-w-0 max-w-xl scroll-mt-5 rounded-2xl bg-[#f5f4ed] px-6 py-7 text-[#182334] shadow-2xl sm:p-10">
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#29384a]/20 pb-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#495769]">Sample issue</p>
            <svg aria-hidden="true" viewBox="0 0 94 32" width="94" height="32" fill="none" strokeWidth="2">
              <path d="M1 26H93M1 16H93M1 6H93" stroke="#d8dcd9" strokeWidth="1" />
              <path d="M9 10V30M39 6V24M69 1V19" stroke="#7555ad" />
              <path d="M24 9V27M54 3V25M84 4V28" stroke="#157366" />
              <path d="M9 15V24M39 10V18M69 4V13" stroke="#7555ad" strokeWidth="8" />
              <path d="M24 13V21M54 9V19M84 10V23" stroke="#157366" strokeWidth="8" />
            </svg>
          </div>
          <h2 id="sample-title" className="text-[1.65rem] font-semibold leading-tight tracking-[-0.04em] sm:text-3xl">Would you still give that trade an A if it lost?</h2>
          <div className="mt-5 space-y-4 text-[15px] leading-[1.7] text-[#334155]">
            <p>You waited for a candle to close before entering. The trade lost. On the next setup, you jumped in early and made money. Which decision would you repeat?</p>
            <p>Cover the result of one trade and finish these sentences from your entry notes.</p>
            <div className="border-l-2 border-[#7555ad] pl-4 font-medium text-[#443276]">
              <p>My rule was ______.</p>
              <p>What I actually did was ______.</p>
            </div>
            <p>Now uncover the result. If it changes how you grade the decision, write down why.</p>
          </div>
          <p className="mt-6 font-mono text-xs text-[#495769]">PropLogAI</p>
          <a href="#subscribe" className="mt-5 inline-block py-2 text-sm font-semibold text-[#443276] underline underline-offset-4 lg:hidden">
            Back to signup ↑
          </a>
        </article>
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 px-5 py-6 text-xs text-slate-400 sm:px-10">
        <p>For education only. No financial advice or trade signals.</p>
        <Link href="/contact" className="underline underline-offset-4">Contact PropLogAI</Link>
      </footer>
    </div>
  );
}
