(() => {
  const guideColor = '#49775d';
  const formatter = new Intl.NumberFormat('zh-CN');
  const palette = ['#267552', '#ad6f27'];
  const svgNS = 'http://www.w3.org/2000/svg';

  function enableInspector(frame) {
    const svg = frame.querySelector('.curve-svg');
    const plot = svg.parentElement;
    const config = curves[frame.dataset.curve];
    const [start, end] = frame.querySelectorAll('input[type=range]');
    const tip = document.createElement('div');
    tip.className = 'chart-readout';
    tip.hidden = true;
    plot.classList.add('inspectable-plot');
    plot.append(tip);
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-label', config.title + '，可用左右方向键查看数据点');
    let selected = '';
    let markers;

    function hide() {
      selected = '';
      tip.hidden = true;
      if (markers) markers.remove();
      markers = null;
    }

    function observations() {
      const from = dateAt(Number(start.value));
      const to = dateAt(Number(end.value));
      const byDate = new Map();
      config.series.forEach((series, i) => {
        series.points.forEach(([day, value]) => {
          if (day < from || day > to) return;
          if (!byDate.has(day)) byDate.set(day, []);
          byDate.get(day).push({label:series.name, value, color:palette[i]});
        });
      });
      return [...byDate.entries()].sort(([a],[b]) => a.localeCompare(b));
    }

    function xFor(date, width) {
      const from = Number(start.value);
      return 52 + (asDay(date) - from) / (Number(end.value) - from) * (width - 76);
    }

    function show(entry) {
      if (!entry) { hide(); return; }
      const [day, values] = entry;
      const box = svg.viewBox.baseVal;
      if (!box.width || !svg.clientWidth) return;
      const x = xFor(day, box.width);
      if (selected === day && markers && markers.isConnected) return;
      hide();
      selected = day;
      markers = document.createElementNS(svgNS, 'g');
      markers.setAttribute('pointer-events', 'none');
      markers.setAttribute('aria-hidden', 'true');
      const line = document.createElementNS(svgNS,'line');
      for (const [key,value] of Object.entries({x1:x,x2:x,y1:12,y2:box.height-34,stroke:guideColor,'stroke-dasharray':'3 4'}))
        line.setAttribute(key,value);
      markers.append(line);
      for (const dot of svg.querySelectorAll('circle')) {
        if (Math.abs(Number(dot.getAttribute('cx')) - x) > 0.1) continue;
        const ring = document.createElementNS(svgNS, 'circle');
        for (const [key,value] of Object.entries({cx:x,cy:dot.getAttribute('cy'),r:5,fill:'#fff',stroke:dot.getAttribute('fill'),'stroke-width':2.5}))
          ring.setAttribute(key,value);
        markers.append(ring);
      }
      svg.append(markers);
      const heading = document.createElement('strong');
      heading.textContent = day.replaceAll('-', '/') + (day === '2026-12-01' ? ' · 10:14:59 盘中' : '');
      tip.replaceChildren(heading);
      for (const item of values) {
        const row = document.createElement('div'), label = document.createElement('span'), value = document.createElement('b');
        row.className = 'readout-row';
        label.style.setProperty('--series-color',item.color);
        label.textContent = item.label;
        value.textContent = formatter.format(item.value) + ' ' + config.unit;
        row.append(label,value);
        tip.append(row);
      }
      tip.hidden = false;
      const px = x * svg.clientWidth / box.width;
      const limit = plot.clientWidth - tip.offsetWidth - 4;
      const proposed = px + 12 <= limit ? px + 12 : px - tip.offsetWidth - 12;
      tip.style.left = Math.max(4, Math.min(limit, proposed)) + 'px';
    }

    function inspectPointer(event) {
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      const width = svg.viewBox.baseVal.width;
      const x = (event.clientX - rect.left) * width / rect.width;
      const entries = observations();
      const nearest = entries.reduce((best, entry) =>
        !best || Math.abs(xFor(entry[0],width)-x) < Math.abs(xFor(best[0],width)-x) ? entry : best, null);
      show(nearest);
    }

    svg.addEventListener('pointermove', inspectPointer);
    svg.addEventListener('pointerdown', inspectPointer);
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('pointercancel', hide);
    svg.addEventListener('blur', hide);
    svg.addEventListener('focus', () => { if (!selected) show(observations().at(-1)); });
    svg.addEventListener('keydown', event => {
      if (event.key === 'Escape') {hide();return;}
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const entries = observations(), current = entries.findIndex(([day])=>day===selected);
      let next = current + (event.key === 'ArrowLeft' ? -1 : 1);
      if (event.key==='Home') next=0;
      if (event.key==='End') next=entries.length-1;
      show(entries[Math.max(0,Math.min(entries.length-1,next))]);
    });
    frame.addEventListener('input',hide);
    frame.querySelector('.brush-reset').addEventListener('click',hide);
    window.addEventListener('hashchange',hide);
    window.addEventListener('resize',hide);
    const scope = frame.closest('.inventory')?.querySelector('.invscope');
    if (scope) scope.addEventListener('change',hide);
    new MutationObserver(() => { if (selected && !markers?.isConnected) hide(); }).observe(svg,{childList:true});
  }
  document.querySelectorAll('[data-curve]').forEach(enableInspector);
})();
