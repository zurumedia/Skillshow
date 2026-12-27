/* Report posts and comments, hide them for the reporter, admin review list */
(function () {
  const REASONS = ['Spam', 'Scam or fraud', 'Abuse or harassment', 'Nudity or sexual content', 'Violence', 'Something else'];
  const hidden = new Set();
  let loadedFor = null, admin = false, queued = false, list = [];

  async function load() {
    loadedFor = me.id; hidden.clear(); admin = false;
    const [r, a] = await Promise.all([sb.from('reports').select('target_type,target_id').eq('reporter_id', me.id), sb.rpc('is_app_admin')]);
    (r.data || []).forEach(x => hidden.add(x.target_type + ':' + x.target_id));
    admin = a.data === true;
    scan();
  }

  function scan() {
    queued = false;
    if (typeof me === 'undefined' || !me) return;
    if (loadedFor !== me.id) { load(); return; }
    document.querySelectorAll('#app .post[data-id]').forEach(el => {
      const id = el.dataset.id;
      if (hidden.has('post:' + id)) { el.style.display = 'none'; return; }
      const head = el.querySelector('.ph');
      if (!head || head.querySelector('.md-more')) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'md-more'; b.textContent = '⋯'; b.setAttribute('aria-label', 'Report post');
      b.style.cssText = 'background:none;border:0;color:inherit;font-size:22px;min-width:36px;min-height:36px;cursor:pointer';
      b.onclick = e => { e.stopPropagation(); ask('post', id); };
      head.appendChild(b);
    });
    document.querySelectorAll('.ss-comment[id^="ss-comment-"]').forEach(el => {
      const id = el.id.slice(11);
      if (hidden.has('comment:' + id)) { el.style.display = 'none'; return; }
      const acts = el.querySelector('.ss-comment-actions');
      if (!acts || acts.querySelector('.md-rep')) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'md-rep'; b.textContent = 'Report';
      b.style.cssText = 'background:none;border:0;color:var(--mu);font:inherit;cursor:pointer';
      b.onclick = () => ask('comment', id);
      acts.appendChild(b);
    });
    const out = document.querySelector('#app button[onclick="out()"]');
    if (admin && out && !document.getElementById('md-admin')) {
      const b = document.createElement('button');
      b.id = 'md-admin'; b.type = 'button'; b.className = 'btn o'; b.style.marginTop = '8px'; b.textContent = 'Review reports';
      b.onclick = review;
      out.parentNode.parentNode.insertBefore(b, out.parentNode.nextSibling);
    }
  }

  function ask(type, id) {
    sheetOpen('<h3>Report this ' + type + '</h3><p class="co">Why are you reporting it?</p>' +
      REASONS.map((r, i) => `<button type="button" class="btn o" style="margin-top:8px" onclick="mdSend('${type}','${Number(id)}',${i})">${r}</button>`).join(''));
  }
  window.mdSend = async function (type, id, i) {
    closeNew();
    const { error } = await sb.from('reports').insert({ reporter_id: me.id, target_type: type, target_id: id, reason: REASONS[i] });
    if (error) { toast('Could not send the report. Try again.'); return; }
    hidden.add(type + ':' + id); scan();
    toast('Thanks. We will review it.');
  };

  async function review() {
    const { data, error } = await sb.rpc('admin_reports');
    if (error) { toast(error.message); return; }
    list = data;
    sheetOpen('<h3>Reports (' + list.length + ')</h3><div style="max-height:65vh;overflow:auto">' + (list.map((r, i) =>
      `<div style="border-bottom:1px solid var(--ln);padding:10px 0"><b>${esc(r.target_type)}${r.author ? ' by @' + esc(r.author) : ''}</b><p class="co">${esc(r.reasons || '')} · ${r.reports} report(s)</p>` +
      `<p style="word-break:break-word">${esc(r.content || '')}</p>${r.media_url ? `<a href="${esc(r.media_url)}" target="_blank" rel="noopener" style="color:var(--pr)">View attached media</a>` : ''}` +
      `<div class="row" style="gap:8px;margin-top:8px">${r.target_type === 'post' || r.target_type === 'comment' ? `<button class="btn" onclick="mdResolve(${i},true)">Remove</button>` : ''}<button class="btn o" onclick="mdResolve(${i},false)">Dismiss</button></div></div>`
    ).join('') || '<p class="co">Nothing to review.</p>') + '</div>');
  }
  window.mdResolve = async function (i, remove) {
    const r = list[i];
    closeNew();
    const { error } = await sb.rpc('admin_resolve', { p_type: r.target_type, p_id: r.target_id, p_remove: remove });
    if (error) { toast(error.message); return; }
    if (remove && r.target_type === 'post' && typeof loadFeed === 'function') loadFeed();
    review();
  };

  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(scan); } }).observe(document.body, { childList: true, subtree: true });
})();
