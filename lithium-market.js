(async function showSavedMarket() {
  const quote = document.querySelector('#overview .hero .quote');
  if (!quote) return;
  const response = await fetch('lithium-market.json', {cache: 'no-store'});
  if (!response.ok) return;
  const {source, history} = await response.json();
  if (source !== 'https://finance.sina.com.cn/futures/quotes/LC0.shtml' || !history?.length) return;
  const latest = history[history.length - 1];
  const number = new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 2});
  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  quote.replaceChildren(document.createTextNode('碳酸锂主力连续合约'), element('div', number.format(latest.price), 'price'));
  let unit = '元/吨';
  if (latest.previous > 0) {
    const pct = (latest.price / latest.previous - 1) * 100;
    unit += '　较昨结 ' + (pct > 0 ? '+' : '') + pct.toFixed(2) + '%';
  }
  const link = element('a', '新浪期货 ↗', 'source');
  link.href = source;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  quote.append(unit, element('br'), '报价 ' + latest.stamp + '　', link);
  const updated = document.querySelector('#overview .updated time');
  if (updated) {
    const sourceTime = latest.stamp.replace(' ', 'T') + '+08:00';
    const lastModified = Date.parse(response.headers.get('Last-Modified') || '');
    const latestUpdate = Math.max(Date.parse(sourceTime), Number.isFinite(lastModified) ? lastModified : 0);
    if (latestUpdate > Date.parse(updated.dateTime)) {
      const chinaTime = new Date(latestUpdate + 8 * 3600000).toISOString().slice(0, 19);
      updated.dateTime = chinaTime + '+08:00';
      updated.textContent = chinaTime.replace('T', ' ');
    }
  }
  const bar = document.querySelector('#futures .titlebar');
  if (!bar) return;
  const box = element('article', '', 'card');
  box.append(element('h2', '最新主连行情'), element('p', latest.stamp + ' 北京时间 · 新浪期货', 'muted'));
  box.append(element('p', '最新价 ' + number.format(latest.price) + ' 元/吨　持仓 ' + number.format(latest.interest) + ' 手　日内累计成交 ' + number.format(latest.volume) + ' 手'));
  const details = element('details');
  details.append(element('summary', '查看近两个月已保存的报价（' + history.length + ' 个时点）'));
  const scroll = element('div', '', 'scroll');
  scroll.style.maxHeight = '22rem';
  scroll.style.overflow = 'auto';
  const table = element('table');
  const head = table.createTHead().insertRow();
  for (const label of ['北京时间', '价格（元/吨）', '持仓（手）', '累计成交（手）']) head.append(element('th', label));
  const body = table.createTBody();
  for (const point of history.slice().reverse()) {
    const row = body.insertRow();
    for (const value of [point.stamp, ...['price','interest','volume'].map(k => number.format(point[k]))]) row.insertCell().textContent = value;
  }
  scroll.append(table);
  details.append(scroll);
  box.append(details);
  bar.after(box);
})().catch(() => {});

