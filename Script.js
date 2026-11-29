// توليد بيانات افتراضية ثابتة (540 زيارة لعام 2026)
function createSeededRandom(seed) {
  let s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const rand = createSeededRandom(2026);

const DOCTORS = [
  'د. سارة المنصوري',
  'د. نهى عبد الرحمن',
  'د. ميادة الشريف',
  'د. رانيا حسام',
  'د. هبة الله طارق'
];

const SERVICES = [
  { name: 'كشف عام', price: 450, weight: 0.22 },
  { name: 'متابعة حمل', price: 400, weight: 0.32 },
  { name: 'سونار 4D', price: 950, weight: 0.16 },
  { name: 'ولادة طبيعية', price: 14500, weight: 0.11 },
  { name: 'ولادة قيصرية', price: 21000, weight: 0.13 },
  { name: 'حقن مجهري واستشارات', price: 3200, weight: 0.06 }
];

const PAYMENTS = ['كاش', 'فيزا', 'تأمين طبي'];
const DAYS_AR = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
const HOURS = ['10 ص', '12 م', '2 م', '4 م', '6 م', '8 م'];
const MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

function pickWeighted(items) {
  const r = rand();
  let acc = 0;
  for (const item of items) {
    acc += item.weight;
    if (r <= acc) return item;
  }
  return items[0];
}

function generateVisits(count = 540) {
  const data = [];
  for (let i = 1; i <= count; i++) {
    const month = Math.floor(rand() * 12) + 1;
    const day = Math.floor(rand() * 28) + 1;
    const quarter = month <= 3 ? 'Q1' : month <= 6 ? 'Q2' : month <= 9 ? 'Q3' : 'Q4';
    const serviceObj = pickWeighted(SERVICES);
    const doctor = DOCTORS[Math.floor(rand() * DOCTORS.length)];
    const payment = PAYMENTS[Math.floor(rand() * PAYMENTS.length)];
    const patientType = rand() < 0.34 ? 'جديدة' : 'متابعة';

    const statusRoll = rand();
    let status = 'تم';
    if (statusRoll > 0.87 && statusRoll <= 0.94) status = 'ملغي';
    else if (statusRoll > 0.94) status = 'لم تحضر';

    const waitingMinutes = status === 'تم' ? Math.floor(10 + rand() * 38) : 0;
    const price = status === 'تم' ? serviceObj.price : 0;

    data.push({
      id: `VIS-${String(1000 + i)}`,
      date: `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      month,
      quarter,
      dayName: DAYS_AR[Math.floor(rand() * DAYS_AR.length)],
      hour: HOURS[Math.floor(rand() * HOURS.length)],
      doctor,
      service: serviceObj.name,
      patientType,
      payment,
      waitingMinutes,
      status,
      price
    });
  }
  return data.sort((a, b) => b.date.localeCompare(a.date));
}

const ALL_VISITS = generateVisits(540);
let currentFiltered = [...ALL_VISITS];
const charts = {};

// عناصر الفلاتر
const quarterFilter = document.getElementById('quarterFilter');
const doctorFilter = document.getElementById('doctorFilter');
const serviceFilter = document.getElementById('serviceFilter');
const paymentFilter = document.getElementById('paymentFilter');
const tableSearch = document.getElementById('tableSearch');

function populateFilters() {
  DOCTORS.forEach(doc => {
    const opt = document.createElement('option');
    opt.value = doc;
    opt.textContent = doc;
    doctorFilter.appendChild(opt);
  });
  SERVICES.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.name;
    opt.textContent = s.name;
    serviceFilter.appendChild(opt);
  });
}

function formatCurrency(val) {
  return Math.round(val).toLocaleString('ar-EG') + ' ج.م';
}

function renderChart(id, config) {
  if (charts[id]) charts[id].destroy();
  const ctx = document.getElementById(id).getContext('2d');
  charts[id] = new Chart(ctx, config);
}

function updateKPIs(data) {
  const completed = data.filter(v => v.status === 'تم');
  const totalRevenue = completed.reduce((sum, v) => sum + v.price, 0);
  const avgRev = completed.length ? totalRevenue / completed.length : 0;
  const noShowCount = data.filter(v => v.status !== 'تم').length;
  const noShowRate = data.length ? (noShowCount / data.length) * 100 : 0;
  const avgWait = completed.length
    ? completed.reduce((sum, v) => sum + v.waitingMinutes, 0) / completed.length
    : 0;

  document.getElementById('kpiRevenue').textContent = formatCurrency(totalRevenue);
  document.getElementById('kpiVisits').textContent = data.length.toLocaleString('ar-EG');
  document.getElementById('kpiCompletedSub').textContent = `${completed.length} زيارة مكتملة`;
  document.getElementById('kpiAvgRev').textContent = formatCurrency(avgRev);
  document.getElementById('kpiNoShow').textContent = `${noShowRate.toFixed(1)}%`;
  document.getElementById('kpiWait').textContent = `${Math.round(avgWait)} دقيقة`;
}

function updateCharts(data) {
  const completed = data.filter(v => v.status === 'تم');

  // 1. الإيرادات الشهرية
  const monthlyTotals = Array(12).fill(0);
  completed.forEach(v => { monthlyTotals[v.month - 1] += v.price; });
  renderChart('monthlyRevenueChart', {
    type: 'line',
    data: {
      labels: MONTHS_AR,
      datasets: [{
        label: 'الإيرادات (ج.م)',
        data: monthlyTotals,
        borderColor: '#0f766e',
        backgroundColor: 'rgba(15, 118, 110, 0.12)',
        fill: true,
        tension: 0.35
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  // 2. الإيرادات حسب طريقة الدفع
  const payTotals = PAYMENTS.map(p =>
    completed.filter(v => v.payment === p).reduce((s, v) => s + v.price, 0)
  );
  renderChart('paymentChart', {
    type: 'doughnut',
    data: {
      labels: PAYMENTS,
      datasets: [{
        data: payTotals,
        backgroundColor: ['#0f766e', '#0284c7', '#f59e0b']
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  // 3. الإيرادات حسب الخدمة
  const srvNames = SERVICES.map(s => s.name);
  const srvTotals = srvNames.map(name =>
    completed.filter(v => v.service === name).reduce((s, v) => s + v.price, 0)
  );
  renderChart('serviceRevenueChart', {
    type: 'bar',
    data: {
      labels: srvNames,
      datasets: [{
        label: 'الإيرادات (ج.م)',
        data: srvTotals,
        backgroundColor: '#14b8a6',
        borderRadius: 6
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  // 4. مقارنة الطبيبات
  const docTotals = DOCTORS.map(doc =>
    completed.filter(v => v.doctor === doc).reduce((s, v) => s + v.price, 0)
  );
  renderChart('doctorChart', {
    type: 'bar',
    data: {
      labels: DOCTORS,
      datasets: [{
        label: 'إجمالي الإيرادات (ج.م)',
        data: docTotals,
        backgroundColor: '#0e7490',
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false
    }
  });

  // 5. المريضات الجدد مقابل المتابعات
  const newCount = data.filter(v => v.patientType === 'جديدة').length;
  const retCount = data.filter(v => v.patientType === 'متابعة').length;
  renderChart('patientTypeChart', {
    type: 'pie',
    data: {
      labels: ['مريضات جدد', 'متابعات'],
      datasets: [{
        data: [newCount, retCount],
        backgroundColor: ['#f43f5e', '#0f766e']
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  // 6. الولادات (طبيعي مقابل قيصري)
  const naturalCount = completed.filter(v => v.service === 'ولادة طبيعية').length;
  const csecCount = completed.filter(v => v.service === 'ولادة قيصرية').length;
  renderChart('deliveryChart', {
    type: 'doughnut',
    data: {
      labels: ['ولادة طبيعية', 'ولادة قيصرية'],
      datasets: [{
        data: [naturalCount, csecCount],
        backgroundColor: ['#10b981', '#e11d48']
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  renderHeatmap(data);
}

function renderHeatmap(data) {
  const container = document.getElementById('heatmapContainer');
  const counts = {};
  let maxVal = 1;

  DAYS_AR.forEach(d => {
    counts[d] = {};
    HOURS.forEach(h => { counts[d][h] = 0; });
  });

  data.forEach(v => {
    counts[v.dayName][v.hour]++;
    if (counts[v.dayName][v.hour] > maxVal) maxVal = counts[v.dayName][v.hour];
  });

  let html = '<table class="heatmap-table"><thead><tr><th>اليوم</th>';
  HOURS.forEach(h => { html += `<th>${h}</th>`; });
  html += '</tr></thead><tbody>';

  DAYS_AR.forEach(d => {
    html += `<tr><th>${d}</th>`;
    HOURS.forEach(h => {
      const val = counts[d][h];
      const intensity = val / maxVal;
      const alpha = (0.1 + intensity * 0.8).toFixed(2);
      const textColor = intensity > 0.55 ? '#ffffff' : '#0f172a';
      html += `<td class="heatmap-cell" style="background: rgba(15, 118, 110, ${alpha}); color: ${textColor};">${val}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

function renderTable(data) {
  const query = tableSearch.value.trim().toLowerCase();
  const matched = data.filter(v =>
    !query ||
    v.id.toLowerCase().includes(query) ||
    v.doctor.toLowerCase().includes(query) ||
    v.service.toLowerCase().includes(query) ||
    v.payment.toLowerCase().includes(query)
  );

  const visible = matched.slice(0, 50);
  const tbody = document.getElementById('visitsTableBody');
  tbody.innerHTML = visible.map(v => {
    const badgeClass =
      v.status === 'تم' ? 'badge-done' :
      v.status === 'ملغي' ? 'badge-cancel' : 'badge-noshow';
    return `
      <tr>
        <td>${v.id}</td>
        <td>${v.date}</td>
        <td>${v.doctor}</td>
        <td>${v.service}</td>
        <td>${v.patientType}</td>
        <td>${v.payment}</td>
        <td>${v.waitingMinutes}</td>
        <td><span class="badge ${badgeClass}">${v.status}</span></td>
        <td>${v.price.toLocaleString('ar-EG')}</td>
      </tr>
    `;
  }).join('');

  document.getElementById('tableCountNote').textContent =
    `يتم عرض ${visible.length} من إجمالي ${matched.length} سجل مطابق.`;
}

function applyFilters() {
  const q = quarterFilter.value;
  const doc = doctorFilter.value;
  const srv = serviceFilter.value;
  const pay = paymentFilter.value;

  currentFiltered = ALL_VISITS.filter(v =>
    (q === 'all' || v.quarter === q) &&
    (doc === 'all' || v.doctor === doc) &&
    (srv === 'all' || v.service === srv) &&
    (pay === 'all' || v.payment === pay)
  );

  updateKPIs(currentFiltered);
  updateCharts(currentFiltered);
  renderTable(currentFiltered);
}

function exportToCSV() {
  const headers = ['رقم الزيارة', 'التاريخ', 'الربع', 'اليوم', 'الساعة', 'الطبيبة', 'الخدمة', 'نوع المريضة', 'طريقة الدفع', 'وقت الانتظار', 'الحالة', 'السعر'];
  const rows = currentFiltered.map(v => [
    v.id, v.date, v.quarter, v.dayName, v.hour, v.doctor, v.service,
    v.patientType, v.payment, v.waitingMinutes, v.status, v.price
  ]);

  const csvContent = '\uFEFF' + [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'obgyn_clinic_data_2026.csv';
  link.click();
}

// تفعيل الأحداث
[quarterFilter, doctorFilter, serviceFilter, paymentFilter].forEach(el =>
  el.addEventListener('change', applyFilters)
);
tableSearch.addEventListener('input', () => renderTable(currentFiltered));
document.getElementById('exportCsvBtn').addEventListener('click', exportToCSV);
document.getElementById('resetFiltersBtn').addEventListener('click', () => {
  quarterFilter.value = 'all';
  doctorFilter.value = 'all';
  serviceFilter.value = 'all';
  paymentFilter.value = 'all';
  tableSearch.value = '';
  applyFilters();
});

populateFilters();
applyFilters();
