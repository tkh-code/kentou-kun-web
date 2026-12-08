/* H鋼親杭横矢板土留め（自立式）
 *   道路土工 仮設構造物工指針 2-12 自立式土留めの設計（Chang の方法）
 *   主働土圧 pa = Ka(Σγh + q) − 2c√Ka、Ka = tan²(45° − φ/2)。掘削底面より上の土圧を親杭間隔の幅で受ける
 *   kH = η·kH0·(BH/0.3)^(−3/4)、kH0 = α·E0/0.3、E0 = 2800N、η = B0/Bf ≦ 4、BH = 10m
 *   β = (kH·Bf/(4EI))^(1/4)、根入れ ≧ 2.5/β、Mmax = P/(2β)·√((1+2βh0)² + 1)·exp(−tan⁻¹(1/(1+2βh0)))
 *   変位 δ = δ1 + δ2 + δ3（掘削底面の変位・回転と、掘削底面より上の片持ちのたわみ）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rad = Math.PI / 180;
  var KIND = { '砂': '砂質土', '粘': '粘性土', '礫': '礫質土' };

  // 「種類（砂・粘・礫）, 下端深度 m, N, γ kN/m3, c kN/m2, φ 度」を ; で区切る
  function parse(s, K) {
    var top = 0;
    var L = String(s || '').split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t, i) {
      var a = t.split(/[,、]+/).map(function (x) { return x.trim(); });
      var k = KIND[a[0].charAt(0)];
      var n = a.slice(1).map(Number);
      if (!k || n.length < 5 || n.some(function (x) { return !isFinite(x); })) K.stop('地層の ' + (i + 1) + ' 件目が読めない：' + t);
      if (!(n[0] > top)) K.stop('地層の下端深度は増える順に（' + (i + 1) + ' 件目）');
      var o = { kind: k, z0: top, z1: n[0], N: n[1], g: n[2], c: n[3], phi: n[4] };
      top = n[0]; return o;
    });
    if (!L.length) K.stop('地層を入力');
    return L;
  }

  C.register({
    id: 'f_soldier', group: '基礎', no: '基-7', title: 'H鋼親杭横矢板土留め（自立式）',
    ref: '道路土工 仮設構造物工指針 2-9・2-12（自立式土留め）',
    figure: function (v, K) {
      var G = CHART.fig, H = +v.H || 0, Lr = +v.L || 0, s = '', out = [];
      if (!(H > 0 && Lr > 0)) return [{ title: '土留め', svg: G.svg(200, 40, G.T(100, 24, '掘削深さ・根入れを入力')) }];
      var tot = H + Lr, k = 200 / tot, xp = 110, y0 = 48, xe = 330, i;
      var lay = String(v.layers || '').split(';').map(function (x) { return x.trim().split(/[,，、\s]+/); }).filter(function (a) { return a.length >= 2 && +a[1] > 0; });
      var z0 = 0;
      lay.forEach(function (a, j) {
        var z1 = Math.min(+a[1], tot), hh = (z1 - z0) * k; if (hh <= 0) return;
        s += G.R(xp, y0 + z0 * k, xe - xp, hh, { fill: j % 2 ? '#efe7d6' : '#f6f1e6', w: 0.5 }) + G.T(xe - 6, y0 + z0 * k + Math.min(13, hh - 2), a[0] + (a[2] ? ' N=' + a[2] : ''), { a: 'end', size: 10, c: '#5d6b77' });
        z0 = z1;
      });
      s += G.R(30, y0 + H * k, xp - 30, Lr * k, { fill: '#f6f1e6', w: 0.5 });
      s += G.L(30, y0 + H * k, xp, y0 + H * k, { w: 1.4 }) + G.L(xp, y0, xe, y0, { w: 1.4 });
      s += G.T(32, y0 + H * k - 5, '掘削底面', { a: 'start', size: 10, c: '#5d6b77' });
      s += G.R(xp - 5, y0 - 12, 10, tot * k + 12, { fill: '#cfd6dc', w: 1.2 });
      for (i = 0; i < 6; i++) { var xx = xp + 14 + (xe - xp - 28) * i / 5; s += G.L(xx, y0 - 26, xx, y0 - 3, { w: 1 }) + G.P('M' + (xx - 3) + ' ' + (y0 - 8) + 'L' + xx + ' ' + (y0 - 2) + 'L' + (xx + 3) + ' ' + (y0 - 8) + 'Z', { fill: '#1f2a33', w: 0.5 }); }
      s += G.L(xp + 14, y0 - 26, xe - 14, y0 - 26, { w: 1 }) + G.T(xp + 18, y0 - 31, 'q = ' + v.q + ' kN/m2', { a: 'start', size: 10.5 });
      s += G.dimV(xp - 22, y0, y0 + H * k, 'H = ' + H + ' m') + G.dimV(xp - 22, y0 + H * k, y0 + tot * k, 'L = ' + Lr + ' m');
      s += G.T(xp - 28, y0 + tot * k + 16, '親杭 @' + v.B0 + ' m', { a: 'end', size: 10.5 });
      out.push({ title: '自立式土留め（断面）', svg: G.svg(xe + 20, y0 + tot * k + 26, s) });
      out.push(G.steelSec(v.sec, '親杭の断面'));
      return out;
    },
    inputs: [
      { h: '形状' },
      { key: 'H', label: '掘削深さ', sym: 'H', unit: 'm', def: 3.8 },
      { key: 'L', label: '根入れ長（掘削底面から）', sym: 'L', unit: 'm', def: 6.2 },
      { key: 'B0', label: '親杭の間隔', sym: 'B0', unit: 'm', def: 1.5 },
      { key: 'sec', label: '親杭', type: 'sec', kinds: ['H'], def: 'H-300x300x10x15' },
      { key: 'E', label: '鋼材のヤング係数', sym: 'E', unit: 'N/mm2', def: 200000 },
      { key: 'fb', label: '許容曲げ応力度', sym: 'σa', unit: 'N/mm2', def: 270 },
      { key: 'fsa', label: '許容せん断応力度', sym: 'τa', unit: 'N/mm2', def: 120 },
      { h: '地盤・荷重' },
      { key: 'layers', label: '地層（種類, 下端深度 m, N, γ kN/m3, c kN/m2, φ 度）', type: 'text', def: '砂, 6, 6, 17, 0, 24; 礫, 10, 6, 17, 0, 24', note: '1 件ずつ ; で区切る。種類は 砂・粘・礫' },
      { key: 'q', label: '上載荷重', sym: 'q', unit: 'kN/m2', def: 10 },
      { key: 'hw', label: '地下水位（地表から）', unit: 'm', def: 99, note: '掘削底面より深いときだけ計算できる' },
      { key: 'alpha', label: 'E0 の係数', sym: 'α', def: 1, note: 'E0 = 2800N（表 2-9-9）' },
      { h: '土留め板' },
      { key: 't', label: '板厚', sym: 't', unit: 'mm', def: 60 },
      { key: 'sa', label: '許容曲げ応力度', sym: 'σa', unit: 'N/mm2', def: 13.5 },
      { key: 'ta', label: '許容せん断応力度', sym: 'τa', unit: 'N/mm2', def: 1.05 },
      { h: '変位' },
      { key: 'dlim', label: '許容変位（掘削深さに対する %）', unit: '%', def: 3 }
    ],
    calc: function (v, K) {
      var H = v.H, Lr = v.L, B0 = v.B0;
      if (!(H > 0 && Lr > 0 && B0 > 0)) K.stop('H・L・B0 を入力');
      var s = C.steel && C.steel.get(v.sec);
      if (!s || s.kind !== 'H') K.stop('親杭は H 形鋼で入力（例 H-300x300x10x15）');
      if (v.hw < H) K.stop('地下水位が掘削底面より上（水圧）は未対応');
      var lay = parse(v.layers, K);
      if (lay[lay.length - 1].z1 < H + Lr - 1e-9) K.stop('地層が杭先端（' + f(H + Lr) + ' m）まで届かない');
      var Bf = s.B / 1000, EI = v.E * 1e3 * s.Ix * 1e-12; // kN·m2

      K.h('主働土圧（地表面〜掘削底面、Ka = tan²(45° − φ/2)）');
      var sv = v.q, P = 0, Mb = 0, pmax = 0;
      lay.forEach(function (l) {
        if (l.z0 >= H) return;
        var z1 = Math.min(l.z1, H), h = z1 - l.z0;
        var Ka = Math.pow(Math.tan((45 - l.phi / 2) * rad), 2);
        var s0 = sv, s1 = sv + l.g * h;
        var pa = function (sg, gh) {
          var p = Ka * sg - 2 * l.c * Math.sqrt(Ka);
          if (l.kind === '粘性土') p = Math.max(p, 0.3 * gh);
          return Math.max(p, 0);
        };
        var gh0 = s0 - v.q, gh1 = s1 - v.q;
        var p0 = pa(s0, gh0), p1 = pa(s1, gh1);
        // 粘性土で 2c√Ka による 0 の区間がある場合を考え、層内を細かく積分する
        var n = 50, dz = h / n, Pl = 0, Ml = 0;
        for (var i = 0; i < n; i++) {
          var zm = l.z0 + (i + 0.5) * dz, sg = s0 + l.g * (i + 0.5) * dz;
          var p = pa(sg, sg - v.q);
          Pl += p * dz; Ml += p * dz * (H - zm);
        }
        K.txt(l.kind + ' ' + f(l.z0) + '〜' + f(z1) + ' m', 'N=' + f(l.N) + '、γ=' + f(l.g) + '、c=' + f(l.c) + '、φ=' + f(l.phi) + '°、Ka=' + f(Ka) + '、pa=' + f(p0) + '→' + f(p1) + ' kN/m2');
        P += Pl * B0; Mb += Ml * B0; pmax = Math.max(pmax, p0, p1);
        sv = s1;
      });
      K.v('掘削底面の主働土圧', 'pa', pmax, 'kN/m2', 'Ka(Σγh + q) − 2c√Ka', '', 'pa');
      P = K.v('土圧の合力（親杭 1 本）', 'P', P, 'kN', 'B0·∫pa dz', '', 'P');
      var ho = K.v('合力の高さ（掘削底面から）', 'h0', Mb / P, 'm', 'ΣM/P', f(Mb) + '/' + f(P), 'h0');

      K.h('水平方向地盤反力係数（掘削底面〜1/β の平均）');
      var eta = K.v('親杭の補正係数', 'η', Math.min(B0 / Bf, 4), '', 'B0/Bf ≦ 4', f(B0) + '/' + f(Bf));
      var red = Math.pow(10 / 0.3, -0.75);
      function kHat(l) { return eta * v.alpha * 2800 * l.N / 0.3 * red; }
      var beta = 0, kH = kHat(lay.filter(function (l) { return l.z1 > H; })[0]);
      for (var it = 0; it < 50; it++) {
        beta = Math.pow(kH * Bf / (4 * EI), 0.25);
        var zb = H + 1 / beta, sk = 0, sh = 0;
        lay.forEach(function (l) { var h = Math.min(l.z1, zb) - Math.max(l.z0, H); if (h > 0) { sk += kHat(l) * h; sh += h; } });
        var k2 = sk / sh; if (Math.abs(k2 - kH) < 1e-6 * kH) { kH = k2; break; } kH = k2;
      }
      K.v('kH（掘削底面から 1/β まで）', 'kH', kH, 'kN/m3', 'η·α·E0/0.3·(BH/0.3)^(−3/4)、E0 = 2800N、BH = 10m', f(eta) + '×' + f(v.alpha) + '×2800N/0.3×' + f(red), 'kH');
      beta = K.v('β', 'β', Math.pow(kH * Bf / (4 * EI), 0.25), '1/m', '(kH·Bf/(4EI))^(1/4)', '(' + f(kH) + '×' + f(Bf) + '/(4×' + f(EI) + '))^(1/4)', 'beta');

      K.h('根入れ長');
      var L25 = K.v('必要根入れ長', '2.5/β', 2.5 / beta, 'm', '2.5/β', '2.5/' + f(beta), 'Lreq');
      K.check('根入れ長 2.5/β', L25, Lr, 'm', { key: 'rL', sym: '(2.5/β)/L' });
      K.judge('根入れ長 ≧ 掘削深さ（2-12-1（1））', Lr >= H - 1e-9, 'L=' + f(Lr) + '、H=' + f(H));

      K.h('親杭の断面');
      var u = 1 + 2 * beta * ho;
      var M = K.v('最大曲げモーメント', 'Mmax', P / (2 * beta) * Math.sqrt(u * u + 1) * Math.exp(-Math.atan(1 / u)), 'kN·m', 'P/(2β)·√((1+2βh0)² + 1)·exp(−tan⁻¹(1/(1+2βh0)))',
        f(P) + '/(2×' + f(beta) + ')×√(' + f(u) + '²+1)×exp(−tan⁻¹(1/' + f(u) + '))', 'M');
      var sg = K.v('曲げ応力度（' + s.name + '、Zx=' + f(s.Zx / 1e3) + 'cm3）', 'σ', M * 1e6 / s.Zx, 'N/mm2', 'M/Zx', f(M) + '×10⁶/' + f(s.Zx), 'sigma');
      K.check('親杭 曲げ', sg, v.fb, 'N/mm2', { key: 'rM', sym: 'σ/σa' });
      var Aw = s.tw * (s.H - 2 * s.tf);
      var tau = K.v('せん断応力度（掘削底面、Q = P）', 'τ', P * 1e3 / Aw, 'N/mm2', 'P/(tw·(H − 2tf))', f(P) + '×10³/' + f(Aw), 'tau');
      K.check('親杭 せん断', tau, v.fsa, 'N/mm2', { key: 'rQ', sym: 'τ/τa' });

      K.h('頭部の変位');
      var d1 = K.v('掘削底面の変位', 'δ1', (1 + beta * ho) / (2 * EI * Math.pow(beta, 3)) * P * 1000, 'mm', '(1+βh0)·P/(2EIβ³)', '', 'd1');
      var d2 = K.v('掘削底面の回転による変位', 'δ2', (1 + 2 * beta * ho) / (2 * EI * beta * beta) * P * H * 1000, 'mm', '(1+2βh0)·P·H/(2EIβ²)', '', 'd2');
      var p2 = 6 * Mb / (H * H);
      var d3 = K.v('掘削底面より上のたわみ', 'δ3', p2 * Math.pow(H, 4) / (30 * EI) * 1000, 'mm', "p2'·H⁴/(30EI)、p2' = 6ΣM/H² = " + f(p2) + ' kN/m', '', 'd3');
      var dt = K.v('頭部の変位', 'δ', d1 + d2 + d3, 'mm', 'δ1 + δ2 + δ3', f(d1) + '+' + f(d2) + '+' + f(d3), 'delta');
      K.check('頭部の変位', dt, v.dlim / 100 * H * 1000, 'mm', { key: 'rD', sym: 'δ/(' + f(v.dlim) + '%·H)' });

      K.h('土留め板（深さ 1m あたり、掘削底面の土圧）');
      var l2 = K.v('計算スパン', 'l2', B0 - Bf, 'm', 'B0 − Bf', f(B0) + '−' + f(Bf));
      if (!(l2 > 0)) K.stop('親杭の間隔がフランジ幅以下');
      var Mw = K.v('曲げモーメント', 'M', pmax * l2 * l2 / 8, 'kN·m', 'w·l2²/8', f(pmax) + '×' + f(l2) + '²/8');
      var treq = K.v('必要板厚', 't必要', Math.sqrt(6 * Mw * 1e6 / (1000 * v.sa)), 'mm', '√(6M/(b·σa))', '√(6×' + f(Mw * 1e6) + '/(1000×' + f(v.sa) + '))', 'treq');
      K.check('土留め板 曲げ', treq, v.t, 'mm', { key: 'rT', sym: 't必要/t' });
      var Qw = pmax * l2 / 2;
      var tw = K.v('せん断応力度', 'τ', 1.5 * Qw * 1e3 / (1000 * v.t), 'N/mm2', '1.5·Q/(b·t)、Q = w·l2/2 = ' + f(Qw) + ' kN', '1.5×' + f(Qw * 1e3) + '/(1000×' + f(v.t) + ')', 'tauw');
      K.check('土留め板 せん断', tw, v.ta, 'N/mm2', { key: 'rTw', sym: 'τ/τa' });
    },
    excel: [{
      id: 'wdb054866', label: 'H鋼親杭横矢板土留め.xls（初期値の形状）', sheet: '各種計算・結果',
      set: function (v) { return { "'入力設定'!F49": v.q, "'入力設定'!E12": v.B0, "'入力設定'!E8": v.H + 0.2, "'入力設定'!E9": 0.2 }; },
      get: [
        { key: 'pa', cell: "'土圧・水圧'!G134", label: '掘削底面の土圧', unit: 'kN/m2' },
        { key: 'P', cell: "'土圧・水圧'!I134", label: '土圧の合力 P', unit: 'kN' },
        { key: 'kH', cell: 'H52', label: 'kH', unit: 'kN/m3' },
        { key: 'beta', cell: 'G71', label: 'β', unit: '1/m' },
        { key: 'Lreq', cell: 'G67', label: '2.5/β', unit: 'm' },
        { key: 'treq', cell: 'F235', label: '土留め板の必要板厚', unit: 'mm' }
      ],
      note: '地層・土圧の表はマクロが書いた値で、入力を変えても計算し直されない。Mmax・変位は独自関数（GYUSINDAIKEI）で計算できない'
    }]
  });
})();
