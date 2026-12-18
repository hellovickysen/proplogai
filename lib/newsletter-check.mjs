import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const hash = s => createHash('sha256').update(s).digest('hex');
function signature(seed,email,ip,key) {
  return createHmac('sha256',key).update(JSON.stringify(['newsletter-v1',seed,email,ip])).digest('hex');
}

export function challenge(email,ip,key,now=Date.now()) {
  const seed = now + '.' + randomBytes(16).toString('hex');
  return seed + '.' + signature(seed,email,ip,key);
}

export function checkProof(token,count,email,ip,key,now=Date.now()) {
  if (typeof token!=='string'||!/^\d{13}\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(token)||
      !Number.isSafeInteger(count)||count<0||count>=65536) return null;
  const [at,salt,mac]=token.split('.');
  if (now<Number(at)||now-Number(at)>180000) return null;
  const expected=signature(at+'.'+salt,email,ip,key);
  if (!timingSafeEqual(Buffer.from(mac),Buffer.from(expected))) return null;
  return hash(token+':'+count).startsWith('000') ? hash(token) : null;
}

export function sameSite(request) {
  const origin=request.headers.get('origin');
  const site=request.headers.get('sec-fetch-site');
  return !!origin && origin===new URL(request.url).origin && (!site || site==='same-origin');
}
