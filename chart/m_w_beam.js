/* 木造 木-1 木梁の設計（木質構造設計規準 2006、平12建告1452・1459、グレー本）
 *   曲げ σb = M/Ze ≦ fb（Ze = 欠損を考慮した有効断面係数）
 *   せん断 τ = 1.5Q/Ae ≦ fs（長方形断面）
 *   たわみ δ = 弾性たわみ × 変形増大係数 2（告示1459）≦ L/250
 *   支点のめり込み σcv = R/Acv ≦ fcv（材端は 0.8 倍）
 * 未対応：横座屈、切欠きのある梁の割裂、変断面・連続梁
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, W = C.wood;
  var LOADS = ['床荷重×負担幅', '線荷重', '応力を直接入力'];
  var byArea = function (v) { return v.load === '床荷重×負担幅'; };
  var byLine = function (v) { return v.load === '線荷重'; };
  var direct = function (v) { return v.load === '応力を直接入力'; };

  C.register({
    id: 'w_beam', group: '木造', no: '木-1', title: '木梁の設計',
    ref: '木質構造設計規準 2006、平12建告1452・1459',
    figure: function (v) {
      var G = CHART.fig, cant = v.sup === '片持ち梁', byA = v.load === '床荷重×負担幅';
      var wl = v.load === '床荷重×負担幅' ? 'w = ' + v.wa + ' kN/m2 × ' + v.B + ' m' : (v.w != null && v.load !== '応力を直接入力' ? 'w = ' + v.w + ' kN/m' : '');
      return [G.beam({ sup: cant ? 'cant' : 'simple', L: v.L, w: wl, P: v.P > 0 ? 'P = ' + v.P + ' kN' : '', title: '梁のモデル（' + v.sup + '）' }), G.woodSec(v.b, v.h, '', '断面')];
    },
    inputs: [{ h: '部材' },
      { key: 'sup', label: '支持条件', type: 'sel', options: ['単純梁', '片持ち梁'], def: '単純梁' },
      { key: 'L', label: 'スパン', sym: 'L', unit: 'm', def: 3.5 },
      { key: 'b', label: '幅', sym: 'b', unit: 'mm', def: 105 },
      { key: 'h', label: 'せい', sym: 'h', unit: 'mm', def: 240 },
      { h: '材料' }].concat(W.matInputs({ wsp: 'べいまつ' }), [
      { key: 'term', label: '荷重種別', type: 'sel', options: W.TERMS, def: '長期' },
      { h: '荷重' },
      { key: 'load', label: '荷重の入力', type: 'sel', options: LOADS, def: '床荷重×負担幅' },
      { key: 'wa', label: '床荷重（応力用）', sym: 'wL', unit: 'kN/m2', def: 1.7, show: byArea },
      { key: 'wda', label: '床荷重（たわみ用）', sym: 'wd', unit: 'kN/m2', def: 1.1, show: byArea },
      { key: 'B', label: '負担幅', sym: 'B', unit: 'm', def: 2.73, show: byArea },
      { key: 'w', label: '線荷重（応力用）', sym: 'w', unit: 'kN/m', def: 4.64, show: byLine },
      { key: 'wd', label: '線荷重（たわみ用）', sym: 'wd', unit: 'kN/m', def: 3.0, show: byLine },
      { key: 'P', label: '集中荷重（単純梁は中央、片持ちは先端）', sym: 'P', unit: 'kN', def: 0, show: function (v) { return !direct(v); } },
      { key: 'Md', label: '設計曲げモーメント', sym: 'M', unit: 'kN·m', def: 0, show: direct },
      { key: 'Qd', label: '設計せん断力', sym: 'Q', unit: 'kN', def: 0, show: direct },
      { key: 'dd', label: '弾性たわみ（0 で検討しない）', sym: 'δe', unit: 'mm', def: 0, show: direct },
      { h: '欠損・低減' },
      { key: 'kZ', label: '断面係数の低減（仕口・欠損）', unit: '', def: 1.0 },
      { key: 'kA', label: 'せん断断面積の低減（欠込み）', unit: '', def: 1.0 },
      { key: 'kI', label: '断面二次モーメントの低減', unit: '', def: 1.0 },
      { key: 'kb', label: 'Fb の係数（並列材 1.25・寸法調整）', unit: '', def: 1.0 },
      { h: 'たわみ' },
      { key: 'cr', label: '変形増大係数', unit: '', def: 2 },
      { key: 'dlim', label: 'たわみの制限 δ/L ≦ 1/', def: 250 },
      { key: 'dmax', label: 'たわみの上限（0 で無し）', unit: 'mm', def: 0 },
      { h: '支点のめり込み' },
      { key: 'lc', label: '支持長さ（0 で検討しない）', unit: 'mm', def: 0 },
      { key: 'bc', label: '支持幅（0 で梁幅）', unit: 'mm', def: 0 },
      { key: 'pos', label: '支持位置', type: 'sel', options: ['材端', '材中間'], def: '材端' }
    ]),
    calc: function (v, K) {
      var L = v.L, b = v.b, h = v.h, cant = v.sup === '片持ち梁';
      if (!(L > 0) || !(b > 0) || !(h > 0)) K.stop('スパン・幅・せいを入れてください');
      if (!(v.kZ > 0 && v.kZ <= 1) || !(v.kA > 0 && v.kA <= 1) || !(v.kI > 0 && v.kI <= 1)) K.stop('低減係数は 0 を超え 1 以下');

      K.h('材料');
      var m = W.mat(v, K); W.showMat(K, m);

      K.h('断面');
      var s = W.rect(b, h);
      K.v('断面積', 'A', s.A, 'mm2', 'b·h', f(b) + '×' + f(h), 'A');
      var Ze = K.v('有効断面係数', 'Ze', v.kZ * s.Zx, 'mm3', '低減×b·h²/6', f(v.kZ) + '×' + f(b) + '×' + f(h) + '²/6', 'Ze');
      var Ae = K.v('有効断面積（せん断）', 'Ae', v.kA * s.A, 'mm2', '低減×b·h', f(v.kA) + '×' + f(b) + '×' + f(h), 'Ae');
      var Ie = K.v('断面二次モーメント', 'Ie', v.kI * s.Ix, 'mm4', '低減×b·h³/12', f(v.kI) + '×' + f(b) + '×' + f(h) + '³/12', 'Ie');

      K.h('設計応力（' + v.sup + '）');
      var M, Q, R, de = null, w = 0, wd = 0, P = v.P;
      if (direct(v)) {
        M = K.v('設計曲げモーメント', 'M', Math.abs(v.Md), 'kN·m', '直接入力', '', 'M');
        Q = K.v('設計せん断力', 'Q', Math.abs(v.Qd), 'kN', '直接入力', '', 'Q');
        R = Q; if (v.dd > 0) de = v.dd;
      } else {
        if (byArea(v)) {
          w = K.v('線荷重（応力用）', 'w', v.wa * v.B, 'kN/m', 'wL·B', f(v.wa) + '×' + f(v.B), 'w');
          wd = K.v('線荷重（たわみ用）', 'wd', v.wda * v.B, 'kN/m', 'wd·B', f(v.wda) + '×' + f(v.B), 'wd');
        } else { w = v.w; wd = v.wd; K.v('線荷重（応力用）', 'w', w, 'kN/m', '入力', '', 'w'); K.v('線荷重（たわみ用）', 'wd', wd, 'kN/m', '入力', '', 'wd'); }
        if (cant) {
          M = K.v('設計曲げモーメント（固定端）', 'M', w * L * L / 2 + P * L, 'kN·m', 'wL²/2 + PL', f(w) + '×' + f(L) + '²/2 + ' + f(P) + '×' + f(L), 'M');
          Q = K.v('設計せん断力（固定端）', 'Q', w * L + P, 'kN', 'wL + P', f(w) + '×' + f(L) + ' + ' + f(P), 'Q');
        } else {
          M = K.v('設計曲げモーメント（中央）', 'M', w * L * L / 8 + P * L / 4, 'kN·m', 'wL²/8 + PL/4', f(w) + '×' + f(L) + '²/8 + ' + f(P) + '×' + f(L) + '/4', 'M');
          Q = K.v('設計せん断力（端部）', 'Q', w * L / 2 + P / 2, 'kN', 'wL/2 + P/2', f(w) + '×' + f(L) + '/2 + ' + f(P) + '/2', 'Q');
        }
        R = Q;
        var EI = m.E * Ie, Lm = L * 1000;
        if (cant) de = K.v('弾性たわみ（先端）', 'δe', wd * Math.pow(Lm, 4) / (8 * EI) + P * 1000 * Math.pow(Lm, 3) / (3 * EI), 'mm', 'wd·L⁴/(8EI) + P·L³/(3EI)', 'E=' + f(m.E) + ', Ie=' + f(Ie / 1e4) + 'cm4', 'de');
        else de = K.v('弾性たわみ（中央）', 'δe', 5 * wd * Math.pow(Lm, 4) / (384 * EI) + P * 1000 * Math.pow(Lm, 3) / (48 * EI), 'mm', '5wd·L⁴/(384EI) + P·L³/(48EI)', 'E=' + f(m.E) + ', Ie=' + f(Ie / 1e4) + 'cm4', 'de');
      }

      K.h('許容応力度（' + v.term + '）');
      var a = W.allow(K, m, v.term, ['fb', 'fs'], { kb: v.kb });

      K.h('断面検定');
      var sb = K.v('曲げ応力度', 'σb', M * 1e6 / Ze, 'N/mm2', 'M/Ze', f(M) + '×10⁶/' + f(Ze), 'sb');
      K.check('曲げ', sb, a.fb, 'N/mm2', { key: 'rM', sym: 'σb/fb' });
      var tau = K.v('せん断応力度', 'τ', 1.5 * Q * 1000 / Ae, 'N/mm2', '1.5Q/Ae', '1.5×' + f(Q) + '×10³/' + f(Ae), 'tau');
      K.check('せん断', tau, a.fs, 'N/mm2', { key: 'rS', sym: 'τ/fs' });

      if (de != null) {
        K.h('たわみ（告示1459）');
        var d = K.v('たわみ（変形増大係数を乗じた値）', 'δ', v.cr * de, 'mm', '変形増大係数×δe', f(v.cr) + '×' + f(de), 'delta');
        var span = (cant ? 2 : 1) * L * 1000;
        K.v('', 'δ/L', d / span, '', cant ? 'δ/(2L)（片持ちは 2L で比べる）' : '', '1/' + f(span / Math.max(d, 1e-9), 0), 'dL');
        if (v.dlim > 0) K.check('たわみ', d / span, 1 / v.dlim, '', { key: 'rD', sym: 'δ/L' });
        if (v.dmax > 0) K.check('たわみの上限', d, v.dmax, 'mm', { key: 'rDmax', sym: 'δ' });
      }

      if (v.lc > 0) {
        K.h('支点のめり込み');
        var bc = v.bc > 0 ? Math.min(v.bc, b) : b, kp = v.pos === '材端' ? 0.8 : 1.0;
        var Acv = K.v('めり込み面積', 'Acv', bc * v.lc, 'mm2', '支持幅×支持長さ', f(bc) + '×' + f(v.lc), 'Acv');
        var fcv = W.allow(K, m, v.term, ['fcv'], { kcv: kp }).fcv;
        if (kp !== 1) K.note('材端のめり込みは 0.8 倍');
        var scv = K.v('めり込み応力度', 'σcv', R * 1000 / Acv, 'N/mm2', 'R/Acv', f(R) + '×10³/' + f(Acv), 'scv');
        K.check('めり込み', scv, fcv, 'N/mm2', { key: 'rCV', sym: 'σcv/fcv' });
      }
    },
    excel: [{
      id: 'w15421ace', label: '梁の略算.xls（梁の算定 9 行目）', sheet: '梁の算定',
      set: function (v) {
        var K = new C.Calc(), m = W.mat(v, K);
        return {
          C9: v.L, D9: v.load === '床荷重×負担幅' ? v.B : 1, E9: (v.load === '床荷重×負担幅' ? v.wa : v.w) * 1000, F9: (v.load === '床荷重×負担幅' ? v.wda : v.wd) * 1000,
          "梁!C23": 'B', "梁!D23": v.b, "梁!E23": v.h, "梁!K23": v.kZ, "梁!L23": v.kb,
          "梁!F10": m.E / 100, "梁!G10": m.Fc, "梁!H10": m.Ft, "梁!I10": m.Fb, "梁!J10": m.Fs
        };
      },
      get: [
        { key: 'M', cell: 'G9', label: '曲げ ML' },
        { key: 'Q', cell: 'H9', label: 'せん断 QL' },
        { key: 'sb', cell: 'M9', label: '曲げ応力度 σb' },
        { key: 'rM', cell: 'Q9', label: '曲げ 検定比' },
        { key: 'rS', cell: 'R9', label: 'せん断 検定比' },
        { key: 'delta', cell: 'T9', label: 'クリープたわみ', scale: 10 }
      ],
      note: '単純梁・集中荷重なし・低減 1.0 で比較。せん断はエクセルが τ=Q/(0.5A)=2Q/A（規準は 1.5Q/A）のため 4/3 倍。エクセルは I にも Z の低減を乗じる。'
    }, {
      id: 'w7a6dc810', label: '梁の超略算シート.xlsx（15 行目）', sheet: '梁の算定',
      set: function (v) {
        var K = new C.Calc(), m = W.mat(v, K), area = v.load === '床荷重×負担幅';
        return {
          D15: 'すぎ製材', E15: v.b, F15: v.h, G15: (area ? v.B : 1) * 1000, H15: v.L,
          I15: (area ? v.wa : v.w) * 1000, J15: (area ? v.wda : v.wd) * 1000, R15: v.kZ, S15: v.kb, T15: v.kI,
          C51: m.E / 100, D51: m.Fb
        };
      },
      get: [
        { key: 'M', cell: 'K15', label: '曲げ ML' },
        { key: 'rM', cell: 'W15', label: '曲げ 検定比' },
        { key: 'delta', cell: 'Y15', label: 'クリープたわみ', scale: 10 }
      ],
      note: '単純梁・集中荷重なしで比較。エクセルの σb は低減前の Z で計算し fb 側に低減を乗じる（kZ=1 なら同じ）。エクセルの材料表「すぎ製材」の Fb=17.7 は Fc の値（照合メモ）。'
    }]
  });
})();
