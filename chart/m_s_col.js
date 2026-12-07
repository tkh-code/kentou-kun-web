/* Sチャート 4-7 柱の設計（S規準 2005）
 * チャート8 マニュアル 4-7 の方法：
 *   fc は (5.3)(5.4)（λ は lkx/i・lky/i の大きい方、全断面積）、H の強軸 fb は (5.7)〜(5.9)（C は柱頭・柱脚の曲げから、単曲率／複曲率を指定）。
 *   検定：圧縮 max(σc/fc + σb/fb, (σb - σc)/ft)、引張 (σt + σb)/ft。二軸曲げを考慮すると直交方向の長期 σb/fb を加算。
 *   短期は正加力 (NL+NE, ML+ME) と負加力 (NL-NE) の両方。せん断 τ = Q/Aw。
 *   幅厚比ランク（技術基準解説書：柱 H フランジ 9.5・12・15.5／ウェブ 43・45・48、□ 33・37・48、○ 50・70・100）。
 * 未対応：充填鋼管コンクリート、2C 組立材、冷間成形角形鋼管の応力割増し（割増は ME に掛けて入力）、ウェブ有効率
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var YN = ['しない', 'する'];
  var ENDS = ['柱頭', '柱脚'];

  function rank(sec, F) {
    var k = Math.sqrt(235 / F);
    function rk(x, a) { return x <= a[0] * k ? 'FA' : x <= a[1] * k ? 'FB' : x <= a[2] * k ? 'FC' : 'FD'; }
    if (sec.kind === 'H') { var bf = sec.B / 2 / sec.tf, dw = (sec.H - 2 * sec.tf) / sec.tw; return 'フランジ b/tf = ' + f(bf) + '（' + rk(bf, [9.5, 12, 15.5]) + '）／ウェブ d/tw = ' + f(dw) + '（' + rk(dw, [43, 45, 48]) + '）'; }
    if (sec.kind === 'BOX') { var dt = sec.H / sec.t; return 'D/t = ' + f(dt) + '（' + rk(dt, [33, 37, 48]) + '）'; }
    var d2 = sec.D / sec.t, k2 = 235 / F;
    return 'D/t = ' + f(d2) + '（' + (d2 <= 50 * k2 ? 'FA' : d2 <= 70 * k2 ? 'FB' : d2 <= 100 * k2 ? 'FC' : 'FD') + '）';
  }

  CHART.register({
    id: 's_col', group: 'S', no: '4-7', title: '柱の設計',
    ref: 'S規準 2005（5.3〜5.9・6.1〜6.4）、技術基準解説書（幅厚比）、チャート8 マニュアル 4-7',
    inputs: [
      { h: '基本' },
      { key: 'sec', label: '部材', type: 'sec', kinds: ['H', 'BOX', 'PIPE'], def: 'H-200x200x8x12' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SN400B' },
      { key: 'strong', label: '強軸の向き（H）', type: 'sel', options: ['X', 'Y'], def: 'X', note: 'ウェブが X 軸に平行なとき X' },
      { key: 'lkx', label: 'X 方向の座屈長さ', sym: 'lkx', unit: 'm', def: 3.5 },
      { key: 'lky', label: 'Y 方向の座屈長さ', sym: 'lky', unit: 'm', def: 3.5 },
      { key: 'lb', label: '圧縮フランジの支点間距離（0 で fb = ft）', sym: 'lb', unit: 'm', def: 3.5 },
      { key: 'dbl', label: '横座屈区間内で曲げを複曲率とする', type: 'sel', options: YN, def: 'しない' },
      { key: 'old', label: '旧規準で fb を計算（H のみ）', type: 'sel', options: YN, def: 'しない' },
      { key: 'biax', label: '長期の二軸曲げを考慮する', type: 'sel', options: YN, def: 'する' },
      { key: 'allS', label: '全応力を短期扱いにする', type: 'sel', options: YN, def: 'しない' },
      { h: '応力（軸力は圧縮を正）' },
      { key: 'NL', label: '長期軸力', sym: 'NL', unit: 'kN', def: 300 },
      { key: 'NEX', label: 'X 方向 地震時軸力（正加力時）', sym: 'NEX', unit: 'kN', def: 50, note: '引張は負' },
      { key: 'NEY', label: 'Y 方向 地震時軸力（正加力時）', sym: 'NEY', unit: 'kN', def: 30, note: '引張は負' },
      { key: 'MLX', label: 'X 方向 長期曲げ', unit: 'kN·m', cols: ENDS, def: [10, 5] },
      { key: 'MEX', label: 'X 方向 地震時曲げ', unit: 'kN·m', cols: ENDS, def: [40, 50] },
      { key: 'QLX', label: 'X 方向 長期せん断力', unit: 'kN', def: 4 },
      { key: 'QEX', label: 'X 方向 地震時せん断力', unit: 'kN', def: 26 },
      { key: 'MLY', label: 'Y 方向 長期曲げ', unit: 'kN·m', cols: ENDS, def: [6, 3] },
      { key: 'MEY', label: 'Y 方向 地震時曲げ', unit: 'kN·m', cols: ENDS, def: [15, 20] },
      { key: 'QLY', label: 'Y 方向 長期せん断力', unit: 'kN', def: 3 },
      { key: 'QEY', label: 'Y 方向 地震時せん断力', unit: 'kN', def: 10 }
    ],
    calc: function (v, K) {
      K.h('断面');
      var o = C.section(K, v.sec, v.mat, ['H', 'BOX', 'PIPE']), sec = o.sec, F = o.F;
      K.txt('幅厚比ランク', rank(sec, F));
      // 方向ごとの断面性能（X 方向の応力 = X 方向の曲げ）
      var sx = v.strong === 'X' || sec.kind !== 'H';
      var D = {
        X: { Z: sx ? sec.Zx : sec.Zy, i: sx ? sec.ix : sec.iy, strong: sec.kind === 'H' ? sx : true, lk: v.lkx },
        Y: { Z: sx ? sec.Zy : sec.Zx, i: sx ? sec.iy : sec.ix, strong: sec.kind === 'H' ? !sx : true, lk: v.lky }
      };
      ['X', 'Y'].forEach(function (d) {
        var p = D[d];
        if (sec.kind === 'H') p.Aw = p.strong ? sec.Aw : 2 * sec.B * sec.tf;
        else if (sec.kind === 'BOX') p.Aw = 2 * (sec.H - 2 * sec.t) * sec.t;
        else p.Aw = sec.A / 2;
      });

      K.h('許容応力度（長期）');
      if (!(v.lkx > 0) || !(v.lky > 0)) K.stop('座屈長さ lkx・lky が未入力');
      var lx = K.v('細長比（X 方向）', 'λx', v.lkx * 1000 / D.X.i, '', 'lkx/i', f(v.lkx * 1000) + '/' + f(D.X.i), 'lamx');
      var ly = K.v('細長比（Y 方向）', 'λy', v.lky * 1000 / D.Y.i, '', 'lky/i', f(v.lky * 1000) + '/' + f(D.Y.i), 'lamy');
      K.out('lam', '細長比 λ（大きい方）', Math.max(lx, ly), '');
      var ft = C.ft(K, F, 1);
      var fc = C.fc(K, F, Math.max(lx, ly), 1, 200);
      var fs = C.fs(K, F, 1);
      // fb：H の強軸は柱頭・柱脚の曲げから C を出す（長期・短期で別）
      function fbOf(d, Mt, Mb, label) {
        var p = D[d];
        if (sec.kind !== 'H' || !p.strong) return ft;
        var lb = v.lb * 1000;
        if (!(lb > 0)) return ft;
        var M1 = Math.max(Math.abs(Mt), Math.abs(Mb)), M2 = Math.min(Math.abs(Mt), Math.abs(Mb));
        var r = M1 > 0 ? (v.dbl === 'する' ? 1 : -1) * M2 / M1 : null;
        var Cc = r == null ? 1 : Math.min(1.75 + 1.05 * r + 0.3 * r * r, 2.3);
        K.txt('fb（' + label + '）', 'M1 = ' + f(M1) + '、M2 = ' + f(M2) + ' kN·m（' + (v.dbl === 'する' ? '複曲率' : '単曲率') + '）');
        return C.fb(K, { sec: sec, F: F, kk: 1, lt: true, lb: lb, C: Cc, r: r, old: v.old === 'する' });
      }
      if (sec.kind !== 'H') K.note('鋼管のため fb = ft');

      var biax = v.biax === 'する', allS = v.allS === 'する';
      var fbLX = fbOf('X', v.MLX[0], v.MLX[1], '長期 X'), fbLY = fbOf('Y', v.MLY[0], v.MLY[1], '長期 Y');
      K.out('fbLX', 'fb 長期 X', fbLX, 'N/mm2');

      // 1 ケースの検定（kk：許容応力度の倍率）
      function one(label, N, d, M, fb, kk, Mo, fbo, key) {
        var p = D[d], po = D[d === 'X' ? 'Y' : 'X'];
        var sb = M * 1e6 / p.Z;
        K.v(label + ' 曲げ応力度', 'σb', sb, 'N/mm2', 'M/Z', f(M) + '×10⁶/' + f(p.Z));
        var add = 0;
        if (biax && Mo) { add = Mo * 1e6 / po.Z / (fbo * kk); K.v('直交方向の長期 σb/fb', '', add, '', '', f(Mo) + '×10⁶/' + f(po.Z) + '/' + f(fbo * kk)); }
        var r;
        if (N > 0) {
          var sc = N * 1000 / sec.A;
          r = Math.max(sc / (fc * kk) + sb / (fb * kk) + add, (sb - sc) / (ft * kk) + add);
          K.v(label + ' σc/fc + σb/fb' + (add ? ' + 直交' : ''), '', r, '', '', f(sc / (fc * kk)) + ' + ' + f(sb / (fb * kk)) + (add ? ' + ' + f(add) : ''));
        } else {
          var st = -N * 1000 / sec.A, q1 = (st + sb) / (ft * kk) + add, q2 = (sb - st) / (fb * kk) + add;
          r = Math.max(q1, q2);
          K.v(label + ' (σt + σb)/ft' + (add ? ' + 直交' : ''), '', q1, '', '', '(' + f(st) + ' + ' + f(sb) + ')/' + f(ft * kk) + (add ? ' + ' + f(add) : ''));
          if (q2 > q1) K.v(label + ' (σb − σt)/fb' + (add ? ' + 直交' : ''), '', q2, '', '', '(' + f(sb) + ' − ' + f(st) + ')/' + f(fb * kk) + (add ? ' + ' + f(add) : ''));
        }
        return K.check(label, r, 1, '', { key: key });
      }

      var kL = allS ? 1.5 : 1;
      K.h('長期の検定');
      for (var e = 0; e < 2; e++) {
        one('長期 X ' + ENDS[e], v.NL, 'X', Math.abs(v.MLX[e]), fbLX, kL, Math.abs(v.MLY[e]), fbLY, 'rLX' + e);
        if (!biax) one('長期 Y ' + ENDS[e], v.NL, 'Y', Math.abs(v.MLY[e]), fbLY, kL, 0, 0, 'rLY' + e);
      }
      K.v('長期 X せん断応力度', 'τ', v.QLX * 1000 / D.X.Aw, 'N/mm2', 'QL/Aw', f(v.QLX) + '×10³/' + f(D.X.Aw));
      K.check('長期 X せん断', (v.QLX * 1000 / D.X.Aw), fs * kL, 'N/mm2', { key: 'rQLX' });
      K.v('長期 Y せん断応力度', 'τ', v.QLY * 1000 / D.Y.Aw, 'N/mm2', 'QL/Aw', f(v.QLY) + '×10³/' + f(D.Y.Aw));
      K.check('長期 Y せん断', (v.QLY * 1000 / D.Y.Aw), fs * kL, 'N/mm2', { key: 'rQLY' });

      [['X', v.NEX, v.MLX, v.MEX, v.QLX, v.QEX, v.MLY, fbLY], ['Y', v.NEY, v.MLY, v.MEY, v.QLY, v.QEY, v.MLX, fbLX]].forEach(function (c) {
        var d = c[0];
        K.h('短期 ' + d + ' 方向');
        var Ms = [Math.abs(c[2][0]) + Math.abs(c[3][0]), Math.abs(c[2][1]) + Math.abs(c[3][1])];
        K.v('短期曲げ 柱頭', 'MS', Ms[0], 'kN·m', '|ML| + |ME|', f(Math.abs(c[2][0])) + ' + ' + f(Math.abs(c[3][0])));
        K.v('短期曲げ 柱脚', 'MS', Ms[1], 'kN·m', '|ML| + |ME|', f(Math.abs(c[2][1])) + ' + ' + f(Math.abs(c[3][1])));
        var fbS = fbOf(d, Ms[0], Ms[1], '短期 ' + d);
        [['正加力', v.NL + c[1]], ['負加力', v.NL - c[1]]].forEach(function (g) {
          K.v('軸力（' + g[0] + '）', 'N', g[1], 'kN', g[0] === '正加力' ? 'NL + NE' : 'NL - NE');
          for (var e2 = 0; e2 < 2; e2++) one('短期 ' + d + g[0] + ' ' + ENDS[e2], g[1], d, Ms[e2], fbS, 1.5, Math.abs(c[6][e2]), c[7], 'rS' + d + (g[0] === '正加力' ? 'p' : 'm') + e2);
        });
        var Qs = Math.abs(c[4]) + Math.abs(c[5]);
        K.v('短期せん断応力度', 'τ', Qs * 1000 / D[d].Aw, 'N/mm2', '(QL + QE)/Aw', f(Qs) + '×10³/' + f(D[d].Aw));
        K.check('短期 ' + d + ' せん断', Qs * 1000 / D[d].Aw, fs * 1.5, 'N/mm2', { key: 'rQS' + d });
      });
    },
    excel: [{
      id: 'wba93a2b9', label: '鉄骨柱の設計.xls（柱検定(1)、断面と応力を上書き）', sheet: '柱検定(1)',
      set: function (v) {
        var p = S.get(v.sec) || {};
        return {
          E5: v.lkx * 1000, E6: v.mat, E7: S.F(v.mat, 0), E9: p.A / 100, E10: p.Zx / 1e3, E11: p.Zy / 1e3, E13: p.ix / 10, E14: p.iy / 10, E15: 1,
          E32: -v.NL, E33: v.MLX[1], F33: v.MLX[0], E34: v.MLY[1], F34: v.MLY[0], E35: v.QLX, F35: v.QLX, E36: v.QLY, F36: v.QLY
        };
      },
      get: [
        { key: 'fc', cell: 'E20', label: 'fc（長期）' },
        { key: 'ft', cell: 'E21', label: 'ft（長期）' },
        { key: 'fbLX', cell: 'E24', label: 'fb（長期、強軸）' },
        { key: 'rLX0', cell: 'F72', label: '長期 柱頭 検定比（二軸）' }
      ],
      note: 'lkx = lky のときだけ比較可。fc の差はエクセル E20 の ν の誤り、fb はエクセルが常に ft（照合メモ④）。'
    }, {
      id: 'wb1a0cbde', label: '鉄骨ポスト柱の設計.xls（P3 の行に断面・長さ・軸力を入れる、軸力のみ）', sheet: 'ポスト柱の設計',
      set: function (v) {
        var p = S.get(v.sec) || {};
        return { G13: p.A / 100, H13: p.ix / 10, I13: p.iy / 10, E23: v.NL, E50: v.lkx * 1000, F50: v.lkx * 1000 };
      },
      get: [{ key: 'lam', cell: 'G50', label: '細長比 λ（P3）' }],
      note: 'エクセルの fc は手入力のため λ のみ比較。'
    }, {
      id: 'w487c0570', label: '圧縮と座屈.xls（Sheet1 の 1 行目の λ を上書き）', sheet: 'Sheet1',
      set: function (v) {
        var p = S.get(v.sec) || {}, lam = Math.max(v.lkx * 1000 / (v.strong === 'X' || p.kind !== 'H' ? p.ix : p.iy), v.lky * 1000 / (v.strong === 'X' || p.kind !== 'H' ? p.iy : p.ix));
        return { C2: S.F(v.mat, 0), G9: lam };
      },
      get: [{ key: 'fc', cell: 'K9', label: 'fc（長期）' }],
      note: 'エクセルの Λ は重力単位系の式（1.2% 大）。'
    }]
  });
})();
