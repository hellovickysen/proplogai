import Link from 'next/link';

export default function NewsletterPrompt({ children }) {
  if (process.env.MARKETING_SIGNUP_ENABLED !== 'true') return null;
  return (
    <aside className="mt-8 border-l-2 border-[#91efda] py-1 pl-5">
      <p className="font-mono text-xs uppercase tracking-widest text-[#91efda]">Journal prompt</p>
      <p className="mt-2 text-base leading-relaxed text-slate-100">{children}</p>
      <Link href="/newsletter" className="mt-2 inline-block py-1 text-sm text-cyan-200 underline decoration-cyan-200/50 underline-offset-4">
        Get a free prompt each week <span aria-hidden="true">→</span>
      </Link>
    </aside>
  );
}
