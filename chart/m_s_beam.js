/* Sチャート 4-5 大梁の設計（S規準 2005）
 * チャート8 マニュアル 4-5 の方法：
 *   応力分布：長期は両端 ML（上端引張）と中央 ML（下端引張）を通る放物線、地震時は直線（QE = (ME左 + ME右)/L）。
 *   短期は各位置で長期と地震時の絶対値の和。C の値はこの分布から（端部は lb 離れた位置の曲げを M2、中央は C=1）。
 *   検定：曲げ（軸力があれば (6.1)(6.2)、圧縮は中央部材の fc）、せん断 τ = Q/Aw、曲げとせん断の合成 √(σb² + 3τ²)/ft。
 *   たわみ：δ = 5wl⁴/384EI - (M1+M2)l²/16EI、w = (Q1+Q2)/l、I は中央部材。
 *   幅厚比ランク（技術基準解説書：梁 H 形 フランジ 9・11・15.5、ウェブ 60・65・71 ×√(235/F)）。
 * 未対応：継手部の検定（継手長・フランジ欠損）、2C 組立材、スカラップ・ウェブ有効率、応力ファイルの読込み
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var YN = ['しない', 'する'];
  var POS = ['左端', '中央', '右端'];

  function rank(sec, F) {
    var k = Math.sqrt(235 / F), bf = sec.B / 2 / sec.tf, dw = (sec.H - 2 * sec.tf) / sec.tw;
    var rf = bf <= 9 * k ? 'FA' : bf <= 11 * k ? 'FB' : bf <= 15.5 * k ? 'FC' : 'FD';
    var rw = dw <= 60 * k ? 'FA' : dw <= 65 * k ? 'FB' : dw <= 71 * k ? 'FC' : 'FD';
    return { bf: bf, dw: dw, rf: rf, rw: rw };
  }

  CHART.register({
    id: 's_beam', group: 'S', no: '4-5', title: '大梁の設計',
    ref: 'S規準 2005（5.3〜5.9・6.1・6.2）、技術基準解説書（幅厚比）、チャート8 マニュアル 4-5',
    figure: function (v) {
      var G = CHART.fig;
      return [G.beam({ sup: 'cont', L: v.L, marks: POS, M: { vals: v.ML, label: '長期の曲げモーメント ML（kN·m）' }, title: '梁のモデル（両端：柱）' }), G.steelSec(v.sec[0], '端部の断面'), v.sec[1] !== v.sec[0] ? G.steelSec(v.sec[1], '中央の断面') : null];
    },
    inputs: [
      { h: '基本' },
      { key: 'L', label: '梁の節点間距離', sym: 'L', unit: 'm', def: 7.2 },
      { key: 'sec', label: '部材', type: 'sec', kinds: ['H'], cols: POS, def: ['H-500x200x10x16', 'H-500x200x10x16', 'H-500x200x10x16'] },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SN400B' },
      { key: 'lb', label: '圧縮フランジの支点間距離（0 で fb = ft）', sym: 'lb', unit: 'm', cols: POS, def: [2.4, 2.4, 2.4] },
      { key: 'old', label: '旧規準で計算（H形鋼のみ）', type: 'sel', options: YN, def: 'しない' },
      { h: '応力' },
      { key: 'ML', label: '長期曲げ（端部上端・中央下端引張を正）', sym: 'ML', unit: 'kN·m', cols: POS, def: [120, 80, 120] },
      { key: 'QL', label: '長期せん断力', sym: 'QL', unit: 'kN', cols: ['左端', '右端'], def: [111.1, 111.1] },
      { key: 'ME', label: '地震時曲げ（正で入力）', sym: 'ME', unit: 'kN·m', cols: ['左端', '右端'], def: [150, 150] },
      { key: 'allS', label: '全応力を短期扱いにする', type: 'sel', options: YN, def: 'しない' },
      { key: 'NL', label: '長期軸力（圧縮を正）', sym: 'NL', unit: 'kN', def: 0 },
      { key: 'NE', label: '地震時軸力（圧縮を正）', sym: 'NE', unit: 'kN', def: 0 },
      { key: 'lky', label: '弱軸回りの座屈長（0 で L）', sym: 'lky', unit: 'm', def: 0 },
      { h: 'たわみ' },
      { key: 'dlim', label: 'たわみの制限 δ/L ≦ 1/', def: 300 }
    ],
    calc: function (v, K) {
      var L = v.L;
      if (!(L > 0)) K.stop('L が未入力');
      var secs = [], F = Infinity;
      K.h('断面');
      for (var i = 0; i < 3; i++) {
        if (i > 0 && v.sec[i] === v.sec[i - 1]) { secs.push(secs[i - 1]); continue; }
        K.txt('〈' + POS[i] + '〉', '');
        var o = C.section(K, v.sec[i], v.mat, ['H']); secs.push(o); F = Math.min(F, o.F);
      }
      secs.forEach(function (o, i) {
        var r = rank(o.sec, o.F);
        if (i === 0 || o !== secs[i - 1]) K.txt('幅厚比ランク ' + POS[i], 'フランジ b/tf = ' + f(r.bf) + '（' + r.rf + '）／ウェブ d/tw = ' + f(r.dw) + '（' + r.rw + '）');
        if (i === 1) K.out('rank', '幅厚比ランク（中央）', (r.rf + r.rw === 'FAFA') ? 1 : 0, 'FA/FA=1');
      });

      // 応力分布（M 正＝下端引張）。長期は放物線、地震時は直線（左端を上端引張とする向きと逆向き）
      var MLl = v.ML[0], MLc = v.ML[1], MLr = v.ML[2], MEl = v.ME[0], MEr = v.ME[1];
      function mL(x) { // 放物線：x=0 で -MLl、x=L/2 で MLc、x=L で -MLr
        var t = x / L, a = -MLl, b = MLc, c = -MLr;
        return a * (1 - t) * (1 - 2 * t) + b * 4 * t * (1 - t) + c * t * (2 * t - 1);
      }
      function mE(x, s) { return s * (-MEl * (1 - x / L) + MEr * x / L); } // s=+1：左端上端引張が増える向き
      K.h('設計応力');
      var QE = K.v('地震時せん断力', 'QE', (MEl + MEr) / L, 'kN', '(ME左 + ME右)/L', '(' + f(MEl) + ' + ' + f(MEr) + ')/' + f(L), 'QE');
      var MS = [MLl + MEl, MLc + Math.abs(MEl - MEr) / 2, MLr + MEr];
      K.v('短期曲げ 左端', 'MS', MS[0], 'kN·m', '|ML| + |ME|', f(MLl) + ' + ' + f(MEl));
      K.v('短期曲げ 中央', 'MS', MS[1], 'kN·m', '|ML| + |ME左 − ME右|/2', f(MLc) + ' + |' + f(MEl) + ' − ' + f(MEr) + '|/2');
      K.v('短期曲げ 右端', 'MS', MS[2], 'kN·m', '|ML| + |ME|', f(MLr) + ' + ' + f(MEr));
      var QS = [v.QL[0] + QE, v.QL[1] + QE];
      K.v('短期せん断力 左端', 'QS', QS[0], 'kN', 'QL + QE', f(v.QL[0]) + ' + ' + f(QE));
      K.v('短期せん断力 右端', 'QS', QS[1], 'kN', 'QL + QE', f(v.QL[1]) + ' + ' + f(QE));
      var NS = v.NL + v.NE, allS = v.allS === 'する';

      // 圧縮の fc（中央部材）
      var sc = secs[1].sec, lky = (v.lky > 0 ? v.lky : L) * 1000;
      var lam = Math.max(L * 1000 / sc.ix, lky / sc.iy);
      var fcL = null;
      if (v.NL > 0 || NS > 0) {
        K.h('許容圧縮応力度（中央部材）');
        K.v('細長比', 'λ', lam, '', 'max(L/ix, lky/iy)', 'max(' + f(L * 1000) + '/' + f(sc.ix) + ', ' + f(lky) + '/' + f(sc.iy) + ')');
        fcL = C.fc(K, secs[1].F, lam, 1, 250);
      }

      var worst = { L: 0, S: 0 };
      [['長期', allS ? 1.5 : 1], ['短期', 1.5]].forEach(function (tc) {
        var t = tc[0], kk = tc[1], isS = t === '短期';
        var N = isS ? NS : v.NL;
        for (var i = 0; i < 3; i++) {
          var o = secs[i], sec = o.sec, Fi = o.F, lb = v.lb[i] * 1000;
          K.h(t + ' ' + POS[i]);
          var M = isS ? MS[i] : v.ML[i];
          var Cc = 1, r = null;
          if (lb > 0 && i !== 1) {
            var x0 = i === 0 ? 0 : L, x2 = i === 0 ? Math.min(lb / 1000, L) : Math.max(L - lb / 1000, 0);
            var s = isS ? (i === 0 ? 1 : -1) : 0;
            var m1 = mL(x0) + mE(x0, s), m2 = mL(x2) + mE(x2, s), inner = false;
            for (var j = 1; j < 50; j++) { var xx = x0 + (x2 - x0) * j / 50; if (Math.abs(mL(xx) + mE(xx, s)) > Math.abs(m1) + 1e-9) inner = true; }
            K.v('端部の曲げ', 'M1', m1, 'kN·m');
            K.v('lb 離れた位置の曲げ', 'M2', m2, 'kN·m');
            if (!inner) { var cc = S.C(m1, m2, false); Cc = cc.C; r = cc.r; }
          }
          var ft = Fi / 1.5 * kk;
          var fb = C.fb(K, { sec: sec, F: Fi, kk: kk, lt: lb > 0, lb: lb, C: Cc, r: r, old: v.old === 'する' });
          if (!isS && i === 0) K.out('fbL0', 'fb 長期 左端', fb, 'N/mm2');
          if (!isS && i === 1) K.out('fbL1', 'fb 長期 中央', fb, 'N/mm2');
          var sb = K.v('曲げ応力度', 'σb', M * 1e6 / sec.Zx, 'N/mm2', 'M/Zx', f(M) + '×10⁶/' + f(sec.Zx));
          var ratio = C.combo(K, { label: t + ' ' + POS[i] + ' 曲げ' + (N ? '＋軸力' : ''), N: N, A: secs[1].sec.A, sb: sb, ft: ft, fb: fb,
            fc: fcL == null ? null : fcL * kk, key: (isS ? 'rMS' : 'rML') + i });
          if (i !== 1) {
            var Q = isS ? QS[i / 2] : v.QL[i / 2];
            var tau = K.v('せん断応力度', 'τ', Q * 1000 / sec.Aw, 'N/mm2', 'Q/Aw', f(Q) + '×10³/' + f(sec.Aw) + '（Aw=(H-2tf)tw）');
            var fs = Fi / (1.5 * Math.sqrt(3)) * kk;
            K.check(t + ' ' + POS[i] + ' せん断', tau, fs, 'N/mm2', { key: (isS ? 'rQS' : 'rQL') + i });
            var eq = Math.sqrt(sb * sb + 3 * tau * tau);
            K.v('曲げとせん断の合成応力度', 'σ', eq, 'N/mm2', '√(σb² + 3τ²)', '√(' + f(sb) + '² + 3×' + f(tau) + '²)');
            K.check(t + ' ' + POS[i] + ' 曲げとせん断の合成', eq, ft, 'N/mm2', { key: (isS ? 'rCS' : 'rCL') + i, sym: 'σ/ft' });
          }
        }
      });

      K.h('長期たわみ（中央）');
      var w = K.v('等分布荷重に換算', 'w', (v.QL[0] + v.QL[1]) / L, 'kN/m', '(Q1 + Q2)/l', '(' + f(v.QL[0]) + ' + ' + f(v.QL[1]) + ')/' + f(L));
      var EI = S.E * sc.Ix, Lm = L * 1000;
      var d = K.v('たわみ', 'δ', 5 * w * Math.pow(Lm, 4) / (384 * EI) - (MLl + MLr) * 1e6 * Lm * Lm / (16 * EI), 'mm',
        '5wl⁴/384EI - (M1+M2)l²/16EI', 'I=' + f(sc.Ix / 1e4) + 'cm4', 'delta');
      K.v('', 'δ/L', d / Lm, '', '', '1/' + f(Lm / Math.max(d, 1e-9), 0), 'dL');
      if (v.dlim > 0) K.check('たわみ', d / Lm, 1 / v.dlim, '', { sym: 'δ/L' });
    },
    excel: [{
      id: 'wc15b9d45', label: '鉄骨梁の設計.xls（梁検定(1) 番号1、断面は中央部材で上書き）', sheet: '梁検定(1)',
      set: function (v) {
        var p = S.get(v.sec[1]) || {};
        return {
          E5: v.L * 1000, E6: v.mat, E7: S.F(v.mat, 0), E9: p.A / 100, E10: p.Zx / 1e3, E11: p.ix / 10, E13: p.Af / 100, E14: p.iT / 10,
          E16: p.H, E17: p.H * p.tw / 100, E18: '横座屈考慮する', E19: v.lb[0] * 1000,
          E34: -v.NL, E35: -v.ML[0], F35: v.ML[1], G35: -v.ML[2], E36: v.QL[0], G36: v.QL[1], E37: 0, E38: v.ME[0], G38: v.ME[1], E39: (v.ME[0] + v.ME[1]) / v.L, G39: (v.ME[0] + v.ME[1]) / v.L
        };
      },
      get: [
        { key: 'fbL0', cell: 'E25', label: 'fb 長期（端部）' },
        { key: 'rML0', cell: 'E57', label: '長期 左端 σb/fb' },
        { key: 'rML1', cell: 'F57', label: '長期 中央 σb/fb' },
        { key: 'rQL0', cell: 'E61', label: '長期 左端 τ/fs' }
      ],
      note: 'エクセルは fb が 1 つだけ（旧規準式）、λ = 梁せい/i、Aw = H·tw（照合メモ③）。'
    }]
  });
})();
