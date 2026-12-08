/* 3-1 スラブの設計（チャート8 マニュアル 3-1 / RC規準 2024 10条・13条・18条、告示1459）
 *   四辺固定（略算）: 曲げは RC規準 (10.1)(10.2)、せん断・たわみは平板の差分解
 *   片持ち版・短辺方向一方向版: 単位幅の梁
 *   固定・ピンだけの支持条件: 等方性薄板の差分解（チャート8 と同じ方法。チャートは数表の補間）
 *   自由辺を含む支持条件は未対応（止める）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;

  // 支持条件：辺ごとの条件 [x=0 の長辺, x=lx の長辺, y=0 の短辺, y=ly の短辺]（F 固定・P ピン・R 自由）
  var SUP = {
    '四辺固定': 'FFFF', '片持ち版': 'cant', '短辺方向一方向版': 'one',
    '三辺固定長辺自由': 'FRFF', '三辺固定短辺自由': 'FFFR', '三辺固定長辺ピン': 'FPFF', '三辺固定短辺ピン': 'FFFP',
    '二隣辺固定二辺自由': 'FRFR', '二隣辺固定二辺ピン': 'FPFP', '二対辺固定長辺ピン': 'PPFF', '二対辺固定短辺ピン': 'FFPP',
    '四辺ピン': 'PPPP', '三辺ピン長辺固定': 'FPPP', '三辺ピン短辺固定': 'PPFP'
  };

  /* 等方性薄板の差分解（D∇⁴w = q、等分布、固定 F：w=0・∂w/∂n=0、ピン P：w=0・∂²w/∂n²=0）
   *   lx, ly : m、q : kN/m2、Dp : kN·m（板の曲げ剛性）、nu : ポアソン比
   *   戻り：wmax(m)、Mx/My の最大正・端部（kN·m/m）、Qx/Qy 最大（kN/m）
   */
  function plateFD(lx, ly, bc, q, Dp, nu) {
    var Nx = 24, Ny = Math.max(4, Math.round(Nx * ly / lx));
    var hx = lx / Nx, hy = ly / Ny, nx = Nx - 1, ny = Ny - 1, N = nx * ny, bw = nx * 2 + 2;
    // 帯行列（行 r、列 c は c−r+bw に格納）
    var A = [], B = new Float64Array(N), W = 2 * bw + 1;
    for (var r = 0; r < N; r++) A.push(new Float64Array(W));
    function idx(i, j) { return (j - 1) * nx + (i - 1); }
    // 辺の外側の仮想点：固定は w(−h) = 3w(h) − w(2h)/2（w=0・w'=0 の 3 次式）、ピンは w(−h) = −w(h)
    function ghost(i, j, c, fn) {
      if (i === -1) return bc[0] === 'F' ? (fn(1, j, 3 * c), fn(2, j, -0.5 * c), true) : (fn(1, j, -c), true);
      if (i === Nx + 1) return bc[1] === 'F' ? (fn(Nx - 1, j, 3 * c), fn(Nx - 2, j, -0.5 * c), true) : (fn(Nx - 1, j, -c), true);
      if (j === -1) return bc[2] === 'F' ? (fn(i, 1, 3 * c), fn(i, 2, -0.5 * c), true) : (fn(i, 1, -c), true);
      if (j === Ny + 1) return bc[3] === 'F' ? (fn(i, Ny - 1, 3 * c), fn(i, Ny - 2, -0.5 * c), true) : (fn(i, Ny - 1, -c), true);
      return false;
    }
    function add(r, i, j, c) {
      if (ghost(i, j, c, function (a, b2, cc) { add(r, a, b2, cc); })) return;
      if (i <= 0 || i >= Nx || j <= 0 || j >= Ny) return;
      A[r][idx(i, j) - r + bw] += c;
    }
    var ax = 1 / Math.pow(hx, 4), ay = 1 / Math.pow(hy, 4), axy = 2 / (hx * hx * hy * hy);
    for (var j = 1; j < Ny; j++) for (var i = 1; i < Nx; i++) {
      r = idx(i, j);
      [[-2, 1], [-1, -4], [0, 6], [1, -4], [2, 1]].forEach(function (t) { add(r, i + t[0], j, ax * t[1]); add(r, i, j + t[0], ay * t[1]); });
      [[-1, 1], [0, -2], [1, 1]].forEach(function (a) { [[-1, 1], [0, -2], [1, 1]].forEach(function (b2) { add(r, i + a[0], j + b2[0], axy * a[1] * b2[1]); }); });
      B[r] = q / Dp;
    }
    // 帯ガウス消去
    for (var k = 0; k < N; k++) {
      var piv = A[k][bw];
      for (var r2 = k + 1; r2 <= Math.min(N - 1, k + bw); r2++) {
        var fct = A[r2][k - r2 + bw] / piv; if (!fct) continue;
        for (var c = k; c <= Math.min(N - 1, k + bw); c++) A[r2][c - r2 + bw] -= fct * A[k][c - k + bw];
        B[r2] -= fct * B[k];
      }
    }
    var x = new Float64Array(N);
    for (k = N - 1; k >= 0; k--) {
      var s = B[k];
      for (c = k + 1; c <= Math.min(N - 1, k + bw); c++) s -= A[k][c - k + bw] * x[c];
      x[k] = s / A[k][bw];
    }
    function w(i, j) {
      var acc = 0;
      if (ghost(i, j, 1, function (a, b2, cc) { acc += cc * w(a, b2); })) return acc;
      if (i <= 0 || i >= Nx || j <= 0 || j >= Ny) return 0;
      return x[idx(i, j)];
    }
    // 2 階微分（固定辺の上は 2 次精度の片側差分 (8w1 − w2)/(2h²)）
    function wxx(i, j) {
      if (i === 0) return bc[0] === 'F' ? (8 * w(1, j) - w(2, j)) / (2 * hx * hx) : 0;
      if (i === Nx) return bc[1] === 'F' ? (8 * w(Nx - 1, j) - w(Nx - 2, j)) / (2 * hx * hx) : 0;
      return (w(i - 1, j) - 2 * w(i, j) + w(i + 1, j)) / (hx * hx);
    }
    function wyy(i, j) {
      if (j === 0) return bc[2] === 'F' ? (8 * w(i, 1) - w(i, 2)) / (2 * hy * hy) : 0;
      if (j === Ny) return bc[3] === 'F' ? (8 * w(i, Ny - 1) - w(i, Ny - 2)) / (2 * hy * hy) : 0;
      return (w(i, j - 1) - 2 * w(i, j) + w(i, j + 1)) / (hy * hy);
    }
    var S = function (i, j) { return (i === 0 || i === Nx || j === 0 || j === Ny) ? (i === 0 || i === Nx ? wxx(i, j) : wyy(i, j)) : wxx(i, j) + wyy(i, j); };
    var res = { wmax: 0, Mx: 0, My: 0, Mx1: 0, My1: 0, Qx: 0, Qy: 0, Nx: Nx, Ny: Ny };
    for (j = 0; j <= Ny; j++) for (i = 0; i <= Nx; i++) {
      var ww = w(i, j); if (ww > res.wmax) res.wmax = ww;
      var Mx = -Dp * (wxx(i, j) + nu * wyy(i, j)), My = -Dp * (wyy(i, j) + nu * wxx(i, j));
      // 内部は正（下引張り）の最大、辺上は負（上引張り）の最大
      if (i > 0 && i < Nx && j > 0 && j < Ny) { res.My = Math.max(res.My, My); res.Mx = Math.max(res.Mx, Mx); }
      if ((i === 0 || i === Nx) && j > 0 && j < Ny) res.Mx1 = Math.min(res.Mx1, Mx);
      if ((j === 0 || j === Ny) && i > 0 && i < Nx) res.My1 = Math.min(res.My1, My);
    }
    // 辺のせん断力 Q = −D ∂(∇²w)/∂n（片側 2 次差分）
    for (j = 1; j < Ny; j++) {
      res.Qx = Math.max(res.Qx, Math.abs(Dp * (-3 * S(0, j) + 4 * S(1, j) - S(2, j)) / (2 * hx)), Math.abs(Dp * (-3 * S(Nx, j) + 4 * S(Nx - 1, j) - S(Nx - 2, j)) / (2 * hx)));
    }
    for (i = 1; i < Nx; i++) {
      res.Qy = Math.max(res.Qy, Math.abs(Dp * (-3 * S(i, 0) + 4 * S(i, 1) - S(i, 2)) / (2 * hy)), Math.abs(Dp * (-3 * S(i, Ny) + 4 * S(i, Ny - 1) - S(i, Ny - 2)) / (2 * hy)));
    }
    return res;
  }

  function figSlab(v) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var code = SUP[v.sup] || 'FFFF', cant = code === 'cant', one = code === 'one', out = [];
    var lx = +v.Lx || 4, ly = +v.Ly || 6;
    var kd = function (ch) { return ch === 'F' ? 'fix' : ch === 'P' ? 'pin' : 'free'; };
    function edge(x1, y1, x2, y2, nx, ny, k) {
      if (k === 'fix') return L(x1, y1, x2, y2, { w: 3.2 }) + hatch(x1, y1, x2, y2, nx, ny);
      if (k === 'pin') return L(x1, y1, x2, y2, { w: 1.6 }) + L(x1 + nx * 4, y1 + ny * 4, x2 + nx * 4, y2 + ny * 4, { w: 0.8 });
      return L(x1, y1, x2, y2, { w: 1, dash: '5 3' });
    }
    // 平面（短辺 Lx を縦に描く）
    var s = '', x0 = 60, y0 = 26, w, h, eb, et, el, er;
    if (cant) { w = 190; h = 80; eb = 'free'; et = 'free'; el = 'fix'; er = 'free'; }
    else if (one) { w = 200; h = 110; eb = 'fix'; et = 'fix'; el = 'free'; er = 'free'; }
    else { var k = Math.min(230 / ly, 130 / lx); w = ly * k; h = lx * k; eb = kd(code.charAt(0)); et = kd(code.charAt(1)); el = kd(code.charAt(2)); er = kd(code.charAt(3)); }
    s += R(x0, y0, w, h, { fill: '#f4f1ea' });
    s += edge(x0, y0 + h, x0 + w, y0 + h, 0, 1, eb) + edge(x0, y0, x0 + w, y0, 0, -1, et) + edge(x0, y0, x0, y0 + h, -1, 0, el) + edge(x0 + w, y0, x0 + w, y0 + h, 1, 0, er);
    if (cant) {
      s += G.dimH(x0, x0 + w, y0 + h + 24, 'Lx = ' + lx + ' m（張出し長さ）');
      s += T(x0 + w / 2, y0 + h / 2 - 2, 't = ' + v.t + ' mm') + T(x0 + w / 2, y0 + h / 2 + 14, 'w = ' + v.w + ' kN/m²');
      if (v.p) s += arr(x0 + w - 6, y0 + 8, x0 + w - 6, y0 + 30, 1.5) + T(x0 + w - 12, y0 + 22, 'p = ' + v.p + ' kN/m（先端）', { a: 'end', size: 10 });
    } else {
      s += G.dimV(x0 - 18, y0, y0 + h, 'Lx = ' + lx + ' m');
      if (one) s += T(x0 + w / 2, y0 + h + 24, '長辺方向は十分長い（単位幅 1 m の帯で検討）', { size: 10.5 });
      else s += G.dimH(x0, x0 + w, y0 + h + 24, 'Ly = ' + ly + ' m');
      s += T(x0 + w / 2, y0 + h / 2 - 2, 't = ' + v.t + ' mm') + T(x0 + w / 2, y0 + h / 2 + 14, 'w = ' + v.w + ' kN/m²');
    }
    s += T(x0 + w + 10, y0 + 10, '太線：固定', { a: 'start', size: 10, c: MUTE }) + T(x0 + w + 10, y0 + 24, '二重線：ピン', { a: 'start', size: 10, c: MUTE }) + T(x0 + w + 10, y0 + 38, '破線：自由', { a: 'start', size: 10, c: MUTE });
    out.push({ title: '平面（支持条件：' + v.sup + '）', svg: G.svg(x0 + w + 90, y0 + h + 40, s) });
    // 断面：短辺方向の単位幅の帯
    var s2 = '', X0 = 46, sp = 250, th = Math.max(14, Math.min(26, (+v.t || 180) / 9)), yy = 62, i;
    var kl = cant ? 'F' : one ? 'F' : code.charAt(0), kr = cant ? 'R' : one ? 'F' : code.charAt(1);
    for (i = 0; i <= 8; i++) s2 += arr(X0 + sp * i / 8, yy - 36, X0 + sp * i / 8, yy - 3, 1);
    s2 += L(X0, yy - 36, X0 + sp, yy - 36, { w: 1 }) + T(X0 + sp / 2, yy - 42, 'w = ' + v.w + ' kN/m²（単位幅 1 m）');
    s2 += R(X0, yy, sp, th, { fill: '#f4f1ea' });
    function sup(x, ch, nx) {
      if (ch === 'F') return L(x, yy - 8, x, yy + th + 8, { w: 3 }) + hatch(x, yy - 8, x, yy + th + 8, nx, 0);
      if (ch === 'P') return pinS(x, yy + th);
      return '';
    }
    s2 += sup(X0, kl, -1) + sup(X0 + sp, kr, 1);
    var yt = yy + 5, yb2 = yy + th - 5;
    if (cant) s2 += L(X0 + 4, yt, X0 + sp - 6, yt, { w: 2.6 });
    else {
      if (kl === 'F') s2 += L(X0 + 4, yt, X0 + sp * 0.3, yt, { w: 2.6 });
      if (kr === 'F') s2 += L(X0 + sp * 0.7, yt, X0 + sp - 4, yt, { w: 2.6 });
      s2 += L(X0 + sp * 0.08, yb2, X0 + sp * 0.92, yb2, { w: 2.6 });
    }
    s2 += G.dimH(X0, X0 + sp, yy + th + 34, 'Lx = ' + lx + ' m') + G.dimV(X0 + sp + 40, yy, yy + th, 't = ' + v.t);
    var bs = function (b, s3) { return b + '@' + s3; };
    s2 += T(X0, yy + th + 58, (cant ? '主筋' : '短辺方向筋') + '  端部 ' + bs(v.bxe, v.sxe) + ' ／ 中央 ' + bs(v.bxc, v.sxc), { a: 'start', size: 10.5 });
    if (!cant && !one) s2 += T(X0, yy + th + 73, '長辺方向筋  端部 ' + bs(v.bye, v.sye) + ' ／ 中央 ' + bs(v.byc, v.syc), { a: 'start', size: 10.5 });
    s2 += T(X0, yy + th + (cant || one ? 73 : 88), '太線：鉄筋（上端筋・下端筋）　dt = ' + v.dt + ' mm', { a: 'start', size: 10, c: MUTE });
    out.push({ title: '断面（短辺方向の単位幅の帯）と配筋', svg: G.svg(X0 + sp + 70, yy + th + (cant || one ? 82 : 98), s2) });
    return out;
  }

  C.register({
    id: 'rc_slab', group: 'RC', no: '3-1', title: 'スラブの設計',
    ref: 'RC規準（2024）10条（10.1）（10.2）・13条（13.1）・18条、平12建告1459／チャート8 マニュアル 3-1',
    figure: figSlab,
    inputs: [
      { h: '基本入力' },
      { key: 'sup', label: '支持条件', type: 'sel', def: '四辺固定', options: Object.keys(SUP) },
      { key: 'Lx', label: '短辺有効スパン', sym: 'Lx', unit: 'm', def: 4.0, note: '内法。片持ち版は出' },
      { key: 'Ly', label: '長辺有効スパン', sym: 'Ly', unit: 'm', def: 6.0, show: function (v) { return v.sup !== '片持ち版' && v.sup !== '短辺方向一方向版'; } },
      { key: 't', label: 'スラブ厚', sym: 't', unit: 'mm', def: 180 },
      { key: 'dt', label: '短辺方向筋の dt', sym: 'dt', unit: 'mm', def: 40, note: '長辺方向は +10mm' },
      { key: 'w', label: '床の全荷重（固定＋積載）', sym: 'w', unit: 'kN/m2', def: 8.0, note: '上向きは負' },
      { key: 'p', label: '片持ち版の先端荷重', sym: 'p', unit: 'kN/m', def: 0, show: function (v) { return v.sup === '片持ち版'; } },
      { key: 'term', label: '荷重種別', type: 'sel', def: 'L', options: [{ v: 'L', l: '長期' }, { v: 'S', l: '短期' }] },
      { key: 'kM', label: '応力の割増率', def: 1.0 },
      { key: 'kd', label: '変形増大係数', def: 16, note: '平12建告1459' },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'gam', label: '鉄筋コンクリートの単位体積重量', sym: 'γ', unit: 'kN/m3', def: 24 },
      { key: 'nu', label: '板のポアソン比（差分解）', sym: 'ν', def: 0, show: function (v) { return v.sup !== '片持ち版' && v.sup !== '短辺方向一方向版'; } },
      { h: '設計配筋（単位幅 1m）' },
      { key: 'bxe', label: '短辺端部 径', type: 'bar', def: 'D13' },
      { key: 'sxe', label: '短辺端部 間隔', unit: 'mm', def: 200 },
      { key: 'bxc', label: '短辺中央 径', type: 'bar', def: 'D13' },
      { key: 'sxc', label: '短辺中央 間隔', unit: 'mm', def: 200 },
      { key: 'bye', label: '長辺端部 径', type: 'bar', def: 'D10', show: function (v) { return v.sup !== '片持ち版' && v.sup !== '短辺方向一方向版'; } },
      { key: 'sye', label: '長辺端部 間隔', unit: 'mm', def: 200, show: function (v) { return v.sup !== '片持ち版' && v.sup !== '短辺方向一方向版'; } },
      { key: 'byc', label: '長辺中央 径', type: 'bar', def: 'D10', show: function (v) { return v.sup !== '片持ち版' && v.sup !== '短辺方向一方向版'; } },
      { key: 'syc', label: '長辺中央 間隔', unit: 'mm', def: 200, show: function (v) { return v.sup !== '片持ち版' && v.sup !== '短辺方向一方向版'; } },
      { key: 'grade', label: '鉄筋材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: '径で自動（D16以下 SD295・D19以上 SD345）' }, 'SD295', 'SD345', 'SD390'] }
    ],
    calc: function (v, K) {
      var code = SUP[v.sup];
      if (!code) K.stop('支持条件が不明: ' + v.sup);
      if (code !== 'cant' && code !== 'one' && code.indexOf('R') >= 0) K.stop('自由辺を含む支持条件（' + v.sup + '）は未対応');
      if (v.gam <= 21) K.stop('軽量コンクリート（γ≦21）は未対応');
      if (v.Lx <= 0 || v.t <= 0) K.stop('Lx・t を入力');
      var plate = code !== 'cant' && code !== 'one';
      if (plate) {
        if (!(v.Ly > 0)) K.stop('Ly を入力');
        var lam0 = v.Ly / v.Lx;
        if (lam0 < 1 - 1e-9) K.stop('Ly ≧ Lx で入力');
        if (lam0 > 2 + 1e-9) K.stop('ly/lx > 2.0 は未対応（チャート8 の範囲 1.0〜2.0）');
      }
      var T = v.term, Lx = v.Lx, t = v.t, up = v.w < 0, w0 = Math.abs(v.w), w = w0 * v.kM, pM = v.p * v.kM, Fc = v.Fc;
      if (v.kM !== 1) K.note('曲げ・せん断は荷重を ' + f(v.kM) + ' 倍（w=' + f(w) + ' kN/m2' + (v.sup === '片持ち版' ? '、p=' + f(pM) + ' kN/m' : '') + '）、変位は割増さない');
      var lab = { xe: '短辺端部', xc: '短辺中央', ye: '長辺端部', yc: '長辺中央' };
      var bars = { xe: [v.bxe, v.sxe], xc: [v.bxc, v.sxc], ye: [v.bye, v.sye], yc: [v.byc, v.syc] };

      K.h('材料・剛性');
      var E = K.v('ヤング係数', 'E', rc.Ec(Fc, v.gam - 1), 'N/mm2', '3.35×10⁴×((γ−1)/24)²×(Fc/60)^(1/3)（表5.1）', '3.35e4×(' + f(v.gam - 1) + '/24)²×(' + f(Fc) + '/60)^(1/3)');
      var Dp;
      Dp = E * 1e3 * Math.pow(t / 1000, 3) / 12 / (1 - (plate ? v.nu * v.nu : 0)); // kN·m（= kN·m2/m）
      K.v('板の曲げ剛性（1m 幅）', 'D', Dp, 'kN·m', 'E·t³/(12(1−ν²))', f(E * 1e3) + 'kN/m2×' + f(t / 1000) + '³/12');

      var M = {}, Qmax = 0, dmax = 0;
      if (code === 'cant') {
        K.h('応力（片持ち版、幅 1m）');
        M.xe = K.v('基端の曲げ', 'M', w * Lx * Lx / 2 + pM * Lx, 'kN·m/m', 'w·Lx²/2 + p·Lx', f(w) + '×' + f(Lx) + '²/2+' + f(pM) + '×' + f(Lx), 'M_xe');
        Qmax = K.v('基端のせん断力', 'Q', w * Lx + pM, 'kN/m', 'w·Lx + p', f(w) + '×' + f(Lx) + '+' + f(pM), 'Q');
        dmax = (w0 * Math.pow(Lx, 4) / 8 + v.p * Math.pow(Lx, 3) / 3) / Dp * 1000;
        K.v('先端のたわみ（弾性）', 'δe', dmax, 'mm', 'w·Lx⁴/(8EI) + p·Lx³/(3EI)', '');
      } else if (code === 'one') {
        K.h('応力（短辺方向一方向版、両端固定、幅 1m）');
        M.xe = K.v('端部の曲げ', 'M', w * Lx * Lx / 12, 'kN·m/m', 'w·Lx²/12', f(w) + '×' + f(Lx) + '²/12', 'M_xe');
        M.xc = K.v('中央の曲げ', 'M', w * Lx * Lx / 24, 'kN·m/m', 'w·Lx²/24', f(w) + '×' + f(Lx) + '²/24', 'M_xc');
        Qmax = K.v('端部のせん断力', 'Q', w * Lx / 2, 'kN/m', 'w·Lx/2', f(w) + '×' + f(Lx) + '/2', 'Q');
        dmax = K.v('中央のたわみ（弾性）', 'δe', w0 * Math.pow(Lx, 4) / (384 * Dp) * 1000, 'mm', 'w·Lx⁴/(384EI)', '');
      } else {
        var Ly = v.Ly, lam = Ly / Lx;
        K.h('応力（' + v.sup + '、ly/lx = ' + f(lam) + '）');
        var P = plateFD(Lx, Ly, code, w0, Dp, v.nu), kM = v.kM;
        ['Mx', 'My', 'Mx1', 'My1', 'Qx', 'Qy'].forEach(function (q) { P[q] *= kM; });
        K.note('平板の差分解：短辺 ' + P.Nx + ' 分割 × 長辺 ' + P.Ny + ' 分割、ν = ' + v.nu);
        if (code === 'FFFF') {
          var wx = K.v('短辺方向の分担荷重', 'wx', Math.pow(Ly, 4) / (Math.pow(Lx, 4) + Math.pow(Ly, 4)) * w, 'kN/m2', 'ly⁴/(lx⁴+ly⁴)·w（10.1）', f(Ly) + '⁴/(' + f(Lx) + '⁴+' + f(Ly) + '⁴)×' + f(w));
          M.xe = K.v('短辺 端部', 'Mx1', wx * Lx * Lx / 12, 'kN·m/m', 'wx·lx²/12（10.1）', f(wx) + '×' + f(Lx) + '²/12', 'M_xe');
          M.xc = K.v('短辺 中央', 'Mx2', wx * Lx * Lx / 18, 'kN·m/m', 'wx·lx²/18（10.1）', f(wx) + '×' + f(Lx) + '²/18', 'M_xc');
          M.ye = K.v('長辺 端部', 'My1', w * Lx * Lx / 24, 'kN·m/m', 'w·lx²/24（10.2）', f(w) + '×' + f(Lx) + '²/24', 'M_ye');
          M.yc = K.v('長辺 中央', 'My2', w * Lx * Lx / 36, 'kN·m/m', 'w·lx²/36（10.2）', f(w) + '×' + f(Lx) + '²/36', 'M_yc');
          K.note('曲げは (10.1)(10.2)、せん断力・たわみは差分解');
        } else {
          if (P.Mx1 < 0) M.xe = K.v('短辺 端部（差分解）', 'Mx1', -P.Mx1, 'kN·m/m', '', '', 'M_xe');
          M.xc = K.v('短辺 中央（差分解の最大）', 'Mx2', P.Mx, 'kN·m/m', '', '', 'M_xc');
          if (P.My1 < 0) M.ye = K.v('長辺 端部（差分解）', 'My1', -P.My1, 'kN·m/m', '', '', 'M_ye');
          M.yc = K.v('長辺 中央（差分解の最大）', 'My2', P.My, 'kN·m/m', '', '', 'M_yc');
        }
        Qmax = K.v('最大せん断力（差分解）', 'Q', Math.max(P.Qx, P.Qy), 'kN/m', '−D·∂(∇²w)/∂n', 'Qx=' + f(P.Qx) + '、Qy=' + f(P.Qy), 'Q');
        dmax = K.v('最大たわみ（弾性、差分解）', 'δe', P.wmax * 1000, 'mm', '', '');
      }
      if (up) K.note('上向き荷重：端部は下端引張り、中央は上端引張り');

      K.h('断面算定（RC規準 (13.1)、幅 1m）');
      Object.keys(lab).forEach(function (k) {
        if (M[k] == null) return;
        var bn = bars[k][0], bar = rc.bar(bn);
        if (!bar) K.stop(lab[k] + '：鉄筋径は D10〜D51');
        if (!(bars[k][1] > 0)) K.stop(lab[k] + '：鉄筋間隔を入力');
        var g = v.grade === 'auto' ? rc.autoGrade(bn) : v.grade, ft = rc.ft(g, bn, T);
        var dd = t - v.dt - (k.charAt(0) === 'y' ? 10 : 0);
        var d = K.v(lab[k] + ' 有効せい', 'd', dd, 'mm', k.charAt(0) === 'y' ? 't − dt − 10' : 't − dt', f(t) + '−' + f(v.dt) + (k.charAt(0) === 'y' ? '−10' : ''));
        var j = 7 / 8 * d;
        var req = K.v(lab[k] + ' 必要鉄筋量', 'at', M[k] * 1e6 / (ft * j), 'mm2/m', 'M/(ft·j)', f(M[k]) + 'e6/(' + f(ft) + '×7/8×' + f(d) + ')', 'atreq_' + k);
        var prov = K.v(lab[k] + ' 配筋 ' + bn + '@' + bars[k][1] + '（' + g + '）', 'a', bar.a * 1000 / bars[k][1], 'mm2/m', 'a1·1000/@', f(bar.a) + '×1000/' + f(bars[k][1]), 'at_' + k);
        K.check(lab[k] + ' 曲げ', req, prov, 'mm2/m', { key: 'r_' + k, sym: 'at必要/at' });
      });

      K.h('せん断・たわみ・スラブ厚');
      var dx = t - v.dt, jx = 7 / 8 * dx, fs = rc.fs(Fc, T);
      var tau = K.v('最大せん断応力度', 'τmax', Qmax * 1e3 / (1000 * jx), 'N/mm2', 'Q/(b·j)', f(Qmax) + 'e3/(1000×' + f(jx) + ')', 'tau');
      K.check('せん断', tau, fs, 'N/mm2', { key: 'rQ', sym: 'τ/fs' });
      var dl = K.v('最大変位量', 'δ', dmax * v.kd, 'mm', '変形増大係数×δe', f(v.kd) + '×' + f(dmax), 'delta');
      K.v('変位／短辺', 'δ/Lx', dl / (Lx * 1000), '', '', '1/' + f(Lx * 1000 / dl, 0), 'dratio');
      var tl = K.v('スラブ厚／短辺', 't/Lx', t / (Lx * 1000), '', '', '1/' + f(Lx * 1000 / t, 1), 'tLx');
      var tlim = code === 'cant' ? 1 / 10 : 1 / 30;
      if (tl > tlim) K.note('t/Lx > ' + (code === 'cant' ? '1/10（片持ち）' : '1/30') + ' のため平12建告1459 の確認は不要');
      else K.check('たわみ δ/Lx ≦ 1/250（平12建告1459、t/Lx ≦ ' + (code === 'cant' ? '1/10' : '1/30') + '）', dl / (Lx * 1000), 1 / 250, '', { key: 'rd', sym: '(δ/Lx)/(1/250)' });
      if (code === 'cant') {
        var treq = K.v('必要スラブ厚（片持ち）', 't必要', Math.max(80, Lx * 1000 / 10), 'mm', 'max(80, lx/10)（RC規準 18条 表18.1）', 'max(80, ' + f(Lx * 1000) + '/10)', 'treq');
        K.check('スラブ厚', treq, t, 'mm', { key: 'rt', sym: 't必要/t' });
      } else if (code === 'FFFF') {
        var lm = v.Ly / Lx, wp = K.v('仕上げ＋積載', 'wp', Math.abs(v.w) - v.gam * t / 1000, 'kN/m2', 'w − γ·t', f(Math.abs(v.w)) + '−' + f(v.gam) + '×' + f(t / 1000));
        var tq = 0.02 * (lm - 0.7) / (lm - 0.6) * (1 + wp / 10 + Lx * 1000 / 10000) * Lx * 1000;
        var treq2 = K.v('必要スラブ厚（周辺固定）', 't必要', Math.max(80, tq), 'mm', 'max(80, 0.02·(λ−0.7)/(λ−0.6)·(1 + wp/10 + lx/10000)·lx)（RC規準 18条 表18.1）',
          '0.02×(' + f(lm) + '−0.7)/(' + f(lm) + '−0.6)×(1+' + f(wp) + '/10+' + f(Lx * 1000) + '/10000)×' + f(Lx * 1000), 'treq');
        K.check('スラブ厚', treq2, t, 'mm', { key: 'rt', sym: 't必要/t' });
      }
    },
    excel: [{
      id: 'w9d8a20e4', label: 'スラブの設計.xlsx', sheet: '算定表',
      // 算定表の 1 列目（F〜K）を使う。配筋は「スラブ」シートの S20 行（10 行）に入れる
      set: function (v) {
        var cant = v.sup === '片持ち版';
        var o = {
          "'スラブ'!D10": v.t, "'スラブ'!E10": v.bxe, "'スラブ'!F10": v.sxe, "'スラブ'!G10": v.bxc, "'スラブ'!H10": v.sxc,
          "'スラブ'!I10": cant ? v.bxc : v.bye, "'スラブ'!J10": cant ? v.sxc : v.sye, "'スラブ'!K10": cant ? v.bxc : v.byc, "'スラブ'!L10": cant ? v.sxc : v.syc,
          I2: 'S20', F3: cant ? 'D' : 'A', I3: cant ? '片持ち' : '四辺固定', F5: v.Lx, I5: cant ? '-' : v.Ly, F9: v.Fc,
          F16: (v.dt - (rc.bar(v.bxe) ? rc.bar(v.bxe).od / 2 : 0)) / 10, H20: v.w, J20: v.w, F23: cant ? v.p : 0
        };
        return o;
      },
      get: [
        { key: 'M_xe', cell: 'F28', label: '短辺 端部 M（片持ちは基端）' },
        { key: 'M_xc', cell: 'F30', label: '短辺 中央 M' },
        { key: 'M_ye', cell: 'I28', label: '長辺 端部 M' },
        { key: 'M_yc', cell: 'I30', label: '長辺 中央 M' },
        { key: 'atreq_xe', cell: 'F33', label: '短辺 端部 必要鉄筋量', scale: 100 },
        { key: 'atreq_xc', cell: 'F41', label: '短辺 中央 必要鉄筋量', scale: 100 },
        { key: 'treq', cell: 'F14', label: '必要スラブ厚', scale: 10 }
      ],
      note: '片持ちは応力 1.33 倍（割増率に 1.33 を入れて比べる）。ft・dt・wp の扱いが違う（照合メモ）'
    }]
  });
  C.rc.plateFD = plateFD;
})();
