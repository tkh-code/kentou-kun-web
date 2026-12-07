/* S：ブレース接合部の設計（チャート8 マニュアル 4-15）
 * 技術基準解説書 付録1-2.4(2) (付1.2-6)〜(付1.2-12)：Aj・σu ≧ α・Ag・F
 * 断面積 Ag と突出脚の無効部分 h（付表1.2-1）は鋼材表・付表から入力する（形鋼の断面表は持たない）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var SB = { F8T: 800, F10T: 1000, F11T: 1100 };
  var GR = { '400N級': [235, 400], '490N級': [325, 490] };

  C.register({
    id: 's_brace', group: 'S', no: '4-15', title: 'ブレース接合部の設計（保有耐力接合）',
    ref: '技術基準解説書 付録1-2.4(2)（付1.2-6）〜（付1.2-12）・付表1.2-1',
    inputs: [
      { h: 'ブレース' },
      { key: 'type', label: '種別', type: 'sel', options: ['FB（平鋼・鋼板）', 'L', '2L', '[', '2['], def: 'FB（平鋼・鋼板）' },
      { key: 'Ag', label: '全断面積（2L・2[ は 2 本分）', sym: 'Ag', unit: 'cm2', def: 32 },
      { key: 't', label: '接合部の板厚（1 本）', sym: 't', unit: 'mm', def: 16 },
      { key: 'h', label: '突出脚の無効部分の幅（付表1.2-1、1 本）', sym: 'h', unit: 'mm', def: 0, show: function (v) { return !/FB/.test(v.type); } },
      { key: 'gr', label: 'ブレースの鋼材', type: 'sel', options: ['400N級', '490N級'], def: '400N級' },
      { key: 'alpha', label: '安全率', sym: 'α', def: 1.2 },
      { h: 'ボルト' },
      { key: 'bmat', label: '高力ボルト', type: 'sel', options: ['F8T', 'F10T', 'F11T'], def: 'F10T' },
      { key: 'n', label: '総本数', sym: 'n', unit: '本', def: 8 },
      { key: 'd', label: '径', sym: 'd', unit: 'mm', def: 20 },
      { key: 'nr', label: '列数（応力方向に並ぶ列）', type: 'sel', options: ['1', '2'], def: '2' },
      { key: 'm', label: 'せん断面の数', sym: 'm', def: 1 },
      { key: 'p', label: 'ピッチ', sym: 'p', unit: 'mm', def: 60 },
      { key: 'g', label: '列の間隔（2 列のとき）', sym: 'g', unit: 'mm', def: 70 },
      { key: 'be', label: 'はしあき（ブレース側）', sym: 'be', unit: 'mm', def: 40 },
      { key: 'ge', label: 'はしあき（ガセット側）', sym: 'ge', unit: 'mm', def: 40 },
      { key: 'thr', label: 'ねじ部がせん断面にかかる', type: 'sel', options: ['しない', 'する'], def: 'しない' },
      { h: 'ガセットプレート' },
      { key: 'tg', label: '厚さ', sym: 'tg', unit: 'mm', def: 16 },
      { key: 'ggr', label: 'ガセットの鋼材', type: 'sel', options: ['400N級', '490N級'], def: '400N級' },
      { key: 'L1', label: '溶接長さ L1', unit: 'mm', def: 300 },
      { key: 'L2', label: '溶接長さ L2', unit: 'mm', def: 300 },
      { key: 'S', label: '隅肉サイズ（両面）', sym: 'S', unit: 'mm', def: 12 }
    ],
    calc: function (v, K) {
      var nm = /^2/.test(v.type) ? 2 : 1, nr = +v.nr;
      var Ag = v.Ag * 100, t = v.t, dh = v.d + 2;
      var F = GR[v.gr][0], su = GR[v.gr][1], sug = GR[v.ggr][1], sB = SB[v.bmat];
      if (!(Ag > 0 && t > 0 && v.n > 0 && v.d > 0)) K.stop('断面積・板厚・ボルトが未入力');
      if (v.n % nr) K.stop('ボルト本数が列数で割り切れない');
      if (v.m < 1) K.stop('せん断面の数は 1 以上');
      var nl = v.n / nr; // 1 列の本数
      K.h('必要強度（付1.2-6）');
      var req = K.v('必要強度', 'α・Ag・F', v.alpha * Ag * F / 1e3, 'kN', 'α・Ag・F', f(v.alpha) + '×' + f(Ag) + '×' + F + '×10⁻³', 'req');

      K.h('1. ブレース端部の破断（付1.2-7・付1.2-12）');
      var Ad = K.v('ボルト穴の欠損', 'Ad', nm * nr * dh * t, 'mm2', '材数×列数×(d+2)×t', nm + '×' + nr + '×' + f(dh) + '×' + f(t));
      var dA = K.v('突出脚の無効部分', 'ΔA', nm * (v.h || 0) * t, 'mm2', 'h・t（付表1.2-1）', nm + '×' + f(v.h || 0) + '×' + f(t));
      var A1 = K.v('有効断面積', 'A1', Ag - Ad - dA, 'mm2', 'Ag − Ad − ΔA', f(Ag) + '−' + f(Ad) + '−' + f(dA));
      var P1 = K.v('破断強度', 'A1・σu', A1 * su / 1e3, 'kN', 'A1・σu', f(A1) + '×' + su + '×10⁻³', 'P1');
      K.check('ブレース端部 必要強度/破断強度', req, P1, 'kN', { key: 'r1' });

      K.h('2. 接合部ボルトの破断（付1.2-8）');
      var AB = Math.PI * v.d * v.d / 4 * (v.thr === 'する' ? 0.75 : 1);
      var A2 = K.v('ボルトのせん断断面積', 'A2', v.n * v.m * AB, 'mm2', 'n・m・AB' + (v.thr === 'する' ? '（×0.75 ねじ部）' : ''), v.n + '×' + f(v.m) + '×' + f(AB));
      var P2 = K.v('破断強度', '0.75・A2・σB', 0.75 * A2 * sB / 1e3, 'kN', '0.75・A2・σB', '0.75×' + f(A2) + '×' + sB + '×10⁻³', 'P2');
      K.check('ボルト 必要強度/破断強度', req, P2, 'kN', { key: 'r2' });

      K.h('3. ボルトのはしあき部の破断（付1.2-9）');
      var A3a = K.v('ブレース側', '1A3', v.n * v.be * t * nm, 'mm2', 'n・e・t（2L・2[ は ×2）', v.n + '×' + f(v.be) + '×' + f(t) + (nm > 1 ? '×2' : ''));
      var P3a = K.v('破断強度（ブレース側）', '1A3・σu', A3a * su / 1e3, 'kN', '', f(A3a) + '×' + su + '×10⁻³', 'P3a');
      K.check('はしあき（ブレース側）', req, P3a, 'kN', { key: 'r3a' });
      var A3b = K.v('ガセット側', '2A3', v.n * v.ge * v.tg, 'mm2', 'n・e・tg', v.n + '×' + f(v.ge) + '×' + f(v.tg));
      var P3b = K.v('破断強度（ガセット側）', '2A3・σu', A3b * sug / 1e3, 'kN', '', f(A3b) + '×' + sug + '×10⁻³', 'P3b');
      K.check('はしあき（ガセット側）', req, P3b, 'kN', { key: 'r3b' });

      K.h('4. ガセットプレートの破断（付1.2-10）');
      var l1 = K.v('応力方向の両端ボルト間距離', 'l1', (nl - 1) * v.p, 'mm', '(1 列の本数 − 1)・p', '(' + nl + '−1)×' + f(v.p));
      var l2 = K.v('応力直交方向の両端ボルト間距離', 'l2', (nr - 1) * v.g, 'mm', '(列数 − 1)・g', '(' + nr + '−1)×' + f(v.g));
      var Adg = nr * dh * v.tg;
      var A4 = K.v('有効断面積', 'A4', (2 / Math.sqrt(3) * l1 + l2) * v.tg - Adg, 'mm2', '(2/√3・l1 + l2)・tg − Ad', '(2/√3×' + f(l1) + '+' + f(l2) + ')×' + f(v.tg) + '−' + f(Adg));
      var P4 = K.v('破断強度', 'A4・σu', A4 * sug / 1e3, 'kN', '', f(A4) + '×' + sug + '×10⁻³', 'P4');
      K.check('ガセットプレート', req, P4, 'kN', { key: 'r4' });

      K.h('5. 溶接部の破断（付1.2-11a、両面隅肉）');
      var le = K.v('隅肉溶接の有効長さ', 'le', v.L1 + v.L2 - 2 * v.S, 'mm', 'L1 + L2 − 2S', f(v.L1) + '+' + f(v.L2) + '−2×' + f(v.S));
      var A5 = K.v('溶接部の有効断面積', 'A5', 2 * 0.7 * v.S * le, 'mm2', '2・0.7S・le', '2×0.7×' + f(v.S) + '×' + f(le));
      var P5 = K.v('破断強度', 'A5・σu/√3', A5 * sug / Math.sqrt(3) / 1e3, 'kN', 'A5・σu/√3（σu はガセット）', f(A5) + '×' + sug + '/√3×10⁻³', 'P5');
      K.check('溶接部', req, P5, 'kN', { key: 'r5' });
    },
    excel: [
      { id: 'w9611f71e', label: 'ブレース保有耐力接合の検討.xls', sheet: 'ブレース保有耐力接合',
        set: function (v) {
          var nm = /^2/.test(v.type) ? 2 : 1, F = GR[v.gr][0], su = GR[v.gr][1], sug = GR[v.ggr][1];
          var AB = Math.PI * v.d * v.d / 4 * (v.thr === 'する' ? 0.75 : 1);
          var le = v.L1 + v.L2 - 2 * v.S;
          return { D5: v.Ag, D6: F / 10, K7: su / 10, D9: (nm * (+v.nr) * (v.d + 2) * v.t + nm * (v.h || 0) * v.t) / 100, D11: v.n, D12: v.m, D13: AB / 100, K13: SB[v.bmat] / 10,
            D14: v.be / 10, D15: v.t * nm / 10, D16: v.ge / 10, D17: v.tg / 10, K20: su / 10, K26: sug / 10, D18: (v.n / v.nr - 1) * v.p / 10, K32: sug / 10, K37: 2 * 0.7 * v.S * le / 100, K38: sug / 10 };
        },
        get: [{ key: 'req', cell: 'D7', label: '必要強度', unit: 'kN' }, { key: 'P1', cell: 'K8', label: '端部', unit: 'kN' }, { key: 'P2', cell: 'K14', label: 'ボルト', unit: 'kN' },
          { key: 'P3a', cell: 'K21', label: 'はしあき ブレース側', unit: 'kN' }, { key: 'P3b', cell: 'K27', label: 'はしあき ガセット側', unit: 'kN' },
          { key: 'P4', cell: 'K33', label: 'ガセット', unit: 'kN' }, { key: 'P5', cell: 'K39', label: '溶接部', unit: 'kN' }],
        note: 'ガセットの差はエクセル K31 の式の誤り（照合メモ 2）。' },
      { id: 'w8d1a46d9', label: '保有耐力接合.xls（ブレース）', sheet: 'ブレース',
        set: function (v) {
          var nm = /^2/.test(v.type) ? 2 : 1;
          return { F12: GR[v.gr][0] / 10, F13: GR[v.gr][1] / 10, F14: v.Ag, F15: v.t * nm / 10, F16: v.n, F17: v.d, F20: SB[v.bmat] / 10, F21: v.tg / 10, F22: GR[v.ggr][1] / 10,
            F23: (nm * (+v.nr) * (v.d + 2) * v.t + nm * (v.h || 0) * v.t) / 100, F24: v.be / 10, F25: (v.n / v.nr - 1) * v.p / 10, F26: (v.nr - 1) * v.g / 10, D45: v.alpha };
        },
        get: [{ key: 'req', cell: 'E41', label: '必要強度', unit: 'kN' }, { key: 'P1', cell: 'G54', label: '端部', unit: 'kN' }, { key: 'P2', cell: 'G62', label: 'ボルト（m=1 固定）', unit: 'kN' },
          { key: 'P3a', cell: 'G72', label: 'はしあき ブレース側', unit: 'kN' }, { key: 'P3b', cell: 'G80', label: 'はしあき ガセット側', unit: 'kN' }, { key: 'P4', cell: 'G89', label: 'ガセット', unit: 'kN' }],
        note: 'エクセルは m = 1 固定、ガセット側のはしあき・欠損にブレース側の値を流用（照合メモ 3）。' }
    ]
  });
})();
