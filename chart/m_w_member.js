/* 木造 木-2 木部材の設計（柱・束・引張材）（木質構造設計規準 2006、平12建告1452、令43・95）
 *   座屈：λ = lk/i ≦ 150（柱）、fk = η·fc（λ≦30：1.0、30<λ≦100：1.3−0.01λ、100<λ：3000/λ²）
 *   圧縮＋曲げ σc/fk + σb/fb ≦ 1、引張＋曲げ σt/ft + σb/fb ≦ 1、せん断 1.5Q/A ≦ fs
 *   土台のめり込み：N/Ae ≦ fcv（Ae = 柱断面 − ほぞ、材端は 0.8 倍）
 * 長期・短期を列で並べる。短期の曲げは直接入力か風圧力（単純支持 wBH²/8）。
 * 未対応：2 軸曲げ、変断面、組立柱、横座屈
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, W = C.wood;
  var COLS = ['長期', '短期'];

  C.register({
    id: 'w_member', group: '木造', no: '木-2', title: '木部材の設計（柱・引張材）',
    ref: '木質構造設計規準 2006、平12建告1452、令43・95',
    figure: function (v) {
      var G = CHART.fig, T = G.T, L = G.L, R = G.R, P = G.P, ok = function (x, d) { x = +x; return x > 0 ? x : d; };
      var Lm = ok(v.L, 3), s = '', x = 190, y1 = 50, y2 = 210;
      s += R(x - 9, y1, 18, y2 - y1, { fill: '#e8d9c0' });
      s += L(x - 16, y2, x + 16, y2, { w: 2 }) + L(x - 12, y2 + 4, x + 12, y2 + 4, { w: 0.8 });
      s += L(x, y1 - 32, x, y1 - 2, { w: 2 }) + P('M' + (x - 5) + ' ' + (y1 - 10) + 'L' + x + ' ' + (y1 - 1) + 'L' + (x + 5) + ' ' + (y1 - 10) + 'Z', { fill: '#1f2a33' });
      var N = [].concat(v.N || []);
      s += T(x + 8, y1 - 18, 'N = ' + (N[0] != null ? N[0] : '') + '（長期）/ ' + (N[1] != null ? N[1] : '') + '（短期）kN', { a: 'start', size: 10.5 });
      if (v.wind === 'する') {
        for (var i = 0; i < 6; i++) { var yy = y1 + 10 + i * 24; s += L(x - 90, yy, x - 11, yy, { w: 1 }) + P('M' + (x - 19) + ' ' + (yy - 3.5) + 'L' + (x - 11) + ' ' + yy + 'L' + (x - 19) + ' ' + (yy + 3.5) + 'Z', { fill: '#1f2a33', w: 0.6 }); }
        s += T(4, y1 - 2, 'w = ' + v.ww + ' kN/m2 × ' + v.wB + ' m', { a: 'start', size: 10.5 });
      }
      s += G.dimV(x + 36, y1, y2, 'L = ' + Lm + ' m');
      s += T(x, y2 + 26, '座屈長さ lkx = ' + (v.lkx > 0 ? v.lkx : 'L') + '、lky = ' + (v.lky > 0 ? v.lky : 'L') + ' m', { size: 10.5 });
      return [{ title: '部材のモデル（柱・束・引張材）', svg: G.svg(380, 250, s) }, G.woodSec(ok(v.b, 105), ok(v.h, 105), '曲げは h 方向', '断面')];
    },
    inputs: [{ h: '部材' },
      { key: 'L', label: '部材長さ', sym: 'L', unit: 'm', def: 4.18 },
      { key: 'lkx', label: '座屈長さ（強軸回り、0 で L）', sym: 'lkx', unit: 'm', def: 0 },
      { key: 'lky', label: '座屈長さ（弱軸回り、0 で L）', sym: 'lky', unit: 'm', def: 0 },
      { key: 'b', label: '幅（弱軸方向）', sym: 'b', unit: 'mm', def: 105 },
      { key: 'h', label: 'せい（曲げの方向）', sym: 'h', unit: 'mm', def: 105 },
      { key: 'kA', label: '断面積の低減（欠損）', unit: '', def: 1.0 },
      { key: 'kZ', label: '断面係数の低減（欠損）', unit: '', def: 1.0 },
      { key: 'lamMax', label: '細長比の上限', unit: '', def: 150 },
      { h: '材料' }].concat(W.matInputs({ wsp: 'ひのき' }), [
      { h: '設計応力' },
      { key: 'tL', label: '長期の種別', type: 'sel', options: ['長期', '長期積雪'], def: '長期' },
      { key: 'tS', label: '短期の種別', type: 'sel', options: ['短期', '短期積雪'], def: '短期' },
      { key: 'N', label: '軸力（圧縮を正）', sym: 'N', unit: 'kN', def: [7, 7], cols: COLS },
      { key: 'M', label: '曲げモーメント', sym: 'M', unit: 'kN·m', def: [0, 0], cols: COLS },
      { key: 'Q', label: 'せん断力', sym: 'Q', unit: 'kN', def: [0, 0], cols: COLS },
      { key: 'wind', label: '短期の曲げを風圧力から求める', type: 'sel', options: ['しない', 'する'], def: 'する' },
      { key: 'ww', label: '風圧力', sym: 'w', unit: 'kN/m2', def: 1.2, show: function (v) { return v.wind === 'する'; } },
      { key: 'wB', label: '負担幅', sym: 'B', unit: 'm', def: 0.91, show: function (v) { return v.wind === 'する'; } },
      { h: '土台のめり込み' },
      { key: 'dsp', label: '土台の樹種', type: 'sel', options: ['検討しない'].concat(W.species()), def: '検討しない' },
      { key: 'tw', label: 'ほぞの幅', unit: 'mm', def: 30, show: function (v) { return v.dsp !== '検討しない'; } },
      { key: 'tl', label: 'ほぞの長さ', unit: 'mm', def: 90, show: function (v) { return v.dsp !== '検討しない'; } },
      { key: 'dpos', label: '柱の位置', type: 'sel', options: ['材中間', '材端'], def: '材中間', show: function (v) { return v.dsp !== '検討しない'; } }
    ]),
    calc: function (v, K) {
      var L = v.L, b = v.b, h = v.h;
      if (!(L > 0) || !(b > 0) || !(h > 0)) K.stop('長さ・幅・せいを入れてください');
      if (!(v.kA > 0 && v.kA <= 1) || !(v.kZ > 0 && v.kZ <= 1)) K.stop('低減係数は 0 を超え 1 以下');
      var lkx = v.lkx > 0 ? v.lkx : L, lky = v.lky > 0 ? v.lky : L;

      K.h('材料');
      var m = W.mat(v, K); W.showMat(K, m);
      if (m.gla && b > h) K.stop('異等級構成集成材の幅方向の曲げは未対応（b ≦ h で入力）');

      K.h('断面');
      var s = W.rect(b, h);
      var A = K.v('断面積', 'A', s.A, 'mm2', 'b·h', f(b) + '×' + f(h), 'A');
      var Ae = K.v('有効断面積', 'Ae', v.kA * A, 'mm2', '低減×A', f(v.kA) + '×' + f(A), 'Ae');
      var Ze = K.v('有効断面係数', 'Ze', v.kZ * s.Zx, 'mm3', '低減×b·h²/6', f(v.kZ) + '×' + f(b) + '×' + f(h) + '²/6', 'Ze');
      var lx = K.v('細長比（強軸回り）', 'λx', lkx * 1000 / s.ix, '', 'lkx/ix、ix = h/√12', f(lkx * 1000) + '/' + f(s.ix), 'lamx');
      var ly = K.v('細長比（弱軸回り）', 'λy', lky * 1000 / s.iy, '', 'lky/iy、iy = b/√12', f(lky * 1000) + '/' + f(s.iy), 'lamy');
      var lam = Math.max(lx, ly);
      var anyC = v.N[0] > 0 || v.N[1] > 0;
      if (anyC && v.lamMax > 0) K.judge('細長比', lam <= v.lamMax, 'λ = ' + f(lam) + (lam <= v.lamMax ? ' ≦ ' : ' > ') + f(v.lamMax) + '（令43）', 'jLam');
      var eta = K.v('座屈低減係数', 'η', W.eta(lam), '', W.etaExpr(lam), 'λ=' + f(lam), 'eta');

      var Ms = v.M.slice();
      if (v.wind === 'する') {
        K.h('風圧力による曲げ（短期）');
        Ms[1] = K.v('曲げモーメント', 'M', v.ww * v.wB * L * L / 8, 'kN·m', 'w·B·L²/8', f(v.ww) + '×' + f(v.wB) + '×' + f(L) + '²/8', 'Mw');
        K.v('せん断力', 'Q', v.ww * v.wB * L / 2, 'kN', 'w·B·L/2', f(v.ww) + '×' + f(v.wB) + '×' + f(L) + '/2', 'Qw');
      }
      var Qs = v.Q.slice(); if (v.wind === 'する') Qs[1] = Math.max(Qs[1], v.ww * v.wB * L / 2);

      [0, 1].forEach(function (i) {
        var term = i === 0 ? v.tL : v.tS, tag = i === 0 ? 'L' : 'S', N = v.N[i], M = Math.abs(Ms[i]), Q = Math.abs(Qs[i]);
        if (!N && !M && !Q) return;
        K.h(COLS[i] + '（' + term + '）');
        var a = W.allow(K, m, term, ['fc', 'ft', 'fb', 'fs']);
        var sb = M ? K.v('曲げ応力度', 'σb', M * 1e6 / Ze, 'N/mm2', 'M/Ze', f(M) + '×10⁶/' + f(Ze), 'sb' + tag) : 0;
        if (N > 0) {
          var fk = K.v('許容座屈応力度', 'fk', eta * a.fc, 'N/mm2', 'η·fc', f(eta) + '×' + f(a.fc), 'fk' + tag);
          var sc = K.v('圧縮応力度', 'σc', N * 1000 / Ae, 'N/mm2', 'N/Ae', f(N) + '×10³/' + f(Ae), 'sc' + tag);
          K.v('', 'σc/fk + σb/fb', sc / fk + sb / a.fb, '', '', f(sc) + '/' + f(fk) + ' + ' + f(sb) + '/' + f(a.fb));
          K.check(M ? '圧縮＋曲げ' : '圧縮', sc / fk + sb / a.fb, 1, '', { key: 'r' + tag, sym: 'σc/fk+σb/fb' });
        } else if (N < 0) {
          var st = K.v('引張応力度', 'σt', -N * 1000 / Ae, 'N/mm2', '|N|/Ae', f(-N) + '×10³/' + f(Ae), 'st' + tag);
          K.v('', 'σt/ft + σb/fb', st / a.ft + sb / a.fb, '', '', f(st) + '/' + f(a.ft) + ' + ' + f(sb) + '/' + f(a.fb));
          K.check(M ? '引張＋曲げ' : '引張', st / a.ft + sb / a.fb, 1, '', { key: 'r' + tag, sym: 'σt/ft+σb/fb' });
        } else if (M) K.check('曲げ', sb, a.fb, 'N/mm2', { key: 'r' + tag, sym: 'σb/fb' });
        if (Q) {
          var tau = K.v('せん断応力度', 'τ', 1.5 * Q * 1000 / Ae, 'N/mm2', '1.5Q/Ae', '1.5×' + f(Q) + '×10³/' + f(Ae), 'tau' + tag);
          K.check('せん断', tau, a.fs, 'N/mm2', { key: 'rQ' + tag, sym: 'τ/fs' });
        }
      });

      if (v.dsp !== '検討しない') {
        K.h('土台のめり込み（' + v.dsp + '）');
        var Fcv = W.SP[v.dsp][1], kp = v.dpos === '材端' ? 0.8 : 1.0;
        K.v('土台のめり込みの基準強度', 'Fcv', Fcv, 'N/mm2', '告示1452 第六号', '', 'dFcv');
        var Acv = K.v('有効めり込み面積', 'Acv', A - v.tw * v.tl, 'mm2', 'A − ほぞ', f(A) + ' − ' + f(v.tw) + '×' + f(v.tl), 'Acv');
        if (!(Acv > 0)) K.stop('ほぞが柱断面より大きい');
        if (kp !== 1) K.note('材端のめり込みは 0.8 倍');
        [0, 1].forEach(function (i) {
          var N = v.N[i], term = i === 0 ? v.tL : v.tS, tag = i === 0 ? 'L' : 'S';
          if (!(N > 0)) return;
          var fcv = K.v('許容めり込み応力度（' + term + '）', 'fcv', W.kcv(term) * kp * Fcv, 'N/mm2', W.kcvExpr(term) + (kp !== 1 ? '×0.8' : '') + '·Fcv', W.kcvExpr(term) + (kp !== 1 ? '×0.8' : '') + '×' + f(Fcv), 'fcv' + tag);
          var scv = K.v('めり込み応力度（' + COLS[i] + '）', 'σcv', N * 1000 / Acv, 'N/mm2', 'N/Acv', f(N) + '×10³/' + f(Acv), 'scv' + tag);
          K.check('めり込み（' + COLS[i] + '）', scv, fcv, 'N/mm2', { key: 'rCV' + tag, sym: 'σcv/fcv' });
        });
      }
    },
    excel: [{
      id: 'wd54bc168', label: '木部材の設計.xls（柱の算定A 10 行目）', sheet: '柱の算定A',
      set: function (v) {
        var K = new C.Calc(), m = W.mat(v, K);
        return {
          D10: v.L, E10: v.N[0], F10: v.wB, G10: v.ww * 1000,
          "柱!C18": 'A', "柱!D18": v.b, "柱!E18": v.h,
          "柱!G9": m.Fc, "柱!H9": m.Ft, "柱!I9": m.Fb, "柱!J9": m.Fs
        };
      },
      get: [
        { key: 'lamx', cell: 'N10', label: '細長比 λ' },
        { key: 'Mw', cell: 'H10', label: '風圧による M' },
        { key: 'scL', cell: 'O10', label: 'σc' },
        { key: 'fkL', cell: 'R10', label: '長期 fk' },
        { key: 'fkS', cell: 'S10', label: '短期 fk' },
        { key: 'rL', cell: 'U10', label: '長期 検定比' },
        { key: 'rS', cell: 'V10', label: '短期 検定比' }
      ],
      note: '座屈長さ＝L、短期軸力＝長期軸力、風圧で比較。エクセルの λ は強軸の i（正方形なら同じ）。'
    }, {
      id: 'wd54bc168', label: '木部材の設計.xls（めり込み 7 行目）', sheet: 'めり込み',
      set: function (v) {
        var Fcv = W.SP[v.dsp] ? W.SP[v.dsp][1] : 0;
        return { E7: v.N[0], F7: v.N[1] - v.N[0], G7: 0, H7: v.b * v.h - v.tw * v.tl, L7: Fcv };
      },
      get: [
        { key: 'scvL', cell: 'I7', label: '長期 σcv' },
        { key: 'fcvL', cell: 'M7', label: '長期 fcv' },
        { key: 'rCVL', cell: 'O7', label: '長期 検定比' },
        { key: 'fcvS', cell: 'N7', label: '短期 fcv' },
        { key: 'rCVS', cell: 'P7', label: '短期 検定比' }
      ],
      note: '土台の樹種を選び、材中間で比較。エクセルは長期 fcv を 1.1Fcv/3 としている（告示1452 第六号は 1.5Fcv/3）。'
    }]
  });
})();
