/* 木造 木-5 木造接合部の回転剛性（ボルト引張＋木材のめり込みで抵抗する接合部、めり込み理論）
 *   通直集成材を用いたラーメン構造の設計法 p.60 の式（稲山のめり込み理論、E⊥ = E/50）
 *   Cy1 = 1 + 4Z0/(3nYp)·(1 − exp(−3nY1/(2Z0)))、Cy2 = 1 + 4Z0/(3nY0)、Cx2m = 1 + 4Z0/(3X0)
 *   a = Yp·Cy1·(Zb·E⊥/(At·Z0·Es) + 1/(X0·Y0·Cy2·Cx2m))、b = 1 + 2Z0·a/3、c = 2Xd
 *   Xp = (−b + √(b² + a·c))/a、Cx1m = 1 + 4Z0/(3Xp)
 *   Ke = Xp²·Yp·Cy1·E⊥/(2Z0)·(Xd·Cx1m − Xp/3)
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;

  C.register({
    id: 'w_rot', group: '木造', no: '木-5', title: '木造接合部の回転剛性',
    ref: '通直集成材を用いたラーメン構造の設計法 p.60（めり込み理論）',
    figure: function (v) {
      var G = CHART.fig, T = G.T, L = G.L, R = G.R, ok = function (x, d) { x = +x; return x > 0 ? x : d; };
      var Xd = ok(v.Xd, 180), Z0 = ok(v.Z0, 120), X0 = ok(v.X0, 50), Y1 = ok(v.Y1, 45), Yp = ok(v.Yp, 60), Zb = ok(v.Zb, 240);
      var H = Xd + Y1 + 20, k = Math.min(190 / H, 1.1), x0 = 80, y0 = 30, w = Z0 * k, h = H * k, s = '';
      s += R(x0, y0, w, h, { fill: '#e8d9c0', w: 1.4 });
      s += L(x0 - 12, y0 + h, x0 + w + 12, y0 + h, { w: 2.4 });
      s += T(x0 + w + 16, y0 + h + 4, '圧縮縁（めり込み）', { a: 'start', size: 10 });
      var yb = y0 + h - Xd * k;
      s += L(x0 - 20, yb, x0 + w + 20, yb, { w: 3 });
      s += R(x0 - 8, yb - X0 * k / 2, 6, X0 * k, { fill: '#1f2a33' }) + R(x0 + w + 2, yb - X0 * k / 2, 6, X0 * k, { fill: '#1f2a33' });
      s += T(x0 + w + 24, yb + 4, '引張ボルト（座金 ' + X0 + '）', { a: 'start', size: 10 });
      s += G.dimV(x0 - 34, yb, y0 + h, 'Xd = ' + Xd);
      s += G.dimH(x0, x0 + w, y0 - 8, 'Z0 = ' + Z0);
      s += T(x0 + w / 2, y0 + h / 2 + 30, 'Yp = ' + Yp + '、Y1 = ' + Y1, { size: 10, c: '#5d6b77' });
      s += T(x0 + w / 2, y0 + h + 22, 'ボルトの有効長 Zb = ' + Zb + ' mm', { size: 10.5 });
      return [{ title: '接合部の概略（めり込み＋ボルト引張）', svg: G.svg(x0 + w + 170, h + 60, s) }];
    },
    inputs: [{ h: '材料' },
      { key: 'E', label: '木材の繊維方向ヤング係数', sym: 'E', unit: 'N/mm2', def: 11768 },
      { key: 'r90', label: '繊維直交ヤング係数の比 E/E⊥', unit: '', def: 50 },
      { key: 'Es', label: 'ボルトのヤング係数', sym: 'Es', unit: 'N/mm2', def: 205940 },
      { key: 'n', label: 'めり込みの余長の係数（針葉樹 5〜7、べいまつ 7、すぎ 5）', sym: 'n', unit: '', def: 7 },
      { h: '寸法' },
      { key: 'Z0', label: 'めり込みを受ける材の厚さ', sym: 'Z0', unit: 'mm', def: 120 },
      { key: 'Yp', label: 'めり込み面の幅', sym: 'Yp', unit: 'mm', def: 60 },
      { key: 'Y1', label: 'めり込み面の余長', sym: 'Y1', unit: 'mm', def: 45 },
      { key: 'Xd', label: '圧縮縁から引張ボルトまで', sym: 'Xd', unit: 'mm', def: 180 },
      { key: 'X0', label: '座金の寸法（材軸直交）', sym: 'X0', unit: 'mm', def: 50 },
      { key: 'Y0', label: '座金の寸法（幅方向）', sym: 'Y0', unit: 'mm', def: 50 },
      { key: 'Zb', label: 'ボルトの有効長さ', sym: 'Zb', unit: 'mm', def: 240 },
      { key: 'At', label: 'ボルトの有効断面積', sym: 'At', unit: 'mm2', def: 200 }
    ],
    calc: function (v, K) {
      ['E', 'r90', 'Es', 'n', 'Z0', 'Yp', 'Xd', 'X0', 'Y0', 'Zb', 'At'].forEach(function (k) { if (!(v[k] > 0)) K.stop('「' + k + '」を正の値で入れてください'); });
      if (v.Y1 < 0) K.stop('余長は 0 以上');
      var Z0 = v.Z0, n = v.n, Yp = v.Yp;
      K.h('材料');
      var E2 = K.v('繊維直交方向のヤング係数', 'E⊥', v.E / v.r90, 'N/mm2', 'E/' + f(v.r90), f(v.E) + '/' + f(v.r90), 'E2');

      K.h('めり込みの係数');
      var Cy1 = K.v('めり込み面の余長の係数', 'Cy1', 1 + 4 * Z0 / (3 * n * Yp) * (1 - Math.exp(-3 * n * v.Y1 / (2 * Z0))), '', '1 + 4Z0/(3nYp)·(1 − exp(−3nY1/(2Z0)))', '', 'Cy1');
      var Cy2 = K.v('座金の係数（幅方向）', 'Cy2', 1 + 4 * Z0 / (3 * n * v.Y0), '', '1 + 4Z0/(3nY0)', '1 + 4×' + f(Z0) + '/(3×' + f(n) + '×' + f(v.Y0) + ')', 'Cy2');
      var Cx2 = K.v('座金の係数（材軸直交）', 'Cx2m', 1 + 4 * Z0 / (3 * v.X0), '', '1 + 4Z0/(3X0)', '1 + 4×' + f(Z0) + '/(3×' + f(v.X0) + ')', 'Cx2m');

      K.h('中立軸');
      var a = K.v('', 'a', Yp * Cy1 * (v.Zb * E2 / (v.At * Z0 * v.Es) + 1 / (v.X0 * v.Y0 * Cy2 * Cx2)), '1/mm', 'Yp·Cy1·(Zb·E⊥/(At·Z0·Es) + 1/(X0·Y0·Cy2·Cx2m))', '', 'a');
      var b = K.v('', 'b', 1 + 2 * Z0 * a / 3, '', '1 + 2Z0·a/3', '', 'b');
      var c = K.v('', 'c', 2 * v.Xd, 'mm', '2Xd', '2×' + f(v.Xd), 'c');
      var Xp = K.v('圧縮縁から中立軸まで', 'Xp', (-b + Math.sqrt(b * b + a * c)) / a, 'mm', '(−b + √(b² + a·c))/a', '', 'Xp');
      if (!(Xp > 0 && Xp < v.Xd)) K.stop('中立軸がボルト位置の外にあります');
      var Cx1 = K.v('めり込み面の係数', 'Cx1m', 1 + 4 * Z0 / (3 * Xp), '', '1 + 4Z0/(3Xp)', '1 + 4×' + f(Z0) + '/(3×' + f(Xp) + ')', 'Cx1m');

      K.h('回転剛性');
      var Ke = Xp * Xp * Yp * Cy1 * E2 / (2 * Z0) * (v.Xd * Cx1 - Xp / 3);
      K.v('回転剛性', 'Ke', Ke / 1e6, 'kN·m/rad', 'Xp²·Yp·Cy1·E⊥/(2Z0)·(Xd·Cx1m − Xp/3)', f(Xp) + '²×' + f(Yp) + '×' + f(Cy1) + '×' + f(E2) + '/(2×' + f(Z0) + ')×(' + f(v.Xd) + '×' + f(Cx1) + ' − ' + f(Xp) + '/3)', 'Ke');
    },
    excel: [{
      id: 'w1d5bdc43', label: '木造接合部回転剛性.xls（回転剛性 J2）', sheet: '回転剛性',
      set: function (v) {
        var g = 0.0980665; // N/mm2 → kg/cm2 は ÷0.0980665
        return { C12: v.E / g, D12: v.E / v.r90 / g, E12: v.Es / g, F12: v.n, G12: v.Z0 / 10, H12: v.Zb / 10, I12: v.Xd / 10, J12: v.X0 / 10, K12: v.Yp / 10, L12: v.Y1 / 10, M12: v.Y0 / 10, N12: v.At / 100 };
      },
      get: [
        { key: 'Cy1', cell: 'C23', label: 'Cy1' },
        { key: 'Xp', cell: 'K23', label: '中立軸 Xp', scale: 10 },
        { key: 'Ke', cell: 'N23', label: '回転剛性 Ke' }
      ],
      note: 'エクセルは kgf・cm 系で、t·m → kN·m を ×10 としている（正しくは ×9.807）ため Ke が 2.0% 大きい。'
    }]
  });
})();
