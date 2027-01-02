const fs=require('fs'),ts=require('typescript');
const read=file=>fs.readFileSync(file,'utf8');
const dir=process.argv[2]||'outputs/redwick-email-review';
fs.mkdirSync(dir,{recursive:true});
const libs=['react','react-dom'].map(name=>read('node_modules/'+name+'/umd/'+name+'.production.min.js')).join('\n');
const logo='data:image/png;base64,'+fs.readFileSync('public/redwick/logo.png').toString('base64');
const page='app/redwick/access/',admin='app/admin/redwick/orders/';
const css=(file,prefix)=>read(file).replace(/\.([a-zA-Z]+)\b/g,(_,name)=>'.'+prefix+name);
const style=css(page+'access.module.css','p_')+css(admin+'console.module.css','o_');
const source=['lib/redwick/access.mjs','lib/redwick/service-mail.mjs',page+'Portal.jsx',admin+'OrderConsole.jsx'].map(f=>read(f).replace(/^import .*$/gm,'').replace(/export (default )?/g,'')).join('\n');
const app=`
const {useState,useEffect,useRef}=React;
const classes=p=>new Proxy({},{get:(_,key)=>p+key}),s=classes('p_'),c=classes('o_');
`+source+`
const clock=Date.parse('2027-01-04T11:00:00+05:30');
function example(index,account,username,plan,state,age){
  const at=clock-age*HOUR;
  let doc=createOrder({id:'pay_DEMO00'+index,plan,email:account?account+'@example.test':null,
    amount:{trial:9900,monthly:299900,yearly:2999000}[plan],paidAt:at,username,
    reason:account?null:'Verify ₹99 checkout source',reviewable:true},at);
  const act=(action,t,extra={})=>doc=transition(doc,{action,username,confirmed:true,...extra},action==='help'?'Buyer':'RedWick admin',t);
  const accepted=(kind,time)=>{const m=doc.mail.find(x=>x.kind===kind);if(m)Object.assign(m,{state:'accepted',submitted:time});};
  accepted(!username?'missing':plan==='trial'?'paid':'subscription',at);
  if(['ready','active','expired','help','failed'].includes(state))act('verify',at+HOUR/2);
  if(['active','expired','help','failed'].includes(state)){
    act('activate',at+HOUR);
    accepted('active',at+HOUR);
    if(state==='help'){act('help',at+2*HOUR,{issue:'missing'});accepted('help',at+2*HOUR);}
    if(state==='failed')Object.assign(doc.mail.find(x=>x.kind==='active'),{state:'failed',reason:'provider_422'});
    if(age>=25)accepted('check',at+25*HOUR);
    if(age>=169)accepted('ending',at+169*HOUR);
  }
  return {doc,version:1};
}
const samples=[
  example(1,'aarav','ChartRiver','trial','ready',3),
  example(2,'meera',null,'trial','username',6),
  example(3,'kabir','NorthPeak','monthly','verify',2),
  example(4,'ishaan','PriceLine','yearly','ready',130),
  example(5,'diya','GoldAtlas','trial','active',4),
  example(6,'ria','CandleRoad','monthly','help',7),
  example(7,null,null,'trial','review',1),
  example(8,'asha','SessionOne','trial','expired',250),
  example(9,'tara','MorningLine','yearly','failed',5)
];
ReactDOM.createRoot(document.getElementById('app')).render(<OrderConsole initial={samples} initialTime={clock} preview/>);
`;
const compiled=ts.transpileModule(app.replaceAll('src="/redwick/logo.png"','src={window.reviewLogo}'),{compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020}}).outputText;
const html='<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; frame-src \'self\' about:; form-action \'none\'"><title>Gold Pulse · Local review</title><style>body{margin:0;background:#101217}'+style+'</style></head><body><div id="app"></div><script>window.reviewLogo="'+logo+'";'+libs+'\n'+compiled+'</script></body></html>';
fs.writeFileSync(dir+'/Gold-Pulse.html',html);
