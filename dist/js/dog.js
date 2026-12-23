// Bat dog that follows the cursor around the page.
// Traced from "assets/Walking dog · Loop.png" and split into jointed parts.
// Shapes and joints use the picture's own pixel coordinates (ground = y 1360).
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // ---- Tweak these ----
  var WIDTH = 115;        // dog size on screen, px
  var SIT_AFTER = 3000;   // ms without cursor movement before sitting
  var MAX_SPEED = 360;    // px per second
  var GAP = 78;           // how far from the cursor it stops, px
  var MAX_SLOPE = 0.8;    // steepest diagonal it walks (rise / run)
  var PERCH_MIN = 1200;   // ms he stays on the button before he'll follow
  var FLOOR = 14;         // px between its paws and the window's bottom edge

  var COAT = '#DFA654', COAT_FAR = '#B57C38';   // golden retriever
  var SUIT = '#30364C', FOLD = '#475070', ACCENT = '#ED644A';
  var SCALE = WIDTH / 1720;
  var CX = 1000, GROUND = 1360;

  // ---- Artwork ----
  var HAUNCH = 'M628,860C632,890 628,905 618,916C570,957 520,935 490,970C470,997 474,1040 482,1069A62 62 0 0 0 605,1094C680,1104 740,1098 783,1075C870,1040 950,960 952,864C950,740 850,690 770,700C690,710 640,770 628,860Z';
  var ARM = 'M1290,880L1303,996L1307,1036C1313,1060 1320,1084 1328,1110A65 65 0 0 0 1458,1110L1451,969L1450,880A80 80 0 0 0 1290,880Z';
  var FOREARM = 'M1328,1110C1343,1158 1361,1205 1384,1272A42 42 0 0 0 1466,1290L1458,1110A65 65 0 0 0 1328,1110Z';
  var FOREPAW = 'M1384,1268L1416,1360H1555C1553,1328 1525,1285 1466,1272A44 44 0 0 0 1384,1268Z';

  var LEGS = [
    { hind: 1, far: 1, phase: 0.5, center: 800, H: [840, 800], K: [787, 1110], A: [848, 1300],
      sit: { K: [775, 1290], haunch: -8, shin: -68 },
      parts: ['M700,900L723,1095A66 66 0 0 0 850,1130L863,1102C935,1080 985,1000 994,895C990,760 720,740 700,900Z',
        'M723,1095L715,1174L797,1303A50 50 0 0 0 894,1293C894,1293 828,1235 815,1197C808,1165 835,1120 863,1102A72 72 0 0 0 723,1095Z',
        'M797,1303L825,1360H968C965,1335 940,1297 894,1293A52 52 0 0 0 797,1303Z'] },
    { far: 1, phase: 0.5, center: 1440, dx: 60, H: [1355, 880], K: [1394, 1110], A: [1425, 1290], parts: [ARM, FOREARM, FOREPAW] },
    { hind: 1, phase: 0, center: 770, H: [790, 800], K: [543, 1072], A: [640, 1300],
      sit: { K: [715, 1290], haunch: -20, shin: -63 },
      parts: [HAUNCH,
        'M482,1069C484,1120 550,1280 566,1316A66 66 0 0 0 706,1290C692,1270 672,1262 650,1248C615,1220 604,1150 605,1094A62 62 0 0 0 482,1069Z',
        'M566,1300L565,1316L605,1360H733C722,1315 712,1290 692,1272A66 66 0 0 0 566,1300Z'] },
    { phase: 0, center: 1380, dx: 0, H: [1355, 880], K: [1394, 1110], A: [1425, 1290], parts: [ARM, FOREARM, FOREPAW] }
  ];

  var TORSO = 'M1403,350C1300,490 900,540 610,603L600,680L631,738C622,810 625,850 628,860C700,960 860,940 952,864C1040,930 1180,972 1303,996L1453,951C1620,865 1657,770 1657,640C1657,590 1652,530 1640,456L1640,420C1550,430 1470,400 1403,350Z';
  var TAIL = 'M640,590L610,603L295,750C205,788 168,740 168,673C125,740 135,805 190,856C212,874 245,866 266,845L243,893C310,920 375,860 414,787C412,815 375,886 375,886C440,915 495,850 518,765C527,780 508,866 508,866C545,850 575,805 588,765C590,800 577,836 577,836C600,810 620,765 631,738L690,700Z';
  var HEAD = 'M1526,104C1570,101 1610,107 1640,115L1671,162L1848,197C1842,250 1835,270 1813,310C1770,333 1700,351 1640,362L1640,440C1560,470 1450,420 1408,350C1424,305 1427,270 1425,232C1420,180 1470,110 1526,104Z';
  var NOSE = 'M1792,184L1846,192C1876,204 1868,250 1834,256C1802,250 1786,216 1792,184Z';
  // Bat cowl: pointed ears, open muzzle, white eye.
  var COWL = 'M1396,384C1420,315 1427,270 1425,232C1421,175 1445,130 1482,110C1462,40 1458,-40 1470,-120C1530,-60 1575,20 1596,104L1640,115L1671,162L1752,178C1742,222 1700,246 1652,252C1602,266 1584,320 1590,424C1530,428 1450,418 1396,384Z';
  var FAR_EAR = 'M1545,108C1550,30 1565,-40 1592,-100C1630,-40 1645,40 1640,120Z';
  var EYE = 'M1566,168C1596,186 1626,188 1664,180C1656,218 1590,226 1566,168Z';
  var COLLAR = 'M1414,338C1490,400 1540,430 1640,426V456C1530,467 1475,452 1403,372L1407,355Z';

  // ---- Build the SVG ----
  var NS = 'http://www.w3.org/2000/svg';
  function path(parent, d, fill, stroke, width) {
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', fill);
    if (stroke) {
      p.setAttribute('stroke', stroke);
      p.setAttribute('stroke-width', width);
      p.setAttribute('stroke-linejoin', 'round');
    }
    return parent.appendChild(p);
  }
  function make(d, fill) { return [path(svg, d, fill)]; }

  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 2000 ' + GROUND);
  svg.setAttribute('aria-hidden', 'true');
  svg.id = 'cursor-dog';
  svg.style.cssText = 'position:fixed;left:0;top:0;z-index:40;pointer-events:none;overflow:visible;will-change:transform;' +
    'width:' + 2000 * SCALE + 'px;height:' + GROUND * SCALE + 'px;' +
    'transform-origin:' + CX * SCALE + 'px ' + GROUND * SCALE + 'px';

  function addLeg(leg) {
    leg.els = leg.parts.map(function (d) { return make(d, leg.far ? COAT_FAR : COAT); });
    leg.l1 = dist(leg.H, leg.K); leg.l2 = dist(leg.K, leg.A);
    leg.a1 = angle(leg.H, leg.K); leg.a2 = angle(leg.K, leg.A);
  }
  addLeg(LEGS[0]); addLeg(LEGS[1]);
  var tail = make(TAIL, COAT), torso = make(TORSO, COAT);
  addLeg(LEGS[2]); addLeg(LEGS[3]);
  // A round joint keeps the neck filled however far the head turns.
  var neckJoint = make('M1409,400A116 116 0 0 1 1641,400A116 116 0 0 1 1409,400Z', COAT);
  var head = [].concat(make(HEAD, COAT), make(FAR_EAR, FOLD), make(COWL, SUIT), make(EYE, '#FFFFFF'), make(NOSE, '#1A1A1A'));

  // Cape: five strands run from the collar to the hem, with a pleat between
  // each pair. Every strand is [collar, bend, bend, hem].
  var STILL = [
    [[1408, 322], [1290, 462], [900, 505], [590, 590]],
    [[1424, 346], [1310, 510], [960, 600], [610, 715]],
    [[1438, 386], [1335, 560], [1030, 690], [680, 815]],
    [[1456, 402], [1365, 610], [1110, 770], [790, 890]],
    [[1476, 418], [1400, 650], [1210, 830], [930, 930]]
  ];
  var FLYING = [
    [[1408, 322], [1170, 330], [760, 440], [330, 300]],
    [[1424, 346], [1190, 420], [800, 530], [345, 450]],
    [[1438, 386], [1220, 490], [850, 610], [410, 590]],
    [[1456, 402], [1260, 550], [920, 680], [520, 710]],
    [[1476, 418], [1310, 600], [1010, 740], [665, 800]]
  ];
  var capeBase = path(svg, '', SUIT, SUIT, 10);
  var pleats = [0, 1, 2, 3].map(function (i) { return path(svg, '', i % 2 ? SUIT : FOLD); });
  var cape = [capeBase].concat(pleats);
  var collar = make(COLLAR, ACCENT);

  function drawCape(fly, flutter) {
    var strands = STILL.map(function (rest, i) {
      return rest.map(function (pt, j) {
        // A ripple travels from collar to hem and grows as it goes.
        var ripple = Math.sin(time * 10 - j * 1.25 - i * 0.55) * flutter * [0, 14, 34, 52][j];
        return [lerp(pt[0], FLYING[i][j][0], fly) + ripple * 0.35, lerp(pt[1], FLYING[i][j][1], fly) + ripple];
      });
    });
    function xy(p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }
    function down(a) { return 'C' + xy(a[1]) + ' ' + xy(a[2]) + ' ' + xy(a[3]); }
    function scallop(a, b) {   // hem curves inward between points, like a bat wing
      var mid = [(a[3][0] + b[3][0]) / 2, (a[3][1] + b[3][1]) / 2], pull = [(a[2][0] + b[2][0]) / 2, (a[2][1] + b[2][1]) / 2];
      return 'Q' + xy([lerp(mid[0], pull[0], 0.32), lerp(mid[1], pull[1], 0.32)]) + ' ' + xy(b[3]);
    }
    function up(a) { return 'C' + xy(a[2]) + ' ' + xy(a[1]) + ' ' + xy(a[0]) + 'Z'; }
    var whole = 'M' + xy(strands[0][0]) + down(strands[0]);
    pleats.forEach(function (el, i) {
      var a = strands[i], b = strands[i + 1], hem = scallop(a, b);
      el.setAttribute('d', 'M' + xy(a[0]) + down(a) + hem + up(b));
      whole += hem;
    });
    whole += up(strands[4]);
    capeBase.setAttribute('d', whole);
  }

  // ---- Helpers ----
  function dist(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function angle(a, b) { return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function ease(rate, dt) { return 1 - Math.exp(-rate * dt); }
  function rotated(v, deg) {
    var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
  }
  function place(els, pivot, to, deg) {
    var t = 'translate(' + to[0].toFixed(1) + ' ' + to[1].toFixed(1) + ') rotate(' + deg.toFixed(2) + ') translate(' + -pivot[0] + ' ' + -pivot[1] + ')';
    els.forEach(function (el) { el.setAttribute('transform', t); });
  }

  // ---- State ----
  var vw, vh;
  function measure() { vw = document.documentElement.clientWidth; vh = window.innerHeight; }
  measure();
  window.addEventListener('resize', measure);

  var x = Math.max(WIDTH * 0.7, vw * 0.1), lift = 0;   // lift = px above the floor
  var speed = 0, slope = 0, facing = 1, flip = 1, side = -1, crossing = false, walking = false;
  var sit = 1, walk = 0, phase = 0, look = 0, tilt = 0, reach = GAP, fly = 0, flyV = 0, time = 0, last = 0;
  var cursor = null, lastMove = -Infinity;

  // On load he sits on top of the element marked data-dog-perch, and stays
  // there until the cursor really moves (and the page loader has lifted).
  var perch = document.querySelector('[data-dog-perch]');
  var firstSeen = null, settledAt = 0;
  function sitOnPerch(now) {
    var box = perch.getBoundingClientRect();
    x = box.left + box.width / 2 + 130 * SCALE;
    lift = vh - FLOOR - box.top;
    if (!settledAt && !document.documentElement.classList.contains('is-loading')) settledAt = now;
  }

  window.addEventListener('mousemove', function (e) {
    var now = performance.now();
    if (perch) {
      if (!settledAt || now - settledAt < PERCH_MIN) return;
      if (!firstSeen) firstSeen = { x: e.clientX, y: e.clientY };
      if (Math.hypot(e.clientX - firstSeen.x, e.clientY - firstSeen.y) < 6) return;
      perch = null;
      lift = clamp(lift, 0, vh);
    }
    // Browsers also fire mousemove on scroll or layout changes; ignore those.
    if (cursor && cursor.x === e.clientX && cursor.y === e.clientY) return;
    cursor = { x: e.clientX, y: e.clientY };
    lastMove = now;
  }, { passive: true });

  // ---- Where to go ----
  function steer(dt, now) {
    var wanted = 0, wantedSlope = 0;
    if (cursor) {
      var margin = WIDTH * 0.55, floorY = vh - FLOOR;
      // Keep its body level with the cursor, without leaving the window.
      var goalLift = clamp(floorY - WIDTH * 0.4 - cursor.y, 0, Math.max(0, floorY - WIDTH));
      var goalX = function (s) { return clamp(cursor.x + s * (crossing ? reach : GAP), margin, vw - margin); };

      if (crossing && Math.abs(cursor.x - x) > reach + GAP) crossing = false;
      if (!crossing) side = x < cursor.x ? -1 : 1;
      var dx = goalX(side) - x, dy = goalLift - lift;

      // Level with the cursor but too high or low: a dog can't slide sideways,
      // so it cuts diagonally past the cursor to the other side.
      if (Math.abs(dx) < 8) {
        crossing = false;
        if (Math.abs(dy) > 26 && Math.abs(goalX(-side) - x) > GAP) {
          crossing = true;
          reach = clamp(Math.abs(dy) / MAX_SLOPE - GAP, GAP, 260);
          side = -side;
          dx = goalX(side) - x;
        }
      }

      if (Math.abs(dx) > (walking ? 5 : 26)) {
        walking = true;
        facing = dx > 0 ? 1 : -1;
        wantedSlope = clamp(dy / Math.max(Math.abs(dx), 40), -MAX_SLOPE, MAX_SLOPE);
        // Get up and turn around before setting off.
        if (sit < 0.3 && flip * facing > 0.2) wanted = clamp(Math.abs(dx) * 2.8, 32, MAX_SPEED) / Math.hypot(1, slope);
      } else {
        walking = false;
        if (Math.abs(cursor.x - x) > 30) facing = cursor.x > x ? 1 : -1;
      }
    }

    speed += (wanted - speed) * ease(wanted > speed ? 5 : 11, dt);
    if (speed < 2 && !wanted) speed = 0;
    slope += (wantedSlope - slope) * ease(7, dt);
    x += facing * speed * dt;
    lift = Math.max(0, lift + slope * speed * dt);
    flip += clamp(facing - flip, -dt * 9, dt * 9);

    var resting = !walking && speed < 10 && now - lastMove > SIT_AFTER;
    if (walking) sit = Math.max(0, sit - dt / 0.35);
    else if (resting || sit > 0.5) sit = Math.min(1, sit + dt / 0.6);
    else sit = Math.max(0, sit - dt / 0.35);
  }

  // ---- Pose ----
  function pose(dt) {
    var s = smooth(sit), pace = speed * Math.hypot(1, slope), run = clamp((pace - 60) / 230, 0, 1);
    walk += (clamp(speed / 50, 0, 1) - walk) * ease(12, dt);

    // Stride and ground contact set the pace, so planted paws don't skate.
    var stride = lerp(210, 350, run), duty = lerp(0.62, 0.36, run);
    phase = (phase + pace * dt * duty / (stride * SCALE)) % 1;

    var beat = Math.sin(phase * Math.PI * 4);
    var breath = Math.sin(time * 2.4) * (1 - walk);
    var theta = lerp(walk * Math.sin(phase * Math.PI * 2) * lerp(0.8, 2.5, run), -36, s);
    var anchor = [1355, 880];
    var at = [1355 - 10 * s, 880 + walk * lerp(24, 30, run) + walk * beat * lerp(5, 16, run) + breath * 2 + 6 * s];
    function onBody(p) {
      var v = rotated([p[0] - anchor[0], p[1] - anchor[1]], theta);
      return [at[0] + v[0], at[1] + v[1]];
    }

    LEGS.forEach(function (leg) {
      var dx = leg.dx || 0;
      var hip = onBody(leg.H);
      hip[0] += dx;

      // Paw path: slide back along the ground, then lift and swing forward.
      var lag = leg.hind ? 0 : lerp(0.25, 0.5, clamp(pace / 115, 0, 1));
      var p = (phase + leg.phase + 1 - lag) % 1, fx, up = 0, toe = 0;
      if (p < duty) {
        var t = p / duty;
        fx = lerp(stride / 2, -stride / 2, t);
        toe = 28 * Math.pow(Math.max(0, t - 0.7) / 0.3, 2);
        up = toe * 1.1;
      } else {
        var q = (p - duty) / (1 - duty);
        fx = lerp(-stride / 2, stride / 2, smooth(q));
        toe = lerp(28, -8, q) + 30 * Math.sin(q * Math.PI);
        up = 31 * (1 - q) + lerp(60, 105, run) * Math.sin(q * Math.PI);
      }
      var foot = [
        lerp(leg.A[0] + dx, leg.center + fx, walk),
        leg.A[1] - up * walk
      ];
      toe *= walk;

      // Two-bone IK. Hind legs bend backward, front legs forward.
      var d = clamp(dist(hip, foot), Math.abs(leg.l1 - leg.l2) + 1, leg.l1 + leg.l2 - 0.5);
      var inner = Math.acos(clamp((leg.l1 * leg.l1 + d * d - leg.l2 * leg.l2) / (2 * leg.l1 * d), -1, 1)) * 180 / Math.PI;
      var a1 = angle(hip, foot) + (leg.hind ? inner : -inner);
      var v = rotated([leg.l1, 0], a1);
      var knee = [hip[0] + v[0], hip[1] + v[1]];
      var r1 = a1 - leg.a1, r2 = angle(knee, foot) - leg.a2;

      if (leg.sit) {   // fold the haunch and lay the lower leg on the ground
        r1 = lerp(r1, leg.sit.haunch, s);
        r2 = lerp(r2, leg.sit.shin, s);
        knee = [lerp(knee[0], leg.sit.K[0], s), lerp(knee[1], leg.sit.K[1], s)];
        toe = lerp(toe, 0, s);
      }
      var shin = rotated([leg.A[0] - leg.K[0], leg.A[1] - leg.K[1]], r2);
      place(leg.els[0], leg.K, knee, r1);
      place(leg.els[1], leg.K, knee, r2);
      place(leg.els[2], leg.A, [knee[0] + shin[0], knee[1] + shin[1]], toe);
    });

    place(torso, anchor, at, theta);
    place(cape, anchor, at, theta);

    // Tail: sways on the move, wags while waiting.
    var wag = Math.sin(time * 9) * lerp(3, 8, s) * (1 - walk) + Math.sin(phase * Math.PI * 2) * 7 * walk;
    place(tail, [640, 660], onBody([640, 660]), theta + 33 * s + wag + 5 * run * walk);

    // Head: stays level and watches the cursor.
    var aim = 0;
    if (cursor) {
      var eyeY = vh - FLOOR - lift - 1150 * SCALE;
      aim = clamp(Math.atan2(cursor.y - eyeY, Math.max(90, Math.abs(cursor.x - x))) * 180 / Math.PI * 0.4, -18, 10);
    }
    look += (aim - look) * ease(6, dt);
    var headAngle = theta * 0.25 + look + walk * beat * 1.5;
    var neck = onBody([1525, 400]);
    place(neckJoint, [1525, 400], neck, theta);
    place(head, [1525, 400], neck, headAngle);
    place(collar, [1525, 400], neck, (theta + headAngle) / 2);   // bends halfway with the neck

    // The cape is on a loose spring, so it lags, billows and settles.
    var wind = clamp(pace / 170, 0, 1);
    flyV += ((wind - fly) * 55 - flyV * 7) * dt;
    fly += flyV * dt;
    drawCape(clamp(fly, -0.04, 1.15), 0.06 + 0.94 * clamp(fly, 0, 1));

    tilt += (-Math.atan(slope) * 180 / Math.PI * 0.4 * walk - tilt) * ease(8, dt);
    var turn = Math.abs(flip) < 0.12 ? 0.12 * facing : flip;
    svg.style.transform = 'translate3d(' + (x - CX * SCALE).toFixed(2) + 'px,' + (vh - FLOOR - lift - GROUND * SCALE).toFixed(2) + 'px,0) ' +
      'scale(' + turn.toFixed(3) + ',1) rotate(' + tilt.toFixed(2) + 'deg)';
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    time += dt;
    if (perch) sitOnPerch(now);
    else steer(dt, now);
    pose(dt);
    requestAnimationFrame(frame);
  }

  // ---- Bone cursor (primary color; ivory over anything clickable, since buttons turn coral on hover) ----
  // Flat cartoon bone: one color plus one darker shade along the underside.
  function bone(color, shade, fallback) {
    var shape = 'M-7,-3C-3,-2.5 3,-2.5 7,-3C6.8,-6.6 10,-8.2 12.6,-6.8C15.2,-5.4 15.2,-2 13.2,0C15.2,2 15.2,5.4 12.6,6.8C10,8.2 6.8,6.6 7,3C3,2.5 -3,2.5 -7,3C-6.8,6.6 -10,8.2 -12.6,6.8C-15.2,5.4 -15.2,2 -13.2,0C-15.2,-2 -15.2,-5.4 -12.6,-6.8C-10,-8.2 -6.8,-6.6 -7,-3Z';
    var art = '<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42"><clipPath id="c"><path d="' + shape + '"/></clipPath>' +
      '<g transform="translate(21 21) rotate(45) scale(1.2)"><path d="' + shape + '" fill="' + shade + '"/>' +
      '<g clip-path="url(#c)"><path d="' + shape + '" transform="translate(.6 -2)" fill="' + color + '"/></g></g></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(art) + '") 10 10, ' + fallback;
  }
  var cursors = document.createElement('style');
  cursors.textContent = 'html, body, body * { cursor: ' + bone(ACCENT, '#B93F2A', 'auto') + '; }' +
    'body a, body a *, body button, body button *, body [role="button"] { cursor: ' + bone('#E6CC98', '#BF9857', 'pointer') + ' !important; }' +
    '.thread * { cursor: inherit; }';   // the hero thread keeps its grab hand
  document.head.appendChild(cursors);

  document.body.appendChild(svg);
  requestAnimationFrame(frame);
})();
