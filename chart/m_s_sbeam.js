/* Sチャート 4-1 小梁の設計（S規準 2005：許容応力度 (5.3)(5.4)(5.7)〜(5.9)、組合せ (6.1)(6.2)、表5.2 ボルト）
 * チャート8 マニュアル 4-1 の方法：
 *   設計曲げ … 単純梁はスパン中央（端部に強制曲げがあれば max(M1,M2,M3)、「最大値」指定で全長の最大）、二連梁は中間支点、片持梁は基端
 *   C の値 … 単純梁で検定位置に座屈止めがなければ C=1、あれば検定位置 M1 と lb 離れた位置 M2 から。片持梁は曲げを直線として M1・M2
 *   端部ボルト … 単純梁のみ。せん断力と軸力の合力 / 本数
 * 未対応：荷重形の一般形（等分布＋中央集中のみ）、主軸の傾斜・山形鋼、合成梁、横補剛材としての検証、耐火被覆重量
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var YN = ['しない', 'する'];


  CHART.register({
    id: 's_sbeam', group: 'S', no: '4-1', title: '小梁の設計',
    ref: 'S規準 2005（5.3〜5.9・6.1・6.2・表5.2）、チャート8 マニュアル 4-1',
    figure: function (v) {
      var G = CHART.fig, dir = v.direct === 'する', two = v.type === '二連梁', sup = v.type === '片持梁' ? 'cant' : 'simple';
      var hasL = !dir && (+v.w || +v.P), y = hasL ? 66 : 28;
      var f = G.beam({ sup: sup, L: v.L, w: !dir && +v.w ? 'w = ' + v.w + ' kN/m' : null, P: !dir && +v.P ? 'P = ' + v.P + ' kN' : null, title: (v.type || '単純梁') + (dir ? '（設計応力を直接入力）' : '') + (+v.N ? '　N = ' + v.N + ' kN' : '') });
      if (two) f.svg = f.svg.replace('</svg>', G.P('M190 ' + (y + 3) + 'L182 ' + (y + 14) + 'H198Z', { fill: '#fff' }) + G.L(178, y + 17, 202, y + 17) + '</svg>');
      return [f, G.steelSec(v.sec, '断面')];
    },
    inputs: [
      { h: '基本' },
      { key: 'type', label: '梁の種別', type: 'sel', options: ['単純梁', '二連梁', '片持梁'], def: '単純梁' },
      { key: 'L', label: 'スパン（片持梁は出）', sym: 'L', unit: 'm', def: 4.727 },
      { key: 'sec', label: '部材', type: 'sec', kinds: ['H', 'CH', 'LC', 'BOX', 'PIPE'], def: 'H-148x100x6x9' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SS400' },
      { key: 'term', label: '荷重種別', type: 'sel', options: ['長期', '短期'], def: '長期' },
      { h: '荷重' },
      { key: 'direct', label: 'すべての設計応力を直接入力する', type: 'sel', options: YN, def: 'しない' },
      { key: 'w', label: '等分布荷重', sym: 'w', unit: 'kN/m', def: 12, show: function (v) { return v.direct !== 'する'; } },
      { key: 'P', label: '集中荷重（スパン中央／片持梁は先端）', sym: 'P', unit: 'kN', def: 0, show: function (v) { return v.direct !== 'する'; } },
      { key: 'Md', label: '設計曲げモーメント', sym: 'M', unit: 'kN·m', def: 0, show: function (v) { return v.direct === 'する'; } },
      { key: 'Qd', label: '設計せん断力', sym: 'Q', unit: 'kN', def: 0, show: function (v) { return v.direct === 'する'; } },
      { key: 'N', label: '軸力（圧縮を正）', sym: 'N', unit: 'kN', def: 0 },
      { key: 'self', label: '梁自重を自動計算する', type: 'sel', options: YN, def: 'しない' },
      { key: 'mode', label: '単純梁の設計曲げ', type: 'sel', options: ['中央部の値', '最大値'], def: '中央部の値', show: function (v) { return v.type === '単純梁' && v.direct !== 'する'; } },
      { key: 'ML', label: '梁端の強制曲げ 左（上端引張を正）', unit: 'kN·m', def: 0, show: function (v) { return v.type === '単純梁' && v.direct !== 'する'; } },
      { key: 'MR', label: '梁端の強制曲げ 右（上端引張を正）', unit: 'kN·m', def: 0, show: function (v) { return v.type === '単純梁' && v.direct !== 'する'; } },
      { h: '許容曲げ応力度' },
      { key: 'lt', label: '横座屈を考慮', type: 'sel', options: YN, def: 'する' },
      { key: 'lb', label: '圧縮フランジの支点間距離', sym: 'lb', unit: 'm', def: 4.0, note: '単純梁は中央部、二連梁は中間支点部、片持梁は基端部' },
      { key: 'brace', label: '断面検定位置に座屈止めがある', type: 'sel', options: YN, def: 'しない' },
      { key: 'old', label: '旧規準で計算（H形鋼のみ）', type: 'sel', options: YN, def: 'しない' },
      { h: '端部ボルト（単純梁）' },
      { key: 'bolt', label: '使用ボルト', type: 'sel', options: ['なし', '中ボルト', 'F8T', 'F10T', 'F11T'], def: 'F10T' },
      { key: 'bd', label: 'ボルト径', unit: 'mm', def: 16 },
      { key: 'bn', label: '本数（0 で必要本数）', unit: '本', def: 2 },
      { key: 'planes', label: '二面摩擦', type: 'sel', options: YN, def: 'しない' },
      { key: 'mu04', label: '摩擦係数 0.4（溶融亜鉛めっき）', type: 'sel', options: YN, def: 'しない' },
      { h: 'たわみ' },
      { key: 'dlim', label: 'たわみの制限 δ/L ≦ 1/', unit: '', def: 250 }
    ],
    calc: function (v, K) {
      var L = v.L, type = v.type, kk = C.k(v.term), direct = v.direct === 'する';
      if (!(L > 0)) K.stop('スパン L が未入力');
      K.h('断面');
      var o = C.section(K, v.sec, v.mat, ['H', 'CH', 'LC', 'BOX', 'PIPE']), sec = o.sec, F = o.F;

      K.h('設計応力（' + v.term + '）');
      var ws = 0;
      if (v.self === 'する') ws = K.v('梁自重', 'ws', sec.w * 9.80665 / 1000, 'kN/m', 'w×g', f(sec.w) + '×9.807/1000', 'w_self');
      var M, Q1, Q2, bm = null, xc = null, Mf = null;
      if (direct) {
        // 直接入力の応力に自重による応力を足す
        var b0 = S.beam(type, L, ws, 0, 0, 0);
        var Ms0 = type === '単純梁' ? b0.M(L / 2) : type === '二連梁' ? b0.Ms : b0.M(0);
        M = K.v('設計曲げモーメント', 'M', Math.abs(v.Md) + Math.abs(Ms0), 'kN·m', ws ? '|M入力| + 自重分' : '直接入力', ws ? f(Math.abs(v.Md)) + ' + ' + f(Math.abs(Ms0)) : '', 'M');
        Q1 = K.v('設計せん断力', 'Q', Math.abs(v.Qd) + b0.Q1, 'kN', ws ? '|Q入力| + 自重分' : '直接入力', '', 'Q1'); Q2 = Q1;
      } else {
        var w = v.w + ws, P = v.P, ML = type === '単純梁' ? v.ML : 0, MR = type === '単純梁' ? v.MR : 0;
        if (ws) K.v('等分布荷重（自重込み）', 'w', w, 'kN/m', 'w + ws', f(v.w) + ' + ' + f(ws));
        bm = S.beam(type, L, w, P, ML, MR);
        if (type === '単純梁') {
          var M2c = bm.M(L / 2);
          K.v('中央部', 'M2', M2c, 'kN·m', 'wL²/8 + PL/4' + (ML || MR ? ' - (ML+MR)/2' : ''), f(w) + '×' + f(L) + '²/8 + ' + f(P) + '×' + f(L) + '/4' + (ML || MR ? ' - (' + f(ML) + '+' + f(MR) + ')/2' : ''));
          xc = L / 2; M = Math.abs(M2c);
          if (ML || MR) {
            K.v('左端 / 右端', 'M1', -ML, 'kN·m', '', 'M3 = ' + f(-MR));
            if (Math.abs(ML) > M) { M = Math.abs(ML); xc = 0; }
            if (Math.abs(MR) > M) { M = Math.abs(MR); xc = L; }
          }
          if (v.mode === '最大値') {
            for (var i = 0; i <= 400; i++) { var x = L * i / 400, m = Math.abs(bm.M(x)); if (m > M + 1e-12) { M = m; xc = x; } }
            K.note('全長の最大値（x = ' + f(xc) + ' m）');
          }
          M = K.v('設計曲げモーメント', 'M', M, 'kN·m', (ML || MR || v.mode === '最大値') ? 'max(|M1|, |M2|, |M3|)' : 'M2', '', 'M');
        } else if (type === '二連梁') {
          M = K.v('中間支点の負曲げ', 'M', Math.abs(bm.Ms), 'kN·m', 'wL²/8 + 3PL/16', f(w) + '×' + f(L) + '²/8 + 3×' + f(P) + '×' + f(L) + '/16', 'M');
          xc = L;
        } else {
          M = K.v('基端の負曲げ', 'M', Math.abs(bm.M(0)), 'kN·m', 'wL²/2 + PL', f(w) + '×' + f(L) + '²/2 + ' + f(P) + '×' + f(L), 'M');
          xc = 0;
        }
        Q1 = K.v('せん断力（大きい側）', 'Q1', bm.Q1, 'kN', type === '単純梁' ? 'wL/2 + P/2' + (ML || MR ? ' + |ML-MR|/L' : '') : type === '二連梁' ? '5wL/8 + 11P/16（中間支点側）' : 'wL + P', '', 'Q1');
        Q2 = K.v('せん断力（小さい側）', 'Q2', bm.Q2, 'kN', '', '', 'Q2');
      }
      var N = v.N;
      if (N) K.v('軸力（圧縮を正）', 'N', N, 'kN', '入力');

      K.h('許容応力度（' + v.term + '）');
      var ft = C.ft(K, F, kk);
      var fc = null;
      if (N > 0) {
        var lb0 = (v.lb > 0 ? v.lb : L) * 1000;
        var lam = Math.max(L * 1000 / sec.ix, lb0 / sec.iy);
        K.v('細長比', 'λ', lam, '', 'max(L/ix, lb/iy)', 'max(' + f(L * 1000) + '/' + f(sec.ix) + ', ' + f(lb0) + '/' + f(sec.iy) + ')');
        K.note('座屈長さは強軸 L、弱軸 lb');
        fc = C.fc(K, F, lam, kk, 250);
      }
      // C の値
      var lt = v.lt === 'する', Cc = 1, r = null;
      if (lt && (sec.kind === 'H' || sec.kind === 'CH' || sec.kind === 'LC')) {
        var lbm = v.lb;
        if (!(lbm > 0)) K.stop('横座屈を考慮する場合は lb が必要');
        if (direct) {
          if (type === '片持梁') { r = -(1 - Math.min(lbm / L, 1)); }
          else if (type === '二連梁' || v.brace === 'する') K.note('応力の直接入力のため C = 1');
        } else if (type === '片持梁') {
          r = -(1 - Math.min(lbm / L, 1)); // 曲げを直線と仮定：M2 = M1(1 - lb/L)（単曲率）
          K.note('曲げを直線と仮定し M2 = M1(1 − lb/L)');
        } else if (type === '二連梁' || (v.brace === 'する') || xc === 0 || xc === L) {
          var dir = xc > L / 2 ? -1 : xc < L / 2 ? 1 : -1;
          var x2 = Math.min(Math.max(xc + dir * lbm, 0), L);
          var M1 = bm.M(xc), M2 = bm.M(x2), inner = false;
          for (var j = 1; j < 100; j++) { var xx = xc + (x2 - xc) * j / 100; if (Math.abs(bm.M(xx)) > Math.abs(M1) + 1e-9) inner = true; }
          K.v('検定位置の曲げ', 'M1', M1, 'kN·m');
          K.v('lb 離れた位置の曲げ', 'M2', M2, 'kN·m', 'x = ' + f(x2) + ' m');
          if (!inner) { var cc = S.C(M1, M2, false); Cc = cc.C; r = cc.r; }
        }
        if (r != null) Cc = Math.min(1.75 + 1.05 * r + 0.3 * r * r, 2.3);
      }
      var fb = C.fb(K, { sec: sec, F: F, kk: kk, lt: lt, lb: v.lb * 1000, C: Cc, r: r, old: v.old === 'する' });

      K.h('断面検定');
      var sb = K.v('曲げ応力度', 'σb', M * 1e6 / sec.Zx, 'N/mm2', 'M/Zx', f(M) + '×10⁶/' + f(sec.Zx), 'sb');
      K.v('曲げの検定比', 'σb/fb', sb / fb, '', '', f(sb) + '/' + f(fb), 'rM');
      C.combo(K, { label: N ? '軸力＋曲げ' : '曲げ', N: N, A: sec.A, sb: sb, ft: ft, fb: fb, fc: fc, key: 'rMN' });
      var Aw = sec.kind === 'H' || sec.kind === 'CH' || sec.kind === 'LC' ? sec.Aw : sec.kind === 'BOX' ? 2 * (sec.H - 2 * sec.t) * sec.t : sec.A / 2;
      var fs = C.fs(K, F, kk);
      var tau = K.v('ウェブのせん断応力度', 'τ', Q1 * 1000 / Aw, 'N/mm2', 'Q1/Aw', f(Q1) + '×10³/' + f(Aw) + (sec.kind === 'H' ? '（Aw=(H-2tf)tw）' : ''), 'tau');
      K.check('せん断', tau, fs, 'N/mm2', { key: 'rS' });

      if (type === '単純梁' && v.bolt !== 'なし') {
        K.h('端部ボルト');
        C.bolt(K, { type: v.bolt, d: v.bd, n: v.bn, planes: v.planes === 'する' ? 2 : 1, mu04: v.mu04 === 'する', Q: Q1, N: N, kk: kk });
      }

      if (!direct) {
        K.h('たわみ');
        var EI = S.E * sec.Ix;
        var d = K.v('たわみ' + (ws ? '（自重込み）' : ''), 'δ', bm.dcoef(EI), 'mm', bm.dexpr, 'E=' + S.E + ', I=' + f(sec.Ix / 1e4) + 'cm4', 'delta');
        K.v('', 'δ/L', d / (L * 1000), '', '', '1/' + f(L * 1000 / Math.max(d, 1e-9), 0), 'dL');
        if (v.dlim > 0) K.check('たわみ', d / (L * 1000), 1 / v.dlim, '', { sym: 'δ/L' });
      }
    },
    excel: [{
      id: 'w37ab205e', label: '鉄骨小梁の設計.xls（梁検定(1) 番号1）', sheet: '梁検定(1)',
      set: function (v) {
        var p = S.get(v.sec) || {};
        return {
          "S梁の設計!E16": v.mat, "S梁の設計!F16": S.F(v.mat, 0), "S梁の設計!G16": p.A / 100, "S梁の設計!H16": p.Zx / 1e3, "S梁の設計!I16": p.Ix / 1e4,
          "S梁の設計!L16": p.iT / 10, "S梁の設計!P16": p.H, "S梁の設計!Q16": p.B, "S梁の設計!R16": p.tw, "S梁の設計!S16": p.tf,
          E3: 'B14', F6: v.w, G6: v.w, E7: 1000, F8: 0, G8: 0, E9: 0, E10: v.L * 1000, E11: v.lb * 1000,
          E25: v.lt === 'する' ? '横座屈考慮する' : '横座屈考慮しない', E26: '', E41: -v.N, E42: 0, G42: 0, E52: 1
        };
      },
      get: [
        { key: 'M', cell: 'F42', label: '設計曲げ M（中央）' },
        { key: 'Q1', cell: 'E43', label: 'せん断力 Q' },
        { key: 'ft', cell: 'E28', label: 'ft（長期）' },
        { key: 'fb', cell: 'E31', label: 'fb（長期）' },
        { key: 'rM', cell: 'F46', label: 'σb/fb' },
        { key: 'fs', cell: 'E33', label: 'fs（長期）' },
        { key: 'delta', cell: 'E53', label: 'たわみ δ', scale: 10 }
      ],
      note: '長期・単純梁・等分布（自重・ボルト・軸力なし）で比較。fb の差はエクセルの ib 参照列の誤り（照合メモ①）。'
    }, {
      id: 'wec178380', label: '鉄骨材断面算定.xls（小梁：等分布 ピン-ピン）', sheet: '小梁',
      set: function (v) { var p = S.get(v.sec) || {}; return { C8: v.L, D8: v.w, I8: p.Ix / 1e4 }; },
      get: [
        { key: 'Q1', cell: 'E8', label: 'Q' },
        { key: 'M', cell: 'F8', label: 'M' },
        { key: 'delta', cell: 'J8', label: 'たわみ δ', scale: 10 }
      ],
      note: '単純梁・等分布・自重なしで比較。fb（G8）は手入力。'
    }]
  });
})();
