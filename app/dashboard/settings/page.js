import { GuideSlot } from '@/components/onboarding/WorkspaceTour';
import StudioSurface from '@/components/layout/StudioSurface';
import { createClient } from '@/lib/supabase/server';
import SettingsTabs from '@/components/settings/SettingsTabs';
import { getUserAccess } from '@/lib/plans';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({ searchParams }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: prefs, error: prefsError } = await supabase
    .from('user_preferences')
    .select('*, custom_setups')
    .eq('user_id', user.id)
    .maybeSingle();

  if (prefsError) {
    return (
      <StudioSurface kind="account">
        <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">Settings</h1>
        <p className="text-white/50">
          Something went wrong loading your data. Please try refreshing the page.
        </p>
      </div>
      </StudioSurface>
    );
  }

  // Plan access
  const access = await getUserAccess(supabase, user);
  const planAccess = access.toJSON();

  // Subscription data for billing tab
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('plan, status, billing_cycle, trial_ends_at, renews_at, cancelled_at, razorpay_subscription_id')
    .eq('user_id', user.id)
    .maybeSingle();

  // Backup status is optional until the staging migration has been applied.
  const { data: backupConnection } = await supabase
    .from('backup_drive_connections')
    .select('id, status, provider_email, provider_folder_id')
    .eq('user_id', user.id)
    .maybeSingle();
  const { data: latestBackup } = await supabase
    .from('backup_runs')
    .select('completed_at')
    .eq('user_id', user.id)
    .eq('destination', 'local_download')
    .eq('status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: latestCloudBackup } = await supabase.from('backup_runs').select('completed_at').eq('user_id', user.id).eq('destination', 'google_drive').eq('status', 'completed').order('completed_at', { ascending: false }).limit(1).maybeSingle();
  const { count: cloudVersionCount } = await supabase.from('backup_runs').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('destination', 'google_drive').eq('status', 'completed').not('provider_file_id', 'is', null);
  const backupStatus = {
    driveConnected: backupConnection?.status === 'connected',
    driveEmail: backupConnection?.provider_email || null,
    driveFolderId: backupConnection?.provider_folder_id || null,
    cloudVersionCount: cloudVersionCount || 0,
    lastCompletedAt: latestBackup?.completed_at || null,
    lastCloudBackupAt: latestCloudBackup?.completed_at || null,
  };

  // From Razorpay callback redirect
  const paymentStatus = searchParams?.status || null;
  const activeTab = searchParams?.tab || null;

  return (
    <StudioSurface kind="account">
      <div className="p-6 max-w-3xl mx-auto">
      <header className="studio-mast">
        <h1 className="text-2xl font-bold mb-1">Settings</h1>
        <p className="text-sm text-white/55 mt-1">Profile, public sharing, journal preferences, and billing.</p>
      </header>

      <GuideSlot />
      <SettingsTabs
        user={user}
        prefs={prefs}
        planAccess={planAccess}
        subscription={subscription || null}
        backupStatus={backupStatus}
        paymentStatus={paymentStatus}
        initialTab={activeTab}
      />
    </div>
    </StudioSurface>
  );
}
