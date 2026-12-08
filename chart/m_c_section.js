/* 共通 断面性能・図心
 * 多角形（寸法入力または座標入力、穴あき可）と、組立材の定形断面（H・T・矩形・丸鋼・鋼管・角形鋼管）の断面積・図心・断面二次モーメント・断面係数・断面二次半径。
 * 多角形：A = Σ(xᵢyᵢ₊₁ − xᵢ₊₁yᵢ)/2、図心と I は辺ごとの和（ガウスの公式）。定形断面はフィレット・角の丸みを考慮しない。
 * 座屈長さを入れると λ = lk/i_min、S規準 (5.3)(5.4) の長期 fc と Nc = fc·A。
 */
(function () {
  'use strict';
  var f = CHART.f, PI = Math.PI;
  var PD = '多角形（寸法）', PC = '多角形（座標）';
  var SHAPES = [PD, PC, 'H形', 'T形', '矩形（平鋼・角鋼）', '丸鋼', '鋼管', '角形鋼管'];
  function is(s) { return function (v) { return v.shape === s; }; }
  function isAny(a) { return function (v) { return a.indexOf(v.shape) >= 0; }; }
  var isPoly = function (v) { return v.shape === PD || v.shape === PC; };
  var notPoly = function (v) { return !isPoly(v); };

  // 寸法入力：1 行に 1 辺。「右 600」「上 300」「左」「下」（→↑←↓ も可）。
  // 斜めの辺は「右 600 下 200」か「600,-200」。「起点 x,y」で始点（省略時 0,0）。最後の点から始点へは自動で閉じる。
  function parseDims(s, K) {
    var loops = [];
    String(s || '').split('/').forEach(function (seg) {
      seg = seg.trim(); if (!seg) return;
      var hole = /^(穴|h\b|H\b)/.test(seg);
      if (hole) seg = seg.replace(/^(穴|h|H)\s*[:：]?/, '');
      var x = 0, y = 0, pts = [], first = true;
      seg.split(/[;；\n]/).forEach(function (t) {
        t = t.trim(); if (!t) return;
        var m0 = t.match(/^(?:起点|始点|@)\s*[:：]?\s*(-?[\d.]+)\s*[,，\s]\s*(-?[\d.]+)$/);
        if (m0) { if (!first) K.stop('「起点」は最初の行に書いてください：「' + t + '」'); x = +m0[1]; y = +m0[2]; return; }
        if (first) { pts.push([x, y]); first = false; }
        var dx = 0, dy = 0, m1 = t.match(/^(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)$/);
        if (m1) { dx = +m1[1]; dy = +m1[2]; }
        else {
          var rest = t.replace(/(右|左|上|下|→|←|↑|↓|[RLUDrlud])\s*[:：]?\s*([\d.]+)/g, function (all, d, n) {
            var L = +n; d = d.toUpperCase();
            if (d === '右' || d === '→' || d === 'R') dx += L; else if (d === '左' || d === '←' || d === 'L') dx -= L;
            else if (d === '上' || d === '↑' || d === 'U') dy += L; else dy -= L;
            return '';
          });
          if (rest.replace(/[\s,，]/g, '') !== '') K.stop('寸法を読めません：「' + t + '」（例「右 600」「上 300」「右 600 下 200」）');
        }
        if (!isFinite(dx) || !isFinite(dy)) K.stop('寸法を読めません：「' + t + '」');
        x = Math.round((x + dx) * 1e9) / 1e9; y = Math.round((y + dy) * 1e9) / 1e9; pts.push([x, y]);
      });
      if (pts.length > 1) { var a = pts[0], b = pts[pts.length - 1]; if (Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9) pts.pop(); }
      if (pts.length < 3) K.stop('辺が 2 本以下です（閉じた形になりません）');
      loops.push({ hole: hole, pts: pts });
    });
    if (!loops.length) K.stop('寸法が未入力');
    if (loops[0].hole) K.stop('最初の閉曲線は穴にできません');
    return loops;
  }
  function loopsOf(v, K) { return v.shape === PD ? parseDims(v.dims, K) : parsePoly(v.pts, K); }

  // 「x,y; x,y; …」、閉曲線の区切りは「/」、先頭に「穴」（または h）を付けた閉曲線は穴
  function parsePoly(s, K) {
    var loops = [];
    String(s || '').split('/').forEach(function (seg) {
      seg = seg.trim(); if (!seg) return;
      var hole = /^(穴|h|H)/.test(seg);
      if (hole) seg = seg.replace(/^(穴|h|H)\s*[:：]?/, '');
      var pts = [];
      seg.split(/[;；\n]/).forEach(function (t) {
        t = t.trim(); if (!t) return;
        var a = t.split(/[,，\s]+/).filter(function (x) { return x !== ''; }).map(Number);
        if (a.length !== 2 || !isFinite(a[0]) || !isFinite(a[1])) K.stop('座標を読めません：「' + t + '」（x,y で入力）');
        pts.push(a);
      });
      if (pts.length < 3) K.stop('閉曲線の点が 3 点未満です');
      loops.push({ hole: hole, pts: pts });
    });
    if (!loops.length) K.stop('座標が未入力');
    if (loops[0].hole) K.stop('最初の閉曲線は穴にできません');
    return loops;
  }
  function loopSums(p) {
    var s = { A: 0, Sx: 0, Sy: 0, Ixx: 0, Iyy: 0, Ixy: 0 }, n = p.length;
    for (var i = 0; i < n; i++) {
      var x1 = p[i][0], y1 = p[i][1], x2 = p[(i + 1) % n][0], y2 = p[(i + 1) % n][1], c = x1 * y2 - x2 * y1;
      s.A += c / 2; s.Sx += (y1 + y2) * c / 6; s.Sy += (x1 + x2) * c / 6;
      s.Ixx += (y1 * y1 + y1 * y2 + y2 * y2) * c / 12; s.Iyy += (x1 * x1 + x1 * x2 + x2 * x2) * c / 12;
      s.Ixy += (x1 * y2 + 2 * x1 * y1 + 2 * x2 * y2 + x2 * y1) * c / 24;
    }
    return s;
  }

  CHART.register({
    id: 'c_section', group: '共通', no: '共通-1', title: '断面性能・図心',
    ref: '多角形はガウスの公式、定形断面は板の組合せ（フィレットなし）、fc は S規準 (5.3)(5.4)',
    inputs: [
      { h: '断面' },
      { key: 'shape', label: '形状', type: 'sel', options: SHAPES, def: SHAPES[0] },
      { key: 'dims', label: '辺の寸法（1 行に 1 辺、自動で閉じる）', type: 'text', def: '起点 0,9.1; 右 0.6 下 5.46; 右 1.05; 下 3.64; 右 3.185; 上 9.1', show: is(PD),
        note: '例 右 400; 上 100; 左 300; 上 500; 左 100（L形）。斜めは「右 600 下 200」。穴は「/ 穴 起点 100,100; 右 200; 上 400; 左 200」' },
      { key: 'pts', label: '頂点座標 x,y（; 区切り、/ で次の閉曲線、先頭「穴」で穴）', type: 'text', def: '0,9.1; 0.6,3.64; 1.65,3.64; 1.65,0; 4.835,0; 4.835,9.1', show: is(PC), note: '例 0,0; 400,0; 400,600; 0,600 / 穴 100,100; 300,100; 300,500; 100,500' },
      { key: 'unit', label: '単位', type: 'sel', options: ['m', 'cm', 'mm'], def: 'm', show: isPoly },
      { key: 'H', label: 'せい', sym: 'H', unit: 'mm', def: 200, show: isAny(['H形', 'T形', '角形鋼管']) },
      { key: 'B', label: '幅', sym: 'B', unit: 'mm', def: 100, show: isAny(['H形', 'T形', '矩形（平鋼・角鋼）', '角形鋼管']) },
      { key: 'D', label: 'せい（y 方向）', sym: 'D', unit: 'mm', def: 90, show: is('矩形（平鋼・角鋼）') },
      { key: 'tw', label: 'ウェブ厚', sym: 'tw', unit: 'mm', def: 5.5, show: isAny(['H形', 'T形', '角形鋼管']) },
      { key: 'tf', label: 'フランジ厚', sym: 'tf', unit: 'mm', def: 8, show: isAny(['H形', 'T形', '角形鋼管']) },
      { key: 'd', label: '径', sym: 'd', unit: 'mm', def: 16, show: is('丸鋼') },
      { key: 'Dp', label: '外径', sym: 'D', unit: 'mm', def: 165.2, show: is('鋼管') },
      { key: 't', label: '板厚', sym: 't', unit: 'mm', def: 19, show: is('鋼管') },
      { h: '圧縮材（座屈長さ 0 で省略）' },
      { key: 'lk', label: '座屈長さ', sym: 'lk', unit: 'm', def: 0, show: notPoly },
      { key: 'F', label: '基準強度', sym: 'F', unit: 'N/mm2', def: 235, show: notPoly }
    ],
    figure: function (v, K) {
      if (isPoly(v)) return [];
      var G = CHART.fig, outs = (K && K.outs) || {}, nf = function (x) { return String(+(+x).toPrecision(5)); }, s = '', sh = v.shape, W = 330, Hh, x0 = 60, y0 = 24, FILL = '#dfe5ea';
      var wd = 0, ht = 0, bb = v.B, hh = v.H;
      if (sh === 'H形' || sh === 'T形' || sh === '角形鋼管') { wd = v.B; ht = v.H; }
      else if (sh === '矩形（平鋼・角鋼）') { wd = v.B; ht = v.D; }
      else if (sh === '丸鋼') { wd = ht = v.d; }
      else if (sh === '鋼管') { wd = ht = v.Dp; }
      if (!(wd > 0 && ht > 0)) return [{ title: '断面', svg: G.svg(260, 50, G.T(130, 30, '寸法を入力してください')) }];
      var k = Math.min(150 / wd, 170 / ht), w = wd * k, h = ht * k, cx = x0 + w / 2, cy, e1 = outs.e1 ? outs.e1.value : null;
      var tw = Math.max(1.5, (v.tw || 0) * k), tf = Math.max(1.5, (v.tf || 0) * k);
      if (sh === 'H形') {
        s += G.P('M' + x0 + ' ' + y0 + 'h' + w + 'v' + tf + 'H' + (cx + tw / 2) + 'V' + (y0 + h - tf) + 'H' + (x0 + w) + 'v' + tf + 'H' + x0 + 'v' + (-tf) + 'H' + (cx - tw / 2) + 'V' + (y0 + tf) + 'H' + x0 + 'Z', { fill: FILL });
        cy = y0 + h / 2;
        s += G.T(x0 + w + 8, y0 + 12, 'tf = ' + nf(v.tf), { a: 'start', size: 10.5 }) + G.T(cx + tw / 2 + 6, y0 + h / 2 - 8, 'tw = ' + nf(v.tw), { a: 'start', size: 10.5 });
      } else if (sh === 'T形') {
        s += G.P('M' + x0 + ' ' + y0 + 'h' + w + 'v' + tf + 'H' + (cx + tw / 2) + 'V' + (y0 + h) + 'H' + (cx - tw / 2) + 'V' + (y0 + tf) + 'H' + x0 + 'Z', { fill: FILL });
        cy = e1 != null ? y0 + e1 * k : y0 + h / 2;
        s += G.T(x0 + w + 8, y0 + 12, 'tf = ' + nf(v.tf), { a: 'start', size: 10.5 }) + G.T(cx + tw / 2 + 6, y0 + h * 0.6, 'tw = ' + nf(v.tw), { a: 'start', size: 10.5 });
        if (e1 != null) s += G.T(x0 + w + 8, cy - 3, 'e1 = ' + nf(e1), { a: 'start', size: 10, c: '#5d6b77' });
      } else if (sh === '角形鋼管') {
        s += G.R(x0, y0, w, h, { fill: FILL }) + G.R(x0 + tw, y0 + tf, w - 2 * tw, h - 2 * tf, { fill: '#fff' });
        cy = y0 + h / 2;
        s += G.T(x0 + w + 8, y0 + 12, 'tf = ' + nf(v.tf) + '（上下）', { a: 'start', size: 10.5 }) + G.T(x0 + w + 8, y0 + 27, 'tw = ' + nf(v.tw) + '（左右）', { a: 'start', size: 10.5 });
      } else if (sh === '矩形（平鋼・角鋼）') {
        s += G.R(x0, y0, w, h, { fill: FILL }); cy = y0 + h / 2;
      } else if (sh === '丸鋼') {
        s += G.C(cx, y0 + h / 2, w / 2, { fill: FILL }); cy = y0 + h / 2;
      } else {
        var ti = Math.max(1.5, v.t * k);
        s += G.C(cx, y0 + h / 2, w / 2, { fill: FILL }) + G.C(cx, y0 + h / 2, Math.max(1, w / 2 - ti), { fill: '#fff' }); cy = y0 + h / 2;
        s += G.T(x0 + w + 8, y0 + 12, 't = ' + nf(v.t), { a: 'start', size: 10.5 });
      }
      // 図心軸
      s += G.L(x0 - 8, cy, x0 + w + 8, cy, { w: 0.6, dash: '8 2 2 2', c: '#5d6b77' }) + G.L(cx, y0 - 8, cx, y0 + h + 8, { w: 0.6, dash: '8 2 2 2', c: '#5d6b77' });
      s += G.T(x0 + w + 12, cy + 4, 'X', { a: 'start', size: 10, c: '#5d6b77' }) + G.T(cx + 6, y0 - 10, 'Y', { a: 'start', size: 10, c: '#5d6b77' });
      var lbH = sh === '矩形（平鋼・角鋼）' ? 'D = ' + nf(v.D) : sh === '丸鋼' ? 'd = ' + nf(v.d) : sh === '鋼管' ? 'D = ' + nf(v.Dp) : 'H = ' + nf(v.H);
      var lbW = sh === '丸鋼' || sh === '鋼管' ? null : 'B = ' + nf(v.B);
      Hh = y0 + h + 52;
      if (lbW) s += G.dimH(x0, x0 + w, y0 + h + 24, lbW);
      s += G.dimV(x0 - 18, y0, y0 + h, lbH);
      if (v.lk > 0) s += G.T(x0 + w / 2, Hh - 4, '座屈長さ lk = ' + nf(v.lk) + ' m、F = ' + nf(v.F), { size: 10, c: '#5d6b77' });
      return [{ title: sh + '（寸法は mm、一点鎖線は図心軸）', svg: G.svg(Math.max(W, x0 + w + 110), Hh + 6, s) }];
    },
    figure: function (v, K) {
      if (isPoly(v)) return [];
      var G = CHART.fig, outs = (K && K.outs) || {}, nf = function (x) { return String(+(+x).toPrecision(5)); }, s = '', sh = v.shape, W = 330, Hh, x0 = 60, y0 = 24, FILL = '#dfe5ea';
      var wd = 0, ht = 0, bb = v.B, hh = v.H;
      if (sh === 'H形' || sh === 'T形' || sh === '角形鋼管') { wd = v.B; ht = v.H; }
      else if (sh === '矩形（平鋼・角鋼）') { wd = v.B; ht = v.D; }
      else if (sh === '丸鋼') { wd = ht = v.d; }
      else if (sh === '鋼管') { wd = ht = v.Dp; }
      if (!(wd > 0 && ht > 0)) return [{ title: '断面', svg: G.svg(260, 50, G.T(130, 30, '寸法を入力してください')) }];
      var k = Math.min(150 / wd, 170 / ht), w = wd * k, h = ht * k, cx = x0 + w / 2, cy, e1 = outs.e1 ? outs.e1.value : null;
      var tw = Math.max(1.5, (v.tw || 0) * k), tf = Math.max(1.5, (v.tf || 0) * k);
      if (sh === 'H形') {
        s += G.P('M' + x0 + ' ' + y0 + 'h' + w + 'v' + tf + 'H' + (cx + tw / 2) + 'V' + (y0 + h - tf) + 'H' + (x0 + w) + 'v' + tf + 'H' + x0 + 'v' + (-tf) + 'H' + (cx - tw / 2) + 'V' + (y0 + tf) + 'H' + x0 + 'Z', { fill: FILL });
        cy = y0 + h / 2;
        s += G.T(x0 + w + 8, y0 + 12, 'tf = ' + nf(v.tf), { a: 'start', size: 10.5 }) + G.T(cx + tw / 2 + 6, y0 + h / 2 - 8, 'tw = ' + nf(v.tw), { a: 'start', size: 10.5 });
      } else if (sh === 'T形') {
        s += G.P('M' + x0 + ' ' + y0 + 'h' + w + 'v' + tf + 'H' + (cx + tw / 2) + 'V' + (y0 + h) + 'H' + (cx - tw / 2) + 'V' + (y0 + tf) + 'H' + x0 + 'Z', { fill: FILL });
        cy = e1 != null ? y0 + e1 * k : y0 + h / 2;
        s += G.T(x0 + w + 8, y0 + 12, 'tf = ' + nf(v.tf), { a: 'start', size: 10.5 }) + G.T(cx + tw / 2 + 6, y0 + h * 0.6, 'tw = ' + nf(v.tw), { a: 'start', size: 10.5 });
        if (e1 != null) s += G.T(x0 + w + 24, cy + 4, 'e1 = ' + nf(e1), { a: 'start', size: 10, c: '#5d6b77' });
      } else if (sh === '角形鋼管') {
        s += G.R(x0, y0, w, h, { fill: FILL }) + G.R(x0 + tw, y0 + tf, w - 2 * tw, h - 2 * tf, { fill: '#fff' });
        cy = y0 + h / 2;
        s += G.T(x0 + w + 8, y0 + 12, 'tf = ' + nf(v.tf) + '（上下）', { a: 'start', size: 10.5 }) + G.T(x0 + w + 8, y0 + 27, 'tw = ' + nf(v.tw) + '（左右）', { a: 'start', size: 10.5 });
      } else if (sh === '矩形（平鋼・角鋼）') {
        s += G.R(x0, y0, w, h, { fill: FILL }); cy = y0 + h / 2;
      } else if (sh === '丸鋼') {
        s += G.C(cx, y0 + h / 2, w / 2, { fill: FILL }); cy = y0 + h / 2;
      } else {
        var ti = Math.max(1.5, v.t * k);
        s += G.C(cx, y0 + h / 2, w / 2, { fill: FILL }) + G.C(cx, y0 + h / 2, Math.max(1, w / 2 - ti), { fill: '#fff' }); cy = y0 + h / 2;
        s += G.T(x0 + w + 8, y0 + 12, 't = ' + nf(v.t), { a: 'start', size: 10.5 });
      }
      // 図心軸
      s += G.L(x0 - 8, cy, x0 + w + 8, cy, { w: 0.6, dash: '8 2 2 2', c: '#5d6b77' }) + G.L(cx, y0 - 8, cx, y0 + h + 8, { w: 0.6, dash: '8 2 2 2', c: '#5d6b77' });
      s += G.T(x0 + w + 12, cy + 4, 'X', { a: 'start', size: 10, c: '#5d6b77' }) + G.T(cx + 6, y0 - 10, 'Y', { a: 'start', size: 10, c: '#5d6b77' });
      var lbH = sh === '矩形（平鋼・角鋼）' ? 'D = ' + nf(v.D) : sh === '丸鋼' ? 'd = ' + nf(v.d) : sh === '鋼管' ? 'D = ' + nf(v.Dp) : 'H = ' + nf(v.H);
      var lbW = sh === '丸鋼' || sh === '鋼管' ? null : 'B = ' + nf(v.B);
      Hh = y0 + h + 52;
      if (lbW) s += G.dimH(x0, x0 + w, y0 + h + 24, lbW);
      s += G.dimV(x0 - 18, y0, y0 + h, lbH);
      if (v.lk > 0) s += G.T(x0 + w / 2, Hh - 4, '座屈長さ lk = ' + nf(v.lk) + ' m、F = ' + nf(v.F), { size: 10, c: '#5d6b77' });
      return [{ title: sh + '（寸法は mm、一点鎖線は図心軸）', svg: G.svg(Math.max(W, x0 + w + 110), Hh + 6, s) }];
    },
    calc: function (v, K) {
      if (isPoly(v)) return poly(v, K);
      var A, Ix, Iy, ex1, ex2, ey, xs = '', H = v.H, B = v.B, tw = v.tw, tf = v.tf;
      K.h('断面（' + v.shape + '、単位 mm）');
      if (v.shape === 'H形') {
        if (!(H > 2 * tf && B > tw && tw > 0 && tf > 0)) K.stop('寸法が不正（H > 2tf、B > tw）');
        var h = H - 2 * tf, b = B - tw;
        A = K.v('断面積', 'A', (B * H - b * h) / 100, 'cm2', 'BH − (B−tw)(H−2tf)', f(B) + '×' + f(H) + ' − ' + f(b) + '×' + f(h), 'A');
        Ix = K.v('断面二次モーメント（強軸）', 'Ix', (B * Math.pow(H, 3) - b * Math.pow(h, 3)) / 12 / 1e4, 'cm4', '{BH³ − (B−tw)(H−2tf)³}/12', '(' + f(B) + '×' + f(H) + '³ − ' + f(b) + '×' + f(h) + '³)/12', 'Ix');
        Iy = K.v('断面二次モーメント（弱軸）', 'Iy', (2 * tf * Math.pow(B, 3) + h * Math.pow(tw, 3)) / 12 / 1e4, 'cm4', '{2tf·B³ + (H−2tf)tw³}/12', '(2×' + f(tf) + '×' + f(B) + '³ + ' + f(h) + '×' + f(tw) + '³)/12', 'Iy');
        ex1 = ex2 = H / 2; ey = B / 2;
      } else if (v.shape === 'T形') {
        if (!(H > tf && B >= tw && tw > 0 && tf > 0)) K.stop('寸法が不正（H > tf、B ≧ tw）');
        var hw = H - tf;
        A = K.v('断面積', 'A', (B * tf + hw * tw) / 100, 'cm2', 'B·tf + (H−tf)tw', f(B) + '×' + f(tf) + ' + ' + f(hw) + '×' + f(tw), 'A');
        var e1 = (tw * H * H + (B - tw) * tf * tf) / 2 / (A * 100);
        e1 = K.v('フランジ外面から図心', 'e1', e1, 'mm', '{tw·H² + (B−tw)tf²}/(2A)', '(' + f(tw) + '×' + f(H) + '² + ' + f(B - tw) + '×' + f(tf) + '²)/(2×' + f(A * 100) + ')', 'e1');
        var e2 = K.v('ウェブ先端から図心', 'e2', H - e1, 'mm', 'H − e1', f(H) + ' − ' + f(e1), 'e2');
        Ix = K.v('断面二次モーメント（X 軸）', 'Ix', (B * Math.pow(e1, 3) - (B - tw) * Math.pow(e1 - tf, 3) + tw * Math.pow(e2, 3)) / 3 / 1e4, 'cm4', '{B·e1³ − (B−tw)(e1−tf)³ + tw·e2³}/3',
          '(' + f(B) + '×' + f(e1) + '³ − ' + f(B - tw) + '×' + f(e1 - tf) + '³ + ' + f(tw) + '×' + f(e2) + '³)/3', 'Ix');
        Iy = K.v('断面二次モーメント（Y 軸）', 'Iy', (tf * Math.pow(B, 3) + hw * Math.pow(tw, 3)) / 12 / 1e4, 'cm4', '{tf·B³ + (H−tf)tw³}/12', '(' + f(tf) + '×' + f(B) + '³ + ' + f(hw) + '×' + f(tw) + '³)/12', 'Iy');
        ex1 = e1; ex2 = e2; ey = B / 2; xs = 'フランジ側';
      } else if (v.shape === '矩形（平鋼・角鋼）') {
        var D = v.D;
        if (!(B > 0 && D > 0)) K.stop('寸法が未入力');
        A = K.v('断面積', 'A', B * D / 100, 'cm2', 'B·D', f(B) + '×' + f(D), 'A');
        Ix = K.v('断面二次モーメント（X 軸）', 'Ix', B * Math.pow(D, 3) / 12 / 1e4, 'cm4', 'B·D³/12', f(B) + '×' + f(D) + '³/12', 'Ix');
        Iy = K.v('断面二次モーメント（Y 軸）', 'Iy', D * Math.pow(B, 3) / 12 / 1e4, 'cm4', 'D·B³/12', f(D) + '×' + f(B) + '³/12', 'Iy');
        ex1 = ex2 = D / 2; ey = B / 2;
      } else if (v.shape === '丸鋼') {
        var d = v.d;
        if (!(d > 0)) K.stop('径が未入力');
        A = K.v('断面積', 'A', PI * d * d / 4 / 100, 'cm2', 'πd²/4', 'π×' + f(d) + '²/4', 'A');
        Ix = Iy = K.v('断面二次モーメント', 'I', PI * Math.pow(d, 4) / 64 / 1e4, 'cm4', 'πd⁴/64', 'π×' + f(d) + '⁴/64', 'Ix');
        K.out('Iy', 'Iy', Iy, 'cm4');
        ex1 = ex2 = ey = d / 2;
      } else if (v.shape === '鋼管') {
        var Dp = v.Dp, t = v.t, di = Dp - 2 * t;
        if (!(Dp > 0 && t > 0 && di >= 0)) K.stop('寸法が不正（D > 2t）');
        K.v('内径', 'd', di, 'mm', 'D − 2t', f(Dp) + ' − 2×' + f(t));
        A = K.v('断面積', 'A', PI / 4 * (Dp * Dp - di * di) / 100, 'cm2', 'π(D² − d²)/4', 'π×(' + f(Dp) + '² − ' + f(di) + '²)/4', 'A');
        Ix = Iy = K.v('断面二次モーメント', 'I', PI / 64 * (Math.pow(Dp, 4) - Math.pow(di, 4)) / 1e4, 'cm4', 'π(D⁴ − d⁴)/64', 'π×(' + f(Dp) + '⁴ − ' + f(di) + '⁴)/64', 'Ix');
        K.out('Iy', 'Iy', Iy, 'cm4');
        ex1 = ex2 = ey = Dp / 2;
      } else if (v.shape === '角形鋼管') {
        var bi = B - 2 * tw, hi = H - 2 * tf;
        if (!(bi > 0 && hi > 0)) K.stop('寸法が不正（B > 2tw、H > 2tf）');
        A = K.v('断面積', 'A', (B * H - bi * hi) / 100, 'cm2', 'BH − (B−2tw)(H−2tf)', f(B) + '×' + f(H) + ' − ' + f(bi) + '×' + f(hi), 'A');
        Ix = K.v('断面二次モーメント（X 軸）', 'Ix', (B * Math.pow(H, 3) - bi * Math.pow(hi, 3)) / 12 / 1e4, 'cm4', '{BH³ − (B−2tw)(H−2tf)³}/12', '(' + f(B) + '×' + f(H) + '³ − ' + f(bi) + '×' + f(hi) + '³)/12', 'Ix');
        Iy = K.v('断面二次モーメント（Y 軸）', 'Iy', (H * Math.pow(B, 3) - hi * Math.pow(bi, 3)) / 12 / 1e4, 'cm4', '{HB³ − (H−2tf)(B−2tw)³}/12', '(' + f(H) + '×' + f(B) + '³ − ' + f(hi) + '×' + f(bi) + '³)/12', 'Iy');
        ex1 = ex2 = H / 2; ey = B / 2;
      }
      K.h('断面係数・断面二次半径');
      if (ex1 !== ex2) {
        K.v('断面係数（X 軸、' + xs + '）', 'Zx1', Ix * 10 / ex1, 'cm3', 'Ix/e1', f(Ix) + '/' + f(ex1 / 10), 'Zx1');
        K.v('断面係数（X 軸、ウェブ先端側）', 'Zx', Ix * 10 / Math.max(ex1, ex2), 'cm3', 'Ix/e2', f(Ix) + '/' + f(ex2 / 10), 'Zx');
      } else K.v('断面係数（X 軸）', 'Zx', Ix * 10 / ex1, 'cm3', 'Ix/(せい/2)', f(Ix) + '/' + f(ex1 / 10), 'Zx');
      K.v('断面係数（Y 軸）', 'Zy', Iy * 10 / ey, 'cm3', 'Iy/(幅/2)', f(Iy) + '/' + f(ey / 10), 'Zy');
      var ix = K.v('断面二次半径（X 軸）', 'ix', Math.sqrt(Ix / A), 'cm', '√(Ix/A)', '√(' + f(Ix) + '/' + f(A) + ')', 'ix');
      var iy = K.v('断面二次半径（Y 軸）', 'iy', Math.sqrt(Iy / A), 'cm', '√(Iy/A)', '√(' + f(Iy) + '/' + f(A) + ')', 'iy');
      if (v.lk > 0) {
        if (!(v.F > 0)) K.stop('F が未入力');
        K.h('許容圧縮力（長期）');
        var imin = Math.min(ix, iy);
        var lam = K.v('細長比', 'λ', v.lk * 100 / imin, '', 'lk/i_min', f(v.lk * 100) + '/' + f(imin), 'lam');
        var fc = CHART.steel.calc.fc(K, v.F, lam, 1.0, 0);
        K.v('長期許容圧縮力', 'Nc', fc * A / 10, 'kN', 'fc·A', f(fc) + '×' + f(A) + '×10²/10³', 'Nc');
      }
    },
    excel: [{
      id: 'w5e965319', label: '図心.xls', sheet: '図心計算',
      set: function (v) {
        if (!isPoly(v)) throw new Error('形状を「多角形」にして照合');
        var K0 = new CHART.Calc(), loops = loopsOf(v, K0);
        if (loops.length > 1) throw new Error('閉曲線 1 つのときだけ照合できます');
        var p = loops[0].pts, o = {};
        if (p.length > 39) throw new Error('点が 39 を超えています');
        for (var r = 7; r <= 45; r++) { var q = p[r - 7]; o['C' + r] = q ? q[0] : null; o['D' + r] = q ? q[1] : null; }
        return o;
      },
      get: [
        { key: 'A', cell: 'E47', label: '面積 A' },
        { key: 'xg', cell: 'C48', label: '図心 xg' },
        { key: 'yg', cell: 'D48', label: '図心 yg' }
      ],
      note: '形状「多角形」で照合。エクセルは 1 点目を基点に三角形に分けて足す（同じ結果）。点を時計回りに入れると面積が負になる。'
    }, xl('H', 'H形', 6, function (v) { return { E6: v.H, F6: v.B, G6: v.tw, H6: v.tf }; },
      [['A', 'K6'], ['Zx', 'L6'], ['Zy', 'M6'], ['Ix', 'N6'], ['Iy', 'O6'], ['ix', 'P6'], ['iy', 'Q6']]),
    xl('CT', 'T形', 5, function (v) { return { E5: v.H, F5: v.B, G5: v.tw, H5: v.tf }; },
      [['A', 'J5'], ['e1', 'K5'], ['Zx', 'N5'], ['Ix', 'P5'], ['Zy', 'R5'], ['Iy', 'T5']]),
    xl('FB', '矩形（平鋼・角鋼）', 5, function (v) { return { E5: v.B, F5: v.D }; },
      [['A', 'H5'], ['Zx', 'J5'], ['Ix', 'L5'], ['ix', 'M5'], ['Zy', 'O5'], ['Iy', 'Q5'], ['iy', 'R5']]),
    xl('■角鋼', '矩形（平鋼・角鋼）', 5, function (v) { return { B5: v.B, C5: v.D, C2: v.lk * 100 }; },
      [['A', 'E5'], ['Zx', 'G5'], ['Ix', 'I5'], ['ix', 'J5'], ['lam', 'K5'], ['fc', 'M5', 98.0665]],
      '座屈長さを入れて照合。エクセルは F=2.4t/cm2・E=2100t/cm2 の旧単位、λ>Λ でも (5.3) 式を使う（照合メモ）。'),
    xl('●丸鋼', '丸鋼', 5, function (v) { return { B5: v.d, C5: v.F, C2: v.lk * 100 }; },
      [['A', 'E5'], ['Zx', 'G5'], ['Ix', 'I5'], ['ix', 'J5'], ['lam', 'K5'], ['fc', 'M5'], ['Nc', 'N5']], '座屈長さを入れて照合。'),
    xl('○鋼管', '鋼管', 5, function (v) { return { B5: v.Dp, C5: v.t }; },
      [['A', 'E5'], ['Zx', 'F5'], ['Ix', 'H5'], ['ix', 'I5']]),
    xl('□角型鋼管', '角形鋼管', 5, function (v) { return { B5: v.B, C5: v.H, D5: v.tw, E5: v.tf }; },
      [['A', 'H5'], ['Zx', 'I5'], ['Ix', 'K5'], ['ix', 'L5']])
    ]
  });

  function xl(sheet, shape, row, set, gets, note) {
    return {
      id: 'wa79d1986', label: '変な断面性能.xls（' + sheet + ' ' + row + '行）', sheet: sheet,
      set: function (v) { if (v.shape !== shape) throw new Error('形状を「' + shape + '」にして照合'); return set(v); },
      get: gets.map(function (g) { return { key: g[0], cell: g[1], scale: g[2] }; }),
      note: '形状「' + shape + '」で照合。' + (note || '')
    };
  }

  function poly(v, K) {
    var u = v.unit, loops = loopsOf(v, K);
    K.h('形状（単位 ' + u + '）');
    var T = { A: 0, Sx: 0, Sy: 0, Ixx: 0, Iyy: 0, Ixy: 0 }, xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
    loops.forEach(function (lp, k) {
      var s = loopSums(lp.pts), sg = (s.A >= 0 ? 1 : -1) * (lp.hole ? -1 : 1);
      Object.keys(T).forEach(function (q) { T[q] += sg * s[q]; });
      lp.pts.forEach(function (p) { xmin = Math.min(xmin, p[0]); xmax = Math.max(xmax, p[0]); ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); });
      K.txt((lp.hole ? '穴' : '閉曲線') + ' ' + (k + 1), lp.pts.map(function (p) { return '(' + f(p[0]) + ', ' + f(p[1]) + ')'; }).join(' ') +
        '　面積 ' + f(sg * s.A) + ' ' + u + '²' + (s.A < 0 ? '（時計回り）' : ''));
    });
    if (!(T.A > 0)) K.stop('面積が 0 以下です（穴が外形より大きい、または点の順が交差）');
    var figAt = K.rows.length;
    K.h('面積・図心');
    var A = K.v('面積', 'A', T.A, u + '²', 'Σ(xᵢyᵢ₊₁ − xᵢ₊₁yᵢ)/2', '', 'A');
    var Sy = K.v('Y 軸回りの断面一次モーメント', 'Sy', T.Sy, u + '³', 'Σ(xᵢ+xᵢ₊₁)(xᵢyᵢ₊₁ − xᵢ₊₁yᵢ)/6');
    var Sx = K.v('X 軸回りの断面一次モーメント', 'Sx', T.Sx, u + '³', 'Σ(yᵢ+yᵢ₊₁)(xᵢyᵢ₊₁ − xᵢ₊₁yᵢ)/6');
    var xg = K.v('図心', 'xg', Sy / A, u, 'Sy/A', f(Sy) + '/' + f(A), 'xg');
    var yg = K.v('図心', 'yg', Sx / A, u, 'Sx/A', f(Sx) + '/' + f(A), 'yg');
    K.rows.splice(figAt, 0, { t: 'g', svg: figure(loops, xg, yg, xmin, xmax, ymin, ymax) });
    K.h('図心軸回りの断面二次モーメント');
    var Ix = K.v('断面二次モーメント（X 軸）', 'Ix', T.Ixx - A * yg * yg, u + '⁴', 'Σ(yᵢ²+yᵢyᵢ₊₁+yᵢ₊₁²)(…)/12 − A·yg²', f(T.Ixx) + ' − ' + f(A) + '×' + f(yg) + '²', 'Ix');
    var Iy = K.v('断面二次モーメント（Y 軸）', 'Iy', T.Iyy - A * xg * xg, u + '⁴', 'Σ(xᵢ²+xᵢxᵢ₊₁+xᵢ₊₁²)(…)/12 − A·xg²', f(T.Iyy) + ' − ' + f(A) + '×' + f(xg) + '²', 'Iy');
    var Ixy = K.v('断面相乗モーメント', 'Ixy', T.Ixy - A * xg * yg, u + '⁴', 'Σ(…)/24 − A·xg·yg', f(T.Ixy) + ' − ' + f(A) + '×' + f(xg) + '×' + f(yg), 'Ixy');
    var c = (Ix + Iy) / 2, r = Math.sqrt(Math.pow((Ix - Iy) / 2, 2) + Ixy * Ixy);
    if (Math.abs(Ixy) > 1e-9 * Math.max(Ix, Iy)) {
      K.v('主断面二次モーメント（最大）', 'I1', c + r, u + '⁴', '(Ix+Iy)/2 + √{((Ix−Iy)/2)² + Ixy²}', '', 'I1');
      K.v('主断面二次モーメント（最小）', 'I2', c - r, u + '⁴', '(Ix+Iy)/2 − √{((Ix−Iy)/2)² + Ixy²}', '', 'I2');
      K.v('主軸の角度（X 軸から反時計回り）', 'θ', 0.5 * Math.atan2(-2 * Ixy, Ix - Iy) * 180 / PI, '°', '½·tan⁻¹{−2Ixy/(Ix−Iy)}');
    }
    K.h('断面係数・断面二次半径');
    K.v('上縁までの距離', 'yt', ymax - yg, u, 'ymax − yg', f(ymax) + ' − ' + f(yg));
    K.v('下縁までの距離', 'yb', yg - ymin, u, 'yg − ymin', f(yg) + ' − ' + f(ymin));
    K.v('断面係数（X 軸、上縁）', 'Zxt', Ix / (ymax - yg), u + '³', 'Ix/yt', '', 'Zxt');
    K.v('断面係数（X 軸、下縁）', 'Zxb', Ix / (yg - ymin), u + '³', 'Ix/yb', '', 'Zxb');
    K.v('断面係数（Y 軸、右縁）', 'Zyr', Iy / (xmax - xg), u + '³', 'Iy/(xmax − xg)', '', 'Zyr');
    K.v('断面係数（Y 軸、左縁）', 'Zyl', Iy / (xg - xmin), u + '³', 'Iy/(xg − xmin)', '', 'Zyl');
    K.v('断面二次半径（X 軸）', 'ix', Math.sqrt(Ix / A), u, '√(Ix/A)', '√(' + f(Ix) + '/' + f(A) + ')', 'ix');
    K.v('断面二次半径（Y 軸）', 'iy', Math.sqrt(Iy / A), u, '√(Iy/A)', '√(' + f(Iy) + '/' + f(A) + ')', 'iy');
  }

  // 形状図：辺の長さと図心
  function figure(loops, xg, yg, x0, x1, y0, y1) {
    var W = 360, H = 260, pad = 34, sc = Math.min((W - 2 * pad) / ((x1 - x0) || 1), (H - 2 * pad) / ((y1 - y0) || 1));
    var ox = (W - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
    function X(x) { return ox + (x - x0) * sc; } function Y(y) { return H - oy - (y - y0) * sc; }
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="font:10px sans-serif">';
    loops.forEach(function (lp) {
      var p = lp.pts, n = p.length;
      g += '<polygon points="' + p.map(function (q) { return X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1); }).join(' ') + '" fill="' + (lp.hole ? '#fff' : '#e8eef8') + '" stroke="#223" stroke-width="1.3"/>';
      var cx = 0, cy = 0; p.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= n; cy /= n;
      for (var i = 0; i < n; i++) {
        var a = p[i], b = p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(L > 0)) continue;
        var mx = (X(a[0]) + X(b[0])) / 2, my = (Y(a[1]) + Y(b[1])) / 2, nx = Y(b[1]) - Y(a[1]), ny = -(X(b[0]) - X(a[0])), nl = Math.hypot(nx, ny) || 1;
        nx /= nl; ny /= nl;
        if ((X(cx) - mx) * nx + (Y(cy) - my) * ny > 0) { nx = -nx; ny = -ny; }
        if (lp.hole) { nx = -nx; ny = -ny; }
        g += '<text x="' + (mx + nx * 11).toFixed(1) + '" y="' + (my + ny * 11 + 3.5).toFixed(1) + '" text-anchor="middle" fill="#334">' + (+L.toPrecision(6)) + '</text>';
      }
    });
    var gx = X(xg), gy = Y(yg);
    g += '<circle cx="' + gx.toFixed(1) + '" cy="' + gy.toFixed(1) + '" r="3.5" fill="#c62828"/><path d="M' + (gx - 9).toFixed(1) + ' ' + gy.toFixed(1) + 'H' + (gx + 9).toFixed(1) + 'M' + gx.toFixed(1) + ' ' + (gy - 9).toFixed(1) + 'V' + (gy + 9).toFixed(1) + '" stroke="#c62828"/>' +
      '<text x="' + (gx + 6).toFixed(1) + '" y="' + (gy - 6).toFixed(1) + '" fill="#c62828">G</text></svg>';
    return g;
  }
})();
