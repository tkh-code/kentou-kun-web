/* 木造 水平構面の詳細計算（根太なし直張り床）
 *   グレー本 2025年版 3.5(2)：ΔQa = min{Py, P150, 0.2√(2μ−1)·Pu}（3.5.1）〜（3.5.9）、上限 13.72kN/m
 *   釘配列諸定数：同 3.2（3.2.1）〜（3.2.7）。釘は 受け材の位置 Y × 釘の位置 X の格子（＋追加の釘）
 *   面材釘の数値：同 表3.3.1（α=0.95 を含む）。低減係数は必要なときだけ入力
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  // 表3.3.1 [k kN/mm, δv mm, δu mm, ΔPv kN, GB kN/mm2, t mm]
  var NAIL = {
    '合板12mm＋N50': [0.430, 2.1, 17.1, 0.91, 0.40, 12], '合板12mm＋N65': [0.605, 2.1, 17.0, 1.29, 0.40, 12],
    '合板12mm＋CN50': [0.467, 2.0, 17.1, 0.94, 0.40, 12], '合板12mm＋CN65': [0.483, 2.3, 17.0, 1.13, 0.40, 12],
    '合板24mm＋N75': [0.651, 2.5, 17.1, 1.62, 0.40, 24], '合板24mm＋CN65': [0.878, 1.5, 13.2, 1.31, 0.40, 24],
    '合板24mm＋CN75': [1.013, 1.8, 21.4, 1.85, 0.40, 24], 'MDF9mm＋CN50': [0.636, 1.5, 17.1, 0.93, 0.75, 9],
    'パーティクルボード9mm＋CN50': [0.732, 1.2, 15.6, 0.85, 1.00, 9]
  };
  function nums(s) { return String(s || '').split(/[,，、\s;]+/).filter(function (x) { return x !== ''; }).map(Number); }
  function pts(s) {
    return String(s || '').split(/[\n;]/).map(function (x) { return x.trim(); }).filter(function (x) { return x; })
      .map(function (x) { var p = x.split(/[,，、\s]+/).map(Number); return { x: p[0], y: p[1] }; });
  }
  function nailsOf(v) {
    var ys = nums(v.ys), xs = nums(v.xs), ns = [];
    ys.forEach(function (y) { xs.forEach(function (x) { ns.push({ x: x, y: y }); }); });
    return ns.concat(pts(v.extra));
  }
  // 釘配列諸定数（グレー本 3.2）
  function nailConst(v) {
    var ns = nailsOf(v), N = ns.length, Aw = v.W * v.Lp;
    var x0 = 0, y0 = 0; ns.forEach(function (p) { x0 += p.x; y0 += p.y; }); x0 /= N; y0 /= N;
    var Ix = 0, Iy = 0, dy = 0, dx = 0;
    ns.forEach(function (p) { Ix += Math.pow(p.y - y0, 2); Iy += Math.pow(p.x - x0, 2); dy = Math.max(dy, Math.abs(p.y - y0)); dx = Math.max(dx, Math.abs(p.x - x0)); });
    var Ixy = Ix * Iy / (Ix + Iy) / Aw, Zx = Ix / dy, Zy = Iy / dx, Zxy = 1 / (Aw * Math.sqrt(1 / (Zx * Zx) + 1 / (Zy * Zy)));
    var ax = Iy / (Ix + Iy), zp = 0;
    ns.forEach(function (p) { zp += Math.sqrt(Math.pow((p.y - y0) * ax, 2) + Math.pow((p.x - x0) * (1 - ax), 2)); });
    var Zpxy = zp / Aw, Cxy0 = Zpxy / Zxy;
    return { ns: ns, N: N, Aw: Aw, x0: x0, y0: y0, Ix: Ix, Iy: Iy, dx: dx, dy: dy, Ixy: Ixy, Zx: Zx, Zy: Zy, Zxy: Zxy, ax: ax, Zpxy: Zpxy, Cxy0: Cxy0, Cxy: Math.max(1, Cxy0) };
  }
  function prop(v) { return v.nail === '任意' ? [v.k, v.dv, v.du, v.dP, v.GB, v.t] : NAIL[v.nail]; }

  CHART.register({
    id: 'w_diaph', group: '木造', no: '木-24', title: '水平構面の詳細計算（根太なし）',
    ref: 'グレー本 2025年版 3.2・3.5(2)・表3.3.1',
    figure: function (v) {
      var G = CHART.fig, T = G.T, L = G.L, R = G.R, C = G.C;
      var W = +v.W > 0 ? +v.W : 910, Lp = +v.Lp > 0 ? +v.Lp : 1820;
      var num = function (s) { return String(s || '').split(/[,，、\s]+/).map(Number).filter(isFinite); };
      var ys = num(v.ys), xs = num(v.xs);
      var ex = String(v.extra || '').split(/[;\n]/).map(function (t) { return num(t); }).filter(function (p) { return p.length >= 2; });
      var k = Math.min(150 / W, 260 / Lp), w = W * k, h = Lp * k, x0 = 60, y0 = 24, s = '';
      s += R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 });
      ys.forEach(function (y) { s += L(x0, y0 + y * k, x0 + w, y0 + y * k, { w: 0.6, c: '#5d6b77', dash: '4 2' }); });
      ys.forEach(function (y) { xs.forEach(function (x) { s += C(x0 + x * k, y0 + y * k, 1.8, { fill: '#1f2a33', w: 0 }); }); });
      ex.forEach(function (p) { s += C(x0 + p[0] * k, y0 + p[1] * k, 2.6, { fill: '#c62828', w: 0 }); });
      s += G.dimH(x0, x0 + w, y0 + h + 22, '幅 W = ' + W + ' mm') + G.dimV(x0 - 16, y0, y0 + h, '長さ L = ' + Lp + ' mm');
      s += T(x0 + w + 10, y0 + 14, v.nail || '', { a: 'start', size: 10.5 });
      s += T(x0 + w + 10, y0 + 30, '釘列 ' + ys.length + ' 本 × 各 ' + xs.length + ' 本', { a: 'start', size: 10.5 });
      s += T(x0 + w + 10, y0 + 46, '破線：受け材（釘列）', { a: 'start', size: 10, c: '#5d6b77' });
      if (ex.length) s += T(x0 + w + 10, y0 + 62, '赤点：追加の釘', { a: 'start', size: 10, c: '#c62828' });
      return [{ title: '面材 1 枚の釘配列', svg: G.svg(x0 + w + 150, h + 60, s) }];
    },
    inputs: [
      { h: '面材と釘' },
      { key: 'nail', label: '面材と釘', type: 'sel', options: Object.keys(NAIL).concat(['任意']), def: '合板24mm＋N75' },
      { key: 'k', label: '釘のすべり剛性', sym: 'k', unit: 'kN/mm', def: 0.651, show: function (v) { return v.nail === '任意'; } },
      { key: 'dv', label: '降伏変位', sym: 'δv', unit: 'mm', def: 2.5, show: function (v) { return v.nail === '任意'; } },
      { key: 'du', label: '終局変位', sym: 'δu', unit: 'mm', def: 17.1, show: function (v) { return v.nail === '任意'; } },
      { key: 'dP', label: '釘 1 本の降伏耐力', sym: 'ΔPv', unit: 'kN', def: 1.62, show: function (v) { return v.nail === '任意'; } },
      { key: 'GB', label: '面材のせん断弾性係数', sym: 'GB', unit: 'kN/mm2', def: 0.40, show: function (v) { return v.nail === '任意'; } },
      { key: 't', label: '面材の厚さ', sym: 't', unit: 'mm', def: 24, show: function (v) { return v.nail === '任意'; } },
      { key: 'alpha', label: '低減係数', sym: 'α', def: 1.0, note: '表3.3.1 は α=0.95 を含む' },
      { h: '釘配列（面材 1 枚）' },
      { key: 'W', label: '面材の幅（X）', unit: 'mm', def: 910 },
      { key: 'Lp', label: '面材の長さ（Y）', unit: 'mm', def: 1820 },
      { key: 'ys', label: '受け材（釘列）の位置 Y', unit: 'mm', type: 'text', def: '0, 227.5, 455, 682.5, 910, 1137.5, 1365, 1592.5, 1820' },
      { key: 'xs', label: '各釘列の釘の位置 X', unit: 'mm', type: 'text', def: '5, 155, 305, 455, 605, 755, 905' },
      { key: 'extra', label: '追加の釘 x,y（; 区切り）', unit: 'mm', type: 'text', def: '' }
    ],
    calc: function (v, K) {
      if (!(v.W > 0 && v.Lp > 0)) K.stop('面材の寸法が未入力');
      var ys = nums(v.ys), xs = nums(v.xs);
      if (ys.some(isNaN) || xs.some(isNaN) || pts(v.extra).some(function (p) { return !isFinite(p.x) || !isFinite(p.y); })) K.stop('釘の位置に数値でない値がある');
      var bad = nailsOf(v).filter(function (p) { return p.x < 0 || p.x > v.W || p.y < 0 || p.y > v.Lp; });
      if (bad.length) K.stop('面材の外にある釘がある（' + bad[0].x + ', ' + bad[0].y + '）');
      var pr = prop(v), k = pr[0], dv = pr[1], du = pr[2], dP = pr[3], GB = pr[4], t = pr[5];
      if (!(k > 0 && dv > 0 && du > dv && dP > 0 && GB > 0 && t > 0)) K.stop('面材釘の数値が不正');
      var c = nailConst(v);
      if (c.N < 3 || !(c.Ix > 0) || !(c.Iy > 0)) K.stop('釘配列が一列だけ（X・Y の両方向に広がりが必要）');

      K.h('釘配列諸定数（グレー本 3.2）');
      K.v('釘の本数', 'n', c.N, '本', '受け材 ' + ys.length + ' 列 × ' + xs.length + ' 本' + (c.N > ys.length * xs.length ? ' ＋ 追加' : ''));
      K.v('面材の面積', 'Aw', c.Aw, 'mm2', 'W·L', f(v.W) + '×' + f(v.Lp));
      K.v('弾性中立軸 X', 'x0', c.x0, 'mm', 'Σxi/n');
      K.v('弾性中立軸 Y', 'y0', c.y0, 'mm', 'Σyj/n');
      K.v('釘配列二次モーメント（X軸まわり）', 'Ix', c.Ix, 'mm2', 'Σ(yj−y0)²（3.2.2a）', '', 'Ix');
      K.v('釘配列二次モーメント（Y軸まわり）', 'Iy', c.Iy, 'mm2', 'Σ(xi−x0)²（3.2.2b）', '', 'Iy');
      var Ixy = K.v('単位面積当たりの釘配列二次モーメント', 'Ixy', c.Ixy, 'mm2/mm2', '(Ix·Iy/(Ix+Iy))/Aw（3.2.1）', '(' + f(c.Ix) + '×' + f(c.Iy) + '/(' + f(c.Ix) + '+' + f(c.Iy) + '))/' + f(c.Aw), 'Ixy');
      K.v('釘配列係数（X軸まわり）', 'Zx', c.Zx, 'mm', 'Ix/(yj−y0)max（3.2.4a）', f(c.Ix) + '/' + f(c.dy));
      K.v('釘配列係数（Y軸まわり）', 'Zy', c.Zy, 'mm', 'Iy/(xi−x0)max（3.2.4b）', f(c.Iy) + '/' + f(c.dx));
      var Zxy = K.v('単位面積当たりの釘配列係数', 'Zxy', c.Zxy, 'mm/mm2', '1/(Aw·√(1/Zx²+1/Zy²))（3.2.3）', '1/(' + f(c.Aw) + '×√(1/' + f(c.Zx) + '²+1/' + f(c.Zy) + '²))', 'Zxy');
      K.v('X方向の変形割合', 'αx', c.ax, '', 'Iy/(Ix+Iy)（3.2.7）', f(c.Iy) + '/(' + f(c.Ix) + '+' + f(c.Iy) + ')');
      K.v('単位面積当たりの塑性釘配列係数', 'ZPxy', c.Zpxy, 'mm/mm2', 'Σ√{((yj−y0)αx)²+((xi−x0)(1−αx))²}/Aw（3.2.6）', '', 'Zpxy');
      var Cxy = K.v('釘配列降伏終局比', 'Cxy', c.Cxy, '', 'ZPxy/Zxy、1.0 未満は 1.0（3.2.5）', f(c.Zpxy) + '/' + f(c.Zxy), 'Cxy');

      K.h('許容せん断耐力（グレー本 3.5(2)）');
      K.txt('面材釘', v.nail === '任意' ? '任意入力' : v.nail + '（表3.3.1）');
      K.note('k=' + f(k) + 'kN/mm、δv=' + f(dv) + 'mm、δu=' + f(du) + 'mm、ΔPv=' + f(dP) + 'kN、GB=' + f(GB) + 'kN/mm2、t=' + f(t) + 'mm');
      var dMy = K.v('単位面積当たりの降伏モーメント', 'ΔMy', Zxy * dP, 'kN·mm/mm2', 'Zxy·ΔPv（3.5.3）', f(Zxy) + '×' + f(dP));
      var Py = K.v('降伏耐力', 'Py', dMy, 'kN/mm', 'ΔMy（3.5.2）', '', 'Py');
      var K0 = K.v('単位面積当たりの回転剛性', 'ΔK0', 1 / (1 / (Ixy * k) + 1 / (GB * t)), 'kN·mm/rad·mm2', '1/(1/(Ixy·k)+1/(GB·t))（3.5.5）', '1/(1/(' + f(Ixy) + '×' + f(k) + ')+1/(' + f(GB) + '×' + f(t) + '))', 'KR');
      var P150 = K.v('1/150rad 時の耐力', 'P150', K0 / 150, 'kN/mm', 'KR/150（3.5.6）', f(K0) + '/150', 'P150');
      var Pu = K.v('終局耐力', 'Pu', Cxy * dMy, 'kN/mm', 'Cxy·ΔMy（3.5.7・3.5.8）', f(Cxy) + '×' + f(dMy), 'Pu');
      var mu = K.v('塑性率', 'μ', (du * GB * t + dv * Ixy * k) / (dv * (GB * t + Ixy * k)), '', '(δu·GB·t + δv·Ixy·k)/(δv·(GB·t + Ixy·k))（3.5.9）',
        '(' + f(du) + '×' + f(GB) + '×' + f(t) + '+' + f(dv) + '×' + f(Ixy) + '×' + f(k) + ')/(' + f(dv) + '×(' + f(GB) + '×' + f(t) + '+' + f(Ixy) + '×' + f(k) + '))', 'mu');
      var Pd = K.v('0.2√(2μ−1)·Pu', '', 0.2 * Math.sqrt(2 * mu - 1) * Pu, 'kN/mm', '', '0.2×√(2×' + f(mu) + '−1)×' + f(Pu), 'Pdu');
      var m = Math.min(Py, P150, Pd);
      var Q0 = K.v('許容せん断耐力', 'ΔQa', m * v.alpha * 1000, 'kN/m', 'min{Py, P150, 0.2√(2μ−1)Pu}·α（3.5.1）', 'min(' + f(Py) + ', ' + f(P150) + ', ' + f(Pd) + ')×' + f(v.alpha) + '×1000');
      var Qa = K.v('許容せん断耐力（上限 13.72kN/m）', 'ΔQa', Math.min(Q0, 13.72), 'kN/m', 'min(ΔQa, 13.72)', '', 'Qa');
      K.v('床倍率', '', Qa / 1.96, '', 'ΔQa/1.96', f(Qa) + '/1.96', 'mult');
    },
    excel: [{
      id: 'w77f94afa', label: '水平構面詳細計算(根太なし).xlsx', sheet: 'Sheet1',
      set: function (v) {
        var c = nailConst(v), pr = prop(v), s = {}, ys = nums(v.ys), xs = nums(v.xs), r;
        // 右側の釘配列計算（格子だけ。cm）
        for (r = 16; r <= 28; r++) { s['R' + r] = null; s['T' + r] = null; }
        for (r = 32; r <= 44; r++) { s['R' + r] = null; s['T' + r] = null; }
        for (r = 55; r <= 117; r++) { s['R' + r] = null; s['S' + r] = null; }
        ys.slice(0, 13).forEach(function (y, i) { s['R' + (16 + i)] = y / 10; s['T' + (16 + i)] = xs.length; });
        xs.slice(0, 13).forEach(function (x, i) { s['R' + (32 + i)] = x / 10; s['T' + (32 + i)] = ys.length; });
        c.ns.slice(0, 63).forEach(function (p, i) { s['R' + (55 + i)] = p.y / 10; s['S' + (55 + i)] = p.x / 10; });
        s.R47 = c.Aw / 100;
        // 左側の計算はチャートの釘配列諸定数で（cm 単位）
        s.J10 = c.Ixy; s.L10 = c.Zxy * 10; s.N10 = c.Cxy;
        s.J12 = pr[0] * 10; s.L12 = pr[1] / 10; s.N12 = pr[2] / 10; s.P12 = pr[3]; s.K20 = pr[4] * 100; s.J22 = pr[5] / 10; s.E45 = v.alpha;
        return s;
      },
      get: [
        { key: 'Ixy', cell: 'R48', label: 'Ixy（エクセルの釘配列計算）' },
        { key: 'Zxy', cell: 'R51', label: 'Zxy（エクセルの釘配列計算）', scale: 0.1 },
        { key: 'Cxy', cell: 'AC52', label: 'Cxy（エクセルは旧版の式）' },
        { key: 'Py', cell: 'I6', label: 'Py', scale: 0.1 },
        { key: 'P150', cell: 'H16', label: 'P150', scale: 0.1 },
        { key: 'mu', cell: 'H32', label: '塑性率 μ' },
        { key: 'Qa', cell: 'G46', label: 'ΔQa' }
      ],
      note: '釘配列は各 13 列・63 本まで。Cxy はエクセルが旧版グレー本の式（1.285・0.941・Yerr）。左側はチャートの Ixy・Zxy・Cxy と表3.3.1 の値を入れて比較。'
    }]
  });
})();
