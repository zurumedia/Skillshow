/* Search: recent searches, explore grid, people results */
(function () {
  const KEY = 'ss_recent';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const save = l => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 8))); } catch (e) {} };
  const row = (p, x) => `<div class="lr" onclick="ssOpen('${p.id}')"><div class="av">${avt(p.avatar_url, p.full_name)}</div><div style="flex:1;min-width:0"><b>${esc(p.full_name)}${vbadge(p)}</b><small>@${esc(p.username)}${p.headline ? ' · ' + esc(p.headline) : ''}</small></div>${x ? `<button class="x" aria-label="Remove" onclick="event.stopPropagation();ssForget('${p.id}')">✕</button>` : ''}</div>`;
  let shown = [], seq = 0, timer;

  window.ssOpen = id => { const p = shown.concat(read()).find(x => x.id === id); if (p) save([p].concat(read().filter(x => x.id !== id))); openUser(id); };
  window.ssForget = id => { save(read().filter(x => x.id !== id)); run(); };
  window.srchP = now => { clearTimeout(timer); timer = setTimeout(run, now === true ? 0 : 300); };

  async function run() {
    const box = $('#pres'), input = $('#ps');
    if (!box || !input) return;
    input.placeholder = 'Search';
    const q = input.value.trim().replace(/[,()*%\\"]/g, ''), mine = ++seq;
    const cols = 'id,username,full_name,avatar_url,headline,verified,badge';
    let people, posts;
    if (q) people = await sb.from('profiles').select(cols).neq('id', me.id).or(`username.ilike.*${q}*,full_name.ilike.*${q}*,headline.ilike.*${q}*`).limit(30);
    else [people, posts] = await Promise.all([
      sb.from('profiles').select(cols).neq('id', me.id).order('created_at', { ascending: false }).limit(8),
      sb.from('posts').select('id,media_url,media_type').not('media_url', 'is', null).is('community_id', null).order('created_at', { ascending: false }).limit(30)
    ]);
    if (mine !== seq || !$('#pres')) return;
    if (people.error) {
      box.innerHTML = '<div style="text-align:center;padding:30px 20px"><p class="co">Check your connection and try again.</p><button class="btn" onclick="srchP(true)">Retry</button></div>';
      return;
    }
    shown = people.data;
    if (q) { box.innerHTML = shown.map(p => row(p)).join('') || '<p class="co" style="padding:30px 20px;text-align:center">No results.</p>'; return; }
    const recent = read();
    box.innerHTML = (recent.length ? '<div class="h2s">Recent</div>' + recent.map(p => row(p, true)).join('') : '<div class="h2s">Suggested</div>' + shown.slice(0, 4).map(p => row(p)).join('')) +
      '<div class="h2s">Explore</div><div class="xg">' + ((posts && posts.data) || []).map(p => `<div onclick="npPost(${p.id})">${p.media_type && p.media_type.startsWith('video') ? `<video src="${esc(p.media_url)}#t=0.1" muted playsinline preload="metadata"></video><i>▶</i>` : `<img src="${esc(p.media_url)}" loading="lazy" alt="">`}</div>`).join('') + '</div>';
  }
})();
