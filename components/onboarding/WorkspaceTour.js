'use client';

import WelcomeQuestions from './WelcomeQuestions';
import { createPortal } from 'react-dom';
import { events } from '@/lib/onboarding/guide.mjs';
import { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import './workspace-tour.css';

const stops = [
  ['/dashboard', '.ws-metrics', 'Dashboard', 'Your demo dashboard', 'These are sample trades. Net P&L shows how much this account made or lost. Win rate shows how often a trade made money.'],
  ['/dashboard/accounts', '[data-walk="account-form"] input, [data-walk="add-account"]', 'Accounts', 'Create a trading account', 'Choose Add account. Give it a name, enter your starting balance, then choose Create account. This keeps its trades together.'],
  ['/dashboard/rulebook', '.rb-empty, .rb-limits', 'Rulebook', 'Set your trading rules', 'Open Edit rules to set a daily loss limit and a daily trade limit. You can check both here before you trade.'],
  ['/dashboard/playbook', '[data-walk="playbook"] button, [data-walk="playbook"]', 'Playbook', 'Keep your strategies here', 'A setup is what you look for before a trade. Choose New setup, name it and save it, or use a ready-made setup.'],
  ['/dashboard/trades/new', '[data-walk-panel="trade"]', 'Add Trade', 'Log a closed trade', 'Use this form to record what you traded, your entry and exit prices, and how the trade went. Add a chart screenshot or note in Journal, then save the trade.'],
  ['/dashboard/calendar', '[data-walk-panel="calendar"]', 'Calendar', 'See your trades by day', 'This calendar shows your results for the month. Select a day with trades to see what you logged.'],
  ['/dashboard/analytics', '.ws-an-views', 'AI Analytics', 'Review your trading patterns', 'Come here after logging trades to see your results, compare setups and check how often you followed your rules.'],
  ['/dashboard/trophies', '.tw-empty .ws-primary, .tw-hero .ws-primary', 'Trophy Wall', 'Keep your achievements together', 'Add a certificate when you pass a challenge, get funded or receive a payout.'],
  ['/dashboard/prop-expenses', '.ws-expenses .ws-section-head button', 'Prop Expenses', 'Record a trading expense', 'Add a challenge fee or reset fee here. Your expenses and payouts show what you have spent and earned.'],
  ['/dashboard', '[data-tour="share-btn"] button, .ws-hero-actions button', 'Share', 'Share your results on social media', 'Select Share, then choose Today’s P&L or Total P&L. Download the card and post it on social media.']
];
const taskLabels = ['Set up rules','Add a strategy','Log a trade','Open a calendar trade','See your analytics','Add a certificate','Add an expense','Export a profit card','Create an account'];

const taskStops = [...stops.slice(2), stops[1]];
const welcomeStop = ['/dashboard','.ws-metrics','Welcome','Welcome to your PropLogAI dashboard','Start the tour to explore a demo account with sample trades, rules, expenses and certificates. When you finish or leave, we remove the demo and bring you back to your own dashboard.'];

async function send(endpoint,owner,patch) {
  const response = await fetch('/api/onboarding/'+endpoint,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...patch,owner}),keepalive:true
  });
  if (!response.ok) throw new Error('Could not save tour progress');
  return response;
}

// Wait for the dashboard's own React boundary to mount before inserting a checklist.
const GuideContext = createContext(null);

export function GuideSlot() {
  const setSlot = useContext(GuideContext);
  return <div id="guide-slot" ref={setSlot} />;
}

export default function WorkspaceTour({userId,initial,children}) {
  const [target,setTarget] = useState(null);
  return <GuideContext.Provider value={setTarget}>
    <Guide userId={userId} initial={initial} slot={target} />
    {children}
  </GuideContext.Provider>;
}

function Guide({userId,initial,slot}) {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const raw = params.get('tour');
  const taskIndex = Number(params.get('task')) - 1;
  const task = taskIndex >= 0 && taskStops[taskIndex]?.[0] === path ? taskStops[taskIndex] : null;
  const index = Number(raw) - 1;
  const demo = params.get('demo');
  const welcome = !demo && raw === '1' && path === '/dashboard';
  const stop = welcome ? welcomeStop : demo ? stops[index] : null;
  const active = stop && stop[0] === path;
  const dialog = useRef(null), title = useRef(null);
  const save = useCallback(patch => send('progress',userId,patch),[userId]);
  const [intro,setIntro] = useState(initial.ask);
  const [enabled,setEnabled] = useState(initial.enabled);
  const [done,setDone] = useState(initial.done);
  const [retry,setRetry] = useState(null);
  const questions = intro && path === '/dashboard' && !raw && !demo && !task;
  const [error,setError] = useState('');
  const formOpen = Boolean(demo && index === 1 && params.get('form') === 'new');
  const [pending,setPending] = useState(false);
  const [hidden,setHidden] = useState(initial.hidden || !initial.enabled);
  const [checks,setChecks] = useState([]);
  const showList = !active && !questions && !demo && !task &&
    (path === '/dashboard/settings' || (path === '/dashboard' && enabled && !hidden));

  async function completeWelcome(skip) {
    await save({action:'welcome'});
    setIntro(false);
    if (!skip) router.replace('/dashboard?tour=1',{scroll:true});
  }
  async function toggle() {
    setPending(true);
    setError('');
    try {
      await save({action:'hide',hidden:!hidden});
      setHidden(!hidden);
      setEnabled(true);
    } catch {setError('Could not save this change. Try again.');}
    finally {setPending(false);}
  }
  function go(i) {
    setPending(true);
    if (demo) window.location.replace(stops[i][0]+'?tour='+(i+1)+'&demo='+encodeURIComponent(demo));
    else router.push('/dashboard?tour=1',{scroll:true});
  }
  async function start() {
    setPending(true);
    setError('');
    try {
      if (intro || !enabled) await save({action:'welcome'});
      const response = await send('demo',userId,{action:'start'});
      const {id} = await response.json();
      window.location.replace('/dashboard?tour=1&demo='+encodeURIComponent(id));
    } catch {setPending(false);setError('Could not open the demo. Try again.');}
  }
  async function finish() {
    setPending(true);
    setError('');
    try {
      if (demo) await send('demo',userId,{action:'end',id:demo});
      else if (intro) await save({action:'welcome'});
      window.location.replace('/dashboard');
    } catch {setPending(false);setError('Could not close the demo. Try again.');}
  }
  useEffect(() => {setPending(false);setError('');},[path,raw]);

  useEffect(() => {
    if (!active) return;
    const box = dialog.current;
    const main = document.querySelector('main');
    let target = null;
    const update = (event) => {
      const next = stop[1].split(', ').flatMap(selector => [...(main?.querySelectorAll(selector) || [])]).find(el => el.getClientRects().length);
      if (!box) return;
      if (!next) { if (!box.open) box.showModal(); return; }
      const newTarget = target !== next;
      if (newTarget) {
        target = next;
        if (!box.open) box.showModal();
        const before = target.getBoundingClientRect();
        if (!target.hasAttribute('data-walk-panel') && (before.top < 65 || before.top > innerHeight * .74)) target.scrollIntoView({block:'center',behavior:'instant'});
        title.current?.focus({preventScroll:true});
      }
      let rect = target.getBoundingClientRect();
      const w = box.offsetWidth, h = box.offsetHeight, edge = 12;
      const gap = 21;
      const clamp = (v,min,max) => Math.max(min,Math.min(v,max));
      const right = rect.right + gap + w <= innerWidth-edge;
      const left = !right && rect.left-gap-w >= edge;
      if (target.hasAttribute('data-walk-panel') && (newTarget || event?.type === 'resize')) {
        // Reserve room for the tip above a wide panel. Long forms keep their full outline.
        const top = right || left ? 72 : h + gap + edge + 2;
        main.style.removeProperty('--wt-panel-space');
        const documentTop = target.getBoundingClientRect().top + window.scrollY;
        main.style.setProperty('--wt-panel-space', Math.max(0, top - documentTop) + 'px');
        window.scrollBy({top:target.getBoundingClientRect().top - top,behavior:'instant'});
        rect = target.getBoundingClientRect();
      }
      const below = rect.bottom + gap, above = rect.top - h - gap;
      const under = below+h <= innerHeight-edge || (above<edge && rect.top < innerHeight-rect.bottom);
      const x = clamp(right ? rect.right+gap : left ? rect.left-gap-w : rect.left,edge,innerWidth-w-edge);
      const y = clamp(right || left ? rect.top : under ? below : above,edge,innerHeight-h-edge);
      const horizontal = right || left;
      box.dataset.arrow = right ? 'left' : left ? 'right' : under ? 'top' : 'bottom';
      const tip = horizontal ? clamp(rect.top+rect.height/2-y,22,h-22) : clamp(rect.left+Math.min(rect.width/2,w/2)-x,22,w-22);
      box.style.setProperty('--tip',tip+'px');
      box.style.left = x + 'px';
      box.style.top = y + 'px';
      for (const [k,v] of Object.entries({l:rect.left-3,t:rect.top-3,r:rect.right+3,b:rect.bottom+3})) box.style.setProperty('--'+k,v+'px');
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.querySelector('main') || document.body,{childList:true,subtree:true});
    window.addEventListener('resize',update); window.addEventListener('scroll',update,true);
    return () => {
      observer.disconnect(); window.removeEventListener('resize',update); window.removeEventListener('scroll',update,true);
      main?.style.removeProperty('--wt-panel-space');
      if (box?.open) box.close();
    };
  },[active,stop,formOpen,pending,error]);

  const mark = useCallback(async name => {
    if (!events.includes(name) || done.includes(name) || demo || active) return;
    try {
      await save({action:'complete',name});
      setDone(previous => [...new Set([...previous,name])]);
      setRetry(null);
    } catch {setRetry(name);}
  },[save,done,demo,active]);

  useEffect(() => {
    if (active || demo || (!enabled && !task)) return;
    const complete = event => mark(event.detail);
    window.addEventListener('workspace-task-complete',complete);
    let observer;
    if (path === '/dashboard/analytics' && !done.includes('analytics')) {
      const check = () => {
        if (document.querySelector('.ws-an-content') && !document.querySelector('.ws-an-empty')) {
          observer.disconnect();
          mark('analytics');
        }
      };
      observer = new MutationObserver(check);
      observer.observe(document.querySelector('main'),{subtree:true,childList:true});
      check();
    }
    return () => {window.removeEventListener('workspace-task-complete',complete);observer?.disconnect();};
  },[path,active,demo,mark,done,enabled,task]);

  useEffect(() => {
    if (!showList) return;
    let cancelled = false;
    const db = createClient();
    const read = table => db.from(table).select('id').eq('user_id',userId).limit(1);
    Promise.all(['rulebook_rules','trades','trophies','expenses'].map(read)).then(rows => {
      if (cancelled) return;
      if (rows.some(row=>row.error)) setError('Some tasks could not be checked. Refresh to try again.');
      const has = i => Boolean(rows[i].data?.length);
      setChecks([has(0),done.includes('strategy'),has(1),done.includes('calendar'),done.includes('analytics'),
        has(2),has(3),done.includes('share'),done.includes('account')]);
    });
    return () => {cancelled = true;};
  },[showList,path,userId,done]);

  if (questions) return <WelcomeQuestions initial={initial.answers} save={save} onFinish={completeWelcome} />;
  if (active) return <dialog ref={dialog} className="wt-dialog" aria-labelledby="wt-title" aria-describedby="wt-copy" onCancel={e=>{e.preventDefault();finish();}}>
    <div className="wt-inner"><div className="wt-row"><small>{welcome?'Getting started':'Demo account · '+(index+1)+' of '+stops.length}</small><button disabled={pending} onClick={finish}>{welcome?'Maybe later':'Exit tour'}</button></div>
    <h2 tabIndex="-1" ref={title} id="wt-title">{stop[3]}</h2><p id="wt-copy">{formOpen?'Use this form for your own account after the tour. Only the account name is required.':stop[4]}</p>
    {demo && index===1 && !formOpen && <button className="wt-show-form" onClick={()=>{setPending(true);window.location.replace('/dashboard/accounts?tour=2&demo='+encodeURIComponent(demo)+'&form=new');}}>Show me the form</button>}
    {error && <p role="alert">{error}</p>}
    <div className="wt-row wt-controls">{index>0 && <button disabled={pending} onClick={()=>go(index-1)}>← Back</button>}
    <button className="ws-primary" disabled={pending} onClick={()=>welcome?start():index===stops.length-1?finish():go(index+1)}>{pending?'One moment…':welcome?'Start tour →':index===stops.length-1?'Finish tour':'Next · '+stops[index+1][2]+' →'}</button></div></div>
  </dialog>;
  if (retry) return <aside className="wt-task-hint ws-panel" role="alert">Progress couldn’t be saved. <button onClick={()=>mark(retry)}>Retry</button></aside>;
  if (task) return <aside className="wt-task-hint ws-panel" aria-label="Task guide"><strong>{taskLabels[taskIndex]}</strong><p>{task[4]}</p><Link href={(hidden || !enabled ? '/dashboard/settings' : '/dashboard')+'#onboarding-checklist'}>Back to checklist →</Link></aside>;
  if (!showList) return null;
  const order = initial.multiAccount ? [8,0,1,2,3,4,5,6,7] : [0,1,2,3,4,5,6,7];
  const count = order.filter(i=>checks[i]).length;
  const checklist = <section id="onboarding-checklist" className="wt-checklist ws-panel"><div className="wt-row"><h2>Getting started</h2><button disabled={pending} onClick={toggle}>{hidden?'Show on dashboard':'Hide from dashboard'}</button></div>
    <p>{count} of {order.length} tasks complete</p><progress max={order.length} value={count} aria-label="Onboarding progress"/>
    <ol>{order.map((i,position)=><li key={taskLabels[i]}><Link href={taskStops[i][0] + '?task=' + (i+1)}><span aria-label={checks[i] ? "Complete" : undefined}>{checks[i]?'✓':position+1}</span>{taskLabels[i]}</Link></li>)}</ol>
    {error && <p role="alert">{error}</p>}
    <button onClick={()=>go(0)}>Replay tour</button>
  </section>;
  return slot ? createPortal(checklist,slot) : null;
}
