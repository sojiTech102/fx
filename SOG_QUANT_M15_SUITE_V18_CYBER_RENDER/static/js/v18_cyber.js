let equityChart = null;
let evoChart = null;
let currentSlide = 0;
let latestNotifications = [];
let countdown = 20;

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const icon = document.getElementById('collapseIcon');
  sb.classList.toggle('collapsed');
  document.body.classList.toggle('sidebar-collapsed');
  icon.className = sb.classList.contains('collapsed') ? 'fa-solid fa-angles-right' : 'fa-solid fa-angles-left';
}

function toggleMobileSidebar() {
  document.getElementById('sidebar').classList.toggle('mobile-open');
}

function initSlider(intervalSec = 8) {
  const slides = document.querySelectorAll('.slide');
  const dots = document.getElementById('sliderDots');
  dots.innerHTML = '';
  slides.forEach((_, idx) => {
    const b = document.createElement('button');
    b.className = 'dot' + (idx === 0 ? ' active' : '');
    b.onclick = () => goToSlide(idx);
    dots.appendChild(b);
  });
  setInterval(() => goToSlide((currentSlide + 1) % slides.length), intervalSec * 1000);
}

function goToSlide(idx) {
  const slides = document.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.dot');
  slides[currentSlide]?.classList.remove('active');
  dots[currentSlide]?.classList.remove('active');
  currentSlide = idx;
  slides[currentSlide]?.classList.add('active');
  dots[currentSlide]?.classList.add('active');
}

async function enableBrowserNotifications() {
  if (!('Notification' in window)) {
    pushToast('Browser notifications unavailable; toast alerts active.');
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === 'granted' && latestNotifications.length) {
    new Notification('SOG Quant V18-CYBER', { body: latestNotifications[0].message });
  }
  pushToast(`Notification permission: ${perm}`);
}

function pushToast(text) {
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<div style="font-size:0.74rem;color:#00f5d4;font-weight:700;">SOG SIGNAL ALERT</div><div class="mono" style="font-size:0.79rem;margin-top:4px;">${text}</div>`;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

function renderState(state) {
  const v = state.v18_cyber;
  latestNotifications = state.notifications || [];
  countdown = state.auto_refresh_seconds || 20;
  document.getElementById('mt5Badge').textContent = state.mt5_status?.mode || 'MT5_READY';
  document.getElementById('kpiWr').textContent = `${v.win_rate}%`;
  document.getElementById('kpiDelta').textContent = `${state.delta_win_rate_vs_v17 >= 0 ? '+' : ''}${state.delta_win_rate_vs_v17}% vs V17-CYBER (${state.v17_cyber.win_rate}%)`;
  document.getElementById('kpiPf').textContent = v.profit_factor;
  document.getElementById('kpiExp').textContent = `Expectancy ${v.expectancy_r}R`;
  document.getElementById('kpiSigDay').textContent = v.avg_signals_per_day;
  document.getElementById('kpiSymCov').textContent = `${v.symbols_with_signals}/${v.symbols_count} pairs active`;
  document.getElementById('kpiPnl').textContent = `$${v.net_pnl.toLocaleString()}`;
  document.getElementById('kpiDd').textContent = `Max DD ${v.max_dd_pct}%`;

  const tGrid = document.getElementById('mt5TicksGrid');
  tGrid.innerHTML = '';
  (state.mt5_status?.ticks_sample || []).forEach(t => {
    const div = document.createElement('div');
    div.className = 'tick-card';
    div.innerHTML = `<div class="mono" style="font-size:0.82rem;font-weight:700;color:#38bdf8;">${t.symbol}</div><div class="mono" style="font-size:0.76rem;margin-top:4px;">${t.bid} / ${t.ask}</div>`;
    tGrid.appendChild(div);
  });

  const nGrid = document.getElementById('notifGrid');
  nGrid.innerHTML = '';
  latestNotifications.forEach(n => {
    const div = document.createElement('div');
    div.className = 'notif-card';
    div.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:0.84rem;">
        <b class="mono">${n.symbol} ${n.side}</b>
        <span style="color:#00f5d4;font-weight:700;">Acc ${n.accuracy_pct}%</span>
      </div>
      <div class="mono" style="font-size:0.75rem;color:#cbd5e1;margin-top:6px;">Entry ${n.entry} • SL ${n.sl}</div>
      <div class="mono" style="font-size:0.74rem;color:#34d399;margin-top:4px;">TP1 ${n.tp1} | TP2 ${n.tp2} | TP3 ${n.tp3}</div>
    `;
    nGrid.appendChild(div);
  });

  const eqCtx = document.getElementById('equityChart').getContext('2d');
  if (equityChart) equityChart.destroy();
  equityChart = new Chart(eqCtx, {
    type: 'line',
    data: {
      labels: v.equity_curve.map((_, i) => `T${i + 1}`),
      datasets: [{ data: v.equity_curve, borderColor: '#00f5d4', backgroundColor: 'rgba(0,245,212,0.14)', fill: true, tension: 0.35, pointRadius: 0 }]
    },
    options: { responsive: true, plugins: { legend: { display: false } } }
  });

  const evoCtx = document.getElementById('evoChart').getContext('2d');
  if (evoChart) evoChart.destroy();
  evoChart = new Chart(evoCtx, {
    type: 'bar',
    data: {
      labels: state.evolution_matrix.map(m => m.version),
      datasets: [{
        data: state.evolution_matrix.map(m => m.win_rate),
        backgroundColor: ['#f43f5e','#38bdf8','#f59e0b','#00f5d4'],
        borderRadius: 8
      }]
    },
    options: { responsive: true, plugins: { legend: { display: false } } }
  });

  const tbody = document.getElementById('tradesBody');
  tbody.innerHTML = '';
  v.recent_trades.forEach(t => {
    const cls = t.outcome === 'LOSS' ? 'loss' : 'win';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="mono">#${t.trade_id}</td>
      <td class="mono"><b>${t.symbol}</b></td>
      <td class="mono">${t.direction}</td>
      <td class="mono">${t.entry}</td>
      <td class="mono">${t.sl}</td>
      <td class="mono">${t.tp1}</td>
      <td class="mono">${t.tp2}</td>
      <td class="mono">${t.tp3}</td>
      <td class="mono" style="color:#00f5d4;">${t.accuracy_pct}%</td>
      <td class="${cls}">${t.outcome}</td>
      <td class="mono ${cls}">${t.pnl_usd >= 0 ? '+' : ''}${t.pnl_usd.toFixed(2)}</td>
    `;
    tbody.appendChild(tr);
  });
}

async function fetchState(notify = false) {
  const res = await fetch('/api/state');
  const data = await res.json();
  renderState(data);
  if (notify && latestNotifications.length) {
    pushToast(latestNotifications[0].message);
  }
}

async function runBacktest() {
  const seed = parseInt(document.getElementById('seedInput').value || '1800', 10);
  const res = await fetch('/api/retest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seed })
  });
  renderState(await res.json());
  if (latestNotifications.length) {
    pushToast(latestNotifications[0].message);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('SOG Quant V18-CYBER', { body: latestNotifications[0].message });
    }
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initSlider(8);
  await fetchState(true);
  setInterval(() => {
    countdown -= 1;
    if (countdown <= 0) {
      fetchState(false);
    }
    document.getElementById('refreshCountdown').textContent = `Next refresh: ${Math.max(0, countdown)}s`;
  }, 1000);
});
