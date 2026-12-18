(async function showSavedMarket() {
  const quote = document.querySelector('#overview .hero .quote');
  if (!quote) return;
  const response = await fetch('lithium-market.json', {cache: 'no-store'});
  if (!response.ok) return;
  const {source, history} = await response.json();
  if (source !== 'https://finance.sina.com.cn/futures/quotes/LC0.shtml' || !history?.length) return;
  const latest = history[history.length - 1];
  const stampPattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
  const shown = quote.dataset.marketStamp || quote.textContent.match(/报价\s+(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})/)?.[1];
  if (!stampPattern.test(latest?.stamp || '') || !Number.isFinite(latest.price) || latest.price <= 0) return;
  // When the editorial edition has a named close, do not replace it with an anonymous same-day quote.
  if (quote.dataset.marketClose === latest.stamp.slice(0, 10) && !/^LC\d{4}$/.test(latest.contract || '')) return;
  const number = new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 2});
  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  const summary = document.getElementById('futures-latest');
  if (summary && latest.stamp > summary.dataset.marketStamp) {
    const sourceLink = element('a', '新浪期货 ↗', 'source');
    sourceLink.href = source;
    summary.replaceChildren(element('strong', latest.stamp + ' 北京时间'), '　主连快讯（仅期货） ' +
      number.format(latest.price) + ' 元/吨，成交 ' + number.format(latest.volume) +
      ' 手，持仓 ' + number.format(latest.interest) + ' 手。', sourceLink);
    summary.dataset.marketStamp = latest.stamp;
  }
  // Preserve named editorial context on the overview. Futures-only quotes have their own summary.
  if (quote.dataset.marketContract || quote.dataset.marketClose) return;
  if (!stampPattern.test(shown || '') || latest.stamp <= shown) return;
  quote.dataset.marketStamp = latest.stamp;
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
})().catch(() => {});

