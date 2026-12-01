import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { categoryLabel, milestoneDate } from '@/lib/trophy-display';
import { CertificateImage, CertificateActions } from '@/components/trophies/Certificate';
import Logo from '@/components/Logo';
import '@/components/trophies/trophies.css';

export const dynamic = 'force-dynamic';

const publicTrophy = cache(async shareId => {
  const supabase = createClient();
  const { data, error } = await supabase.from('trophies')
    .select('title, category, description, file_url, firm_name, trophy_date, created_at')
    .eq('share_id', shareId).eq('is_public', true).maybeSingle();
  if (error) throw new Error('Unable to load this certificate.');
  return data;
});

export async function generateMetadata({ params }) {
  const trophy = await publicTrophy(params.id);
  if (!trophy) return { title: 'Trophy — PropLogAI' };
  const title = trophy.title + ' — PropLogAI';
  const description = trophy.description || categoryLabel(trophy.category) + ' shared on PropLogAI';
  return {
    title, description,
    openGraph: { title, description, images: trophy.file_url ? [{ url: trophy.file_url }] : [] },
    twitter: { card: 'summary_large_image', title, description, images: trophy.file_url ? [trophy.file_url] : [] },
  };
}

export default async function PublicTrophyPage({ params }) {
  const trophy = await publicTrophy(params.id);
  if (!trophy) notFound();
  const date = milestoneDate(trophy);
  return <main className="tw-public">
    <div className="tw-public-inner">
      <header className="tw-public-brand">
        <Link href="/" aria-label="PropLogAI home"><Logo size={30} /></Link>
        <span>Shared certificate</span>
      </header>
      <article className="tw-public-print">
        <header>
          <p className="tw-kind">{categoryLabel(trophy.category)}</p>
          <h1>{trophy.title}</h1>
          <p className="tw-meta">{[trophy.firm_name, date].filter(Boolean).join(' · ')}</p>
        </header>
        <CertificateImage trophy={trophy} eager />
        <footer>
          {trophy.description && <p className="tw-description">{trophy.description}</p>}
          <CertificateActions trophy={trophy} />
        </footer>
      </article>
    </div>
  </main>;
}
