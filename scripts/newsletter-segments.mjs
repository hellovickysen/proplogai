// Offline only. Input contains opaque local IDs, never mailbox addresses.
import { readFileSync } from 'node:fs';
import { newsletterSegment } from '../lib/newsletter-series.mjs';

const rows = JSON.parse(readFileSync(0,'utf8'));
if (!Array.isArray(rows)) throw Error('Expected a JSON array of subscriber observations');
const seen = new Set();
const now = Date.now();
const report = rows.map(row=>{
  if (!/^[a-z0-9_-]{1,80}$/i.test(row?.id ?? '') || seen.has(String(row.id)))
    throw Error('Use unique, opaque subscriber IDs');
  seen.add(String(row.id));
  return {id:row.id,segment:newsletterSegment(row,now)};
});
console.log(JSON.stringify(report,null,2));
