/* Group screens, drawn to the approved prototype */
(function () {
  const G = '#C8963E', N = '#0A1423', S = '#14233A', P = '#E8A5B4', M = '#A9B6C9';
  const css = document.createElement('style');
  css.textContent = `body:has(#chead) .hd{display:none!important}body.gcchat nav{display:none}
.gx{min-width:44px;height:44px;border:0;border-radius:16px;background:${S};color:#fff;font:inherit;font-size:22px;cursor:pointer}
#cmsgs{padding:14px 14px 100px}.g-row{display:flex;gap:8px;align-items:flex-end;margin-top:12px}
#cmsgs .g-row .mb{max-width:270px;margin:0;padding:10px 14px;border:0;border-radius:24px 24px 24px 6px;background:${S};color:#F2F5FA;white-space:pre-wrap;word-break:break-word}
#cmsgs .g-row.me{justify-content:flex-end}#cmsgs .g-row.me .mb{border-radius:24px 24px 6px 24px;background:${G};color:${N}}
#gbar{left:12px;right:12px;width:auto;max-width:456px;margin:0 auto;transform:none;bottom:calc(14px + env(safe-area-inset-bottom,0px));background:${S};border:0;border-radius:30px;padding:8px;position:fixed}
#gbar .crow{display:flex;gap:6px;align-items:flex-end}#gbar textarea{border:0;background:transparent;color:#fff;min-height:44px}
.g-card{margin:10px 14px;padding:14px;border-radius:24px;background:${S};color:#F2F5FA}.g-card>b{color:${P};display:block;margin-bottom:10px}`;
  document.head.appendChild(css);
  const isAdmin = () => GC.c.creator_id === me.id || ['admin', 'creator'].includes(gcRole(me.id));
  const face = (c, size) => `<div style="width:${size}px;height:${size}px;flex:none;border-radius:${Math.round(size / 3)}px;border:2px solid ${G};background:${S} ${c.avatar_url ? `url('${esc(c.avatar_url)}') center/cover` : ''};color:#fff;display:flex;align-items:center;justify-content:center;font-size:${size / 2.5}px;font-weight:700">${c.avatar_url ? '' : esc(c.name[0].toUpperCase())}</div>`;
  const rich = t => esc(t).replace(/(^|\s)@([a-z0-9._]+)/gi, `$1<b style="color:${P}">@$2</b>`);
  window.cmBack = () => { if (GC.tab !== 'chat' && gcMember()) gcTab('chat'); else { tab = 'comm'; draw(); } };

  window.gcHead = function () {
    const h = $('#chead'), c = GC.c; if (!h || !c) return;
    if (GC.tab === 'members') { h.innerHTML = ''; return; }
    const n = GC.members.length, pin = c.pinned_message_id && gcMember() ? GC.msgs.find(m => m.id == c.pinned_message_id) : null;
    h.innerHTML = `<div style="position:sticky;top:0;display:flex;gap:10px;align-items:center;padding:18px 14px;border-radius:0 0 32px 32px;background:linear-gradient(130deg,#7A4660,${S});color:#fff"><button class="gx" aria-label="Back" onclick="cmBack()">‹</button>${face(c, 52)}<div onclick="gcTab('members')" style="flex:1;min-width:0"><b style="font-size:17px">${esc(c.name)}</b><small style="display:block">${n} member${n == 1 ? '' : 's'}${GC.tab === 'posts' ? ' · Posts' : ''}</small></div>${gcMember() ? '' : `<button class="btn" style="width:auto" onclick="toggleJoin(${c.id})">Join</button>`}<button class="gx" aria-label="Group info" onclick="gcTab('members')">⋯</button></div>`
      + (c.pinned_message_id && gcMember() && GC.tab === 'chat' ? `<div onclick="${pin ? `jumpTo(${pin.id})` : ''}" style="margin:12px 14px 0;padding:10px 14px;border-radius:18px;border:1px solid ${G};font-size:13px"><b style="color:${G}">Pinned</b> · ${pin ? esc(pin.body || 'Photo') : 'Earlier message'}</div>` : '')
      + (GC.tab === 'posts' && gcMember() ? `<div style="padding:10px 14px"><button class="btn" onclick="openNew(${c.id})">Post here</button></div>` : '');
  };

  const sticky = () => { const h = $('#chead'); if (h) h.style.cssText = 'position:sticky;top:0;z-index:30;background:var(--bg)'; };

  window.gcDraw = function (keep, force) {
    const g = $('#cmsgs'); if (!g || GC.tab !== 'chat') return;
    const near = innerHeight + scrollY >= document.body.scrollHeight - 220;
    let day = '', prev = null;
    g.innerHTML = GC.msgs.map(m => {
      let h = '';
      const d = new Date(m.created_at).toDateString();
      if (d !== day) { day = d; prev = null; h += `<div class="dsep">${dayLbl(m.created_at)}</div>`; }
      const mine = m.sender_id == me.id, p = gcP(m.sender_id), r = gcRole(m.sender_id), first = prev !== m.sender_id;
      prev = m.sender_id;
      const q = m.reply_to ? GC.msgs.find(x => x.id == m.reply_to) : null, gr = {};
      (GC.reacts[m.id] || []).forEach(x => { gr[x.emoji] = (gr[x.emoji] || 0) + 1; });
      const ext = m.file_url ? m.file_url.split('.').pop().toUpperCase() : '';
      const body = cmExtra(m) || (m.file_url
        ? `<div onclick="event.stopPropagation();docOpen('community-chat','${esc(m.file_url)}')" style="display:flex;gap:10px;align-items:center;cursor:pointer"><span style="padding:10px 8px;border-radius:12px;background:${P};color:${N};font-size:12px;font-weight:700">${esc(ext)}</span><span>${esc(m.body.replace('📎 ', ''))}</span></div>`
        : (mine ? esc(m.body) : rich(m.body)));
      const face34 = mine ? '' : `<div class="av" style="width:34px;height:34px;border-radius:12px;flex:none;visibility:${first ? 'visible' : 'hidden'}">${avt(p.avatar_url, p.full_name)}</div>`;
      return h + `<div class="mr g-row ${mine ? 'me' : ''}" data-id="${m.id}">${face34}<div class="mb ${mine ? 'me' : ''}">`
        + (!mine && first ? `<b style="display:block;font-size:12px;color:${P}">${esc(p.full_name)}${r === 'creator' ? ' · Creator' : r === 'admin' ? ' · Admin' : ''}</b>` : '')
        + (q ? `<div class="rq" onclick="jumpTo(${q.id})"><b>${q.sender_id == me.id ? 'You' : esc(gcP(q.sender_id).full_name)}</b><span>${esc(gcPrev(q))}</span></div>` : '')
        + (m.image_url ? `<img class="mi" src="${esc(GC.urls[m.image_url] || '')}" alt="" onclick="gcOpenImg('${esc(m.image_url)}')">` : '')
        + body + `<small class="mt">${m.edited_at ? 'edited · ' : ''}${fmtT(m.created_at)}</small>`
        + Object.entries(gr).map(([e, n]) => `<span onclick="gcReact(${m.id},'${e}')" style="margin-right:6px;font-size:12px">${e} ${n > 1 ? n : ''}</span>`).join('') + '</div></div>';
    }).join('') || '<p class="co" style="text-align:center;padding:30px">No messages yet. Say hello 👋</p>';
    sticky();
    if (force || (!keep && near)) scrollTo(0, document.body.scrollHeight);
  };

  window.gcBar = function () {
    GC.cs = gcCanSend();
    if (!GC.cs) return `<div class="cbar" id="gbar"><div class="co" style="text-align:center;padding:8px">${GC.c.is_locked ? 'This community is locked.' : 'Only admins can send messages.'}</div></div>`;
    return `<div class="cbar" id="gbar"><div id="gpre"></div><div class="crow"><button class="gx" aria-label="Attach" onclick="$('#gca').click()">+</button><textarea class="fi" id="gi" rows="1" placeholder="Message the group" maxlength="2000" enterkeyhint="enter" style="flex:1;min-width:0;resize:none" oninput="this.style.height='auto';this.style.height=Math.min(this.scrollHeight,140)+'px'"></textarea><button aria-label="Send" onclick="gcSend()" style="width:48px;height:48px;border:0;border-radius:18px;background:${G};color:${N};font-size:20px">➤</button></div><input type="file" id="gca" accept="${DOC_ACCEPT}" hidden onchange="gcPickAtt(this)"></div>`;
  };

  window.gcMembersView = function () {
    const f = $('#feed'), c = GC.c; if (!f || !c) return;
    const adm = isAdmin(), owner = c.creator_id === me.id, rank = { creator: 0, admin: 1, member: 2 };
    const act = (t, fn) => `<button class="gx" style="flex:1;font-size:14px" onclick="${fn}">${t}</button>`;
    const sw = (t, on, patch) => `<div style="display:flex;align-items:center;margin-top:8px"><span style="flex:1">${t}</span><button aria-pressed="${on}" aria-label="${t}" onclick='gcSet(${patch})' style="width:52px;height:30px;border:0;border-radius:15px;background:${on ? G : '#41516B'};color:${N};text-align:${on ? 'right' : 'left'}">●</button></div>`;
    const docs = GC.msgs.filter(m => m.file_url || m.image_url).slice(-8).reverse();
    const list = [...GC.members].sort((a, b) => rank[gcRole(a.user_id)] - rank[gcRole(b.user_id)]);
    f.innerHTML = `<div style="position:relative;text-align:center;padding:24px 14px 18px;border-radius:0 0 40px 40px;background:linear-gradient(150deg,${P},#7A4660 60%,${S});color:#fff"><button class="gx" aria-label="Back" onclick="cmBack()" style="position:absolute;left:14px;top:14px">‹</button><div style="display:inline-block;position:relative">${face(c, 108)}${adm ? `<button aria-label="Change group photo" onclick="cmEdit()" style="position:absolute;right:-12px;bottom:-8px;width:44px;height:44px;border:0;border-radius:16px;background:${G};color:${N};font-size:20px">✎</button>` : ''}</div><b style="display:block;font-size:22px;margin-top:10px">${esc(c.name)}</b><div style="font-size:13px">${esc(c.description || '')}</div></div>`
      + `<div style="display:flex;gap:8px;margin:12px 14px">${adm ? act('Add member', 'cmAdd()') : ''}${act('Invite link', 'cmInvite()')}${adm ? act('Edit info', 'cmEdit()') : ''}${act('Posts', "gcTab('posts')")}</div>`
      + (owner ? `<div class="g-card"><b>Admin controls</b>${sw('Only admins can send messages', c.messaging_mode === 'admins_only', JSON.stringify({ messaging_mode: c.messaging_mode === 'admins_only' ? 'everyone' : 'admins_only' }))}${sw('Lock community', !!c.is_locked, JSON.stringify({ is_locked: !c.is_locked }))}</div>` : '')
      + (docs.length && gcMember() ? `<div class="g-card"><b>Media and documents</b><div style="display:flex;gap:8px;overflow-x:auto">${docs.map(m => m.image_url ? `<img alt="" src="${esc(GC.urls[m.image_url] || '')}" onclick="gcOpenImg('${esc(m.image_url)}')" style="width:64px;height:64px;border-radius:14px;object-fit:cover">` : `<button class="gx" style="width:64px;height:64px;font-size:12px;background:#2A3F63" onclick="docOpen('community-chat','${esc(m.file_url)}')">${esc(m.file_url.split('.').pop().toUpperCase())}</button>`).join('')}</div></div>` : '')
      + `<div class="g-card"><b>Members · ${list.length}</b>${list.map(m => { const p = gcP(m.user_id), r = gcRole(m.user_id); return `<div onclick="gcMemberSheet('${esc(m.user_id)}')" style="display:flex;gap:10px;align-items:center;padding:6px 0"><div class="av" style="width:36px;height:36px;border-radius:13px">${avt(p.avatar_url, p.full_name)}</div><b style="flex:1">${esc(p.full_name)}</b><span style="font-size:12px;color:${G}">${r === 'creator' ? 'Creator' : r === 'admin' ? 'Admin' : ''}</span></div>`; }).join('')}</div>`
      + `<div style="padding:0 14px 90px">${owner ? `<button class="lk" onclick="delComm(${c.id})">Delete this community</button>` : gcMember() ? `<button class="btn o" onclick="toggleJoin(${c.id})">Leave community</button>` : ''}</div>`;
  };

  window.cmInvite = function () {
    const url = location.origin + location.pathname + '?join=' + GC.c.id;
    if (navigator.share) navigator.share({ title: GC.c.name, url }).catch(() => {});
    else navigator.clipboard.writeText(url).then(() => toast('Invite link copied'));
  };
  window.cmAdd = () => sheetOpen('<h3>Add member</h3><input class="fi" placeholder="Search name or username" oninput="cmFind(this.value)" style="margin:8px 0"><div id="cmfound" style="max-height:50vh;overflow:auto"></div>');
  window.cmFind = async function (v) {
    const q = v.trim().replace(/[,()*%\\"]/g, ''); if (q.length < 2) return;
    const { data } = await sb.from('profiles').select('id,full_name,username,avatar_url').or(`username.ilike.*${q}*,full_name.ilike.*${q}*`).limit(10);
    const box = $('#cmfound'); if (!box) return;
    box.innerHTML = (data || []).filter(p => !GC.members.some(m => m.user_id === p.id)).map(p => `<div class="lr" onclick="cmPut('${p.id}')"><div class="av">${avt(p.avatar_url, p.full_name)}</div><b>${esc(p.full_name)}</b></div>`).join('') || '<p class="co">No one to add.</p>';
  };
  window.cmPut = async function (id) {
    const { error } = await sb.rpc('cm_add', { p_c: GC.c.id, p_user: id });
    closeNew();
    if (error) { toast(error.message); return; }
    toast('Member added'); gcRefresh();
  };

  const menu = window.gcShowPick;
  window.gcShowPick = function (r, id) {
    menu(r, id);
    const pa = document.querySelector('#pick .pa'), m = GC.msgs.find(x => x.id == id);
    if (!pa || !m || m.sender_id != me.id || !m.body || m.file_url || m.audio_url || m.extra || Date.now() - new Date(m.created_at) > 9e5 || !gcCanSend()) return;
    const d = document.createElement('div');
    d.textContent = 'Edit';
    d.onclick = () => { closePick(); sheetOpen(`<h3>Edit message</h3><textarea class="fi" id="gem" rows="4" maxlength="2000" style="margin-bottom:10px">${esc(m.body)}</textarea><button class="btn" onclick="cmSaveMsg(${m.id})">Save</button>`); };
    pa.appendChild(d);
  };
  window.cmSaveMsg = async function (id) {
    const t = $('#gem').value.trim(); if (!t) { toast('Message cannot be empty'); return; }
    const { error } = await sb.rpc('cm_edit', { p_id: id, p_body: t });
    if (error) { toast(error.message); return; }
    closeNew();
    const m = GC.msgs.find(x => x.id == id);
    if (m) { m.body = t; m.edited_at = new Date().toISOString(); gcDraw(true); }
  };

  let live = null;
  const subscribe = window.gcSubscribe;
  window.gcSubscribe = function (id) {
    subscribe(id);
    if (live) sb.removeChannel(live);
    live = sb.channel('gc-edit-' + id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'community_messages', filter: 'community_id=eq.' + id }, p => {
      const m = GC.msgs.find(x => x.id == p.new.id);
      if (m) { m.body = p.new.body; m.edited_at = p.new.edited_at; gcDraw(true); }
    }).subscribe();
  };

  /* open an invite link once the person is signed in */
  const join = Number(new URLSearchParams(location.search).get('join'));
  if (join) {
    const wait = setInterval(() => {
      if (typeof step !== 'undefined' && step === 'app' && me) { clearInterval(wait); history.replaceState(history.state, '', location.pathname); openCommunity(join); }
    }, 500);
  }
})();
