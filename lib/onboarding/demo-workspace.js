import 'server-only';
import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { demoCookie, validDemo } from './session.mjs';

function sampleRows(owner, seed) {
  const rows = Object.create(null);
  function day(offset = 0) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }
  function add(table, fields) {
    const hash = createHash('sha256').update(seed + table + (rows[table]?.length || 0)).digest('hex');
    const id = hash.replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, '$1-$2-4$3-8$4-$5');
    const row = {id, user_id:owner, created_at:day()+'T10:00:00Z', ...fields};
    (rows[table] ??= []).push(row);
    return row;
  }
  const account = add('accounts', {name:'PropLogAI Demo Account', prop_firm:'PropLogAI', account_size:50000, starting_balance:50000, phase:'challenge', status:'active', is_archived:false, is_primary:true, color:'#a78bfa', sort_order:0});
  add('user_preferences', {active_account_id:account.id, onboarding_complete:true, custom_setups:[], custom_emotions:[]});
  add('subscriptions', {status:'active', plan:'elite', billing_cycle:'monthly', trial_ends_at:day(28)});
  const setup = add('setups', {name:'Opening range retest', rules:['Wait for price to return to the breakout level.'], is_active:true, sort_order:0});
  add('setups', {name:'Breakout', description:'Price moves beyond a recent high or low.', rules:['Mark the range before the move.'], is_active:true, sort_order:1});
  add('setups', {name:'Liquidity sweep', description:'Price moves past a recent high or low, then comes back inside the range.', rules:['Mark the high or low that price crossed.'], is_active:true, sort_order:2});
  for (const [rule_key,value,unit] of [['daily_loss_limit',150,'$'],['maximum_trades_per_day',3,'trades'],['maximum_lot_contract_size',0.5,'lot / contract']]) {
    add('rulebook_rules', {account_id:account.id,rule_key,value,unit,category:'risk',enabled:true,metadata:{},updated_at:day(-15)+'T10:00:00Z',created_at:day(-15)+'T10:00:00Z'});
  }
  const results = [80,-45,125,90,-60,140,-35,75,105,-40,65,90];
  results.forEach((pnl,i) => {
    const date = day(i-results.length+1);
    const followed = pnl > 0;
    const entryPrice = i%2 ? 1.271 : 1.085;
    const exitPrice = Number((entryPrice + (i%3 ? 1 : -1)*pnl/50000).toFixed(5));
    const trade = add('trades', {account_id:account.id, pair:i%2?'GBP/USD':'EUR/USD', direction:i%3?'long':'short', trade_date:date, entry_price:entryPrice, exit_price:exitPrice, pnl, lot_size:0.5, timeframe:'M15', session:i%2?'London':'New York', setup:setup.name, setup_id:setup.id, setup_ids:[setup.id], setup_followed:followed?'yes':'no', opened_at:date+'T10:00:00Z', closed_at:date+'T11:30:00Z', created_at:date+'T11:30:00Z'});
    add('journal_entries', {trade_id:trade.id, note:followed?'I waited for the retest before entering.':'I entered before the retest.', emotions:[followed?'Calm':'Impatient'], confidence:followed?4:2, tags:[], screenshot_urls:[]});
  });
  const lastTrade = rows.trades.at(-1);
  add('ai_insights',{type:'trade_analysis',trade_id:lastTrade.id,summary:'You waited for the retest and followed your entry rule.'});
  add('expenses', {firm_name:'PropLogAI',total_cost:150,account_cost:150,account_size:50000,account_type:'Evaluation',purchase_type:'new',num_accounts:1,expense_date:day(-12),notes:'Challenge fee'});
  add('payouts', {firm_name:'PropLogAI',amount:500,payout_date:day(-1),notes:'Trading reward'});
  const certificates = [
    ['challenge_pass', '$5,000 challenge passed', 'Completed the $5,000 account challenge.', 'demo-certificate', -6],
    ['payout', '$500 reward payout', 'Received a $500 trading reward.', 'demo-payout', -1],
    ['challenge_pass', 'One-step evaluation passed', 'Passed the evaluation in one step.', 'demo-one-step', -3],
  ];
  for (const [category,title,description,asset,offset] of certificates) {
    add('trophies', {category,firm_name:'PropLogAI',title,description,trophy_date:day(offset),file_url:'/onboarding/'+asset+'.svg',is_public:false});
  }
  return rows;
}

// Synthetic rows exist only for the current request, including on a cold server.
export function getDemo(id, owner) {
  if (!validDemo(cookies().get(demoCookie)?.value, id, owner)) return null;
  return {owner,rows:sampleRows(owner,id)};
}

function matches(row, key, expression) {
  if (key === 'or' || key === 'and') {
    const terms = expression.slice(1,-1).match(/(?:and|or)\([^()]*\)|[^,()]+/g) || [];
    const test = term => {
      if (term.startsWith('and(')) return matches(row,'and',term.slice(3));
      if (term.startsWith('or(')) return matches(row,'or',term.slice(2));
      const dot = term.indexOf('.');
      return matches(row,term.slice(0,dot),term.slice(dot+1));
    };
    return key === 'or' ? terms.some(test) : terms.every(test);
  }
  const dot = expression.indexOf('.');
  if (dot < 1) return false;
  const op = expression.slice(0,dot), value = expression.slice(dot+1);
  const actual = String(row[key] ?? 'null');
  switch (op) {
    case 'eq': case 'is': return actual === value;
    case 'neq': return actual !== value;
    case 'not': return !matches(row,key,value);
    case 'in': return value.slice(1,-1).split(',').includes(actual);
    case 'gte': return actual >= value;
    case 'lte': return actual <= value;
    case 'gt': return actual > value;
    case 'lt': return actual < value;
    default: return false;
  }
}

// Only the dashboard's read operations are available in the temporary workspace.
export function readDemo(session, table, params, headers, method) {
  const options = new Set(['select','order','offset','limit','demo','table']);
  let rows = (session.rows[table] || []).filter(row => [...params].every(([key,value]) => options.has(key) || matches(row,key,value)));
  const total = rows.length;
  const order = params.get('order')?.split(',') || [];
  rows.sort((a,b) => {
    for (const term of order) {
      const [key,direction] = term.split('.');
      const result = String(a[key] ?? '').localeCompare(String(b[key] ?? ''));
      if (result) return direction === 'desc' ? -result : result;
    }
    return 0;
  });
  const offset = Number(params.get('offset')) || 0;
  rows = rows.slice(offset,offset+Number(params.get('limit') ?? total));
  if (table === 'trades' && params.get('select')?.includes('journal_entries(')) {
    rows = rows.map(row => ({...row,journal_entries:session.rows.journal_entries.filter(entry => entry.trade_id === row.id)}));
  }
  const single = headers.get('accept')?.includes('pgrst.object');
  const invalid = single && rows.length !== 1;
  const data = invalid ? {code:'PGRST116',details:rows.length+' rows',message:'Expected a single row'} : single ? rows[0] : rows;
  return new Response(method === 'HEAD' ? null : JSON.stringify(data), {status:invalid?406:200, headers:{'Content-Type':'application/json','Cache-Control':'no-store','Content-Range':total?'0-'+(rows.length-1)+'/'+total:'*/0'}});
}
