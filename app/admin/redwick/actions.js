'use server';

import { adminDB } from './access';
import { registrations } from '@/lib/redwick/segments.mjs';

export async function findRegistrations(key,search,page) {
  const db = await adminDB();
  if (!db) return {error:'Admin access required.'};
  return registrations(db,key,search,page);
}
