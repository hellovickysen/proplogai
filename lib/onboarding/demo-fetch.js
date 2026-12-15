export function workspaceFetch(origin, getDemo) {
  return (input, init = {}) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    const demo = getDemo();
    if (!demo || !url.pathname.startsWith('/rest/v1/')) return fetch(input, init);
    const method = init.method || 'GET';
    if (!['GET','HEAD'].includes(method)) {
      return Promise.resolve(Response.json({message:'Demo data is read-only.'},{status:403}));
    }
    const dest = new URL('/api/onboarding/demo', origin);
    dest.search = url.search;
    dest.searchParams.set('demo',demo);
    dest.searchParams.set('table',url.pathname.slice('/rest/v1/'.length));
    const headers = new Headers();
    headers.set('Accept',new Headers(init.headers).get('Accept') || 'application/json');
    return fetch(dest,{method,headers,cache:'no-store',signal:init.signal});
  };
}
