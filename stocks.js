// "Stocks" tab: live chart from TradingView, plus analyst targets checked by hand on the date shown
(() => {
const T = {
  sym: 'NASDAQ:BODI', name: 'Beachbody (BODI)', checked: 'Dec 24, 2026', price: 1.965, year: -82, mine: -4.1, bought: 'Dec 24, 2026',
  set: 'Nov 11, 2026', due: 'Nov 11, 2027', then: 3.34,
  calls: [['Roth Capital', 'Hold', 5, 9], ['Craig-Hallum', 'Buy', 8, 18], ['Canaccord', 'Buy', 12, 16], ['Noble Financial', 'Buy', 22, 22]],
  facts: ['Sales last quarter were $45.2 million, down 24.5% from a year before.', 'It still made a profit of $3.3 million.', 'Subscribers fell 22.7% to 750,000.', 'It expects $38 to $42 million in sales for October to December.']
};
const pct = v => '<span class="' + (v >= 0 ? 'up">+' : 'down">') + (Math.abs(v) < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US')) + '%</span>', from = (a, b) => 100 * (a / b - 1);
const avg = T.calls.reduce((s, c) => s + c[2], 0) / T.calls.length;
const nav = document.querySelector('nav'), tabs = [...nav.querySelectorAll('button')], tab = document.createElement('button'), page = document.createElement('main');
tab.textContent = 'Stocks';
nav.append(tab);
page.id = 'stocks';
page.className = 'one';
page.hidden = true;
const stat = (l, v, d) => '<div class="card"><div class="label">' + l + '</div><div class="val">' + v + '</div><div class="dim">' + d + '</div></div>';
page.innerHTML = '<div class="card"><div class="label">' + T.name + ', live</div><div id="stchart" style="margin-top:10px"></div></div>' +
  '<div class="stats">' + stat('My stock', pct(T.mine), 'since I bought, ' + T.bought) + stat('Analysts say', pct(from(avg, T.price)), 'average, next 12 months') + stat('Past year', pct(T.year), 'what really happened') + '</div>' +
  '<div class="card"><div class="label">What each analyst predicts</div><table><tr><th>Firm</th><th>Rating</th><th>Target</th><th>From now</th></tr>' +
  T.calls.map(c => '<tr><td><b>' + c[0] + '</b><br><span class="dim">' + (c[3] > c[2] ? 'cut from $' + c[3] : 'no change') + '</span></td><td>' + c[1] + '</td><td>$' + c[2] + '</td><td>' + pct(from(c[2], T.price)) + '</td></tr>').join('') +
  '</table><p class="dim">A target is where a firm thinks the price will be in about 12 months. It is a guess. The percents are big because the price fell so far, and three of these four firms just cut their targets.</p></div>' +
  '<div class="card"><div class="label">Keeping score on them</div><div class="val">' + pct(from(T.price, T.then)) + ' so far</div><p class="dim">These targets are from ' + T.set + ', when the price was $' + T.then.toFixed(2) + '. A firm is right if the price reaches its target by ' + T.due + '. Right: 0. Wrong: 0. Waiting: ' + T.calls.length + '.</p></div>' +
  '<div class="card"><div class="label">What the chart says</div><div id="stgauge" style="margin-top:10px"></div><p class="dim">TradingView\'s live rating from the price chart only. It does not look at the company, and it is not MHG\'s advice.</p></div>' +
  '<div class="card"><div class="label">The company</div><p>' + T.facts.join('<br>') + '</p><p class="dim">From its <a href="https://www.sec.gov/Archives/edgar/data/0001826889/000119312526455433/body-ex99_1.htm" target="_blank" rel="noopener">July to September 2026 results</a>.</p></div>' +
  '<div class="dim">The chart and rating are live. Everything else was checked ' + T.checked + ' at $' + T.price.toFixed(2) + ' a share. Targets: <a href="https://stockanalysis.com/stocks/bodi/forecast/" target="_blank" rel="noopener">StockAnalysis</a>. Very small stocks like this one can drop fast. Not financial advice.</div>';
// Second stock: a fund, so it shows what it pays and holds instead of analyst targets
const D = {sym: 'AMEX:DIV', price: 18.76, yearAgo: 17.45, pays: 0.106,
  inside: [['Energy', 21.1], ['Real estate', 17.8], ['Industrial', 12.1], ['Everyday goods', 11.5], ['Utilities', 9.8], ['Everything else', 27.7]]};
page.innerHTML += '<div class="card" style="margin-top:28px"><div class="label">Global X SuperDividend U.S. (DIV), live</div><div id="dvchart" style="margin-top:10px"></div></div>' +
  '<div class="stats">' + stat('My stock', 'New', 'bought Dec 24, 2026') + stat('Pays out', (1200 * D.pays / D.price).toFixed(1) + '%', 'a year, paid monthly') + stat('Past year', pct(from(D.price, D.yearAgo)), 'price only, before payouts') + '</div>' +
  '<div class="card"><div class="label">What is inside</div><table><tr><th>Kind of company</th><th>Share</th></tr>' + D.inside.map(c => '<tr><td>' + c[0] + '</td><td>' + c[1].toFixed(1) + '%</td></tr>').join('') +
  '</table><p class="dim">DIV is a fund, not one company. It holds 50 U.S. stocks that pay high dividends, so there are no analyst targets to track.</p></div>' +
  '<div class="card"><div class="label">What the chart says</div><div id="dvgauge" style="margin-top:10px"></div><p class="dim">A live rating from TradingView, from the price chart only. It is not advice from MHG.</p></div>' +
  '<div class="card"><div class="label">The fund</div><p>It has paid about 10.6 cents a share every month since May.<br>The next payout goes to people who own it before Dec 30, 2026.<br>It costs 0.45% a year to own.<br>Over the past 10 years it made about 4.2% a year, payouts included.</p><p class="dim">From <a href="https://www.globalxetfs.com/funds/div/" target="_blank" rel="noopener">Global X</a>.</p></div>' +
  '<div class="dim">The chart and rating are live. Everything else was checked Dec 24, 2026 at $' + D.price.toFixed(2) + ' a share. Payouts can be cut, and the price can fall by more than it pays. Not financial advice.</div>';
document.querySelector('footer').closest('main').after(page);
let made = 0;
function widget(id, name, opts) {
  const box = document.createElement('div'), s = document.createElement('script');
  box.className = 'tradingview-widget-container';
  box.innerHTML = '<div class="tradingview-widget-container__widget"></div>';
  s.src = 'https://s3.tradingview.com/external-embedding/embed-widget-' + name + '.js';
  s.async = true;
  s.textContent = JSON.stringify(Object.assign({width: '100%', locale: 'en', colorTheme: 'dark', isTransparent: true}, opts));
  box.append(s);
  document.getElementById(id).append(box);
}
tab.onclick = () => {
  for (const m of document.querySelectorAll('main')) m.hidden = m !== page;
  for (const t of tabs) t.className = '';
  tab.className = 'on';
  if (made++) return;
  widget('stchart', 'symbol-overview', {symbols: [[T.sym + '|1D']], height: 380, chartType: 'area', dateRanges: ['1d|1', '1m|30', '3m|60', '12m|1D', 'all|1M']});
  widget('dvchart', 'symbol-overview', {symbols: [[D.sym + '|1D']], height: 380, chartType: 'area', dateRanges: ['1d|1', '1m|30', '3m|60', '12m|1D', 'all|1M']});
  widget('dvgauge', 'technical-analysis', {symbol: D.sym, interval: '1D', height: 400, showIntervalTabs: true, displayMode: 'single'});
  widget('stgauge', 'technical-analysis', {symbol: T.sym, interval: '1D', height: 400, showIntervalTabs: true, displayMode: 'single'});
};
for (const t of tabs) t.addEventListener('click', () => { page.hidden = true; tab.className = ''; });
})();
