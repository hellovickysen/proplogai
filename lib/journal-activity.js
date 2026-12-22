import { createAdminClient } from '@/lib/supabase/admin';

// Called only after authenticating the owner. Tracking must never break a journal save.
export async function journalActivity(uid,manual=null,meaningful=true) {
  if (!uid || process.env.JOURNAL_TIPS_ENABLED!=='true') return false;
  try {
    const db=createAdminClient();
    if (!db) return false;
    const {data,error}=await db.rpc(manual?'journal_trade_saved':'journal_tip_visit',{uid,manual,meaningful})
      .abortSignal(AbortSignal.timeout(1800));
    if (error) throw new Error();
    return data===true;
  } catch { console.error('[journal-tips] visit unavailable'); return false; }
}

export const disableTips=()=>({enabled:false,changed_at:new Date().toISOString(),
  last_seen:null,last_action:null,manual_ids:[],reminder_kinds:[],pause_until:null});
