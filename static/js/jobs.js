import { CompLandscape3D } from '/static/js/jobs3d.js';

let scene3d = null;
let catChart = null;
let titleChart = null;

async function init() {
  scene3d = new CompLandscape3D(
    document.getElementById('jobs3d'),
    (msg) => { document.getElementById('hover3d').textContent = msg; }
  );

  document.getElementById('expSelect').addEventListener('change', loadMarket);
  document.getElementById('setSelect').addEventListener('change', loadMarket);
  document.getElementById('themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
  });

  await loadMarket();
}

async function loadMarket() {
  const exp = encodeURIComponent(document.getElementById('expSelect').value);
  const ws = encodeURIComponent(document.getElementById('setSelect').value);
  const data = await fetch(`/api/market?experience=${exp}&work_setting=${ws}`).then((r) => r.json());

  const k = data.kpis;
  document.getElementById('kpiRoles').textContent = (k.total_roles || 0).toLocaleString();
  document.getElementById('kpiAvg').textContent = `$${Math.round(k.avg_salary_usd || 0).toLocaleString()}`;
  document.getElementById('kpiMax').textContent = `$${Math.round(k.max_salary_usd || 0).toLocaleString()}`;
  document.getElementById('kpiCnt').textContent = `${k.countries || 0}`;

  scene3d.renderBars(data.landscape_3d || []);

  if (catChart) catChart.destroy();
  catChart = new Chart(document.getElementById('catChart'), {
    type: 'bar',
    data: {
      labels: (data.by_category || []).map((c) => c.category.slice(0, 22)),
      datasets: [{ data: (data.by_category || []).map((c) => c.avg_salary), backgroundColor: '#22d3ee', borderRadius: 5 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } }, x: { ticks: { color: '#94a3b8' }, grid: { display: false } } },
    },
  });

  if (titleChart) titleChart.destroy();
  titleChart = new Chart(document.getElementById('titleChart'), {
    type: 'bar',
    data: {
      labels: (data.top_titles || []).map((t) => t.title),
      datasets: [{ data: (data.top_titles || []).map((t) => t.avg_salary), backgroundColor: '#34d399', borderRadius: 5 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } }, x: { ticks: { color: '#94a3b8' }, grid: { display: false } } },
    },
  });
}

init();
