/* 木造 木-4 重ね梁の設計（木質構造接合部設計マニュアル 重ね梁：不完全合成梁、上下フランジ対称・単純梁等分布）
 *   接合剛性 Γ = n·Kx/s（同位置 n 本、ピッチ s）
 *   K = 1/(1 + 2ΣEI/(H²·E·Af))、λ = √(Γ·H²/(K·ΣEI))
 *   たわみ δ = 5wL⁴/(384·Cul·ΣEI)、Cul = 1/{1 − (1 − 48/(5λ²L²) + 384/(5λ⁴L⁴))K + 384K/(5λ⁴L⁴·cosh(λL/2))}
 *   長期の弾性限界荷重 LWa = min（接合具のせん断 LWs、下フランジの引張 LWf、ウェブの曲げ LWw）≧ w
 * 未対応：上下非対称、集中荷重、連続梁
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, W = C.wood;

  C.register({
    id: 'w_layered', group: '木造', no: '木-4', title: '重ね梁の設計',
    ref: '木質構造接合部設計マニュアル（重ね梁）、平12建告1459',
    figure: function (v) {
      var G = CHART.fig, T = G.T, R = G.R, ok = function (x, d) { x = +x; return x > 0 ? x : d; };
      var bf = ok(v.bf, 210), hf = ok(v.hf, 105), bw = ok(v.bw, 105), hw = ok(v.hw, 210), nw = Math.max(1, Math.round(ok(v.nw, 1)));
      var out = [G.beam({ sup: 'simple', L: v.L, w: 'w = ' + v.wa + ' kN/m2 × ' + v.B + ' m', title: '梁のモデル（単純梁）' })];
      var tot = hf + hw, k = Math.min(160 / tot, 150 / bf), x0 = 60, y0 = 20, s = '';
      s += R(x0, y0, bf * k, hf * k, { fill: '#e8d9c0', w: 1.4 });
      var gap = Math.max(0, (bf - bw * nw) / (nw + 1));
      for (var i = 0; i < nw; i++) { var wx = x0 + (gap + i * (bw + gap)) * k; s += R(wx, y0 + hf * k, bw * k, hw * k, { fill: '#e8d9c0', w: 1.4 }); }
      s += G.dimH(x0, x0 + bf * k, y0 + tot * k + 22, 'bf = ' + bf) + G.dimV(x0 - 14, y0, y0 + hf * k, 'hf = ' + hf) + G.dimV(x0 - 14, y0 + hf * k, y0 + tot * k, 'hw = ' + hw);
      s += T(x0 + bf * k + 10, y0 + hf * k / 2 + 4, 'フランジ', { a: 'start', size: 10.5 });
      s += T(x0 + bf * k + 10, y0 + hf * k + 16, 'ウェブ bw = ' + bw + ' × ' + nw + ' 枚', { a: 'start', size: 10.5 });
      out.push({ title: '断面（T・I 形の重ね梁）', svg: G.svg(x0 + bf * k + 150, tot * k + 56, s) });
      return out;
    },
    inputs: [{ h: '荷重・スパン' },
      { key: 'wa', label: '床荷重（TL）', sym: 'w', unit: 'kN/m2', def: 2.15 },
      { key: 'B', label: '負担幅', sym: 'B', unit: 'm', def: 1.2 },
      { key: 'L', label: 'スパン', sym: 'L', unit: 'm', def: 6.0 },
      { h: '断面' },
      { key: 'bf', label: 'フランジ幅', sym: 'bf', unit: 'mm', def: 210 },
      { key: 'hf', label: 'フランジせい', sym: 'hf', unit: 'mm', def: 105 },
      { key: 'bw', label: 'ウェブ幅', sym: 'bw', unit: 'mm', def: 105 },
      { key: 'hw', label: 'ウェブせい', sym: 'hw', unit: 'mm', def: 210 },
      { key: 'nw', label: 'ウェブの数', unit: '', def: 1 },
      { key: 'H', label: 'フランジ中心間距離（0 で hw+hf）', sym: 'H', unit: 'mm', def: 0 },
      { h: '材料' }].concat(W.matInputs({ wsp: 'すぎ' }), [
      { h: 'つなぎの接合具' },
      { key: 'Kx', label: 'すべり係数（1 本）', sym: 'Kx', unit: 'N/mm', def: 1570 },
      { key: 'Py', label: '降伏せん断耐力（1 本）', sym: 'jFs', unit: 'N', def: 4870 },
      { key: 's', label: 'ピッチ', sym: 's', unit: 'mm', def: 200 },
      { key: 'n', label: '同位置の本数', sym: 'n', unit: '本', def: 2 },
      { h: 'たわみ' },
      { key: 'cr', label: '変形増大係数', unit: '', def: 2 },
      { key: 'dlim', label: 'たわみの制限 δ/L ≦ 1/', def: 250 }
    ]),
    calc: function (v, K) {
      var L = v.L * 1000, bf = v.bf, hf = v.hf, bw = v.bw, hw = v.hw;
      if (!(L > 0 && bf > 0 && hf > 0 && bw > 0 && hw > 0)) K.stop('スパン・断面を入れてください');
      if (!(v.Kx > 0 && v.Py > 0 && v.s > 0 && v.n > 0)) K.stop('接合具のすべり係数・耐力・ピッチ・本数を入れてください');
      K.h('材料');
      var m = W.mat(v, K); W.showMat(K, m);
      var E = m.E;

      K.h('断面');
      var w = K.v('線荷重', 'w', v.wa * v.B, 'kN/m', 'w·B', f(v.wa) + '×' + f(v.B), 'w');
      var H = v.H > 0 ? v.H : hw + hf;
      K.v('フランジ中心間距離', 'H', H, 'mm', v.H > 0 ? '入力' : 'hw + hf', v.H > 0 ? '' : f(hw) + ' + ' + f(hf), 'H');
      var Af = K.v('フランジ断面積（1 枚）', 'Af', bf * hf, 'mm2', 'bf·hf', f(bf) + '×' + f(hf), 'Af');
      var If = bf * Math.pow(hf, 3) / 12, Iw = bw * Math.pow(hw, 3) / 12;
      var EI = K.v('各材の曲げ剛性の和', 'ΣEI', E * (2 * If + v.nw * Iw), 'N·mm2', 'E(2·bf·hf³/12 + nw·bw·hw³/12)', f(E) + '×(2×' + f(If) + ' + ' + f(v.nw) + '×' + f(Iw) + ')', 'EI');

      K.h('合成の係数');
      var G = K.v('接合剛性', 'Γ', v.n * v.Kx / v.s, 'N/mm2', 'n·Kx/s', f(v.n) + '×' + f(v.Kx) + '/' + f(v.s), 'Gam');
      var k = K.v('', 'K', 1 / (1 + 2 * EI / (H * H * E * Af)), '', '1/(1 + 2ΣEI/(H²·E·Af))', '', 'K');
      var lam = K.v('', 'λ', Math.sqrt(G * H * H / (k * EI)), '1/mm', '√(Γ·H²/(K·ΣEI))', '', 'lam');
      var lL = lam * L, ch = Math.cosh(lL / 2);
      var Cul = K.v('剛性の係数', 'Cul', 1 / (1 - (1 - 48 / (5 * lL * lL) + 384 / (5 * Math.pow(lL, 4))) * k + 384 * k / (5 * Math.pow(lL, 4) * ch)), '',
        '1/{1 − (1 − 48/(5λ²L²) + 384/(5λ⁴L⁴))K + 384K/(5λ⁴L⁴·cosh(λL/2))}', 'λL=' + f(lL), 'Cul');

      K.h('たわみ（告示1459）');
      var de = K.v('弾性たわみ', 'δe', 5 * w * Math.pow(L, 4) / (384 * Cul * EI), 'mm', '5wL⁴/(384·Cul·ΣEI)', '5×' + f(w) + '×' + f(L) + '⁴/(384×' + f(Cul) + '×' + f(EI) + ')', 'de');
      var Ifull = 2 * If + v.nw * Iw + Af * H * H / 2;
      K.v('（参考）一体とみなした弾性たわみ', 'δ∞', 5 * w * Math.pow(L, 4) / (384 * E * Ifull), 'mm', '5wL⁴/(384·E·I∞)、I∞ = ΣI + Af·H²/2', '', 'dfull');
      var d = K.v('たわみ（変形増大係数を乗じた値）', 'δ', v.cr * de, 'mm', '変形増大係数×δe', f(v.cr) + '×' + f(de), 'delta');
      K.v('', 'δ/L', d / L, '', '', '1/' + f(L / Math.max(d, 1e-9), 0), 'dL');
      if (v.dlim > 0) K.check('たわみ', d / L, 1 / v.dlim, '', { key: 'rD', sym: 'δ/L' });

      K.h('長期の弾性限界荷重');
      var a = W.allow(K, m, '長期', ['ft', 'fb']);
      var th = Math.tanh(lL / 2) / lam, cc = (1 - ch) / (lam * lam * ch);
      var LWs = K.v('接合具のせん断で決まる', 'LWs', H / k / (L / 2 - th) * 1.1 / 2 * v.n * v.Py / v.s, 'kN/m',
        'H/K/(L/2 − tanh(λL/2)/λ)·1.1/2·n·jFs/s', '', 'LWs');
      var LWf = K.v('下フランジの引張で決まる', 'LWf', a.ft / (k * (1 / (H * Af) - E * hf / EI) * cc + L * L / 8 * (k / (H * Af) - (k - 1) * E * hf / (2 * EI))), 'kN/m',
        'ft/{K(1/(H·Af) − E·hf/ΣEI)(1 − cosh)/(λ²cosh) + L²/8·(K/(H·Af) − (K−1)E·hf/(2ΣEI))}', '', 'LWf');
      var LWw = K.v('ウェブの曲げで決まる', 'LWw', 2 * EI * a.fb / (E * hw * (-k * cc + (1 - k) * L * L / 8)), 'kN/m',
        '2ΣEI·fb/{E·hw(−K(1 − cosh)/(λ²cosh) + (1−K)L²/8)}', '', 'LWw');
      var LWa = K.v('弾性限界荷重', 'LWa', Math.min(LWs, LWf, LWw), 'kN/m', 'min(LWs, LWf, LWw)', '', 'LWa');
      K.check('荷重', w, LWa, 'kN/m', { key: 'rW', sym: 'w/LWa' });
    },
    excel: [{
      id: 'w46617252', label: '重ね梁検討書.xlsx', sheet: 'Sheet1',
      set: function (v) {
        var K = new C.Calc(), m = W.mat(v, K);
        return {
          C6: v.wa, C7: v.B, I6: v.L * 1000, D12: m.E / 100, D13: v.bf, F13: v.hf, D14: v.bw, F14: v.hw, D15: 2, G15: v.nw,
          D17: m.Fb, D18: m.Ft, J18: v.H > 0 ? v.H : v.hw + v.hf, D23: v.Kx, D24: v.Py, E22: v.s, D26: v.n
        };
      },
      get: [
        { key: 'K', cell: 'D30', label: 'K' },
        { key: 'lam', cell: 'G30', label: 'λ' },
        { key: 'Cul', cell: 'D34', label: 'Cul' },
        { key: 'de', cell: 'G34', label: '弾性たわみ δ' },
        { key: 'LWs', cell: 'F40', label: 'LWs' },
        { key: 'LWf', cell: 'F41', label: 'LWf' },
        { key: 'LWw', cell: 'F42', label: 'LWw' },
        { key: 'LWa', cell: 'J41', label: 'LWa' }
      ],
      note: 'エクセルは接合剛性を Kx/(n·s)、LWs を jFs/s としている（同位置 n 本なら n·Kx/s・n·jFs/s）。n=1 なら一致。'
    }]
  });
})();
