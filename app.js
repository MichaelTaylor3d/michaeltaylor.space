/* michaeltaylor.space: the story layer.
   Progressive: the page reads fine without this file. Motion only runs
   when <html> carries .anim (set in <head> unless reduced motion). */
(function () {
  "use strict";
  window.__story = 1;
  var d = document, root = d.documentElement, win = window;
  var anim = root.classList.contains("anim");
  var hasIO = "IntersectionObserver" in win;
  if (!hasIO) { root.classList.remove("anim"); anim = false; }

  var chapters = [].slice.call(d.querySelectorAll(".ch"));
  var railLinks = [].slice.call(d.querySelectorAll(".rail a"));
  var railFill = d.querySelector(".rail-fill");

  /* ---------- one continuous sky ---------- */
  var sky = d.createElement("div");
  sky.className = "sky";
  sky.setAttribute("aria-hidden", "true");
  d.body.insertBefore(sky, d.body.firstChild);
  root.classList.add("js-sky");

  function hex(h) {
    h = h.trim().replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  var cs = chapters.map(function (c) {
    var st = getComputedStyle(c);
    return { sky: hex(st.getPropertyValue("--sky") || "#f7f2ea"), glow: hex(st.getPropertyValue("--glow") || "#f2d3b4") };
  });
  function mix(a, b, t) {
    return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * t) + "," + Math.round(a[1] + (b[1] - a[1]) * t) + "," + Math.round(a[2] + (b[2] - a[2]) * t) + ")";
  }
  function lum(c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }

  /* ---------- ambient motes (two palettes, crossfaded by tone) ---------- */
  if (anim) {
    var motes = d.createElement("div");
    motes.className = "motes";
    motes.setAttribute("aria-hidden", "true");
    var n = win.innerWidth < 600 ? 7 : 12;
    var sets = { lt: ["rgba(181,96,60,.22)", "rgba(214,149,111,.28)", "rgba(232,170,90,.22)"],
                 dk: ["rgba(255,214,160,.22)", "rgba(255,246,230,.16)", "rgba(242,171,132,.2)"] };
    ["lt", "dk"].forEach(function (k) {
      var g = d.createElement("span");
      g.className = k;
      for (var i = 0; i < n; i++) {
        var m = d.createElement("i"), s = 30 + Math.random() * 150;
        m.style.cssText = "width:" + s + "px;height:" + s + "px;left:" + (Math.random() * 100) + "%;top:" + (Math.random() * 100) +
          "%;--c:" + sets[k][i % 3] + ";--dx:" + (Math.random() * 120 - 60) + "px;--dy:" + (Math.random() * 160 - 80) +
          "px;--d:" + (18 + Math.random() * 22) + "s;--dl:" + (-Math.random() * 30) + "s";
        g.appendChild(m);
      }
      motes.appendChild(g);
    });
    d.body.insertBefore(motes, sky.nextSibling);
    d.addEventListener("visibilitychange", function () { root.classList.toggle("paused", d.hidden); });
  }

  /* ---------- word splitting (inline spans: screen readers read on) ---------- */
  function split(el) {
    var i = 0;
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var f = d.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { f.appendChild(d.createTextNode(p)); return; }
            var s = d.createElement("span");
            s.className = "w";
            s.style.setProperty("--i", i++);
            s.textContent = p;
            f.appendChild(s);
          });
          node.replaceChild(f, c);
        } else if (c.nodeType === 1 && !c.hasAttribute("aria-hidden")) walk(c);
      });
    })(el);
    el.classList.add("split");
  }
  if (anim) {
    [].forEach.call(d.querySelectorAll("[data-split]"), split);
    [].forEach.call(d.querySelectorAll(".hero .chips li"), function (li, i) { li.style.setProperty("--i", i); });
  }

  /* ---------- count-up ---------- */
  function countUp(b) {
    var target = +b.dataset.count, pre = b.dataset.prefix || "", suf = b.dataset.suffix || "", t0 = null, dur = 1600;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - k, 3)));
      b.textContent = pre + v.toLocaleString("en-US") + suf;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- reveals ---------- */
  if (anim) {
    var counters = d.querySelectorAll("[data-count]");
    [].forEach.call(counters, function (b) { b.textContent = (b.dataset.prefix || "") + "0" + (b.dataset.suffix || ""); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = en.target;
        t.classList.add("in");
        if (t.classList.contains("peak")) t.closest(".ch").classList.add("peaked");
        [].forEach.call(t.querySelectorAll("[data-count]"), countUp);
        io.unobserve(t);
      });
    }, { rootMargin: "0px 0px -14% 0px", threshold: 0 });
    var sel = ".ch:not(.hero) .beat, .ch:not(.hero) [data-split], .ch:not(.hero) .polaroid, .ch:not(.hero) .chap, .ch:not(.hero) .eyebrow, .tl li";
    [].forEach.call(d.querySelectorAll(sel), function (e) { io.observe(e); });
    var hero = d.querySelector(".hero");
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      hero.classList.add("in");
      [].forEach.call(hero.querySelectorAll(".polaroid"), function (p) { p.classList.add("in"); });
    }); });
  }

  /* ---------- scroll-driven layer ---------- */
  var vh = 0, tops = [], hgts = [], docH = 0;
  var par = [].slice.call(d.querySelectorAll("[data-par]")).map(function (el) {
    var ch = el.closest(".ch");
    return { el: el, kind: el.getAttribute("data-par"), ch: chapters.indexOf(ch) };
  });
  var tl = d.querySelector(".tl"), tlTop = 0, tlH = 1;
  var trail = d.querySelector(".trail-line"), dot = d.querySelector(".trail-dot"), trailLen = 0, trailCh = -1;
  if (trail) { trailCh = chapters.indexOf(trail.closest(".ch")); try { trailLen = trail.getTotalLength(); } catch (e) {} }

  function measure() {
    vh = win.innerHeight;
    var sy = win.pageYOffset;
    chapters.forEach(function (c, i) {
      var r = c.getBoundingClientRect();
      tops[i] = r.top + sy; hgts[i] = r.height;
    });
    if (tl) { var r = tl.getBoundingClientRect(); tlTop = r.top + sy; tlH = r.height || 1; }
    docH = Math.max(1, root.scrollHeight - vh);
    queue();
  }

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(t) { return t * t * (3 - 2 * t); }
  var tone = "", active = -1, ticking = false, small = false;

  function frame() {
    ticking = false;
    var sy = win.pageYOffset, mid = sy + vh * 0.5, i = 0;
    for (var k = 0; k < chapters.length; k++) if (tops[k] <= mid) i = k;

    /* sky: blend across a band either side of each chapter boundary */
    var band = vh * 0.22, t = 0, j = i;
    if (i + 1 < chapters.length && mid > tops[i + 1] - band) { j = i + 1; t = ease(clamp((mid - (tops[i + 1] - band)) / (2 * band))); }
    else if (i > 0 && mid < tops[i] + band) { j = i - 1; t = ease(clamp(((tops[i] + band) - mid) / (2 * band))); }
    var a = cs[i], b = cs[j];
    sky.style.setProperty("--s", mix(a.sky, b.sky, t));
    sky.style.setProperty("--g", mix(a.glow, b.glow, t));
    var nowTone = lum(t > 0.5 ? b.sky : a.sky) < 0.35 ? "dark" : "light";
    if (nowTone !== tone) { tone = nowTone; root.setAttribute("data-tone", tone); }

    /* rail */
    if (i !== active) {
      active = i;
      var id = chapters[i].id;
      railLinks.forEach(function (l) {
        if (l.getAttribute("href") === "#" + id) l.setAttribute("aria-current", "step");
        else l.removeAttribute("aria-current");
      });
    }
    if (railFill) railFill.style.transform = "scaleY(" + clamp(sy / docH).toFixed(4) + ")";

    if (!anim) return;

    /* parallax, only for chapters near the viewport */
    var amp = small ? 0.5 : 1;
    par.forEach(function (p) {
      var c = p.ch, q = (sy + vh - tops[c]) / (hgts[c] + vh);
      if (q < -0.1 || q > 1.1) return;
      var s = p.el.style, h;
      switch (p.kind) {
        case "hero-text": h = clamp(sy / vh); s.transform = "translate3d(0," + (-h * 90 * amp) + "px,0)"; s.opacity = 1 - h * 0.85; break;
        case "hero-photo": h = clamp(sy / vh); s.transform = "translate3d(0," + (h * 70 * amp) + "px,0) rotate(" + (h * 5) + "deg)"; break;
        case "photo": s.transform = "translate3d(0," + ((0.5 - q) * 50 * amp) + "px,0) rotate(" + ((q - 0.5) * 5) + "deg)"; break;
        case "sun": s.transform = "translate3d(0," + ((1 - q) * 260 - 80) + "px,0)"; break;
        case "r1": s.transform = "translate3d(0," + ((1 - q) * 40) + "px,0)"; break;
        case "r2": s.transform = "translate3d(0," + ((1 - q) * 80) + "px,0)"; break;
        case "r3": s.transform = "translate3d(0," + ((1 - q) * 130) + "px,0)"; break;
      }
    });

    /* career timeline draws itself */
    if (tl) tl.style.setProperty("--p", clamp((sy + vh * 0.7 - tlTop) / tlH).toFixed(4));

    /* mountain trail */
    if (trail && trailLen && trailCh >= 0) {
      var tq = clamp((sy + vh * 0.55 - tops[trailCh]) / hgts[trailCh]);
      trail.style.strokeDashoffset = (1 - tq).toFixed(4);
      var pt = trail.getPointAtLength(tq * trailLen);
      dot.setAttribute("cx", pt.x.toFixed(1));
      dot.setAttribute("cy", pt.y.toFixed(1));
    }
  }
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  win.addEventListener("scroll", queue, { passive: true });
  win.addEventListener("resize", function () { small = win.innerWidth < 860; measure(); }, { passive: true });
  if ("ResizeObserver" in win) new ResizeObserver(measure).observe(d.body);
  win.addEventListener("load", measure);
  small = win.innerWidth < 860;
  measure();
})();
