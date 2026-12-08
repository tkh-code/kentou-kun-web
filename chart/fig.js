/* 部材図（画面と計算書の簡潔版に出す）。CAD 風の黒線。寸法・名称は図に直接書く。
 * 部品側は  figure: function (v, K) { return [CHART.fig.beam({...}), CHART.fig.rcSec({...})]; }  のように使う。
 * 戻り値は { title, svg } の配列（core.js が並べる）。
 */
(function () {
  var F = CHART.fig = {};
  var INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1', RED = '#c62828';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n(x) { return Math.round(x * 10) / 10; }
  function svg(w, h, body) {
    return '<svg class="kfig" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" font-family="Meiryo, sans-serif" font-size="11" fill="none" stroke="' + INK + '" stroke-width="1.2">' + body + '</svg>';
  }
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + n(x) + '" y="' + n(y) + '" fill="' + (o.c || INK) + '" stroke="none" text-anchor="' + (o.a || 'middle') + '"' +
      (o.size ? ' font-size="' + o.size + '"' : '') + (o.rot ? ' transform="rotate(' + o.rot + ' ' + n(x) + ' ' + n(y) + ')"' : '') + '>' + esc(s) + '</text>';
  }
  function L(x1, y1, x2, y2, o) {
    o = o || {};
    return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '"' + (o.c ? ' stroke="' + o.c + '"' : '') + (o.w ? ' stroke-width="' + o.w + '"' : '') + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + '/>';
  }
  function R(x, y, w, h, o) {
    o = o || {};
    return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '"' + (o.fill ? ' fill="' + o.fill + '"' : '') + (o.rx ? ' rx="' + o.rx + '"' : '') + (o.w ? ' stroke-width="' + o.w + '"' : '') + '/>';
  }
  function C(x, y, r, o) { o = o || {}; return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '"' + (o.fill ? ' fill="' + o.fill + '"' : '') + (o.w != null ? ' stroke-width="' + o.w + '"' : '') + '/>'; }
  function P(d, o) { o = o || {}; return '<path d="' + d + '"' + (o.fill ? ' fill="' + o.fill + '"' : '') + (o.w ? ' stroke-width="' + o.w + '"' : '') + (o.c ? ' stroke="' + o.c + '"' : '') + '/>'; }
  // 寸法線（水平・垂直）
  function dimH(x1, x2, y, label) {
    return L(x1, y, x2, y, { w: 0.8 }) + L(x1, y - 4, x1, y + 4, { w: 0.8 }) + L(x2, y - 4, x2, y + 4, { w: 0.8 }) + T((x1 + x2) / 2, y - 4, label, { size: 10.5 });
  }
  function dimV(x, y1, y2, label) {
    return L(x, y1, x, y2, { w: 0.8 }) + L(x - 4, y1, x + 4, y1, { w: 0.8 }) + L(x - 4, y2, x + 4, y2, { w: 0.8 }) + T(x - 5, (y1 + y2) / 2, label, { size: 10.5, rot: -90 });
  }
  function arrowDown(x, y1, y2) { return L(x, y1, x, y2, { w: 1 }) + P('M' + n(x - 3.5) + ' ' + n(y2 - 6) + 'L' + n(x) + ' ' + n(y2) + 'L' + n(x + 3.5) + ' ' + n(y2 - 6) + 'Z', { fill: INK, w: 0.6 }); }
  function pin(x, y) { return P('M' + x + ' ' + y + 'L' + (x - 8) + ' ' + (y + 13) + 'H' + (x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function roller(x, y) { return P('M' + x + ' ' + y + 'L' + (x - 8) + ' ' + (y + 11) + 'H' + (x + 8) + 'Z', { fill: '#fff' }) + C(x - 4, y + 14, 2.5) + C(x + 4, y + 14, 2.5) + L(x - 12, y + 17, x + 12, y + 17); }
  function fixL(x, y, h) { var s = L(x, y - h, x, y + h, { w: 2 }); for (var i = -h; i < h; i += 6) s += L(x, y + i, x - 6, y + i + 6, { w: 0.8 }); return s; }
  function fixR(x, y, h) { var s = L(x, y - h, x, y + h, { w: 2 }); for (var i = -h; i < h; i += 6) s += L(x, y + i, x + 6, y + i + 6, { w: 0.8 }); return s; }
  function fixB(x, y, w) { var s = L(x - w, y, x + w, y, { w: 2 }); for (var i = -w; i < w; i += 6) s += L(x + i, y, x + i + 6, y + 6, { w: 0.8 }); return s; }
  F.svg = svg; F.T = T; F.L = L; F.R = R; F.C = C; F.P = P; F.dimH = dimH; F.dimV = dimV;

  // ---- 梁のモデル図
  // o: { sup: 'simple'|'cant'|'fixed'|'cont'|'propped', L: m, w: 'w=4.6 kN/m', P: 'P=10 kN', Ppos: 0.5, marks: ['左端','中央','右端'], M: [ML,MC,MR] 端部モーメント図の形 }
  F.beam = function (o) {
    o = o || {};
    var W = 380, x1 = 40, x2 = 340, y = (o.w || o.P) ? 66 : 28, sup = o.sup || 'simple', s = '';
    if (sup === 'cant') x2 = 320;
    if (o.w) { for (var i = 0; i <= 10; i++) s += arrowDown(x1 + (x2 - x1) * i / 10, y - 30, y - 3); s += L(x1, y - 30, x2, y - 30, { w: 1 }) + T((x1 + x2) / 2, y - 36, o.w); }
    if (o.P) { var xp = x1 + (x2 - x1) * (o.Ppos == null ? (sup === 'cant' ? 1 : 0.5) : o.Ppos); s += L(xp, y - 52, xp, y - 3, { w: 2 }) + P('M' + (xp - 5) + ' ' + (y - 11) + 'L' + xp + ' ' + (y - 2) + 'L' + (xp + 5) + ' ' + (y - 11) + 'Z', { fill: INK }) + T(xp + 6, y - 46, o.P, { a: 'start' }); }
    s += R(x1, y - 3, x2 - x1, 6, { fill: FILL });
    if (sup === 'simple') s += pin(x1, y + 3) + roller(x2, y + 3);
    else if (sup === 'cant') s += fixL(x1, y, 22);
    else if (sup === 'fixed' || sup === 'cont') s += fixL(x1, y, 22) + fixR(x2, y, 22);
    else if (sup === 'propped') s += fixL(x1, y, 22) + roller(x2, y + 3);
    var yb = y + 26;
    (o.marks || []).forEach(function (mk, i, a) {
      var xm = a.length === 1 ? (x1 + x2) / 2 : x1 + (x2 - x1) * i / (a.length - 1);
      s += L(xm, y + 6, xm, yb - 2, { w: 0.8, dash: '2 2', c: MUTE }) + T(xm, yb + 9, mk, { size: 10, c: MUTE });
    });
    if (o.L != null) s += dimH(x1, x2, yb + 30, 'L = ' + o.L + ' m');
    var H = yb + 40;
    // 曲げモーメント図（端部は上引張りを上、中央は下引張りを下に描く）
    if (o.M && o.M.vals) {
      var mv = o.M.vals, mx = Math.max.apply(null, mv.map(Math.abs)) || 1, k = 26 / mx, yM = H + 50;
      var f = function (t) { var a0 = -mv[0], a1 = mv[1], a2 = -mv[2]; return a0 * (t - 0.5) * (t - 1) * 2 + a1 * t * (1 - t) * 4 + a2 * t * (t - 0.5) * 2; };
      var d = 'M' + x1 + ' ' + yM;
      for (var j = 0; j <= 40; j++) d += 'L' + n(x1 + (x2 - x1) * j / 40) + ' ' + n(yM + f(j / 40) * k);
      d += 'L' + x2 + ' ' + yM + 'Z';
      s += P(d, { fill: '#e6eefb', w: 1, c: '#3b6fd8' }) + L(x1, yM, x2, yM, { w: 1 });
      [0, 0.5, 1].forEach(function (t, i) {
        var yy = yM + f(t) * k, up = f(t) < 0;
        s += T(x1 + (x2 - x1) * t + (i === 0 ? 4 : i === 2 ? -4 : 0), up ? yy - 4 : yy + 13, CHART.fmt(mv[i]), { size: 10.5, a: i === 0 ? 'start' : i === 2 ? 'end' : 'middle', c: '#2a55b0' });
      });
      s += T(x1, H + 6, o.M.label || 'M 図', { a: 'start', size: 10.5, c: MUTE });
      H = yM + 44;
    }
    return { title: o.title || '梁のモデル', svg: svg(W, H, s) };
  };

  // ---- 柱の図（立面）
  F.column = function (o) {
    o = o || {};
    var W = 200, H = 230, x = 100, y1 = 40, y2 = 200, s = '';
    s += R(x - 9, y1, 18, y2 - y1, { fill: FILL });
    s += fixB(x, y2, 26);
    if (o.top === 'fix') s += L(x - 26, y1, x + 26, y1, { w: 2 });
    if (o.N) s += L(x, y1 - 32, x, y1 - 2, { w: 2 }) + P('M' + (x - 5) + ' ' + (y1 - 10) + 'L' + x + ' ' + (y1 - 1) + 'L' + (x + 5) + ' ' + (y1 - 10) + 'Z', { fill: INK }) + T(x + 8, y1 - 22, o.N, { a: 'start' });
    if (o.Q) s += L(x - 50, y1 + 10, x - 11, y1 + 10, { w: 2 }) + P('M' + (x - 19) + ' ' + (y1 + 5) + 'L' + (x - 10) + ' ' + (y1 + 10) + 'L' + (x - 19) + ' ' + (y1 + 15) + 'Z', { fill: INK }) + T(x - 52, y1 + 4, o.Q, { a: 'start' });
    if (o.M) s += P('M' + (x + 22) + ' ' + (y1 + 30) + 'A 16 16 0 1 1 ' + (x + 22) + ' ' + (y1 + 6), { w: 1 }) + T(x + 42, y1 + 22, o.M, { a: 'start' });
    if (o.H != null) s += dimV(x - 40, y1, y2, 'h = ' + o.H + ' m');
    return { title: o.title || '柱のモデル', svg: svg(W, H, s) };
  };

  // ---- RC 長方形断面と配筋
  // o: { b, D, top: n | [n1,n2], bot: n | [n1,n2], dia: 'D22', diaB, st: '2-D10@150', cover: 40, title }
  F.rcSec = function (o) {
    o = o || {};
    var b = +o.b || 400, D = +o.D || 600, maxW = 150, maxH = 190, k = Math.min(maxW / b, maxH / D), w = b * k, h = D * k;
    var W = w + 110, H = h + 70, x0 = 60, y0 = 26, s = '';
    s += R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 });
    var cv = (o.cover || 40) * k, d = Math.max(3, (CHART.rc ? CHART.rc.dia(o.dia || 'D22') : 22) * k), dB = o.diaB ? Math.max(3, CHART.rc.dia(o.diaB) * k) : d;
    s += R(x0 + cv, y0 + cv, w - 2 * cv, h - 2 * cv, { rx: 3, w: 0.9 });
    function row(nb, yy, rr) {
      if (!(nb > 0)) return '';
      var t = '', xa = x0 + cv + rr + 2, xb = x0 + w - cv - rr - 2;
      for (var i = 0; i < nb; i++) t += C(nb === 1 ? (xa + xb) / 2 : xa + (xb - xa) * i / (nb - 1), yy, rr, { fill: INK, w: 0 });
      return t;
    }
    var T1 = [].concat(o.top || 0), B1 = [].concat(o.bot || 0);
    s += row(T1[0], y0 + cv + d / 2 + 2, d / 2) + row(T1[1], y0 + cv + d * 2 + 4, d / 2);
    s += row(B1[0], y0 + h - cv - dB / 2 - 2, dB / 2) + row(B1[1], y0 + h - cv - dB * 2 - 4, dB / 2);
    s += dimH(x0, x0 + w, H - 10, 'B = ' + b) + dimV(x0 - 16, y0, y0 + h, 'D = ' + D);
    var lab = [];
    if (T1[0]) lab.push(['上', (T1[1] > 0 ? T1[0] + '/' + T1[1] : T1[0]) + '-' + (o.dia || '')]);
    if (B1[0]) lab.push(['下', (B1[1] > 0 ? B1[0] + '/' + B1[1] : B1[0]) + '-' + (o.diaB || o.dia || '')]);
    if (o.st) lab.push(['ST', o.st]);
    lab.forEach(function (x, i) { s += T(x0 + w + 8, y0 + 12 + i * 15, x[0] + ' ' + x[1], { a: 'start', size: 10.5 }); });
    return { title: o.title || '断面', svg: svg(Math.max(W, x0 + w + 8 + 90), H, s) };
  };
  // ---- RC 柱断面（四辺に主筋）
  F.rcColSec = function (o) {
    o = o || {};
    var b = +o.b || 600, D = +o.D || 600, k = Math.min(160 / b, 160 / D), w = b * k, h = D * k, x0 = 50, y0 = 22, s = '';
    s += R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 });
    var cv = (o.cover || 50) * k, d = Math.max(3, (CHART.rc ? CHART.rc.dia(o.dia || 'D25') : 25) * k), nx = Math.max(2, o.nx || 4), ny = Math.max(2, o.ny || 4);
    s += R(x0 + cv, y0 + cv, w - 2 * cv, h - 2 * cv, { rx: 3, w: 0.9 });
    var xa = x0 + cv + d / 2 + 2, xb = x0 + w - cv - d / 2 - 2, ya = y0 + cv + d / 2 + 2, yb = y0 + h - cv - d / 2 - 2, i;
    for (i = 0; i < nx; i++) { var xx = xa + (xb - xa) * i / (nx - 1); s += C(xx, ya, d / 2, { fill: INK, w: 0 }) + C(xx, yb, d / 2, { fill: INK, w: 0 }); }
    for (i = 1; i < ny - 1; i++) { var yy = ya + (yb - ya) * i / (ny - 1); s += C(xa, yy, d / 2, { fill: INK, w: 0 }) + C(xb, yy, d / 2, { fill: INK, w: 0 }); }
    s += dimH(x0, x0 + w, y0 + h + 22, 'b = ' + b) + dimV(x0 - 16, y0, y0 + h, 'D = ' + D);
    var lab = [];
    if (o.main) lab.push(o.main); if (o.hoop) lab.push('HOOP ' + o.hoop);
    lab.forEach(function (x, j) { s += T(x0 + w + 8, y0 + 12 + j * 15, x, { a: 'start', size: 10.5 }); });
    return { title: o.title || '柱断面', svg: svg(x0 + w + 110, h + 64, s) };
  };

  // ---- 鉄骨断面（H・□・○・[・C）
  F.steelSec = function (name, title) {
    var p = CHART.steel && CHART.steel.get ? CHART.steel.get(name) : null;
    if (!p) return { title: title || '断面', svg: svg(200, 60, T(100, 34, String(name || '断面名なし'))) };
    var Hh = p.H || p.D, Bb = p.B || p.D, k = Math.min(130 / Bb, 170 / Hh, 1.6), w = Bb * k, h = Hh * k, x0 = 50, y0 = 18, s = '', cx = x0 + w / 2;
    var tw = Math.max(1.5, (p.tw || p.t) * k), tf = Math.max(1.5, (p.tf || p.t) * k);
    if (p.kind === 'H') s += P('M' + x0 + ' ' + y0 + 'h' + n(w) + 'v' + n(tf) + 'H' + n(cx + tw / 2) + 'V' + n(y0 + h - tf) + 'H' + n(x0 + w) + 'v' + n(tf) + 'H' + x0 + 'v' + n(-tf) + 'H' + n(cx - tw / 2) + 'V' + n(y0 + tf) + 'H' + x0 + 'Z', { fill: FILL });
    else if (p.kind === 'BOX') s += R(x0, y0, w, h, { fill: FILL, rx: 3 }) + R(x0 + tf, y0 + tf, w - 2 * tf, h - 2 * tf, { fill: '#fff', rx: 2 });
    else if (p.kind === 'PIPE') s += C(cx, y0 + h / 2, w / 2, { fill: FILL }) + C(cx, y0 + h / 2, w / 2 - tf, { fill: '#fff' });
    else if (p.kind === 'CH' || p.kind === 'LC') {
      s += P('M' + (x0 + w) + ' ' + y0 + 'H' + x0 + 'V' + n(y0 + h) + 'H' + n(x0 + w), { w: Math.max(2, tf) });
      if (p.kind === 'LC') s += L(x0 + w, y0, x0 + w, y0 + p.C * k, { w: Math.max(2, tf) }) + L(x0 + w, y0 + h, x0 + w, y0 + h - p.C * k, { w: Math.max(2, tf) });
    }
    s += p.kind === 'PIPE' ? dimH(x0, x0 + w, y0 + h + 20, 'D = ' + Hh) : dimH(x0, x0 + w, y0 + h + 20, 'B = ' + Bb) + dimV(x0 - 14, y0, y0 + h, 'H = ' + Hh);
    s += T(x0 + w + 10, y0 + 14, p.name, { a: 'start', size: 10.5 });
    return { title: title || '断面', svg: svg(x0 + w + 10 + Math.max(90, p.name.length * 6.5), h + 58, s) };
  };

  // ---- 木の長方形断面
  F.woodSec = function (b, h, label, title) {
    var k = Math.min(110 / b, 170 / h), w = b * k, hh = h * k, x0 = 50, y0 = 16, s = '';
    s += R(x0, y0, w, hh, { fill: '#e8d9c0', w: 1.4 });
    for (var i = 1; i < 4; i++) s += L(x0 + w * i / 4, y0 + 2, x0 + w * i / 4 + 2, y0 + hh - 2, { w: 0.4, c: '#a88b5c' });
    s += dimH(x0, x0 + w, y0 + hh + 20, 'b = ' + b) + dimV(x0 - 14, y0, y0 + hh, 'h = ' + h);
    if (label) s += T(x0 + w + 10, y0 + 14, label, { a: 'start', size: 10.5 });
    return { title: title || '断面', svg: svg(x0 + w + 110, hh + 56, s) };
  };

  // ---- スラブ（平面：短辺 lx・長辺 ly、固定辺は太線＋ハッチ）
  F.slab = function (o) {
    o = o || {};
    var lx = +o.lx || 4, ly = +o.ly || 6, k = Math.min(220 / ly, 130 / lx), w = ly * k, h = lx * k, x0 = 50, y0 = 22, s = '';
    s += R(x0, y0, w, h, { fill: '#f4f1ea' });
    var e = o.edges || ['fix', 'fix', 'fix', 'fix']; // 上・右・下・左
    var segs = [[x0, y0, x0 + w, y0], [x0 + w, y0, x0 + w, y0 + h], [x0, y0 + h, x0 + w, y0 + h], [x0, y0, x0, y0 + h]];
    segs.forEach(function (g, i) { if (e[i] === 'fix') s += L(g[0], g[1], g[2], g[3], { w: 3.2 }); else if (e[i] === 'free') s += L(g[0], g[1], g[2], g[3], { w: 1, dash: '5 3' }); });
    s += dimH(x0, x0 + w, y0 + h + 20, 'ly = ' + ly + ' m') + dimV(x0 - 14, y0, y0 + h, 'lx = ' + lx + ' m');
    if (o.t) s += T(x0 + w / 2, y0 + h / 2 + 4, 't = ' + o.t + ' mm');
    s += T(x0 + w + 8, y0 + 10, '太線：固定', { a: 'start', size: 10, c: MUTE });
    if (e.indexOf('free') >= 0) s += T(x0 + w + 8, y0 + 24, '破線：自由', { a: 'start', size: 10, c: MUTE });
    return { title: o.title || 'スラブ', svg: svg(x0 + w + 80, h + 58, s) };
  };

  // ---- 独立基礎（立面：柱・フーチング・地盤反力）
  F.footing = function (o) {
    o = o || {};
    var B = +o.B || 2000, D = +o.D || 800, k = Math.min(240 / B, 0.12), w = B * k, h = Math.max(20, D * k), x0 = 60, yG = 40, y0 = 70, s = '';
    var cw = Math.max(16, (+o.col || 600) * k);
    s += L(x0 - 30, yG, x0 + w + 30, yG, { w: 0.8, dash: '6 3' }) + T(x0 + w + 32, yG + 4, 'GL', { a: 'start', size: 10 });
    s += R(x0 + w / 2 - cw / 2, 8, cw, y0 - 8, { fill: FILL });
    s += R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 });
    if (o.N) s += L(x0 + w / 2, -2, x0 + w / 2, 6, { w: 2 }) + T(x0 + w / 2 + 6, 18, o.N, { a: 'start' });
    for (var i = 0; i <= 8; i++) { var xx = x0 + w * i / 8; s += L(xx, y0 + h + 22, xx, y0 + h + 3, { w: 1 }) + P('M' + n(xx - 3) + ' ' + n(y0 + h + 9) + 'L' + n(xx) + ' ' + n(y0 + h + 3) + 'L' + n(xx + 3) + ' ' + n(y0 + h + 9) + 'Z', { fill: INK, w: 0.5 }); }
    s += L(x0, y0 + h + 22, x0 + w, y0 + h + 22, { w: 1 }) + T(x0 + w + 6, y0 + h + 18, o.q || '地盤反力', { a: 'start', size: 10 });
    s += dimH(x0, x0 + w, y0 + h + 44, 'B = ' + B) + dimV(x0 - 14, y0, y0 + h, 'D = ' + D);
    return { title: o.title || '基礎', svg: svg(x0 + w + 90, y0 + h + 54, s) };
  };

  // ---- 杭（立面：地層・杭長・先端）
  F.pile = function (o) {
    o = o || {};
    var Lp = +o.L || 20, D = +o.D || 1000, Db = +o.Db || 0, k = 180 / Lp, x = 110, y0 = 30, s = '', yy = y0;
    (o.layers || []).forEach(function (ly, i) {
      var hh = (ly.h || 0) * k; s += R(30, yy, 170, hh, { fill: i % 2 ? '#efe7d6' : '#f6f1e6', w: 0.5 }) + T(36, yy + 13, ly.name || '', { a: 'start', size: 10, c: MUTE }); yy += hh;
    });
    s += L(20, y0, 210, y0, { w: 0.8, dash: '6 3' }) + T(212, y0 + 4, 'GL', { a: 'start', size: 10 });
    var pw = Math.max(10, Math.min(30, D / 60)), ph = Lp * k;
    s += R(x - pw / 2, y0, pw, ph, { fill: '#d9dee3' });
    if (Db > D) { var bw = pw * Db / D; s += P('M' + n(x - pw / 2) + ' ' + n(y0 + ph - 14) + 'L' + n(x - bw / 2) + ' ' + n(y0 + ph - 4) + 'V' + n(y0 + ph) + 'H' + n(x + bw / 2) + 'V' + n(y0 + ph - 4) + 'L' + n(x + pw / 2) + ' ' + n(y0 + ph - 14), { fill: '#d9dee3' }); }
    if (o.N) s += L(x, 2, x, y0 - 2, { w: 2 }) + P('M' + (x - 5) + ' ' + (y0 - 10) + 'L' + x + ' ' + (y0 - 1) + 'L' + (x + 5) + ' ' + (y0 - 10) + 'Z', { fill: INK }) + T(x + 8, 14, o.N, { a: 'start' });
    s += dimV(230, y0, y0 + ph, 'L = ' + Lp + ' m');
    s += T(x, y0 + ph + 16, 'φ' + D + (Db > D ? '（拡底 ' + Db + '）' : ''), { size: 10.5 });
    return { title: o.title || '杭', svg: svg(250, y0 + ph + 26, s) };
  };

  // ---- 壁（立面：高さ・長さ・開口）
  F.wall = function (o) {
    o = o || {};
    var l = +o.l || 4, h = +o.h || 3, k = Math.min(240 / l, 140 / h), w = l * k, hh = h * k, x0 = 50, y0 = 20, s = '';
    s += R(x0, y0, w, hh, { fill: '#f4f1ea', w: 1.4 });
    if (o.op) { var ow = o.op[0] * k, oh = o.op[1] * k; s += R(x0 + (w - ow) / 2, y0 + (hh - oh) / 2, ow, oh, { fill: '#fff' }) + T(x0 + w / 2, y0 + hh / 2 + 4, '開口 ' + o.op[0] + '×' + o.op[1], { size: 10 }); }
    if (o.Q) s += L(x0 - 40, y0 + 8, x0 - 4, y0 + 8, { w: 2 }) + P('M' + (x0 - 12) + ' ' + (y0 + 3) + 'L' + (x0 - 3) + ' ' + (y0 + 8) + 'L' + (x0 - 12) + ' ' + (y0 + 13) + 'Z', { fill: INK }) + T(x0 - 40, y0 + 2, o.Q, { a: 'start' });
    s += fixB(x0 + w / 2, y0 + hh, w / 2 + 6);
    s += dimH(x0, x0 + w, y0 + hh + 28, 'l = ' + l + ' m') + dimV(x0 + w + 16, y0, y0 + hh, 'h = ' + h + ' m');
    if (o.t) s += T(x0 + w / 2, y0 + 16, 't = ' + o.t, { size: 10.5 });
    return { title: o.title || '壁', svg: svg(x0 + w + 40, y0 + hh + 40, s) };
  };

  // ---- ボルト・接合部（平面：ボルト配置）
  F.bolts = function (o) {
    o = o || {};
    var nr = Math.max(1, o.rows || 2), nc = Math.max(1, o.cols || 2), p = 22, e = 16, w = e * 2 + p * (nc - 1), h = e * 2 + p * (nr - 1), x0 = 40, y0 = 20, s = '';
    s += R(x0, y0, w, h, { fill: FILL });
    for (var i = 0; i < nr; i++) for (var j = 0; j < nc; j++) s += C(x0 + e + j * p, y0 + e + i * p, 5, { fill: '#fff' }) + L(x0 + e + j * p - 3.5, y0 + e + i * p - 3.5, x0 + e + j * p + 3.5, y0 + e + i * p + 3.5, { w: 0.8 }) + L(x0 + e + j * p - 3.5, y0 + e + i * p + 3.5, x0 + e + j * p + 3.5, y0 + e + i * p - 3.5, { w: 0.8 });
    if (o.label) s += T(x0 + w + 10, y0 + 14, o.label, { a: 'start', size: 10.5 });
    if (o.P) s += L(x0 + w + 4, y0 + h / 2 + 14, x0 + w + 44, y0 + h / 2 + 14, { w: 2 }) + P('M' + (x0 + w + 36) + ' ' + (y0 + h / 2 + 9) + 'L' + (x0 + w + 45) + ' ' + (y0 + h / 2 + 14) + 'L' + (x0 + w + 36) + ' ' + (y0 + h / 2 + 19) + 'Z', { fill: INK }) + T(x0 + w + 50, y0 + h / 2 + 18, o.P, { a: 'start' });
    return { title: o.title || 'ボルト配置', svg: svg(x0 + w + 130, h + 40, s) };
  };

  // ---- 検討内容（何を確かめているか）：K の見出しと検定から作る
  F.flow = function (K) {
    var POS = /^(左端|中央|右端|外端|端部|上端|下端|柱頭|柱脚|I端|J端|X方向|Y方向)[ 　：:]*/;
    var seen = {}, out = [], cur = null;
    K.rows.forEach(function (r) {
      if (r.t === 'h') {
        var t = r.text.replace(POS, '').replace(/[（(](左端|中央|右端|外端|端部|柱頭|柱脚|I端|J端)[)）]/g, '')
          .split(/[ 　]+/).filter(function (w) { return !/^(左端|中央|右端|外端|端部|柱頭|柱脚|I端|J端)$/.test(w); }).join(' ').trim() || r.text; cur = seen[t] ? seen[t] : (seen[t] = { t: t, n: 0, ng: 0 }); if (out.indexOf(cur) < 0) out.push(cur); }
      else if (r.t === 'c' && cur) { cur.n++; if (!r.c.ok) cur.ng++; }
    });
    return out;
  };
})();
