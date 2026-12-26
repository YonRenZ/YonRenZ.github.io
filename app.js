/* 北校区校园墙 · 脚本（主题切换、投稿、远程数据读取等） */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= 远程配置地址（改这里就能换数据源） =================
     留空 ""  →  自动读取和本页面放在同一个仓库 / 文件夹里的 data.json
     也可以直接填完整链接，例如：
       "https://raw.githubusercontent.com/用户名/仓库名/main/data.json"
       "https://cdn.jsdelivr.net/gh/用户名/仓库名@main/data.json"
     读不到（没放这个文件 / 断网 / 链接失效）时，自动用本文件内置的示例数据，页面照常显示。
     读取优先级：announcements（公告）→ daily（今日一句）→ posts（留言）→ updatedAt（更新时间） */
  var REMOTE_DATA_URL = "";
  var REMOTE_CACHE_KEY = "yz_wall_remote_cache";

  /* ================= 主题 ================= */
  var THEMES = [
    { id: "sticky", name: "暖阳便利贴", desc: "彩色便签 + 胶带涂鸦，日常随手贴", emoji: "🗒️", meta: "#fdf6ea", fx: "bokeh" },
    { id: "snow",   name: "初雪",       desc: "清透冰蓝，雪花慢慢飘下来", emoji: "❄️", meta: "#eef6fc", fx: "snow" },
    { id: "xmas",   name: "圣诞夜",     desc: "松绿暖光、彩灯串，配着雪更搭", emoji: "🎄", meta: "#0c1f17", fx: "snow" },
    { id: "spring", name: "新春",       desc: "红金配色、灯笼摇晃、烟花绽放", emoji: "🏮", meta: "#6d0f0e", fx: "firework" },
    { id: "night",  name: "星夜",       desc: "深蓝夜空、星星闪烁、偶尔流星", emoji: "🌙", meta: "#070c1c", fx: "stars" }
  ];

  var metaEl = document.getElementById("metaTheme");
  var themeListEl = document.getElementById("themeList");
  var themeModal = document.getElementById("themeModal");

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  function renderThemeList() {
    var cur = document.body.getAttribute("data-theme");
    var html = "";
    for (var i = 0; i < THEMES.length; i++) {
      var t = THEMES[i];
      html +=
        '<button class="theme-row' + (t.id === cur ? " active" : "") + '" type="button" data-theme-btn="' + t.id + '">' +
          '<span class="sw ' + t.id + '">' + t.emoji + "</span>" +
          '<span class="tr-txt"><b>' + t.name + "</b><i>" + t.desc + "</i></span>" +
          '<span class="tr-check">✓</span>' +
        "</button>";
    }
    themeListEl.innerHTML = html;
  }

  function applyTheme(id) {
    var t = themeById(id);
    document.body.setAttribute("data-theme", t.id);
    if (metaEl) metaEl.setAttribute("content", t.meta);
    try { localStorage.setItem("yz_wall_theme", t.id); } catch (e) {}
    if (typeof fxInit === "function") fxInit(t.fx);
    renderThemeList();
  }

  themeListEl.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".theme-row") : null;
    if (!btn) return;
    applyTheme(btn.getAttribute("data-theme-btn"));
  });

  function openTheme() {
    renderThemeList();
    themeModal.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeTheme() {
    themeModal.classList.remove("open");
    if (!modal.classList.contains("open")) document.body.style.overflow = "";
  }
  document.getElementById("btnTheme").addEventListener("click", openTheme);
  document.getElementById("themeClose").addEventListener("click", closeTheme);
  themeModal.addEventListener("click", function (e) { if (e.target === themeModal) closeTheme(); });

  /* ================= 雨雪 / 星星 / 烟花 画布 ================= */
  var fxCanvas = document.getElementById("fx");
  var fxCtx = fxCanvas.getContext("2d");
  var fw = 0, fh = 0, fdpr = 1;
  var fxMode = "bokeh";
  var parts = [];
  var shooter = null, nextShoot = 0, nextBurst = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function fxResize() {
    fdpr = Math.min(window.devicePixelRatio || 1, 2);
    fw = window.innerWidth;
    fh = window.innerHeight;
    fxCanvas.width = Math.round(fw * fdpr);
    fxCanvas.height = Math.round(fh * fdpr);
    fxCtx.setTransform(fdpr, 0, 0, fdpr, 0, 0);
    buildParts();
  }

  function buildParts() {
    parts = [];
    if (fxMode === "snow") {
      var n = Math.min(150, Math.max(50, Math.round(fw / 9)));
      for (var i = 0; i < n; i++) {
        parts.push({
          x: Math.random() * fw, y: Math.random() * fh,
          r: rand(0.9, 2.8), vy: rand(18, 58), vx: rand(-14, 14),
          p: Math.random() * Math.PI * 2, a: rand(0.35, 0.85)
        });
      }
    } else if (fxMode === "stars") {
      var sn = Math.min(180, Math.round((fw * fh) / 15000));
      for (var j = 0; j < sn; j++) {
        parts.push({
          x: Math.random() * fw, y: Math.random() * fh * 0.92,
          r: rand(0.3, 1.5), p: Math.random() * Math.PI * 2, s: rand(0.4, 1.4)
        });
      }
    } else if (fxMode === "firework") {
      var en = Math.min(46, Math.round(fw / 22));
      for (var k = 0; k < en; k++) {
        parts.push({
          x: Math.random() * fw, y: rand(fh * 0.35, fh),
          r: rand(1.2, 2.8), vy: rand(-26, -10), vx: rand(-8, 8),
          p: Math.random() * Math.PI * 2, a: rand(0.35, 0.8)
        });
      }
      nextBurst = performance.now() + rand(600, 1600);
    } else {
      var bn = Math.min(22, Math.round(fw / 40));
      var cols = ["255,214,201", "205,238,226", "228,220,255", "255,224,138"];
      for (var m = 0; m < bn; m++) {
        parts.push({
          x: Math.random() * fw, y: Math.random() * fh,
          r: rand(10, 30), vy: rand(-10, -4), vx: rand(-6, 6),
          p: Math.random() * Math.PI * 2, c: cols[m % cols.length], a: rand(0.10, 0.22)
        });
      }
    }
  }

  function fxInit(mode) {
    fxMode = mode || "bokeh";
    shooter = null;
    buildParts();
  }

  var fxLast = performance.now();
  function fxFrame(t) {
    var dt = Math.min((t - fxLast) / 1000, 0.05);
    fxLast = t;
    fxCtx.clearRect(0, 0, fw, fh);

    if (fxMode === "stars") {
      for (var i = 0; i < parts.length; i++) {
        var s = parts[i];
        var tw = reduce ? 0.7 : 0.45 + 0.45 * Math.sin((t / 1000) * s.s + s.p);
        fxCtx.globalAlpha = Math.max(0, tw) * 0.9;
        fxCtx.fillStyle = "#eaf0ff";
        fxCtx.beginPath();
        fxCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.globalAlpha = 1;
      if (!reduce) {
        if (!shooter && t > nextShoot) {
          shooter = { x: rand(fw * 0.2, fw * 0.9), y: rand(0, fh * 0.25), vx: rand(-460, -280), vy: rand(130, 230), life: 0, max: 0.9 };
        }
        if (shooter) {
          shooter.life += dt;
          shooter.x += shooter.vx * dt;
          shooter.y += shooter.vy * dt;
          var kk = 1 - shooter.life / shooter.max;
          if (kk <= 0) { shooter = null; nextShoot = t + rand(5000, 11000); }
          else {
            var tl = 0.14;
            var tx = shooter.x - shooter.vx * tl, ty = shooter.y - shooter.vy * tl;
            var g = fxCtx.createLinearGradient(shooter.x, shooter.y, tx, ty);
            g.addColorStop(0, "rgba(255,245,230," + (0.9 * kk).toFixed(3) + ")");
            g.addColorStop(1, "rgba(255,245,230,0)");
            fxCtx.strokeStyle = g;
            fxCtx.lineWidth = 1.3;
            fxCtx.beginPath();
            fxCtx.moveTo(shooter.x, shooter.y);
            fxCtx.lineTo(tx, ty);
            fxCtx.stroke();
          }
        }
      }
    } else if (fxMode === "snow" && !reduce) {
      fxCtx.fillStyle = "#ffffff";
      for (var j = 0; j < parts.length; j++) {
        var f = parts[j];
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(t / 1800 + f.p) * 16) * dt;
        if (f.y > fh + 8) { f.y = -8; f.x = Math.random() * fw; }
        if (f.x < -8) f.x = fw + 8;
        else if (f.x > fw + 8) f.x = -8;
        fxCtx.globalAlpha = f.a;
        fxCtx.beginPath();
        fxCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.globalAlpha = 1;
    } else if (fxMode === "firework" && !reduce) {
      // 缓缓上升的金色光点
      for (var m = 0; m < parts.length; m++) {
        var e = parts[m];
        e.y += e.vy * dt;
        e.x += (e.vx + Math.sin(t / 1400 + e.p) * 8) * dt;
        if (e.y < -10) { e.y = fh + 10; e.x = Math.random() * fw; }
        fxCtx.globalAlpha = e.a * (0.6 + 0.4 * Math.sin(t / 600 + e.p));
        fxCtx.fillStyle = "#ffd98c";
        fxCtx.beginPath();
        fxCtx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.globalAlpha = 1;
      // 烟花
      if (t > nextBurst) {
        spawnBurst(rand(fw * 0.15, fw * 0.85), rand(fh * 0.10, fh * 0.42));
        nextBurst = t + rand(1800, 3600);
      }
      for (var b = burst.length - 1; b >= 0; b--) {
        var p = burst[b];
        p.life -= dt;
        if (p.life <= 0) { burst.splice(b, 1); continue; }
        p.vy += 66 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        var al = Math.max(0, p.life / p.max);
        fxCtx.globalAlpha = al * 0.95;
        fxCtx.fillStyle = p.c;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.r * (0.4 + 0.6 * al), 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.globalAlpha = 1;
    } else if (fxMode === "bokeh" && !reduce) {
      for (var q = 0; q < parts.length; q++) {
        var bk = parts[q];
        bk.y += bk.vy * dt;
        bk.x += (bk.vx + Math.sin(t / 2600 + bk.p) * 4) * dt;
        if (bk.y < -40) { bk.y = fh + 40; bk.x = Math.random() * fw; }
        if (bk.x < -40) bk.x = fw + 40; else if (bk.x > fw + 40) bk.x = -40;
        fxCtx.globalAlpha = bk.a * (0.7 + 0.3 * Math.sin(t / 2000 + bk.p));
        fxCtx.fillStyle = "rgba(" + bk.c + ",1)";
        fxCtx.beginPath();
        fxCtx.arc(bk.x, bk.y, bk.r, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.globalAlpha = 1;
    }

    requestAnimationFrame(fxFrame);
  }

  var burst = [];
  function spawnBurst(cx, cy) {
    var colors = ["#ffd27a", "#ffe6b0", "#ff8a5c", "#ff6a4a", "#fff3d0"];
    var n = 46;
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + rand(-0.08, 0.08);
      var sp = rand(55, 210);
      burst.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        r: rand(1.2, 2.6),
        c: colors[i % colors.length],
        life: rand(0.8, 1.35),
        max: 1.35
      });
    }
  }

  var fxStarted = false;
  function startFx() {
    if (fxStarted) return;
    fxStarted = true;
    fxResize();
    window.addEventListener("resize", fxResize);
    requestAnimationFrame(function (t) { fxLast = t; fxFrame(t); });
  }

  /* ================= 数据 ================= */
  var CATS = [
    { id: "all",    name: "全部",     bg: "#fffdf7", accent: "#3a3142" },
    { id: "thanks", name: "表白感谢", bg: "#ffe1ea", accent: "#e2708f" },
    { id: "ask",    name: "求助问问", bg: "#e2f1ff", accent: "#4f97c9" },
    { id: "lost",   name: "失物招领", bg: "#fff3c4", accent: "#c9921f" },
    { id: "study",  name: "学习日常", bg: "#dff5ec", accent: "#3fa98c" },
    { id: "fun",    name: "校园趣事", bg: "#ece5ff", accent: "#8b74d6" }
  ];

  /* 墙上数据：刚建站，还没有人发过帖（之后由 data.json 的 posts 补上） */
  var POSTS = [];

  var STORE_KEY = "yz_north_wall_likes";
  var liked = {};
  try { liked = JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {}; } catch (e) { liked = {}; }

  var activeCat = "all";
  var keyword = "";
  var instantRender = false;
  var HOT = { id: "hot", name: "🔥 最热" };

  /* 今日一句（按日期固定，可手动换） */
  var DAILY = [
    "今天也辛苦啦，记得多喝热水，别熬夜太晚。",
    "错题本不怕厚，怕的是不敢翻开——翻一页是一页。",
    "风再大，教学楼里也是暖和的。",
    "想感谢谁，就现在说，别攒着。",
    "食堂阿姨手抖是常态，但热乎饭一直都在。",
    "上课犯困很正常，撑不住就下课眯五分钟。",
    "别急着和别人比，先把今天这道题弄懂。",
    "走廊尽头那扇窗，傍晚的时候特别好看。",
    "卷子丢了可以再印，心情丢了要记得捡回来。",
    "你已经比自己以为的厉害一点点了。",
    "课间十分钟，抬头看看天，别老低着头。",
    "饿的时候别硬扛，去小卖部买点热的。",
    "有不会的题就问出来，没人会笑你。",
    "记不住的知识点，抄三遍比读十遍管用。",
    "体育课跑不动也别停，走两步也是走。",
    "今天的努力，今天就算数。",
    "和同桌说声谢谢吧，哪怕只是借了块橡皮。",
    "晚上放学路上，注意安全，慢一点没关系。",
    "考试只是体检，不是判决书。",
    "累了就歇会儿，天塌不下来。",
    "把想说的话贴上墙，说不定有人正等着看。",
    "整理书桌五分钟，心情会清爽很多。",
    "降温了，校服里面多穿一件。",
    "无论今天过得怎么样，明天都是新的。"
  ];

  /* ================= 工具 ================= */
  function catOf(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
    return CATS[0];
  }
  function timeAgo(min) {
    if (min < 1) return "刚刚";
    if (min < 60) return min + " 分钟前";
    if (min < 1440) return Math.floor(min / 60) + " 小时前";
    if (min < 2880) return "昨天";
    return Math.floor(min / 1440) + " 天前";
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function saveLikes() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(liked)); } catch (e) {}
  }

  /* ================= 分类 ================= */
  var filtersEl = document.getElementById("filters");
  function renderFilters() {
    var all = CATS.concat([HOT]);
    var html = "";
    for (var i = 0; i < all.length; i++) {
      var c = all[i];
      html += '<button class="chip' + (c.id === activeCat ? " active" : "") + '" data-cat="' + c.id + '" type="button">' + c.name + "</button>";
    }
    filtersEl.innerHTML = html;
  }
  filtersEl.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".chip") : null;
    if (!btn) return;
    activeCat = btn.getAttribute("data-cat");
    renderFilters();
    renderFeed();
  });

  /* ================= 便利贴列表 ================= */
  var feedEl = document.getElementById("feed");
  var feedMetaEl = document.getElementById("feedMeta");

  function likeCountOf(p) {
    return p.likes + (liked[p.id] ? 1 : 0);
  }

  function currentList() {
    var kw = keyword.trim().toLowerCase();
    var list;
    if (activeCat === "hot") {
      list = POSTS.slice().sort(function (a, b) { return likeCountOf(b) - likeCountOf(a); });
    } else {
      list = POSTS.filter(function (p) { return activeCat === "all" || p.cat === activeCat; });
    }
    if (kw) {
      list = list.filter(function (p) {
        return p.text.toLowerCase().indexOf(kw) >= 0 ||
               p.author.toLowerCase().indexOf(kw) >= 0 ||
               catOf(p.cat).name.indexOf(kw) >= 0;
      });
    }
    return list;
  }

  function renderFeed() {
    var list = currentList();
    var kw = keyword.trim();
    var meta = "";
    if (kw) meta = "🔍 找到 " + list.length + " 张和「" + esc(kw) + "」有关的便利贴";
    else if (activeCat === "hot") meta = "🔥 按点赞数从高到低排的 · 共 " + list.length + " 张";
    else if (activeCat !== "all") meta = "「" + catOf(activeCat).name + "」分类 · 共 " + list.length + " 张";
    else meta = list.length ? ("共 " + list.length + " 张便利贴，慢慢往下翻～") : "共 0 张便利贴 · 还没人贴过，第一张留给你～";
    if (feedMetaEl) feedMetaEl.innerHTML = meta;
    if (!list.length) {
      if (kw) {
        feedEl.innerHTML = '<div class="empty">没搜到相关的留言，换个词试试～</div>';
      } else {
        feedEl.innerHTML = '<div class="empty"><span class="empty-txt">' +
          (activeCat === "all" || activeCat === "hot" ? "还没有人贴过呢～<br>第一张留给你？" : "这个分类还空着，要不要来贴第一张？") +
          '</span><button class="empty-cta" type="button" data-act="open">✍️ 我来贴第一张</button></div>';
      }
      return;
    }
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var c = catOf(p.cat);
      var isLiked = !!liked[p.id];
      var likeCount = p.likes + (isLiked ? 1 : 0);
      html +=
        '<article class="post reveal" data-id="' + esc(String(p.id)) + '" style="--note-bg:' + c.bg + ';--note-ink:' + c.accent + '">' +
          '<div class="post-top">' +
            '<span class="cat-tag"><i></i>' + c.name + "</span>" +
            '<span class="post-time">' + timeAgo(p.minutesAgo) + "</span>" +
          "</div>" +
          '<p class="post-text">' + esc(p.text) + "</p>" +
          '<div class="post-bottom">' +
            '<span class="post-author">' + esc(String(p.author || "匿名同学")) + "</span>" +
            '<button class="like' + (isLiked ? " liked" : "") + '" type="button" data-like="' + p.id + '" aria-label="点赞">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.2-4.5-9.3-9C1.2 8 3 4.6 6.6 4.6c2 0 3.5 1 4.4 2.3h2c.9-1.3 2.4-2.3 4.4-2.3 3.6 0 5.4 3.4 3.9 6.9-2.1 4.5-9.3 9-9.3 9z"/></svg>' +
              '<span class="like-num">' + likeCount + "</span>" +
            "</button>" +
          "</div>" +
        "</article>";
    }
    feedEl.innerHTML = html;
    if (instantRender) {
      var els = feedEl.querySelectorAll(".post.reveal");
      for (var k = 0; k < els.length; k++) els[k].classList.add("in");
      instantRender = false;
    } else {
      observeReveals();
    }
  }

  feedEl.addEventListener("click", function (e) {
    var cta = e.target.closest ? e.target.closest(".empty-cta") : null;
    if (cta) { openModal(); return; }
    var btn = e.target.closest ? e.target.closest(".like") : null;
    if (!btn) return;
    var id = btn.getAttribute("data-like");
    var post = null;
    for (var i = 0; i < POSTS.length; i++) if (String(POSTS[i].id) === id) { post = POSTS[i]; break; }
    if (!post) return;
    var now = !liked[id];
    if (now) liked[id] = true; else delete liked[id];
    saveLikes();
    if (activeCat === "hot") {
      // 最热榜里点赞数一变，排名可能跟着变
      instantRender = true;
      renderFeed();
    } else {
      btn.classList.toggle("liked", now);
      var numEl = btn.querySelector(".like-num");
      if (numEl) numEl.textContent = post.likes + (now ? 1 : 0);
    }
  });

  /* ================= 滚动浮现 ================= */
  var io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add("in");
          io.unobserve(entries[i].target);
        }
      }
    }, { threshold: 0.06, rootMargin: "0px 0px -4% 0px" });
  }
  function observeReveals() {
    var els = feedEl.querySelectorAll(".post.reveal");
    for (var i = 0; i < els.length; i++) {
      if (io) io.observe(els[i]);
      else els[i].classList.add("in");
    }
  }

  /* ================= 顶部滚动态 ================= */
  var header = document.getElementById("header");
  function onScroll() {
    if (window.scrollY > 20) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ================= 提示条 ================= */
  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2100);
  }

  /* ================= 今日一句 ================= */
  var dailyTextEl = document.getElementById("dailyText");
  var dailyOffset = 0;
  var daySeed = Math.floor(Date.now() / 86400000);
  function renderDaily(animate) {
    var idx = ((daySeed + dailyOffset) % DAILY.length + DAILY.length) % DAILY.length;
    dailyTextEl.textContent = DAILY[idx];
    if (animate && !reduce) {
      dailyTextEl.classList.remove("quote-in");
      void dailyTextEl.offsetWidth;
      dailyTextEl.classList.add("quote-in");
    }
  }
  document.getElementById("dailyNext").addEventListener("click", function () {
    dailyOffset += 1;
    renderDaily(true);
  });

  /* ================= 搜索 & 随便看一张 ================= */
  var searchInput = document.getElementById("searchInput");
  var searchClear = document.getElementById("searchClear");
  function applySearch() {
    keyword = searchInput.value;
    searchClear.hidden = !keyword;
    instantRender = true;
    renderFeed();
    instantRender = false;
  }
  searchInput.addEventListener("input", applySearch);
  searchClear.addEventListener("click", function () {
    searchInput.value = "";
    applySearch();
    searchInput.focus();
  });
  searchInput.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      searchInput.value = "";
      applySearch();
      searchInput.blur();
    }
  });

  document.getElementById("btnDice").addEventListener("click", function () {
    var list = currentList();
    if (!list.length) { toast("没找到留言，换个词再随便逛～"); return; }
    var p = list[Math.floor(Math.random() * list.length)];
    var el = feedEl.querySelector('.post[data-id="' + p.id + '"]');
    if (!el) return;
    el.classList.add("in");
    if (el.scrollIntoView) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
    setTimeout(function () { el.classList.remove("flash"); }, 1800);
  });

  /* ================= 我投过的稿 ================= */
  var MINE_KEY = "yz_wall_mine";
  var mine = [];
  try {
    mine = JSON.parse(localStorage.getItem(MINE_KEY) || "[]");
    if (!(mine instanceof Array)) mine = [];
  } catch (e) { mine = []; }
  var mineEl = document.getElementById("mine");
  var mineListEl = document.getElementById("mineList");

  function saveMine() {
    try { localStorage.setItem(MINE_KEY, JSON.stringify(mine)); } catch (e) {}
  }
  function renderMine() {
    if (!mine.length) { mineEl.classList.add("hidden"); return; }
    mineEl.classList.remove("hidden");
    var html = "";
    for (var i = 0; i < mine.length; i++) {
      var m = mine[i];
      var c = catOf(m.cat);
      var mins = Math.max(0, Math.floor((Date.now() - m.ts) / 60000));
      html +=
        '<li style="--note-bg:' + c.bg + ';--note-ink:' + c.accent + '">' +
          '<span class="m-cat">' + c.name + "</span>" +
          '<div class="m-main">' +
            '<p class="m-text">' + esc(m.text) + "</p>" +
            '<span class="m-time">' + (m.author ? "署名「" + esc(m.author) + "」· " : "匿名 · ") + timeAgo(mins) + "投的 · 等墙墙审核</span>" +
          "</div>" +
          '<button class="m-del" type="button" data-mine="' + i + '">删除</button>' +
        "</li>";
    }
    mineListEl.innerHTML = html;
  }
  mineListEl.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".m-del") : null;
    if (!btn) return;
    var idx = parseInt(btn.getAttribute("data-mine"), 10);
    if (isNaN(idx) || !mine[idx]) return;
    mine.splice(idx, 1);
    saveMine();
    renderMine();
    toast("已删掉这条本地记录");
  });
  document.getElementById("mineClear").addEventListener("click", function () {
    if (!mine.length) return;
    mine = [];
    saveMine();
    renderMine();
    toast("本地投稿记录已清空");
  });

  /* ================= 页脚按钮 ================= */
  document.getElementById("btnCopyLink").addEventListener("click", function () {
    var u = location.href.split("#")[0];
    copyText(u).then(function (ok) {
      toast(ok ? "链接已复制，发给同学吧～" : "没复制上，可以手动复制地址栏里的网址～");
    });
  });
  document.getElementById("btnTop").addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });

  /* ================= 网站访问次数 ================= */
  // 全站计数用免费公共计数接口（无需服务器）：每次打开 +1 次浏览；同一浏览器第一次来再 +1 位访客。
  // 接口连不上时（离线 / 被拦截 / 本地打开）自动退回「本机打开次数」，不影响页面。
  var VISIT_API = "https://abacus.jasoncameron.dev";
  var VISIT_NS = "yongshou-beixiao-campus-wall";
  var visitEl = document.getElementById("visit");
  var visitTxt = document.getElementById("visitTxt");
  var LOCAL_PV_KEY = "yz_wall_local_pv";
  var SEEN_KEY = "yz_wall_seen";

  function fmtNum(n) {
    n = Math.max(0, Math.round(Number(n) || 0));
    try { return n.toLocaleString("en-US"); } catch (e) { return String(n); }
  }
  function countUpTo(el, target, dur) {
    if (!el) return;
    if (reduce || !dur) { el.textContent = fmtNum(target); return; }
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtNum(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = fmtNum(target);
    }
    requestAnimationFrame(step);
  }
  function visitFetch(path) {
    return new Promise(function (resolve, reject) {
      if (typeof fetch !== "function") { reject(new Error("no fetch")); return; }
      var ctrl = null;
      var opts = { cache: "no-store", headers: { "Accept": "application/json" } };
      var timer = null;
      if (typeof AbortController !== "undefined") {
        ctrl = new AbortController();
        opts.signal = ctrl.signal;
        timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 6000);
      }
      fetch(VISIT_API + path, opts).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error("bad status " + r.status);
        return r.json();
      }).then(function (j) {
        if (!j || typeof j.value !== "number") throw new Error("bad payload");
        resolve(j.value);
      }).catch(function (err) {
        if (timer) clearTimeout(timer);
        reject(err);
      });
    });
  }
  function initVisit() {
    // 本机打开次数（兜底用）
    var localPv = 0;
    var firstHere = true;
    try {
      localPv = parseInt(localStorage.getItem(LOCAL_PV_KEY) || "0", 10) || 0;
      localPv += 1;
      localStorage.setItem(LOCAL_PV_KEY, String(localPv));
      if (localStorage.getItem(SEEN_KEY)) firstHere = false;
      else localStorage.setItem(SEEN_KEY, "1");
    } catch (e) { localPv = localPv + 1; }

    function fallback() {
      visitEl.classList.add("fallback");
      visitTxt.innerHTML = "这台设备已经打开过 <b>" + fmtNum(localPv) + "</b> 次 · 联网后显示全站总次数";
    }

    var pvReq = visitFetch("/hit/" + VISIT_NS + "/page_views");
    var uvReq = visitFetch((firstHere ? "/hit/" : "/get/") + VISIT_NS + "/unique_visitors");
    Promise.all([pvReq, uvReq]).then(function (arr) {
      var pv = arr[0], uv = arr[1];
      // 云端次数比本机多时顺手对齐一下兜底值
      try { if (pv > localPv) localStorage.setItem(LOCAL_PV_KEY, String(pv)); } catch (e) {}
      visitTxt.innerHTML = "本站被打开 <b id=\"visitPv\">0</b> 次 · 来过 <b id=\"visitUv\">0</b> 个人";
      countUpTo(document.getElementById("visitPv"), pv, 900);
      countUpTo(document.getElementById("visitUv"), uv, 900);
    }).catch(function () {
      fallback();
    });
  }
  initVisit();

  /* ================= 投稿弹窗 ================= */
  var modal = document.getElementById("modal");
  var formView = document.getElementById("formView");
  var successView = document.getElementById("successView");
  var pickCatsEl = document.getElementById("pickCats");
  var contentEl = document.getElementById("content");
  var countEl = document.getElementById("count");
  var submitBtn = document.getElementById("btnSubmit");
  var sumText = document.getElementById("sumText");
  var copyState = document.getElementById("copyState");
  var formErr = document.getElementById("formErr");
  var pickedCat = "thanks";

  function showFormErr(msg, target) {
    formErr.textContent = msg;
    formErr.classList.remove("hidden");
    var el = target || contentEl;
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
    try { el.focus(); } catch (e) {}
  }

  function renderPickCats() {
    var html = "";
    for (var i = 1; i < CATS.length; i++) {
      var c = CATS[i];
      html += '<button class="chip' + (c.id === pickedCat ? " active" : "") + '" data-pick="' + c.id + '" type="button">' + c.name + "</button>";
    }
    pickCatsEl.innerHTML = html;
  }
  pickCatsEl.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".chip") : null;
    if (!btn) return;
    pickedCat = btn.getAttribute("data-pick");
    renderPickCats();
  });

  /* ---- 匿名 / 昵称 ---- */
  var signTabsEl = document.getElementById("signTabs");
  var nickInputEl = document.getElementById("nickInput");
  var signHintEl = document.getElementById("signHint");
  var signMode = "anon";

  function setSignMode(mode, quiet) {
    signMode = (mode === "nick") ? "nick" : "anon";
    var tabs = signTabsEl.querySelectorAll(".sign-tab");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle("active", tabs[i].getAttribute("data-sign") === signMode);
    }
    if (signMode === "nick") {
      nickInputEl.classList.remove("hidden");
      signHintEl.textContent = "昵称会显示在留言下面 · 别用真实姓名哦";
      if (!quiet) { try { nickInputEl.focus(); } catch (e) {} }
    } else {
      nickInputEl.classList.add("hidden");
      signHintEl.textContent = "默认匿名上墙 · 别写真实姓名哦";
    }
    formErr.classList.add("hidden");
  }
  signTabsEl.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".sign-tab") : null;
    if (!btn) return;
    setSignMode(btn.getAttribute("data-sign"));
  });
  nickInputEl.addEventListener("input", function () {
    if (!formErr.classList.contains("hidden")) formErr.classList.add("hidden");
  });

  /* 打开弹窗时恢复上次的署名选择 */
  function restoreSignPrefs() {
    var lastMode = "anon", lastNick = "";
    try {
      lastMode = localStorage.getItem("yz_wall_sign") || "anon";
      lastNick = localStorage.getItem("yz_wall_nick") || "";
    } catch (e) {}
    if (lastNick) nickInputEl.value = lastNick;
    setSignMode(lastMode === "nick" ? "nick" : "anon", true);
  }

  contentEl.addEventListener("input", function () {
    var len = contentEl.value.length;
    countEl.textContent = len + " / 300";
    countEl.classList.toggle("over", len > 300);
    if (!formErr.classList.contains("hidden")) formErr.classList.add("hidden");
  });

  function openModal() {
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    formView.classList.remove("hidden");
    successView.classList.add("hidden");
    formErr.classList.add("hidden");
    restoreSignPrefs();
    setTimeout(function () { contentEl.focus(); }, 300);
  }
  function closeModal() {
    modal.classList.remove("open");
    var anyOpen = themeModal.classList.contains("open") || (noticeModal && noticeModal.classList.contains("open"));
    if (!anyOpen) document.body.style.overflow = "";
  }

  document.getElementById("btnOpen").addEventListener("click", openModal);
  document.getElementById("btnClose").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeModal();
      closeTheme();
      if (typeof closeNotice === "function") closeNotice();
    }
  });

  /* 复制文本：先同步试老办法（对旧浏览器 / 内置浏览器更稳），不行再试新接口；返回 Promise<boolean> */
  function legacyCopy(text) {
    var ok = false;
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand("copy");
    } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return !!ok;
  }
  function copyText(text) {
    if (legacyCopy(text)) return Promise.resolve(true);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return false; });
    }
    return Promise.resolve(false);
  }
  function selectSumText() {
    try {
      var sel = window.getSelection && window.getSelection();
      if (!sel) return;
      var range = document.createRange();
      range.selectNodeContents(sumText);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }
  function updateCopyState(ok) {
    if (ok) {
      copyState.classList.remove("fail");
      copyState.textContent = "✅ 已复制到剪贴板，去粘给墙墙就行～";
    } else {
      copyState.classList.add("fail");
      copyState.textContent = "⚠️ 自动复制没成功：长按上面那段文字全选，手动复制一下～";
      selectSumText();
    }
  }

  submitBtn.addEventListener("click", function () {
    var text = contentEl.value.trim();
    if (!text) {
      showFormErr("还没写内容呢，先写点想说的话再点「贴上去！」吧～");
      return;
    }
    if (text.length < 2) {
      showFormErr("再多写一个字吧，至少要 2 个字才能贴上墙～");
      return;
    }
    var nick = nickInputEl.value.replace(/\s+/g, " ").trim();
    if (signMode === "nick" && !nick) {
      showFormErr("起了昵称就填一下嘛，或者点「匿名」切回去也行～", nickInputEl);
      return;
    }
    formErr.classList.add("hidden");
    var c = catOf(pickedCat);
    var authorName = (signMode === "nick") ? nick : "";
    var authorLine = authorName ? ("昵称「" + authorName + "」投稿") : "匿名投稿";
    var payload = "【" + c.name + "】" + text + "\n—— " + authorLine + " · 北校区校园墙";
    sumText.textContent = payload;
    copyState.textContent = "";
    copyState.classList.remove("fail");
    // 记住这次选的署名方式，下次打开直接带出来
    try {
      localStorage.setItem("yz_wall_sign", signMode);
      if (authorName) localStorage.setItem("yz_wall_nick", authorName);
    } catch (e) {}
    // 记到本地「我投过的稿」里，方便自己回看
    mine.unshift({ cat: pickedCat, text: text, ts: Date.now(), author: authorName });
    if (mine.length > 20) mine.length = 20;
    saveMine();
    renderMine();
    formView.classList.add("hidden");
    successView.classList.remove("hidden");
    // 复制要在点击的同一时刻发起（手机浏览器要求用户手势）
    copyText(payload).then(updateCopyState);
  });

  document.getElementById("btnCopyAgain").addEventListener("click", function () {
    copyText(sumText.textContent).then(updateCopyState);
  });

  document.getElementById("btnAgain").addEventListener("click", function () {
    contentEl.value = "";
    countEl.textContent = "0 / 300";
    formErr.classList.add("hidden");
    successView.classList.add("hidden");
    formView.classList.remove("hidden");
    contentEl.focus();
  });

  /* ================= 远程数据（data.json / 远程配置） ================= */
  var noticeEl = document.getElementById("notice");
  var noticeBodyEl = document.getElementById("noticeBody");
  var noticeModal = document.getElementById("noticeModal");
  var annListEl = document.getElementById("annList");
  var dataStampEl = document.getElementById("dataStamp");
  var announcements = [];

  /* ---- 公告 ---- */
  function renderNotice() {
    if (!announcements.length) { noticeEl.classList.add("hidden"); return; }
    var n = announcements[0];
    noticeBodyEl.innerHTML = '<span class="n-title">' + esc(n.title) + "</span>" + esc(n.summary || "");
    noticeEl.classList.remove("hidden");
  }
  function openNotice() {
    if (!announcements.length) return;
    var html = "";
    for (var i = 0; i < announcements.length; i++) {
      var n = announcements[i];
      html +=
        '<div class="ann-item">' +
          "<h4>" + esc(n.title) + "</h4>" +
          (n.date ? '<span class="ann-date">' + esc(n.date) + "</span>" : "") +
          "<p>" + esc(n.content || n.summary || "") + "</p>" +
        "</div>";
    }
    annListEl.innerHTML = html;
    noticeModal.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeNotice() {
    if (!noticeModal.classList.contains("open")) return;
    noticeModal.classList.remove("open");
    if (!modal.classList.contains("open") && !themeModal.classList.contains("open")) document.body.style.overflow = "";
  }
  noticeEl.addEventListener("click", openNotice);
  document.getElementById("noticeClose").addEventListener("click", closeNotice);
  noticeModal.addEventListener("click", function (e) { if (e.target === noticeModal) closeNotice(); });

  /* ---- 解析工具 ---- */
  function pad2(n) { n = String(n); return n.length < 2 ? "0" + n : n; }
  function stripHtml(s) {
    return String(s == null ? "" : s)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  function parseRemoteTime(v) {
    if (v == null) return null;
    if (typeof v === "number") return v;
    var s = String(v).trim();
    if (!s) return null;
    var d = new Date(s);
    if (isNaN(d.getTime())) d = new Date(s.replace(" ", "T"));
    if (isNaN(d.getTime())) d = new Date(s.replace(/-/g, "/").replace("T", " "));
    return isNaN(d.getTime()) ? null : d.getTime();
  }
  function fmtUpdatedAt(v) {
    if (v == null) return "";
    var ts = parseRemoteTime(v);
    if (ts == null) return String(v);
    var d = new Date(ts);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function normalizeAnnouncements(raw) {
    var out = [];
    function pushList(arr) {
      if (!(arr instanceof Array)) return;
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (it == null) continue;
        if (typeof it === "string") {
          if (it.trim()) out.push({ title: "墙墙通知", summary: stripHtml(it), content: stripHtml(it), date: "" });
          continue;
        }
        if (typeof it !== "object") continue;
        var title = it.title != null && String(it.title).trim() ? stripHtml(it.title) : "墙墙通知";
        var content = stripHtml(it.content != null ? it.content : (it.summary != null ? it.summary : ""));
        var summary = it.summary != null && String(it.summary).trim() ? stripHtml(it.summary) : content.split("\n")[0];
        if (!content && !summary) continue;
        out.push({ title: title, summary: summary, content: content || summary, date: it.date != null ? String(it.date).trim() : "" });
      }
    }
    if (raw instanceof Array) pushList(raw);
    else if (raw && typeof raw === "object") {
      for (var k in raw) if (Object.prototype.hasOwnProperty.call(raw, k)) pushList(raw[k]);
    }
    return out;
  }

  function normalizePost(raw, idx) {
    if (!raw || typeof raw.text !== "string" || !raw.text.trim()) return null;
    var catId = typeof raw.cat === "string" ? raw.cat : "fun";
    var okCat = false;
    for (var i = 1; i < CATS.length; i++) if (CATS[i].id === catId) okCat = true;
    if (!okCat) catId = "fun";
    var mins;
    var ts = parseRemoteTime(raw.time);
    if (ts != null) mins = (Date.now() - ts) / 60000;
    else if (raw.minutesAgo != null) mins = Number(raw.minutesAgo) || 0;
    else mins = 0;
    if (!isFinite(mins)) mins = 0;
    var author = (typeof raw.author === "string" && raw.author.trim()) ? raw.author.trim() : "匿名同学";
    var id = (raw.id != null && String(raw.id).trim()) ? String(raw.id).trim() : "r" + (idx + 1);
    return {
      id: id,
      cat: catId,
      text: raw.text.trim(),
      minutesAgo: Math.max(0, Math.round(mins)),
      likes: Math.max(0, parseInt(raw.likes, 10) || 0),
      author: author
    };
  }

  /* ---- 把远程配置应用到页面 ---- */
  function applyRemoteData(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    if (Object.prototype.hasOwnProperty.call(cfg, "announcements")) {
      announcements = normalizeAnnouncements(cfg.announcements);
      renderNotice();
      if (!announcements.length) closeNotice();
    }
    if (cfg.daily instanceof Array) {
      var ds = [];
      for (var i = 0; i < cfg.daily.length; i++) {
        if (typeof cfg.daily[i] === "string" && cfg.daily[i].trim()) ds.push(cfg.daily[i].trim());
      }
      if (ds.length) { DAILY = ds; dailyOffset = 0; renderDaily(false); }
    }
    if (cfg.posts instanceof Array) {
      var ps = [];
      for (var j = 0; j < cfg.posts.length; j++) {
        var np = normalizePost(cfg.posts[j], j);
        if (np) ps.push(np);
      }
      POSTS = ps;
      instantRender = true;
      renderFeed();
      instantRender = false;
    }
    if (cfg.updatedAt != null && String(cfg.updatedAt).trim()) {
      var pretty = fmtUpdatedAt(cfg.updatedAt);
      if (pretty) {
        dataStampEl.textContent = "📅 墙上数据更新于 " + pretty;
        dataStampEl.classList.remove("hidden");
      }
    }
  }

  /* ---- 拉取远程配置：成功就用远程数据，失败就用上次缓存，再不行就用内置示例 ---- */
  function loadRemoteData() {
    if (typeof fetch !== "function") return;
    var url = REMOTE_DATA_URL || "data.json";
    // 临时预览别的数据源：在网址后面加 ?data=https://... 即可（只认 http/https 链接）
    try {
      var qData = new URLSearchParams(location.search).get("data");
      if (qData && /^https?:\/\//i.test(qData)) url = qData;
    } catch (e) {}
    var joiner = url.indexOf("?") >= 0 ? "&" : "?";
    var finalUrl = url + joiner + "_=" + Date.now();
    var opts = { cache: "no-store", headers: { "Accept": "application/json" } };
    var ctrl = null, timer = null;
    if (typeof AbortController !== "undefined") {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 8000);
    }
    fetch(finalUrl, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("status " + r.status);
      return r.json();
    }).then(function (cfg) {
      if (!cfg || typeof cfg !== "object") throw new Error("invalid config");
      try { localStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify(cfg)); } catch (e) {}
      applyRemoteData(cfg);
    }).catch(function () {
      if (timer) clearTimeout(timer);
      var cached = null;
      try { cached = JSON.parse(localStorage.getItem(REMOTE_CACHE_KEY) || "null"); } catch (e) { cached = null; }
      if (cached && typeof cached === "object") applyRemoteData(cached);
    });
  }

  /* ================= 启动 ================= */
  renderDaily(false);
  renderMine();
  renderFilters();
  renderFeed();
  renderPickCats();
  startFx();
  loadRemoteData();

  // 初始主题：?theme= 优先，其次记忆，最后默认
  var qp = null;
  try { qp = new URLSearchParams(location.search).get("theme"); } catch (e) { qp = null; }
  var saved = null;
  try { saved = localStorage.getItem("yz_wall_theme"); } catch (e) { saved = null; }
  var initial = "sticky";
  for (var ti = 0; ti < THEMES.length; ti++) {
    if (THEMES[ti].id === qp) initial = qp;
  }
  if (initial === "sticky" && saved) {
    for (var tj = 0; tj < THEMES.length; tj++) {
      if (THEMES[tj].id === saved) initial = saved;
    }
  }
  applyTheme(initial);
})();
