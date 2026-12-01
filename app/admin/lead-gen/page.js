import { createClient } from '@/lib/supabase/server';
import LeadsTab from '@/app/dashboard/admin/prop-firms/LeadsTab';

export const metadata = { title: 'Lead Gen | Admin | PropLogAI' };

export default async function AdminLeadGenPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return <section><header className="studio-mast"><h1>Lead generation</h1></header><LeadsTab adminEmail={user?.email} /></section>;
}
