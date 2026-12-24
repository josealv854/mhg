// MHG scorekeeper: watches every round, locks the picks, and keeps one record for everyone.
// The bot code below is copied from index.html so both always agree.
const KAL='https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXBTC15M&limit=8&status=';
const CB='https://api.exchange.coinbase.com/products/BTC-USD/';
const HEAD={'content-type':'application/json','access-control-allow-origin':'*','cache-control':'no-store'};
const Q=900000;
function engine(D){
let points=D.points,live=D.live,price=D.price,S={prev:D.prev};
function at(t){let v=null;for(const p of points){if(p[0]<=t)v=p[1];else break}return v}
const ago=m=>at(Date.now()-m*60000);
function cdf(x){const z=Math.abs(x)/Math.SQRT2,t=1/(1+.3275911*z),e=1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-z*z);return .5*(1+(x<0?-e:e))}
// Price at time t: live readings when the page has them, otherwise between the 5-minute history points
function px(t){
  const seen=live.filter(p=>p[0]<=t).pop();
  if(seen&&t-seen[0]<90000)return seen[1];
  let a=null;for(const p of points){if(p[0]<=t)a=p;else return a?a[1]+(p[1]-a[1])*(t-a[0])/(p[0]-a[0]):null}
  return a?a[1]:null;
}
// 5-minute log returns over the last `mins` minutes
function returns(mins){
  const c=[];for(let i=mins/5;i>=0;i--){const v=at(Date.now()-i*300000);if(v)c.push(v)}
  return c.length<7?null:c.slice(1).map((v,i)=>Math.log(v/c[i]));
}
function chance(target,secs,mins){
  const r=returns(mins);if(!r||!target||secs<=0)return null;
  const m=r.reduce((a,b)=>a+b,0)/r.length,sig=Math.sqrt(r.reduce((a,b)=>a+(b-m)**2,0)/(r.length-1)/5);
  const sd=sig*Math.sqrt(secs/60);
  return sd>0?cdf((Math.log(price/target)-.5*sd*sd)/sd):null;
}
// Ported from open-source Kalshi BTC bots, adapted to this price feed. Notices: LICENSES.txt
let market=null,marketAt=0,quotes=[],kprev=null;
const cents=x=>{const v=parseFloat(x);return v>0&&v<1?v:null};
const kal=()=>market&&Date.now()-marketAt<40000&&Date.parse(market.close_time)>Date.now()?market:null;
function bots(target,secs){
  const now=Date.now(),seen=live.filter(p=>p[0]<=now-55000).pop(),s60=seen&&now-seen[0]<120000?seen[1]:null;
  const prob=(p,cut=.55)=>p==null?[null,'not enough data']:p>=cut?['UP',Math.round(p*100)+'% chance of over']:p<=1-cut?['DOWN',Math.round(100-p*100)+'% chance of under']:[null,'too close ('+Math.round(p*100)+'% over)'];
  const k=kal(),yb=k?cents(k.yes_bid_dollars):null,ya=k?cents(k.yes_ask_dollars):null,na=k?cents(k.no_ask_dollars):null,mid=yb&&ya?(yb+ya)/2:null,prev=kprev||S.prev;
  const m60=s60==null||price===s60?null:price>s60?'UP':'DOWN';
  const why60=s60==null?'warming up':'no movement in the last minute';
  const settle=()=>{const r=returns(60);if(!r||!target)return [null,'not enough data'];if(secs<=60)return [null,'final minute'];
    let v=r[0]**2;for(const x of r.slice(1))v=.45*x*x+.55*v;const sd=Math.sqrt(v/300*(secs-30));
    if(!(sd>0))return [null,'no movement'];let p=cdf(Math.log(price/target)/sd);if(mid!=null)p=(p+mid)/2;return prob(Math.min(.98,Math.max(.02,p)))};
  const follow=!prev?[null,'waiting on last round']:!m60?[null,why60]:m60!==prev?[null,'last round and last minute disagree']:[m60,'last round and last minute agree'];
  const past=px(now-900000);
  const mix=()=>{const c=[];for(let i=30;i>0;i--)c.push(px(now-i*60000));c.push(price);if(c.some(v=>!v))return [null,'not enough data'];
    const moms=[1,3,10,30].map(n=>price/c[30-n]-1),agree=moms.every(m=>m>0)||moms.every(m=>m<0);
    let mom=moms.reduce((a,m,i)=>a+[.15,.2,.3,.35][i]*Math.tanh(m/.005),0);if(!agree)mom*=.5;
    let u=0,d=0;for(let i=16;i<31;i++){const x=c[i]-c[i-1];x>0?u+=x:d-=x}
    const n=((u+d?100*u/(u+d):50)-50)/50,score=.6*mom+.2*(Math.abs(n)>.25&&!agree?-.3*n:0);
    return score>.05?['UP','momentum score +'+score.toFixed(2)]:score<-.05?['DOWN','momentum score '+score.toFixed(2)]:[null,'mixed signals']};
  const blend=()=>{const p=chance(target,secs,60);return p==null?null:mid==null?p:(p+mid)/2};
  const prevOut=prev?[prev,'same as last round']:[null,'waiting on last round'];
  const cheap=([v,why])=>{if(!v)return [null,why];const ask=v==='UP'?ya:na;return ask==null||ask>.45?[null,'that side costs over 45c']:[v,why+', and it is cheap']};
  const trends=()=>{const side=price>target?'UP':'DOWN';return [1,3,5].every(n=>{const v=px(now-n*60000);return v&&!(side==='UP'?price<v:price>v)})?side:null};
  const bid=side=>side==='UP'?yb:1-ya,spread=yb&&ya?ya-yb:null,left=secs/60;
  const win=()=>left<5||left>13?'only votes 13 to 5 min left':spread==null?'no prices':spread>.08?'spread too wide':null;
  const since=sec=>quotes.filter(q=>q[0]>=now-sec*1000).map(q=>q[1]);
  const late=()=>{if(left<1.75||left>5)return [null,'only votes 5 to 1.75 min left'];
    let side=null;if(ya>=.93&&ya<=.95)side='UP';if(na>=.93&&na<=.95)side='DOWN';if(!side)return [null,'no side priced 93-95c'];
    const move=(price-target)/target*100;if((move>0)!==(side==='UP'))return [null,'BTC disagrees with price'];
    if(Math.abs(move)<(left>3.5?.1:.06))return [null,'move too small'];
    return (px(now-60000)-px(now-180000)>0)!==(side==='UP')?[null,'momentum faded']:[side,'late move looks settled']};
  const floor=()=>{if(secs>420)return [null,'only votes with 7 min or less'];
    const r=returns(1440);if(!r||price*r.reduce((a,x)=>a+Math.abs(x),0)/r.length/Math.sqrt(5)<20)return [null,'BTC too quiet'];
    const side=trends();if(!side)return [null,'trends disagree'];if(spread==null)return [null,'no prices'];
    return bid(side)<.75||bid(side)>.94?[null,'price outside 75-94c']:spread>.1?[null,'spread too wide']:[side,'trends agree']};
  const longshot=()=>{const why=win();if(why)return [null,why];if(mid<.85)return [null,'over not priced 85c+'];
    const v=px(now-120000);return !v||Math.abs(price/v-1)>.003?[null,'BTC trending']:['DOWN','bets against an expensive favorite']};
  const momentum=()=>{const why=win();if(why)return [null,why];const q=since(180);if(q.length<4)return [null,'warming up'];
    const ch=q[q.length-1]/q[0]-1;return Math.abs(ch)<.02?[null,'Kalshi price flat']:[ch>0?'UP':'DOWN','Kalshi over price moved '+(ch>0?'+':'')+Math.round(ch*100)+'%']};
  const reversal=()=>{const why=win();if(why)return [null,why];const q=since(300);if(q.length<10)return [null,'warming up'];
    const hi=Math.max(...q),lo=Math.min(...q),cur=q[q.length-1];if((hi-lo)/lo<.01)return [null,'no big swing'];
    const u=(cur-lo)/lo,d=(hi-cur)/hi;return u>=.003&&u>d?['UP','bouncing off the low']:d>=.003&&d>u?['DOWN','dropping off the high']:[null,'no reversal']};
  const climb=()=>{const side=trends();if(!side||spread==null)return [null,'trends disagree'];const past=[];
    for(const back of [180,120,60,0]){const near=quotes.filter(q=>Math.abs(q[0]-(now-back*1000))<=20000);if(!near.length)return [null,'needs 3 minutes of prices'];
      const m=near[near.length-1][1];past.push(side==='UP'?m:1-m)}
    if(!past.every((v,i)=>!i||v-past[i-1]>=.01))return [null,'price not climbing'];
    return bid(side)<.1||bid(side)>.99?[null,'price out of range']:[side,'price climbing 3 minutes straight']};
  const wide=()=>{if(secs<60||secs>420)return [null,'only votes 7 to 1 min left'];const side=trends();if(!side||spread==null)return [null,'trends disagree'];
    return bid(side)<.55||bid(side)>.95?[null,'price outside 55-95c']:spread>.1?[null,'spread too wide']:[side,'trends agree']};
  const need=f=>k&&target?f():null;
  const dw='DeweyMarco/simple-kalshi-bot',sz='simonziervogel/trading-bot',mt='mohamadtarabulsi/kxbtc-trading-bot';
  return [
    ['Fair Value',sz,prob(chance(target,secs,60))],
    ['Long Window','SiddhaBasu/kalshi-bot',prob(chance(target,secs,180))],
    ['Settle Average','greenlincoln05/jshje3bn32df3xdsfs',settle()],
    ['Oracle Blend','statwizza/btc-oracle',prob(blend(),.6)],
    ['Momentum Mix','hamad-khawaja/kalshi-trading-bot',mix()],
    ['Follow + Momentum',dw,follow],
    ['Previous Result',dw,prevOut],
    ['60s Momentum',dw,m60?[m60,'last 60 seconds']:[null,why60]],
    ['15m Momentum',dw,past?[price>past?'UP':'DOWN','last 15 minutes']:[null,'not enough data']],
    ['Late Entry','fabricio-sousa/mystic-bot',need(late)],['Trend Floor',mt,need(floor)],['Longshot Fade',sz,need(longshot)],
    ['Price Momentum',sz,need(momentum)],['Reversal',sz,need(reversal)],['Cheap Previous',dw,need(()=>cheap(prevOut))],
    ['Cheap Consensus',dw,need(()=>cheap(follow))],['Bid Climb',mt,need(climb)],['Wide Trend',mt,need(wide)]
  ].map(([name,repo,out])=>out?[name,out[0],out[1],repo]:[name,null,'waiting for Kalshi to open a round',repo,true]);
}

market=D.market;marketAt=Date.now();quotes=D.quotes;kprev=D.kprev;
return {bots,chance,cents};
}
const get=async u=>{const r=await fetch(u,{headers:{'user-agent':'mhg-score'},signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error(u+' '+r.status);return r.json()};
const fresh=()=>({w:0,l:0,bots:{},past:[],log:[],pending:[],r:null,since:Date.now(),beat:0,err:'',live:[],quotes:[],ticker:''});
const load=async db=>{
  await db.prepare('CREATE TABLE IF NOT EXISTS mhg_score (id INTEGER PRIMARY KEY, data TEXT NOT NULL)').run();
  const row=await db.prepare('SELECT data FROM mhg_score WHERE id=1').first();
  return Object.assign(fresh(),row?JSON.parse(row.data):{});
};
const store=(db,S)=>db.prepare('INSERT INTO mhg_score (id,data) VALUES (1,?1) ON CONFLICT(id) DO UPDATE SET data=?1').bind(JSON.stringify(S)).run();
function settle(S,r,res){
  res===r.pick?S.w++:S.l++;
  for(const [n,v] of Object.entries(r.votes)){const b=S.bots[n]||(S.bots[n]=[0,0]);if(v)b[v===res?0:1]++}
  S.past.unshift({t:r.start+Q,pick:r.pick,res});S.past.length=Math.min(S.past.length,10);
  S.log.push([r.start+Q,res===r.pick?1:0]);S.log=S.log.slice(-3000);
}
// One look at the market. Returns true once the round's pick is locked.
async function look(S,mem){
  const now=Date.now(),start=Math.floor(now/Q)*Q,into=(now-start)/1000;
  if(S.r&&S.r.start===start||into<120||into>510)return true;
  const [open,tick]=await Promise.all([get(KAL+'open'),get(CB+'ticker')]);
  const price=+tick.price;if(!(price>0))throw new Error('no price');
  if(!mem.points)mem.points=(await get(CB+'candles?granularity=300')).map(x=>[(x[0]+300)*1000,x[4]]).filter(p=>p[0]<=now).sort((a,b)=>a[0]-b[0]);
  S.live.push([now,price]);S.live=S.live.filter(p=>p[0]>now-2400000);
  const lastH=mem.points.length?mem.points[mem.points.length-1][0]:0,points=mem.points.concat(S.live.filter(p=>p[0]>lastH));
  const m=open.markets.find(m=>m.floor_strike&&Date.parse(m.open_time)<=now&&Date.parse(m.close_time)>now);
  if(!m)return false;
  if(m.ticker!==S.ticker){S.quotes=[];S.ticker=m.ticker}
  const last=mem.done.find(x=>{const age=now-Date.parse(x.close_time);return age>=0&&age<Q}),kprev=last?(last.result==='yes'?'UP':'DOWN'):null;
  const E=engine({points,live:S.live,price,prev:null,market:m,quotes:S.quotes,kprev}),b=E.cents(m.yes_bid_dollars),a=E.cents(m.yes_ask_dollars);
  if(b&&a)S.quotes.push([now,(a+b)/2]);
  if(into<420)return false;
  const left=900-into,v=E.bots(m.floor_strike,left),up=v.filter(x=>x[1]==='UP').length,down=v.filter(x=>x[1]==='DOWN').length;
  const p=E.chance(m.floor_strike,left,120),share=up+down?up/(up+down):.5,blend=p==null?share:(share+p)/2;
  S.r={start,ticker:m.ticker,target:m.floor_strike,pick:blend>=.5?'UP':'DOWN',votes:Object.fromEntries(v.map(x=>[x[0],x[1]]))};
  S.pending.push(S.r);
  return true;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export default{
  async fetch(req,env){
    if(req.method!=='GET')return new Response('Read only',{status:405,headers:HEAD});
    const S=await load(env.DB),known=Number(new URL(req.url).searchParams.get('n')),last=S.log.length?S.log[S.log.length-1][0]:0;
    const out={w:S.w,l:S.l,bots:S.bots,past:S.past,r:S.r,since:S.since,beat:S.beat,err:S.err,last};
    if(known!==last||!last)out.log=S.log;
    return new Response(JSON.stringify(out),{headers:HEAD});
  },
  // Runs every minute. While a round is being watched it looks every 10 seconds.
  async scheduled(e,env){
    const S=await load(env.DB),began=Date.now(),mem={};
    S.err='';
    try{
      mem.done=(await get(KAL+'settled')).markets.filter(m=>m.result==='yes'||m.result==='no');
      S.pending=S.pending.filter(r=>{const d=mem.done.find(m=>m.ticker===r.ticker);if(d)settle(S,r,d.result==='yes'?'UP':'DOWN');return !d&&Date.now()-r.start<Q*8});
      for(let i=0;i<5;i++){
        if(await look(S,mem)||Date.now()-began>42000)break;
        await (env.sleep||sleep)(10000);
      }
    }catch(x){S.err=String(x.message||x).slice(0,200)}
    S.beat=Date.now();
    await store(env.DB,S);
  }
};
