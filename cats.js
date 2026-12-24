// "Cat table" tab: every bot is a cat at MHG's table. For fun, it only shows what the bots are already doing
(() => {
const CATS = {
  'Fair Value': ['Professor', 'VbnUQpnihPSIgIXuZv'], 'Held The Line': ['Bouncer', 'wr7oA0rSjnWuiLJOY5'], 'Full House': ['High Roller', 'hECJDGJs4hQjjWLqRV'],
  'Coin Crew': ['Wizard', 'HUZg0XriVSvtNGdd2h'], 'Momentum Mix': ['Turbo', 'S0Nokl7V0t4mfoYkLF'], 'MACD Push': ['Mac', 'GbIvRsS9XPeg2k04ey'],
  'Previous Result': ['Alex', 'pY8jLmZw0ElqvVeRH4'], 'Fresh Breakout': ['Houdini', 'gSQp32H82WETR5EFO6'], '15m Momentum': ['Sleepy', '9413uBuyBIBi3PWekt'],
  'Price Momentum': ['Day Trader', 'JIX9t2j0ZTN9S'], 'Reversal': ['Flip Flop', 'GAXXHdS0zXawVLOJLY'], 'Bid Climb': ['Sarge', '2zUn8hAwJwG4abiS0p'],
  'Kalshi Favorite': ['Birthday Boy', '3Wv80jfO3YVmmIDxqo'], 'Safe Lead': ['Safety First', 'IaGqkVQit54xT6BUDj'], 'Trend Agree': ['Yes Man', 'uyfgCPQeCjYMVxt2m3'],
  'Indicator Score': ['Peepers', 'A0Zt7yuDULiy4ofmVD'], 'Time In Front': ['Detective', 'Zo0ltdanFtR5ZaXdWY'], 'Candle Run': ['The Boss', '5EBY6AefVg5D3wBNjK'], 'Done Deal': ['Shadow', 'hPuO1eVMcLnJu73HKJ'], 'Wick Pressure': ['Whiskers', 'k9z3ss8ddNgOQNvp3g']
};
const WON = 'ZIcOEgfPoRoe4', LOST = '62bRBJV1ccA9nyLmKy', SCARED = 'GauxVoW9v7q59BmrDA', NEW = 'QaO94TsFEnZauKsboY';
const cat = n => CATS[n] || [n, NEW], gif = id => 'https://i.giphy.com/media/' + id + '/200w.webp';
const style = document.createElement('style');
style.textContent = '#cats{max-width:1000px}#cats .row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:26px 8px;padding:0 2px}' +
  '#cats .seat{text-align:center;position:relative;padding-top:12px}#cats .seat img{width:100%;max-width:92px;aspect-ratio:1;object-fit:cover;border-radius:50%;border:3px solid var(--line);display:block;margin:0 auto;background:#0a0e15}' +
  '#cats .seat.win img{border-color:var(--up)}#cats .seat.lose img{border-color:var(--down)}#cats .seat.last img{border-color:var(--gold);animation:wob .5s infinite alternate}@keyframes wob{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}' +
  '#cats .say{position:absolute;top:-6px;left:50%;transform:translateX(-50%);z-index:1;white-space:nowrap;background:#eef2f7;color:#0a0e15;font:800 12px system-ui;border-radius:10px;padding:4px 9px}#cats .say.UP{background:var(--up)}#cats .say.DOWN{background:var(--down);color:#fff}#cats .say.no{background:#3a4557;color:#dbe3ee}' +
  '#cats .seat b{display:block;font-size:13px;line-height:1.2;margin-top:6px;overflow-wrap:anywhere}#cats .seat .dim{font-size:11px;line-height:1.25;overflow-wrap:anywhere}' +
  '#cats .felt{margin:20px 0 30px;padding:22px 18px;border-radius:90px;border:8px solid #5b3a1c;background:radial-gradient(#17684a,#0c3d2b);text-align:center;box-shadow:inset 0 0 40px #0007,0 14px 30px #0008}#cats .felt .label,#cats .felt .dim{color:#bfe3d3}#cats .big{font-size:30px;font-weight:900}#cats .news{margin-top:10px;font-weight:700;color:#ffe08a;min-height:21px}' +
  '#cats .gone{display:flex;flex-wrap:wrap;gap:14px}#cats .gone .seat{width:84px;opacity:.6}#cats .gone img{filter:grayscale(1)}' +
  '@media(max-width:820px){#cats .row{grid-template-columns:repeat(4,minmax(0,1fr))}#cats .felt{border-radius:46px;padding:16px 12px}}@media(prefers-reduced-motion:reduce){#cats .seat.last img{animation:none}}';
document.head.append(style);
const nav = document.querySelector('nav'), tabs = [...nav.querySelectorAll('button')], tab = document.createElement('button'), page = document.createElement('main');
tab.textContent = 'Cat table';
nav.append(tab);
page.id = 'cats';
page.className = 'one';
page.hidden = true;
page.innerHTML = '<div class="card"><div class="row" id="cat1" style="margin-top:10px"></div><div class="felt"><div class="label">MHG\'s table</div><div class="big" id="catpick"></div><div class="dim" id="catboard"></div><div class="news" id="catnews"></div></div><div class="row" id="cat2"></div></div>' +
  '<div class="card" id="catout" hidden><div class="label" style="margin-bottom:14px">Left the table</div><div class="gone"></div></div><div class="dim">Just for fun. Same bots and same bets as the Live tab. Cat GIFs from <a href="https://giphy.com" target="_blank" rel="noopener">GIPHY</a>.</div>';
document.querySelector('footer').closest('main').after(page);
const $ = id => document.getElementById(id), seats = {};
// Remember each record, so a cat celebrates or cries for a while after its bet is scored
let old = null, mood = {};
function moods() {
  const now = Date.now(), cur = {};
  for (const n in S.bots) cur[n] = S.bots[n].slice();
  if (old) for (const n in cur) if (old[n]) {
    if (cur[n][0] > old[n][0]) mood[n] = [WON, now + 90000];
    else if (cur[n][1] > old[n][1]) mood[n] = [LOST, now + 90000];
  }
  old = cur;
}
function seat(n, box) {
  let e = seats[n];
  if (!e) {
    e = seats[n] = document.createElement('div');
    e.innerHTML = '<div class="say"></div><img alt="" loading="lazy" referrerpolicy="no-referrer"><b></b><div class="dim"></div>';
    e.querySelector('b').textContent = cat(n)[0];
    e.querySelector('img').alt = cat(n)[0] + ' the cat';
  }
  if (e.parentNode !== box) box.append(e);
  return e;
}
function put(e, cls, say, sayCls, id, text) {
  const s = e.querySelector('.say'), i = e.querySelector('img'), d = e.querySelector('.dim');
  e.className = 'seat ' + cls;
  s.className = 'say ' + sayCls;
  if (s.textContent !== say) s.textContent = say;
  if (i.dataset.id !== id) { i.dataset.id = id; i.src = gif(id); }
  if (d.textContent !== text) d.textContent = text;
}
function show() {
  if (page.hidden) return;
  const now = Date.now(), start = Math.floor(now / 900000) * 900000, left = Math.ceil((start + 900000 - now) / 1000);
  const r = S.r && S.r.start === start ? S.r : null, k = kal(), target = r && r.pick ? r.target : k ? k.floor_strike : r && r.target;
  const time = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), over = price >= target;
  if (!price) { $('catpick').textContent = 'Dealing...'; return; }
  const list = bots(target, left), locked = r && r.pick, half = Math.ceil(list.length / 2), news = [];
  const sitting = new Set(list.map(x => x[0]));
  for (const n in seats) if (!sitting.has(n) && !out(n)) { seats[n].remove(); delete seats[n]; }
  list.forEach(([n, now_], i) => {
    const b = S.bots[n] || [0, 0], bet = locked ? r.votes[n] : now_, last = b[2] && !b[3], good = (bet === 'UP') === over, m = mood[n] && mood[n][1] > now ? mood[n][0] : null;
    const e = seat(n, $(i < half ? 'cat1' : 'cat2'));
    put(e, last ? 'last' : bet && target ? good ? 'win' : 'lose' : '', bet || 'Pass', bet || 'no', m || (last ? SCARED : cat(n)[1]), n + ', ' + b[0] + '\u2011' + b[1]);
    const more = last ? b[2] + 10 - b[0] - b[1] : 0;
    if (last) news.push('MHG is giving ' + cat(n)[0] + ' one last try. ' + more + (more === 1 ? ' bet' : ' bets') + ' left to get back to 45%.');
    else if (b[0] + b[1] >= 15 && b[0] / (b[0] + b[1]) < .5) news.push(cat(n)[0] + ' is on thin ice at ' + Math.round(100 * b[0] / (b[0] + b[1])) + '%.');
    if (m === WON) news.push(cat(n)[0] + ' called it right last round.');
    if (m === LOST) news.push(cat(n)[0] + ' got the last one wrong.');
  });
  const gone = Object.keys(S.bots).filter(out), box = $('catout').querySelector('.gone');
  $('catout').hidden = !gone.length;
  for (const n of gone) {
    const b = S.bots[n];
    put(seat(n, box), '', 'OUT', 'no', cat(n)[1], 'finished ' + b[0] + '\u2011' + b[1]);
    news.push(cat(n)[0] + ' has left the table.');
  }
  const best = list.filter(x => { const b = S.bots[x[0]] || [0, 0]; return b[0] + b[1] >= 10; }).sort((x, y) => { const f = z => S.bots[z[0]][0] / (S.bots[z[0]][0] + S.bots[z[0]][1]); return f(y) - f(x); })[0];
  if (best) { const b = S.bots[best[0]]; news.push(cat(best[0])[0] + ' is top cat at ' + Math.round(100 * b[0] / (b[0] + b[1])) + '%.'); }
  $('catpick').innerHTML = locked ? r.out ? (r.out < r.buy ? 'MHG got out early ' : 'MHG cashed out ') + cash(made(r)) : 'MHG says <span class="' + (r.pick === 'UP' ? 'up' : 'down') + '">' + r.pick + '</span>' : 'MHG is listening...';
  $('catboard').textContent = 'Bitcoin ' + money(price) + (target ? ', ' + money(Math.abs(price - target)) + (over ? ' over' : ' under') : '') + '. ' + time + ' left.';
  $('catnews').textContent = news.length ? news[Math.floor(now / 5000) % news.length] : 'Place your bets, cats.';
}
tab.onclick = () => { for (const m of document.querySelectorAll('main')) m.hidden = m !== page; for (const t of tabs) t.className = ''; tab.className = 'on'; show(); };
for (const t of tabs) t.addEventListener('click', () => { page.hidden = true; tab.className = ''; });
setInterval(() => { moods(); show(); }, 1000);
})();
