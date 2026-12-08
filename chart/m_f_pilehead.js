/* 杭頭接合部の設計（埋込み部の支圧／主筋定着の仮想円形柱）
 *   埋込み：σcv = N/(πφ²/4)、σch = Q/(φ·l)、σb = M/Z、Z = φ·l²/6（埋込み部の支圧を三角形分布とし、中央を回転中心とする）
 *   仮想円形柱：径 Dc = φ + 2·拡がり、RC規準 14条の仮定（平面保持・引張コンクリート無視・鉄筋 n 倍）で許容曲げを数値計算
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;

  /* 円形断面（径 Dc、鉄筋 nb 本を半径 rs の円周に等間隔）の許容曲げ（N 圧縮正、N・mm）
   *   中立軸 xn を動かし、いずれかの材料が許容応力度に達する応力分布の軸力が N に一致する点を求める。
   */
  function circMa(Dc, rs, nb, ab, n, ft, ftc, fc, N) {
    var R = Dc / 2, NS = 400, h = Dc / NS, bars = [];
    for (var k = 0; k < nb; k++) bars.push(R - rs * Math.cos(2 * Math.PI * k / nb)); // 圧縮縁からの距離（1 本を圧縮縁側に置く）
    var ymin = Math.min.apply(null, bars), ymax = Math.max.apply(null, bars);
    function st(xn) {
      var lim = [];
      if (xn > 0) lim.push([fc / xn, 'コンクリート']);
      if (ymax > xn) lim.push([ft / (n * (ymax - xn)), '引張鉄筋']);
      if (xn > ymin) lim.push([ftc / (n * (xn - ymin)), '圧縮鉄筋']);
      var s = Infinity, by = '';
      lim.forEach(function (l) { if (l[0] < s) { s = l[0]; by = l[1]; } });
      var Nn = 0, Mm = 0;
      for (var i = 0; i < NS; i++) {
        var y = (i + 0.5) * h; if (y >= xn) break;
        var w = 2 * Math.sqrt(Math.max(0, R * R - (y - R) * (y - R)));
        var sc = xn - y; Nn += sc * w * h; Mm += sc * w * h * (R - y);
      }
      bars.forEach(function (y) { var ss = n * (xn - y); Nn += ss * ab; Mm += ss * ab * (R - y); });
      return { N: s * Nn, M: s * Mm, by: by };
    }
    var lo = -Math.PI / 2 + 1e-6, hi = Math.PI / 2 - 1e-6;
    if (st(Dc * Math.tan(hi)).N < N || st(Dc * Math.tan(lo)).N > N) return null;
    for (var i = 0; i < 100; i++) { var mid = (lo + hi) / 2; if (st(Dc * Math.tan(mid)).N < N) lo = mid; else hi = mid; }
    var xn = Dc * Math.tan((lo + hi) / 2), r = st(xn);
    return { M: Math.abs(r.M), xn: xn, by: r.by };
  }

  C.register({
    id: 'f_pilehead', group: '基礎', no: '基-2', title: '杭頭接合部の設計',
    ref: 'RC規準（2024）6条・14条、建築基礎構造設計指針（杭頭接合部）',
    figure: function (v, K) {
      var G = CHART.fig, phi = +v.phi || 0, l = +v.l || 0, out = [], s = '';
      if (!(phi > 0 && l > 0)) return [{ title: '杭頭', svg: G.svg(200, 40, G.T(100, 24, '杭径・埋込み深さを入力')) }];
      var kk = Math.min(110 / phi, 150 / (l * 1.5)), pw = phi * kk, hl = l * kk, x = 180, yc = 50, capH = hl + 14, capW = Math.max(pw * 2.4, 120);
      s += G.R(x - capW / 2, yc, capW, capH, { fill: '#f4f1ea', w: 1.4 });
      s += G.R(x - pw / 2, yc + capH - hl, pw, hl + 50, { fill: '#d9dee3' });
      s += G.L(x - pw / 2 - 6, yc + capH + 50, x + pw / 2 + 6, yc + capH + 50, { w: 0.8, dash: '3 2' });
      s += G.L(x, yc - 34, x, yc - 2, { w: 2 }) + G.P('M' + (x - 5) + ' ' + (yc - 10) + 'L' + x + ' ' + (yc - 1) + 'L' + (x + 5) + ' ' + (yc - 10) + 'Z', { fill: '#1f2a33' });
      s += G.T(x + 8, yc - 22, 'N = ' + v.Nmin + '〜' + v.Nmax + ' kN', { a: 'start', size: 10.5 });
      s += G.L(x - capW / 2 - 46, yc + 12, x - capW / 2 - 2, yc + 12, { w: 2 }) + G.P('M' + (x - capW / 2 - 10) + ' ' + (yc + 7) + 'L' + (x - capW / 2 - 1) + ' ' + (yc + 12) + 'L' + (x - capW / 2 - 10) + ' ' + (yc + 17) + 'Z', { fill: '#1f2a33' }) + G.T(x - capW / 2 - 46, yc - 6, 'Q = ' + v.Q + ' kN', { a: 'start', size: 10.5 });
      s += G.T(x + capW / 2 + 8, yc + 14, 'M = ' + v.M + ' kN·m', { a: 'start', size: 10.5 });
      s += G.dimV(x - capW / 2 - 14, yc + capH - hl, yc + capH, 'l = ' + l);
      s += G.dimH(x - pw / 2, x + pw / 2, yc + capH + 66, 'φ = ' + phi);
      s += G.T(x + capW / 2 + 8, yc + capH - hl / 2 + 4, '杭頭（埋込み）', { a: 'start', size: 10, c: '#5d6b77' });
      out.push({ title: '杭頭接合部（立面・杭頭応力）', svg: G.svg(x + capW / 2 + 110, yc + capH + 76, s) });
      if (v.anc !== 'none') {
        var ext = +v.ext || 0, Dc = phi + 2 * ext, ds = +v.rs > 0 ? +v.rs : phi - 100, nb = Math.max(0, Math.min(40, Math.round(v.nb || 0))), k2 = 150 / Dc, cx = 90, cy = 85, t = '';
        t += G.C(cx, cy, Dc * k2 / 2, { fill: '#f4f1ea', w: 1.4 }) + G.C(cx, cy, phi * k2 / 2, { fill: '#fff', w: 1 });
        var rb = Math.max(2.5, (rc.dia(String(v.bar || '')) || 32) * k2 / 2);
        for (var i = 0; i < nb; i++) { var a = 2 * Math.PI * i / nb; t += G.C(cx + ds * k2 / 2 * Math.cos(a), cy + ds * k2 / 2 * Math.sin(a), rb, { fill: '#1f2a33', w: 0 }); }
        t += G.dimH(cx - Dc * k2 / 2, cx + Dc * k2 / 2, cy + Dc * k2 / 2 + 22, 'Dc = ' + Dc) + G.T(cx + Dc * k2 / 2 + 10, cy - 4, '補強筋 ' + v.nb + '-' + v.bar, { a: 'start', size: 10.5 }) + G.T(cx + Dc * k2 / 2 + 10, cy + 12, '杭 φ' + phi, { a: 'start', size: 10, c: '#5d6b77' });
        out.push({ title: '仮想円形柱（平面）', svg: G.svg(cx + Dc * k2 / 2 + 110, cy + Dc * k2 / 2 + 34, t) });
      }
      return out;
    },
    inputs: [
      { h: '杭・基礎' },
      { key: 'phi', label: '杭径', sym: 'φ', unit: 'mm', def: 900 },
      { key: 'l', label: '埋込み深さ', sym: 'l', unit: 'mm', def: 900 },
      { key: 'Fc', label: '基礎のコンクリート', sym: 'Fc', unit: 'N/mm2', def: 30 },
      { key: 'kb', label: '許容支圧応力度の倍率', def: 1, note: '短期許容圧縮応力度 2Fc/3 に掛ける' },
      { h: '杭頭応力（短期）' },
      { key: 'Nmax', label: '最大軸力', sym: 'Nmax', unit: 'kN', def: 4969.43 },
      { key: 'Nmin', label: '最小軸力（引張は負）', sym: 'Nmin', unit: 'kN', def: 1072.42 },
      { key: 'Q', label: '杭頭水平力', sym: 'Q0', unit: 'kN', def: 430 },
      { key: 'M', label: '杭頭曲げ', sym: 'M0', unit: 'kN·m', def: 2645 },
      { h: '主筋定着（仮想円形柱）' },
      { key: 'anc', label: '仮想円形柱の検討', type: 'sel', def: 'all', options: [{ v: 'all', l: '行う（M0 全量）' }, { v: 'over', l: '行う（支圧で負担できない分）' }, { v: 'none', l: '行わない' }] },
      { key: 'ext', label: '杭径からの拡がり（片側）', unit: 'mm', def: 100, show: function (v) { return v.anc !== 'none'; } },
      { key: 'nb', label: '杭頭補強筋 本数', unit: '本', def: 10, show: function (v) { return v.anc !== 'none'; } },
      { key: 'bar', label: '杭頭補強筋 径', type: 'bar', def: 'D32', show: function (v) { return v.anc !== 'none'; } },
      { key: 'grade', label: '杭頭補強筋 材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: 'D16 以下 SD295・D19 以上 SD345' }, 'SD295', 'SD345', 'SD390', 'SD490'], show: function (v) { return v.anc !== 'none'; } },
      { key: 'rs', label: '補強筋の配置径', unit: 'mm', def: 0, note: '0 は杭径 − 100', show: function (v) { return v.anc !== 'none'; } }
    ],
    calc: function (v, K) {
      var phi = v.phi, l = v.l, Fc = v.Fc;
      if (!(phi > 0 && l > 0 && Fc > 0)) K.stop('杭径・埋込み深さ・Fc を入力');
      if (v.Nmax < v.Nmin) K.stop('Nmax ≧ Nmin で入力');

      K.h('埋込み部の支圧');
      var fca = K.v('許容支圧応力度（短期）', 'fca', v.kb * 2 * Fc / 3, 'N/mm2', (v.kb !== 1 ? f(v.kb) + '×' : '') + '2Fc/3（表6.1）', (v.kb !== 1 ? f(v.kb) + '×' : '') + '2×' + f(Fc) + '/3', 'fca');
      var A = K.v('杭の断面積', 'A', Math.PI * phi * phi / 4, 'mm2', 'π·φ²/4', 'π×' + f(phi) + '²/4');
      var scv = K.v('鉛直支圧応力度', 'σcv', Math.max(v.Nmax, 0) * 1e3 / A, 'N/mm2', 'Nmax/A', f(v.Nmax) + '×10³/' + f(A), 'scv');
      var Ah = K.v('水平支圧面積', 'Ah', phi * l, 'mm2', 'φ·l', f(phi) + '×' + f(l));
      var sch = K.v('水平支圧応力度', 'σch', Math.abs(v.Q) * 1e3 / Ah, 'N/mm2', 'Q0/(φ·l)', f(Math.abs(v.Q)) + '×10³/' + f(Ah), 'sch');
      var Z = K.v('支圧の断面係数', 'Z', phi * l * l / 6, 'mm3', 'φ·l²/6', f(phi) + '×' + f(l) + '²/6');
      var sb = K.v('曲げ支圧応力度', 'σb', Math.abs(v.M) * 1e6 / Z, 'N/mm2', 'M0/Z', f(Math.abs(v.M)) + '×10⁶/' + f(Z), 'sb');
      K.check('鉛直支圧', scv, fca, 'N/mm2', { key: 'rV', sym: 'σcv/fca' });
      var shb = K.v('水平＋曲げの支圧応力度', 'σch+σb', sch + sb, 'N/mm2', 'σch + σb', f(sch) + '+' + f(sb));
      var rb = K.check('水平＋曲げの支圧', shb, fca, 'N/mm2', { key: 'rH', sym: '(σch+σb)/fca' });

      if (v.anc === 'none') return;
      K.h('主筋定着（仮想円形柱、RC規準 14条の仮定）');
      var bar = rc.bar(v.bar); if (!bar) K.stop('鉄筋径は D10〜D51');
      if (!(v.nb >= 4)) K.stop('補強筋は 4 本以上');
      var Dc = K.v('仮想柱径', 'Dc', phi + 2 * v.ext, 'mm', 'φ + 2×拡がり', f(phi) + '+2×' + f(v.ext));
      var ds = v.rs > 0 ? v.rs : phi - 100;
      if (!(ds > 0 && ds < Dc)) K.stop('補強筋の配置径を確認');
      K.v('補強筋の配置径', 'ds', ds, 'mm', v.rs > 0 ? '入力' : 'φ − 100', '');
      var g = v.grade === 'auto' ? rc.autoGrade(bar.name) : v.grade;
      var ft = rc.ft(g, bar.name, 'S'), fc = rc.fc(Fc, 'S'), n = rc.n(Fc);
      K.v('許容引張・圧縮応力度（' + g + '、短期）', 'ft', ft, 'N/mm2', '表6.2');
      K.v('許容圧縮応力度（短期）', 'fc', fc, 'N/mm2', '2Fc/3');
      K.v('ヤング係数比', 'n', n, '', '表5.1');
      var Ag = v.nb * bar.a, Ac = Math.PI * Dc * Dc / 4;
      var pg = K.v('鉄筋比 ' + v.nb + '-' + bar.name, 'pg', Ag / Ac * 100, '%', 'ag/(π·Dc²/4)', f(Ag) + '/' + f(Ac) + '×100', 'pg');
      K.judge('pg ≧ 0.8%', pg >= 0.8 - 1e-9, f(pg) + '%');
      var Md;
      if (v.anc === 'over') Md = K.v('補強筋で負担する曲げ', 'Md', Math.max(0, shb - fca) * Z / 1e6, 'kN·m', '(σch + σb − fca)·Z', '(' + f(shb) + '−' + f(fca) + ')×' + f(Z) + '/10⁶', 'Md');
      else Md = K.v('設計用曲げ', 'Md', Math.abs(v.M), 'kN·m', 'M0', '', 'Md');
      if (Md <= 0) { K.note('支圧で負担できるため補強筋の検定は不要'); return; }
      [['Nmax', v.Nmax], ['Nmin', v.Nmin]].forEach(function (c) {
        var r = circMa(Dc, ds / 2, Math.round(v.nb), bar.a, n, ft, ft, fc, c[1] * 1e3);
        if (!r) K.stop(c[0] + '：軸力が許容範囲外（圧縮・引張の限界を超える）');
        var Ma = K.v(c[0] + ' = ' + f(c[1]) + ' kN の許容曲げ', 'Ma', r.M / 1e6, 'kN·m', '平面保持の数値計算（' + r.by + 'で決まる）', 'xn=' + f(r.xn) + ' mm', 'Ma_' + c[0]);
        K.check('仮想円形柱 曲げ（' + c[0] + '）', Md, Ma, 'kN·m', { key: 'rM_' + c[0], sym: 'Md/Ma' });
      });
    },
    excel: [{
      id: 'w148e0c69', label: '杭頭接合部の設計.xls（埋込み方式 P1C 行）', sheet: '埋込み方式',
      set: function (v) {
        return { C46: v.phi, D46: v.l, E46: v.Fc, G46: v.Nmax, H46: v.Nmin, I46: v.Q, J46: v.M, F46: v.kb * 2 * v.Fc / 3 };
      },
      get: [
        { key: 'scv', cell: 'I62', label: '鉛直支圧応力度 σcv', unit: 'N/mm2' },
        { key: 'sch', cell: 'I65', label: '水平支圧応力度 σch', unit: 'N/mm2' },
        { key: 'sb', cell: 'I68', label: '曲げ支圧応力度 σb', unit: 'N/mm2' },
        { key: 'rH', cell: 'I71', label: '支圧 検定値' }
      ],
      note: 'エクセルの許容支圧 F43〜F47 は 2Fc/3×2。照合では F46 に チャートの値を入れる。主筋定着方式は図表の読み値（Pg）の手入力のため照合しない'
    }]
  });
})();
