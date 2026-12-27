/* Documents in chats, group composer, and a better community list */
(function () {
  const TYPES = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', txt: 'text/plain', csv: 'text/csv', zip: 'application/zip' };
  window.DOC_ACCEPT = 'image/*,' + Object.keys(TYPES).map(x => '.' + x).join(',');
  const extOf = f => (f.name.split('.').pop() || '').toLowerCase();

  window.docLink = (bucket, m) => `<span onclick="event.stopPropagation();docOpen('${bucket}','${esc(m.file_url)}')" style="display:block;cursor:pointer;text-decoration:underline;word-break:break-word">${esc(m.body)}</span>`;
  window.docOpen = async function (bucket, path) {
    const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 120, { download: true });
    if (error) { toast('Could not open the file'); return; }
    location.href = data.signedUrl;
  };

  async function sendDoc(bucket, folder, file, save) {
    const ext = extOf(file);
    if (!TYPES[ext]) { toast('Send a PDF, Word, Excel, PowerPoint, text or ZIP file'); return; }
    if (file.size > 10 * 1024 * 1024) { toast('File is too large (max 10 MB)'); return; }
    toast('Sending file…');
    const path = folder + '/' + Date.now() + '.' + ext;
    const up = await sb.storage.from(bucket).upload(path, file, { contentType: TYPES[ext] });
    if (up.error) { toast('File not sent: ' + up.error.message); return; }
    try { await save(path, ('📎 ' + file.name).slice(0, 200)); } catch (e) { toast('File not sent: ' + (e.message || e)); }
  }

  const photo = window.pickAtt;
  window.pickAtt = function (inp) {
    const f = inp.files[0];
    if (!f || f.type.startsWith('image/')) return photo(inp);
    inp.value = '';
    sendDoc('chat', me.id, f, (path, name) => postMsg({ body: name, file_url: path }));
  };
  const groupPhoto = window.gcPickAtt;
  window.gcPickAtt = function (inp) {
    const f = inp.files[0];
    if (!f || f.type.startsWith('image/')) return groupPhoto(inp);
    inp.value = '';
    if (!gcCanSend()) return;
    sendDoc('community-chat', GC.c.id + '/' + me.id, f, async (path, name) => {
      const { data, error } = await sb.from('community_messages').insert({ community_id: GC.c.id, sender_id: me.id, body: name, file_url: path })
        .select('id,sender_id,body,image_url,file_url,audio_url,extra,reply_to,created_at,edited_at').single();
      if (error) throw error;
      await gcAdd(data);
    });
  };

  /* group composer: Enter makes a new line, only the send icon sends */
  const bar = window.gcBar;
  window.gcBar = function () {
    return bar().replace(/<input class="fi" id="gi"[^>]*>/, '<textarea class="fi" id="gi" rows="1" placeholder="Message…" maxlength="2000" enterkeyhint="enter" style="flex:1;min-width:0;resize:none" oninput="this.style.height=\'auto\';this.style.height=Math.min(this.scrollHeight,160)+\'px\'"></textarea>')
      .replace('accept="image/*"', 'accept="' + DOC_ACCEPT + '"');
  };

  /* community list: search, yours first, then discover */
  let q = '';
  function row(c) {
    const n = (c.community_members[0] || {}).count || 0, j = joinedC.has(c.id);
    return `<div class="lr" onclick="openCommunity(${c.id})"><div class="av" style="background:${CC[c.id % 5]};color:#fff">${esc(c.name[0].toUpperCase())}</div><div style="flex:1;min-width:0"><b>${esc(c.name)}</b><small>${n} member${n == 1 ? '' : 's'}${c.description ? ' · ' + esc(c.description) : ''}</small></div><button class="jb ${j ? 'j' : ''}" onclick="event.stopPropagation();toggleJoin(${c.id})">${j ? 'Joined' : 'Join'}</button></div>`;
  }
  function fill() {
    const box = document.getElementById('cmres');
    if (!box) return;
    const found = cl.filter(c => (c.name + ' ' + (c.description || '')).toLowerCase().includes(q.toLowerCase()));
    const group = (title, items) => items.length ? `<div class="h2s">${title}</div>` + items.map(row).join('') : '';
    box.innerHTML = group('Your communities', found.filter(c => joinedC.has(c.id))) +
      group('Discover', found.filter(c => !joinedC.has(c.id)).sort((a, b) => ((b.community_members[0] || {}).count || 0) - ((a.community_members[0] || {}).count || 0))) ||
      '<p class="co" style="padding:30px 20px;text-align:center">No communities found.</p>';
  }
  window.cmSearch = v => { q = v; fill(); };
  window.drawComms = function () {
    const g = document.getElementById('clist');
    if (!g) return;
    if (!document.getElementById('cmres')) { q = ''; g.innerHTML = '<div style="padding:4px 14px"><input class="fi" placeholder="Search communities" oninput="cmSearch(this.value)"></div><div id="cmres"></div>'; }
    fill();
  };
})();

/* Stage 1: group photo, edit info, pinned message, shared files */
(function () {
  const isAdmin = () => GC.c && (GC.c.creator_id === me.id || ['admin', 'creator'].includes(gcRole(me.id)));
  const face = (c, size) => c.avatar_url
    ? `<img src="${esc(c.avatar_url)}" alt="" style="width:${size}px;height:${size}px;object-fit:cover;border-radius:${size / 3}px;border:2px solid #C8963E;flex:none">`
    : `<div class="av" style="width:${size}px;height:${size}px;border-radius:${size / 3}px;background:${CC[c.id % 5]};color:#fff;border:2px solid #C8963E">${esc(c.name[0].toUpperCase())}</div>`;

  window.gcHead = function () {
    const h = $('#chead'), c = GC.c; if (!h || !c) return;
    const n = GC.members.length, j = gcMember();
    const t = (k, l) => `<div class="${GC.tab == k ? 'on' : ''}" onclick="gcTab('${k}')">${l}</div>`;
    const note = c.is_locked ? ' · Locked' : c.messaging_mode == 'admins_only' ? ' · Admins only' : '';
    const pin = c.pinned_message_id && j ? GC.msgs.find(m => m.id == c.pinned_message_id) : null;
    h.innerHTML = `<div style="display:flex;gap:12px;align-items:center;padding:14px;border-radius:0 0 28px 28px;background:linear-gradient(130deg,#7A4660,#14233A);color:#fff"><div onclick="gcTab('members')" style="display:flex;gap:12px;align-items:center;flex:1;min-width:0;cursor:pointer">${face(c, 52)}<div style="min-width:0"><b style="font-size:18px">${esc(c.name)}</b><small style="display:block">${n} member${n == 1 ? '' : 's'}${note}</small></div></div>${j ? '' : `<button class="btn" style="width:auto;padding:10px 16px" onclick="toggleJoin(${c.id})">Join</button>`}</div>`
      + (c.pinned_message_id && j && GC.tab == 'chat' ? `<div onclick="${pin ? `jumpTo(${pin.id})` : ''}" style="margin:10px 14px 0;padding:10px 14px;border-radius:16px;border:1px solid #C8963E;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b style="color:#C8963E">Pinned</b> · ${pin ? esc(pin.body || 'Photo') : 'Earlier message'}</div>` : '')
      + `<div class="jsg">${t('chat', 'Chat')}${t('posts', 'Posts')}${t('members', 'Info')}</div>`
      + (GC.tab == 'posts' && j ? `<div class="row" style="padding:10px 14px"><button class="btn" onclick="openNew(${c.id})">Post here</button></div>` : '');
  };

  const menu = window.gcShowPick;
  window.gcShowPick = function (r, id) {
    menu(r, id);
    const pa = document.querySelector('#pick .pa');
    if (!pa || !isAdmin()) return;
    const d = document.createElement('div'), on = GC.c.pinned_message_id == id;
    d.textContent = on ? 'Unpin' : 'Pin';
    d.onclick = async () => {
      closePick();
      const { error } = await sb.rpc('cm_pin', { p_c: GC.c.id, p_msg: on ? null : id });
      if (error) { toast(error.message); return; }
      GC.c.pinned_message_id = on ? null : id; gcHead();
    };
    pa.appendChild(d);
  };

  const members = window.gcMembersView;
  window.gcMembersView = function () {
    members();
    const f = $('#feed'), c = GC.c; if (!f || !c) return;
    const files = GC.msgs.filter(m => m.file_url);
    f.insertAdjacentHTML('afterbegin', `<div style="text-align:center;padding:18px 14px 8px"><div style="display:inline-block">${face(c, 108)}</div>${isAdmin() ? '<button class="btn o" style="margin-top:12px" onclick="cmEdit()">Edit photo and info</button>' : ''}</div>`
      + (files.length && gcMember() ? '<div class="h2s">Shared documents</div><div style="padding:0 14px 10px">' + files.slice(-10).reverse().map(m => docLink('community-chat', m)).join('') + '</div>' : ''));
  };

  window.cmEdit = function () {
    const c = GC.c;
    sheetOpen(`<h3>Edit community</h3><div class="lbl">Group photo</div><input type="file" id="cmpic" accept="image/*" style="margin:6px 0 12px;max-width:100%"><div class="lbl">Name</div><input class="fi" id="cmname" maxlength="60" value="${esc(c.name)}" style="margin:6px 0 12px"><div class="lbl">Description</div><textarea class="fi" id="cmdesc" rows="3" maxlength="300" style="margin:6px 0 12px">${esc(c.description || '')}</textarea><button class="btn" id="cmsave" onclick="cmSave()">Save</button>`);
  };
  window.cmSave = async function () {
    const btn = $('#cmsave'), file = $('#cmpic').files[0], name = $('#cmname').value.trim(), desc = $('#cmdesc').value.trim();
    if (!name) { toast('Give the community a name'); return; }
    btn.disabled = true;
    try {
      let url = null;
      if (file) {
        const path = me.id + '/community-' + GC.c.id + '-' + Date.now() + '.jpg';
        const up = await sb.storage.from('avatars').upload(path, await compress(file), { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
        url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      }
      const { error } = await sb.rpc('cm_update', { p_c: GC.c.id, p_name: name, p_description: desc, p_avatar: url });
      if (error) throw error;
      Object.assign(GC.c, { name, description: desc }, url ? { avatar_url: url } : {});
      closeNew(); gcHead(); gcBody(); toast('Saved');
    } catch (e) { btn.disabled = false; toast('Not saved: ' + (e.message || e)); }
  };

  const upd = window.gcCommUpd;
  window.gcCommUpd = function (n) {
    if (GC.c && GC.c.id == n.id) Object.assign(GC.c, { avatar_url: n.avatar_url, pinned_message_id: n.pinned_message_id });
    upd(n);
  };
})();
