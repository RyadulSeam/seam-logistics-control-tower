let telemetryData = null;
let greetIdx = 0;

const messagesEl = document.getElementById('ai-messages');
const formEl = document.getElementById('ai-form');
const inputEl = document.getElementById('ai-input');
const sendBtn = document.getElementById('ai-send');
let isThinking = false;

document.getElementById('btn-clear-chat').addEventListener('click', () => {
  if (isThinking) return;
  messagesEl.innerHTML = '';
  renderWelcome();
});

document.querySelectorAll('.prompt-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!isThinking) submitQuery(btn.dataset.q);
  });
});

// Note: Power BI's custom-visual iframe is sandboxed without `allow-forms`,
// so native form submission is blocked before the `submit` event can fire.
// We therefore trigger sending directly from the button click and Enter key.
function handleSend() {
  if (isThinking) return;
  const q = inputEl.value.trim();
  if (!q) {
    inputEl.focus();
    return;
  }
  submitQuery(q);
}

if (sendBtn) sendBtn.addEventListener('click', handleSend);
if (inputEl) {
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      handleSend();
    }
  });
}
if (formEl && formEl.tagName === 'FORM') {
  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSend();
  });
}

async function initCopilot() {
  try {
    const res = await fetch('./data/telemetry_summary.json');
    telemetryData = await res.json();
    renderWelcome();
  } catch (err) {
    appendAIMessage({
      title: 'Telemetry Sync Issue',
      html: '<p>Could not load <code>telemetry_summary.json</code>.</p>',
      chart: null
    });
  }
}

function renderWelcome() {
  const s = telemetryData?.summary || {};
  appendAIMessage({
    title: 'Hello! I am Seam AI',
    html: `<p>Your executive logistics analyst grounded on <b>${Number(s.total_orders || 27979).toLocaleString()} Texas orders</b>, <b>${s.active_hubs || 6} hubs</b>, <b>${s.total_vehicles || 45} vehicles</b>, and <b>${s.active_drivers || 55} drivers</b>. Ask me anything—or add <em>"no chart"</em> if you prefer text-only answers.</p>`,
    chart: null,
    followups: [
      'Which Texas hub has the worst bottleneck?',
      'Show critical breakdown units & model reliability',
      'Compare Contract vs Full-time driver OTD'
    ]
  });
}

function submitQuery(query) {
  const q = String(query || '').trim();
  if (!q || isThinking) return;
  isThinking = true;
  inputEl.value = '';
  appendUserMessage(q);
  sendBtn.disabled = true;
  sendBtn.textContent = 'Thinking...';

  setTimeout(() => {
    try {
      const reply = analyzeQuery(q, telemetryData);
      appendAIMessage(reply);
    } catch (err) {
      console.error('Seam AI analyzeQuery failed:', err);
      appendAIMessage({
        title: 'Seam AI Analyst',
        html: '<p>I ran into a temporary issue while analyzing that question. Please try rephrasing it or ask about a Texas hub, vehicle, or driver.</p>',
        chart: null
      });
    } finally {
      isThinking = false;
      sendBtn.disabled = false;
      sendBtn.textContent = 'Ask Seam AI ✦';
      if (inputEl) inputEl.focus({ preventScroll: true });
    }
  }, 220);
}

function wantsNoChart(text) {
  return /no\s+chart|without\s+chart|don'?t\s+show.*chart|hide\s+chart|text\s+only|just\s+say/i.test(text);
}

function analyzeQuery(q, data) {
  const raw = q.trim();
  const text = raw.toLowerCase();
  const suppressChart = wantsNoChart(text);
  const cleanText = text.replace(/[^a-z0-9\s-]/g, '').trim();

  // 1. Natural Conversational Replies (Never identical!)
  if (/^(hi|hello|hey|hii|yo|salam|good\s+(morning|afternoon|evening)|how\s+are\s+you|who\s+are\s+you|what\s+can\s+you\s+do|thanks|thank\s+you|ok|okay|bye)\b/.test(cleanText) && cleanText.split(/\s+/).length <= 4) {
    if (cleanText.includes('thank')) {
      return {
        title: 'Glad to help!',
        html: '<p>Anytime! Let me know if you want to check another Texas hub, truck, or driver metric.</p>',
        chart: null
      };
    }
    if (cleanText.includes('who are you') || cleanText.includes('what can you do')) {
      return {
        title: 'About Seam AI',
        html: '<p>I am the <b>Seam Analytics Executive Copilot</b>. I analyze your 27,979 orders across 6 Texas hubs, 45 vehicles, and 55 drivers—giving instant root-cause diagnostics, unit lookups (like <code>FT-010</code>), and interactive charts.</p>',
        chart: null
      };
    }
    const greetings = [
      { t: 'Hi there! Ready when you are.', p: 'Ask me about any Texas city hub (e.g. <b>Austin</b> or <b>Dallas</b>), a specific vehicle like <b>FT-010</b>, or driver performance.' },
      { t: 'Hello! Texas Operations Control is online.', p: 'Network OTD is currently <b>79.6%</b> across <b>27,979 orders</b>. What would you like to inspect?' },
      { t: 'Hey! How can I help you optimize operations?', p: 'You can ask for a hub breakdown, critical maintenance alerts, or a 3-point CEO growth plan.' },
      { t: 'Good to see you! What should we check next?', p: 'Try asking <em>"How is Houston Hub doing?"</em> or <em>"Tell me about Karen Smith"</em>.' }
    ];
    const g = greetings[greetIdx % greetings.length];
    greetIdx += 1;
    return {
      title: g.t,
      html: `<p>${g.p}</p>`,
      chart: null,
      followups: ['Which Texas hub has the worst bottleneck?', 'Tell me about FT-010']
    };
  }

  const hubs = data?.hubs || [];
  const vehs = data?.vehicles || [];
  const drvs = data?.drivers || [];
  const monthly = data?.monthly_trend || [];
  const causes = data?.delay_causes || [];
  const tiers = data?.speed_tiers || [];

  const maybeChart = (c) => (suppressChart ? null : c);

  // 2. Specific Vehicle Unit Lookup (e.g., FT-010, FT-002)
  const unitMatch = text.match(/ft-\d{3}/i);
  if (unitMatch) {
    const code = unitMatch[0].toUpperCase();
    const v = vehs.find((x) => x.vehicle_code.toUpperCase() === code);
    if (v) {
      return {
        title: `Vehicle Diagnostic: ${v.vehicle_code} (${v.vehicle_model})`,
        html: `<p><b>${v.vehicle_code}</b> is currently <b>${v.vehicle_status}</b> with <b>${v.breakdown} cumulative breakdowns</b> over <b>${v.age_years} years</b> of service.</p>
               <ul>
                 <li><b>Orders Dispatched:</b> ${v.total_orders.toLocaleString()} orders (${v.otd_pct}% OTD, ${v.avg_delivery_hours}h avg transit).</li>
                 <li><b>Recommendation:</b> ${v.breakdown >= 20 ? 'Immediate preventive overhaul or replacement recommended.' : 'Operating within normal maintenance threshold.'}</li>
               </ul>`,
        chart: maybeChart({
          type: 'bar',
          title: `${v.vehicle_code} vs Fleet Avg Breakdowns`,
          labels: [v.vehicle_code, 'Fleet Avg', 'Max Alert Threshold'],
          values: [v.breakdown, 11.9, 20],
          unit: ' BD'
        })
      };
    }
  }

  // 3. Specific Driver Name Lookup
  const matchedDrv = drvs.find((d) => text.includes(d.drivername.toLowerCase()));
  if (matchedDrv) {
    return {
      title: `Driver Profile: ${matchedDrv.drivername}`,
      html: `<p><b>${matchedDrv.drivername}</b> is a <b>${matchedDrv.employment_type}</b> operator with <b>${matchedDrv.experience_years} years</b> of tenure.</p>
             <ul>
               <li><b>Execution:</b> <b>${matchedDrv.otd_pct}% OTD</b> across <b>${matchedDrv.total_orders} orders</b> (Avg CSAT: <b>${matchedDrv.avg_csat} ★</b>).</li>
               <li><b>Internal Rating:</b> <b>${matchedDrv.performance_rating}.0 / 5.0 ★</b> ${matchedDrv.performance_rating <= 2 ? '— flagged for supervisor coaching.' : '— solid operational standing.'}</li>
             </ul>`,
      chart: maybeChart({
        type: 'bar',
        title: `${matchedDrv.drivername} vs Network Avg OTD %`,
        labels: [matchedDrv.drivername, 'Network Avg'],
        values: [matchedDrv.otd_pct, 79.6],
        unit: '%'
      })
    };
  }

  // 4. Specific Texas Hub Lookup
  const hubKeywords = ['dallas', 'houston', 'austin', 'san antonio', 'fort worth', 'el paso'];
  const matchedKey = hubKeywords.find((k) => text.includes(k));
  if (matchedKey && !text.includes('worst') && !text.includes('compare') && !text.includes('all')) {
    const h = hubs.find((x) => x.hubname.toLowerCase().includes(matchedKey));
    if (h) {
      const util = ((h.avg_daily_orders / h.hub_capacity) * 100).toFixed(1);
      return {
        title: `Hub Diagnostic: ${h.hubname}`,
        html: `<p><b>${h.hubname}</b> processed <b>${h.total_orders.toLocaleString()} orders</b> (${h.avg_daily_orders}/day) at <b>${h.otd_pct}% OTD</b> and <b>${h.delay_rate_pct}% delay rate</b>.</p>
               <ul>
                 <li><b>Capacity &amp; Speed:</b> ${util}% utilization of ${h.hub_capacity} rated units • Dock processing: <b>${h.avg_proc_hours}h</b> • Avg transit: <b>${h.avg_delivery_hours}h</b>.</li>
                 <li><b>Customer Score:</b> <b>${h.avg_csat} ★</b> CSAT.</li>
               </ul>`,
        chart: maybeChart({
          type: 'bar',
          title: `${h.hubname.replace(' Main Hub','').replace(' Hub','')} vs Network OTD %`,
          labels: [h.hubname.replace(' Main Hub','').replace(' Hub',''), 'Network Avg', 'Benchmark (El Paso)'],
          values: [h.otd_pct, 79.6, 81.2],
          unit: '%'
        })
      };
    }
  }

  // 5. Fleet / Breakdowns / Models
  if (text.includes('vehicle') || text.includes('fleet') || text.includes('breakdown') || text.includes('sprinter') || text.includes('freightliner') || text.includes('maintenance')) {
    const topVeh = [...vehs].sort((a, b) => b.breakdown - a.breakdown).slice(0, 7);
    const maintCnt = vehs.filter((v) => v.vehicle_status === 'Maintenance').length;
    return {
      title: 'Fleet Maintenance Risk & Reliability',
      html: `<p><b>${maintCnt} of ${vehs.length} vehicles</b> are offline in Maintenance (<b>73.3% availability</b>), while Vehicle Breakdown is our #1 network delay driver (<b>594 delays</b>).</p>
             <ul>
               <li><b>Immediate Pull Alert:</b> <b>${topVeh[0]?.vehicle_code}</b> (${topVeh[0]?.vehicle_model}) has <b>${topVeh[0]?.breakdown} breakdowns</b> yet remains <b>${topVeh[0]?.vehicle_status}</b> serving ${topVeh[0]?.total_orders} orders.</li>
               <li><b>Benchmark Model:</b> Mercedes Sprinter maintains <b>100% active availability</b> across 9 units.</li>
             </ul>`,
      chart: maybeChart({
        type: 'bar',
        title: 'Top 7 Vehicles by Cumulative Breakdowns',
        labels: topVeh.map((v) => `${v.vehicle_code} (${v.vehicle_status === 'Maintenance' ? 'Maint' : 'Active'})`),
        values: topVeh.map((v) => v.breakdown),
        unit: ' BD'
      }),
      followups: ['Tell me about FT-010', 'Which Texas hub has the worst bottleneck?']
    };
  }

  // 6. Drivers / Workforce Tiers
  if (text.includes('driver') || text.includes('contract') || text.includes('full-time') || text.includes('part-time') || text.includes('workforce')) {
    const tiersMap = {};
    drvs.forEach((d) => {
      if (!tiersMap[d.employment_type]) tiersMap[d.employment_type] = { otdSum: 0, cnt: 0 };
      tiersMap[d.employment_type].cnt += 1;
      tiersMap[d.employment_type].otdSum += d.otd_pct;
    });
    const labels = Object.keys(tiersMap);
    const otds = labels.map((k) => Number((tiersMap[k].otdSum / tiersMap[k].cnt).toFixed(1)));
    const topDrv = [...drvs].sort((a, b) => b.otd_pct - a.otd_pct)[0];
    return {
      title: 'Workforce Tier Efficiency & Driver Strategy',
      html: `<p><b>Contract drivers</b> lead the fleet in on-time execution, outperforming both Full-time (47 drivers) and Part-time (6 drivers).</p>
             <ul>
               <li><b>Top Performer:</b> <b>${topDrv?.drivername}</b> (${topDrv?.employment_type}) achieves <b>${topDrv?.otd_pct}% OTD</b> with a ${topDrv?.performance_rating}.0★ rating.</li>
               <li><b>Coaching Watchlist:</b> 4 drivers are rated ≤2★ (including Karen Smith at 1.0★ despite 81.5% OTD).</li>
             </ul>`,
      chart: maybeChart({ type: 'bar', title: 'Avg OTD % by Employment Tier', labels, values: otds, unit: '%' }),
      followups: ['Tell me about Karen Smith', 'Show the 24-month OTD % trend']
    };
  }

  // 7. Monthly Trend
  if (text.includes('trend') || text.includes('month') || text.includes('24') || text.includes('2023') || text.includes('2024')) {
    const best = [...monthly].sort((a, b) => b.otd_pct - a.otd_pct)[0];
    const worst = [...monthly].sort((a, b) => a.otd_pct - b.otd_pct)[0];
    return {
      title: '24-Month Network OTD % Trajectory',
      html: `<p>Monthly OTD % ranges between <b>${worst?.otd_pct}%</b> and <b>${best?.otd_pct}%</b> while volume stays steady around ~1,165 orders/month.</p>
             <ul>
               <li><b>Peak Month:</b> <b>${best?.month}</b> (${best?.otd_pct}% OTD).</li>
               <li><b>Weakest Month:</b> <b>${worst?.month}</b> (${worst?.otd_pct}% OTD, ${worst?.delayed_orders} delayed).</li>
             </ul>`,
      chart: maybeChart({ type: 'line', title: 'Monthly On-Time Delivery % (24M)', labels: monthly.map((m) => m.month), values: monthly.map((m) => m.otd_pct), unit: '%' }),
      followups: ['Which Texas hub has the worst bottleneck?', 'Show critical breakdown units']
    };
  }

  // 8. CSAT & Speed Tiers
  if (text.includes('csat') || text.includes('48') || text.includes('speed') || text.includes('tier') || text.includes('satisfaction')) {
    return {
      title: 'Delivery Speed Tier vs. Customer CSAT Cliff',
      html: `<p>Customer satisfaction stays strong at <b>4.29–4.32 ★</b> within 48 hours, but suffers a sharp <b>-0.35 drop to 3.94 ★</b> once deliveries exceed 48 hours.</p>`,
      chart: maybeChart({ type: 'bar', title: 'Average CSAT Score by Delivery Speed Tier', labels: tiers.map((t) => t.tier), values: tiers.map((t) => t.avg_csat), unit: ' ★' }),
      followups: ['Show top delay root causes', '3-Point CEO Plan to lift OTD > 85%']
    };
  }

  // 9. Delay Causes (keep hub + "and why" bottleneck questions on the hub strategy branch)
  if (text.includes('cause') || text.includes('reason') || (text.includes('why') && !text.includes('hub') && !text.includes('bottleneck'))) {
    const top5 = causes.slice(0, 6);
    return {
      title: 'Top Delay Root Causes',
      html: `<p>Total delays stand at <b>5,656 orders (20.4%)</b>, led by <b>Vehicle Breakdown (${top5[0]?.delayed_orders})</b>, <b>Road Construction (${top5[1]?.delayed_orders})</b>, and <b>Sorting Errors (${top5[2]?.delayed_orders})</b>.</p>`,
      chart: maybeChart({ type: 'bar', title: 'Top 6 Delay Drivers', labels: top5.map((c) => c.delay_reason), values: top5.map((c) => c.delayed_orders), unit: '' }),
      followups: ['Show critical breakdown units', 'Which Texas hub has the worst bottleneck?']
    };
  }

  // 10. Hub Bottlenecks / CEO Plan
  if (text.includes('hub') || text.includes('bottleneck') || text.includes('worst') || text.includes('best') || text.includes('plan') || text.includes('grow') || text.includes('otd') || text.includes('delay')) {
    const sortedHubs = [...hubs].sort((a, b) => a.otd_pct - b.otd_pct);
    const worstHub = sortedHubs[0];
    const bestHub = sortedHubs[sortedHubs.length - 1];
    return {
      title: 'Texas Hub Bottlenecks & Executive Strategy',
      html: `<p><b>${worstHub?.hubname}</b> has the worst bottleneck at <b>${worstHub?.otd_pct}% OTD</b> (<b>${worstHub?.delay_rate_pct}% delay rate</b> across ${worstHub?.total_orders.toLocaleString()} orders), compared to our top benchmark <b>${bestHub?.hubname}</b> at <b>${bestHub?.otd_pct}% OTD</b>.</p>
             <ul>
               <li><b>Capacity Note:</b> Physical hub utilization averages only <b>2.8%</b> across 1,380 rated units—no new warehouse buildout is needed.</li>
               <li><b>Action Plan:</b> Pull <b>FT-010 (28 BD)</b>, standardize future purchases on <b>Mercedes Sprinter</b>, and expand <b>Contract drivers (81.5% OTD)</b>.</li>
             </ul>`,
      chart: maybeChart({ type: 'bar', title: 'On-Time Delivery % Across 6 Texas Hubs', labels: sortedHubs.map((h) => h.hubname.replace(' Main Hub', '').replace(' Hub', '')), values: sortedHubs.map((h) => h.otd_pct), unit: '%' }),
      followups: ['Show critical breakdown units', 'Compare Contract vs Full-time driver OTD']
    };
  }

  return {
    title: 'Seam AI Analyst',
    html: `<p>I can answer questions on any Texas hub (<b>Dallas, Houston, Austin, El Paso</b>), vehicle unit (<b>FT-010, FT-002</b>), driver (<b>Karen Smith</b>), 24-month trends, or delay root causes—with or without charts!</p>`,
    chart: null,
    followups: ['Which Texas hub has the worst bottleneck?', 'Tell me about FT-010']
  };
}

function appendUserMessage(text) {
  const wrap = document.createElement('div');
  wrap.className = 'msg user';
  wrap.innerHTML = `<div class='msg-bubble'>${escapeHtml(text)}</div>`;
  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function appendAIMessage(res) {
  const wrap = document.createElement('div');
  wrap.className = 'msg ai';
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';

  let inner = `<h4>${escapeHtml(res.title || 'Seam AI')}</h4>${res.html || ''}`;
  if (res.chart && res.chart.labels?.length) {
    inner += `<div class='ai-chart-wrap'><canvas></canvas></div>`;
  }
  if (res.followups && res.followups.length) {
    inner += `<div class='follow-row'>${res.followups.map((f) => `<button class='follow-btn' type='button'>✦ ${escapeHtml(f)}</button>`).join('')}</div>`;
  }
  bubble.innerHTML = inner;
  wrap.appendChild(bubble);
  messagesEl.appendChild(wrap);

  bubble.querySelectorAll('.follow-btn').forEach((btn) => {
    btn.addEventListener('click', () => submitQuery(btn.textContent.replace('✦ ', '').trim()));
  });

  if (res.chart && res.chart.labels?.length && window.Chart) {
    const ctx = bubble.querySelector('canvas').getContext('2d');
    const isLine = res.chart.type === 'line';
    const isDark = document.documentElement.getAttribute('data-theme') === 'night';
    new window.Chart(ctx, {
      type: res.chart.type || 'bar',
      data: {
        labels: res.chart.labels,
        datasets: [{
          label: res.chart.title,
          data: res.chart.values,
          backgroundColor: isLine ? 'rgba(4,102,200,0.18)' : res.chart.values.map((_, i) => i === 0 ? '#001845' : '#0466c8'),
          borderColor: isDark ? '#38bdf8' : '#0466c8',
          borderWidth: isLine ? 2.5 : 0,
          borderRadius: isLine ? 0 : 7,
          fill: isLine,
          tension: 0.35
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 4, bottom: 4 } },
        plugins: {
          legend: { display: false },
          title: {
            display: true,
            text: res.chart.title,
            color: isDark ? '#f8fafc' : '#001233',
            padding: { top: 2, bottom: 12 },
            font: { size: 12.5, weight: 'bold' }
          },
          tooltip: {
            callbacks: { label: (c) => `${c.parsed.y ?? c.parsed}${res.chart.unit || ''}` }
          }
        },
        scales: res.chart.type === 'doughnut' ? {} : {
          x: { ticks: { color: isDark ? '#cbd5e1' : '#33415c', font: { size: 10 } }, grid: { display: false } },
          y: { grace: '10%', ticks: { color: isDark ? '#cbd5e1' : '#33415c', font: { size: 10 } }, grid: { color: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' } }
        }
      }
    });
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

initCopilot();