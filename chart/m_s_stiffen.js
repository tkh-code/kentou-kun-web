/* Sチャート 鉄骨梁の剛性増大率（合成梁の正曲げ時の断面二次モーメント）
 * 各種合成構造設計指針 第1編 合成ばり 解説 (4.1)〜(4.6)：中立軸がスラブ内のときは中立軸より下のコンクリートを無視。
 * スラブの有効幅は RC規準（単純梁・ラーメン材及び連続梁）。φ = In/sI、不完全合成梁は (1 + φ)/2 を参考に出す。
 */
(function () {
  'use strict';
  var S = CHART.steel, f = CHART.f;
  var SUPP = ['単純梁', 'ラーメン材・連続梁'];

  function ba(K, side, a, l, type) {
    if (!(a > 0)) { K.v('協力幅（' + side + '）', 'ba', 0, 'm', 'スラブなし'); return 0; }
    var r = a / l;
    if (type === '単純梁') {
      if (r < 1) return K.v('協力幅（' + side + '）', 'ba', (0.5 - 0.3 * r) * a, 'm', '(0.5 - 0.3a/l)a', '(0.5 - 0.3×' + f(r) + ')×' + f(a), 'ba_' + side);
      return K.v('協力幅（' + side + '）', 'ba', 0.2 * l, 'm', '0.2l（a ≧ l）', '0.2×' + f(l), 'ba_' + side);
    }
    if (r < 0.5) return K.v('協力幅（' + side + '）', 'ba', (0.5 - 0.6 * r) * a, 'm', '(0.5 - 0.6a/l)a', '(0.5 - 0.6×' + f(r) + ')×' + f(a), 'ba_' + side);
    return K.v('協力幅（' + side + '）', 'ba', 0.1 * l, 'm', '0.1l（a ≧ 0.5l）', '0.1×' + f(l), 'ba_' + side);
  }

  CHART.register({
    id: 's_stiffen', group: 'S', no: 'S-6', title: '鉄骨梁の剛性増大率',
    ref: '各種合成構造設計指針 第1編 合成ばり（解説 (4.1)〜(4.6)）、RC規準（協力幅）',
    figure: function (v) {
      var G = CHART.fig;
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
      var c = comp(v.sec, { aL: v.aL, aR: v.aR, t: v.t, hd: v.hd, rows: 0, title: '合成梁の断面（スラブ協力幅 ' + (v.supp || '') + '）' });
      var f = G.beam({ sup: v.supp === '単純梁' ? 'simple' : 'fixed', L: v.L, title: '梁のモデル（' + (v.supp || '') + '）' });
      return [c, f];
    },
    inputs: [
      { h: '鉄骨梁' },
      { key: 'sec', label: '断面', type: 'sec', kinds: ['H'], def: 'H-800x300x14x28' },
      { key: 'L', label: 'スパン', sym: 'l', unit: 'm', def: 19.5 },
      { key: 'supp', label: '協力幅の算定', type: 'sel', options: SUPP, def: '単純梁' },
      { h: 'スラブ' },
      { key: 'aL', label: '隣の梁との内法（左）', sym: 'a1', unit: 'm', def: 2, note: '0 でスラブなし' },
      { key: 'aR', label: '隣の梁との内法（右）', sym: 'a2', unit: 'm', def: 2, note: '0 でスラブなし' },
      { key: 't', label: 'スラブ厚（デッキは溝の上）', sym: 't', unit: 'mm', def: 150 },
      { key: 'hd', label: 'スラブ下端と梁上端のあき', sym: "t'", unit: 'mm', def: 0 },
      { key: 'Fc', label: 'コンクリートの設計基準強度', sym: 'Fc', unit: 'N/mm2', def: 21 },
      { key: 'gam', label: 'コンクリートの単位体積重量', sym: 'γ', unit: 'kN/m3', def: 23 },
      { key: 'n', label: 'ヤング係数比（0 で Es/Ec）', sym: 'n', def: 0 }
    ],
    calc: function (v, K) {
      var l = v.L, t = v.t;
      if (!(l > 0) || !(t > 0)) K.stop('スパン・スラブ厚が未入力');
      K.h('鉄骨梁');
      var sec = S.get(v.sec);
      if (!sec) K.stop('断面「' + v.sec + '」を読めない');
      if (sec.kind !== 'H') K.stop('H形鋼のみ');
      K.txt('断面', sec.name + (sec.rolled ? '' : '（ビルトH フィレットなし）'));
      var sa = K.v('断面積', 'sa', sec.A, 'mm2', '', '', 'sa');
      var sI = K.v('断面二次モーメント', 'sI', sec.Ix, 'mm4', '', '', 'sI');

      K.h('スラブの有効幅（RC規準・' + v.supp + '）');
      var b1 = ba(K, '左', v.aL, l, v.supp), b2 = ba(K, '右', v.aR, l, v.supp);
      if (!(b1 + b2 > 0)) K.stop('両側ともスラブなし');
      var B = K.v('スラブの有効幅', 'B', sec.B + (b1 + b2) * 1000, 'mm', 'b + ba1 + ba2', f(sec.B) + ' + ' + f(b1 * 1000) + ' + ' + f(b2 * 1000), 'B');

      K.h('ヤング係数比');
      var n;
      if (v.n > 0) n = K.v('ヤング係数比', 'n', v.n, '', '入力', '', 'n');
      else {
        if (!(v.Fc > 0)) K.stop('Fc が未入力');
        var Ec = K.v('コンクリートのヤング係数', 'Ec', 3.35e4 * Math.pow(v.gam / 24, 2) * Math.pow(v.Fc / 60, 1 / 3), 'N/mm2', '3.35×10⁴(γ/24)²(Fc/60)^(1/3)', '3.35×10⁴×(' + f(v.gam) + '/24)²×(' + f(v.Fc) + '/60)^(1/3)');
        n = K.v('ヤング係数比', 'n', S.E / Ec, '', 'Es/Ec', S.E + '/' + f(Ec), 'n');
      }

      K.h('合成梁の断面二次モーメント（正曲げ）');
      var sd = K.v('スラブ上端から鉄骨図心まで', 'sd', t + v.hd + sec.H / 2, 'mm', "t + t' + H/2", f(t) + ' + ' + f(v.hd) + ' + ' + f(sec.H) + '/2');
      var xn = (B * t * t / 2 / n + sa * sd) / (B * t / n + sa), In;
      if (xn >= t) {
        xn = K.v('中立軸（スラブ上端から、スラブ下）', 'xn', xn, 'mm', '(B·t²/2n + sa·sd)/(B·t/n + sa)', '', 'xn');
        In = K.v('等価断面二次モーメント', 'In', B * t * t * t / 12 / n + B * t / n * Math.pow(xn - t / 2, 2) + sa * Math.pow(sd - xn, 2) + sI, 'mm4',
          'B·t³/12n + B·t(xn - t/2)²/n + sa(sd - xn)² + sI', '', 'In');
      } else {
        xn = K.v('中立軸（スラブ上端から、スラブ内）', 'xn', n * sa / B * (-1 + Math.sqrt(1 + 2 * B * sd / (n * sa))), 'mm', '(n·sa/B){-1 + √(1 + 2B·sd/(n·sa))}', '', 'xn');
        In = K.v('等価断面二次モーメント', 'In', B * Math.pow(xn, 3) / 3 / n + sa * Math.pow(sd - xn, 2) + sI, 'mm4', 'B·xn³/3n + sa(sd - xn)² + sI', '', 'In');
        K.note('中立軸より下のコンクリートは無視');
      }
      K.h('剛性増大率');
      var phi = K.v('剛性増大率（完全合成梁）', 'φ', In / sI, '', 'In/sI', f(In / 1e4) + '/' + f(sI / 1e4), 'phi');
      K.v('剛性増大率（不完全合成梁）', 'φ\'', (1 + phi) / 2, '', '(1 + φ)/2', '(1 + ' + f(phi) + ')/2', 'phi2');
    },
    excel: [{
      id: 'wfcc1f0b1', label: '鉄骨梁の剛性増大率.xls（H梁）', sheet: 'H梁',
      set: function (v) {
        var p = S.get(v.sec) || {}, Ec = v.n > 0 ? 2100 / v.n : 2100 * 3.35e4 * Math.pow(v.gam / 24, 2) * Math.pow(v.Fc / 60, 1 / 3) / S.E;
        return { D3: p.H, E3: p.B, F3: p.tw, G3: p.tf, E6: 2100, C7: v.supp === '単純梁' ? '単純梁' : 'ラーメン材及び連続梁', E8: v.L, E9: v.aL, E14: v.t / 10, E15: v.hd / 10, E16: Ec };
      },
      get: [
        { key: 'B', cell: 'E13', label: '協力幅 B', scale: 10 },
        { key: 'xn', cell: 'E17', label: '重心位置 g', scale: 10 },
        { key: 'In', cell: 'E19', label: '合成梁の I', scale: 1e4 },
        { key: 'phi', cell: 'E20', label: '剛性増大率 φ' }
      ],
      note: 'エクセルは両側の内法が同じ（a 1 つ）で、中立軸がスラブ内でもスラブ全断面を有効とする。'
    }]
  });
})();
