import Link from 'next/link';
import Logo from '@/components/Logo';
import Checklist from './Checklist';

export const metadata={title:'Trading journal checklist | PropLogAI',robots:'noindex'};
export default function ChecklistPage(){
  return <main className="min-h-screen bg-[#090d16] px-4 py-7 text-white print:bg-white print:p-0 print:text-black">
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 print:mb-3">
        <Link href="/"><Logo /></Link>
        <span className="font-mono text-xs uppercase tracking-widest text-cyan-200 print:text-black">Weekly Trading Insights</span>
      </header>
      <Checklist />
      <p className="mt-5 text-center text-xs text-slate-300 print:mt-3 print:text-black">PropLogAI · proplogai.com/newsletter · For personal review and education</p>
    </div>
  </main>;
}
