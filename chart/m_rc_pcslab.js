/* PC床版の設計（プレテンション PC 板＋トップコンクリートの合成床版、単純支持）
 *   縁応力度 σ = P/A ∓ P·e/Z ± M/Z（圧縮を正）を施工の段階ごとに重ね合わせる
 *   許容応力度：PC規準（2022）8条 表8.1・表8.2（普通コンクリート）
 *   断面諸係数（PC 板・合成断面）はメーカーの値を入力する
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;

  C.register({
    id: 'rc_pcslab', group: 'RC', no: '3-23', title: 'PC床版の設計',
    ref: 'PC規準（2022）8条 表8.1・表8.2、縁応力度の重ね合わせ（自重時・架設時・トップコン打設時・設計時）',
    figure: function (v, K) {
      var G = CHART.fig, x1 = 40, x2 = 340, y = 60, s = '', L = +v.L > 0 ? +v.L : 0, a = +v.a >= 0 ? +v.a : 0, xa, k;
      // 立面：スパン・自重時の支点位置
      s += G.R(x1, y - 4, x2 - x1, 8, { fill: '#e9edf1' });
      s += G.P('M' + x1 + ' ' + (y + 4) + 'L' + (x1 - 8) + ' ' + (y + 17) + 'H' + (x1 + 8) + 'Z', { fill: '#fff' }) + G.P('M' + x2 + ' ' + (y + 4) + 'L' + (x2 - 8) + ' ' + (y + 15) + 'H' + (x2 + 8) + 'Z', { fill: '#fff' }) + G.C(x2 - 4, y + 18, 2.5) + G.C(x2 + 4, y + 18, 2.5);
      if (L > 0 && a > 0 && 2 * a < L) {
        k = (x2 - x1) / L; xa = x1 + a * k;
        s += G.L(xa, y - 14, xa, y - 5, { w: 0.8, dash: '2 2' }) + G.L(x2 - a * k, y - 14, x2 - a * k, y - 5, { w: 0.8, dash: '2 2' });
        s += G.dimH(x1, xa, y - 20, 'a = ' + v.a + ' m') + G.T(xa, y - 42, '自重時の支点位置', { size: 10, c: '#5d6b77' });
      }
      s += G.dimH(x1, x2, y + 44, 'L = ' + v.L + ' m');
      s += G.T((x1 + x2) / 2, y - 10, 'w = ' + v.w + ' kN/m2（仕上げ＋積載）', { size: 10.5 });
      var f1 = { title: 'PC 床版（スパン）', svg: G.svg(400, y + 56, s) };
      // 合成断面（1 枚の幅）
      var Bm = (+v.B || 1.825) * 1000, H = +v.H || 400, tt = +v.tt || 0, kk = Math.min(220 / Bm, 110 / H), w = Bm * kk, h = H * kk, x0 = 60, y0 = 24, t = '';
      var htt = Math.min(tt, H) * kk;
      t += G.R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 }) + G.R(x0, y0, w, htt, { fill: '#dfe6df' }) + G.L(x0, y0 + htt, x0 + w, y0 + htt, { w: 0.8, dash: '4 2' });
      var np = Math.max(0, Math.min(20, Math.round(v.np || 0))), ys = y0 + h - (+v.hs || 0) * 10 * kk;
      for (var i = 0; i < np; i++) t += G.C(x0 + w * (i + 0.5) / np, ys, 2.4, { fill: '#1f2a33', w: 0 });
      t += G.T(x0 + w + 8, y0 + htt / 2 + 4, 'トップコン t=' + v.tt, { a: 'start', size: 10.5 }) + G.T(x0 + w + 8, ys + 4, 'PC 鋼材 ' + v.np + ' 本', { a: 'start', size: 10.5 });
      t += G.T(x0 + w + 8, ys + 19, 'PC 板（下側）', { a: 'start', size: 10.5, c: '#5d6b77' });
      t += G.dimH(x0, x0 + w, y0 + h + 24, 'B = ' + (+v.B * 1000) + ' mm') + G.dimV(x0 - 16, y0, y0 + h, 'H = ' + H);
      return [f1, { title: '合成断面（1 枚）', svg: G.svg(x0 + w + 130, y0 + h + 34, t) }];
    },
    inputs: [
      { h: '材料' },
      { key: 'Fc', label: 'PC 板のコンクリート', sym: 'Fc', unit: 'N/mm2', def: 50 },
      { key: 'Fci', label: 'プレストレス導入時の圧縮強度', sym: 'Fci', unit: 'N/mm2', def: 35 },
      { key: 'Fct', label: 'トップコンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'ps', label: 'プレストレスの種別', type: 'sel', def: 'パーシャル', options: ['フル', 'パーシャル'] },
      { h: 'スパン・荷重' },
      { key: 'L', label: 'スパン', sym: 'L', unit: 'm', def: 7.3 },
      { key: 'B', label: '1 枚の幅（支配幅）', sym: 'B', unit: 'm', def: 1.825 },
      { key: 'a', label: '自重時の支点位置（端から）', sym: 'a', unit: 'm', def: 1.0 },
      { key: 'gam', label: 'PC 板の単位体積重量', unit: 'kN/m3', def: 25.5 },
      { key: 'wf', label: '架設時の付加荷重（型枠・作業）', unit: 'kN/m2', def: 0 },
      { key: 'tt', label: 'トップコンクリートの厚さ', unit: 'mm', def: 100 },
      { key: 'gt', label: 'トップコンの単位体積重量', unit: 'kN/m3', def: 24 },
      { key: 'w', label: '仕上げ＋積載', sym: 'w', unit: 'kN/m2', def: 4.38 },
      { key: 'kc', label: '中央曲げの低減 k（M中 = M0 − k·wL²/12）', def: 0.65 },
      { h: 'PC 板の断面（1 枚）' },
      { key: 'A', label: '断面積', sym: 'A', unit: 'cm2', def: 1635.4 },
      { key: 'yb', label: '図心（下縁から）', sym: 'yb', unit: 'cm', def: 20.85 },
      { key: 'Zt', label: '断面係数（上縁）', sym: 'Zt', unit: 'cm3', def: 13529 },
      { key: 'Zb', label: '断面係数（下縁）', sym: 'Zb', unit: 'cm3', def: 5939.3 },
      { key: 'np', label: 'PC 鋼材 本数', unit: '本', def: 6 },
      { key: 'P0', label: '1 本の導入緊張力', unit: 'kN', def: 125 },
      { key: 'hs', label: 'PC 鋼材の高さ（下縁から）', unit: 'cm', def: 12.1 },
      { key: 'eta', label: '有効率', sym: 'η', def: 0.8 },
      { h: '合成断面（1 枚分）' },
      { key: 'Zct', label: '断面係数（トップコン上縁）', unit: 'cm3', def: 19240 },
      { key: 'Zci', label: '断面係数（PC 板上縁）', unit: 'cm3', def: 72059 },
      { key: 'Zcb', label: '断面係数（下縁）', unit: 'cm3', def: 9959 },
      { key: 'H', label: '全厚', unit: 'mm', def: 400 },
      { h: '端部上端筋（M端 = wL²/12）' },
      { key: 'nE', label: '本数（1 枚の幅）', unit: '本', def: 6 },
      { key: 'barE', label: '径', type: 'bar', def: 'D13' },
      { key: 'gE', label: '材料', type: 'sel', def: 'SD295', options: ['SD295', 'SD345', 'SD390'] },
      { key: 'dtE', label: '上端筋の重心（上縁から）', unit: 'mm', def: 60 }
    ],
    calc: function (v, K) {
      var L = v.L, B = v.B, a = v.a;
      if (!(L > 0 && B > 0 && v.A > 0 && v.Zt > 0 && v.Zb > 0 && v.Zct > 0 && v.Zci > 0 && v.Zcb > 0)) K.stop('スパン・幅・断面諸係数を入力');
      if (!(a >= 0 && 2 * a < L)) K.stop('自重時の支点位置は 0 ≦ a < L/2');
      var A = v.A * 100, Zt = v.Zt * 1000, Zb = v.Zb * 1000, Zct = v.Zct * 1000, Zci = v.Zci * 1000, Zcb = v.Zcb * 1000;  // mm2・mm3
      var full = v.ps === 'フル', Fc = v.Fc;

      K.h('許容応力度（PC規準 表8.1・表8.2、普通コンクリート）');
      var fcC = K.v('施工時 許容圧縮', "f'c", Math.min(0.45 * Fc, v.Fci / 1.7), 'N/mm2', 'min(0.45Fc, Fci/1.7)', 'min(0.45×' + f(Fc) + ', ' + f(v.Fci) + '/1.7)');
      var ftC = K.v('施工時 許容引張（' + v.ps + '）', "f't", (full ? 1 : 2) * (0.49 + Fc / 100), 'N/mm2', (full ? '' : '2·') + '(0.49 + Fc/100)', '');
      var fcL = K.v('長期 許容圧縮', 'fc', Fc / 3, 'N/mm2', 'Fc/3', f(Fc) + '/3');
      var ftL = K.v('長期 許容引張（' + v.ps + '）', 'ft', full ? 0 : 0.49 + Fc / 100, 'N/mm2', full ? '0' : '0.49 + Fc/100', '');
      var fcT = K.v('トップコン 長期許容圧縮', 'fc', v.Fct / 3, 'N/mm2', 'Fc/3', f(v.Fct) + '/3');

      var e = K.v('PC 鋼材の偏心距離', 'e', (v.yb - v.hs) * 10, 'mm', 'yb − hs', '(' + f(v.yb) + '−' + f(v.hs) + ')×10');
      var P = K.v('導入時の緊張力', 'P', v.np * v.P0, 'kN', 'n·P0', f(v.np) + '×' + f(v.P0));
      var Pe = v.eta * P;
      function chk(nm, s, fc, ft, key) {
        if (s >= 0) K.check(nm + '（圧縮）', s, fc, 'N/mm2', { key: key, sym: 'σ/fc' });
        else if (ft > 0) K.check(nm + '（引張）', -s, ft, 'N/mm2', { key: key, sym: '|σ|/ft' });
        else K.judge(nm + '（引張）', false, 'σ = ' + f(s) + ' N/mm2、フルプレストレスは引張不可', key);
      }
      function pre(PkN) { return { t: PkN * 1e3 / A - PkN * 1e3 * e / Zt, b: PkN * 1e3 / A + PkN * 1e3 * e / Zb }; }

      K.h('自重時（P、支点は端から a）');
      var w1 = K.v('自重', 'w', v.gam * A / 1e6, 'kN/m', 'γ·A', f(v.gam) + '×' + f(A) + '/1e6');
      var M1 = K.v('曲げ（中央）', 'M', w1 * Math.pow(L - 2 * a, 2) / 8 - w1 * a * a / 2, 'kN·m', 'w(L−2a)²/8 − w·a²/2', f(w1) + '×' + f(L - 2 * a) + '²/8−' + f(w1) + '×' + f(a) + '²/2');
      var p1 = pre(P);
      var s1t = K.v('上縁', 'σ', p1.t + M1 * 1e6 / Zt, 'N/mm2', 'P/A − P·e/Zt + M/Zt', f(P) + 'e3/' + f(A) + '−' + f(P) + 'e3×' + f(e) + '/' + f(Zt) + '+' + f(M1) + 'e6/' + f(Zt), 's1t');
      var s1b = K.v('下縁', 'σ', p1.b - M1 * 1e6 / Zb, 'N/mm2', 'P/A + P·e/Zb − M/Zb', f(P) + 'e3/' + f(A) + '+' + f(P) + 'e3×' + f(e) + '/' + f(Zb) + '−' + f(M1) + 'e6/' + f(Zb), 's1b');
      chk('自重時 上縁', s1t, fcC, ftC, 'r1t'); chk('自重時 下縁', s1b, fcC, ftC, 'r1b');

      K.h('架設時（ηP、単純支持）');
      var w2 = K.v('荷重', 'w', w1 + v.wf * B, 'kN/m', '自重 + 付加荷重·B', f(w1) + '+' + f(v.wf) + '×' + f(B));
      var M2 = K.v('曲げ', 'M0', w2 * L * L / 8, 'kN·m', 'w·L²/8', f(w2) + '×' + f(L) + '²/8');
      var p2 = pre(Pe);
      var s2t = K.v('上縁', 'σ', p2.t + M2 * 1e6 / Zt, 'N/mm2', 'ηP/A − ηP·e/Zt + M/Zt', '', 's2t');
      var s2b = K.v('下縁', 'σ', p2.b - M2 * 1e6 / Zb, 'N/mm2', 'ηP/A + ηP·e/Zb − M/Zb', '', 's2b');
      chk('架設時 上縁', s2t, fcC, ftC, 'r2t'); chk('架設時 下縁', s2b, fcC, ftC, 'r2b');

      K.h('トップコン打設時（PC 板断面で負担）');
      var w3 = K.v('トップコン', 'w', v.gt * v.tt / 1000 * B, 'kN/m', 'γ·t·B', f(v.gt) + '×' + f(v.tt / 1000) + '×' + f(B));
      var M3 = K.v('曲げ', 'M0', w3 * L * L / 8, 'kN·m', 'w·L²/8', f(w3) + '×' + f(L) + '²/8');
      var s3t = K.v('上縁', 'σ', s2t + M3 * 1e6 / Zt, 'N/mm2', 'σ架 + M/Zt', f(s2t) + '+' + f(M3) + 'e6/' + f(Zt), 's3t');
      var s3b = K.v('下縁', 'σ', s2b - M3 * 1e6 / Zb, 'N/mm2', 'σ架 − M/Zb', f(s2b) + '−' + f(M3) + 'e6/' + f(Zb), 's3b');
      chk('トップコン打設時 上縁', s3t, fcC, ftC, 'r3t'); chk('トップコン打設時 下縁', s3b, fcC, ftC, 'r3b');

      K.h('設計時（仕上げ＋積載を合成断面で負担）');
      var w4 = K.v('荷重', 'w', v.w * B, 'kN/m', 'w·B', f(v.w) + '×' + f(B));
      var M0 = w4 * L * L / 8, Me = K.v('端部曲げ', 'M端', w4 * L * L / 12, 'kN·m', 'w·L²/12', f(w4) + '×' + f(L) + '²/12', 'Me');
      var M4 = K.v('中央曲げ', 'M中', M0 - v.kc * Me, 'kN·m', 'w·L²/8 − k·M端', f(M0) + '−' + f(v.kc) + '×' + f(Me), 'M4');
      var s4tt = K.v('トップコン上縁', 'σ', M4 * 1e6 / Zct, 'N/mm2', 'M/Zct', f(M4) + 'e6/' + f(Zct), 's4tt');
      var s4t = K.v('PC 板上縁', 'σ', s3t + M4 * 1e6 / Zci, 'N/mm2', 'σト + M/Zci', f(s3t) + '+' + f(M4) + 'e6/' + f(Zci), 's4t');
      var s4b = K.v('下縁', 'σ', s3b - M4 * 1e6 / Zcb, 'N/mm2', 'σト − M/Zcb', f(s3b) + '−' + f(M4) + 'e6/' + f(Zcb), 's4b');
      chk('設計時 トップコン上縁', s4tt, fcT, 0.49 + v.Fct / 100, 'r4tt');
      chk('設計時 PC 板上縁', s4t, fcL, ftL, 'r4t');
      chk('設計時 下縁', s4b, fcL, ftL, 'r4b');

      K.h('端部上端筋');
      var bE = rc.bar(v.barE); if (!bE) K.stop('鉄筋径が不明');
      var d = K.v('有効せい', 'd', v.H - v.dtE, 'mm', 'H − dt', f(v.H) + '−' + f(v.dtE));
      var ft = rc.ft(v.gE, bE.name, 'L');
      var atr = K.v('必要鉄筋量', 'at', Me * 1e6 / (ft * 7 / 8 * d), 'mm2', 'M端/(ft·7/8·d)', f(Me) + 'e6/(' + f(ft) + '×7/8×' + f(d) + ')', 'atreq');
      var at = K.v('配筋 ' + v.nE + '-' + bE.name, 'at', v.nE * bE.a, 'mm2', '', '');
      K.check('端部上端筋', atr, at, 'mm2', { key: 'rE', sym: 'at必要/at' });
    },
    excel: [{
      id: 'w8a6d79a6', label: 'PC床版の設計.xls（PS1）', sheet: ' (PS1)',
      set: function (v) {
        var yt = (v.A > 0 && v.Zt > 0 && v.Zb > 0) ? v.yb * v.Zb / v.Zt : 0;
        return {
          K2: v.Fc, E3: v.L, F4: v.w * 1000, G21: v.B, U5: v.A, U6: yt, U7: v.yb, U8: v.Zt / 1e5, U9: v.Zb / 1e5, M12: v.hs,
          F16: v.np, H16: 1, D17: v.P0, K17: v.eta, F18: 0, U17: v.Zct / 1e5, U18: v.Zci / 1e5, U19: v.Zcb / 1e5, S22: v.gam, C25: v.a,
          S28: v.wf, P33: v.gt * v.tt / 1000, S40: v.kc, A10: v.H / 10
        };
      },
      get: [
        { key: 's1t', cell: 'AK46', label: '自重時 上縁' }, { key: 's1b', cell: 'AK47', label: '自重時 下縁' },
        { key: 's2t', cell: 'AK50', label: '架設時 上縁' }, { key: 's2b', cell: 'AK51', label: '架設時 下縁' },
        { key: 's3t', cell: 'AG57', label: 'トップコン打設時 上縁' }, { key: 's3b', cell: 'AG58', label: 'トップコン打設時 下縁' },
        { key: 's4tt', cell: 'Z60', label: '設計時 トップコン上縁' }, { key: 's4t', cell: 'Z61', label: '設計時 PC 板上縁' }, { key: 's4b', cell: 'Z62', label: '設計時 下縁' }
      ],
      note: 'エクセルの許容値は全段階 −Fc/30〜Fc/3（PC規準 表8.1・8.2 と違う）。PC 鋼材(2) は 0 で比べる'
    }]
  });
})();
