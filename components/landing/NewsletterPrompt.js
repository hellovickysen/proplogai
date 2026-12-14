import Link from 'next/link';
import Newsletter from './Newsletter';

export default function NewsletterPrompt({ children }) {
  if (process.env.MARKETING_SIGNUP_ENABLED !== 'true') return null;
  return (
    <aside className="mt-8 border-l-2 border-[#91efda] py-1 pl-5">
      <p className="font-mono text-xs uppercase tracking-widest text-[#91efda]">Journal prompt</p>
      <p className="mt-2 text-base leading-relaxed text-slate-100">{children}</p>
      <h2 className="mt-5 text-lg font-semibold text-white">Get the free trading journal checklist</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">Get a printable checklist when you confirm, then one exercise each week. Your calculator results stay separate.</p>
      <div className="max-w-xl"><Newsletter standalone /></div>
      <Link href="/newsletter#sample" className="mt-2 inline-block py-1 text-sm text-cyan-200 underline decoration-cyan-200/50 underline-offset-4">
        Read a sample first <span aria-hidden="true">→</span>
      </Link>
    </aside>
  );
}
