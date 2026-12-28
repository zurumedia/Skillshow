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
  window.cmVotesFor = id => votes.filter(v => v.message_id == id);
  window.cmExtra = function (m) {
    if (m.audio_url) return `<button onclick="event.stopPropagation();cmPlay(this,'${esc(m.audio_url)}')" style="min-height:44px;padding:0 18px;border:0;border-radius:22px;background:${G};color:${N};font-weight:700">▶ Voice note</button>`;
    const x = m.extra; if (!x) return '';
    const all = votes.filter(v => v.message_id == m.id);
    const mine = i => all.some(v => v.choice === i && v.user_id === me.id);
    if (x.type === 'event') return `<b>📅 ${esc(x.title)}</b><div style="font-size:12px;margin:4px 0 8px">${esc(new Date(x.when).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))} · ${all.length} going${x.place ? ' · ' + esc(x.place) : ''}</div>${x.desc ? `<div style="font-size:13px;margin-bottom:8px">${esc(x.desc)}</div>` : ''}<button onclick="event.stopPropagation();cmVote(${m.id},0)" style="min-height:44px;padding:0 20px;border:0;border-radius:22px;background:${G};color:${N};font-weight:700">${mine(0) ? 'Going ✓' : 'RSVP'}</button>`;
    const counts = x.options.map((o, i) => all.filter(v => v.choice === i).length), top = Math.max(1, new Set(all.map(v => v.user_id)).size);
    return `<div style="min-width:230px;color:#F2F5FA;background:${S};border-radius:16px;padding:4px"><b style="font-size:17px">${esc(x.q)}</b><div style="font-size:12px;color:${M}">Select one or more</div>` + x.options.map((o, i) =>
      `<div onclick="event.stopPropagation();cmVote(${m.id},${i})" style="display:flex;gap:10px;margin-top:14px;cursor:pointer"><span role="checkbox" aria-checked="${mine(i)}" style="flex:none;width:24px;height:24px;border-radius:12px;border:2px solid ${mine(i) ? G : M};background:${mine(i) ? G : 'transparent'};color:${mine(i) ? N : 'transparent'};text-align:center;line-height:24px">✓</span><div style="flex:1"><div style="display:flex;gap:4px;align-items:center"><span style="flex:1">${esc(o)}</span>${all.filter(v => v.choice === i).slice(0, 3).map(v => `<span class="av" style="width:18px;height:18px;font-size:9px">${avt(who(v.user_id).avatar_url, who(v.user_id).full_name)}</span>`).join('')}<b>${counts[i]}</b></div><div style="height:8px;border-radius:4px;background:${N};margin-top:6px"><div style="width:${Math.round(counts[i] / top * 100)}%;height:8px;border-radius:4px;background:${G}"></div></div></div></div>`).join('')
      + `<button onclick="event.stopPropagation();cmViewVotes(${m.id})" style="width:100%;min-height:44px;margin-top:10px;border:0;background:none;color:${G};font-weight:700">View votes</button></div>`;
  };
  window.cmVote = async function (id, i) {
    const has = votes.some(v => v.message_id == id && v.user_id === me.id && v.choice === i);
    const msg = GC.msgs.find(m => m.id == id);
    if (!has && msg && msg.extra && msg.extra.multi === false) await sb.from('community_votes').delete().eq('message_id', id).eq('user_id', me.id);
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

/* ===== Approved prototype: chat, attach panel, voice, group settings ===== */
(function () {
  const BG = '#0A1423', BAR = '#14233A', IN = '#1A2A46', OUT = '#5A4415', G = '#D4A24C', P = '#E8A5B4', M = '#A9B6C9', T = '#F2F5FA';
  const D = { back: 'M15 5l-7 7 7 7', more: 'M12 5v.1M12 12v.1M12 19v.1', plus: 'M12 5v14M5 12h14', cam: 'M3 8h4l2-3h6l2 3h4v12H3zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', mic: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3', play: 'M7 5l12 7-12 7z', send: 'M3 11l18-8-8 18-2-8z', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', file: 'M6 3h8l5 5v13H6zM14 3v5h5', img: 'M4 5h16v14H4zM4 17l5-5 4 4 3-3 4 4', poll: 'M5 20V11M12 20V4M19 20v-6', cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-7 15-7 16 0', pin: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 9v.1', find: 'M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM15 15l6 6', bell: 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4', link: 'M10 14l4-4M9 8l3-3a4 4 0 0 1 6 6l-3 3M15 16l-3 3a4 4 0 0 1-6-6l3-3' };
  const ic = (n, c = M, s = 22) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${D[n]}"/></svg>`;
  const bt = (n, l, fn, c = M) => `<button type="button" class="pb" aria-label="${l}" onclick="${fn}">${ic(n, c)}</button>`;
  const css = document.createElement('style');
  css.textContent = `.pb{min-width:44px;min-height:44px;border:0;background:none;padding:0;cursor:pointer;color:inherit;font:inherit}
body:has(#cmsgs){background:${BG}}
#cmsgs{padding:8px 10px 90px!important;font-size:14px;line-height:20px}
#cmsgs .g-row{display:flex!important;flex-direction:row!important;justify-content:flex-start!important;align-items:flex-start!important;gap:6px;margin:6px 0 0!important}
#cmsgs .g-row.me{justify-content:flex-end!important}
#cmsgs .g-row .mb{max-width:270px!important;min-width:0;width:auto;margin:0!important;padding:6px 10px 8px!important;border-radius:2px 12px 12px 12px!important;background:${IN}!important;color:${T}!important;font-size:14px;line-height:20px;text-align:left}
#cmsgs .g-row.me .mb{border-radius:12px 2px 12px 12px!important;background:${OUT}!important}
#cmsgs .mi{display:block;max-width:100%;border-radius:8px}
#gbar{left:0!important;right:0!important;max-width:480px!important;bottom:0!important;border-radius:0!important;background:${BG}!important;padding:8px 8px calc(8px + env(safe-area-inset-bottom,0px))!important}
#gbar textarea{font-size:14px;max-height:120px;padding:12px 0!important}`;
  document.head.appendChild(css);

  const adm = () => GC.c.creator_id === me.id || ['admin', 'creator'].includes(gcRole(me.id));
  const circle = (c, s) => `<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:${s}px;height:${s}px;border-radius:50%;background:#2A3F63 ${c.avatar_url ? `url('${esc(c.avatar_url)}') center/cover` : ''};color:#fff;font-weight:600;font-size:${s / 2.5}px">${c.avatar_url ? '' : esc(c.name[0].toUpperCase())}</span>`;
  const face = (p, s) => `<span class="av" style="width:${s}px;height:${s}px;border-radius:50%;flex:none">${avt(p.avatar_url, p.full_name)}</span>`;
  const rich = t => esc(t).replace(/(^|\s)@([a-z0-9._]+)/gi, `$1<b style="color:${P}">@$2</b>`).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer" style="color:inherit">${u}</a>`);
  const secs = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const wave = c => '<svg aria-hidden="true" width="130" height="24">' + [6,10,16,9,20,12,8,18,22,14,7,11,19,13,9,15,6,12,8,5,10,14,7,5,4,6].map((h, i) => `<rect x="${i * 5}" y="${12 - h / 2}" width="3" height="${h}" rx="1.5" fill="${c}"/>`).join('') + '</svg>';
  const card = (icon, title, sub, fn) => `<div onclick="event.stopPropagation();${fn}" style="display:flex;gap:10px;align-items:center;cursor:pointer;min-width:200px">${ic(icon, G, 28)}<div><b>${title}</b><div style="font-size:12px;color:${M}">${sub}</div></div></div>`;

  window.gcHead = function () {
    const h = $('#chead'), c = GC.c; if (!h || !c) return;
    if (GC.tab === 'members') { h.innerHTML = ''; return; }
    h.style.cssText = `position:sticky;top:0;z-index:30;background:${BAR}`;
    const pin = c.pinned_message_id && gcMember() ? GC.msgs.find(m => m.id == c.pinned_message_id) : null;
    h.innerHTML = `<div style="height:60px;display:flex;align-items:center;gap:8px;padding:0 4px;color:${T}">${bt('back', 'Back', 'cmBack()', T)}${circle(c, 40)}<div onclick="gcTab('members')" style="flex:1;min-width:0"><b style="font-size:16px">${esc(c.name)}</b><div style="font-size:12px;color:${M}">${GC.members.length} member${GC.members.length == 1 ? '' : 's'}</div></div>${gcMember() ? '' : `<button class="btn" style="width:auto" onclick="toggleJoin(${c.id})">Join</button>`}${bt('more', 'Group info', "gcTab('members')", T)}</div>`
      + (c.pinned_message_id && gcMember() && GC.tab === 'chat' ? `<div onclick="${pin ? `jumpTo(${pin.id})` : ''}" style="padding:8px 14px;border-top:1px solid ${BG};font-size:13px;color:${T};white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b style="color:${G}">Pinned</b> · ${pin ? esc(pin.body || 'Photo') : 'Earlier message'}</div>` : '')
      + (GC.tab === 'posts' && gcMember() ? `<div style="padding:10px 14px"><button class="btn" onclick="openNew(${c.id})">Post here</button></div>` : '');
  };

  function body(m) {
    const x = m.extra;
    if (m.audio_url) return `<div style="display:flex;align-items:center;gap:6px">${bt('play', 'Play voice note', `event.stopPropagation();cmPlay(this,'${esc(m.audio_url)}')`, T)}${wave(M)}<span style="font-size:11px">${x && x.secs ? secs(x.secs) : ''}</span></div>`;
    if (x && x.type === 'contact') return card('user', esc(x.name), '@' + esc(x.username) + ' · View profile', `openUser('${esc(x.id)}')`);
    if (x && x.type === 'location') return card('pin', 'Shared location', 'Open in Maps', `window.open('https://maps.google.com/?q=${Number(x.lat)},${Number(x.lng)}','_blank','noopener')`);
    if (x) return cmExtra(m).replace('min-width:230px', 'width:240px').replace('font-size:17px', 'font-size:14px').replace(`background:#14233A;border-radius:16px;padding:4px`, '');
    if (m.file_url) return card('file', esc(m.body.replace('📎 ', '')), esc(m.file_url.split('.').pop().toUpperCase()), `docOpen('community-chat','${esc(m.file_url)}')`);
    return rich(m.body || '');
  }

  window.gcDraw = function (keep, force) {
    const g = $('#cmsgs'); if (!g || GC.tab !== 'chat') return;
    const near = innerHeight + scrollY >= document.body.scrollHeight - 220;
    let day = '', prev = null;
    g.innerHTML = GC.msgs.map(m => {
      let h = '';
      const d = new Date(m.created_at).toDateString();
      if (d !== day) { day = d; prev = null; h += `<div style="text-align:center;margin-top:8px"><span style="padding:2px 10px;border-radius:8px;background:${BAR};font-size:12px">${dayLbl(m.created_at)}</span></div>`; }
      const mine = m.sender_id == me.id, p = gcP(m.sender_id), first = prev !== m.sender_id; prev = m.sender_id;
      const q = m.reply_to ? GC.msgs.find(x => x.id == m.reply_to) : null, gr = {};
      (GC.reacts[m.id] || []).forEach(x => { gr[x.emoji] = (gr[x.emoji] || 0) + 1; });
      return h + `<div class="mr g-row ${mine ? 'me' : ''}" data-id="${m.id}">${mine ? '' : `<span style="width:28px;flex:none;visibility:${first ? 'visible' : 'hidden'}">${face(p, 28)}</span>`}<div class="mb ${mine ? 'me' : ''}">`
        + (!mine && first ? `<b onclick="event.stopPropagation();cmMember('${esc(m.sender_id)}')" style="display:block;font-size:12px;color:${P};cursor:pointer">${esc(p.full_name)}</b>` : '')
        + (q ? `<div class="rq" onclick="jumpTo(${q.id})"><b>${q.sender_id == me.id ? 'You' : esc(gcP(q.sender_id).full_name)}</b><span>${esc(gcPrev(q))}</span></div>` : '')
        + (m.image_url ? `<img class="mi" src="${esc(GC.urls[m.image_url] || '')}" alt="" onclick="gcOpenImg('${esc(m.image_url)}')">` : '') + body(m)
        + `<span style="float:right;margin:6px 0 -4px 10px;font-size:11px;color:#C5CFDE">${m.edited_at ? 'edited · ' : ''}${fmtT(m.created_at)}${mine ? ' ✓' : ''}</span>`
        + Object.entries(gr).map(([e, n]) => `<span onclick="gcReact(${m.id},'${e}')" style="margin-right:6px;font-size:12px">${e} ${n > 1 ? n : ''}</span>`).join('') + '</div></div>';
    }).join('') || `<p style="text-align:center;padding:30px;color:${M}">No messages yet. Say hello.</p>`;
    if (force || (!keep && near)) scrollTo(0, document.body.scrollHeight);
  };

  window.gcBar = function () {
    GC.cs = gcCanSend();
    if (!GC.cs) return `<div class="cbar" id="gbar"><div style="text-align:center;padding:10px;color:${M}">${GC.c.is_locked ? 'This community is locked.' : 'Only admins can send messages.'}</div></div>`;
    return `<div class="cbar" id="gbar"><div id="cmpanel"></div><div id="gpre"></div><div id="cmhint" style="font-size:12px;color:${M};overflow-x:auto;white-space:nowrap"></div><div class="crow" id="cmrow" style="display:flex;gap:6px;align-items:flex-end"><div style="flex:1;min-width:0;display:flex;align-items:flex-end;border-radius:24px;background:${BAR}">${bt('plus', 'Attach', 'cmAttach()')}<textarea id="gi" rows="1" aria-label="Message" placeholder="Message" maxlength="2000" enterkeyhint="enter" style="flex:1;min-width:0;border:0;outline:0;resize:none;background:none;color:${T};font-family:inherit;line-height:20px" oninput="cmTyped(this);cmKey();this.style.height='auto';this.style.height=this.scrollHeight+'px'"></textarea>${bt('cam', 'Camera', "$('#gcam').click()")}</div><button type="button" id="cmgo" aria-label="Record voice note" onclick="cmGoBtn()" style="flex:none;width:46px;height:46px;border:0;border-radius:50%;background:${G}">${ic('mic', BG)}</button></div><input type="file" id="gca" accept="${DOC_ACCEPT}" hidden onchange="gcPickAtt(this)"><input type="file" id="gcam" accept="image/*" capture="environment" hidden onchange="gcPickAtt(this)"></div>`;
  };
  const hasText = () => ($('#gi') && $('#gi').value.trim()) || ($('#gpre') && $('#gpre').children.length);
  window.cmKey = () => { const b = $('#cmgo'); if (!b) return; b.innerHTML = ic(hasText() ? 'send' : 'mic', BG); b.setAttribute('aria-label', hasText() ? 'Send' : 'Record voice note'); };
  window.cmGoBtn = async () => { if (hasText()) { await gcSend(); cmKey(); } else cmVoice(); };
  new MutationObserver(() => { if ($('#gpre')) { const k = String(!!hasText()), b = $('#cmgo'); if (b && b.dataset.k !== k) { b.dataset.k = k; cmKey(); } } }).observe(document.getElementById('app'), { childList: true, subtree: true });

  window.cmAttach = function () {
    const box = $('#cmpanel'); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ''; return; }
    box.innerHTML = `<div style="margin-bottom:8px;padding:20px 8px;border-radius:20px;background:${BAR};display:grid;grid-template-columns:repeat(4,1fr);gap:18px 4px">` + [['file', 'Document', '#5B5FC7', 'doc'], ['cam', 'Camera', '#C2416B', 'cam'], ['img', 'Gallery', '#8A4FBF', 'img'], ['mic', 'Audio', '#C76A28', 'mic'], ['poll', 'Poll', '#1F8A70', 'poll'], ['cal', 'Event', '#2F6FB5', 'event'], ['user', 'Contact', '#2586A4', 'contact'], ['pin', 'Location', '#3D8B45', 'loc']].map(a => `<button type="button" class="pb" onclick="cmPick('${a[3]}')" style="display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:${T}"><span style="width:56px;height:56px;border-radius:50%;background:${a[2]};display:flex;align-items:center;justify-content:center">${ic(a[0], '#fff', 26)}</span>${a[1]}</button>`).join('') + '</div>';
  };
  async function send(row) {
    const { data, error } = await sb.from('community_messages').insert(Object.assign({ community_id: GC.c.id, sender_id: me.id }, row)).select('id,sender_id,body,image_url,file_url,audio_url,extra,reply_to,created_at,edited_at').single();
    if (error) { toast('Not sent: ' + error.message); return; }
    closeNew(); await gcAdd(data);
  }
  window.cmPick = function (k) {
    $('#cmpanel').innerHTML = '';
    const file = $('#gca');
    if (k === 'doc' || k === 'img') { file.accept = k === 'img' ? 'image/*' : DOC_ACCEPT.replace('image/*,', ''); file.click(); }
    else if (k === 'cam') $('#gcam').click();
    else if (k === 'mic') cmVoice();
    else if (k === 'poll') cmPoll();
    else if (k === 'event') cmEvent();
    else if (k === 'contact') sheetOpen('<h3>Share contact</h3><input class="fi" placeholder="Search name or username" oninput="cmPeople(this.value)" style="margin:8px 0"><div id="cmfound" style="max-height:50vh;overflow:auto"></div>');
    else if (!navigator.geolocation) toast('Location is not available on this phone');
    else sheetOpen('<h3>Share your current location with this group?</h3><button class="btn" style="margin:12px 0 8px" onclick="cmSendPlace()">Share location</button><button class="btn o" onclick="closeNew()">Cancel</button>');
  };
  window.cmSendPlace = () => { closeNew(); toast('Finding your location…'); navigator.geolocation.getCurrentPosition(p => send({ body: '📍 Location', extra: { type: 'location', lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) } }), () => toast('Allow location access to share it'), { enableHighAccuracy: true, timeout: 20000 }); };
  let people = [];
  window.cmPeople = async function (v) {
    const q = v.trim().replace(/[,()*%\\"]/g, ''); if (q.length < 2) return;
    const { data } = await sb.from('profiles').select('id,full_name,username,avatar_url').or(`username.ilike.*${q}*,full_name.ilike.*${q}*`).limit(10);
    people = data || [];
    if ($('#cmfound')) $('#cmfound').innerHTML = people.map((p, i) => `<div class="lr" onclick="cmShare(${i})">${face(p, 36)}<b>${esc(p.full_name)}</b></div>`).join('') || '<p class="co">No one found.</p>';
  };
  window.cmShare = i => { const p = people[i]; send({ body: '👤 ' + p.full_name, extra: { type: 'contact', id: p.id, name: p.full_name, username: p.username } }); };

  /* recording bar: delete, pause, send */
  let rec = null, keep = false, time = 0, tick;
  const stop = ok => { keep = ok; clearInterval(tick); if (rec && rec.state !== 'inactive') rec.stop(); const r = $('#cmrec'); if (r) r.remove(); if ($('#cmrow')) $('#cmrow').style.display = 'flex'; };
  window.cmStop = stop;
  window.cmPause = b => { if (rec.state === 'recording') { rec.pause(); b.textContent = 'Resume'; } else { rec.resume(); b.textContent = 'Pause'; } };
  window.cmVoice = async function () {
    if (!gcCanSend() || (rec && rec.state !== 'inactive')) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [], id = GC.c.id;
      const r = rec = new MediaRecorder(stream); keep = false; time = 0;
      r.ondataavailable = e => parts.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        if (!keep || GC.c.id !== id) return;
        const type = (r.mimeType || 'audio/webm').split(';')[0], path = id + '/' + me.id + '/' + Date.now() + '.' + type.split('/')[1], length = time;
        const up = await sb.storage.from('community-chat').upload(path, new Blob(parts, { type }), { contentType: type });
        if (up.error) { toast('Voice note not sent'); return; }
        send({ body: '🎤 Voice note', audio_url: path, extra: { secs: length } });
      };
      r.start();
      $('#cmrow').style.display = 'none';
      $('#cmrow').insertAdjacentHTML('afterend', `<div id="cmrec" style="padding:4px 2px;color:${T}"><div style="display:flex;align-items:center;justify-content:center;gap:10px"><b style="color:#FF7A7A">● <span id="cmtime">0:00</span></b>${wave(G)}</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">${bt('bin', 'Delete recording', 'cmStop(false)')}<button type="button" class="pb" style="color:${G};font-weight:600" onclick="cmPause(this)">Pause</button><button type="button" aria-label="Send voice note" onclick="cmStop(true)" style="width:48px;height:48px;border:0;border-radius:50%;background:${G}">${ic('send', BG)}</button></div></div>`);
      tick = setInterval(() => { if (!document.getElementById('cmrec')) { stop(false); return; } if (r.state === 'recording' && $('#cmtime')) $('#cmtime').textContent = secs(++time); }, 1000);
    } catch (e) { toast('Allow the microphone to record'); }
  };

  /* group settings */
  let muted = false;
  window.gcMembersView = async function () {
    const f = $('#feed'), c = GC.c; if (!f || !c) return;
    const owner = c.creator_id === me.id, joined = gcMember(), rank = { creator: 0, admin: 1, member: 2 };
    const act = (n, l, fn) => `<button type="button" class="pb" onclick="${fn}" style="flex:1;height:64px;border:1px solid #2A3B59;border-radius:12px;font-size:12px;color:${T}">${ic(n, G)}<br>${l}</button>`;
    const row = (a, b, fn) => `<div ${fn ? `onclick='${fn}'` : ''} style="display:flex;align-items:center;min-height:44px;gap:12px;cursor:${fn ? 'pointer' : 'default'}"><span style="flex:1;min-width:0">${a}</span><span style="color:${M};font-size:13px">${b}</span></div>`;
    const sec = x => `<section style="margin-top:8px;padding:6px 16px;background:${BAR}">${x}</section>`;
    const docs = GC.msgs.filter(m => m.file_url || m.image_url), list = [...GC.members].sort((a, b) => rank[gcRole(a.user_id)] - rank[gcRole(b.user_id)]);
    const only = c.messaging_mode === 'admins_only';
    f.innerHTML = `<div style="color:${T};font-size:14px;padding-bottom:30px;background:${BG}"><div style="background:${BAR};text-align:center;padding:0 16px 14px"><div style="display:flex">${bt('back', 'Back', 'cmBack()', T)}</div>${circle(c, 104)}<div style="font-size:20px;font-weight:600;margin-top:8px">${esc(c.name)}</div><div style="color:${M};font-size:13px">Group · ${list.length} member${list.length == 1 ? '' : 's'}</div><div style="display:flex;gap:8px;margin-top:12px">${adm() ? act('user', 'Add', 'cmAdd()') : ''}${joined ? act('find', 'Search', 'cmFindChat()') + act('bell', muted ? 'Unmute' : 'Mute', 'cmToggleMute()') : ''}${act('link', 'Invite', 'cmInvite()')}</div></div>`
      + sec(row(esc(c.description || 'No description'), adm() ? 'Edit' : '', adm() ? 'cmEdit()' : ''))
      + (joined ? sec(row('Media and documents', docs.length + ' ›') + `<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:8px">${docs.slice(-8).reverse().map(m => m.image_url ? `<img alt="" src="${esc(GC.urls[m.image_url] || '')}" onclick="gcOpenImg('${esc(m.image_url)}')" style="width:80px;height:60px;border-radius:8px;object-fit:cover">` : `<button type="button" class="pb" onclick="docOpen('community-chat','${esc(m.file_url)}')" style="width:80px;height:60px;flex:none;border-radius:8px;background:#2A3F63;font-size:12px">${esc(m.file_url.split('.').pop().toUpperCase())}</button>`).join('')}</div>`) : '')
      + sec(row('Who can send messages', (only ? 'Admins' : 'Everyone') + (owner ? ' ›' : ''), owner ? `gcSet(${JSON.stringify({ messaging_mode: only ? 'everyone' : 'admins_only' })})` : '') + row('Who can edit group info', 'Admins') + (owner ? row('Lock community', c.is_locked ? 'On ›' : 'Off ›', `gcSet(${JSON.stringify({ is_locked: !c.is_locked })})`) : '') + row('Posts', '›', 'gcTab("posts")'))
      + sec(row(`<b>${list.length} member${list.length == 1 ? '' : 's'}</b>`, '') + list.map(m => { const p = gcP(m.user_id), r = gcRole(m.user_id); return row(`<span style="display:flex;gap:12px;align-items:center">${face(p, 36)}${esc(p.full_name)}</span>`, r === 'creator' ? 'Creator' : r === 'admin' ? 'Admin' : '', `gcMemberSheet(${JSON.stringify(m.user_id)})`); }).join(''))
      + sec((joined && !owner ? row('<span style="color:#FF8A8A">Leave group</span>', '', 'cmLeave()') : '') + (owner ? row('<span style="color:#FF8A8A">Delete group</span>', '', `delComm(${c.id})`) : row('<span style="color:#FF8A8A">Report group</span>', '', 'cmReport()'))) + '</div>';
  };
  window.cmToggleMute = async () => {
    const { error } = await sb.rpc('cm_mute', { p_c: GC.c.id, p_on: !muted });
    if (error) { toast('Could not change it'); return; }
    muted = !muted; toast(muted ? 'Muted' : 'Unmuted'); gcMembersView();
  };
  window.cmLeave = () => sheetOpen('<h3>Leave this group?</h3><button class="btn" style="margin:12px 0 8px" onclick="closeNew();toggleJoin(GC.c.id)">Leave group</button><button class="btn o" onclick="closeNew()">Cancel</button>');
  window.cmReport = () => sheetOpen('<h3>Report group</h3>' + ['Spam', 'Scam or fraud', 'Abuse or harassment', 'Nudity or sexual content', 'Something else'].map(r => `<button class="btn o" style="margin-top:8px" onclick="cmSendReport('${r}')">${r}</button>`).join(''));
  window.cmSendReport = async reason => {
    closeNew();
    const { error } = await sb.from('reports').insert({ reporter_id: me.id, target_type: 'community', target_id: String(GC.c.id), reason });
    toast(error ? 'Could not send the report' : 'Thanks. We will review it.');
  };
  const subscribe = window.gcSubscribe;
  window.gcSubscribe = function (id) {
    subscribe(id); muted = false;
    sb.from('community_members').select('muted').eq('community_id', id).eq('user_id', me.id).maybeSingle().then(r => { muted = !!(r.data && r.data.muted); });
  };
})();

/* ===== Studio sheet, Gig Card, full-screen pages, member card ===== */
(function () {
  const G = '#D4A24C', BG = '#0A1423', BAR = '#14233A', M = '#A9B6C9';
  async function send(row) {
    const { data, error } = await sb.from('community_messages').insert(Object.assign({ community_id: GC.c.id, sender_id: me.id }, row)).select('id,sender_id,body,image_url,file_url,audio_url,extra,reply_to,created_at,edited_at').single();
    if (error) { toast('Not sent: ' + error.message); return false; }
    closeNew(); await gcAdd(data); return true;
  }
  function page(title, html) {
    closeNew();
    sheetOpen(`<div style="display:flex;align-items:center;gap:8px"><button type="button" class="pb" aria-label="Back" onclick="closeNew()" style="font-size:28px">‹</button><h3 style="margin:0">${title}</h3></div>` + html);
    const sh = document.querySelector('.sh'); if (sh) sh.classList.add('np');
  }
  const field = (id, label, extra = '') => `<label style="font-size:12px;color:${G}">${label}<input class="fi" id="${id}" ${extra} style="margin-top:4px"></label>`;
  const go = (label, fn) => `<button type="button" class="btn" id="cmsend" style="margin-top:auto" onclick="${fn}">${label}</button>`;
  const val = id => $('#' + id).value.trim();

  window.cmAttach = function () {
    const box = $('#cmpanel'); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ''; return; }
    const big = (t, s, k) => `<button type="button" class="pb" onclick="cmStudio('${k}')" style="text-align:left;padding:12px 14px;border-radius:18px;border:1px solid ${G};background:${BG};color:#fff"><b style="display:block">${t}</b><small style="color:${M}">${s}</small></button>`;
    box.innerHTML = `<div style="margin-bottom:8px;padding:14px;border-radius:24px;background:${BAR}"><b style="color:${G}">Studio</b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0">${big('Gig Card', 'Offer or find work', 'gig')}${big('Poll', 'Ask the group', 'poll')}${big('Event', 'Plan a date', 'event')}</div><div style="display:flex;justify-content:space-between;font-size:13px">${[['Photo', 'img'], ['Camera', 'cam'], ['File', 'doc'], ['Voice', 'mic'], ['Contact', 'contact']].map(a => `<button type="button" class="pb" onclick="cmStudio('${a[1]}')" style="color:#fff">${a[0]}</button>`).join('')}</div></div>`;
  };
  window.cmStudio = function (k) {
    if (k === 'gig') { $('#cmpanel').innerHTML = ''; return cmGig(); }
    if (k === 'poll' || k === 'event' || k === 'contact') { $('#cmpanel').innerHTML = ''; return k === 'poll' ? cmPoll() : k === 'event' ? cmEvent() : cmContact(); }
    cmPick(k);
  };

  window.cmPoll = () => page('Create poll', field('pq', 'Question', 'maxlength="150" placeholder="Ask a question"') + '<div id="pos" style="display:flex;flex-direction:column;gap:8px">' + [1, 2].map(i => `<input class="fi po" maxlength="60" placeholder="Option ${i}">`).join('') + '</div><button type="button" class="lk" onclick="cmMore()">+ Add option</button><label style="display:flex;justify-content:space-between">Allow multiple answers<input type="checkbox" id="pm" checked></label>' + go('Send poll', 'cmSendPoll()'));
  window.cmMore = () => { const n = document.querySelectorAll('.po').length; if (n < 10) $('#pos').insertAdjacentHTML('beforeend', `<input class="fi po" maxlength="60" placeholder="Option ${n + 1}">`); };
  window.cmSendPoll = () => {
    const q = val('pq'), options = [...document.querySelectorAll('.po')].map(x => x.value.trim()).filter(Boolean);
    if (!q || options.length < 2) { toast('Add a question and two options'); return; }
    send({ body: '📊 ' + q, extra: { type: 'poll', q, options, multi: $('#pm').checked } });
  };
  window.cmEvent = () => page('Create event', field('et', 'Event name', 'maxlength="100"') + field('ed', 'Description (optional)', 'maxlength="200"') + field('ew', 'Starts', 'type="datetime-local"') + field('ee', 'Ends (optional)', 'type="datetime-local"') + field('el', 'Place (optional)', 'maxlength="80"') + go('Send event', 'cmSendEvent()'));
  window.cmSendEvent = () => {
    const title = val('et'), when = val('ew'), end = val('ee');
    if (!title || !when) { toast('Add a name and a start time'); return; }
    send({ body: '📅 ' + title, extra: { type: 'event', title, when: new Date(when).toISOString(), end: end ? new Date(end).toISOString() : null, desc: val('ed'), place: val('el') } });
  };
  window.cmContact = () => page('Send contact', '<input class="fi" placeholder="Search name or username" oninput="cmPeople(this.value)"><div id="cmfound" style="overflow:auto;flex:1"></div>');

  /* Gig Card */
  window.cmGig = () => page('New Gig Card', '<label style="font-size:12px;color:' + G + '">Type<select class="fi" id="gk"><option value="offer">I am offering</option><option value="need">I am looking for</option></select></label>' + field('gt', 'Title', 'maxlength="80" placeholder="e.g. Event photography"') + field('gp', 'Price or budget (optional)', 'maxlength="30" placeholder="₦"') + field('gd', 'Date (optional)', 'type="date"') + field('gf', 'Photo (optional)', 'type="file" accept="image/*"') + go('Post Gig Card', 'cmSendGig()'));
  window.cmSendGig = async function () {
    const title = val('gt'), file = $('#gf').files[0], btn = $('#cmsend');
    if (!title) { toast('Give your gig a title'); return; }
    const extra = { type: 'gig', kind: val('gk'), title, price: val('gp'), date: val('gd') };
    btn.disabled = true;
    try {
      let path = null;
      if (file) {
        path = GC.c.id + '/' + me.id + '/' + Date.now() + '.jpg';
        const up = await sb.storage.from('community-chat').upload(path, await compress(file), { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
      }
      if (!await send({ body: '💼 ' + title, extra, image_url: path })) btn.disabled = false;
    } catch (e) { btn.disabled = false; toast('Not sent: ' + (e.message || e)); }
  };
  const base = window.cmExtra;
  window.cmExtra = function (m) {
    const x = m.extra;
    if (!x || x.type !== 'gig') return base(m);
    const all = cmVotesFor(m.id), mine = all.some(v => v.user_id === me.id), own = m.sender_id === me.id;
    const b = (t, fn, gold) => `<button type="button" onclick="event.stopPropagation();${fn}" style="flex:1;min-height:44px;padding:0 10px;border-radius:22px;border:1px solid ${G};background:${gold ? G : 'transparent'};color:${gold ? BG : '#fff'};font-weight:700">${t}</button>`;
    return `<div style="width:240px"><small style="color:${G};font-weight:700">${x.kind === 'need' ? 'LOOKING FOR' : 'OFFERING'}</small><b style="display:block;font-size:16px">${esc(x.title)}</b><div style="font-size:12px;color:${M}">${[x.price, x.date].filter(Boolean).map(esc).join(' · ')}</div><div style="font-size:12px;margin:6px 0">${all.length} interested</div><div style="display:flex;gap:6px">${own ? '' : b(mine ? 'Interested ✓' : "I'm interested", `cmVote(${m.id},0)`, false) + b(x.kind === 'need' ? 'Apply' : 'Hire', `cmHire('${esc(m.sender_id)}',${m.id})`, true)}</div></div>`;
  };
  window.cmHire = async function (uid, mid) {
    const m = GC.msgs.find(x => x.id == mid), x = m.extra;
    const text = `Hi ${(gcP(uid).full_name || '').split(' ')[0]}, I saw your Gig Card "${x.title}" on Skillshow. Are you available?`;
    const { data } = await sb.rpc('get_whatsapp', { p_user: uid });
    if (data) { location.href = 'https://wa.me/' + data.replace(/\D/g, '') + '?text=' + encodeURIComponent(text); return; }
    prefill = text; openChat(uid);
  };

  /* tap a sender's name */
  window.cmMember = async function (uid) {
    const p = gcP(uid), role = gcRole(uid);
    const [h, f] = await Promise.all([sb.from('profiles').select('headline').eq('id', uid).maybeSingle(), sb.from('follows').select('following_id').eq('follower_id', me.id).eq('following_id', uid)]);
    const follows = !!(f.data && f.data.length);
    const b = (t, fn) => `<button type="button" class="pb" onclick="${fn}" style="flex:1;height:56px;border:1px solid #2A3B59;border-radius:12px;font-size:12px;color:${G}">${t}</button>`;
    const admin = GC.c.creator_id === me.id || ['admin', 'creator'].includes(gcRole(me.id));
    sheetOpen(`<div style="text-align:center"><span class="av" style="width:92px;height:92px;border-radius:50%;margin:auto">${avt(p.avatar_url, p.full_name)}</span><div style="font-size:20px;font-weight:600;margin-top:8px">${esc(p.full_name)}</div><div class="co">@${esc(p.username || '')}${h.data && h.data.headline ? ' · ' + esc(h.data.headline) : ''}</div><div style="margin:6px 0 14px;color:${G};font-size:12px">${role === 'creator' ? 'Group creator' : role === 'admin' ? 'Group admin' : 'Member'}</div><div style="display:flex;gap:8px">${b('Message', `closeNew();openChat('${uid}')`)}${b('View profile', `closeNew();openUser('${uid}')`)}${b(follows ? 'Following' : 'Follow', `cmFollow('${uid}',${follows})`)}${b('Hire me', `closeNew();cmBook('${uid}')`)}</div>${admin ? `<button class="lk" style="margin-top:10px" onclick="closeNew();gcMemberSheet('${uid}')">Manage member</button>` : ''}</div>`);
  };
  window.cmFollow = async function (uid, on) {
    const { error } = on ? await sb.from('follows').delete().eq('follower_id', me.id).eq('following_id', uid) : await sb.from('follows').insert({ follower_id: me.id, following_id: uid });
    closeNew(); toast(error ? 'Could not update' : on ? 'Unfollowed' : 'Following');
  };
  window.cmBook = async function (uid) {
    const text = `Hi ${(gcP(uid).full_name || '').split(' ')[0]}, I saw your work on Skillshow and I would like to hire you, or work on something together. Are you available?`;
    const { data } = await sb.rpc('get_whatsapp', { p_user: uid });
    if (data) { location.href = 'https://wa.me/' + data.replace(/\D/g, '') + '?text=' + encodeURIComponent(text); return; }
    prefill = text; openChat(uid);
  };
})();

/* ===== Attach grid (own style) and full Contact page ===== */
(function () {
  const G = '#D4A24C', P = '#E8A5B4', BG = '#0A1423', BAR = '#14233A';
  const css = document.createElement('style');
  /* pop-ups and pages sit above the group header and bottom bar */
  css.textContent = '#ov{z-index:1000!important}';
  document.head.appendChild(css);
  const D = {
    gig: 'M3 8h18v12H3zM9 8V4h6v4M3 13h18', poll: 'M5 20V11M12 20V4M19 20v-6', event: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', img: 'M4 5h16v14H4zM4 17l5-5 4 4 3-3 4 4',
    cam: 'M3 8h4l2-3h6l2 3h4v12H3zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', doc: 'M6 3h8l5 5v13H6zM14 3v5h5', mic: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3', contact: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-7 15-7 16 0'
  };
  window.cmAttach = function () {
    const box = $('#cmpanel'); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ''; return; }
    box.innerHTML = `<div style="margin-bottom:8px;padding:16px 8px;border-radius:28px;border-top:2px solid ${G};background:${BAR};display:grid;grid-template-columns:repeat(4,1fr);gap:16px 4px">` + [['gig', 'Gig Card'], ['poll', 'Poll'], ['event', 'Event'], ['img', 'Photo'], ['cam', 'Camera'], ['doc', 'File'], ['mic', 'Voice'], ['contact', 'Contact']].map((a, i) => {
      const own = i < 3;
      return `<button type="button" class="pb" onclick="cmStudio('${a[0]}')" style="display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:#fff"><span style="width:58px;height:58px;border-radius:22px 8px 22px 8px;display:flex;align-items:center;justify-content:center;background:${own ? G : BG};border:1.5px solid ${own ? G : P}"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${own ? BG : P}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${D[a[0]]}"/></svg></span>${a[1]}</button>`;
    }).join('') + '</div>';
  };

  let friends = [], shown = [];
  const COLS = 'id,full_name,username,avatar_url';
  function row(p, i, stranger) {
    return `<div class="lr"><div class="av">${avt(p.avatar_url, p.full_name)}</div><div style="flex:1;min-width:0"><b>${esc(p.full_name)}</b><small>@${esc(p.username)}</small></div>${stranger ? `<button class="jb j" onclick="cmAddFriend(${i},this)">Add</button>` : ''}<button class="jb" onclick="cmShareAt(${i})">Send</button></div>`;
  }
  function list(q) {
    const box = $('#cmfound'); if (!box) return;
    shown = friends.filter(p => (p.full_name + ' ' + p.username).toLowerCase().includes(q));
    box.innerHTML = shown.length ? `<div class="h2s">${q ? 'Your friends' : 'Friends · ' + shown.length}</div>` + shown.map((p, i) => row(p, i)).join('')
      : q ? '' : '<p class="co" style="padding:20px 0;text-align:center">No friends yet. Friends are people who follow each other. Search above to add people.</p>';
  }
  window.cmContact = async function () {
    closeNew();
    sheetOpen(`<div style="display:flex;align-items:center;gap:8px"><button type="button" class="pb" aria-label="Back" onclick="closeNew()" style="font-size:28px">‹</button><h3 style="margin:0">Send contact</h3></div><input class="fi" id="cmq" placeholder="Search or add people" oninput="cmPeople(this.value)"><div id="cmfound" style="overflow:auto;flex:1;min-height:0"><p class="co">Loading your friends…</p></div>`);
    document.querySelector('.sh').classList.add('np');
    const [a, b] = await Promise.all([sb.from('follows').select('following_id').eq('follower_id', me.id), sb.from('follows').select('follower_id').eq('following_id', me.id)]);
    const back = new Set((b.data || []).map(x => x.follower_id)), ids = (a.data || []).map(x => x.following_id).filter(id => back.has(id));
    const r = ids.length ? await sb.from('profiles').select(COLS).in('id', ids).order('full_name') : { data: [] };
    friends = r.data || [];
    if ($('#cmq')) cmPeople($('#cmq').value);
  };
  let seq = 0;
  window.cmPeople = async function (v) {
    const q = v.trim().toLowerCase().replace(/[,()*%\\"]/g, ''), mine = ++seq;
    list(q);
    if (q.length < 2) return;
    const { data } = await sb.from('profiles').select(COLS).neq('id', me.id).or(`username.ilike.*${q}*,full_name.ilike.*${q}*`).limit(15);
    const box = $('#cmfound'); if (!box || mine !== seq) return;
    const others = (data || []).filter(p => !friends.some(f => f.id === p.id)), start = shown.length;
    shown = shown.concat(others);
    if (others.length) box.insertAdjacentHTML('beforeend', '<div class="h2s">Other people</div>' + others.map((p, i) => row(p, start + i, true)).join(''));
    else if (!start) box.innerHTML = '<p class="co">No one found.</p>';
  };
  window.cmAddFriend = async function (i, btn) {
    btn.disabled = true;
    const { error } = await sb.from('follows').insert({ follower_id: me.id, following_id: shown[i].id });
    btn.textContent = error && error.code !== '23505' ? 'Try again' : 'Added';
    btn.disabled = btn.textContent === 'Added';
  };
  window.cmShareAt = async function (i) {
    const p = shown[i];
    closeNew();
    const { data, error } = await sb.from('community_messages').insert({ community_id: GC.c.id, sender_id: me.id, body: '👤 ' + p.full_name, extra: { type: 'contact', id: p.id, name: p.full_name, username: p.username } }).select('id,sender_id,body,image_url,file_url,audio_url,extra,reply_to,created_at,edited_at').single();
    if (error) { toast('Not sent: ' + error.message); return; }
    await gcAdd(data);
  };
})();

/* ===== Attach menu C: quiet drawer with Share and Create tabs ===== */
(function () {
  const D = { gig: 'M3 8h18v12H3zM9 8V4h6v4M3 13h18', poll: 'M5 20V11M12 20V4M19 20v-6', event: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', img: 'M4 5h16v14H4zM4 17l5-5 4 4 3-3 4 4', cam: 'M3 8h4l2-3h6l2 3h4v12H3zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', doc: 'M6 3h8l5 5v13H6zM14 3v5h5', mic: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3', contact: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-7 15-7 16 0' };
  const SETS = { Share: [['img', 'Photo'], ['cam', 'Camera'], ['doc', 'File'], ['mic', 'Voice'], ['contact', 'Contact']], Create: [['gig', 'Gig Card'], ['poll', 'Poll'], ['event', 'Event']] };
  window.cmTab = function (name) {
    const box = $('#cmpanel'); if (!box) return;
    const tabs = Object.keys(SETS).map(t => `<button type="button" class="pb" onclick="cmTab('${t}')" style="font-size:13px;color:${t === name ? '#D4A24C' : '#A9B6C9'};font-weight:${t === name ? 600 : 400};border-bottom:2px solid ${t === name ? '#D4A24C' : 'transparent'}">${t}</button>`).join('');
    const items = SETS[name].map(a => `<button type="button" class="pb" onclick="cmStudio('${a[0]}')" style="display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;min-width:56px;color:#F2F5FA"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2F5FA" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${D[a[0]]}"/></svg>${a[1]}</button>`).join('');
    box.innerHTML = `<div style="margin-bottom:8px;background:#14233A;border-radius:20px 20px 0 0;padding:4px 8px 8px"><div style="display:flex;justify-content:center;gap:24px">${tabs}</div><div style="display:flex;justify-content:space-around;padding-top:8px">${items}</div></div>`;
  };
  window.cmAttach = function () {
    const box = $('#cmpanel'); if (!box) return;
    if (box.innerHTML) box.innerHTML = ''; else cmTab('Share');
  };
})();

/* ===== Profile card C: the member pass ===== */
(function () {
  const G = '#D4A24C', BG = '#0A1423', BAR = '#14233A';
  window.cmMember = async function (uid) {
    if (uid === me.id) { openUser(uid); return; }
    const p = gcP(uid), role = gcRole(uid), mine = gcRole(me.id), owner = GC.c.creator_id === me.id;
    const [h, f] = await Promise.all([sb.from('profiles').select('headline').eq('id', uid).maybeSingle(), sb.from('follows').select('following_id').eq('follower_id', me.id).eq('following_id', uid)]);
    const follows = !!(f.data && f.data.length);
    const canRemove = role !== 'creator' && (owner || (mine === 'admin' && role === 'member'));
    const pill = (t, fn, gold) => `<button type="button" class="pb" onclick="${fn}" style="flex:1;border-radius:12px;background:${gold ? G : BG};color:${gold ? BG : '#fff'};font-weight:600;font-size:13px">${t}</button>`;
    const stub = (t, fn, color) => `<button type="button" class="pb" onclick="${fn}" style="color:${color};font-size:13px">${t}</button>`;
    const label = role === 'creator' ? 'Creator' : role === 'admin' ? 'Admin' : 'Member';
    sheetOpen(`<div style="display:flex;gap:14px;align-items:center;padding-bottom:14px"><span class="av" style="width:64px;height:64px;border-radius:20px;flex:none">${avt(p.avatar_url, p.full_name)}</span><div style="flex:1;min-width:0"><b style="font-size:17px">${esc(p.full_name)}</b><div class="co" style="font-size:12px">${['@' + esc(p.username || ''), h.data && h.data.headline ? esc(h.data.headline) : '', label].filter(Boolean).join(' · ')}</div></div><button type="button" class="pb" style="font-size:12px;color:${G}" onclick="cmFollow('${uid}',${follows})">${follows ? 'Following' : 'Follow'}</button></div><div style="display:flex;gap:8px">${pill('Message', `closeNew();openChat('${uid}')`)}${pill('Book me', `closeNew();cmBook('${uid}')`, true)}${pill('Profile', `closeNew();openUser('${uid}')`)}</div>`
      + (canRemove || (owner && role !== 'creator') ? `<div style="border-top:2px dashed #2F4468;margin-top:14px;display:flex;justify-content:space-between">${owner ? stub(role === 'admin' ? 'Remove as admin' : 'Make group admin', `gcSetRole('${uid}','${role === 'admin' ? 'member' : 'admin'}')`, '#fff') : '<span></span>'}${canRemove ? stub('Remove from group', `cmKickAsk('${uid}')`, '#FF8A8A') : ''}</div>` : ''));
    const sh = document.querySelector('.sh'); if (sh) { sh.style.background = BAR; sh.style.borderRadius = '24px'; sh.style.margin = '0 12px 14px'; }
  };
  window.cmKickAsk = uid => { closeNew(); sheetOpen(`<h3>Remove ${esc(gcP(uid).full_name)} from this group?</h3><button class="btn" style="margin:12px 0 8px" onclick="cmKick('${uid}')">Remove</button><button class="btn o" onclick="closeNew()">Cancel</button>`); };
  window.cmKick = async function (uid) {
    closeNew();
    const { data, error } = await sb.from('community_members').delete().eq('community_id', GC.c.id).eq('user_id', uid).select('user_id');
    if (error || !data || !data.length) { toast('Could not remove this member'); return; }
    toast('Member removed'); gcRefresh();
  };
})();
