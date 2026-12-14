import {cache} from 'react';
import {createAdminClient} from '@/lib/supabase/admin';

// Request-scoped so the shell and dashboard can share a single private read.
export const readJournalOnboarding=cache(async uid=>{
  if (!uid || process.env.JOURNAL_TIPS_ENABLED!=='true')return null;
  try {
    const db=createAdminClient();
    if(!db)return null;
    const {data,error}=await db.rpc('journal_onboarding_state',{uid});
    return !error && typeof data?.inApp==='boolean'?data:null;
  } catch {return null;}
});
