import { createClient } from '@/lib/supabase/server';
import { ADMIN_EMAIL,createAdminClient } from '@/lib/supabase/admin';

export async function adminDB() {
  if (!ADMIN_EMAIL) return null;
  const {data:{user}} = await createClient().auth.getUser();
  if (!user?.email || user.email !== ADMIN_EMAIL) return null;
  return createAdminClient();
}
