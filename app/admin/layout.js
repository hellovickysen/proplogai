import StudioSurface from '@/components/layout/StudioSurface';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, ADMIN_EMAIL } from '@/lib/supabase/admin';
import Link from 'next/link';
import AdminNavigation from '@/components/admin/AdminNavigation';
import { LogoMark } from '@/components/Logo';
import NotificationBell from '@/components/notifications/NotificationBell';

export const dynamic = 'force-dynamic';

/* Admin notification types — only these show in the admin bell */
const ADMIN_TYPES = ['new_support_ticket', 'new_user_signup', 'ticket_user_replied', 'ticket_closed'];

export default async function AdminLayout({ children }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');
  if (user.email !== ADMIN_EMAIL) redirect('/dashboard');

  // Admin-only notification count (filtered to admin types)
  let notifCount = 0;
  try {
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false)
      .in('type', ADMIN_TYPES);
    notifCount = count || 0;
  } catch (e) {}

  // Open ticket count for sidebar badge
  let ticketCount = 0;
  try {
    const sb = createAdminClient();
    if (sb) {
      const { count } = await sb
        .from('support_tickets')
        .select('id', { count: 'exact', head: true })
        .in('status', ['open', 'in_progress']);
      ticketCount = count || 0;
    }
  } catch (e) {}

  return (
    <StudioSurface kind="ops">
      <div className="flex min-h-screen">
      <aside className="hidden w-56 flex-shrink-0 flex-col border-r border-white/10 bg-[#0a0a12] sm:flex">
        <div className="px-4 pb-4 pt-5">
          <Link href="/admin" className="flex items-center gap-2">
            <LogoMark size={32} />
            <div>
              <span className="font-display text-sm font-bold">Admin Panel</span>
              <p className="font-mono text-[11px] text-white/40">PropLogAI</p>
            </div>
          </Link>
        </div>
        <AdminNavigation ticketCount={ticketCount} />
        <div className="border-t border-white/[0.06] px-4 py-3">
          <Link href="/dashboard" className="text-xs text-cyan-400 hover:underline">&larr; Back to app</Link>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-4 sm:px-6">
          {/* Mobile: back link + admin label */}
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-white/5 text-sm text-white/70 sm:hidden">&larr;</Link>
            <span className="font-mono text-xs uppercase tracking-wider text-white/55">Admin</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationBell initialCount={notifCount} typeFilter={ADMIN_TYPES} />
            <span className="hidden font-mono text-xs text-white/40 sm:block">{user.email}</span>
          </div>
        </header>
        <AdminNavigation mobile ticketCount={ticketCount} />
        <main className="flex-1 px-4 py-4 sm:px-6 sm:py-6">{children}</main>
      </div>
    </div>
    </StudioSurface>
  );
}
