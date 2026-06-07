const AVATAR_COLORS = [
  ['#B5D4F4','#0C447C'],['#9FE1CB','#085041'],['#F5C4B3','#712B13'],
  ['#F4C0D1','#72243E'],['#C0DD97','#27500A'],['#FAC775','#633806'],
  ['#CECBF6','#3C3489'],['#F0997B','#4A1B0C'],['#D3D1C7','#444441'],
  ['#85B7EB','#042C53']
];
const STATUSES = ['active','active','active','active','trial','trial','inactive'];
let allUsers = [], scores = [], currentFilter = 'all', sortAsc = true;

function initials(name) {
  return name.split(' ').map(p=>p[0]).slice(0,2).join('').toUpperCase();
}

function randomScore() { return Math.floor(Math.random() * 90) + 15; }

function sparkline(seed) {
  const bars = Array.from({length:7}, (_,i) => {
    const h = Math.max(8, Math.min(100, seed + (Math.sin(seed*0.3+i)*18|0) + (i*5%13)));
    return h;
  });
  const max = Math.max(...bars);
  return bars.map(v => `<div class="spark-bar" style="height:${Math.round(v/max*36)+4}px" title="${v}"></div>`).join('');
}

function getFilteredRows() {
  let rows = allUsers.map((u,i) => ({...u, score: scores[i]}));
  if (currentFilter !== 'all') rows = rows.filter(r => r._status === currentFilter);
  const q = document.getElementById('search').value.toLowerCase().trim();
  if (q) rows = rows.filter(r => r.name.toLowerCase().includes(q) || r.company.name.toLowerCase().includes(q));
  return rows;
}

function renderTable() {
  const rows = getFilteredRows();
  const tbody = document.getElementById('table-body');
  document.getElementById('row-count').textContent = `Showing ${rows.length} of ${allUsers.length} records`;
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No matching records</div></td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((u, idx) => {
    const [bg, fg] = AVATAR_COLORS[u.id % AVATAR_COLORS.length];
    const pct = Math.round((u.score / 120) * 100);
    const spark = sparkline(u.score);
    return `<tr>
      <td style="color:var(--color-text-tertiary);font-size:12px">${idx+1}</td>
      <td><div class="name-cell">
        <div class="avatar" style="background:${bg};color:${fg}">${initials(u.name)}</div>
        <span style="font-weight:500">${u.name}</span>
      </div></td>
      <td><a class="email-link" href="mailto:${u.email}">${u.email}</a></td>
      <td style="color:var(--color-text-secondary)">${u.company.name}</td>
      <td><span class="status-pill s-${u._status}">${u._status}</span></td>
      <td><div class="bar-wrap">
        <div class="bar-bg"><div class="bar-fill" style="width:${pct}%"></div></div>
        <span class="score-num">${u.score}</span>
      </div></td>
      <td><div class="sparkline-row">${spark}</div></td>
    </tr>`;
  }).join('');
}

function buildEngChart(users) {
  const ctx = document.getElementById('engChart').getContext('2d');
  document.getElementById('chart-range').textContent = `${Math.min(...scores)}–${Math.max(...scores)} range`;
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: users.map(u => u.name.split(' ')[0]),
      datasets: [{
        label: 'Engagement score',
        data: scores,
        backgroundColor: scores.map(s => s >= 80 ? '#1D9E75' : s >= 50 ? '#378ADD' : '#E24B4A'),
        borderRadius: 3,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` Score: ${c.raw}` } } },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 10 }, color: '#888780' } },
        y: { beginAtZero: true, max: 120, grid: { color: 'rgba(136,135,128,.15)' }, ticks: { font: { size: 10 }, color: '#888780' } }
      }
    }
  });
}

function buildVolChart() {
  const weeks = ['W1','W2','W3','W4','W5','W6','W7','W8'];
  const ingested = weeks.map(() => Math.floor(Math.random()*800+400));
  const errors = weeks.map(() => Math.floor(Math.random()*40+5));
  const ctx = document.getElementById('volChart').getContext('2d');
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: weeks,
      datasets: [
        { label: 'Records ingested', data: ingested, backgroundColor: '#5DCAA5', borderRadius: 3, borderSkipped: false },
        { label: 'Errors', data: errors, backgroundColor: '#F09595', borderRadius: 3, borderSkipped: false }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 10 }, color: '#888780' } },
        y: { grid: { color: 'rgba(136,135,128,.15)' }, ticks: { font: { size: 10 }, color: '#888780' } }
      }
    }
  });
}

async function init() {
  try {
    const res = await fetch('https://jsonplaceholder.typicode.com/users');
    allUsers = await res.json();
    const statuses = ['active','active','active','active','active','trial','trial','inactive','inactive','trial'];
    scores = allUsers.map(() => randomScore());
    allUsers = allUsers.map((u,i) => ({ ...u, _status: statuses[i] }));

    document.getElementById('m-total').textContent = allUsers.length;
    document.getElementById('m-total-d').textContent = '↑ 2 this week';
    document.getElementById('m-avg').textContent = Math.round(scores.reduce((a,b)=>a+b,0)/scores.length);
    document.getElementById('m-active').textContent = allUsers.filter(u=>u._status==='active').length;
    document.getElementById('m-active-d').textContent = '↑ 12% vs last month';
    document.getElementById('m-ent').textContent = new Set(allUsers.map(u=>u.company.name)).size;

    buildEngChart(allUsers);
    buildVolChart();
    renderTable();
  } catch(e) {
    document.getElementById('table-body').innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load data.</div></td></tr>`;
  }
}

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTable();
  });
});

document.getElementById('search').addEventListener('input', renderTable);

document.querySelector('.sort-icon').addEventListener('click', () => {
  sortAsc = !sortAsc;
  allUsers.sort((a,b) => {
    const ia = allUsers.indexOf(a), ib = allUsers.indexOf(b);
    return sortAsc ? scores[ia]-scores[ib] : scores[ib]-scores[ia];
  });
  scores = allUsers.map((_,i) => scores[i]);
  renderTable();
});

init();