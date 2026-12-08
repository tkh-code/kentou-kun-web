/* Sチャート 頭付きスタッドの設計（合成梁のスタッド本数）
 * 各種合成構造設計指針 第1編 合成ばり：qs = 0.5·sca·√(Fc·Ec)（(13) 式、等厚な RC スラブ）、
 *   Qh = min(0.85Fc·ca, sa·sσy)、nr = Qh/qs（最大曲げ点と曲げ 0 点の間）。不完全合成梁は合成率 0.5 以上。
 * スラブの協力幅は RC規準（単純梁・ラーメン材及び連続梁）。デッキスラブは溝の上のコンクリート厚を t に入れる。
 * 未対応：デッキプレートの溝による qs の低減、スラブ筋の考慮。
 */
(function () {
  'use strict';
  var S = CHART.steel, f = CHART.f, PI = Math.PI;
  var SUPP = ['ラーメン材・連続梁', '単純梁'];

  // RC規準の協力幅 ba（m）。a：隣の梁との内法、l：スパン
  function ba(K, side, a, l, type) {
    if (!(a > 0)) { K.v('協力幅（' + side + '）', 'ba', 0, 'm', 'スラブなし'); return 0; }
    var r = a / l;
    if (type === '単純梁') {
      if (r < 1) return K.v('協力幅（' + side + '）', 'ba', (0.5 - 0.3 * r) * a, 'm', '(0.5 - 0.3a/l)a', '(0.5 - 0.3×' + f(r) + ')×' + f(a));
      return K.v('協力幅（' + side + '）', 'ba', 0.2 * l, 'm', '0.2l（a ≧ l）', '0.2×' + f(l));
    }
    if (r < 0.5) return K.v('協力幅（' + side + '）', 'ba', (0.5 - 0.6 * r) * a, 'm', '(0.5 - 0.6a/l)a', '(0.5 - 0.6×' + f(r) + ')×' + f(a));
    return K.v('協力幅（' + side + '）', 'ba', 0.1 * l, 'm', '0.1l（a ≧ 0.5l）', '0.1×' + f(l));
  }

  CHART.register({
    id: 's_stud', group: 'S', no: 'S-2', title: '頭付きスタッドの設計',
    ref: '各種合成構造設計指針 第1編 合成ばり（(5)(6)(13) 式）、RC規準（協力幅）',
    figure: function (v) {
      var G = CHART.fig, s = '', i, j;
      function comp(sec, o) {
        var p = CHART.steel && CHART.steel.get ? CHART.steel.get(sec) : null;
        if (!p) return null;
        var s = '', ts = 22, y0 = 46, gap = (+o.hd || 0) > 0 ? 10 : 0, aL = +o.aL > 0, aR = +o.aR > 0, wl = aL ? 110 : 0, wr = aR ? 110 : 0, cx = 70 + wl;
        var Hh = p.H || p.D, Bb = p.B || p.D, k = Math.min(100 / Hh, 90 / Bb), w = Bb * k, h = Hh * k, tw = Math.max(1.5, (p.tw || p.t || 6) * k), tf = Math.max(1.5, (p.tf || p.t || 6) * k);
        var by = y0 + ts + gap, xl = cx - Math.max(wl, w / 2 + 15), xr = cx + Math.max(wr, w / 2 + 15), bx = cx - w / 2;
        s += G.R(xl, y0, xr - xl, ts, { fill: '#f1ece0', w: 1.3 });
        s += G.P('M' + bx + ' ' + by + 'h' + w + 'v' + tf + 'H' + (cx + tw / 2) + 'V' + (by + h - tf) + 'H' + (bx + w) + 'v' + tf + 'H' + bx + 'v' + (-tf) + 'H' + (cx - tw / 2) + 'V' + (by + tf) + 'H' + bx + 'Z', { fill: '#e9edf1' });
        var nr = Math.max(0, Math.round(+o.rows) || 0), gg = (+o.g || 100) * k;
        for (var i = 0; i < nr; i++) { var sx = cx + (nr === 1 ? 0 : (i - (nr - 1) / 2) * Math.min(gg, w * 0.8 / (nr - 1))); s += G.L(sx, by, sx, y0 + 5, { w: 1.6 }) + G.L(sx - 3, y0 + 5, sx + 3, y0 + 5, { w: 1.6 }); }
        if (aL) s += G.dimH(xl, cx, y0 - 14, 'a1/2 = ' + (+o.aL / 2) + ' m');
        if (aR) s += G.dimH(cx, xr, y0 - 14, 'a2/2 = ' + (+o.aR / 2) + ' m');
        s += G.T(xr + 8, y0 + 14, 't = ' + o.t + (+o.hd ? "、t' = " + o.hd : '') + ' mm', { a: 'start', size: 10.5 });
        s += G.T(xr + 8, by + h / 2, p.name, { a: 'start', size: 10.5 });
        return { title: o.title, svg: G.svg(xr + 8 + Math.max(110, p.name.length * 6.5), by + h + 20, s) };
      }
      var c = comp(v.sec, { aL: v.aL, aR: v.aR, t: v.t, hd: 0, rows: v.rows, g: v.g, title: '合成梁の断面（スタッド ' + v.rows + ' 列、φ' + v.d + '）' });
      var nr = Math.max(1, Math.round(+v.rows) || 1), x1 = 30, x2 = 330, y = 70, hw = nr > 1 ? 14 : 0;
      s += G.R(x1, y - 22, x2 - x1, 44, { fill: '#e9edf1' });
      for (i = 0; i < 6; i++) for (j = 0; j < nr; j++) s += G.C(x1 + 30 + i * 48, y + (nr === 1 ? 0 : (j - (nr - 1) / 2) * 2 * hw / Math.max(1, nr - 1) * 1), 3.5, { fill: '#1f2a33' });
      s += G.L(x1 + 30, y + 38, x1 + 78, y + 38, { w: 0.8 }) + G.L(x1 + 30, y + 34, x1 + 30, y + 42, { w: 0.8 }) + G.L(x1 + 78, y + 34, x1 + 78, y + 42, { w: 0.8 }) + G.T(x1 + 54, y + 53, '@ ' + v.pitch + ' mm', { size: 10.5 });
      if (nr > 1) s += G.dimV(x2 - 8, y - hw, y + hw, 'g = ' + v.g);
      s += G.T(x1, y - 28, 'φ' + v.d + ' スタッド（梁上フランジ・平面）', { a: 'start', size: 10.5 });
      return [c, { title: 'スタッドの配置（平面）', svg: G.svg(360, 134, s) }];
    },
    inputs: [
      { h: '鉄骨梁' },
      { key: 'sec', label: '断面', type: 'sec', kinds: ['H'], def: 'H-600x250x12x22' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SN400B' },
      { key: 'L', label: 'スパン', sym: 'l', unit: 'm', def: 6.64 },
      { key: 'supp', label: '協力幅の算定', type: 'sel', options: SUPP, def: 'ラーメン材・連続梁' },
      { h: 'スラブ' },
      { key: 'aL', label: '隣の梁との内法（左）', sym: 'a1', unit: 'm', def: 3.017, note: '0 でスラブなし' },
      { key: 'aR', label: '隣の梁との内法（右）', sym: 'a2', unit: 'm', def: 3.017, note: '0 でスラブなし' },
      { key: 't', label: 'スラブ厚（デッキは溝の上）', sym: 't', unit: 'mm', def: 100 },
      { key: 'Fc', label: 'コンクリートの設計基準強度', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'gam', label: 'コンクリートの単位体積重量', sym: 'γ', unit: 'kN/m3', def: 23 },
      { h: 'スタッド' },
      { key: 'd', label: 'スタッドの径', sym: 'd', unit: 'mm', type: 'sel', options: ['13', '16', '19', '22'], def: '19' },
      { key: 'rows', label: '列数', unit: '列', def: 2 },
      { key: 'g', label: '列の間隔', sym: 'g', unit: 'mm', def: 100, show: function (v) { return +v.rows >= 2; } },
      { key: 'pitch', label: 'ピッチ', sym: '@', unit: 'mm', def: 300 },
      { key: 'comp', label: '合成梁の種類', type: 'sel', options: ['完全合成梁', '不完全合成梁'], def: '不完全合成梁' }
    ],
    calc: function (v, K) {
      var l = v.L, d = +v.d, rows = v.rows, p = v.pitch, t = v.t, Fc = v.Fc;
      if (!(l > 0) || !(t > 0) || !(Fc > 0) || !(p > 0)) K.stop('スパン・スラブ厚・Fc・ピッチが未入力');
      if (!(rows >= 1) || Math.round(rows) !== rows) K.stop('列数は 1 以上の整数');
      K.h('鉄骨梁');
      var o = S.calc.section(K, v.sec, v.mat, ['H']), sec = o.sec, F = o.F;
      var sa = sec.A;

      K.h('スラブの有効幅（RC規準・' + v.supp + '）');
      var b1 = ba(K, '左', v.aL, l, v.supp), b2 = ba(K, '右', v.aR, l, v.supp);
      if (!(b1 + b2 > 0)) K.stop('両側ともスラブなし');
      var B = K.v('スラブの有効幅', 'B', sec.B + (b1 + b2) * 1000, 'mm', 'b + ba1 + ba2', f(sec.B) + ' + ' + f(b1 * 1000) + ' + ' + f(b2 * 1000), 'B');
      var ca = K.v('有効幅内のスラブの断面積', 'ca', B * t, 'mm2', 'B·t', f(B) + '×' + f(t), 'ca');

      K.h('スタッド 1 本のせん断耐力（(13) 式）');
      var sca = K.v('スタッドの軸断面積', 'sca', PI * d * d / 4, 'mm2', 'πd²/4', 'π×' + d + '²/4');
      var Ec = K.v('コンクリートのヤング係数', 'Ec', 3.35e4 * Math.pow(v.gam / 24, 2) * Math.pow(Fc / 60, 1 / 3), 'N/mm2', '3.35×10⁴(γ/24)²(Fc/60)^(1/3)', '3.35×10⁴×(' + f(v.gam) + '/24)²×(' + f(Fc) + '/60)^(1/3)');
      var qs = K.v('スタッドのせん断耐力', 'qs', 0.5 * sca * Math.sqrt(Fc * Ec) / 1000, 'kN', '0.5·sca·√(Fc·Ec)', '0.5×' + f(sca) + '×√(' + f(Fc) + '×' + f(Ec) + ')/1000', 'qs');

      K.h('設計用水平せん断力（(5)(6) 式）');
      var Q1 = K.v('スラブの圧縮耐力', 'Qh1', 0.85 * Fc * ca / 1000, 'kN', '0.85Fc·ca', '0.85×' + f(Fc) + '×' + f(ca) + '/1000', 'Qh1');
      var Q2 = K.v('鉄骨梁の引張耐力', 'Qh2', sa * F / 1000, 'kN', 'sa·sσy', f(sa) + '×' + f(F) + '/1000', 'Qh2');
      var Qh = K.v('設計用水平せん断力', 'Qh', Math.min(Q1, Q2), 'kN', 'min(Qh1, Qh2)', '', 'Qh');

      K.h('スタッドの本数（最大曲げ点と曲げ 0 点の間、l/2）');
      var nr = K.v('完全合成梁の必要本数', 'nr', Qh / qs, '本', 'Qh/qs', f(Qh) + '/' + f(qs), 'nr');
      var nd = K.v('設計本数', 'nd', rows * l * 1000 / 2 / p, '本', '列数×(l/2)/@', rows + '×' + f(l * 1000 / 2) + '/' + f(p), 'nd');
      var full = v.comp === '完全合成梁';
      if (full) K.check('スタッド本数（完全合成梁）', nr, nd, '本', { key: 'rN' });
      else {
        K.v('合成率', 'nd/nr', nd / nr, '', '', f(nd) + '/' + f(nr), 'rate');
        K.check('スタッド本数（不完全合成梁、合成率 0.5 以上）', 0.5 * nr, nd, '本', { key: 'rN' });
      }

      K.h('配置の規定');
      K.judge('ピッチ', p >= 7.5 * d && p <= 600, '@ = ' + f(p) + ' mm（7.5d = ' + f(7.5 * d) + ' 以上、600 以下）');
      if (rows >= 2) {
        K.judge('列の間隔', v.g >= 5 * d, 'g = ' + f(v.g) + ' mm ≧ 5d = ' + f(5 * d));
        var bn = (rows - 1) * v.g + 2 * 40;
        K.judge('フランジ幅', sec.B >= bn, 'b = ' + f(sec.B) + ' mm ≧ (列数-1)g + 2×40 = ' + f(bn));
      }
    },
    excel: [{
      id: 'wf5dad69d', label: '頭付きスタッドの設計.xls（SG1 の行）', sheet: 'スタッド(1)',
      set: function (v) {
        var p = S.get(v.sec) || {}, dd = { 16: 'φ16', 19: 'φ19', 22: 'φ22' }[+v.d];
        return { E63: v.L * 1000, F63: p.B, G63: v.aL * 1000, G64: v.aR * 1000, C64: S.F(v.mat, Math.max(p.tf || 0, p.tw || 0)), C65: p.A / 100,
          C66: v.t, C67: v.Fc, E66: v.rows, F66: dd, G66: v.pitch, D20: v.Fc, D21: v.Fc, D22: v.Fc };
      },
      get: [
        { key: 'B', cell: 'J63', label: 'スラブの有効幅 B' },
        { key: 'Qh', cell: 'N63', label: '設計用水平せん断力 Qh' },
        { key: 'qs', cell: 'F21', label: 'qs（φ19）' },
        { key: 'nr', cell: 'L66', label: '必要本数 nr' },
        { key: 'nd', cell: 'K66', label: '設計本数 nd' },
        { key: 'rN', cell: 'M67', label: '検定比（不完全合成梁）' }
      ],
      note: 'エクセルの協力幅はラーメン材・連続梁の式だけ。qs の照合は φ19 の行。'
    }]
  });
})();
