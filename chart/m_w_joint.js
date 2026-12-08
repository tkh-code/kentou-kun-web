/* 木造 木-3 木接合部の設計（ボルト・ドリフトピン・ラグスクリュー・釘のせん断）（木質構造設計規準 2006 6章 降伏理論）
 *   降伏せん断耐力 Py：ヨハンセン式（鋼棒の全塑性モーメント My = F·d³/6、木材は支圧強度 Fe の剛塑性）
 *     木材-木材 二面せん断・一面せん断、鋼板挿入 二面せん断・鋼板添え板 一面せん断（鋼板は厚板 t≧d として接合具を固定）
 *   許容せん断耐力：短期 = Py、長期 = 1.1/2·Py（積雪時 長期×1.3、短期×0.8）
 *   接合部全体：n·j·Pa ≧ Q（j は多数本の低減などの係数）
 * 支圧強度 Fe は入力（規準の表から樹種・加力方向に応じて入れる）。
 * 未対応：薄い鋼板（t<d）、斜め加力の Fe の補間（Fe は入力で与える）、引抜き
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, W = C.wood;
  var TYPES = ['木材-木材 二面せん断', '鋼板挿入 二面せん断', '木材-木材 一面せん断', '鋼板添え板 一面せん断'];
  var steel = function (v) { return /鋼板/.test(v.form); };
  var KT = { '長期': 1.1 / 2, '長期積雪': 1.1 / 2 * 1.3, '短期': 1, '短期積雪': 0.8 };
  var KE = { '長期': '1.1/2', '長期積雪': '1.3×1.1/2', '短期': '1.0', '短期積雪': '0.8' };

  C.register({
    id: 'w_joint', group: '木造', no: '木-3', title: '木接合部の設計（ボルト・ドリフトピン・釘）',
    ref: '木質構造設計規準 2006 6章（降伏理論）',
    figure: function (v) {
      var G = CHART.fig, T = G.T, L = G.L, R = G.R, ok = function (x, d) { x = +x; return x > 0 ? x : d; };
      var form = v.form || '';
      var l1 = ok(v.l1, 50), l2 = ok(v.l2, 30), tp = ok(v.tp, 12), d = ok(v.d, 12);
      var layers = [];
      if (form === '鋼板挿入 二面せん断') layers = [['wood', l1, '主材 ' + l1], ['steel', tp, '鋼板 ' + tp], ['wood', l1, '主材 ' + l1]];
      else if (form === '木材-木材 二面せん断') layers = [['wood', l2, '側材 ' + l2], ['wood', l1, '主材 ' + l1], ['wood', l2, '側材 ' + l2]];
      else if (form === '木材-木材 一面せん断') layers = [['wood', l1, '主材 ' + l1], ['wood', l2, '側材 ' + l2]];
      else layers = [['wood', l1, '主材 ' + l1], ['steel', tp, '鋼板 ' + tp]];
      var tot = layers.reduce(function (a, b) { return a + b[1]; }, 0), k = Math.min(200 / tot, 2.5), x0 = 60, y0 = 58, hh = 100, s = '', x = x0;
      layers.forEach(function (ly) {
        var w = Math.max(5, ly[1] * k);
        s += R(x, y0, w, hh, { fill: ly[0] === 'steel' ? '#b9c3cc' : '#e8d9c0', w: 1.2 }) + T(x + w / 2, y0 + hh + 14, ly[2], { size: 10 });
        x += w;
      });
      var bw = Math.max(4, d * k), by = y0 + hh / 2;
      s += R(x0 - 10, by - bw / 2, x - x0 + 20, bw, { fill: '#1f2a33' });
      s += T(x + 16, by + 4, (v.kind || '接合具') + ' φ' + d, { a: 'start', size: 10.5 });
      s += L(x0 - 40, y0 + 8, x0 + 10, y0 + 8, { w: 2 }) + T(x0 - 42, y0 + 4, 'Q', { a: 'end', size: 10.5 });
      s += L(x - 10, y0 + hh - 20, x + 40, y0 + hh - 20, { w: 2 }) + T(x + 42, y0 + hh - 16, 'Q', { a: 'start', size: 10.5 });
      s += T(150, 16, form + '（' + ok(v.n, 1) + ' 本、Q = ' + (v.Q != null ? v.Q : '') + ' kN）', { size: 10.5 });
      return [{ title: '接合部の断面（ボルト軸方向）', svg: G.svg(Math.max(x + 100, 330), y0 + hh + 30, s) }];
    },
    inputs: [{ h: '接合具' },
      { key: 'kind', label: '接合具', type: 'sel', options: ['ボルト', 'ドリフトピン', 'ラグスクリュー', '釘'], def: 'ボルト' },
      { key: 'd', label: '径（ラグスクリューは胴部径）', sym: 'd', unit: 'mm', def: 12 },
      { key: 'F', label: '接合具の基準強度', sym: 'F', unit: 'N/mm2', def: 235 },
      { key: 'form', label: '接合形式', type: 'sel', options: TYPES, def: '鋼板挿入 二面せん断' },
      { h: '部材' },
      { key: 'l1', label: '主材厚（鋼板挿入は片側の木材厚）', sym: 'l1', unit: 'mm', def: 50 },
      { key: 'Fe1', label: '主材の支圧強度', sym: 'Fe1', unit: 'N/mm2', def: 25.4 },
      { key: 'l2', label: '側材厚', sym: 'l2', unit: 'mm', def: 30, show: function (v) { return !steel(v); } },
      { key: 'Fe2', label: '側材の支圧強度', sym: 'Fe2', unit: 'N/mm2', def: 25.4, show: function (v) { return !steel(v); } },
      { key: 'tp', label: '鋼板厚', sym: 't', unit: 'mm', def: 12, show: steel },
      { h: '設計' },
      { key: 'n', label: '接合具の本数', sym: 'n', unit: '本', def: 4 },
      { key: 'j', label: '低減係数（多数本など）', sym: 'j', unit: '', def: 1.0 },
      { key: 'term', label: '荷重種別', type: 'sel', options: W.TERMS, def: '短期' },
      { key: 'Q', label: '設計せん断力（接合部全体）', sym: 'Q', unit: 'kN', def: 20 }
    ],
    calc: function (v, K) {
      var d = v.d, Fy = v.F, form = v.form;
      if (!(d > 0) || !(Fy > 0) || !(v.l1 > 0) || !(v.Fe1 > 0)) K.stop('径・基準強度・主材厚・支圧強度を入れてください');
      if (steel(v) && !(v.tp >= d)) K.stop('鋼板厚 t < d（薄い鋼板）は未対応');
      if (!steel(v) && !(v.l2 > 0 && v.Fe2 > 0)) K.stop('側材厚・側材の支圧強度を入れてください');
      if (v.kind === 'ラグスクリュー' && /二面/.test(form)) K.stop('ラグスクリューの二面せん断は未対応');

      K.h('接合具');
      K.txt('形式', v.kind + '、' + form);
      var My = K.v('全塑性モーメント', 'My', Fy * d * d * d / 6, 'N·mm', 'F·d³/6', f(Fy) + '×' + f(d) + '³/6', 'My');

      K.h('降伏せん断耐力（ヨハンセン式、1 本あたり）');
      var modes = [], planes = 1, sq = Math.sqrt;
      function mode(name, val, expr) { modes.push({ n: name, v: val }); K.v(name, 'P', val / 1000, 'kN', expr, '', ''); }
      var l1 = v.l1, Fe1 = v.Fe1;
      if (form === '木材-木材 二面せん断') {
        planes = 2;
        var ls = v.l2, Fs = v.Fe2, lm = l1, Fm = Fe1, b = Fm / Fs;
        K.v('支圧強度比', 'β', b, '', 'Fe1/Fe2', f(Fm) + '/' + f(Fs), 'beta');
        mode('主材の支圧（1 面あたり）', 0.5 * Fm * lm * d, 'Fe1·l1·d/2');
        mode('側材の支圧', Fs * ls * d, 'Fe2·l2·d');
        mode('側材の支圧＋接合具の降伏', Fs * ls * d / (2 + b) * (sq(2 * b * (1 + b) + 4 * b * (2 + b) * My / (Fs * d * ls * ls)) - b), 'Fe2·l2·d/(2+β)·[√(2β(1+β)+4β(2+β)My/(Fe2·d·l2²)) − β]');
        mode('接合具の 2 点降伏', sq(2 * b / (1 + b)) * sq(2 * My * Fs * d), '√(2β/(1+β))·√(2My·Fe2·d)');
      } else if (form === '木材-木材 一面せん断') {
        var t1 = l1, t2 = v.l2, F1 = Fe1, b1 = v.Fe2 / Fe1, r = t2 / t1;
        K.v('支圧強度比', 'β', b1, '', 'Fe2/Fe1', f(v.Fe2) + '/' + f(F1), 'beta');
        mode('主材の支圧', F1 * t1 * d, 'Fe1·l1·d');
        mode('側材の支圧', v.Fe2 * t2 * d, 'Fe2·l2·d');
        mode('両材の支圧（回転）', F1 * t1 * d / (1 + b1) * (sq(b1 + 2 * b1 * b1 * (1 + r + r * r) + b1 * b1 * b1 * r * r) - b1 * (1 + r)), 'Fe1·l1·d/(1+β)·[√(β+2β²(1+r+r²)+β³r²) − β(1+r)]、r=l2/l1');
        mode('主材の支圧＋接合具の降伏', F1 * t1 * d / (2 + b1) * (sq(2 * b1 * (1 + b1) + 4 * b1 * (2 + b1) * My / (F1 * d * t1 * t1)) - b1), 'Fe1·l1·d/(2+β)·[√(2β(1+β)+4β(2+β)My/(Fe1·d·l1²)) − β]');
        mode('側材の支圧＋接合具の降伏', F1 * t2 * d / (1 + 2 * b1) * (sq(2 * b1 * b1 * (1 + b1) + 4 * b1 * (1 + 2 * b1) * My / (F1 * d * t2 * t2)) - b1), 'Fe1·l2·d/(1+2β)·[√(2β²(1+β)+4β(1+2β)My/(Fe1·d·l2²)) − β]');
        mode('接合具の 2 点降伏', sq(2 * b1 / (1 + b1)) * sq(2 * My * F1 * d), '√(2β/(1+β))·√(2My·Fe1·d)');
      } else {
        planes = form === '鋼板挿入 二面せん断' ? 2 : 1;
        mode('木材の支圧' + (planes === 2 ? '（1 面あたり）' : ''), Fe1 * l1 * d, 'Fe1·l1·d');
        mode('木材の支圧＋接合具の 1 点降伏', Fe1 * l1 * d * (sq(2 + 4 * My / (Fe1 * d * l1 * l1)) - 1), 'Fe1·l1·d·[√(2+4My/(Fe1·d·l1²)) − 1]');
        mode('接合具の 2 点降伏', 2 * sq(My * Fe1 * d), '2√(My·Fe1·d)');
      }
      var mn = modes.reduce(function (a, x) { return x.v < a.v ? x : a; });
      K.txt('決まるモード', mn.n);
      var Py = K.v('降伏せん断耐力', 'Py', planes * mn.v / 1000, 'kN', planes === 2 ? '2×min（せん断面 2）' : 'min', '', 'Py');

      K.h('許容せん断耐力（' + v.term + '）');
      var Pa = K.v('1 本の許容せん断耐力', 'Pa', KT[v.term] * Py, 'kN', KE[v.term] + '×Py', KE[v.term] + '×' + f(Py), 'Pa');
      var Pt = K.v('接合部の許容せん断耐力', 'ΣPa', v.n * v.j * Pa, 'kN', 'n·j·Pa', f(v.n) + '×' + f(v.j) + '×' + f(Pa), 'Pt');
      K.v('1 本あたりのせん断力', 'q', v.Q / v.n, 'kN', 'Q/n', f(v.Q) + '/' + f(v.n), 'q1');
      K.check('せん断', v.Q, Pt, 'kN', { key: 'rQ', sym: 'Q/ΣPa' });
    },
    excel: [{
      id: 'weee61300', label: '木接合部の設計.xls（ラグスクリュー）', sheet: 'ラグスクリュー',
      set: function (v) { return { E58: v.Q, E62: v.n }; },
      get: [{ key: 'q1', cell: 'E63', label: '1 本あたりのせん断力' }],
      note: 'エクセルのラグスクリュー耐力は P0.05 = 245ρd²（l/d>10）・24.5ρdl の実験式で、Pa = P0.05/2（短期）。ここでは降伏理論で求めるので耐力は比べない（照合メモ）。'
    }]
  });
})();
