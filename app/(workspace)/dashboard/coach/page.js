import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import CoachHero from '@/components/coach/CoachHero';

export const dynamic = 'force-dynamic';

export default async function CoachPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  return (
    <div className="ws-page coach-page">
      <CoachHero />
      <section className="coach-focus mt-5 flex min-h-56 flex-col items-center justify-center text-center" aria-labelledby="coach-coming-soon">
        <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-xl border border-cyan-200/20 bg-cyan-200/10 text-2xl text-cyan-200">✦</span>
        <h2 id="coach-coming-soon">Coming soon</h2>
        <p className="coach-copy">Propol AI Coach is in development.</p>
      </section>
    </div>
  );
}
