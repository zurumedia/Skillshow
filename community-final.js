/* WhatsApp-style polls, live votes, tappable mentions, mentions in Messages, calmer header, search and mute */
(function () {
  const G = '#C8963E', N = '#0A1423', S = '#14233A', M = '#A9B6C9';
  let votes = [], channel = null;
  const calm = `radial-gradient(circle at 85% 0%,#5A3550 0%,transparent 45%),${S}`;
  const who = id => gcP(id);

  async function loadVotes() {
    const ids = GC.msgs.filter(m => m.extra).map(m => m.id);
    if (!ids.length) return;
    const { data } = await sb.from('community_votes').select('message_id,user_id,choice').in('message_id', ids);
    votes = data || []; gcDraw(true);
  }
  window.cmExtra = function (m) {
    if (m.audio_url) return `<button onclick="event.stopPropagation();cmPlay(this,'${esc(m.audio_url)}')" style="min-height:44px;padding:0 18px;border:0;border-radius:22px;background:${G};color:${N};font-weight:700">▶ Voice note</button>`;
    const x = m.extra; if (!x) return '';
    const all = votes.filter(v => v.message_id == m.id);
    const mine = i => all.some(v => v.choice === i && v.user_id === me.id);
    if (x.type === 'event') return `<b>📅 ${esc(x.title)}</b><div style="font-size:12px;margin:4px 0 8px">${esc(new Date(x.when).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))} · ${all.length} going</div><button onclick="event.stopPropagation();cmVote(${m.id},0)" style="min-height:44px;padding:0 20px;border:0;border-radius:22px;background:${G};color:${N};font-weight:700">${mine(0) ? 'Going ✓' : 'RSVP'}</button>`;
    const counts = x.options.map((o, i) => all.filter(v => v.choice === i).length), top = Math.max(1, new Set(all.map(v => v.user_id)).size);
    return `<div style="min-width:230px;color:#F2F5FA;background:${S};border-radius:16px;padding:4px"><b style="font-size:17px">${esc(x.q)}</b><div style="font-size:12px;color:${M}">Select one or more</div>` + x.options.map((o, i) =>
      `<div onclick="event.stopPropagation();cmVote(${m.id},${i})" style="display:flex;gap:10px;margin-top:14px;cursor:pointer"><span role="checkbox" aria-checked="${mine(i)}" style="flex:none;width:24px;height:24px;border-radius:12px;border:2px solid ${mine(i) ? G : M};background:${mine(i) ? G : 'transparent'};color:${mine(i) ? N : 'transparent'};text-align:center;line-height:24px">✓</span><div style="flex:1"><div style="display:flex;gap:4px;align-items:center"><span style="flex:1">${esc(o)}</span>${all.filter(v => v.choice === i).slice(0, 3).map(v => `<span class="av" style="width:18px;height:18px;font-size:9px">${avt(who(v.user_id).avatar_url, who(v.user_id).full_name)}</span>`).join('')}<b>${counts[i]}</b></div><div style="height:8px;border-radius:4px;background:${N};margin-top:6px"><div style="width:${Math.round(counts[i] / top * 100)}%;height:8px;border-radius:4px;background:${G}"></div></div></div></div>`).join('')
      + `<button onclick="event.stopPropagation();cmViewVotes(${m.id})" style="width:100%;min-height:44px;margin-top:10px;border:0;background:none;color:${G};font-weight:700">View votes</button></div>`;
  };
  window.cmVote = async function (id, i) {
    const has = votes.some(v => v.message_id == id && v.user_id === me.id && v.choice === i);
    const { error } = has ? await sb.from('community_votes').delete().eq('message_id', id).eq('user_id', me.id).eq('choice', i)
      : await sb.from('community_votes').insert({ message_id: id, user_id: me.id, choice: i });
    if (error) toast('Could not save your vote');
    loadVotes();
  };
  window.cmViewVotes = function (id) {
    const m = GC.msgs.find(x => x.id == id);
    sheetOpen(`<h3>${esc(m.extra.q)}</h3><div style="max-height:60vh;overflow:auto">` + m.extra.options.map((o, i) => {
      const list = votes.filter(v => v.message_id == id && v.choice === i);
      return `<div class="h2s">${esc(o)} · ${list.length}</div>` + list.map(v => `<div class="lr"><div class="av">${avt(who(v.user_id).avatar_url, who(v.user_id).full_name)}</div><b>${esc(who(v.user_id).full_name)}</b></div>`).join('');
    }).join('') + '</div>');
  };

  /* mentions: blue-pink names open the profile */
  const draw0 = window.gcDraw;
  window.gcDraw = function (keep, force) {
    draw0(keep, force);
    document.querySelectorAll('#cmsgs .mb.me').forEach(el => el.childNodes.forEach(n => {
      if (n.nodeType !== 3 || !/@[a-z0-9._]+/i.test(n.textContent)) return;
      const s = document.createElement('span');
      s.innerHTML = esc(n.textContent).replace(/@[a-z0-9._]+/gi, '<b style="text-decoration:underline">$&</b>');
      n.replaceWith(s);
    }));
  };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#cmsgs .mb b');
    if (!b || !b.textContent.startsWith('@')) return;
    const name = b.textContent.slice(1).toLowerCase().replace(/\.+$/, '');
    const m = GC.members.find(x => (who(x.user_id).username || '') === name);
    if (m) { e.stopPropagation(); openUser(m.user_id); }
  }, true);

  /* mentions in the Messages inbox */
  let list = [], at = 0;
  function showMentions() {
    const box = document.getElementById('clistm'); if (!box) return;
    let el = document.getElementById('cm-mentions');
    if (!el) { el = document.createElement('div'); el.id = 'cm-mentions'; box.parentNode.insertBefore(el, box); }
    const html = list.map((n, i) => `<div onclick="cmGo(${i})" style="display:flex;gap:12px;align-items:center;margin:0 12px 8px;padding:12px;border-radius:22px;background:var(--so);border:1px solid ${n.seen ? 'var(--ln)' : G};cursor:pointer"><span style="width:52px;height:52px;flex:none;border-radius:18px;background:#2A3F63;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">@</span><div style="min-width:0"><b>${esc(n.community)}</b><small style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span style="color:var(--pr)">${esc(n.sender)} mentioned you:</span> ${esc(n.body)}</small></div></div>`).join('');
    if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
  }
  new MutationObserver(() => {
    if (!document.getElementById('clistm') || !me) return;
    if (Date.now() - at > 8000) { at = Date.now(); sb.rpc('cm_mentions').then(r => { list = r.data || []; showMentions(); }); }
    if (!document.getElementById('cm-mentions')) showMentions();
  }).observe(document.getElementById('app'), { childList: true, subtree: true });
  window.cmGo = async function (i) {
    const n = list[i]; n.seen = true; at = 0;
    sb.rpc('cm_seen', { p_msg: n.message_id }).then(() => {});
    openCommunity(n.community_id);
    let tries = 0;
    const wait = setInterval(() => {
      if (document.querySelector(`#cmsgs .mr[data-id="${n.message_id}"]`)) { clearInterval(wait); jumpTo(n.message_id); }
      else if (++tries > 30) clearInterval(wait);
    }, 300);
  };

  /* calmer header, search and mute */
  const head = window.gcHead;
  window.gcHead = function () {
    head();
    const top = document.querySelector('#chead > div');
    if (top) { top.style.background = calm; top.style.borderBottom = '2px solid ' + G; }
  };
  const info = window.gcMembersView;
  window.gcMembersView = function () {
    info();
    const f = $('#feed'), hero = f && f.firstElementChild; if (!hero) return;
    hero.style.background = calm; hero.style.borderBottom = '2px solid ' + G;
    if (gcMember()) hero.insertAdjacentHTML('afterend', '<div class="g-card"><b>Chat settings</b><button class="btn o" onclick="cmFindChat()">Search messages</button><button class="btn o" style="margin-top:8px" onclick="cmMute(true)">Mute unread count</button><button class="btn o" style="margin-top:8px" onclick="cmMute(false)">Unmute</button></div>');
  };
  window.cmMute = async on => {
    const { error } = await sb.rpc('cm_mute', { p_c: GC.c.id, p_on: on });
    toast(error ? 'Could not change it' : on ? 'Muted' : 'Unmuted');
  };
  window.cmFindChat = () => sheetOpen('<h3>Search messages</h3><input class="fi" placeholder="Type a word" oninput="cmHits(this.value)" style="margin:8px 0"><div id="cmhits" style="max-height:50vh;overflow:auto"></div>');
  window.cmHits = v => {
    const q = v.trim().toLowerCase(), box = $('#cmhits'); if (!box) return;
    box.innerHTML = q.length < 2 ? '' : GC.msgs.filter(m => (m.body || '').toLowerCase().includes(q)).slice(-30).reverse().map(m => `<div class="lr" onclick="closeNew();gcTab('chat');setTimeout(()=>jumpTo(${m.id}),300)"><div style="min-width:0"><b>${esc(who(m.sender_id).full_name)}</b><small style="display:block">${esc(m.body)}</small></div></div>`).join('') || '<p class="co">Nothing found.</p>';
  };
  /* muted groups show no unread bubble */
  const rpc = sb.rpc.bind(sb);
  sb.rpc = function (name, args) {
    if (name !== 'cm_home') return rpc(name, args);
    return Promise.all([rpc(name, args), sb.from('community_members').select('community_id').eq('user_id', me.id).eq('muted', true)]).then(([r, m]) => {
      const off = new Set((m.data || []).map(x => x.community_id));
      (r.data || []).forEach(x => { if (off.has(x.community_id)) x.unread = 0; });
      return r;
    });
  };

  const subscribe = window.gcSubscribe;
  window.gcSubscribe = function (id) {
    subscribe(id);
    if (channel) sb.removeChannel(channel);
    let t;
    channel = sb.channel('votes-' + id).on('postgres_changes', { event: '*', schema: 'public', table: 'community_votes' }, () => { clearTimeout(t); t = setTimeout(() => { if (GC.cid === id) loadVotes(); }, 300); }).subscribe();
    loadVotes();
  };
})();
