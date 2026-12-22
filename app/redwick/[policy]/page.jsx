import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { policies, policyLinks, support } from '../legal-content.mjs';
import s from './legal.module.css';
import AnalyticsPreferences from '../AnalyticsPreferences';

export function generateStaticParams() {
  return Object.keys(policies).map(policy => ({ policy }));
}

export function generateMetadata({ params }) {
  const policy = Object.hasOwn(policies, params.policy) && policies[params.policy];
  if (!policy) return {};
  return {
    title: policy.title + ' | RedWick GoldPulse V1',
    description: policy.intro,
    robots: { index: false, follow: true },
    alternates: { canonical: '/redwick/' + params.policy }
  };
}

export default function PolicyPage({ params }) {
  const policy = Object.hasOwn(policies, params.policy) && policies[params.policy];
  if (!policy) notFound();

  return <main className={s.page}>
    <header className={s.header}>
      <div className={s.wrap}>
        <Link href="/redwick" className={s.brand}>
          <Image src="/redwick/logo.png" alt="" width={48} height={48}/>
          <span>RED<b>WICK</b><small>by PropLogAI</small></span>
        </Link>
        <Link href="/redwick#waitlist" className={s.back}>← Back to GoldPulse</Link>
      </div>
    </header>
    <div className={s.wrap}>
      <div className={s.hero}>
        <p className={s.eyebrow}>GoldPulse V1 · Policies</p>
        <h1>{policy.title}</h1>
        <p>{policy.intro}</p>
        <div className={s.draft}>{params.policy === 'terms' || params.policy === 'refund-policy' ? 'Planned paid access · Final checkout terms will be provided before sales open.' : 'Waitlist notice · Updated 22 December 2026.'}</div>
      </div>
      <div className={s.layout}>
        <nav className={s.nav} aria-label="GoldPulse policies">
          {policyLinks.map(({href,label}) => <Link key={href} href={href}
            aria-current={href === '/redwick/' + params.policy ? 'page' : undefined}>{label}</Link>)}
        </nav>
        <article className={s.article}>
          {policy.sections.map(([heading, paragraphs]) => <section key={heading}>
            <h2>{heading}</h2>
            {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </section>)}
          <section className={s.contact}>
            <h2>Questions?</h2>
            <p>Contact <a href={'mailto:' + support}>{support}</a> about this policy.</p>
            {params.policy === 'privacy' && <Link href="/privacy">PropLogAI privacy policy ↗</Link>}
          </section>
        </article>
      </div>
      <footer className={s.footer}>
        <Link href="/redwick">RedWick GoldPulse V1</Link>
        <span>Past results do not guarantee future results.</span><AnalyticsPreferences/>
      </footer>
    </div>
  </main>;
}
