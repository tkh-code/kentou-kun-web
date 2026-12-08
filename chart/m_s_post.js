/* Sチャート 4-2 間柱の設計（S規準 2005）
 * チャート8 マニュアル 4-2 の方法：設計曲げは部材中央（または最大値）。λx = lkx/ix、λy = lky/iy。
 *   許容曲げ応力度の lb には座屈長さを使う（強軸方向荷重のとき lky）。横座屈を考慮しないときは fb = ft。
 *   端部ボルトは せん断力と軸力の合力。
 * 未対応：組立材（2[・2C・2L・2CT）、山形鋼・CT、荷重形の一般形（等分布＋中央集中のみ）
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var YN = ['しない', 'する'];

  CHART.register({
    id: 's_post', group: 'S', no: '4-2', title: '間柱の設計',
    ref: 'S規準 2005（5.3〜5.9・6.1・6.2・表5.2）、チャート8 マニュアル 4-2',
    figure: function (v) {
      var G = CHART.fig, dir = v.direct === 'する';
      return [G.beam({ sup: 'simple', L: v.L, w: !dir && +v.w ? 'w = ' + v.w + ' kN/m' : null, P: !dir && +v.P ? 'P = ' + v.P + ' kN' : null, title: '間柱のモデル（両端ピン、' + (v.dir || '') + '）　N = ' + (v.N || 0) + ' kN' }), G.steelSec(v.sec, '断面（' + (v.dir || '') + 'に荷重）')];
    },
    inputs: [
      { h: '基本' },
      { key: 'L', label: '部材の節点間長さ', sym: 'L', unit: 'm', def: 4.15 },
      { key: 'lkx', label: '座屈長さ（強軸回り）', sym: 'lkx', unit: 'm', def: 4.15 },
      { key: 'lky', label: '座屈長さ（弱軸回り）', sym: 'lky', unit: 'm', def: 4.15, note: '強軸方向荷重の fb の lb にも使う' },
      { key: 'sec', label: '部材', type: 'sec', kinds: ['H', 'CH', 'LC', 'BOX', 'PIPE'], def: '□-100x100x6' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'STKR400' },
      { key: 'term', label: '荷重種別', type: 'sel', options: ['長期', '短期'], def: '短期' },
      { key: 'dir', label: '荷重方向', type: 'sel', options: ['強軸方向', '弱軸方向'], def: '強軸方向' },
      { h: '荷重' },
      { key: 'direct', label: 'すべての設計応力を直接入力する', type: 'sel', options: YN, def: 'しない' },
      { key: 'w', label: '等分布荷重', sym: 'w', unit: 'kN/m', def: 2.128, show: function (v) { return v.direct !== 'する'; } },
      { key: 'P', label: '集中荷重（中央）', sym: 'P', unit: 'kN', def: 0, show: function (v) { return v.direct !== 'する'; } },
      { key: 'Md', label: '設計曲げモーメント', sym: 'M', unit: 'kN·m', def: 0, show: function (v) { return v.direct === 'する'; } },
      { key: 'Qd', label: '設計せん断力', sym: 'Q', unit: 'kN', def: 0, show: function (v) { return v.direct === 'する'; } },
      { key: 'N', label: '軸力（圧縮を正）', sym: 'N', unit: 'kN', def: 5.81 },
      { h: '許容曲げ応力度' },
      { key: 'lt', label: '横座屈を考慮', type: 'sel', options: YN, def: 'する' },
      { key: 'brace', label: '断面検定位置に座屈止めがある', type: 'sel', options: YN, def: 'しない' },
      { key: 'old', label: '旧規準で計算（H形鋼のみ）', type: 'sel', options: YN, def: 'しない' },
      { h: '端部ボルト' },
      { key: 'bolt', label: '使用ボルト', type: 'sel', options: ['なし', '中ボルト', 'F8T', 'F10T', 'F11T'], def: 'なし' },
      { key: 'bd', label: 'ボルト径', unit: 'mm', def: 16 },
      { key: 'bn', label: '本数（0 で必要本数）', unit: '本', def: 2 },
      { key: 'planes', label: '二面摩擦', type: 'sel', options: YN, def: 'しない' },
      { key: 'mu04', label: '摩擦係数 0.4（溶融亜鉛めっき）', type: 'sel', options: YN, def: 'しない' },
      { h: 'たわみ' },
      { key: 'dlim', label: 'たわみの制限 δ/L ≦ 1/', def: 200 }
    ],
    calc: function (v, K) {
      var L = v.L, kk = C.k(v.term), direct = v.direct === 'する', strong = v.dir === '強軸方向';
      if (!(L > 0)) K.stop('L が未入力');
      var lkx = v.lkx > 0 ? v.lkx : L, lky = v.lky > 0 ? v.lky : L;
      K.h('断面');
      var o = C.section(K, v.sec, v.mat, ['H', 'CH', 'LC', 'BOX', 'PIPE']), sec = o.sec, F = o.F;
      var Z = strong ? sec.Zx : sec.Zy, I = strong ? sec.Ix : sec.Iy;

      K.h('設計応力（' + v.term + '・' + v.dir + '）');
      var M, Q, bm = null;
      if (direct) {
        M = K.v('設計曲げモーメント', 'M', Math.abs(v.Md), 'kN·m', '直接入力', '', 'M');
        Q = K.v('設計せん断力', 'Q', Math.abs(v.Qd), 'kN', '直接入力', '', 'Q1');
      } else {
        bm = S.beam('単純梁', L, v.w, v.P, 0, 0);
        M = K.v('設計曲げモーメント（中央）', 'M', bm.M(L / 2), 'kN·m', 'wL²/8 + PL/4', f(v.w) + '×' + f(L) + '²/8 + ' + f(v.P) + '×' + f(L) + '/4', 'M');
        Q = K.v('設計せん断力', 'Q', bm.Q1, 'kN', 'wL/2 + P/2', f(v.w) + '×' + f(L) + '/2 + ' + f(v.P) + '/2', 'Q1');
      }
      var N = v.N;
      K.v('軸力（圧縮を正）', 'N', N, 'kN', '入力');

      K.h('細長比・許容応力度（' + v.term + '）');
      var lx = K.v('細長比（強軸）', 'λx', lkx * 1000 / sec.ix, '', 'lkx/ix', f(lkx * 1000) + '/' + f(sec.ix), 'lamx');
      var ly = K.v('細長比（弱軸）', 'λy', lky * 1000 / sec.iy, '', 'lky/iy', f(lky * 1000) + '/' + f(sec.iy), 'lamy');
      var ft = C.ft(K, F, kk), fc = null;
      if (N > 0) fc = C.fc(K, F, Math.max(lx, ly), kk, 200);
      var fb;
      if (strong) {
        var Cc = 1, r = null;
        if (v.brace === 'する' && !direct && (sec.kind === 'H' || sec.kind === 'CH' || sec.kind === 'LC')) {
          var x2 = Math.max(L / 2 - lky, 0), M1 = bm.M(L / 2), M2 = bm.M(x2);
          K.v('検定位置の曲げ', 'M1', M1, 'kN·m');
          K.v('lb 離れた位置の曲げ', 'M2', M2, 'kN·m');
          var cc = S.C(M1, M2, false); Cc = cc.C; r = cc.r;
        }
        fb = C.fb(K, { sec: sec, F: F, kk: kk, lt: v.lt === 'する', lb: lky * 1000, C: Cc, r: r, old: v.old === 'する' });
      } else {
        K.note('弱軸曲げのため fb = ft');
        fb = K.v('許容曲げ応力度', 'fb', ft, 'N/mm2', 'ft', '', 'fb');
      }

      K.h('断面検定');
      var sb = K.v('曲げ応力度', 'σb', M * 1e6 / Z, 'N/mm2', 'M/Z' + (strong ? 'x' : 'y'), f(M) + '×10⁶/' + f(Z), 'sb');
      K.v('曲げの検定比', 'σb/fb', sb / fb, '', '', f(sb) + '/' + f(fb), 'rM');
      if (N > 0) K.v('軸力の検定比', 'σc/fc', N * 1000 / sec.A / fc, '', '', f(N * 1000 / sec.A) + '/' + f(fc), 'rN');
      if (N < 0) K.v('軸力の検定比', 'σt/ft', -N * 1000 / sec.A / ft, '', '', f(-N * 1000 / sec.A) + '/' + f(ft), 'rN');
      C.combo(K, { label: N ? '軸力＋曲げ' : '曲げ', N: N, A: sec.A, sb: sb, ft: ft, fb: fb, fc: fc, key: 'rMN' });
      var Aw;
      if (sec.kind === 'BOX') Aw = 2 * ((strong ? sec.H : sec.B) - 2 * sec.t) * sec.t;
      else if (sec.kind === 'PIPE') Aw = sec.A / 2;
      else Aw = strong ? sec.Aw : 2 * sec.B * sec.tf;
      var fs = C.fs(K, F, kk);
      var tau = K.v('せん断応力度', 'τ', Q * 1000 / Aw, 'N/mm2', 'Q/Aw', f(Q) + '×10³/' + f(Aw), 'tau');
      K.check('せん断', tau, fs, 'N/mm2', { key: 'rS' });

      if (v.bolt !== 'なし') {
        K.h('端部ボルト');
        C.bolt(K, { type: v.bolt, d: v.bd, n: v.bn, planes: v.planes === 'する' ? 2 : 1, mu04: v.mu04 === 'する', Q: Q, N: N, kk: kk });
      }
      if (!direct) {
        K.h('たわみ');
        var d = K.v('中央部のたわみ', 'δ', bm.dcoef(S.E * I), 'mm', bm.dexpr, 'E=' + S.E + ', I=' + f(I / 1e4) + 'cm4', 'delta');
        K.v('', 'δ/L', d / (L * 1000), '', '', '1/' + f(L * 1000 / Math.max(d, 1e-9), 0), 'dL');
        if (v.dlim > 0) K.check('たわみ', d / (L * 1000), 1 / v.dlim, '', { sym: 'δ/L' });
      }
    },
    excel: [{
      id: 'w54708009', label: '間柱･胴縁等の設計.xls（梁検定(1) 番号1）', sheet: '梁検定(1)',
      set: function (v) {
        var p = S.get(v.sec) || {}, strong = v.dir === '強軸方向';
        var t = p.kind === 'BOX' || p.kind === 'PIPE' ? p.t : p.tf;
        return {
          "S梁の設計!E18": v.mat, "S梁の設計!F18": S.F(v.mat, 0), "S梁の設計!G18": p.A / 100, "S梁の設計!H18": (strong ? p.Zx : p.Zy) / 1e3,
          "S梁の設計!I18": (strong ? p.Ix : p.Iy) / 1e4, "S梁の設計!J18": Math.min(p.ix, p.iy) / 10,
          "S梁の設計!K18": p.kind === 'BOX' ? 10 * p.t / 10 : (p.Af || 0) / 100, "S梁の設計!L18": (p.iT || p.iy) / 10,
          E3: 'P1-3', F6: v.w, G6: v.w, E7: 1000, E8: v.L * 1000, E9: v.lky * 1000, E10: p.H,
          E23: v.lt === 'する' ? '横補剛なし' : '横補剛あり', E37: v.N, E38: 0, G38: 0, E48: 1
        };
      },
      get: [
        { key: 'M', cell: 'F38', label: '設計曲げ M' },
        { key: 'Q1', cell: 'E39', label: 'せん断力 Q' },
        { key: 'ft', cell: 'E31', label: 'ft（短期）' },
        { key: 'fb', cell: 'E32', label: 'fb（短期）' },
        { key: 'rMN', cell: 'F43', label: '軸力＋曲げ 検定比' },
        { key: 'delta', cell: 'E49', label: 'たわみ δ', scale: 10 }
      ],
      note: '短期・強軸・等分布で比較。軸力＋曲げの差はエクセルが圧縮を ft で割るため、たわみの差は E=2.1×10⁵（照合メモ②）。'
    }]
  });
})();
