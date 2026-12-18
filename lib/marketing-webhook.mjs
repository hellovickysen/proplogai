import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifiedEvent(raw,headers,secret,now=Date.now()) {
  const id=headers.get('svix-id');
  const timestamp=headers.get('svix-timestamp');
  if (!secret?.startsWith('whsec_') || !id || !/^\d+$/.test(timestamp) ||
    Math.abs(now/1000-Number(timestamp))>300) return null;
  const key=Buffer.from(secret.slice(6),'base64');
  if (key.length<16) return null;
  const expected=createHmac('sha256',key).update(id+'.'+timestamp+'.'+raw).digest();
  const valid=(headers.get('svix-signature')||'').split(' ').some(part=>{
    const [version,signature]=part.split(',');
    if (version!=='v1'||!signature) return false;
    const bytes=Buffer.from(signature,'base64');
    return bytes.length===expected.length && timingSafeEqual(bytes,expected);
  });
  if (!valid) return null;
  try {
    const {type,data}=JSON.parse(raw);
    if (!type || !data) return null;
    const block = (type==='contact.updated' && data.unsubscribed===true) ||
      type==='contact.deleted' || type==='email.complained' || type==='email.bounced' || type==='email.suppressed';
    const email=type.startsWith('contact.') ? data.email : data.to?.[0];
    return {id,type,recipient:typeof email==='string' ? email.toLowerCase() : null,broadcast:data.broadcast_id,emailId:data.email_id,block:block && typeof email==='string' ? email.toLowerCase() : null};
  } catch { return null; }
}
