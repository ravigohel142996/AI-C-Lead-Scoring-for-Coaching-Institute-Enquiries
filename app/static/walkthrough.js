/* Guided onboarding: only local demo actions, never automatic paid requests. */
(() => {
  const coach = $('#coach');
  const steps = [
    {title:'01 · Start with your queue', copy:'These cards are fictional enquiries, ranked by estimated joining likelihood. Each one shows a score, priority and suggested action.', target:'.stats', page:'queue', task:'Look at the summary cards, then select Next.'},
    {title:'02 · Find the call-ready leads', copy:'Click High in the priority filters. This narrows your queue to enquiries the model estimates at 65 or above.', target:'[data-filter="High"]', page:'queue', event:'click', match:'[data-filter="High"]', task:'Click the highlighted High filter.'},
    {title:'03 · See why a lead stands out', copy:'Click View reasons on a card. The detail panel shows the three strongest model signals and the suggested next action—not just a number.', target:'[data-detail]', page:'queue', event:'click', match:'[data-detail]', task:'Click View reasons on any enquiry.'},
    {title:'04 · Load your first scenario', copy:'You are now in Scoring studio. Click Ready to join to fill the form with a fictional referral enquiry. You can edit these fields later.', target:'[data-preset="hot"]', page:'studio', event:'click', match:'[data-preset="hot"]', task:'Click the highlighted Ready to join card.'},
    {title:'05 · Generate an explainable score', copy:'Review the populated form, then click Generate score. This calls the trained local model; no external AI call or API key is needed.', target:'#calculate', page:'studio', event:'enquiry-scored', task:'Click Generate score and wait for the result.'},
    {title:'06 · Read the result, then act', copy:'The ring shows estimated joining likelihood. Three drivers explain the score, and the green action box gives a next step. Add to demo queue is optional; additions reset on refresh.', target:'#result .score-result', page:'studio', task:'Review the score, three drivers and suggested action.'},
    {title:'07 · Draft a follow-up—only if you want', copy:'Draft a follow-up creates text for human review; it never sends a message. Without Arena credentials you get a local template. If configured, clicking it may incur API charges. This step is optional.', target:'#result [data-draft]', page:'studio', task:'No click required. Select Next to continue without an API request.'},
    {title:'08 · Check the evidence', copy:'Model insights shows the data split, accuracy, precision, recall and baseline. These are synthetic-data results, not real admissions guarantees. You’re ready to explore the workspace independently.', target:'#insight-metrics', page:'insights', task:'Review the evidence. Finish returns you to the enquiry queue.'}
  ];
  let current = 0, active = false, completed = false, previousFocus = null;
  function rememberWelcome() { try { localStorage.setItem('enquiryiq-onboarding-v1','seen'); } catch (_) { /* Storage may be unavailable. */ } }
  function clearHighlight() { $$('.tour-highlight').forEach(el => el.classList.remove('tour-highlight')); }
  function markComplete() {
    if (!active) return;
    completed = true;
    $('#coach-task').textContent = '✓ Done. Select Next to continue.';
    $('#coach-task').className = 'done'; $('#coach-next').disabled = false;
  }
  function placeCoach() {
    // Native dialogs use the browser top layer; keep guidance inside the detail dialog.
    if ($('#detail').open) {
      $('#detail').append(coach); coach.classList.add('in-dialog');
      coach.scrollIntoView({behavior:'smooth',block:'end'});
    } else { document.body.append(coach); coach.classList.remove('in-dialog'); }
  }
  function render() {
    clearHighlight();
    if ($('#detail').open) $('#detail').close();
    placeCoach();
    const step = steps[current]; page(step.page);
    if (current === 2) { $('#search').value = ''; setFilter('High'); }
    completed = !step.event;
    $('#coach-progress').textContent = `GETTING STARTED · ${current+1} OF ${steps.length}`;
    $('#coach-fill').style.width = `${(current+1)/steps.length*100}%`;
    $('#coach-title').textContent = step.title;
    $('#coach-copy').textContent = step.copy;
    $('#coach-task').textContent = step.task; $('#coach-task').className = '';
    $('#coach-back').disabled = current === 0;
    $('#coach-next').disabled = !completed;
    $('#coach-next').textContent = current === steps.length-1 ? 'Finish walkthrough ✓' : 'Next →';
    const target = $(step.target);
    if (target) { target.classList.add('tour-highlight'); target.scrollIntoView({behavior:'smooth',block:'center'}); }
    if ((current === 5 || current === 6) && !$('#result .score-result')) {
      $('#coach-copy').textContent = 'No score is visible yet. Select Back to return to Generate score, then calculate your example. You can also exit and replay the walkthrough anytime.';
    }
    $('#coach-title').focus({preventScroll:true});
  }
  function start() {
    previousFocus = document.activeElement; rememberWelcome(); $('#tour').close();
    active = true; current = 0; coach.hidden = false;
    document.body.classList.add('tour-active');
    $('#search').value = ''; $('#sort').value = 'score'; setFilter('All'); render();
  }
  function end(finished) {
    active = false; clearHighlight(); coach.hidden = true;
    document.body.append(coach); coach.classList.remove('in-dialog'); document.body.classList.remove('tour-active');
    if ($('#detail').open) $('#detail').close();
    if (finished) { page('queue'); setFilter('All'); notify('Walkthrough complete. You’re ready to explore!'); $('#tour-start').focus(); }
    else if (previousFocus && previousFocus.isConnected) previousFocus.focus();
  }
  function openWelcome() {
    if (active) end(false);
    if (!leads.length) { notify('Please wait for the workspace to load, then try Guided demo again.'); return; }
    rememberWelcome(); $('#tour').showModal();
  }
  ['#tour-start','#tour-sidebar','#help'].forEach(id => { $(id).onclick = openWelcome; });
  $('#welcome-start').onclick = start;
  $('#welcome-skip').onclick = () => { rememberWelcome(); $('#tour').close(); };
  $('#tour').addEventListener('close',rememberWelcome);
  $('#coach-exit').onclick = () => end(false);
  $('#coach-back').onclick = () => { if (current > 0) { current--; render(); } };
  $('#coach-next').onclick = () => {
    if (!completed) return;
    if (current === steps.length-1) end(true);
    else { current++; render(); }
  };
  document.addEventListener('click',event => {
    if (!active) return;
    const step = steps[current];
    if (step.event === 'click' && event.target.closest(step.match)) {
      markComplete();
      if (current === 2) placeCoach();
    }
  });
  window.addEventListener('enquiry-scored',() => {
    if (active && steps[current].event === 'enquiry-scored') markComplete();
  });
  $('#detail').addEventListener('close',() => { if (active) placeCoach(); });
  document.addEventListener('keydown',event => { if (active && event.key === 'Escape') { event.preventDefault(); end(false); } });
  window.addEventListener('workspace-ready',() => {
    let seen = false;
    try { seen = localStorage.getItem('enquiryiq-onboarding-v1') === 'seen'; } catch (_) { /* Show welcome when storage is unavailable. */ }
    if (!seen && !active && !$('#tour').open) $('#tour').showModal();
  });
})();
