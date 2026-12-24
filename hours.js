// "Best hours" tab: MHG's record by hour of the day, saved on this device
(() => {
if (!S.log) S.log = S.past.slice().reverse().map(h => [h.t, h.pick === h.res ? 1 : 0]);
const first = settle;
settle = (r, res) => {
  first(r, res);
  if (!r.pick) return;
  S.log.push([r.start + 900000, res === r.pick ? 1 : 0]);
  S.log = S.log.slice(-3000);
  save();
};
const live = document.querySelector('main'), page = document.createElement('main'), nav = document.createElement('div');
const style = document.createElement('style');
style.textContent = '[hidden]{display:none!important}nav button{font:700 14px system-ui;color:var(--dim);background:#141b27;border:1px solid var(--line);border-radius:9px;padding:9px 18px;margin-right:8px;cursor:pointer}nav button.on{color:#0a0e15;background:var(--gold);border-color:var(--gold)}main.one{display:block}';
document.head.append(style);
nav.innerHTML = '<nav style="max-width:1180px;margin:0 auto 12px;padding:0 16px"><button class="on">Live</button><button>Best hours</button></nav>';
page.className = 'one';
page.hidden = true;
live.before(nav);
live.after(page);
const name = h => (h % 12 || 12) + (h % 24 < 12 ? ' AM' : ' PM');
const span = h => name(h) + ' to ' + name(h + 1);
const day = back => { const d = new Date(); d.setDate(d.getDate() - back); return d.toDateString(); };
function draw() {
  const hours = Array.from({length: 24}, (_, h) => ({h, w: 0, n: 0, days: {}}));
  for (const [end, won] of S.log) {
    const d = new Date(end - 900000), x = hours[d.getHours()], k = d.toDateString();
    x.n++; x.w += won;
    x.days[k] = (x.days[k] === undefined ? 1 : x.days[k]) && won;
  }
  for (const x of hours) {
    let back = x.days[day(0)] === undefined ? 1 : 0;
    x.streak = 0;
    while (x.days[day(back++)]) x.streak++;
    x.pct = x.n ? Math.round(100 * x.w / x.n) : null;
  }
  const ready = hours.filter(x => x.n >= 8).sort((a, b) => b.pct - a.pct || b.n - a.n);
  const rest = hours.filter(x => x.n < 8);
  const hot = hours.filter(x => x.streak >= 7);
  const total = S.log.length, wins = S.log.filter(x => x[1]).length;
  page.innerHTML =
    '<div class="card"><div class="label">Overall on this device</div><div class="val">' + (total ? Math.round(100 * wins / total) + '% right (' + wins + ' of ' + total + ')' : 'No finished picks yet') + '</div></div>' +
    '<div class="card"><div class="label">Best hours so far</div><div class="val">' + (ready.length ? ready.slice(0, 3).map(x => span(x.h) + ': <span class="up">' + x.pct + '%</span>').join('<br>') : 'Not enough picks yet') + '</div><div class="dim">An hour is ranked after 8 finished picks.</div></div>' +
    '<div class="card"><div class="label">Right every day for 7 days straight</div><div class="val">' + (hot.length ? hot.map(x => span(x.h) + ' (' + x.streak + ' days)').join('<br>') : 'None yet') + '</div></div>' +
    '<div class="card"><table><tr><th>Hour</th><th>Right</th><th>Wrong</th><th>Win rate</th><th>Days in a row</th></tr>' +
    ready.concat(rest).map(x => '<tr><td>' + span(x.h) + '</td><td class="up">' + x.w + '</td><td class="down">' + (x.n - x.w) + '</td><td>' + (x.pct === null ? '--' : x.pct + '%' + (x.n < 8 ? ' <span class="dim">(too few)</span>' : '')) + '</td><td>' + x.streak + '</td></tr>').join('') +
    '</table></div><div class="dim">Times are your local time. Past results do not predict the next round, and some streaks happen by luck. Picks are only recorded while this page is open.</div>';
}
const [a, b] = nav.querySelectorAll('button');
const show = hours => { live.hidden = hours; page.hidden = !hours; a.className = hours ? '' : 'on'; b.className = hours ? 'on' : ''; if (hours) draw(); };
a.onclick = () => show(false);
b.onclick = () => show(true);
setInterval(() => { if (!page.hidden) draw(); }, 10000);
})();
