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
