/* Comparisons use the existing score API only, with immutable scenario snapshots. */
(() => {
  const names = {hot:'Ready to join',warm:'Exploring options',cold:'Needs nurturing'};
  const status = $('#compare-status'), output = $('#compare-output'), button = $('#compare-run');
  let version = 0;
  $('#jump-compare').onclick = () => {
    $('.comparison').scrollIntoView({behavior:'smooth',block:'start'});
    $('#compare-a').focus({preventScroll:true});
  };
  function clear() {
    version++;
    output.innerHTML = '';
    status.textContent = 'Selection changed. Compare again to see updated results.';
    button.disabled = false; button.textContent = 'Compare scenarios ↔';
  }
  $('#compare-a').onchange = clear;
  $('#compare-b').onchange = clear;
  function value(key, x) {
    if (key === 'fee_details_requested') return x ? 'Yes' : 'No';
    return `${x}${key === 'response_time_minutes' ? ' min' : key === 'days_to_start' ? ' days' : ''}`;
  }
  function card(name, letter, result) {
    return `<article class="compare-card"><div class="compare-card-head"><span class="comparison-letter">${letter}</span><h3>${esc(name)}</h3><span class="priority ${esc(result.priority)}">${esc(result.priority)}</span></div><div class="compare-score"><strong>${result.score.toFixed(1)}</strong><span>/ 100</span></div><p class="compare-score-label">Estimated joining likelihood</p><div class="score-track"><span style="width:${result.score}%"></span></div><h4>Top three model drivers</h4><ul>${result.reasons.map(r => `<li><span class="driver-arrow ${r.direction === 'increases' ? '' : 'down'}">${r.direction === 'increases' ? '↗' : '↘'}</span><div><b>${esc(labels[r.feature] || r.feature)}</b><small>${esc(value(r.feature,r.value))} · ${r.direction === 'increases' ? 'Raises' : 'Lowers'} the score</small></div></li>`).join('')}</ul><div class="action-box"><span>→</span><div><small>SUGGESTED NEXT STEP</small><b>${esc(result.suggested_next_action)}</b></div></div></article>`;
  }
  $('#compare-form').onsubmit = async e => {
    e.preventDefault();
    const requestVersion = ++version;
    const aKey = $('#compare-a').value, bKey = $('#compare-b').value;
    const a = {...presets[aKey]}, b = {...presets[bKey]};
    output.innerHTML = ''; status.textContent = 'Scoring both scenarios…';
    button.disabled = true; button.textContent = 'Comparing…';
    try {
      // Reuse the response for identical selections to avoid a redundant request.
      const [ra,rb] = await Promise.all([post('/api/score',a), aKey === bKey ? Promise.resolve(null) : post('/api/score',b)]);
      if (requestVersion !== version) return;
      const right = rb || ra;
      const delta = Math.abs(ra.score-right.score);
      const summary = delta < .05 ? 'Both scenarios have the same displayed score.' : `Scenario ${ra.score > right.score ? 'A' : 'B'} scores ${delta.toFixed(1)} points higher.`;
      output.innerHTML = `<div class="compare-summary"><span>↔</span><div><b>${esc(summary)}</b><p>${aKey === bKey ? 'You selected the same scenario on both sides.' : 'Different inputs can change the prediction. This is not proof that changing a feature causes someone to join.'}</p></div></div><div class="compare-cards">${card(names[aKey],'A',ra)}${card(names[bKey],'B',right)}</div><details class="compare-inputs" open><summary>Compare the underlying inputs</summary><div class="comparison-table"><table><thead><tr><th>Input</th><th>A · ${esc(names[aKey])}</th><th>B · ${esc(names[bKey])}</th></tr></thead><tbody>${fields.map(key => `<tr class="${a[key] !== b[key] ? 'input-different' : ''}"><th scope="row">${esc(labels[key])}${a[key] !== b[key] ? '<small>Different</small>' : ''}</th><td>${esc(value(key,a[key]))}</td><td>${esc(value(key,b[key]))}</td></tr>`).join('')}</tbody></table></div></details><p class="fine-print">Scores reflect synthetic training assumptions, not real-world guarantees or student merit. Human review is required. Comparison does not save enquiries or generate messages.</p>`;
      status.textContent = 'Comparison ready. Review the scores, reasons and highlighted input differences below.';
    } catch (_) {
      if (requestVersion !== version) return;
      output.innerHTML = '';
      status.textContent = 'Could not score both scenarios. Check the server and select Compare scenarios to retry.';
    } finally {
      if (requestVersion === version) { button.disabled = false; button.textContent = 'Compare scenarios ↔'; }
    }
  };
})();
