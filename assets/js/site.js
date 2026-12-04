(function () {
  'use strict';
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- remove the old site's service worker and offline caches ---------- */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      regs.forEach(function (r) { r.unregister(); });
    }).catch(function () {});
  }
  if (window.caches && caches.keys) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); }).catch(function () {});

  /* ---------- theme toggle ---------- */
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  var toggle = document.querySelector('.theme-toggle');
  if (toggle) toggle.addEventListener('click', function () {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    document.dispatchEvent(new CustomEvent('themechange'));
  });

  /* ---------- header border on scroll ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- videos: play only while visible ---------- */
  var vids = document.querySelectorAll('video.loop');
  if ('IntersectionObserver' in window) {
    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (v.preload === 'none') { v.preload = 'auto'; }
          if (!reduceMotion) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else { v.pause(); }
      });
    }, { rootMargin: '120px 0px', threshold: 0.15 });
    vids.forEach(function (v) { vo.observe(v); });
  }
  if (reduceMotion) vids.forEach(function (v) { v.setAttribute('controls', ''); });

  /* ---------- reveal on scroll ---------- */
  var rev = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, { threshold: 0.08 });
    rev.forEach(function (el) { ro.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('in'); });

  /* ---------- hero: live Bak–Tang–Wiesenfeld sandpile ---------- */
  var canvas = document.getElementById('sandpile');
  if (canvas) sandpile(canvas);

  function sandpile(cv) {
    var N = 161, C = (N - 1) / 2;
    cv.width = N; cv.height = N;
    var ctx = cv.getContext('2d');
    var h = new Int32Array(N * N);
    var hot = new Uint8Array(N * N);           // fades after a site topples
    var img = ctx.createImageData(N, N);
    var queue = [], grains = 0, lastAval = 0, curAval = 0, biggest = 0;
    var elG = document.getElementById('sp-grains'), elA = document.getElementById('sp-aval');
    var pal;

    function hex(s) {
      s = s.trim();
      if (s[0] === '#') { var n = parseInt(s.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
      var m = s.match(/\d+/g); return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
    }
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function readPalette() {
      var cs = getComputedStyle(root);
      var bg = hex(cs.getPropertyValue('--surface')), teal = hex(cs.getPropertyValue('--teal')),
          acc = hex(cs.getPropertyValue('--accent')), ink = hex(cs.getPropertyValue('--ink'));
      pal = { h: [bg, mix(bg, teal, .28), mix(bg, teal, .62), mix(teal, acc, .82)], hot: ink, bg: bg };
    }
    readPalette();
    document.addEventListener('themechange', function () { readPalette(); draw(); });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { readPalette(); draw(); });

    // Relax completely (used for the initial pile; the Abelian property makes the order irrelevant).
    function relaxAll() {
      var stack = [], i;
      for (i = 0; i < N * N; i++) if (h[i] >= 4) stack.push(i);
      while (stack.length) {
        i = stack.pop();
        if (h[i] < 4) continue;
        var q = (h[i] / 4) | 0; h[i] -= 4 * q;
        var x = i % N, y = (i / N) | 0;
        if (x > 0) { h[i - 1] += q; if (h[i - 1] >= 4) stack.push(i - 1); }
        if (x < N - 1) { h[i + 1] += q; if (h[i + 1] >= 4) stack.push(i + 1); }
        if (y > 0) { h[i - N] += q; if (h[i - N] >= 4) stack.push(i - N); }
        if (y < N - 1) { h[i + N] += q; if (h[i + N] >= 4) stack.push(i + N); }
      }
    }
    function reset() {
      h.fill(0); hot.fill(0); queue = [];
      grains = 26000; h[C * N + C] = grains; relaxAll();
    }
    // One toppling wave: every unstable site topples once.
    function wave() {
      var next = [], seen = {};
      for (var k = 0; k < queue.length; k++) {
        var i = queue[k];
        if (h[i] < 4) continue;
        h[i] -= 4; hot[i] = 255; curAval++;
        var x = i % N, y = (i / N) | 0, nb = [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, y > 0 ? i - N : -1, y < N - 1 ? i + N : -1];
        for (var j = 0; j < 4; j++) { var n = nb[j]; if (n < 0) continue; h[n]++; if (h[n] >= 4 && !seen[n]) { seen[n] = 1; next.push(n); } }
        if (h[i] >= 4 && !seen[i]) { seen[i] = 1; next.push(i); }
      }
      queue = next;
    }
    function draw() {
      var d = img.data, P = pal.h, H = pal.hot;
      for (var i = 0, p = 0; i < N * N; i++, p += 4) {
        var c = P[Math.min(h[i], 3)];
        if (hot[i]) { var t = hot[i] / 255; c = mix(c, H, t * .55); }
        d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }
    function step() {
      if (!queue.length) {
        if (curAval) { lastAval = curAval; biggest = Math.max(biggest, curAval); curAval = 0; }
        var drop = 3; grains += drop; h[C * N + C] += drop; queue.push(C * N + C);
      }
      for (var w = 0; w < 6 && queue.length; w++) wave();
      for (var i = 0; i < N * N; i++) if (hot[i]) hot[i] = hot[i] > 22 ? hot[i] - 22 : 0;
      if (h[C * N + 2] > 0 || h[2 * N + C] > 0) reset();   // the pile reached the edge: start again
      if (elG) elG.textContent = grains.toLocaleString('en');
      if (elA) elA.textContent = (curAval || lastAval).toLocaleString('en');
    }
    reset(); draw();
    if (reduceMotion) return;
    var visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
    var last = 0;
    (function loop(t) {
      requestAnimationFrame(loop);
      if (!visible || document.hidden || t - last < 33) return;
      last = t; step(); draw();
    })(0);
  }
})();
