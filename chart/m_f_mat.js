/* 耐圧板の設計（接地圧を受ける床版）
 *   四辺固定：RC規準（2024）10条（10.1）（10.2）、二辺固定（一方向）：両端固定梁
 *   断面：at = M/(ft·j)（13条）、せん断 τ = Q/(b·j) ≦ fs
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var LAB = { xe: '短辺 端部（下端）', xc: '短辺 中央（上端）', ye: '長辺 端部（下端）', yc: '長辺 中央（上端）' };

  C.register({
    id: 'f_mat', group: '基礎', no: '基-3', title: '耐圧板の設計',
    ref: 'RC規準（2024）10条（10.1）（10.2）・13条（13.1）',
    figure: function (v, K) {
      var G = CHART.fig, four = v.sup === 'four', lx = +v.lx || 3, ly = four ? (+v.ly || 6) : (+v.lx || 3) * 1.7;
      var r = G.slab({ lx: lx, ly: Math.max(ly, lx), t: v.t, edges: four ? ['fix', 'fix', 'fix', 'fix'] : ['fix', 'free', 'fix', 'free'], title: '耐圧板（平面、接地圧 w = ' + v.w + ' kN/m2 を上向きに受ける）' });
      if (!four) r.svg = r.svg.replace(/ly = [0-9.]+ m/, '一方向版（長辺側は略）');
      return [r];
    },
    inputs: [
      { h: '形状' },
      { key: 'sup', label: '支持条件', type: 'sel', def: 'four', options: [{ v: 'four', l: '四辺固定' }, { v: 'one', l: '二辺固定（短辺方向の一方向版）' }] },
      { key: 'lx', label: '短辺（内法）', sym: 'lx', unit: 'm', def: 3.64 },
      { key: 'ly', label: '長辺（内法）', sym: 'ly', unit: 'm', def: 7.2, show: function (v) { return v.sup === 'four'; } },
      { key: 't', label: '厚さ', sym: 't', unit: 'mm', def: 250 },
      { key: 'dtx', label: '短辺方向筋の dt', unit: 'mm', def: 80 },
      { key: 'dty', label: '長辺方向筋の dt', unit: 'mm', def: 80, show: function (v) { return v.sup === 'four'; } },
      { h: '荷重' },
      { key: 'w', label: '接地圧', sym: 'w', unit: 'kN/m2', def: 25 },
      { key: 'self', label: '耐圧板の自重', type: 'sel', def: '1', options: [{ v: '1', l: '差し引く（γ·t）' }, { v: '0', l: '差し引かない' }] },
      { key: 'gam', label: '鉄筋コンクリートの単位重量', sym: 'γ', unit: 'kN/m3', def: 24 },
      { key: 'term', label: '荷重種別', type: 'sel', def: 'L', options: [{ v: 'L', l: '長期' }, { v: 'S', l: '短期' }] },
      { h: '材料・配筋（幅 1m）' },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'bxe', label: '短辺 端部 径', type: 'bar', def: 'D13' },
      { key: 'sxe', label: '短辺 端部 間隔', unit: 'mm', def: 150 },
      { key: 'bxc', label: '短辺 中央 径', type: 'bar', def: 'D13' },
      { key: 'sxc', label: '短辺 中央 間隔', unit: 'mm', def: 150 },
      { key: 'bye', label: '長辺 端部 径', type: 'bar', def: 'D13', show: function (v) { return v.sup === 'four'; } },
      { key: 'sye', label: '長辺 端部 間隔', unit: 'mm', def: 200, show: function (v) { return v.sup === 'four'; } },
      { key: 'byc', label: '長辺 中央 径', type: 'bar', def: 'D13', show: function (v) { return v.sup === 'four'; } },
      { key: 'syc', label: '長辺 中央 間隔', unit: 'mm', def: 200, show: function (v) { return v.sup === 'four'; } },
      { key: 'grade', label: '鉄筋材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: 'D16 以下 SD295・D19 以上 SD345' }, 'SD295', 'SD345', 'SD390'] }
    ],
    calc: function (v, K) {
      var four = v.sup === 'four', lx = v.lx, ly = v.ly, t = v.t, T = v.term;
      if (!(lx > 0 && t > 0)) K.stop('lx・t を入力');
      if (four && !(ly >= lx)) K.stop('ly ≧ lx で入力');
      if (!(v.dtx > 0 && v.dtx < t) || (four && !(v.dty > 0 && v.dty < t))) K.stop('dt を確認');
      if (!(v.w > 0)) K.stop('接地圧を入力');

      K.h('設計用荷重');
      var wp = v.w;
      if (v.self === '1') wp = K.v('設計用地反力', 'wp', v.w - v.gam * t / 1000, 'kN/m2', 'w − γ·t', f(v.w) + '−' + f(v.gam) + '×' + f(t / 1000), 'wp');
      else K.v('設計用地反力', 'wp', wp, 'kN/m2', 'w', '', 'wp');
      if (!(wp > 0)) K.stop('設計用地反力が 0 以下');

      var M = {}, Q;
      if (four) {
        K.h('応力（四辺固定、RC規準 (10.1)（10.2）、λ = ' + f(ly / lx) + '）');
        var wx = K.v('短辺方向の分担荷重', 'wx', Math.pow(ly, 4) / (Math.pow(lx, 4) + Math.pow(ly, 4)) * wp, 'kN/m2', 'ly⁴/(lx⁴+ly⁴)·wp（10.1）', f(ly) + '⁴/(' + f(lx) + '⁴+' + f(ly) + '⁴)×' + f(wp), 'wx');
        M.xe = K.v('短辺 端部', 'Mx1', wx * lx * lx / 12, 'kN·m/m', 'wx·lx²/12（10.1）', f(wx) + '×' + f(lx) + '²/12', 'M_xe');
        M.xc = K.v('短辺 中央', 'Mx2', wx * lx * lx / 18, 'kN·m/m', 'wx·lx²/18（10.1）', f(wx) + '×' + f(lx) + '²/18', 'M_xc');
        M.ye = K.v('長辺 端部', 'My1', wp * lx * lx / 24, 'kN·m/m', 'wp·lx²/24（10.2）', f(wp) + '×' + f(lx) + '²/24', 'M_ye');
        M.yc = K.v('長辺 中央', 'My2', wp * lx * lx / 36, 'kN·m/m', 'wp·lx²/36（10.2）', f(wp) + '×' + f(lx) + '²/36', 'M_yc');
        Q = K.v('短辺方向 端部のせん断力', 'Qx', wx * lx / 2, 'kN/m', 'wx·lx/2', f(wx) + '×' + f(lx) + '/2', 'Q');
      } else {
        K.h('応力（二辺固定の一方向版、幅 1m）');
        M.xe = K.v('端部', 'M1', wp * lx * lx / 12, 'kN·m/m', 'wp·lx²/12', f(wp) + '×' + f(lx) + '²/12', 'M_xe');
        M.xc = K.v('中央', 'M2', wp * lx * lx / 24, 'kN·m/m', 'wp·lx²/24', f(wp) + '×' + f(lx) + '²/24', 'M_xc');
        Q = K.v('端部のせん断力', 'Q', wp * lx / 2, 'kN/m', 'wp·lx/2', f(wp) + '×' + f(lx) + '/2', 'Q');
      }
      K.note('接地圧（上向き）のため端部は下端、中央は上端が引張り');

      K.h('断面算定（RC規準 (13.1)、幅 1m）');
      var bars = { xe: [v.bxe, v.sxe], xc: [v.bxc, v.sxc], ye: [v.bye, v.sye], yc: [v.byc, v.syc] };
      Object.keys(LAB).forEach(function (k) {
        if (M[k] == null) return;
        var bn = bars[k][0], bar = rc.bar(bn);
        if (!bar) K.stop(LAB[k] + '：鉄筋径は D10〜D51');
        if (!(bars[k][1] > 0)) K.stop(LAB[k] + '：間隔を入力');
        var g = v.grade === 'auto' ? rc.autoGrade(bn) : v.grade, ft = rc.ft(g, bn, T);
        var dt = k.charAt(0) === 'y' ? v.dty : v.dtx, d = t - dt, j = 7 / 8 * d;
        K.v(LAB[k] + ' 応力中心距離', 'j', j, 'mm', '7/8·(t − dt)', '7/8×(' + f(t) + '−' + f(dt) + ')');
        var req = K.v(LAB[k] + ' 必要鉄筋量', 'at', M[k] * 1e6 / (ft * j), 'mm2/m', 'M/(ft·j)', f(M[k]) + '×10⁶/(' + f(ft) + '×' + f(j) + ')', 'atreq_' + k);
        var prov = K.v(LAB[k] + ' ' + bn + '@' + bars[k][1] + '（' + g + '）', 'a', bar.a * 1000 / bars[k][1], 'mm2/m', 'a1·1000/@', f(bar.a) + '×1000/' + f(bars[k][1]), 'at_' + k);
        K.check(LAB[k] + ' 曲げ', req, prov, 'mm2/m', { key: 'r_' + k, sym: 'at必要/at' });
      });

      K.h('せん断');
      var jx = 7 / 8 * (t - v.dtx), fs = rc.fs(v.Fc, T);
      var tau = K.v('せん断応力度', 'τ', Q * 1e3 / (1000 * jx), 'N/mm2', 'Q/(b·j)', f(Q) + '×10³/(1000×' + f(jx) + ')', 'tau');
      K.check('せん断', tau, fs, 'N/mm2', { key: 'rQ', sym: 'τ/fs' });
    },
    excel: [{
      id: 'wb6e8d7ea', label: '耐圧板.xlsx（計算書 (1)）', sheet: '計算書',
      set: function (v) {
        return { E4: v.t / 10, G4: v.dtx / 10, E6: v.lx, G6: v.ly, E9: v.w, E18: v.bxe, F18: v.sxe, G18: v.bye, H18: v.sye };
      },
      get: [
        { key: 'wp', cell: 'E10', label: '設計用地反力 wp', unit: 'kN/m2' },
        { key: 'wx', cell: 'E11', label: '短辺方向の分担荷重 wx', unit: 'kN/m2' },
        { key: 'M_xe', cell: 'E15', label: '短辺 端部 M', unit: 'kN·m/m' },
        { key: 'M_xc', cell: 'E16', label: '短辺 中央 M', unit: 'kN·m/m' },
        { key: 'M_ye', cell: 'G15', label: '長辺 端部 M', unit: 'kN·m/m' },
        { key: 'atreq_xe', cell: 'E17', label: '短辺 端部 必要鉄筋量', unit: 'mm2/m', scale: 100 }
      ],
      note: '四辺固定のみ。エクセルの長辺方向は自重を引かない w（G15・G16）、中央の配筋は端部と同じ'
    }]
  });
})();
