// Server-only adapter. No route, cron or webhook invokes this in phases 1–2.
import {validName} from './access.mjs';
import {scriptId,syncAccess} from './tradingview.mjs';

const endpoint='https://www.tradingview.com/api/public/v1/pine/scripts/'+scriptId+'/access/';
const known=new Set(['invalid_key','expired_key','revoked_key','plan_required','author_banned',
  'scope_required','user_not_found','script_not_found','self_grant','script_hidden',
  'expiration_invalid','rate_limit','daily_limit_reached','invalid_request','bad_request']);

function failure(code,retryAfter){
  const error=new Error(code);
  if(code==='rate_limit')error.retryAfter=Math.max(1,Number.parseInt(retryAfter,10)||60);
  return error;
}

export function tradingViewClient(env,request=fetch){
  if(typeof window!=='undefined'||env.VERCEL_ENV!=='production'||env.REDWICK_ACCESS_ENABLED!=='true'||
    env.REDWICK_TV_ACCESS_ENABLED!=='true'||!env.REDWICK_TV_API_KEY?.trim())return null;
  async function call(method,username,end){
    if(!validName(username))throw failure('invalid_username');
    if(method==='POST'&&(!Number.isSafeInteger(end)||end<=Date.now()||end>=8640000000000000))
      throw failure('invalid_end');
    let response;
    try{
      response=await request(endpoint+username+'/',{
        method,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000),
        headers:{'X-Api-Key':env.REDWICK_TV_API_KEY,'Content-Type':'application/json'},
        body:method==='POST'?JSON.stringify({expires_at:new Date(end).toISOString()}):undefined
      });
    }catch{throw failure('transport_unknown');}
    if(method==='DELETE'&&response.status===204)return null;
    if(method==='POST'&&[200,201].includes(response.status))return;
    const result=await response.json().catch(()=>null);
    if(!response.ok){
      if(method==='GET'&&response.status===404&&result?.code==='access_not_found')return null;
      throw failure(known.has(result?.code)?result.code:'provider_error',response.headers.get('retry-after'));
    }
    if(method!=='GET'||response.status!==200||!validName(result?.username)||
        result.username.toLowerCase()!==username.toLowerCase()||
        (result.expires_at!==null&&(typeof result.expires_at!=='string'||!Number.isFinite(Date.parse(result.expires_at)))))
      throw failure('unexpected_response');
    return {end:result.expires_at===null?null:Date.parse(result.expires_at)};
  }
  return {read:name=>call('GET',name),set:(name,end)=>call('POST',name,end),remove:name=>call('DELETE',name)};
}

export async function runTradingViewJob(order,job,env=process.env,request=fetch){
  return syncAccess(tradingViewClient(env,request),order,job);
}
