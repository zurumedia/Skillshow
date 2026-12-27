/* Voice notes, polls, events, mentions, typing, and the "Your circles" screen */
(function () {
  const G = '#C8963E', N = '#0A1423', S = '#14233A', P = '#E8A5B4';
  const COLS = 'id,sender_id,body,image_url,file_url,audio_url,extra,reply_to,created_at,edited_at';
  const TOPICS = ['Fashion', 'Photography', 'Tech', 'Business', 'Music'];
  let votes = [];
  const pill = (t, fn, on) => `<button onclick="${fn}" style="min-height:44px;padding:0 18px;border:0;border-radius:22px;background:${on ? G : '#0A1423'};color:${on ? N : '#fff'};font:inherit;font-weight:700;flex:none">${t}</button>`;

  /* message types */
  window.cmExtra = function (m) {
    if (m.audio_url) return pill('▶ Voice note', `cmPlay(this,'${esc(m.audio_url)}')`, true);
    const x = m.extra; if (!x) return '';
    const all = votes.filter(v => v.message_id == m.id), mine = all.find(v => v.user_id === me.id);
    if (x.type === 'poll') return `<b>${esc(x.q)}</b>` + x.options.map((o, i) => {
      const pc = all.length ? Math.round(all.filter(v => v.choice === i).length / all.length * 100) : 0;
      return `<div onclick="event.stopPropagation();cmVote(${m.id},${i})" style="margin-top:6px;padding:10px 12px;border-radius:14px;cursor:pointer;color:#fff;border:1px solid ${mine && mine.choice === i ? G : 'transparent'};background:linear-gradient(90deg,#4A3B22 ${pc}%,${N} ${pc}%)">${esc(o)} · ${pc}%</div>`;
    }).join('');
    return `<b>📅 ${esc(x.title)}</b><div style="font-size:12px;margin:4px 0 8px">${esc(new Date(x.when).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))} · ${all.length} going</div>` + pill(mine ? 'Going ✓' : 'RSVP', `event.stopPropagation();cmVote(${m.id},0)`, !mine);
  };
  window.cmPlay = async function (btn, path) {
    const { data, error } = await sb.storage.from('community-chat').createSignedUrl(path, 3600);
    if (error) { toast('Could not play it'); return; }
    btn.outerHTML = `<audio controls autoplay src="${esc(data.signedUrl)}" style="max-width:220px"></audio>`;
  };
  async function loadVotes() {
    const ids = GC.msgs.filter(m => m.extra).map(m => m.id);
    if (!ids.length) return;
    const { data } = await sb.from('community_votes').select('message_id,user_id,choice').in('message_id', ids);
    votes = data || []; gcDraw(true);
  }
  window.cmVote = async function (id, i) {
    const old = votes.find(v => v.message_id == id && v.user_id === me.id);
    if (old) await sb.from('community_votes').delete().eq('message_id', id).eq('user_id', me.id);
    if (!old || old.choice !== i) { const { error } = await sb.from('community_votes').insert({ message_id: id, user_id: me.id, choice: i }); if (error) toast('Could not save your answer'); }
    loadVotes();
  };
  async function send(row) {
    const { data, error } = await sb.from('community_messages').insert(Object.assign({ community_id: GC.c.id, sender_id: me.id }, row)).select(COLS).single();
    if (error) { toast('Not sent: ' + error.message); return; }
    closeNew(); await gcAdd(data); loadVotes();
  }

  /* attach menu */
  window.cmAttach = () => sheetOpen('<h3>Share</h3>' + [['Photo or document', "closeNew();$('#gca').click()"], ['Voice note', 'cmVoice()'], ['Poll', 'cmPoll()'], ['Event', 'cmEvent()']].map(a => `<button class="btn o" style="margin-top:8px" onclick="${a[1]}">${a[0]}</button>`).join(''));
  window.cmPoll = () => { closeNew(); sheetOpen('<h3>New poll</h3><input class="fi" id="pq" placeholder="Question" maxlength="150" style="margin:8px 0">' + [1, 2, 3, 4].map(i => `<input class="fi po" placeholder="Option ${i}${i > 2 ? ' (optional)' : ''}" maxlength="60" style="margin-bottom:8px">`).join('') + '<button class="btn" onclick="cmSendPoll()">Send poll</button>'); };
  window.cmSendPoll = () => {
    const q = $('#pq').value.trim(), options = [...document.querySelectorAll('.po')].map(x => x.value.trim()).filter(Boolean);
    if (!q || options.length < 2) { toast('Add a question and two options'); return; }
    send({ body: '📊 ' + q, extra: { type: 'poll', q, options } });
  };
  window.cmEvent = () => { closeNew(); sheetOpen('<h3>New event</h3><input class="fi" id="et" placeholder="Event name" maxlength="100" style="margin:8px 0"><input class="fi" id="ew" type="datetime-local" style="margin-bottom:8px"><button class="btn" onclick="cmSendEvent()">Send event</button>'); };
  window.cmSendEvent = () => {
    const title = $('#et').value.trim(), when = $('#ew').value;
    if (!title || !when) { toast('Add a name and a time'); return; }
    send({ body: '📅 ' + title, extra: { type: 'event', title, when: new Date(when).toISOString() } });
  };
  let rec = null, keep = false;
  window.cmVoice = async function () {
    closeNew();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [], id = GC.c.id;
      rec = new MediaRecorder(stream); keep = false;
      rec.ondataavailable = e => parts.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        if (!keep || GC.c.id !== id) return;
        const type = (rec.mimeType || 'audio/webm').split(';')[0], path = id + '/' + me.id + '/' + Date.now() + '.' + type.split('/')[1];
        const up = await sb.storage.from('community-chat').upload(path, new Blob(parts, { type }), { contentType: type });
        if (up.error) { toast('Voice note not sent'); return; }
        send({ body: '🎤 Voice note', audio_url: path });
      };
      rec.start();
      sheetOpen('<h3>Recording…</h3><button class="btn" style="margin:12px 0 8px" onclick="cmStop(true)">Send voice note</button><button class="btn o" onclick="cmStop(false)">Cancel</button>');
      const watch = setInterval(() => { if (rec.state === 'inactive') clearInterval(watch); else if (!document.querySelector('.sh')) { rec.stop(); clearInterval(watch); } }, 500);
    } catch (e) { toast('Allow the microphone to record'); }
  };
  window.cmStop = ok => { keep = ok; if (rec && rec.state !== 'inactive') rec.stop(); closeNew(); };

  /* mentions, typing, attach button */
  let room = null, sent = 0, clear;
  const bar = window.gcBar;
  window.gcBar = () => bar().replace(`onclick="$('#gca').click()"`, 'onclick="cmAttach()"').replace('<div class="crow">', '<div id="cmhint" style="font-size:12px;color:#A9B6C9;overflow-x:auto;white-space:nowrap"></div><div class="crow">').replace('oninput="', 'oninput="cmTyped(this);');
  window.cmTyped = function (el) {
    const at = /@([a-z0-9._]*)$/i.exec(el.value.slice(0, el.selectionStart));
    const box = $('#cmhint');
    if (box) box.innerHTML = at ? GC.members.map(m => gcP(m.user_id)).filter(p => p.username && p.username.startsWith(at[1].toLowerCase())).slice(0, 6).map(p => pill('@' + esc(p.username), `cmMention('${esc(p.username)}')`)).join(' ') : '';
    if (room && Date.now() - sent > 2000) { sent = Date.now(); room.send({ type: 'broadcast', event: 'typing', payload: { id: me.id } }); }
  };
  window.cmMention = u => { const el = $('#gi'); el.value = el.value.replace(/@[a-z0-9._]*$/i, '@' + u + ' '); el.focus(); $('#cmhint').innerHTML = ''; };
  const subscribe = window.gcSubscribe;
  window.gcSubscribe = function (id) {
    subscribe(id);
    if (room) sb.removeChannel(room);
    room = sb.channel('typing-' + id).on('broadcast', { event: 'typing' }, m => {
      const box = $('#cmhint'); if (!box || GC.cid !== id) return;
      box.textContent = (gcP(m.payload.id).full_name || 'Someone') + ' is typing…';
      clearTimeout(clear); clear = setTimeout(() => { box.textContent = ''; }, 3000);
    }).subscribe();
    loadVotes(); sb.rpc('cm_read', { p_c: id }).then(() => {});
  };

  /* topic in Edit */
  const edit = window.cmEdit, save = window.cmSave;
  window.cmEdit = function () {
    edit();
    $('#cmsave').insertAdjacentHTML('beforebegin', '<div class="lbl">Topic</div><select class="fi" id="cmtopic" style="margin:6px 0 12px"><option value="">None</option>' + TOPICS.map(t => `<option ${GC.c.topic === t ? 'selected' : ''}>${t}</option>`).join('') + '</select>');
  };
  window.cmSave = async function () {
    const topic = $('#cmtopic').value;
    const { error } = await sb.rpc('cm_topic', { p_c: GC.c.id, p_topic: topic });
    if (!error) GC.c.topic = topic;
    return save();
  };

  /* Your circles */
  let info = [], extra = {}, filter = 'For you', q = '', fetched = 0;
  const count = c => (c.community_members[0] || {}).count || 0;
  const shade = c => ['#8A2E45', '#8A6420', '#5A3550', '#4A3B22', '#1F4250'][c.id % 5];
  const pic = c => extra[c.id] && extra[c.id].avatar_url ? `url('${esc(extra[c.id].avatar_url)}') center/cover` : shade(c);
  function fill() {
    const box = document.getElementById('circ'); if (!box) return;
    const found = cl.filter(c => (c.name + ' ' + (c.description || '')).toLowerCase().includes(q.toLowerCase()));
    const mine = found.filter(c => joinedC.has(c.id));
    const live = info.filter(i => i.last_at && mine.some(c => c.id === i.community_id)).sort((a, b) => new Date(b.last_at) - new Date(a.last_at))[0];
    const lc = live && mine.find(c => c.id === live.community_id);
    const rest = found.filter(c => !joinedC.has(c.id) && (filter === 'For you' || (extra[c.id] || {}).topic === filter)).sort((a, b) => count(b) - count(a));
    box.innerHTML = `<div style="display:flex;gap:10px;overflow-x:auto;padding:4px 16px">${mine.map(c => { const u = Number((info.find(i => i.community_id === c.id) || {}).unread || 0); return `<div onclick="openCommunity(${c.id})" style="flex:none;width:76px;text-align:center;position:relative"><div style="width:72px;height:72px;border-radius:26px;border:3px solid ${P};background:${pic(c)};color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700">${(extra[c.id] || {}).avatar_url ? '' : esc(c.name[0].toUpperCase())}</div>${u ? `<span style="position:absolute;right:0;top:0;min-width:22px;border-radius:11px;background:${G};color:${N};font-size:12px;font-weight:700;line-height:22px">${u > 99 ? '99+' : u}</span>` : ''}<div style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</div></div>`; }).join('')}</div>`
      + (lc ? `<div style="margin:12px 16px;padding:16px;border-radius:28px;border:1px solid ${G};background:linear-gradient(130deg,#7A4660,${S});color:#fff"><small style="color:${G};font-weight:700">LIVE CONVERSATION</small><b style="display:block;font-size:19px">${esc(lc.name)}</b><p style="margin:6px 0 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(live.last_name || '')}: ${esc(live.last_body || 'Photo')}</p><button onclick="openCommunity(${lc.id})" style="min-height:44px;padding:0 22px;border:0;border-radius:22px;background:#fff;color:${N};font-weight:700">Jump in</button></div>` : '')
      + `<div style="display:flex;gap:8px;overflow-x:auto;padding:8px 16px">${['For you'].concat(TOPICS).map(t => `<button onclick="cmFilter('${t}')" style="flex:none;min-height:44px;padding:0 16px;border:0;border-radius:22px;background:${filter === t ? P : S};color:${filter === t ? N : '#fff'}">${t}</button>`).join('')}</div>`
      + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:4px 16px 120px">${rest.map(c => `<div onclick="openCommunity(${c.id})" style="min-width:0;height:190px;border-radius:28px;padding:14px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;color:#fff;background:linear-gradient(transparent,${S}),${pic(c)}"><b>${esc(c.name)}</b><small>${count(c)} member${count(c) === 1 ? '' : 's'}</small>${pill('Join', `event.stopPropagation();toggleJoin(${c.id})`, true)}</div>`).join('') || '<p class="co">Nothing to discover here yet.</p>'}</div>`;
  }
  window.cmFilter = t => { filter = t; fill(); };
  window.cmQuery = v => { q = v; fill(); };
  window.drawComms = function () {
    const g = document.getElementById('clist'); if (!g) return;
    const top = document.querySelector('#app .ctop'); if (top) top.style.display = 'none';
    if (!document.getElementById('circ')) {
      q = ''; fetched = 0;
      g.innerHTML = `<div style="display:flex;align-items:center;padding:16px"><div style="flex:1"><h1 style="margin:0;font-size:32px">Your <span style="color:${P}">circles</span></h1><small class="co">Find your people</small></div><button aria-label="Create community" onclick="newComm()" style="width:52px;height:52px;border:0;border-radius:19px;background:${G};color:${N};font-size:28px">+</button></div><div style="padding:0 16px 8px"><input class="fi" placeholder="Search circles" oninput="cmQuery(this.value)" style="border-radius:24px"></div><div id="circ"></div>`;
    }
    fill();
    if (Date.now() - fetched < 4000) return;
    fetched = Date.now();
    Promise.all([sb.rpc('cm_home'), sb.from('communities').select('id,avatar_url,topic')]).then(([a, b]) => {
      info = a.data || []; extra = {}; (b.data || []).forEach(x => { extra[x.id] = x; }); fill();
    });
  };
})();
