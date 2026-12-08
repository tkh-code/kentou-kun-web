/* Sチャート 4-4 胴縁の設計（母屋にも使える。S規準 2005）
 * チャート8 マニュアル 4-4 の方法：
 *   wx = p·a（風圧時、強軸方向）、wy = w·a + wo（長期、弱軸方向）
 *   短期 σbx/fbx + σby/ft（強軸は単純梁の中央 または 2 連梁の中間支点）、長期は弱軸の σby/ft
 *   弱軸の中間支点 1・2 か所は 2・3 連梁の支点の負曲げ（「弱軸方向は単純梁として計算」で中央の正曲げ）
 *   変位：長期は弱軸方向、短期は √(δx² + δy²)（スパン中央）
 * 未対応：山形鋼（L）、荷重形の一般形
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var YN = ['しない', 'する'];

  CHART.register({
    id: 's_purlin', group: 'S', no: '4-4', title: '胴縁・母屋の設計',
    ref: 'S規準 2005（5.7〜5.9・表5.2）、チャート8 マニュアル 4-4',
    figure: function (v) {
      var G = CHART.fig, wx = Math.round(((+v.p || 0) + (+v.wf || 0)) * (+v.a || 0) * 100) / 100, two = v.sup === '2連梁', y = 66;
      var f = G.beam({ sup: 'simple', L: v.L, w: 'w = (p+w)×a = ' + wx + ' kN/m', title: '強軸方向のモデル（' + (v.sup || '単純梁') + '、p = ' + v.p + ' kN/m2、a = ' + v.a + ' m）' });
      if (two) f.svg = f.svg.replace('</svg>', G.P('M190 ' + (y + 3) + 'L182 ' + (y + 14) + 'H198Z', { fill: '#fff' }) + G.L(178, y + 17, 202, y + 17) + '</svg>');
      return [f, G.beam({ sup: 'simple', L: v.L, w: '弱軸方向（自重・仕上材）', marks: v.ns === '1か所' ? ['', '中間支点', ''] : v.ns === '2か所' ? ['', '中間支点', '中間支点', ''] : null, title: '弱軸方向（中間支点：' + (v.ns || 'なし') + (v.wsimple === 'する' ? '、単純梁として計算' : '') + '）' }), G.steelSec(v.sec, '断面')];
    },
    inputs: [
      { h: '基本' },
      { key: 'L', label: 'スパン（強軸方向の支点間）', sym: 'L', unit: 'm', def: 3.0 },
      { key: 'sup', label: '強軸回りの支持条件', type: 'sel', options: ['単純梁', '2連梁'], def: '単純梁' },
      { key: 'ns', label: '弱軸回りの中間支点', type: 'sel', options: ['なし', '1か所', '2か所'], def: 'なし' },
      { key: 'wsimple', label: '弱軸方向は単純梁として計算', type: 'sel', options: YN, def: 'しない' },
      { key: 'sec', label: '部材', type: 'sec', kinds: ['LC', 'CH', 'H', 'BOX', 'PIPE'], def: 'C-100x50x20x3.2' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SSC400' },
      { h: '荷重' },
      { key: 'p', label: '風圧力', sym: 'p', unit: 'kN/m2', def: 1.5 },
      { key: 'wf', label: '壁（仕上材）の重量', sym: 'w', unit: 'kN/m2', def: 0.2 },
      { key: 'a', label: '間隔（負担幅）', sym: 'a', unit: 'm', def: 0.9 },
      { key: 'self', label: '梁自重を自動計算する', type: 'sel', options: YN, def: 'する' },
      { h: '許容曲げ応力度（強軸）' },
      { key: 'lt', label: '横座屈を考慮', type: 'sel', options: YN, def: 'しない', note: '仕上材で拘束されるときは「しない」' },
      { key: 'lb', label: '圧縮フランジの支点間距離', sym: 'lb', unit: 'm', def: 3.0 },
      { key: 'old', label: '旧規準で計算（H形鋼のみ）', type: 'sel', options: YN, def: 'しない' },
      { h: '端部ボルト（強軸方向・短期）' },
      { key: 'bolt', label: '使用ボルト', type: 'sel', options: ['なし', '中ボルト', 'F8T', 'F10T', 'F11T'], def: '中ボルト' },
      { key: 'bd', label: 'ボルト径', unit: 'mm', def: 12 },
      { key: 'bn', label: '本数（0 で必要本数）', unit: '本', def: 2 },
      { key: 'planes', label: '二面摩擦', type: 'sel', options: YN, def: 'しない' },
      { h: 'たわみ' },
      { key: 'dlim', label: 'たわみの制限 δ/L ≦ 1/', def: 150 }
    ],
    calc: function (v, K) {
      var L = v.L, ns = v.ns === '1か所' ? 1 : v.ns === '2か所' ? 2 : 0;
      if (!(L > 0)) K.stop('スパン L が未入力');
      K.h('断面');
      var o = C.section(K, v.sec, v.mat, ['LC', 'CH', 'H', 'BOX', 'PIPE']), sec = o.sec, F = o.F;

      K.h('作用荷重');
      var wx = K.v('強軸方向（風圧時）', 'wx', v.p * v.a, 'kN/m', 'p·a', f(v.p) + '×' + f(v.a), 'wx');
      var wo = v.self === 'する' ? K.v('梁自重', 'wo', sec.w * 9.80665 / 1000, 'kN/m', 'w×g', f(sec.w) + '×9.807/1000') : 0;
      var wy = K.v('弱軸方向（長期）', 'wy', v.wf * v.a + wo, 'kN/m', 'w·a + wo', f(v.wf) + '×' + f(v.a) + ' + ' + f(wo), 'wy');

      K.h('設計応力');
      var two = v.sup === '2連梁';
      var bx = S.beam(two ? '二連梁' : '単純梁', L, wx, 0, 0, 0);
      var Mx = K.v('強軸回り（短期）', 'Mx', two ? Math.abs(bx.Ms) : bx.M(L / 2), 'kN·m', two ? 'wx·L²/8（2 連梁の中間支点）' : 'wx·L²/8', f(wx) + '×' + f(L) + '²/8', 'Mx');
      var Qx = K.v('強軸方向のせん断力（短期）', 'Qx', bx.Q1, 'kN', two ? '5wx·L/8' : 'wx·L/2', (two ? '5×' : '') + f(wx) + '×' + f(L) + (two ? '/8' : '/2'), 'Qx');
      var wq = S.weakBeam(v.wsimple === 'する' ? 0 : ns, L, 1);
      if (v.wsimple === 'する' && ns > 0) { var lsp = L / (ns + 1); wq = { M: lsp * lsp / 8, dc: 5 / 384, Ls: lsp, mexpr: 'wy·l²/8（単純梁、l=L/' + (ns + 1) + '）', dexpr: '5wy·l⁴/384EIy' }; }
      var My = K.v('弱軸回り（長期）', 'My', wq.M * wy, 'kN·m', wq.mexpr, 'wy=' + f(wy) + '、l=' + f(wq.Ls) + ' m', 'My');

      K.h('許容応力度（長期）');
      var ft = C.ft(K, F, 1);
      var fbx = C.fb(K, { sec: sec, F: F, kk: 1, lt: v.lt === 'する', lb: v.lb * 1000, C: 1, r: null, old: v.old === 'する' });

      K.h('断面検定');
      var sby = K.v('弱軸の曲げ応力度', 'σby', My * 1e6 / sec.Zy, 'N/mm2', 'My/Zy', f(My) + '×10⁶/' + f(sec.Zy));
      K.check('長期（σby/ft）', sby / ft, 1, '', { key: 'rL' });
      var sbx = K.v('強軸の曲げ応力度', 'σbx', Mx * 1e6 / sec.Zx, 'N/mm2', 'Mx/Zx', f(Mx) + '×10⁶/' + f(sec.Zx));
      var rx = K.v('短期 強軸', 'σbx/1.5fbx', sbx / (1.5 * fbx), '', '', f(sbx) + '/' + f(1.5 * fbx), 'rx');
      var ry = K.v('短期 弱軸', 'σby/1.5ft', sby / (1.5 * ft), '', '', f(sby) + '/' + f(1.5 * ft), 'ry');
      K.check('短期（σbx/fbx + σby/ft）', rx + ry, 1, '', { key: 'rS' });

      if (v.bolt !== 'なし') {
        K.h('端部ボルト（強軸方向・短期）');
        C.bolt(K, { type: v.bolt, d: v.bd, n: v.bn, planes: v.planes === 'する' ? 2 : 1, mu04: false, Q: Qx, N: 0, kk: 1.5 });
      }

      K.h('たわみ（スパン中央）');
      K.note('δx：' + bx.dexpr + '、δy：' + wq.dexpr);
      var dx = bx.dcoef(S.E * sec.Ix), dy = wq.dc * wy * Math.pow(wq.Ls * 1000, 4) / (S.E * sec.Iy);
      K.v('長期（弱軸方向）', 'δy', dy, 'mm', wq.dexpr, 'l/δy = ' + f(wq.Ls * 1000 / Math.max(dy, 1e-9), 0), 'dLong');
      var d = K.v('短期', 'δ', Math.sqrt(dx * dx + dy * dy), 'mm', '√(δx² + δy²)', '√(' + f(dx) + '² + ' + f(dy) + '²)', 'dShort');
      K.v('', 'δ/L', d / (L * 1000), '', '', '1/' + f(L * 1000 / Math.max(d, 1e-9), 0), 'dL');
      if (v.dlim > 0) K.check('たわみ（短期）', d / (L * 1000), 1 / v.dlim, '', { sym: 'δ/L' });
    },
    excel: [{
      id: 'w54708009', label: '間柱･胴縁等の設計.xls（梁検定(1) 番号5 胴縁 D1）', sheet: '梁検定(1)',
      set: function (v) {
        var p = S.get(v.sec) || {};
        return {
          "S梁の設計!E23": v.mat, "S梁の設計!F23": S.F(v.mat, 0), "S梁の設計!G23": p.A / 100, "S梁の設計!H23": p.Zx / 1e3,
          "S梁の設計!I23": p.Ix / 1e4, "S梁の設計!J23": p.iy / 10, "S梁の設計!K23": (p.Af || 0) / 100, "S梁の設計!L23": (p.iT || p.iy) / 10,
          Q3: 'D1', R6: v.p, S6: v.p, Q7: v.a * 1000, Q8: v.L * 1000, Q9: v.lb * 1000, Q10: p.H,
          Q23: v.lt === 'する' ? '横補剛なし' : '横補剛あり', Q37: 0, Q38: 0, S38: 0, Q48: 1
        };
      },
      get: [
        { key: 'Mx', cell: 'R38', label: '強軸の曲げ Mx' },
        { key: 'Qx', cell: 'Q39', label: 'せん断力 Qx' },
        { key: 'rx', cell: 'R42', label: '強軸の検定比 σbx/fbx（短期）' }
      ],
      note: 'エクセルは強軸のみ（弱軸と組合せなし）。'
    }]
  });
})();
