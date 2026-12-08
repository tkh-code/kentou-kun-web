/* 3-16 地下外壁の設計（チャート8 マニュアル 3-16／RC規準 13条、二方向版は平板理論の差分解） */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;

  var CONDS = [
    { v: '4fix', l: '二方向版 四辺固定', two: true, top: 'fix' },
    { v: '3fix_pin', l: '二方向版 三辺固定・上辺ピン', two: true, top: 'pin' },
    { v: '3fix_free', l: '二方向版 三辺固定・上辺自由', two: true, top: 'free' },
    { v: '1_fix_fix', l: '一方向版 上下辺固定', two: false, top: 'fix', bot: 'fix' },
    { v: '1_pin_fix', l: '一方向版 上辺ピン・下辺固定', two: false, top: 'pin', bot: 'fix' },
    { v: '1_pin_pin', l: '一方向版 上下辺ピン', two: false, top: 'pin', bot: 'pin' },
    { v: '1_free_fix', l: '一方向版 上辺自由・下辺固定', two: false, top: 'free', bot: 'fix' }
  ];
  function cond(v) { for (var i = 0; i < CONDS.length; i++) if (CONDS[i].v === v) return CONDS[i]; return null; }
  function autoGrade(bar) { return C.rc.dia(bar) <= 16 ? 'SD295' : 'SD345'; }

  // ---------------------------------------------------------------- 帯行列の連立一次方程式（部分ピボット付き）
  function solveBand(A, b, N, bw) {
    // A: N×N の密行列（Float64Array、行優先）。非ゼロは |i-j| ≤ bw。ピボットで上側は 2bw まで広がる
    for (var k = 0; k < N; k++) {
      var p = k, mx = Math.abs(A[k * N + k]), rmax = Math.min(N - 1, k + bw);
      for (var i = k + 1; i <= rmax; i++) { var a = Math.abs(A[i * N + k]); if (a > mx) { mx = a; p = i; } }
      if (mx < 1e-300) throw new Error('差分方程式が解けない（拘束条件を確認）');
      var cmax = Math.min(N - 1, k + 2 * bw);
      if (p !== k) {
        for (var j = k; j <= cmax; j++) { var t = A[k * N + j]; A[k * N + j] = A[p * N + j]; A[p * N + j] = t; }
        var tb = b[k]; b[k] = b[p]; b[p] = tb;
      }
      var piv = A[k * N + k];
      for (i = k + 1; i <= rmax; i++) {
        var fct = A[i * N + k] / piv; if (fct === 0) continue;
        for (j = k; j <= cmax; j++) A[i * N + j] -= fct * A[k * N + j];
        b[i] -= fct * b[k];
      }
    }
    var x = new Float64Array(N);
    for (k = N - 1; k >= 0; k--) {
      var s = b[k], cm = Math.min(N - 1, k + 2 * bw);
      for (j = k + 1; j <= cm; j++) s -= A[k * N + j] * x[j];
      x[k] = s / A[k * N + k];
    }
    return x;
  }

  // ---------------------------------------------------------------- 長方形版（x=横 0..L、y=縦 0(上)..H(下)）の差分解
  // 左右辺・下辺は固定、上辺は fix / pin / free。荷重 q(y)=qt+(qb−qt)·y/H。D=1 で解き、M=−D(w,xx+ν w,yy) など。
  function plate(L, H, top, qt, qb, nu, nH) {
    var my = nH, mx = Math.max(6, Math.round(nH * L / H));
    var hx = L / mx, hy = H / my, G = 2;
    var NX = mx + 1 + 2 * G, NY = my + 1 + 2 * G, N = NX * NY;
    function id(i, j) { return (j + G) * NX + (i + G); }
    var A = new Float64Array(N * N), b = new Float64Array(N), set = new Uint8Array(N);
    function put(r, i, j, c) { A[r * N + id(i, j)] += c; }
    var hx2 = hx * hx, hy2 = hy * hy, hx4 = hx2 * hx2, hy4 = hy2 * hy2;
    function onSupport(i, j) { return i === 0 || i === mx || j === my || (j === 0 && top !== 'free'); }
    // 物理節点
    for (var j = 0; j <= my; j++) for (var i = 0; i <= mx; i++) {
      var r = id(i, j); set[r] = 1;
      if (onSupport(i, j)) { put(r, i, j, 1); continue; }
      // ∇⁴w = q
      var cxx = [1, -4, 6, -4, 1];
      for (var k = -2; k <= 2; k++) { put(r, i + k, j, cxx[k + 2] / hx4); put(r, i, j + k, cxx[k + 2] / hy4); }
      var s2 = 2 / (hx2 * hy2), c3 = [1, -2, 1];
      for (var a = -1; a <= 1; a++) for (var c = -1; c <= 1; c++) put(r, i + a, j + c, s2 * c3[a + 1] * c3[c + 1]);
      b[r] = qt + (qb - qt) * j / my;
    }
    // 左右辺・下辺の外側の仮想節点（固定：鏡像）
    for (j = -1; j <= my + 1; j++) {
      [[-1, 1], [mx + 1, mx - 1]].forEach(function (g) { var r = id(g[0], j); if (set[r]) return; set[r] = 1; put(r, g[0], j, 1); put(r, g[1], j, -1); });
    }
    for (i = 0; i <= mx; i++) { r = id(i, my + 1); if (!set[r]) { set[r] = 1; put(r, i, my + 1, 1); put(r, i, my - 1, -1); } }
    // 上辺
    for (i = 0; i <= mx; i++) {
      r = id(i, -1); if (set[r]) continue; set[r] = 1;
      if (top === 'fix') { put(r, i, -1, 1); put(r, i, 1, -1); }
      else if (top === 'pin') { put(r, i, -1, 1); put(r, i, 1, 1); }
      else { // 自由辺 My=0： w,yy + ν w,xx = 0
        put(r, i, -1, 1 / hy2); put(r, i, 0, -2 / hy2); put(r, i, 1, 1 / hy2);
        if (i > 0 && i < mx) { put(r, i - 1, 0, nu / hx2); put(r, i, 0, -2 * nu / hx2); put(r, i + 1, 0, nu / hx2); }
      }
    }
    if (top === 'free') for (i = 1; i < mx; i++) { // 自由辺 Vy=0： w,yyy + (2−ν) w,xxy = 0
      r = id(i, -2); set[r] = 1;
      put(r, i, 2, 1 / (2 * hy * hy2)); put(r, i, 1, -2 / (2 * hy * hy2)); put(r, i, -1, 2 / (2 * hy * hy2)); put(r, i, -2, -1 / (2 * hy * hy2));
      var cc = (2 - nu) / (2 * hy * hx2);
      [[1, 1], [-1, -1]].forEach(function (s) { var jj = s[0]; put(r, i - 1, jj, s[1] * cc); put(r, i, jj, -2 * s[1] * cc); put(r, i + 1, jj, s[1] * cc); });
    }
    for (r = 0; r < N; r++) if (!set[r]) A[r * N + r] = 1; // 使わない仮想節点は 0
    var w = solveBand(A, b, N, 2 * NX + 2);
    function W(i, j) { return w[id(i, j)]; }
    function wxx(i, j) { return (W(i - 1, j) - 2 * W(i, j) + W(i + 1, j)) / hx2; }
    function wyy(i, j) { return (W(i, j - 1) - 2 * W(i, j) + W(i, j + 1)) / hy2; }
    var Mx = [], My = [], Lp = [];
    for (j = 0; j <= my; j++) { Mx[j] = []; My[j] = []; Lp[j] = []; for (i = 0; i <= mx; i++) { var xx = wxx(i, j), yy = wyy(i, j); Mx[j][i] = -(xx + nu * yy); My[j][i] = -(yy + nu * xx); Lp[j][i] = xx + yy; } }
    // せん断力 Q = −D ∂(∇²w)/∂n（辺上は片側 2 次差分）
    var Qy = function (i, j) { return j === 0 ? -(-3 * Lp[0][i] + 4 * Lp[1][i] - Lp[2][i]) / (2 * hy) : j === my ? -(3 * Lp[my][i] - 4 * Lp[my - 1][i] + Lp[my - 2][i]) / (2 * hy) : -(Lp[j + 1][i] - Lp[j - 1][i]) / (2 * hy); };
    var Qx = function (i, j) { return i === 0 ? -(-3 * Lp[j][0] + 4 * Lp[j][1] - Lp[j][2]) / (2 * hx) : i === mx ? -(3 * Lp[j][mx] - 4 * Lp[j][mx - 1] + Lp[j][mx - 2]) / (2 * hx) : -(Lp[j][i + 1] - Lp[j][i - 1]) / (2 * hx); };
    var res = { mx: mx, my: my, wmax: 0, Mtop: 0, Mbot: 0, Mvc: 0, Mend: 0, Mhc: 0, Qmax: 0 };
    for (j = 0; j <= my; j++) for (i = 0; i <= mx; i++) {
      res.wmax = Math.max(res.wmax, Math.abs(W(i, j)));
      if (j === 0) res.Mtop = Math.min(res.Mtop, My[j][i]);
      if (j === my) res.Mbot = Math.min(res.Mbot, My[j][i]);
      if (i === 0 || i === mx) res.Mend = Math.min(res.Mend, Mx[j][i]);
      if (i > 0 && i < mx && j < my) { res.Mvc = Math.max(res.Mvc, My[j][i]); res.Mhc = Math.max(res.Mhc, Mx[j][i]); }
    }
    for (i = 1; i < mx; i++) { res.Qmax = Math.max(res.Qmax, Math.abs(Qy(i, my))); if (top !== 'free') res.Qmax = Math.max(res.Qmax, Math.abs(Qy(i, 0))); }
    for (j = 1; j < my; j++) res.Qmax = Math.max(res.Qmax, Math.abs(Qx(0, j)), Math.abs(Qx(mx, j)));
    return res;
  }
  // 精度を上げるため 2 つの刻みの解を Richardson 補外（差分は 2 次精度）
  function plateX(L, H, top, qt, qb, nu) {
    var a = plate(L, H, top, qt, qb, nu, 12), b = plate(L, H, top, qt, qb, nu, 24), o = {};
    ['wmax', 'Mtop', 'Mbot', 'Mvc', 'Mend', 'Mhc', 'Qmax'].forEach(function (k) { o[k] = b[k] + (b[k] - a[k]) / 3; });
    o.grid = b.mx + '×' + b.my;
    return o;
  }

  // ---------------------------------------------------------------- 一方向版（単位幅の梁、y=0 上端〜H 下端、荷重は区分線形）
  function beam(H, top, bot, qf) {
    var n = 2000, dy = H / n, y = [], q = [];
    for (var k = 0; k <= n; k++) { y[k] = k * dy; q[k] = qf(y[k]); }
    // 片持ち（上端自由・下端固定）
    function cum(arr) { var o = [0]; for (var k = 1; k <= n; k++) o[k] = o[k - 1] + (arr[k] + arr[k - 1]) / 2 * dy; return o; }
    var V0 = cum(q); // 上端から y までの荷重の合計
    var Mq = cum(V0); // 上端から y までの荷重による y 点の曲げ（∫V dy）
    if (top === 'free') {
      return { Mtop: 0, Mbot: -Mq[n], Mmid: 0, Qtop: 0, Qbot: V0[n], ymid: 0 };
    }
    // 静定基本形：単純梁（上端反力 R0）。M0(y)=R0·y − Mq(y)、R0 = Mq(H)/H
    var R0 = Mq[n] / H, M0 = [];
    for (k = 0; k <= n; k++) M0[k] = R0 * y[k] - Mq[k];
    // 端モーメント Mt（上端）、Mb（下端）を加える：M = M0 + Mt(1−y/H) + Mb(y/H)。固定端の回転 0 から求める
    function integ(fn) { var s = 0; for (var k = 0; k <= n; k++) s += (k === 0 || k === n ? 0.5 : 1) * fn(k); return s * dy; }
    var a = integ(function (k) { var u = 1 - y[k] / H; return u * u; }), c = integ(function (k) { var u = 1 - y[k] / H; return u * y[k] / H; }), e = integ(function (k) { var t = y[k] / H; return t * t; });
    var gt = integ(function (k) { return M0[k] * (1 - y[k] / H); }), gb = integ(function (k) { return M0[k] * y[k] / H; });
    var Mt = 0, Mb = 0;
    if (top === 'fix' && bot === 'fix') { var det = a * e - c * c; Mt = (-gt * e + gb * c) / det; Mb = (-gb * a + gt * c) / det; }
    else if (top === 'pin' && bot === 'fix') Mb = -gb / e;
    else if (top === 'fix' && bot === 'pin') Mt = -gt / a;
    var Mmax = -Infinity, ym = 0, M = [];
    for (k = 0; k <= n; k++) { M[k] = M0[k] + Mt * (1 - y[k] / H) + Mb * y[k] / H; if (M[k] > Mmax) { Mmax = M[k]; ym = y[k]; } }
    var Qt = R0 + (Mb - Mt) / H, Qb = V0[n] - Qt;
    return { Mtop: Mt, Mbot: Mb, Mmid: Mmax, Qtop: Qt, Qbot: Qb, ymid: ym };
  }

  var POS = [
    { k: 'vt', l: '縦筋上部', dir: 'v' }, { k: 'vc', l: '縦筋中央', dir: 'v' }, { k: 'vb', l: '縦筋下部', dir: 'v' },
    { k: 'he', l: '横筋端部', dir: 'h' }, { k: 'hc', l: '横筋中央', dir: 'h' }
  ];

  var inputs = [
    { h: '形状' },
    { key: 'H', label: '壁板の高さ', sym: 'H', unit: 'm', def: 4.95 },
    { key: 'L', label: '壁板の長さ', sym: 'L', unit: 'm', def: 6.0, show: function (v) { var c = cond(v.cond); return c && c.two; } },
    { key: 't', label: '壁厚', sym: 't', unit: 'mm', def: 400 },
    { key: 'dt', label: '縁から縦筋重心まで', sym: 'dt', unit: 'mm', def: 60, note: '横筋は +10mm' },
    { key: 'cond', label: '拘束条件', type: 'sel', def: '1_pin_fix', options: CONDS.map(function (c) { return { v: c.v, l: c.l }; }) },
    { key: 'term', label: '荷重種別', type: 'sel', def: 'L', options: [{ v: 'L', l: '長期' }, { v: 'S', l: '短期' }] },
    { h: '荷重' },
    { key: 'lmode', label: '荷重計算', type: 'sel', def: 'auto', options: [{ v: 'auto', l: '自動計算' }, { v: 'direct', l: '直接入力' }] },
    { key: 'wt', label: '壁上辺の荷重', unit: 'kN/m2', def: 0, show: function (v) { return v.lmode === 'direct'; } },
    { key: 'wb', label: '壁下辺の荷重', unit: 'kN/m2', def: 0, show: function (v) { return v.lmode === 'direct'; } },
    { key: 'gs', label: '土の単位重量', sym: 'γ', unit: 'kN/m3', def: 17, show: function (v) { return v.lmode === 'auto'; } },
    { key: 'KA', label: '静止土圧係数', sym: 'KA', def: 0.5, show: function (v) { return v.lmode === 'auto'; } },
    { key: 'q', label: '表面載荷', sym: 'q', unit: 'kN/m2', def: 10, show: function (v) { return v.lmode === 'auto'; } },
    { key: 'hs', label: '壁上辺から地表面まで', unit: 'm', def: 0, note: '上が正', show: function (v) { return v.lmode === 'auto'; } },
    { key: 'water', label: '水圧', type: 'sel', def: '0', options: [{ v: '0', l: '考慮しない' }, { v: '1', l: '考慮する' }], show: function (v) { return v.lmode === 'auto'; } },
    { key: 'hw', label: '壁上辺から水位面まで', unit: 'm', def: -2, note: '上が正', show: function (v) { return v.lmode === 'auto' && v.water === '1'; } },
    { h: '材料' },
    { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
    { key: 'grade', label: '鉄筋材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: 'D16 以下 SD295・D19 以上 SD345' }, 'SD295', 'SD345', 'SD390', 'SD490'] },
    { key: 'nu', label: 'ポアソン比（二方向版）', sym: 'ν', def: 0, show: function (v) { var c = cond(v.cond); return c && c.two; } },
    { h: '設計配筋（引張側）' }
  ];
  POS.forEach(function (p) {
    inputs.push({ key: 'bar_' + p.k, label: p.l + ' 鉄筋径', type: 'bar', def: 'D19' });
    inputs.push({ key: 'pit_' + p.k, label: p.l + ' 間隔', unit: 'mm', def: 200 });
  });

  function figBasewall(v) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var cd = cond(v.cond) || CONDS[0], H = +v.H || 4, out = [], s = '';
    var wt, wb, auto = v.lmode !== 'direct', hs = +v.hs || 0, water = auto && v.water === '1';
    if (!auto) { wt = v.wt; wb = v.wb; }
    else {
      var zw = water ? hs - v.hw : 1e9, g2 = water ? v.gs - 10 : v.gs;
      var qf = function (y) { var z = y + hs; if (z < 0) return 0; var z1 = Math.min(z, zw), z2 = Math.max(0, z - zw); return v.KA * (v.q + v.gs * z1 + g2 * z2) + (water ? 10 * z2 : 0); };
      wt = qf(0); wb = qf(H);
    }
    var rd = function (x) { return Math.round(x * 10) / 10; };
    var kk = 150 / H, y0 = 56, x = 150, tw = 22, yb = y0 + H * kk;
    // 壁（鉛直断面）
    s += R(x - tw / 2, y0, tw, H * kk, { fill: '#f4f1ea', w: 1.4 });
    var top = cd.top, bot = cd.bot || 'fix';
    function end(y, kind, dir) {
      if (kind === 'fix') return L(x - 30, y, x + 30, y, { w: 2.6 }) + hatch(x - 30, y, x + 30, y, 0, dir);
      if (kind === 'pin') return P('M' + x + ' ' + y + 'L' + (x - 9) + ' ' + (y + dir * 14) + 'H' + (x + 9) + 'Z', { fill: '#fff' }) + L(x - 14, y + dir * 14, x + 14, y + dir * 14);
      return T(x, y + dir * 12, '自由', { size: 10, c: MUTE });
    }
    s += end(y0, top, -1) + end(yb, bot, 1);
    // 土圧・水圧（右側から作用）
    var wmax = Math.max(Math.abs(wt), Math.abs(wb), 1e-6), sc = 70 / wmax, xe = x + tw / 2 + 4, i;
    if (wt || wb) {
      var xt = xe + 8 + Math.abs(wt) * sc, xbt = xe + 8 + Math.abs(wb) * sc;
      s += P('M' + (xe + 8) + ' ' + y0 + 'L' + r(xt) + ' ' + y0 + 'L' + r(xbt) + ' ' + yb + 'L' + (xe + 8) + ' ' + yb + 'Z', { fill: '#eef2f7', w: 1 });
      for (i = 0; i <= 5; i++) { var yy = y0 + H * kk * i / 5, xx = xe + 8 + (Math.abs(wt) + (Math.abs(wb) - Math.abs(wt)) * i / 5) * sc; if (xx - xe > 12) s += arr(xx, yy, xe, yy, 1); }
      s += T(xt + 4, y0 + 18, 'wt = ' + rd(wt) + ' kN/m²', { a: 'start', size: 10.5 }) + T(xbt + 4, yb + 4, 'wb = ' + rd(wb) + ' kN/m²', { a: 'start', size: 10.5 });
    }
    // 地表面・水位
    var ygl = y0 - hs * kk;
    if (auto && hs > 0) { s += L(x + tw / 2, ygl, x + 150, ygl, { w: 0.8, dash: '6 3' }) + T(x + 154, ygl + 4, 'GL', { a: 'start', size: 10 }) + G.dimV(x + 60, ygl, y0, 'hs = ' + hs + ' m'); }
    else if (auto && hs < 0) { s += L(x + tw / 2, ygl, x + 150, ygl, { w: 0.8, dash: '6 3' }) + T(x + 154, ygl + 4, 'GL（壁上辺より ' + (-hs) + ' m 下）', { a: 'start', size: 10 }); }
    else if (auto) s += L(x + tw / 2, y0, x + 150, y0, { w: 0.8, dash: '6 3' }) + T(x + 154, y0 + 4, 'GL', { a: 'start', size: 10 });
    if (auto && v.q) { var yq = Math.min(ygl, y0); for (i = 0; i < 5; i++) s += arr(x + 20 + i * 20, yq - 26, x + 20 + i * 20, yq - 3, 1); s += L(x + 20, yq - 26, x + 100, yq - 26, { w: 1 }) + T(x + 60, yq - 32, 'q = ' + v.q + ' kN/m²', { size: 10.5 }); }
    if (water) { var yw = y0 - v.hw * kk; s += L(x + tw / 2, yw, x + 150, yw, { w: 0.8, dash: '2 2' }) + T(x + 154, yw + 14, '水位', { a: 'start', size: 10, c: MUTE }); }
    s += G.dimV(x - 50, y0, yb, 'H = ' + H + ' m') + T(x - tw / 2 - 6, (y0 + yb) / 2, 't = ' + v.t, { a: 'middle', size: 10.5, rot: -90 });
    var hh = yb + 40;
    var bs = function (p) { return v['bar_' + p] + '@' + v['pit_' + p]; };
    s += T(14, hh + 14, '引張側 縦筋  上部 ' + bs('vt') + ' ／ 中央 ' + bs('vc') + ' ／ 下部 ' + bs('vb'), { a: 'start', size: 10.5 }) + T(14, hh + 30, '引張側 横筋  端部 ' + bs('he') + ' ／ 中央 ' + bs('hc'), { a: 'start', size: 10.5 });
    out.push({ title: '壁の鉛直断面（' + cd.l + '、右側から土圧）', svg: G.svg(420, hh + 40, s) });
    if (cd.two) {
      var Lw = +v.L || 6, k2 = Math.min(240 / Lw, 150 / H), w = Lw * k2, h = H * k2, X0 = 56, Y0 = 26, s2 = '';
      var edge = function (x1, y1, x2, y2, nx, ny, kd) {
        if (kd === 'fix') return L(x1, y1, x2, y2, { w: 3.2 }) + hatch(x1, y1, x2, y2, nx, ny);
        if (kd === 'pin') return L(x1, y1, x2, y2, { w: 1.6 }) + L(x1 + nx * 4, y1 + ny * 4, x2 + nx * 4, y2 + ny * 4, { w: 0.8 });
        return L(x1, y1, x2, y2, { w: 1, dash: '5 3' });
      };
      s2 += R(X0, Y0, w, h, { fill: '#f4f1ea' }) + edge(X0, Y0 + h, X0 + w, Y0 + h, 0, 1, 'fix') + edge(X0, Y0, X0, Y0 + h, -1, 0, 'fix') + edge(X0 + w, Y0, X0 + w, Y0 + h, 1, 0, 'fix') + edge(X0, Y0, X0 + w, Y0, 0, -1, top);
      s2 += T(X0 + w / 2, Y0 + h / 2 - 2, 't = ' + v.t + ' mm') + T(X0 + w / 2, Y0 + h / 2 + 14, '土圧 wt ' + rd(wt) + ' → wb ' + rd(wb) + ' kN/m²', { size: 10.5 });
      s2 += G.dimH(X0, X0 + w, Y0 + h + 24, 'L = ' + Lw + ' m') + G.dimV(X0 - 18, Y0, Y0 + h, 'H = ' + H + ' m');
      s2 += T(X0 + w + 10, Y0 + 10, '太線：固定', { a: 'start', size: 10, c: MUTE }) + T(X0 + w + 10, Y0 + 24, top === 'pin' ? '二重線：ピン（上辺）' : top === 'free' ? '破線：自由（上辺）' : '上辺：固定', { a: 'start', size: 10, c: MUTE });
      out.push({ title: '壁板の立面（二方向版：左右・下辺固定、上辺 ' + (top === 'fix' ? '固定' : top === 'pin' ? 'ピン' : '自由') + '）', svg: G.svg(X0 + w + 130, Y0 + h + 40, s2) });
    }
    return out;
  }

  C.register({
    id: 'rc_basewall', group: 'RC', no: '3-16', title: '地下外壁の設計',
    ref: 'チャート8 マニュアル 3-16／RC規準 13条（13.1）',
    figure: figBasewall,
    inputs: inputs,
    calc: function (v, K) {
      var cd = cond(v.cond); if (!cd) K.stop('拘束条件が未対応: ' + v.cond);
      if (v.H <= 0 || v.t <= 0) K.stop('H・t を正の値で入力');
      var H = v.H;

      // ---- 荷重
      K.h('作用荷重（図3-16-2）');
      var qf, wt, wb;
      if (v.lmode === 'direct') {
        wt = K.v('壁上辺の荷重', 'wt', v.wt, 'kN/m2'); wb = K.v('壁下辺の荷重', 'wb', v.wb, 'kN/m2');
        qf = function (y) { return wt + (wb - wt) * y / H; };
      } else {
        var water = v.water === '1';
        var zw = water ? v.hs - v.hw : Infinity; // 地表面から水位面までの深さ
        if (water && zw < 0) K.stop('水位面が地表面より上は未対応');
        var g2 = water ? K.v('水位面下の土の単位重量', "γ'", v.gs - 10, 'kN/m3', 'γ − 10', f(v.gs) + '−10') : v.gs;
        K.v('表面載荷による土圧', 'w0', v.q * v.KA, 'kN/m2', 'q·KA', f(v.q) + '×' + f(v.KA));
        qf = function (y) {
          var z = y + v.hs; if (z < 0) return 0; // 地表面より上
          var z1 = Math.min(z, zw), z2 = Math.max(0, z - zw);
          return v.KA * (v.q + v.gs * z1 + g2 * z2) + (water ? 10 * z2 : 0);
        };
        var zb = H + v.hs;
        if (zb <= 0) K.stop('壁下辺が地表面より上');
        var H1 = Math.min(zb, zw), H2 = Math.max(0, zb - zw);
        K.v('水位面上の土による土圧（下辺）', 'w1', v.gs * v.KA * H1, 'kN/m2', 'γ·KA·H1', f(v.gs) + '×' + f(v.KA) + '×' + f(H1));
        if (water) {
          K.v('水位面下の土による土圧（下辺）', 'w2', g2 * v.KA * H2, 'kN/m2', "γ'·KA·H2", f(g2) + '×' + f(v.KA) + '×' + f(H2));
          K.v('水圧（下辺）', 'w3', 10 * H2, 'kN/m2', '10·H2', '10×' + f(H2));
        }
        wt = K.v('壁上辺の荷重', 'wt', qf(0), 'kN/m2', '', '', 'wt');
        wb = K.v('壁下辺の荷重', 'wb', qf(H), 'kN/m2', 'w0+w1+w2+w3', '', 'wb');
      }

      // ---- 応力（単位幅 1m あたり）
      var R = {};
      if (cd.two) {
        var L = v.L; if (L <= 0) K.stop('L を入力');
        if (L / H < 0.5 - 1e-9 || L / H > 2.0 + 1e-9) K.stop('二方向版は 0.5 ≦ L/H ≦ 2.0（マニュアル 3-16）、L/H=' + f(L / H));
        if (v.nu < 0 || v.nu >= 0.5) K.stop('ポアソン比は 0 以上 0.5 未満');
        K.h('応力：' + cd.l + '（平板理論・差分法）');
        K.note('荷重は上辺 wt・下辺 wb の直線分布に置換（図3-16-1）');
        var P = plateX(L, H, cd.top, wt, wb, v.nu);
        K.txt('差分の分割', '横×縦 ' + P.grid + '（1/2 刻みの解と補外）');
        K.v('辺長比', 'L/H', L / H, '', 'L/H', f(L) + '/' + f(H));
        R.vt = cd.top === 'fix' ? -P.Mtop : 0; R.vc = P.Mvc; R.vb = -P.Mbot; R.he = -P.Mend; R.hc = P.Mhc; R.Q = P.Qmax;
      } else {
        K.h('応力：' + cd.l + '（幅 1m の梁）');
        var B = beam(H, cd.top, cd.bot, qf);
        R.vt = -B.Mtop; R.vc = B.Mmid; R.vb = -B.Mbot; R.he = 0; R.hc = 0; R.Q = Math.max(Math.abs(B.Qtop), Math.abs(B.Qbot));
        K.v('上端のせん断力', 'Qt', B.Qtop, 'kN/m'); K.v('下端のせん断力', 'Qb', B.Qbot, 'kN/m');
        if (B.Mmid > 0) K.v('中間部の最大曲げ位置（上端から）', 'y', B.ymid, 'm');
      }
      var lab = { vt: '縦筋上部（端部・土圧側引張）', vc: '縦筋中央（室内側引張）', vb: '縦筋下部（端部・土圧側引張）', he: '横筋端部（土圧側引張）', hc: '横筋中央（室内側引張）' };
      POS.forEach(function (p) { if (R[p.k] > 1e-9) K.v(lab[p.k], 'M', R[p.k], 'kN·m/m', '', '', 'M_' + p.k); });
      K.v('最大せん断力', 'Q', R.Q, 'kN/m', '', '', 'Q');

      // ---- 断面
      var T = v.term, fs = C.rc.fs(v.Fc, T), fc = C.rc.fc(v.Fc, T), n = C.rc.n(v.Fc);
      var dV = v.t - v.dt, dH = v.t - v.dt - 10;
      K.h('断面算定（' + (T === 'S' ? '短期' : '長期') + '、幅 1m）');
      K.v('縦筋の有効せい', 'd', dV, 'mm', 't − dt', f(v.t) + '−' + f(v.dt));
      if (cd.two) K.v('横筋の有効せい', 'd', dH, 'mm', 't − dt − 10', f(v.t) + '−' + f(v.dt) + '−10');
      POS.forEach(function (p) {
        var M = R[p.k]; if (!(M > 1e-9)) return;
        var bar = C.rc.bar(v['bar_' + p.k]); if (!bar) K.stop(p.l + ' の鉄筋径が不正');
        var pit = v['pit_' + p.k]; if (!(pit > 0)) K.stop(p.l + ' の鉄筋間隔を入力');
        var gr = v.grade === 'auto' ? autoGrade(bar.name) : v.grade, ft = C.rc.ft(gr, bar.name, T);
        if (!isFinite(ft)) K.stop('鉄筋材料が未対応: ' + gr);
        var d = p.dir === 'v' ? dV : dH, j = 7 / 8 * d;
        var at = K.v(p.l + ' 必要鉄筋断面積', 'at', M * 1e6 / (ft * j), 'mm2/m', 'M/(ft·j)　(13.1)、j=7/8·d', f(M) + '×10⁶/(' + f(ft) + '×7/8×' + f(d) + ')', 'at_' + p.k);
        var xn1 = 1 / (1 + ft / (n * fc)), ptb = xn1 * fc / (2 * ft);
        if (at / (1000 * d) > ptb) K.stop(p.l + '：必要鉄筋比が釣合い鉄筋比 ' + f(ptb * 100) + '% を超える');
        var a = K.v(p.l + ' 設計配筋 ' + bar.name + '@' + pit + '（' + gr + '）', 'a', bar.a * 1000 / pit, 'mm2/m', 'a1·1000/@', f(bar.a) + '×1000/' + f(pit));
        K.v(p.l + ' 必要間隔', '@', bar.a * 1000 / at, 'mm', 'a1·1000/at');
        K.check(p.l + ' 曲げ', at, a, 'mm2/m', { key: 'r_' + p.k, sym: 'at/a' });
      });
      var j0 = 7 / 8 * dV;
      var tau = K.v('最大せん断応力度', 'τ', R.Q * 1000 / (1000 * j0), 'N/mm2', 'Q/(b·j)', f(R.Q) + '×10³/(1000×' + f(j0) + ')', 'tau');
      K.check('せん断', tau, fs, 'N/mm2', { key: 'rQ', sym: 'τ/fs' });
    },
    excel: [
      {
        id: 'wf7a4e5d2', label: '塀･擁壁･ドライエリアの設計.xlsx（地下外壁 A）', sheet: '地下外壁',
        set: function (v) {
          var zw = v.water === '1' ? v.hs - v.hw : v.H;
          return { C21: v.gs, D21: v.KA, E21: v.H, G21: v.q, C39: 10, D39: v.H, E39: Math.min(zw, v.H), C49: v.t, D97: v.bar_vb, E97: v.pit_vb };
        },
        get: [{ key: 'M_vb', cell: 'I97', label: '縦筋下部の設計曲げ', unit: 'kN·m/m' }],
        note: '上辺ピン・下辺固定、hs=0 のみ。水圧の式（E77・G77）に誤り'
      },
      {
        id: 'wa1c5b840', label: '独立基礎の接地圧.xls（地下外壁 A）', sheet: '地下外壁',
        set: function (v) {
          var zw = v.water === '1' ? v.hs - v.hw : v.H;
          return { C21: v.gs, D21: v.KA, E21: v.H, G21: v.q, C39: 10, D39: v.H, E39: Math.min(zw, v.H), C49: v.t, D97: v.bar_vb, E97: v.pit_vb };
        },
        get: [{ key: 'M_vb', cell: 'I97', label: '縦筋下部の設計曲げ', unit: 'kN·m/m' }],
        note: '上と同じ様式'
      }
    ]
  });
  C._basewallPlate = plate; // 確認用
})();
