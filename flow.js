// Live buying, selling and whale trades from the public Hyperliquid BTC feed. Display only.
(function(){
const WHALE=100000,el=(t,c,h)=>{const e=document.createElement(t);e.className=c||'';e.innerHTML=h||'';return e};
const css=el('style','','#tv{height:600px!important}.flow{display:grid;grid-template-columns:1fr 1fr;gap:10px}.flow .card{margin:0 0 14px;padding:12px}@media(max-width:820px){#tv{height:440px!important}}');
document.head.appendChild(css);
const box=el('div','',`<div class="card"><div class="label">Right now, last 60 seconds</div><div class="val" id="fmood">Connecting...</div><div class="bar"><div id="fbb" style="background:var(--up)"></div><div id="fsb" style="background:var(--down)"></div></div><div class="dim" id="ftrend"></div></div>
<div class="flow"><div class="card"><div class="label">Buying</div><div class="val up" id="fbuy">--</div><div class="dim" id="fbn"></div></div><div class="card"><div class="label">Selling</div><div class="val down" id="fsell">--</div><div class="dim" id="fsn"></div></div></div>
<div class="card"><div class="label">Whale trades, $100k and up</div><div class="dim" id="fwt"></div><table id="fwl"></table></div>
<div class="dim" style="margin:-6px 0 14px">From the Hyperliquid BTC futures market only, not every exchange. One person can use more than one account.</div>`);
document.getElementById('tv').closest('.card').after(box);
const $=id=>document.getElementById(id),usd=n=>n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1e3?'$'+Math.round(n/1e3)+'k':'$'+Math.round(n);
let trades=[],whales=[],seen=new Map(),since=0,last=0,ws;
function add(t){
if(t.coin!=='BTC'||seen.has(t.tid))return;seen.set(t.tid,t.time);
const buy=t.side==='B',o={t:t.time,buy,usd:t.px*t.sz,who:(t.users||[])[buy?0:1],px:+t.px};
if(o.t<Date.now()-300000)return;trades.push(o);
}
function connect(){
ws=new WebSocket('wss://api.hyperliquid.xyz/ws');
ws.onopen=()=>{since=Date.now();ws.send(JSON.stringify({method:'subscribe',subscription:{type:'trades',coin:'BTC'}}))};
ws.onmessage=e=>{last=Date.now();let j;try{j=JSON.parse(e.data)}catch(x){return}if(j.channel==='trades')j.data.forEach(add)};
ws.onclose=()=>setTimeout(connect,3000);
}
// One big order fills as many small trades: add up fills from the same account in the same moment
function orders(list){
const m=new Map();for(const x of list){const k=x.who+'|'+x.t+'|'+x.buy,o=m.get(k);o?o.usd+=x.usd:m.set(k,{...x})}
return [...m.values()];
}
function side(list){return {usd:list.reduce((a,x)=>a+x.usd,0),n:new Set(list.map(x=>x.who)).size}}
function draw(){
const now=Date.now();
trades=trades.filter(x=>x.t>now-300000);for(const [k,t] of seen)if(t<now-300000)seen.delete(k);
if(!last||now-last>20000){$('fmood').textContent='Waiting for the live feed...';$('ftrend').textContent='';for(const id of ['fbuy','fsell'])$(id).textContent='--';$('fbn').textContent=$('fsn').textContent='';$('fbb').style.width=$('fsb').style.width='0';return}
const min=trades.filter(x=>x.t>now-60000),b=side(min.filter(x=>x.buy)),s=side(min.filter(x=>!x.buy)),tot=b.usd+s.usd,sp=tot?Math.round(100*s.usd/tot):50;
$('fmood').innerHTML=!tot?'No trades yet':sp>=60?'<span class="down">Sellers are taking over</span>':sp<=40?'<span class="up">Buyers are taking over</span>':'About even';
$('fbb').style.width=(tot?100-sp:0)+'%';$('fsb').style.width=(tot?sp:0)+'%';
$('fbuy').textContent=usd(b.usd);$('fsell').textContent=usd(s.usd);
$('fbn').textContent=b.n+' accounts buying';$('fsn').textContent=s.n+' accounts selling';
const before=trades.filter(x=>x.t<=now-60000),all=before.reduce((a,x)=>a+x.usd,0),was=all?Math.round(100*before.filter(x=>!x.buy).reduce((a,x)=>a+x.usd,0)/all):null;
$('ftrend').textContent=now-since<180000||was==null?`Selling is ${sp}% of the money traded. Collecting a few minutes to show the trend.`:`Selling is ${sp}% of the money traded, ${sp-was>=10?'up from':was-sp>=10?'down from':'close to'} ${was}% in the minutes before.`;
const big=orders(trades).filter(x=>x.usd>=WHALE),sum=v=>usd(big.filter(x=>x.buy===v).reduce((a,x)=>a+x.usd,0));
$('fwt').textContent=`Last 5 minutes: ${sum(true)} bought, ${sum(false)} sold.`;
$('fwl').innerHTML='<tr><th>Time</th><th>Side</th><th>Amount</th><th>Price</th></tr>'+(big.sort((a,c)=>c.t-a.t).slice(0,8).map(x=>`<tr><td>${new Date(x.t).toLocaleTimeString([], {hour:'numeric',minute:'2-digit',second:'2-digit'})}</td><td><span class="tag ${x.buy?'UP':'DOWN'}">${x.buy?'BUY':'SELL'}</span></td><td>${usd(x.usd)}</td><td>$${Math.round(x.px).toLocaleString('en-US')}</td></tr>`).join('')||'<tr><td colspan="4" class="dim">No whale trades yet.</td></tr>');
}
connect();setInterval(draw,1000);setInterval(()=>{if(ws.readyState===1)ws.send('{"method":"ping"}')},30000);
})();
