// Homepage: a tangled thread that pulls itself into the word "hi".
(function () {
  // The homepage has its own opening animation, so the other pages'
  // loader doesn't need to run after it in the same session.
  try { sessionStorage.setItem('seenLoader', '1'); } catch (e) {}

  // ---- thread ---------------------------------------------------------
  var W = 630, H = 440;        // svg viewBox
  var N = 420;                 // points along the thread
  var UNTANGLE_MS = 5200;
  var DOT_R = 15;
  var TAU = Math.PI * 2;

  // The word "hi", as points the thread passes through
  var HI = [[20,392],[70,345],[130,255],[172,160],[186,84],[168,44],[140,62],[126,130],[121,230],[118,320],[115,400],[122,345],[150,270],[196,232],[232,250],[242,300],[240,350],[252,394],[290,396],[330,350],[360,290],[380,238],[374,300],[370,352],[384,396],[424,398],[480,362],[545,318],[610,296]];

  var box = document.getElementById('thread');
  var line = document.getElementById('thread-line');
  var dot = document.getElementById('thread-dot');

  function smooth(a, b, x) {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  }
  function mix(p, q, k) {
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  }

  // Curve through the points (Catmull-Rom), then N evenly spaced samples
  function sample(p, n) {
    var v = [], i, j;
    for (i = 0; i < p.length - 1; i++) {
      var a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], e = p[Math.min(i + 2, p.length - 1)];
      for (j = 0; j < 14; j++) {
        var t = j / 14, s = 1 - t;
        var k0 = s * s * s, k1 = 3 * s * s * t, k2 = 3 * s * t * t, k3 = t * t * t;
        v.push([0, 1].map(function (d) {
          return k0 * b[d] + k1 * (b[d] + (c[d] - a[d]) / 6) + k2 * (c[d] - (e[d] - b[d]) / 6) + k3 * c[d];
        }));
      }
    }
    v.push(p[p.length - 1]);

    var len = [0];
    for (i = 1; i < v.length; i++) len.push(len[i - 1] + Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]));
    var out = [];
    for (i = 0, j = 1; i < n; i++) {
      var at = len[len.length - 1] * i / (n - 1);
      while (j < v.length - 1 && len[j] < at) j++;
      out.push(mix(v[j - 1], v[j], (at - len[j - 1]) / (len[j] - len[j - 1] || 1)));
    }
    return out;
  }

  // Where the point at u (0..1) sits while the thread is a knot
  function knot(u) {
    return [
      315 + 270 * Math.sin(TAU * 6.3 * u + 0.4) * (0.6 + 0.4 * Math.sin(TAU * 1.7 * u)),
      225 + 190 * Math.sin(TAU * 8.1 * u) * (0.65 + 0.35 * Math.cos(TAU * 2.3 * u))
    ];
  }

  function toPath(P) {
    var f = function (n) { return n.toFixed(1); };
    var s = 'M' + f(P[0][0]) + ' ' + f(P[0][1]);
    for (var i = 1; i < P.length - 1; i++) {
      s += 'Q' + f(P[i][0]) + ' ' + f(P[i][1]) + ' ' + f((P[i][0] + P[i + 1][0]) / 2) + ' ' + f((P[i][1] + P[i + 1][1]) / 2);
    }
    var e = P[P.length - 1];
    return s + 'L' + f(e[0]) + ' ' + f(e[1]);
  }

  var word = sample(HI, N);
  var knotted = word.map(function (_, i) { return knot(i / (N - 1)); });
  var progress = 0;            // 0 = knot, 1 = "hi"
  var wait = 900;              // pause on the knot before it untangles
  var push = 0;                // how strongly the pointer parts the thread
  var mouse = null, movedAt = 0;
  var raf = 0, last = 0;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function paint() {
    var P = word.map(function (to, i) {
      var u = i / (N - 1);
      var q = mix(knotted[i], to, smooth(0, 1, progress * 1.6 - (1 - u) * 0.6));
      if (mouse && push > 0.01) {
        var x = q[0] - mouse[0], y = q[1] - mouse[1], r = Math.hypot(x, y) || 1;
        var k = push * 70 * Math.exp(-r * r / 9000);
        q = [q[0] + x / r * k, q[1] + y / r * k];
      }
      return q;
    });
    line.setAttribute('d', toPath(P));
    dot.setAttribute('r', (DOT_R * smooth(0.86, 1, progress)).toFixed(1));
  }

  function tick(now) {
    var dt = Math.min(60, now - (last || now));
    last = now;
    var over = mouse && now - movedAt < 260;
    push += ((over ? 1 : 0) - push) * Math.min(1, dt / 160);
    if (wait > 0) wait -= dt;
    else if (progress < 1) progress = Math.min(1, progress + dt / UNTANGLE_MS);
    if (!over && push <= 0.01) push = 0;
    paint();
    // Sleep once the word is still; the pointer wakes it
    raf = progress < 1 || push > 0 || over ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (raf || reduced.matches) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  function tangle() {
    if (reduced.matches) return;
    progress = 0;
    wait = 700;
    wake();
  }

  function start() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (reduced.matches) { progress = 1; push = 0; }
    paint();
    wake();
  }

  box.addEventListener('pointermove', function (e) {
    var b = box.getBoundingClientRect();
    mouse = [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H];
    movedAt = performance.now();
    wake();
  });
  box.addEventListener('pointerdown', tangle);
  reduced.addEventListener('change', start);
  start();
})();
