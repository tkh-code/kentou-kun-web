/* 長方形スラブの固有振動数（等方性平板の 1 次振動数）
 *   f = (π/2)·√(D/m)·√(Gx⁴/lx⁴ + Gy⁴/ly⁴ + 2(ν·Hx·Hy + (1−ν)·Jx·Jy)/(lx²·ly²))（Warburton の近似式）
 *   四辺単純支持：G = H = J = 1（厳密解と一致）、四辺固定：G = 1.506、H = J = 1.248
 *   仕上げの質量は f' = f·√(m/(m + mf)) で考慮
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var BC = { '四辺単純支持': [1, 1, 1], '四辺固定': [1.506, 1.248, 1.248] };

  C.register({
    id: 'rc_vib', group: 'RC', no: '3-25', title: '長方形スラブの振動数',
    ref: '等方性平板の 1 次固有振動数（四辺単純支持は厳密解、四辺固定は Warburton の近似式）',
    figure: function (v, K) {
      var G = CHART.fig, fix = v.bc === '四辺固定', lx = +v.lx || 4, ly = +v.ly || 6;
      var r = G.slab({ lx: lx, ly: Math.max(ly, lx), t: v.t, edges: fix ? ['fix', 'fix', 'fix', 'fix'] : ['pin', 'pin', 'pin', 'pin'], title: '長方形スラブ（' + (v.bc || '') + '）' });
      if (!fix) r.svg = r.svg.replace('太線：固定', '細線：単純支持');
      return [r];
    },
    inputs: [
      { key: 'bc', label: '支持条件', type: 'sel', def: '四辺単純支持', options: Object.keys(BC) },
      { key: 'lx', label: '短辺スパン', sym: 'lx', unit: 'm', def: 4.5 },
      { key: 'ly', label: '長辺スパン', sym: 'ly', unit: 'm', def: 7.2 },
      { key: 't', label: 'スラブ厚', sym: 't', unit: 'mm', def: 200 },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'gam', label: '鉄筋コンクリートの単位体積重量', sym: 'γ', unit: 'kN/m3', def: 24 },
      { key: 'Ein', label: 'ヤング係数（0 は表5.1 で計算）', sym: 'E', unit: 'N/mm2', def: 0 },
      { key: 'nu', label: 'ポアソン比', sym: 'ν', def: 1 / 6 },
      { key: 'wf', label: '仕上げ等の重量（0 は考慮しない）', unit: 'kN/m2', def: 1.0 },
      { key: 'flim', label: '目標振動数', unit: 'Hz', def: 15 }
    ],
    calc: function (v, K) {
      var lx = v.lx, ly = v.ly, t = v.t / 1000, g = 9.80665;
      if (!(lx > 0 && ly > 0 && t > 0)) K.stop('lx・ly・t を入力');
      if (ly < lx - 1e-9) K.stop('ly ≧ lx で入力');
      var c = BC[v.bc]; if (!c) K.stop('支持条件が不明');
      K.h('板の剛性・質量');
      var E = v.Ein > 0 ? K.v('ヤング係数（入力）', 'E', v.Ein, 'N/mm2', '', '') :
        K.v('ヤング係数', 'E', rc.Ec(v.Fc, v.gam - 1), 'N/mm2', '3.35×10⁴×((γ−1)/24)²×(Fc/60)^(1/3)（表5.1）', '3.35e4×(' + f(v.gam - 1) + '/24)²×(' + f(v.Fc) + '/60)^(1/3)');
      var D = K.v('板の曲げ剛性', 'D', E * 1e6 * t * t * t / (12 * (1 - v.nu * v.nu)), 'N·m', 'E·t³/(12(1−ν²))', f(E) + 'e6×' + f(t) + '³/(12×(1−' + f(v.nu) + '²))');
      var m = K.v('単位面積の質量', 'm', v.gam * 1000 * t / g, 'kg/m2', 'γ·t/g', f(v.gam) + 'e3×' + f(t) + '/' + g);
      K.h('1 次固有振動数（' + v.bc + '）');
      var r = lx / ly;
      var k = K.v('係数', 'k', Math.sqrt(Math.pow(c[0], 4) + Math.pow(c[0], 4) * Math.pow(r, 4) + 2 * r * r * (v.nu * c[1] * c[1] + (1 - v.nu) * c[2] * c[2])), '',
        '√(G⁴ + G⁴(lx/ly)⁴ + 2(lx/ly)²(ν·H² + (1−ν)·J²))、G=' + c[0] + '、H=J=' + c[1], 'lx/ly=' + f(r));
      var f0 = K.v('振動数（スラブのみ）', 'f', Math.PI / 2 / (lx * lx) * k * Math.sqrt(D / m), 'Hz', '(π/2)·k/lx²·√(D/m)', '(π/2)×' + f(k) + '/' + f(lx) + '²×√(' + f(D) + '/' + f(m) + ')', 'f0');
      var fe = f0;
      if (v.wf > 0) {
        var mf = v.wf * 1000 / g;
        fe = K.v('振動数（仕上げの質量を考慮）', "f'", f0 * Math.sqrt(m / (m + mf)), 'Hz', 'f·√(m/(m + mf))', f(f0) + '×√(' + f(m) + '/(' + f(m) + '+' + f(mf) + '))', 'f1');
      }
      if (v.flim > 0) K.check('振動数 ≧ 目標', v.flim, fe, 'Hz', { key: 'rf', sym: '目標/f' });
    },
    excel: [{
      id: 'wb942dddd', label: '長方形スラブの振動数.xlsx', sheet: 'Sheet1',
      set: function (v) {
        return { E2: v.lx * 100, E3: v.ly * 100, E4: v.t / 10, E21: v.wf * 1000, E22: v.gam * v.t };
      },
      get: [{ key: 'f0', cell: 'E18', label: '振動数（スラブのみ）', unit: 'Hz' }, { key: 'f1', cell: 'E25', label: '振動数（仕上げ考慮）', unit: 'Hz' }],
      note: 'エクセルは E＝2.1×10⁵ kgf/cm²（20594 N/mm²）固定、四辺単純支持のみ。ヤング係数に 20594 を入れて比べる'
    }]
  });
})();
