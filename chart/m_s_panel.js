/* S：柱梁接合部パネル（チャート8 マニュアル 4-17）
 * 鋼構造限界状態設計指針(2002) (3.95) 式＝S規準 (14.12.1)：pMy = Ve・σy/√3
 * pMy ≧ ΣbMy（柱の My を考慮するときは min(ΣbMy, ΣcMy)、指針解説 (C6.16)）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var BM = ['SS400', 'SN400B', 'SM490', 'SN490B', 'SM520'];
  var CM = ['STKR400', 'SN400B', 'STKR490', 'SN490B', 'SM520', 'BCP235', 'BCP325', 'BCR295', 'SS400', 'SM490', 'STK400', 'STK490'];
  C.register({
    id: 's_panel', group: 'S', no: '4-17', title: '柱梁接合部パネル',
    ref: '鋼構造限界状態設計指針(2002) (3.95)式・(C6.16)式、S規準(14.12.1)',
    figure: function (v) {
      var G = CHART.fig, s = '', cx = 190;
      var bl = v.bl === 'なし' ? null : v.b1, br = v.br === '左と同じ' ? v.b1 : v.br === '別断面' ? v.b2 : null;
      var cu = v.cu === '下と同じ' ? v.c1 : v.cu === '別断面' ? v.c2 : null;
      s += G.R(cx - 15, 130, 30, 40, { fill: '#e9edf1', w: 1.6 }) + G.T(cx, 154, 'P', { size: 12 });
      s += G.R(cx - 15, 170, 30, 100) + G.T(cx + 22, 225, '下の柱 ' + (v.c1 || ''), { a: 'start', size: 10.5 });
      if (cu) s += G.R(cx - 15, 30, 30, 100) + G.T(cx + 22, 80, '上の柱 ' + cu, { a: 'start', size: 10.5 });
      if (bl) s += G.R(30, 130, cx - 45, 40) + G.T(105, 122, '左の梁 ' + bl, { size: 10.5 });
      if (br) s += G.R(cx + 15, 130, cx - 45, 40) + G.T(275, 122, '右の梁 ' + br, { size: 10.5 });
      s += G.T(cx, 290, 'P：パネル（接合部）　柱 ' + (v.ct || ''), { size: 10, c: '#5d6b77' });
      return [{ title: '柱梁接合部のモデル（立面）', svg: G.svg(380, 300, s) }, G.steelSec(v.c1, '柱の断面')];
    },
    inputs: [
      { h: '梁' },
      { key: 'bl', label: '左側の梁', type: 'sel', options: ['あり', 'なし'], def: 'あり' },
      { key: 'b1', label: '左側の梁の断面', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13' },
      { key: 'b1m', label: '左側の梁の鋼材', type: 'sel', options: BM, def: 'SN400B' },
      { key: 'br', label: '右側の梁', type: 'sel', options: ['左と同じ', '別断面', 'なし'], def: '左と同じ' },
      { key: 'b2', label: '右側の梁の断面', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13', show: function (v) { return v.br === '別断面'; } },
      { key: 'b2m', label: '右側の梁の鋼材', type: 'sel', options: BM, def: 'SN400B', show: function (v) { return v.br === '別断面'; } },
      { h: '柱' },
      { key: 'ct', label: '柱の種別', type: 'sel', options: ['H（強軸回り）', 'H（弱軸回り）', '□（角形鋼管）', '○（円形鋼管）'], def: '□（角形鋼管）' },
      { key: 'c1', label: '下の柱', type: 'sec', kinds: ['H', 'BOX', 'PIPE'], def: '□-300x300x12' },
      { key: 'c1m', label: '下の柱の鋼材', type: 'sel', options: CM, def: 'BCR295' },
      { key: 'cu', label: '上の柱', type: 'sel', options: ['下と同じ', '別断面', 'なし'], def: '下と同じ' },
      { key: 'c2', label: '上の柱の断面', type: 'sec', kinds: ['H', 'BOX', 'PIPE'], def: '□-300x300x12', show: function (v) { return v.cu === '別断面'; } },
      { key: 'c2m', label: '上の柱の鋼材', type: 'sel', options: CM, def: 'BCR295', show: function (v) { return v.cu === '別断面'; } },
      { key: 'cmy', label: '柱の My を考慮する', type: 'sel', options: ['しない', 'する'], def: 'しない' },
      { key: 'NL1', label: '下の柱 NL', unit: 'kN', def: 0, show: function (v) { return v.cmy === 'する'; } },
      { key: 'Nm1', label: '下の柱 限界状態時軸力 Nm', unit: 'kN', def: 0, show: function (v) { return v.cmy === 'する'; } },
      { key: 'NL2', label: '上の柱 NL', unit: 'kN', def: 0, show: function (v) { return v.cmy === 'する' && v.cu !== 'なし'; } },
      { key: 'Nm2', label: '上の柱 Nm', unit: 'kN', def: 0, show: function (v) { return v.cmy === 'する' && v.cu !== 'なし'; } }
    ],
    calc: function (v, K) {
      function get(name, mat, what) {
        var s = C.steel.get(name); if (!s) K.stop(what + 'の断面を読めない: ' + name);
        var F = C.steel.F(mat, s.kind === 'H' ? s.tf : s.t); if (!isFinite(F)) K.stop(what + 'の鋼材の F 値なし: ' + mat);
        return { s: s, F: F, mat: mat };
      }
      var beams = [];
      if (v.bl === 'あり') beams.push(get(v.b1, v.b1m, '左の梁'));
      if (v.br === '左と同じ') { if (v.bl !== 'あり') K.stop('左側の梁がないときは右側を「別断面」で入力'); beams.push(beams[0]); }
      else if (v.br === '別断面') beams.push(get(v.b2, v.b2m, '右の梁'));
      if (!beams.length) K.stop('梁がない');
      beams.forEach(function (b) { if (b.s.kind !== 'H') K.stop('梁は H 形鋼のみ'); });
      var c = get(v.c1, v.c1m, '下の柱'), cs = c.s;
      var want = { 'H（強軸回り）': 'H', 'H（弱軸回り）': 'H', '□（角形鋼管）': 'BOX', '○（円形鋼管）': 'PIPE' }[v.ct];
      if (cs.kind !== want) K.stop('柱の断面が種別と合わない');
      if (v.ct === 'H（弱軸回り）') K.stop('H 形鋼の弱軸回りのパネルは未対応');
      K.h('パネルの降伏耐力（3.95）');
      var hb = K.v('梁フランジ中心間距離（大きい方）', 'hb', Math.max.apply(null, beams.map(function (b) { return b.s.H - b.s.tf; })), 'mm', 'Hb − tf');
      var hc, Ve, ex;
      if (want === 'H') { hc = cs.H - cs.tf; Ve = hb * hc * cs.tw; ex = 'hb・hc・tw'; }
      else if (want === 'BOX') { hc = cs.H - cs.t; Ve = 2 * hb * hc * cs.t; ex = '2・hb・hc・t'; }
      else { hc = cs.D - cs.t; Ve = Math.PI / 2 * hb * hc * cs.t; ex = 'π/2・hb・hc・t'; }
      K.v('柱フランジ（板厚）中心間距離', 'hc', hc, 'mm');
      K.v('パネルの有効体積', 'Ve', Ve, 'mm3', ex, (want === 'BOX' ? '2×' : want === 'PIPE' ? 'π/2×' : '') + f(hb) + '×' + f(hc) + '×' + f(want === 'H' ? cs.tw : cs.t));
      var pMy = K.v('パネルの降伏耐力', 'pMy', Ve * c.F / Math.sqrt(3) / 1e6, 'kN・m', 'Ve・F/√3', f(Ve) + '×' + f(c.F) + '/√3×10⁻⁶', 'pMy');
      K.h('梁・柱の降伏耐力');
      var sb = 0;
      beams.forEach(function (b, i) { sb += K.v('梁' + (i + 1) + '（' + b.s.name + '）', 'bMy', b.s.Zx * b.F / 1e6, 'kN・m', 'Z・F', f(b.s.Zx / 1e3) + '×10³×' + f(b.F) + '×10⁻⁶'); });
      K.v('梁の合計', 'ΣbMy', sb, 'kN・m', '', '', 'sbMy');
      var dem = sb;
      if (v.cmy === 'する') {
        var cl = [{ p: c, N: v.NL1 + v.Nm1 }];
        if (v.cu === '下と同じ') cl.push({ p: c, N: v.NL2 + v.Nm2 }); else if (v.cu === '別断面') cl.push({ p: get(v.c2, v.c2m, '上の柱'), N: v.NL2 + v.Nm2 });
        var scm = 0;
        cl.forEach(function (x, i) {
          var s = x.p.s, sN = Math.abs(x.N) * 1e3 / s.A;
          if (sN >= x.p.F) K.stop('柱の軸応力度が F 以上');
          scm += K.v('柱' + (i + 1) + '（' + s.name + '）', 'cMy', s.Zx * (x.p.F - sN) / 1e6, 'kN・m', 'Z・(F − N/A)', f(s.Zx / 1e3) + '×10³×(' + f(x.p.F) + '−' + f(sN) + ')×10⁻⁶');
        });
        K.v('柱の合計', 'ΣcMy', scm, 'kN・m', '', '', 'scMy');
        dem = Math.min(sb, scm);
      }
      K.check('パネル ' + (v.cmy === 'する' ? 'min(ΣbMy, ΣcMy)' : 'ΣbMy') + '/pMy', dem, pMy, 'kN・m', { key: 'r' });
    }
  });
})();
