// Pilot landing-page handoff. The existing exam module, banks and student records
// remain untouched: this invokes the same visible controls as a normal visitor.
(() => {
  const allowed = new Set(['5-4','6-4','7-2','7-5']);
  const url = new URL(location.href);
  const key = url.searchParams.get('fenup-senaryo');
  if (!allowed.has(key) || (url.hash && url.hash !== '#scene-home')) return;
  const [grade, scenario] = key.split('-');
  const get = id => document.getElementById(id);
  const scope = () => get('exam-view-scope');
  const visible = el => !!el && !el.classList.contains('is-hidden') && el.getClientRects().length > 0;
  let cancelled = false;
  let timer = null;
  const status = (message) => {
    const el=get('fenup-module-status');
    if(el){el.textContent=message;el.hidden=!message;}
  };
  const waiting = 'Senaryon hazırlanıyor…';
  const failed = () => status(grade+'. sınıf 1. dönem 2. yazılı '+scenario+'. senaryo otomatik açılamadı. Yazılıya Hazırlık bölümünden seçebilirsin.');
  const cancelOnInput = event => {
    if (event.isTrusted && event.target?.closest?.('#scene-yazili, #scene-home, .top-header')) {cancelled = true; const el=get('fenup-module-status');if(el?.textContent===waiting)status('');}
  };
  const stop = () => {
    document.removeEventListener('pointerdown', cancelOnInput, true);
    document.removeEventListener('keydown', cancelOnInput, true);
    if (timer) clearTimeout(timer);
  };
  const waitFor = (predicate, timeout = 18000) => new Promise(resolve => {
    const start = Date.now();
    const tick = () => {
      if (cancelled || Date.now() - start >= timeout) return resolve(false);
      if (predicate()) return resolve(true);
      setTimeout(tick, 80);
    };
    tick();
  });
  const ready = () => visible(scope()) && scope().getAttribute('aria-busy') === 'false' &&
    ['exam-select-grade','exam-select-period','exam-select-scenario','btn-scope-continue'].every(id => get(id) && !get(id).disabled && typeof get(id).onchange === 'function' || id === 'btn-scope-continue' && get(id) && !get(id).disabled && typeof get(id).onclick === 'function');
  const choose = (id, value) => {
    const select = get(id);
    if (!select || select.disabled || ![...select.options].some(o => o.value === value)) return false;
    if (select.value !== value) {
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  };
  async function launch() {
    // Consume only this one opt-in parameter. Reload and browser history retain
    // the normal exam scope contract and never launch a new attempt.
    url.searchParams.delete('fenup-senaryo');
    history.replaceState(history.state, '', url.pathname + url.search + location.hash);
    document.addEventListener('pointerdown', cancelOnInput, true);
    document.addEventListener('keydown', cancelOnInput, true);
    try {
      status(waiting);
      // Shell readiness alone is not sufficient. Delayed Firebase member restore
      // calls returnToHome and clears the exam scope. Wait for that first.
      if (!await waitFor(() => window.FenUpShellReady && window.FenUpInitialAccountSettled === true, 18000)) {if(!cancelled)failed();return;}
      if (!await waitFor(() => visible(get('scene-home')) && get('btn-yazili-modulu')?.onclick)) {if(!cancelled)failed();return;}
      if (cancelled) return;
      get('btn-yazili-modulu').click();
      if (!await waitFor(ready) || !choose('exam-select-grade', grade)) {if(!cancelled)failed();return;}
      if (!await waitFor(() => ready() && get('exam-select-grade').value === grade)) {if(!cancelled)failed();return;}
      if (!choose('exam-select-period','1-2') || !choose('exam-select-scenario',scenario)) {if(!cancelled)failed();return;}
      if (!ready() || cancelled || get('exam-select-grade').value !== grade || get('exam-select-period').value !== '1-2' || get('exam-select-scenario').value !== scenario) {if(!cancelled)failed();return;}
      get('btn-scope-continue').click();
      if(!await waitFor(()=>window.FenUpExam?.getState()?.currentStep==='choice'&&window.FenUpExam?.getActiveGrade()===grade&&Number(window.FenUpExam?.getActiveScenario()?.scenario)===Number(scenario))) {if(!cancelled)failed();return;}
      status('');
    } finally { stop(); }
  }
  // Start once the shell binds its controls; no images, analytics, or audio needed.
  if (window.FenUpShellReady) timer=setTimeout(launch,0);
  else document.addEventListener('fenup-shell-ready',()=>{timer=setTimeout(launch,0);},{once:true});
})();
