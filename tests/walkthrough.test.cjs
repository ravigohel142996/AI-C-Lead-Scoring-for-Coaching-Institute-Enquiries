const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const result = {score:89.9,priority:'High',suggested_next_action:'call today',reasons:[
  {feature:'source',value:'Referral',direction:'increases',log_odds_contribution:.8},
  {feature:'days_to_start',value:7,direction:'increases',log_odds_contribution:.4},
  {feature:'location',value:'Local',direction:'increases',log_odds_contribution:.2}
]};
async function boot(seen=false, scoreHandler=null) {
  const dom = new JSDOM(fs.readFileSync('app/static/index.html','utf8'),{url:'http://localhost',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window, calls=[];
  w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
  if(seen)w.localStorage.setItem('enquiryiq-onboarding-v1','seen');
  w.fetch=async(url, options)=>{
    calls.push(url);
    if (url === '/api/score' && scoreHandler) return scoreHandler(JSON.parse(options.body));
    const rows=[{id:'SYN-0001',course:'JEE',source:'Referral',location:'Local',response_time_minutes:15,follow_ups:1,days_to_start:7,fee_details_requested:1,...result}];
    const data=url==='/api/enquiries'?rows:url==='/api/metrics'?{accuracy:.715,precision:.642,recall:.479,majority_baseline_accuracy:.638}:result;
    return {ok:true,json:async()=>data};
  };
  w.eval(fs.readFileSync('app/static/app.js','utf8')+'\n'+fs.readFileSync('app/static/walkthrough.js','utf8')+'\n'+fs.readFileSync('app/static/compare.js','utf8'));
  await new Promise(r=>setTimeout(r,10));
  return {dom,w,calls,$:s=>w.document.querySelector(s)};
}
test('first-run welcome can be dismissed and replayed',async()=>{
  const {dom,$,w}=await boot();
  try{
    assert($('#tour').open);
    $('#welcome-skip').click();assert(!$('#tour').open);
    assert.equal(w.localStorage.getItem('enquiryiq-onboarding-v1'),'seen');
    $('#help').click();assert($('#tour').open);
  }finally{dom.window.close()}
});
test('seen welcome does not automatically open',async()=>{
  const {dom,$}=await boot(true);
  try{assert(!$('#tour').open);$('#tour-start').click();assert($('#tour').open)}finally{dom.window.close()}
});
test('eight-step walkthrough requires actions, shows details and never generates a paid draft',async()=>{
  const {dom,$,w,calls}=await boot();
  try{
    $('#welcome-start').click();assert(!$('#coach').hidden);
    assert($('#coach-progress').textContent.includes('1 OF 8'));
    $('#coach-next').click();assert($('#coach-next').disabled);
    $('[data-filter="High"]').click();assert(!$('#coach-next').disabled);
    $('#coach-next').click();assert($('#coach-next').disabled);
    $('[data-detail]').click();assert($('#detail').open);assert($('#detail').contains($('#coach')));
    $('#coach-next').click();assert(!$('#detail').open);assert(!$('#page-studio').hidden);
    assert($('#coach-next').disabled);$('[data-preset="hot"]').click();assert(!$('#coach-next').disabled);
    $('#coach-next').click();assert($('#coach-next').disabled);
    $('#form').dispatchEvent(new w.Event('submit',{cancelable:true}));
    await new Promise(r=>setTimeout(r,10));
    assert(!$('#coach-next').disabled);assert($('#result .score-result'));
    $('#coach-next').click();assert($('#coach-progress').textContent.includes('6 OF 8'));
    $('#coach-next').click();assert($('#coach-progress').textContent.includes('7 OF 8'));
    $('#coach-next').click();assert(!$('#page-insights').hidden);
    $('#coach-next').click();assert($('#coach').hidden);assert(!$('#page-queue').hidden);
    assert(!calls.includes('/api/draft'));assert.equal(w.document.querySelectorAll('.tour-highlight').length,0);
  }finally{dom.window.close()}
});
test('Back revisits steps and Escape exits with highlight cleanup',async()=>{
  const {dom,$,w}=await boot();
  try{
    $('#welcome-start').click();$('#coach-next').click();$('#coach-back').click();
    assert($('#coach-progress').textContent.includes('1 OF 8'));
    w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
    assert($('#coach').hidden);assert.equal(w.document.querySelectorAll('.tour-highlight').length,0);
  }finally{dom.window.close()}
});


test('comparison shows live score difference, drivers and differing input rows without paid calls',async()=>{
  const {dom,$,w,calls}=await boot(true,async payload=>({ok:true,json:async()=>({...result,score:payload.source==='Referral'?89.9:10.1,priority:payload.source==='Referral'?'High':'Low',suggested_next_action:payload.source==='Referral'?'call today':'follow up in 3 days'})}));
  try{
    $('[data-page="studio"]').click();
    $('#compare-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
    await new Promise(r=>setTimeout(r,10));
    assert.equal(w.document.querySelectorAll('.compare-card').length,2);
    assert($('.compare-summary').textContent.includes('79.8 points higher'));
    assert.equal(w.document.querySelectorAll('.compare-card li').length,6);
    assert(w.document.querySelectorAll('.input-different').length>0);
    assert.equal(calls.filter(x=>x==='/api/score').length,2);
    assert(!calls.includes('/api/draft'));
    assert(!$('#result .score-result')); // Separate from the editable enquiry form.
    $('#compare-b').value='warm';$('#compare-b').dispatchEvent(new w.Event('change'));
    assert.equal($('#compare-output').innerHTML,'');
  }finally{dom.window.close()}
});
test('identical comparison scenarios reuse one prediction and show a tie',async()=>{
  const {dom,$,w,calls}=await boot(true);
  try{
    $('#compare-b').value='hot';
    $('#compare-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
    await new Promise(r=>setTimeout(r,10));
    assert($('.compare-summary').textContent.includes('same displayed score'));
    assert.equal(calls.filter(x=>x==='/api/score').length,1);
    assert.equal(w.document.querySelectorAll('.input-different').length,0);
  }finally{dom.window.close()}
});
test('comparison failure clears partial results and allows retry',async()=>{
  const {dom,$,w}=await boot(true,async()=>({ok:false,status:503}));
  try{
    $('#compare-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
    await new Promise(r=>setTimeout(r,10));
    assert($('#compare-status').textContent.includes('retry'));
    assert.equal($('#compare-output').innerHTML,'');assert(!$('#compare-run').disabled);
  }finally{dom.window.close()}
});
test('selection changes suppress a stale comparison response',async()=>{
  let release;
  const pending=new Promise(resolve=>{release=resolve});
  const {dom,$,w}=await boot(true,async()=>{await pending;return {ok:true,json:async()=>result}});
  try{
    $('#compare-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
    $('#compare-a').value='warm';$('#compare-a').dispatchEvent(new w.Event('change'));
    release();await new Promise(r=>setTimeout(r,10));
    assert.equal($('#compare-output').innerHTML,'');
    assert($('#compare-status').textContent.includes('Selection changed'));
    assert(!$('#compare-run').disabled);
  }finally{dom.window.close()}
});
