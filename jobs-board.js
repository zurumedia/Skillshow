/* Work board: the job page as tickets grouped by when they were posted */
(function () {
  const G = '#D4A24C', BG = '#0A1423', BAR = '#14233A', M = '#A9B6C9';
  const css = document.createElement('style');
  css.textContent = `body:has(#jbody) #app .ctop,body:has(#jbody) #app .jsg{display:none}
body:has(#jbody) .hd{display:none}
#wb{padding:18px 16px 0;color:#F2F5FA}#jbody{padding-bottom:120px}
#jlist{padding:0 16px}.wbg{margin:14px 0 8px;font-size:12px;font-weight:700;color:${M}}`;
  document.head.appendChild(css);
  const empty = t => `<p class="co" style="padding:30px 0;text-align:center">${t}</p>`;
  const ticket = (j, stub, action) => `<article onclick="openJob(${Number(j.id)})" style="display:flex;margin-bottom:12px;border-radius:16px;background:${BAR};color:#F2F5FA;cursor:pointer;min-height:84px"><div style="width:96px;flex:none;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px;border-right:2px dashed #2F4468;color:${G};font-weight:600;font-size:13px;word-break:break-word">${esc(stub)}</div><div style="flex:1;min-width:0;padding:10px 12px"><b>${esc(j.title)}</b><div style="font-size:12px;color:${M}">${esc([j.company || (j.profiles || {}).full_name, j.location || j.work_mode].filter(Boolean).join(' · '))}</div><div style="text-align:right;font-weight:600;margin-top:4px">${action} ›</div></div></article>`;

  function header() {
    const body = document.getElementById('jbody');
    if (!body) return;
    let el = document.getElementById('wb');
    if (!el) { el = document.createElement('div'); el.id = 'wb'; body.parentNode.insertBefore(el, body); }
    const find = jseg !== 'talent';
    const seg = (on, t, v) => `<button type="button" onclick="jseg='${v}';draw()" style="flex:1;min-height:40px;border:0;border-radius:10px;font:inherit;font-weight:600;background:${on ? BG : 'transparent'};color:${on ? '#fff' : M}">${t}</button>`;
    const mini = (t, v) => `<button type="button" onclick="jseg='${v}';draw()" style="min-height:36px;padding:0 14px;border:0;border-radius:18px;font:inherit;font-size:13px;background:${jseg === v ? '#F2F5FA' : BAR};color:${jseg === v ? BG : '#fff'}">${t}</button>`;
    const html = `<div style="display:flex;align-items:center;margin-bottom:12px"><h1 style="flex:1;margin:0;font-size:24px">Work board</h1><button type="button" onclick="postJob()" style="min-height:44px;border:0;background:none;color:${G};font:inherit;font-weight:600">+ Post</button></div><div style="display:flex;background:${BAR};border-radius:14px;padding:4px">${seg(find, 'Find work', 'browse')}${seg(!find, 'Hire talent', 'talent')}</div>`
      + (find ? `<div style="display:flex;gap:8px;margin-top:10px">${mini('Open', 'browse')}${mini('My posts', 'mine')}${mini('Applied', 'applied')}</div>` : '');
    if (el.dataset.s !== jseg) { el.dataset.s = jseg; el.innerHTML = html; }
  }

  window.drawList = function () {
    const g = document.getElementById('jlist'); if (!g) return;
    let list = jl;
    if (jseg === 'browse') {
      const q = jsearch.trim().toLowerCase();
      list = jl.filter(j => (jf === 'All' || j.category === jf) && (!q || [j.title, j.company, j.description, j.location].join(' ').toLowerCase().includes(q)));
    }
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const groups = [['NEW TODAY', []], ['THIS WEEK', []], ['EARLIER', []]];
    list.forEach(j => { const t = new Date(j.created_at); groups[t >= start ? 0 : Date.now() - t < 7 * 864e5 ? 1 : 2][1].push(j); });
    g.innerHTML = groups.filter(x => x[1].length).map(x => `<div class="wbg">${x[0]}</div>` + x[1].map(j => ticket(j, j.pay || j.job_type || 'Open', jseg === 'mine' ? (j.status === 'open' ? 'Manage' : 'Closed') : 'Apply')).join('')).join('')
      || empty(jseg === 'mine' ? 'You have not posted a job yet. Tap + Post.' : 'No jobs match yet. Be the first to post one.');
  };

  async function talent() {
    const g = document.getElementById('jbody'); if (!g) return;
    const { data, error } = await sb.from('profiles').select('id,full_name,username,avatar_url,headline').eq('open_to_work', true).neq('id', me.id).limit(60);
    if (jseg !== 'talent' || !document.getElementById('jbody')) return;
    g.innerHTML = '<div style="padding:14px 16px 0">' + (error ? empty('Could not load people. Check your connection.') : (data || []).map(p => `<article onclick="openUser('${p.id}')" style="display:flex;align-items:center;gap:12px;margin-bottom:12px;padding:12px;border-radius:16px;background:${BAR};color:#F2F5FA;cursor:pointer"><span class="av" style="width:52px;height:52px;border-radius:16px;flex:none">${avt(p.avatar_url, p.full_name)}</span><div style="flex:1;min-width:0"><b>${esc(p.full_name)}</b><div style="font-size:12px;color:${M}">${esc(p.headline || '@' + p.username)}</div></div><button type="button" onclick="event.stopPropagation();wbHire('${p.id}',this.dataset.n)" data-n="${esc((p.full_name || '').split(' ')[0])}" style="min-height:44px;padding:0 16px;border:0;border-radius:12px;background:${G};color:${BG};font:inherit;font-weight:600">Hire</button></article>`).join('') || empty('No one has marked themselves open to work yet.')) + '</div>';
  }
  window.wbHire = async function (id, name) {
    const text = `Hi ${name}, I saw your work on Skillshow and I would like to hire you, or work on something together. Are you available?`;
    const { data } = await sb.rpc('get_whatsapp', { p_user: id });
    if (data) { location.href = 'https://wa.me/' + data.replace(/\D/g, '') + '?text=' + encodeURIComponent(text); return; }
    prefill = text; openChat(id);
  };

  const load = window.loadJobs;
  window.loadJobs = function () { header(); return jseg === 'talent' ? talent() : load(); };
  new MutationObserver(header).observe(document.getElementById('app'), { childList: true, subtree: true });
})();
