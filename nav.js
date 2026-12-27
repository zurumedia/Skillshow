/* Phone Back button: go to the previous screen, close pop-ups, leave the app from Home without nagging */
(function () {
  let stack = [], last = null, restoring = false, armed = false;
  const screen = () => ({ tab, id: tab === 'chat' ? chat : (tab === 'user' && typeof uinfo !== 'undefined' && uinfo && uinfo.p ? uinfo.p.id : null) });
  const same = (a, b) => a && b && a.tab === b.tab && (!a.id || !b.id || a.id === b.id);
  function arm() {
    if (armed) return;
    try { history.pushState({ ssNav: 1 }, '', location.href); armed = true; } catch (e) {}
  }
  const original = window.draw;
  window.draw = function () {
    const out = original.apply(this, arguments);
    if (step !== 'app') { stack = []; last = null; return out; }
    const now = screen();
    if (!last) { last = now; return out; }
    if (same(last, now)) { last = now; return out; }
    if (!restoring) {
      if (same(stack[stack.length - 1], now)) stack.pop();
      else if (now.tab === 'home') stack = [];
      else stack.push(last);
      scrollTo(0, 0);
    }
    last = now;
    if (stack.length) arm();
    return out;
  };
  addEventListener('popstate', e => {
    if (e.state && e.state.ssNav) return; /* a photo viewer closed on top of us */
    if (!armed) return;
    armed = false;
    if (document.querySelector('.sh') && typeof closeNew === 'function') { closeNew(); if (stack.length) arm(); return; }
    const prev = stack.pop();
    if (!prev) { if (tab === 'home') history.back(); else { tab = 'home'; draw(); } return; }
    restoring = true;
    try {
      if (prev.tab === 'chat' && prev.id) openChat(prev.id);
      else if (prev.tab === 'user' && prev.id) openUser(prev.id);
      else { tab = prev.tab; draw(); }
      last = screen();
    } finally { restoring = false; }
    scrollTo(0, 0);
    if (stack.length) arm();
  });
  new MutationObserver(() => { if (document.querySelector('.sh')) arm(); }).observe(document.body, { childList: true, subtree: true });
  if (step === 'app') last = screen();
})();
