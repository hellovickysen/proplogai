// A small, bounded proof for the public form. Work is batched off the UI thread.
export async function solveNewsletterCheck(token) {
  const encoder=new TextEncoder();
  for (let i=0;i<65536;i+=64) {
    const batch=await Promise.all(Array.from({length:64},(_,j)=>
      crypto.subtle.digest('SHA-256',encoder.encode(token+':'+(i+j)))));
    const index=batch.findIndex(bytes=>{
      const b=new Uint8Array(bytes);
      return b[0]===0 && b[1]<16;
    });
    if (index>=0) return i+index;
  }
  throw new Error('Retry newsletter check');
}

// Same-origin browser module shared by the app and the separately deployed blog.
export async function requestInsights(email, website='', request=fetch) {
  try {
    const signal=AbortSignal.timeout(16000);
    const submit=payload=>request('/api/marketing/subscribe',{method:'POST',signal,
      headers:{'Content-Type':'application/json'},body:JSON.stringify({email,website,...payload})});
    const check=await submit({step:'check'});
    if(check.status===422)return 'invalid';
    if(check.status===429)return 'busy';
    if(!check.ok)return 'error';
    const {token}=await check.json();
    if(!token)return 'error';
    const result=await submit({token,count:await solveNewsletterCheck(token)});
    if(result.status===429)return 'busy';
    return result.status===202?'requested':'error';
  } catch {return 'error';}
}
export const insightsStatus={
  requested:'If eligible, check your inbox for a separate confirmation link. It expires in 24 hours. Already subscribed? You’re all set.',
  busy:'We’ve reached the signup limit. Please try again later.',
  invalid:'Please use a valid, permanent email address.',
  error:'We couldn’t request a confirmation email. Please try again in a moment.'
};
