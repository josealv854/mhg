// Cash-out alert and live chat
(() => {
const CAT = 'https://giphy.com/embed/47gScQ8yKfYv8iAybV';
const style = document.createElement('style');
style.textContent = '@keyframes quake{0%,100%{transform:translate(0,0)}10%{transform:translate(-14px,8px) rotate(-.6deg)}20%{transform:translate(12px,-10px) rotate(.6deg)}30%{transform:translate(-12px,-6px)}40%{transform:translate(14px,8px) rotate(-.5deg)}50%{transform:translate(-9px,9px)}60%{transform:translate(10px,-7px) rotate(.4deg)}70%{transform:translate(-8px,-4px)}80%{transform:translate(6px,5px)}90%{transform:translate(-4px,2px)}}' +
  'body.quake{overflow-x:hidden}body.quake>header,body.quake>main,body.quake>div:not(#cash),body.quake #cash .box{animation:quake .5s linear 6}' +
  '#cash{position:fixed;inset:0;z-index:9999;background:#2a0208e6;display:flex;align-items:center;justify-content:center;padding:16px}' +
  '#cash .box{width:min(440px,100%);max-height:100%;overflow:auto;text-align:center;background:#10151f;border:3px solid var(--down);border-radius:18px;padding:18px;box-shadow:0 0 60px #ff4d6799}' +
  '#cash h2{margin:0;white-space:nowrap;font-size:clamp(36px,11vw,56px);font-weight:900;letter-spacing:3px;color:var(--down)}#cash iframe{width:100%;height:260px;border:0;border-radius:12px;pointer-events:none}' +
  '#cash button,#chat button{font:800 15px system-ui;color:#0a0e15;background:var(--gold);border:0;border-radius:9px;padding:11px 22px;cursor:pointer}' +
  '#chat{max-width:760px}#chat input{font:15px system-ui;color:#eef2f7;background:#0a0e15;border:1px solid var(--line);border-radius:9px;padding:11px;min-width:0}' +
  '#log{height:52vh;overflow-y:auto;margin:10px 0}#log p{margin:0 0 8px;overflow-wrap:anywhere}#chat form{display:flex;gap:8px;flex-wrap:wrap}#who{width:140px}#msg{flex:1 1 200px}';
document.head.append(style);

let timer;
function alarm(why) {
  close();
  const o = document.createElement('div');
  o.id = 'cash';
  o.setAttribute('role', 'alertdialog');
  o.innerHTML = '<div class="box"><h2>CASH OUT</h2><p></p><iframe src="' + CAT + '" title="Cat freaking out"></iframe><div class="dim">GIF from GIPHY. An estimate, not financial advice.</div><p><button>Got it</button></p></div>';
  o.querySelector('p').textContent = why;
  o.querySelector('button').onclick = close;
  document.body.append(o);
  document.body.classList.add('quake');
  if (navigator.vibrate) navigator.vibrate([300, 100, 300, 100, 500]);
  timer = setTimeout(close, 15000);
}
function close() {
  clearTimeout(timer);
  document.body.classList.remove('quake');
  const o = document.getElementById('cash');
  if (o) o.remove();
}
// One alert per round, only after MHG has locked a pick
function watch() {
  const now = Date.now(), r = S.r;
  if (!r || !r.pick || r.cash || !price || error || r.start !== Math.floor(now / 900000) * 900000) return;
  const left = (r.start + 900000 - now) / 1000;
  if (left < 30) return;
  let p = chance(r.target, left, 120);
  const k = kal(), b = k ? cents(k.yes_bid_dollars) : null, a = k ? cents(k.yes_ask_dollars) : null;
  if (b && a) p = p == null ? (a + b) / 2 : (p + (a + b) / 2) / 2;
  const mine = p == null ? null : r.pick === 'UP' ? p : 1 - p;
  const votes = bots(r.target, left).filter(x => x[1]), against = votes.filter(x => x[1] !== r.pick).length;
  let why = '';
  if (mine != null && mine < .35) why = 'MHG picked ' + r.pick + '. The chance of that now looks like only ' + Math.round(mine * 100) + '%.';
  else if (votes.length >= 5 && against / votes.length >= .65) why = 'MHG picked ' + r.pick + '. Now ' + against + ' of ' + votes.length + ' voting bots are against it.';
  if (!why) return;
  r.cash = 1;
  save();
  alarm(why);
}
setInterval(watch, 1000);

const nav = document.querySelector('nav'), [liveTab, hoursTab] = nav.querySelectorAll('button');
const live = document.querySelector('main'), hours = document.querySelector('main.one');
const chatTab = document.createElement('button'), test = document.createElement('button'), page = document.createElement('main');
chatTab.textContent = 'Live chat';
test.textContent = 'Test alert';
nav.append(chatTab, test);
nav.style.cssText += ';display:flex;flex-wrap:wrap;row-gap:8px';
test.onclick = () => alarm('This is a test. A real one shows up when the locked pick looks like it is going to lose.');
page.id = 'chat';
page.className = 'one';
page.hidden = true;
page.innerHTML = '<div class="card"><div class="label">Live chat</div><div id="log"><p class="dim">Loading...</p></div><form><input id="who" maxlength="20" placeholder="Nickname" autocomplete="nickname" required><input id="msg" maxlength="200" placeholder="Message" autocomplete="off" required><button>Send</button></form><div class="dim" id="chatnote">Everyone can see this. Do not share personal or money details. No links.</div></div>';
hours.after(page);
const log = page.querySelector('#log'), form = page.querySelector('form'), who = page.querySelector('#who'), msg = page.querySelector('#msg'), note = page.querySelector('#chatnote'), rules = note.textContent;
try { who.value = localStorage.getItem('mhgname') || ''; } catch (e) {}
let seen = '';
async function load() {
  if (page.hidden || document.hidden) return;
  try {
    const j = await (await fetch(RELAY + 'chat')).json();
    if (!j.messages) throw 0;
    const sig = j.messages.length + ':' + (j.messages.length ? j.messages[j.messages.length - 1].id : 0);
    if (sig === seen) return;
    const bottom = !seen || log.scrollHeight - log.scrollTop - log.clientHeight < 60;
    seen = sig;
    log.replaceChildren(...j.messages.map(m => {
      const p = document.createElement('p'), n = document.createElement('b'), t = document.createElement('span');
      n.textContent = m.name + ' ';
      t.className = 'dim';
      t.textContent = new Date(m.t).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
      p.append(n, t, document.createElement('br'), document.createTextNode(m.text));
      return p;
    }));
    if (!j.messages.length) log.innerHTML = '<p class="dim">No messages yet. Say something.</p>';
    if (bottom) log.scrollTop = log.scrollHeight;
  } catch (e) {
    if (!seen) log.innerHTML = '<p class="dim">Chat is not reachable right now.</p>';
  }
}
form.onsubmit = async e => {
  e.preventDefault();
  try { localStorage.setItem('mhgname', who.value); } catch (x) {}
  const text = msg.value;
  try {
    const j = await (await fetch(RELAY + 'chat', {method: 'POST', body: JSON.stringify({name: who.value, text})})).json();
    if (j.ok) { msg.value = ''; note.textContent = rules; load(); }
    else note.textContent = j.error || 'Message was not sent.';
  } catch (x) { note.textContent = 'Message was not sent. Try again.'; }
};
setInterval(load, 5000);
chatTab.onclick = () => { live.hidden = true; hours.hidden = true; page.hidden = false; liveTab.className = hoursTab.className = ''; chatTab.className = 'on'; load(); };
for (const tab of [liveTab, hoursTab]) tab.addEventListener('click', () => { page.hidden = true; chatTab.className = ''; });
// Profit cash-out: the sell price is up a good amount and holding no longer looks worth it
let ticks = 0;
function profit() {
const now = Date.now(), r = S.r, k = kal();
if (!r || !r.pick || r.cash || !k || k.ticker !== r.ticker || !price || error || r.start !== Math.floor(now / 900000) * 900000) { ticks = 0; return; }
const into = (now - r.start) / 1000, up = r.pick === 'UP';
const ya = cents(k.yes_ask_dollars), yb = cents(k.yes_bid_dollars), na = cents(k.no_ask_dollars);
if (!r.entry) { const ask = up ? ya : na; if (ask && into <= 540) { r.entry = ask; r.at = now; save(); } return; }
const sell = up ? yb : ya ? 1 - ya : null;
if (!sell || now - r.at < 30000 || into > 870) { ticks = 0; return; }
const fee = x => .07 * x * (1 - x), net = sell - fee(sell), gain = net - r.entry - fee(r.entry);
const p = chance(r.target, 900 - into, 120), mine = p == null ? null : up ? p : 1 - p;
const old = px(now - 60000), turning = old && (up ? price < old : price > old);
const good = sell <= .96 && gain >= .15 && ((mine != null && mine <= net - .05) || (turning && gain >= .2));
ticks = good ? ticks + 1 : 0;
if (ticks < 5) return;
r.cash = 1;
save();
alarm('Take the profit. ' + r.pick + ' was about ' + Math.round(r.entry * 100) + ' cents at the pick and can be sold for about ' + Math.round(sell * 100) + ' cents now.');
const box = document.querySelector('#cash .box');
box.style.borderColor = box.querySelector('h2').style.color = 'var(--up)';
box.style.boxShadow = '0 0 60px #16d18e99';
}
setInterval(profit, 1000);
test.onclick = () => alarm('This is a test. A real one shows up to take a profit, or when the pick looks like it is going to lose.');
})();
