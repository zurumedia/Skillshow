/* Ranked home feed, infinite scroll and view tracking. Community pages stay newest-first. */
(function () {
  const COLS = 'id,user_id,caption,media_url,media_type,created_at,community_id,skill,profiles!user_id(username,full_name,avatar_url,verified),communities(name),likes(user_id),comments(count)';
  const newest = window.loadFeed;
  let busyMore = false, done = false, run = 0;

  async function page(exclude) {
    const r = await sb.rpc('get_feed', { p_exclude: exclude, p_limit: 10 });
    if (r.error) throw r.error;
    if (!r.data.length) return [];
    const a = await sb.from('posts').select(COLS).in('id', r.data);
    if (a.error) throw a.error;
    return r.data.map(id => a.data.find(p => p.id === id)).filter(Boolean);
  }

  window.loadFeed = async function () {
    if (tab !== 'home') return newest();
    const mine = ++run;
    try {
      /* lead with different posts from last time; those come back further down */
      const key = 'ss_top_' + me.id;
      let last = [];
      try { last = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}
      let [posts, fol] = await Promise.all([page(last), sb.from('follows').select('following_id').eq('follower_id', me.id)]);
      if (posts.length < 10) {
        const rest = await page(posts.map(p => p.id));
        posts = posts.concat(rest.slice(0, 10 - posts.length));
      }
      if (mine !== run || tab !== 'home') return;
      feed = posts; done = posts.length < 10;
      following = new Set((fol.data || []).map(x => x.following_id));
      drawFeed();
      scrollTo(0, 0);
      try { localStorage.setItem(key, JSON.stringify(posts.slice(0, 3).map(p => p.id))); } catch (e) {}
    } catch (e) { console.warn('ranked feed failed', e); return newest(); }
  };

  async function more() {
    if (busyMore || done || tab !== 'home' || !feed.length) return;
    busyMore = true;
    const mine = run;
    try {
      const posts = await page(feed.map(p => p.id));
      const box = document.getElementById('feed');
      if (mine === run && tab === 'home' && box) {
        done = posts.length < 10;
        feed = feed.concat(posts);
        box.insertAdjacentHTML('beforeend', posts.map(postH).join(''));
      }
    } catch (e) { console.warn('could not load more', e); }
    busyMore = false;
  }
  addEventListener('scroll', () => { if (innerHeight + scrollY > document.body.scrollHeight - 1200) more(); }, { passive: true });

  /* count the time a post sits in the middle of the screen */
  const since = new Map();
  function stop(el) {
    const t = since.get(el);
    if (!t) return;
    since.delete(el);
    const ms = Math.round(Date.now() - t);
    if (ms >= 1000) sb.rpc('record_view', { p_post: Number(el.dataset.id), p_ms: ms }).then(() => {});
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !document.hidden) { if (!since.has(e.target)) since.set(e.target, Date.now()); }
    else stop(e.target);
  }), { rootMargin: '-45% 0px -45% 0px' });
  new MutationObserver(() => {
    since.forEach((t, el) => { if (!el.isConnected) stop(el); });
    document.querySelectorAll('#app .post[data-id]:not([data-v])').forEach(el => { el.dataset.v = 1; io.observe(el); });
  }).observe(document.getElementById('app'), { childList: true, subtree: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) [...since.keys()].forEach(stop);
    else document.querySelectorAll('#app .post[data-v]').forEach(el => { io.unobserve(el); io.observe(el); });
  });
  if (typeof tab !== 'undefined' && tab === 'home' && typeof step !== 'undefined' && step === 'app') window.loadFeed();
})();
