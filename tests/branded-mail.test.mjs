import test from 'node:test';
import assert from 'node:assert/strict';
import { appExamples } from '../scripts/email-preview.mjs';
import { authTemplates } from '../lib/auth-mail.mjs';
import { mail } from '../lib/branded-mail.mjs';
import { newsletterSegment,series } from '../lib/newsletter-series.mjs';
import { buildAffiliateApprovedEmail,buildPaymentFailedEmail } from '../lib/subscription-emails.js';
import { coachMessage } from '../lib/email.js';

test('every app message has an accessible brand, preview and text alternative',()=>{
  const examples = appExamples();
  assert.equal(Object.keys(examples).length,14);
  for (const {subject,text,html} of Object.values(examples)) {
    assert.ok(subject && text.includes('support@proplogai.com'));
    assert.match(html,/https:\/\/proplogai.com\/api\/logo/);
    assert.match(html,/PropLog<span[^>]+>AI/);
    assert.match(html,/mso-hide:all/);
    assert.equal(html.match(/<h1 /g)?.length,1);
    assert.doesNotMatch(html,/undefined|Invalid Date|<script|display:flex|color:transparent/);
    assert.ok((html.match(/href="https:/g) || []).length<=2);
    assert.ok(!html.includes('utm_'));
  }
  assert.ok(!examples['Verification code'].html.split('</div>')[0].includes('482961'));
  assert.ok(!coachMessage({private:'private-data'}).html.includes('private-data'));
  assert.match(examples['Weekly review'].html,/Without notes/);
  assert.match(examples['Day 0 · Welcome'].html,/I planned to…<br>I actually…/);
});
test('Supabase preserves verification links, OTP and notice boundaries',()=>{
  const messages=authTemplates();
  assert.equal(Object.keys(messages).length,13);
  assert.equal(Object.values(messages).filter(m=>m.html.includes('href="{{ .ConfirmationURL }}"')).length,5);
  assert.match(messages.reauthentication.html,/\{\{ \.Token \}\}/);
  assert.doesNotMatch(messages.password_changed.html,/ConfirmationURL|\.Token/);
});
test('untrusted copy is text, not markup',()=>{
  const raw='<img src=x onerror=alert(1)>';
  for (const m of [buildPaymentFailedEmail({errorMessage:raw}),buildAffiliateApprovedEmail({name:raw,referralUsername:raw})]) {
    assert.doesNotMatch(m.html,/<img src=x/);
    assert.match(m.html,/&lt;img/);
  }
  assert.throws(()=>mail({blocks:[],action:['bad','javascript:alert(1)']}));
});
const now=Date.parse('2026-12-13T10:00:00Z');
const ago=d=>new Date(now-d*86400000).toISOString();
const event=(issue,kind='delivered',days=2)=>({issue,channel:'insights',kind,at:ago(days),reviewed:true});
const base={confirmedAt:ago(30),active:true,suppressed:false,topics:['insights'],reportingComplete:true};
const deliveries=[1,2,3,4].map(i=>event(i,'delivered',30-i*7));
const classify=(extra,change={})=>newsletterSegment({...base,events:deliveries.concat(extra),...change},now);
test('series is weekly and separates signals from consent and delivery',()=>{
  assert.deepEqual(series.map(m=>m.day),[7,14,21,28]);
  assert.equal(new Set(series.map(m=>m.url)).size,4);
  assert.equal(classify([],{confirmedAt:ago(1)}),'New');
  assert.equal(classify([],{confirmedAt:ago(14)}),'Observing');
  for(const override of [{active:false},{suppressed:true},{topics:['offers']},{confirmedAt:'invalid'}])
    assert.equal(classify([event(4,'reply')],override),'Excluded');
  assert.equal(classify([],{reportingComplete:false}),'Unmeasured');
  assert.equal(classify([event(4,'open'),event(4,'unsubscribe_click'),event(4,'content_click',32),
    {...event(4,'content_click'),reviewed:false},{...event(4,'reply'),channel:'support'}]),'Quiet');
  assert.equal(classify([event(4,'content_click'),event(4,'content_click')]),'Engaged');
  assert.equal(classify([event(4,'content_click'),event(3,'content_click')]),'Highly engaged');
  assert.equal(classify([event(4,'reply')]),'Highly engaged');
});
