/* Skillshow guided tour. Same window.SkillTour API as before. */
(function () {
  "use strict";
  var i = 0, root = null;
  var n = function (t) { return "nav span[onclick*=\"" + t + "\"]"; };
  var S = [
    ["Welcome to Skillshow", "A short walk through the app, so you know where everything is.", ["Takes about a minute", "Replay it any time from your profile"]],
    ["Home feed", "Posts and stories from the community.", ["Tap the heart to like, the bubble to comment", "Tap a name to open that profile", "Stories sit at the top for quick updates"], n("'home'")],
    ["Create a post", "Share a photo, a video or a few words.", ["Photos up to 10 MB, videos up to 50 MB", "Add a clear caption so people understand your work"], n("openNew")],
    ["Jobs", "Find work or hire someone.", ["Browse and apply with your CV", "Post a job of your own", "Track your applications"], n("'jobs'")],
    ["Communities", "Groups built around shared interests.", ["Join one or start your own", "Chat, reply, react and share photos"], n("'comm'")],
    ["Messages", "Private chats with creators and clients.", ["Send text, photos and voice notes", "Filter by Unread, Groups or Requests"], n("'msgs'")],
    ["Search", "Find people by name or username.", ["Follow creators to see more of their work"], ".hd .hi span:nth-child(1)"],
    ["Notifications", "See likes, comments and other activity.", ["Check here to see who engaged with your work"], ".hd .hi span:nth-child(2)"],
    ["Your profile", "Your shop window.", ["Add a photo, cover and headline", "Upload your CV and portfolio projects", "A complete profile earns more trust"], ".hd .hi span:nth-child(3)"],
    ["You're ready", "Start by completing your profile, then share your first post.", ["Send us feedback from your profile any time"]]
  ];
  var css = "#ss-guide{position:fixed;inset:0;z-index:2147483645;font-family:Inter,system-ui,sans-serif}" +
    "#ss-guide .hole{position:fixed;border:2px solid #C8963E;border-radius:20px;box-shadow:0 0 0 100vmax rgba(4,10,22,.82);transition:all .25s}" +
    "#ss-guide .card{position:fixed;left:16px;right:16px;max-width:420px;margin:auto;padding:20px;border-radius:24px;background:#14233A;color:#E8EEF6;border:1px solid #263A59;max-height:70vh;overflow:auto}" +
    "#ss-guide small{color:#C8963E;font-weight:700}#ss-guide h3{margin:6px 0;font-size:21px}#ss-guide p{color:#B7C3D6;margin:0 0 10px}" +
    "#ss-guide ul{padding-left:18px;margin:0 0 14px;line-height:1.6;font-size:13.5px}#ss-guide li::marker{color:#E8A5B3}" +
    "#ss-guide .bar{height:4px;background:#263A59;border-radius:4px;margin-bottom:14px}#ss-guide .bar i{display:block;height:100%;background:#C8963E;border-radius:4px}" +
    "#ss-guide .row{display:flex;gap:8px}#ss-guide button{font:700 14px Inter,system-ui,sans-serif;border:0;border-radius:22px;min-height:44px;padding:0 18px;background:transparent;color:#B7C3D6}" +
    "#ss-guide .next{background:#C8963E;color:#1E1403;margin-left:auto;padding:0 28px}";
  function end() { if (root) root.remove(); root = null; }
  function show() {
    var s = S[i], el = s[3] && document.querySelector(s[3]), r = el && el.getBoundingClientRect();
    var last = i === S.length - 1;
    root.innerHTML = '<style>' + css + '</style><div class="hole"></div><section class="card" role="dialog" aria-label="App tour">' +
      '<small>STEP ' + (i + 1) + ' OF ' + S.length + '</small><h3>' + s[0] + '</h3><p>' + s[1] + '</p><ul><li>' + s[2].join('</li><li>') + '</li></ul>' +
      '<div class="bar"><i style="width:' + ((i + 1) / S.length * 100) + '%"></i></div><div class="row">' +
      (last ? '' : '<button class="skip">Skip</button>') + (i ? '<button class="back">Back</button>' : '') +
      '<button class="next">' + (last ? 'Finish' : 'Next') + '</button></div></section>';
    var h = root.querySelector('.hole'), c = root.querySelector('.card');
    if (r && r.width) {
      h.style.cssText = 'left:' + (r.left - 8) + 'px;top:' + (r.top - 8) + 'px;width:' + (r.width + 16) + 'px;height:' + (r.height + 16) + 'px';
      if (r.top > innerHeight / 2) c.style.bottom = (innerHeight - r.top + 24) + 'px';
      else c.style.top = (r.bottom + 24) + 'px';
    } else {
      h.style.cssText = 'left:50%;top:50%;width:0;height:0;border:0';
      c.style.top = '50%'; c.style.transform = 'translateY(-50%)';
    }
    root.querySelector('.next').onclick = function () { if (last) end(); else { i++; show(); } };
    if (root.querySelector('.back')) root.querySelector('.back').onclick = function () { i--; show(); };
    if (root.querySelector('.skip')) root.querySelector('.skip').onclick = end;
  }
  window.SkillTour = {
    start: function () {
      end(); i = 0;
      if (typeof tab !== "undefined" && tab !== "home") { tab = "home"; draw(); }
      root = document.createElement("div"); root.id = "ss-guide"; document.body.appendChild(root); show();
    },
    end: end
  };
})();
