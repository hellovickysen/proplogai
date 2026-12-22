import test from 'node:test';
import assert from 'node:assert/strict';
import {analyticsKey, analyticsPreference, setAnalyticsPreference, startRedwickAnalytics, sendRedwickEvent, isRedwickPath, measurementId} from '../lib/redwick/analytics.mjs';

test('RedWick loads analytics only after opt-in, sends events, and stops after withdrawal',()=>{
  const storage = new Map(), scripts = [], cleared = [];
  globalThis.window = {
    localStorage:{getItem:key=>storage.get(key) || null,setItem:(key,value)=>storage.set(key,value)},
    location:{hostname:'proplogai.com',href:'https://proplogai.com/redwick?utm_source=youtube&email=personal@example.invalid'},dispatchEvent:()=>{}
  };
  globalThis.document = {
    referrer:'https://www.youtube.com/watch?v=private',
    getElementById:id=>scripts.find(s=>s.id===id),
    createElement:()=>({}),head:{appendChild:script=>scripts.push(script)},
    get cookie(){return '_ga=abc; _ga_YZ98DSPGJ8=def; other=keep'},
    set cookie(value){cleared.push(value)}
  };
  try {
    assert.equal(isRedwickPath('/redwick/privacy'),true);
    assert.equal(isRedwickPath('/dashboard'),false);
    assert.equal(analyticsPreference(),null);
    assert.equal(startRedwickAnalytics(),false);
    assert.equal(sendRedwickEvent('redwick_waitlist_view',{}),false);
    assert.equal(scripts.length,0);
    assert.deepEqual(setAnalyticsPreference('granted'),{persisted:true});
    assert.equal(storage.get(analyticsKey),'granted');
    assert.ok(sendRedwickEvent('redwick_waitlist_view',{redwick_source:'youtube'}));
    assert.equal(scripts.length,1);
    assert.match(scripts[0].src,/gtag\/js\?id=G-YZ98DSPGJ8/);
    const commands=window.dataLayer.map(args=>Array.from(args));
    assert.deepEqual(commands[0].slice(0,2),['consent','default']);
    assert.equal(commands[0][2].ad_storage,'denied');
    assert.equal(commands.find(c=>c[0]==='config')[2].cookie_expires,15552000);
    assert.equal(commands.find(c=>c[0]==='config')[2].page_location,'https://proplogai.com/redwick?utm_source=youtube');
    assert.equal(commands.at(-1)[2].page_referrer,'https://www.youtube.com');
    assert.doesNotMatch(JSON.stringify(commands),/personal@example|private/);
    assert.equal(commands.at(-1)[1],'redwick_waitlist_view');
    assert.ok(sendRedwickEvent('redwick_waitlist_cta',{}));
    assert.equal(scripts.length,1);
    assert.deepEqual(setAnalyticsPreference('denied'),{persisted:true});
    assert.equal(window['ga-disable-'+measurementId],true);
    assert.equal(sendRedwickEvent('redwick_waitlist_submit_success',{}),false);
    assert.ok(cleared.every(cookie=>cookie.startsWith('_ga')));
    assert.equal(cleared.length,4);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});
