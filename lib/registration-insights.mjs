const key='proplogai:insights-request';
export function dashboardAfterRegistration(optIn,method,storage,now=Date.now()) {
  if(!optIn)return '/dashboard';
  try {
    const id=crypto.randomUUID();
    (storage??window.sessionStorage).setItem(key,JSON.stringify({id,method,at:now}));
    return '/dashboard?insights='+id;
  } catch {return '/dashboard?insights=manual';}
}

export function consumeRegistrationIntent(id,storage,now=Date.now()) {
  if(!id)return null;
  try {
    const store=storage??window.sessionStorage;
    const item=JSON.parse(store.getItem(key));
    if(!item||item.id!==id)return null;
    store.removeItem(key);
    if(!Number.isFinite(item.at)||item.at>now||now-item.at>15*60*1000)return null;
    return ['google','email'].includes(item.method)?item.method:null;
  } catch {return null;}
}
