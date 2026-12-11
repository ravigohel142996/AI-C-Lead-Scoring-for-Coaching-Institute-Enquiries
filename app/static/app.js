'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fields = ['course','source','location','response_time_minutes','follow_ups','days_to_start','fee_details_requested'];
const numbers = fields.slice(3);
const labels = {course:'Course choice',source:'Enquiry source',location:'Location',response_time_minutes:'First-response time',follow_ups:'Follow-ups so far',days_to_start:'Intended start',fee_details_requested:'Fee interest'};
const presets = {
  hot: {course:'JEE',source:'Referral',location:'Local',response_time_minutes:15,follow_ups:1,days_to_start:7,fee_details_requested:1},
  warm: {course:'NEET',source:'Website',location:'Nearby',response_time_minutes:60,follow_ups:2,days_to_start:30,fee_details_requested:0},
  cold: {course:'IELTS',source:'Instagram',location:'Remote',response_time_minutes:1000,follow_ups:6,days_to_start:90,fee_details_requested:1}
};
let leads = [], filter = 'All', layout = 'cards', metrics = null, lastPayload = null, revision = 0;
let savedCounter = 0, draftBusy = false, toastTimer, tourStep = 0;

async function api(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(response.status === 422 ? 'Please check the enquiry fields and try again.' : 'The service is unavailable. Please try again.');
  return response.json();
}
const post = (url, data) => api(url, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
function notify(text) {
  clearTimeout(toastTimer); $('#toast').textContent = text; $('#toast').hidden = false;
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 3600);
}
function page(name) {
  $$('.page').forEach(el => { el.hidden = el.id !== `page-${name}`; });
  $$('.nav').forEach(el => { const active = el.dataset.page === name; el.classList.toggle('active', active); el.setAttribute('aria-current', active ? 'page' : 'false'); });
  $('#page-label').textContent = {queue:'Enquiry workspace',studio:'Scoring studio',insights:'Model insights'}[name];
  window.scrollTo({top:0,behavior:'smooth'});
}
$$('[data-page]').forEach(el => { el.onclick = () => page(el.dataset.page); });
$('#open-studio').onclick = () => page('studio');
$('#metric-card').onclick = () => page('insights');
$('#average-card').onclick = () => page('studio');
function setFilter(next) {
  filter = next;
  $$('.tab').forEach(el => { const active = el.dataset.filter === filter; el.classList.toggle('selected',active); el.setAttribute('aria-pressed',String(active)); });
  renderQueue();
}
$$('[data-filter]').forEach(el => { el.onclick = () => setFilter(el.dataset.filter); });
$$('[data-stat]').forEach(el => { el.onclick = () => { setFilter(el.dataset.stat); $('.queue-heading').scrollIntoView({behavior:'smooth',block:'start'}); }; });
$('#focus').onclick = () => { setFilter('High'); $('.queue-heading').scrollIntoView({behavior:'smooth',block:'start'}); };
$('#search').oninput = renderQueue;
$('#sort').onchange = renderQueue;
$('#reset-filters').onclick = () => { $('#search').value = ''; $('#sort').value = 'score'; setFilter('All'); };
function setLayout(next) {
  layout = next;
  ['cards','list'].forEach(name => { const el = $(`#${name}-view`); el.classList.toggle('selected',name === layout); el.setAttribute('aria-pressed',String(name === layout)); });
  renderQueue();
}
$('#cards-view').onclick = () => setLayout('cards');
$('#list-view').onclick = () => setLayout('list');
const courseIcon = x => ({JEE:'∑',NEET:'♧',Foundation:'◇',IELTS:'Aa'}[x] || '◇');
function renderStats() {
  const high = leads.filter(x => x.priority === 'High').length;
  $('#total').textContent = leads.length;
  $('#high').textContent = high;
  $('#average').textContent = leads.length ? (leads.reduce((s,x) => s+x.score,0)/leads.length).toFixed(1) : '—';
  $('#count').textContent = leads.length; $('#nav-count').textContent = leads.length; $('#all-tab').textContent = leads.length;
  $('#focus-count').textContent = high;
}
function renderQueue() {
  const q = $('#search').value.trim().toLowerCase();
  const rows = leads.filter(x => (filter === 'All' || x.priority === filter) && [x.id,x.course,x.source,x.location].some(v => v.toLowerCase().includes(q)));
  const sort = $('#sort').value;
  rows.sort((a,b) => sort === 'score' ? b.score-a.score : sort === 'response' ? a.response_time_minutes-b.response_time_minutes : a.days_to_start-b.days_to_start);
  $('#queue').className = layout === 'cards' ? 'card-grid' : 'list-layout';
  $('#notice').textContent = '';
  $('#queue').innerHTML = rows.length ? rows.map((x,i) => `<article class="lead-card ${esc(x.priority)}" style="animation-delay:${Math.min(i,8)*22}ms">
    <div class="lead-body"><div class="lead-top"><div class="lead-identity"><span class="course-icon ${esc(x.course)}">${courseIcon(x.course)}</span><div><b>${esc(x.course)} enquiry</b><small>${esc(x.id)}</small></div></div><span class="priority ${esc(x.priority)}">${esc(x.priority)}</span></div>
    <div class="lead-score-row"><div><div class="score-number">${x.score.toFixed(1)}<small>/100</small></div><div class="score-caption">Estimated joining likelihood</div></div><div class="source-caption">${esc(x.source)}<br><span class="muted">${esc(x.location)}</span></div></div>
    <div class="score-track"><span style="width:${x.score}%"></span></div><div class="lead-meta"><span>◷ ${x.response_time_minutes} min response</span><span>↻ ${x.follow_ups} follow-ups</span></div>
    <div class="lead-action"><span class="action-icon">${x.suggested_next_action === 'call today' ? '↗' : '→'}</span><div><small>Suggested next step</small><b>${esc(x.suggested_next_action)}</b></div></div></div>
    <div class="lead-bottom"><span>${x.days_to_start === 0 ? 'Starting now' : `Starts in ${x.days_to_start} days`}</span><button class="text-button" data-detail="${esc(x.id)}" aria-label="View reasons for ${esc(x.id)}">View reasons <span>& next step</span> ↗</button></div></article>`).join('') : '<div class="no-results"><span>⌕</span><h2>A little too quiet here.</h2><p>No enquiries match your filters. Try another search or reset the filters.</p></div>';
  $('#showing').textContent = `Showing ${rows.length} of ${leads.length} enquiries · ${sort === 'score' ? 'Highest score first' : sort === 'response' ? 'Fastest response first' : 'Soonest intended start first'}`;
}
function resultHTML(result, payload, allowSave) {
  const max = Math.max(...result.reasons.map(r => Math.abs(r.log_odds_contribution)), .01);
  return `<article class="score-result"><div class="result-head"><span class="eyebrow">${esc(payload.course)} · SCORE BREAKDOWN</span><span class="priority ${esc(result.priority)}">${esc(result.priority)} priority</span></div>
    <div class="result-score"><div class="score-ring" style="--score:${result.score};--ring:${result.priority === 'High' ? '#8fae6c' : result.priority === 'Medium' ? '#c9b176' : '#b6c2aa'}"><div class="ring-inner"><strong>${result.score.toFixed(1)}</strong><small>OUT OF 100</small></div></div><p>Estimated joining likelihood, based on synthetic patterns.</p></div>
    <div class="result-section"><h3>Why this score? Three signals that stand out.</h3>${result.reasons.map(r => {
      const up = r.direction === 'increases';
      const val = r.feature === 'fee_details_requested' ? (r.value ? 'Requested' : 'Not requested') : `${r.value}${r.feature === 'response_time_minutes' ? ' minutes' : r.feature === 'days_to_start' ? ' days away' : ''}`;
      return `<div class="driver"><span class="driver-arrow ${up ? '' : 'down'}">${up ? '↗' : '↘'}</span><div><b>${esc(labels[r.feature] || r.feature)} · ${esc(val)}</b><p>${up ? 'Raises' : 'Lowers'} the model’s estimated likelihood.</p><div class="driver-bar ${up ? '' : 'negative'}"><span style="width:${Math.max(3,Math.abs(r.log_odds_contribution)/max*100)}%"></span></div></div></div>`;
    }).join('')}<p class="fine-print">Relative model contributions, not causal effects. Bar lengths compare the three displayed drivers.</p></div>
    <div class="result-section"><div class="action-box"><span>→</span><div><small>YOUR SUGGESTED NEXT STEP</small><b>${esc(result.suggested_next_action)}</b></div></div>
    <div class="result-controls">${allowSave ? '<button class="button primary" data-save>Add to demo queue ＋</button>' : ''}<button class="button secondary" data-draft>✧ Draft a follow-up</button></div><div class="draft-area" aria-live="polite"></div><p class="fine-print">Drafting may use a paid Arena request if configured. Otherwise a local template is used. Nothing is sent automatically.</p></div></article>`;
}
function bindResult(root, payload, result, allowSave) {
  const captured = {...payload};
  const saveButton = $('[data-save]',root);
  if (saveButton && allowSave) saveButton.onclick = () => {
    const id = `DEMO-${String(++savedCounter).padStart(3,'0')}`;
    leads.push({id,...captured,...result}); renderStats(); renderQueue();
    saveButton.disabled = true; saveButton.textContent = '✓ Added to demo queue';
    notify(`${id} added. Demo queue resets on refresh.`);
  };
  const button = $('[data-draft]',root);
  button.onclick = async () => {
    if (draftBusy) { notify('A draft is already being prepared.'); return; }
    draftBusy = true; button.disabled = true; button.textContent = 'Preparing draft…';
    const target = $('.draft-area',root);
    target.textContent = '';
    try {
      const data = await post('/api/draft',captured);
      target.innerHTML = '<div class="draft-text"></div><p class="draft-caption"></p><button class="text-button" data-copy>Copy draft ↗</button>';
      $('.draft-text',target).textContent = data.message;
      $('.draft-caption',target).textContent = `${data.provider === 'arena' ? 'Arena-generated' : data.status === 'unavailable' ? 'Local template · Arena unavailable' : 'Local template · Arena not configured'} · Review before use. Nothing has been sent.`;
      $('[data-copy]',target).onclick = async () => {
        try { await navigator.clipboard.writeText(data.message); notify('Draft copied. Review before sending.'); }
        catch { notify('Clipboard unavailable. Select and copy the draft text.'); }
      };
    } catch (err) { target.textContent = err.message; }
    finally { button.disabled = false; button.textContent = '✧ Draft a follow-up'; draftBusy = false; }
  };
}
$('#queue').onclick = e => {
  const button = e.target.closest('[data-detail]'); if (!button) return;
  const row = leads.find(x => x.id === button.dataset.detail); if (!row) return;
  const payload = Object.fromEntries(fields.map(key => [key,row[key]]));
  $('#detail-content').innerHTML = `<div class="detail-title"><div class="eyebrow">ENQUIRY DETAILS</div><h2 style="margin-top:9px">${esc(row.id)} · ${esc(row.course)}</h2><p>${esc(row.source)} / ${esc(row.location)} · Starts in ${row.days_to_start} days</p></div>${resultHTML(row,payload,false)}`;
  bindResult($('#detail-content'),payload,row,false); $('#detail').showModal();
};
$$('.close').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
function readForm() {
  const data = Object.fromEntries(new FormData($('#form')));
  numbers.forEach(key => { data[key] = Number(data[key]); }); return data;
}
function invalidateResult() {
  revision++;
  if (!lastPayload) return;
  lastPayload = null; $('#result').innerHTML = ''; $('#result-empty').hidden = false;
  $('#result-empty p').textContent = 'Inputs changed. Generate a new score to see the updated result.';
}
$('#form').addEventListener('input', () => { $$('.presets button').forEach(b => b.classList.remove('selected')); invalidateResult(); });
$$('[data-preset]').forEach(button => {
  button.onclick = () => {
    const payload = presets[button.dataset.preset];
    fields.forEach(key => { $('#form').elements.namedItem(key).value = payload[key]; });
    $$('[data-preset]').forEach(b => b.classList.toggle('selected',b === button));
    invalidateResult(); notify('Scenario loaded. Generate a score to explore it.');
  };
});
$('#form').onsubmit = async e => {
  e.preventDefault(); if (!$('#form').reportValidity()) return;
  const payload = readForm(), version = ++revision;
  const button = $('#calculate'); button.disabled = true; button.textContent = 'Calculating…';
  $('#result-empty').hidden = true; $('#result').innerHTML = '<div class="loading-state">✧ Connecting the signals…</div>';
  try {
    const result = await post('/api/score',payload);
    if (version !== revision) { $('#result').innerHTML = ''; $('#result-empty').hidden = false; return; }
    lastPayload = {...payload}; $('#result').innerHTML = resultHTML(result,payload,true);
    bindResult($('#result'),payload,result,true);
    if (window.innerWidth < 901) $('#result').scrollIntoView({behavior:'smooth',block:'start'});
  } catch (err) {
    if (version === revision) { $('#result').innerHTML = '<div class="error-state" role="alert"></div>'; $('.error-state',$('#result')).textContent = err.message; }
  } finally { button.disabled = false; button.textContent = 'Generate score →'; }
};
function renderInsights(m) {
  const items = [
    ['Accuracy',m.accuracy,'Correct predictions across all holdout examples.'],
    ['Precision',m.precision,'Of predicted joiners, the share who joined.'],
    ['Recall',m.recall,'Of actual joiners, the share identified.'],
    ['Baseline accuracy',m.majority_baseline_accuracy,'Always predicting the majority outcome.']
  ];
  $('#accuracy').textContent = `${(m.accuracy*100).toFixed(1)}%`;
  $('#insight-metrics').innerHTML = items.map(([label,value,caption]) => `<div class="insight-metric"><span>${label}</span><strong>${(value*100).toFixed(1)}%</strong><p>${caption}</p></div>`).join('');
}
const tourSteps = [
  {title:'One queue. A more focused day.',text:'Start with the highest estimated joining likelihood. Filter by priority, switch between cards and a compact list, or search by course and source. Every enquiry here is fictional.',cards:[['60','Demo enquiries'],['High','Call-ready filter'],['0–100','Lead score']]},
  {title:'A score you can actually inspect.',text:'Open “View reasons” on any card. You’ll see the three strongest model drivers and a concrete next step. These are statistical associations—not judgments about a student’s merit.',cards:[['01','Estimated likelihood'],['02','Three model drivers'],['03','One next action']]},
  {title:'Try a scenario. See what changes.',text:'In the scoring studio, choose “Ready to join” or “Needs nurturing”, then generate a score. Change the inputs and score again. Add your example to the temporary demo queue or draft a follow-up for human review.',cards:[['Input','A fictional enquiry'],['Score','Local trained model'],['Act','Human-reviewed draft']]},
  {title:'Good demos are honest demos.',text:'Model insights shows accuracy, precision, recall and the baseline. All results come from synthetic holdout data. Local scoring has no external API charge; optional Arena drafts may cost money. You’re ready to explore.',cards:[['2,000','Synthetic records'],['600','Held-out examples'],['Human','Final decision']]}
];
function renderTour() {
  const step = tourSteps[tourStep];
  $('#tour-progress').textContent = `${tourStep+1} / ${tourSteps.length}`;
  $('#tour-content').innerHTML = `<div class="tour-illustration">${step.cards.map(([n,t]) => `<div class="mini-card"><span>✧</span><strong>${n}</strong><small>${t}</small></div>`).join('')}</div><h2>${step.title}</h2><p>${step.text}</p>`;
  $('#tour-dots').innerHTML = tourSteps.map((_,i) => `<i class="${i === tourStep ? 'active' : ''}"></i>`).join('');
  $('#tour-back').disabled = tourStep === 0;
  $('#tour-next').textContent = tourStep === tourSteps.length-1 ? 'Try the scoring studio →' : 'Next →';
}
function openTour() { tourStep = 0; renderTour(); $('#tour').showModal(); }
['#tour-start','#tour-sidebar','#help'].forEach(id => { $(id).onclick = openTour; });
$('#tour-back').onclick = () => { if (tourStep > 0) { tourStep--; renderTour(); } };
$('#tour-next').onclick = () => {
  if (tourStep < tourSteps.length-1) { tourStep++; renderTour(); }
  else { $('#tour').close(); page('studio'); $('[data-preset="hot"]').click(); }
};
async function load() {
  $('#notice').textContent = 'Loading your workspace…';
  try {
    const [rows,m] = await Promise.all([api('/api/enquiries'),api('/api/metrics')]);
    leads = rows; metrics = m; renderStats(); renderInsights(m); renderQueue();
  } catch (err) {
    $('#notice').innerHTML = '<div class="error-state"><p></p><button class="button secondary" id="retry">Retry loading ↻</button></div>';
    $('.error-state p').textContent = err.message; $('#retry').onclick = load;
  }
}
load();
