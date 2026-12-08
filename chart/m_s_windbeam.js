/* Sチャート 4-3 耐風梁の設計（S規準 2005）
 * チャート8 マニュアル 4-3 の方法：強軸・弱軸回りに同時に荷重が作用する梁。
 *   検定比 σbx/fbx + σby/ft（長期・短期それぞれ）、変位 δ = √(δx² + δy²)（スパン中央）。
 *   弱軸回りの中間支点 1 か所 → 弱軸は 2 連梁（中間支点の負曲げ）、2 か所 → 3 連梁。
 *   荷重種別：強軸＝風圧時、弱軸＝常時が初期値。梁自重は常時荷重として弱軸方向に加える。
 * 未対応：荷重形の一般形（等分布＋中央集中のみ）、2[・2C の組立材
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var YN = ['しない', 'する'];
  var TERM = ['風圧時', '常時'];

  CHART.register({
    id: 's_windbeam', group: 'S', no: '4-3', title: '耐風梁の設計',
    ref: 'S規準 2005（5.7〜5.9・表5.2）、チャート8 マニュアル 4-3',
    figure: function (v) {
      var G = CHART.fig;
      return [G.beam({ sup: 'simple', L: v.L, w: +v.wx ? 'wx = ' + v.wx + ' kN/m（' + (v.tx || '') + '）' : null, P: +v.Px ? 'Px = ' + v.Px + ' kN' : null, title: '強軸方向のモデル（単純梁）' }),
        G.beam({ sup: 'simple', L: v.L, w: +v.wy ? 'wy = ' + v.wy + ' kN/m（' + (v.ty || '') + '）' : null, marks: v.ns === '1か所' ? ['', '中間支点', ''] : v.ns === '2か所' ? ['', '中間支点', '中間支点', ''] : null, title: '弱軸方向のモデル（中間支点：' + (v.ns || 'なし') + '）' }),
        G.steelSec(v.sec, '断面')];
    },
    inputs: [
      { h: '基本' },
      { key: 'L', label: 'スパン（強軸方向の支点間）', sym: 'L', unit: 'm', def: 6.0 },
      { key: 'ns', label: '弱軸回りの中間支点', type: 'sel', options: ['なし', '1か所', '2か所'], def: 'なし' },
      { key: 'sec', label: '部材', type: 'sec', kinds: ['H', 'CH', 'LC'], def: 'H-200x100x5.5x8' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SS400' },
      { h: '荷重' },
      { key: 'tx', label: '強軸回りの荷重種別', type: 'sel', options: TERM, def: '風圧時' },
      { key: 'wx', label: '強軸方向 等分布荷重', sym: 'wx', unit: 'kN/m', def: 3.0 },
      { key: 'Px', label: '強軸方向 集中荷重（中央）', sym: 'Px', unit: 'kN', def: 0 },
      { key: 'ty', label: '弱軸回りの荷重種別', type: 'sel', options: TERM, def: '常時' },
      { key: 'wy', label: '弱軸方向 等分布荷重', sym: 'wy', unit: 'kN/m', def: 0.5 },
      { key: 'self', label: '梁自重を自動計算する', type: 'sel', options: YN, def: 'する', note: '弱軸方向の常時荷重に加算' },
      { h: '許容曲げ応力度（強軸）' },
      { key: 'lt', label: '横座屈を考慮', type: 'sel', options: YN, def: 'する' },
      { key: 'lb', label: '圧縮フランジの支点間距離', sym: 'lb', unit: 'm', def: 6.0 },
      { key: 'brace', label: '断面検定位置に座屈止めがある', type: 'sel', options: YN, def: 'しない' },
      { key: 'old', label: '旧規準で計算（H形鋼のみ）', type: 'sel', options: YN, def: 'しない' },
      { h: '端部ボルト（強軸方向）' },
      { key: 'bolt', label: '使用ボルト', type: 'sel', options: ['なし', '中ボルト', 'F8T', 'F10T', 'F11T'], def: 'F10T' },
      { key: 'bd', label: 'ボルト径', unit: 'mm', def: 16 },
      { key: 'bn', label: '本数（0 で必要本数）', unit: '本', def: 2 },
      { key: 'planes', label: '二面摩擦', type: 'sel', options: YN, def: 'しない' },
      { key: 'mu04', label: '摩擦係数 0.4（溶融亜鉛めっき）', type: 'sel', options: YN, def: 'しない' },
      { h: 'たわみ' },
      { key: 'dlim', label: 'たわみの制限 δ/L ≦ 1/', def: 200 }
    ],
    calc: function (v, K) {
      var L = v.L, ns = v.ns === '1か所' ? 1 : v.ns === '2か所' ? 2 : 0;
      if (!(L > 0)) K.stop('スパン L が未入力');
      K.h('断面');
      var o = C.section(K, v.sec, v.mat, ['H', 'CH', 'LC']), sec = o.sec, F = o.F;

      K.h('設計応力');
      var ws = 0;
      if (v.self === 'する') ws = K.v('梁自重（弱軸・常時）', 'ws', sec.w * 9.80665 / 1000, 'kN/m', 'w×g', f(sec.w) + '×9.807/1000', 'w_self');
      // 強軸
      var bx = S.beam('単純梁', L, v.wx, v.Px, 0, 0);
      var Mx = K.v('強軸回り 中央（' + v.tx + '）', 'Mx', bx.M(L / 2), 'kN·m', 'wx·L²/8 + Px·L/4', f(v.wx) + '×' + f(L) + '²/8 + ' + f(v.Px) + '×' + f(L) + '/4', 'Mx');
      var Qx = K.v('強軸方向 せん断力（' + v.tx + '）', 'Qx', bx.Q1, 'kN', 'wx·L/2 + Px/2', '', 'Qx');
      // 弱軸：入力荷重（ty）と自重（常時）を分ける
      var wy1 = v.wy, wq = S.weakBeam(ns, L, 1);
      var My1 = K.v('弱軸回り（' + v.ty + '）', 'My', wq.M * wy1, 'kN·m', wq.mexpr, 'wy=' + f(wy1) + '、l=' + f(wq.Ls) + ' m', 'My');
      var Myw = ws ? K.v('弱軸回り（自重）', 'Myw', wq.M * ws, 'kN·m', wq.mexpr.replace(/wy/g, 'ws'), 'ws=' + f(ws) + '、l=' + f(wq.Ls) + ' m') : 0;
      if (ns > 0) K.note('弱軸は ' + (ns + 1) + ' 連梁（等スパン）');

      // 長期（常時）と短期（常時＋風圧時）の応力
      var L_Mx = v.tx === '常時' ? Mx : 0, L_My = (v.ty === '常時' ? My1 : 0) + Myw;
      var S_Mx = Mx, S_My = My1 + Myw;
      var L_Qx = v.tx === '常時' ? Qx : 0;

      K.h('許容応力度（長期）');
      var ft = C.ft(K, F, 1);
      var Cc = 1, r = null;
      if (v.brace === 'する' && v.lt === 'する') {
        var x2 = Math.max(L / 2 - v.lb, 0), M1 = bx.M(L / 2), M2 = bx.M(x2);
        K.v('検定位置の曲げ（強軸）', 'M1', M1, 'kN·m');
        K.v('lb 離れた位置の曲げ（強軸）', 'M2', M2, 'kN·m');
        var cc = S.C(M1, M2, false); Cc = cc.C; r = cc.r;
      }
      var fbx = C.fb(K, { sec: sec, F: F, kk: 1, lt: v.lt === 'する', lb: v.lb * 1000, C: Cc, r: r, old: v.old === 'する' });
      K.note('弱軸の fb = ft');

      K.h('断面検定');
      var res = {};
      [['長期', 1, L_Mx, L_My], ['短期', 1.5, S_Mx, S_My]].forEach(function (c) {
        var t = c[0], kk = c[1];
        if (t === '長期' && !c[2] && !c[3]) { K.note('長期の曲げなし'); return; }
        var sbx = c[2] * 1e6 / sec.Zx, sby = c[3] * 1e6 / sec.Zy;
        K.v(t + ' 強軸の曲げ応力度', 'σbx', sbx, 'N/mm2', 'Mx/Zx', f(c[2]) + '×10⁶/' + f(sec.Zx));
        K.v(t + ' 弱軸の曲げ応力度', 'σby', sby, 'N/mm2', 'My/Zy', f(c[3]) + '×10⁶/' + f(sec.Zy));
        var rx = K.v(t + ' 強軸の検定比', 'σbx/fbx', sbx / (fbx * kk), '', '', f(sbx) + '/' + f(fbx * kk), t === '長期' ? 'rxL' : 'rxS');
        var ry = K.v(t + ' 弱軸の検定比', 'σby/ft', sby / (ft * kk), '', '', f(sby) + '/' + f(ft * kk), t === '長期' ? 'ryL' : 'ryS');
        K.check(t + '（σbx/fbx + σby/ft）', rx + ry, 1, '', { key: t === '長期' ? 'rL' : 'rS' });
      });
      var fs = F / (1.5 * Math.sqrt(3));
      var tau = Qx * 1000 / sec.Aw;
      K.v('強軸方向 せん断応力度', 'τ', tau, 'N/mm2', 'Qx/Aw', f(Qx) + '×10³/' + f(sec.Aw));
      K.check('せん断（' + (v.tx === '常時' ? '長期' : '短期') + '）', tau, fs * (v.tx === '常時' ? 1 : 1.5), 'N/mm2');

      if (v.bolt !== 'なし') {
        K.h('端部ボルト（強軸方向・' + (v.tx === '常時' ? '長期' : '短期') + '）');
        C.bolt(K, { type: v.bolt, d: v.bd, n: v.bn, planes: v.planes === 'する' ? 2 : 1, mu04: v.mu04 === 'する', Q: Qx, N: 0, kk: v.tx === '常時' ? 1 : 1.5 });
      }

      K.h('たわみ（スパン中央）');
      var dx1 = bx.dcoef(S.E * sec.Ix), dy1 = wq.dc * Math.pow(wq.Ls * 1000, 4) / (S.E * sec.Iy); // wy=1 kN/m あたり
      K.note('δx：' + bx.dexpr + '、δy：' + wq.dexpr);
      var LdX = v.tx === '常時' ? dx1 : 0, LdY = dy1 * ((v.ty === '常時' ? v.wy : 0) + ws), SdY = dy1 * (v.wy + ws);
      var dL = K.v('長期 δ', 'δ', Math.sqrt(LdX * LdX + LdY * LdY), 'mm', '√(δx² + δy²)', '√(' + f(LdX) + '² + ' + f(LdY) + '²)', 'dLong');
      var dS = K.v('短期 δ', 'δ', Math.sqrt(dx1 * dx1 + SdY * SdY), 'mm', '√(δx² + δy²)', '√(' + f(dx1) + '² + ' + f(SdY) + '²)', 'dShort');
      K.out('dx', '強軸方向の変位 δx', dx1, 'mm'); K.out('dy', '弱軸方向の変位 δy（短期）', SdY, 'mm');
      K.v('', 'δ/L（短期）', dS / (L * 1000), '', '', '1/' + f(L * 1000 / Math.max(dS, 1e-9), 0), 'dL');
      if (v.dlim > 0) K.check('たわみ（短期）', dS / (L * 1000), 1 / v.dlim, '', { sym: 'δ/L' });
    }
  });
})();
