/* SWS による圧密沈下（小規模建築物基礎設計指針 3.3・5.5）
 *   qu = 45·Wsw + 0.75·Nsw、c = qu/2（kN/m2）、mv = 1/(80c)（m2/kN、指針 (3.3.5)）
 *   増加応力：長方形等分布荷重の隅角部 Δσ = q/(2π)·{mn/√(m²+n²+1)·(m²+n²+2)/((m²+1)(n²+1)) + sin⁻¹(mn/√((m²+1)(n²+1)))}
 *     中央は B/2×L/2 の隅角部の 4 倍
 *   沈下量 S = Σ mv·Δσ·ΔH
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var DEF = '0.25,1,100; 0.5,1,100; 0.75,1,100; 1,1,100; 1.25,1,100; 1.5,1,100; 1.75,1,100; 2,1,100; 2.25,1,100; 2.5,1,100; 2.75,1,100; 3,1,100; 3.25,1,100; 3.5,1,100; 3.75,0.75,0; 4,0.75,0; 4.25,0.75,0; 4.5,0.75,0; 4.75,0.75,0; 5,0.75,0; 5.25,0.75,0; 5.5,0.75,0; 5.75,1,100; 6,1,100; 6.25,1,100; 6.5,1,100; 6.75,1,100; 7,1,100; 7.25,1,100; 7.5,1,100; 7.75,1,100; 8,1,100';

  function parse(s, K) {
    var rows = String(s || '').split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t, i) {
      var a = t.split(/[,\s、]+/).map(Number);
      if (a.length < 3 || a.some(function (x) { return !isFinite(x); })) K.stop('試験結果の ' + (i + 1) + ' 件目が読めない：' + t);
      return { z: a[0], W: a[1], N: a[2] };
    });
    if (!rows.length) K.stop('試験結果を入力');
    rows.forEach(function (r, i) {
      r.z0 = i ? rows[i - 1].z : Math.max(0, r.z - 0.25);
      if (!(r.z > r.z0)) K.stop('深度は増える順に入力（' + (i + 1) + ' 件目）');
      if (r.W < 0 || r.W > 1 || r.N < 0) K.stop('Wsw は 0〜1kN、Nsw は 0 以上（' + (i + 1) + ' 件目）');
    });
    return rows;
  }
  // 長方形 B×L の等分布荷重 q の隅角部直下、深さ z の増加応力
  function corner(q, B, L, z) {
    var m = B / z, n = L / z, m2 = m * m, n2 = n * n;
    return q / (2 * Math.PI) * (m * n / Math.sqrt(m2 + n2 + 1) * (m2 + n2 + 2) / ((m2 + 1) * (n2 + 1)) + Math.asin(m * n / Math.sqrt((m2 + 1) * (n2 + 1))));
  }

  C.register({
    id: 'f_consol', group: '基礎', no: '基-6', title: 'SWS による圧密沈下',
    ref: '小規模建築物基礎設計指針（2008）3.3（3.3.5）・5.5',
    inputs: [
      { h: '試験結果' },
      { key: 'data', label: '深度 m, Wsw kN, Nsw 回/m', type: 'text', def: DEF, note: '1 件ずつ ; で区切る（孔口からの深度）' },
      { key: 'Df', label: '基礎底の深さ（孔口から）', sym: 'Df', unit: 'm', def: 0.25 },
      { h: '基礎・荷重' },
      { key: 'q', label: '接地圧', sym: 'q', unit: 'kN/m2', def: 20 },
      { key: 'qf', label: '盛土などの荷重', sym: "q'", unit: 'kN/m2', def: 0 },
      { key: 'B', label: '基礎を包む長方形の短辺', sym: 'B', unit: 'm', def: 5 },
      { key: 'L', label: '基礎を包む長方形の長辺', sym: 'L', unit: 'm', def: 7 },
      { h: '計算の条件' },
      { key: 'lay', label: '沈下を見込む層', type: 'sel', def: 'all', options: [{ v: 'all', l: '基礎底より下の全層' }, { v: 'w075', l: 'Wsw ≦ 0.75kN の層' }, { v: 'sink', l: '自沈層（Nsw = 0）' }] },
      { key: 'zpos', label: '増加応力を出す深さ', type: 'sel', def: 'mid', options: [{ v: 'mid', l: '層の中央' }, { v: 'bot', l: '層の下端' }] },
      { key: 'Slim', label: '沈下量の目安', unit: 'cm', def: 10 },
      { key: 'tlim', label: '傾斜角の目安（/1000）', def: 3 }
    ],
    calc: function (v, K) {
      var rows = parse(v.data, K), Df = v.Df, B = v.B, L = v.L, q = v.q;
      if (!(B > 0 && L >= B)) K.stop('B > 0、L ≧ B で入力');
      if (!(q > 0)) K.stop('接地圧を入力');
      if (!(Df >= 0) || rows[rows.length - 1].z <= Df) K.stop('基礎底の深さを確認');

      K.h('各層の沈下量（mv = 1/(80c)、c = (45Wsw + 0.75Nsw)/2）');
      var Sc = 0, Sm = 0, nUse = 0;
      rows.forEach(function (r, i) {
        var top = Math.max(r.z0, Df), h = r.z - top;
        if (h <= 1e-9) return;
        var use = v.lay === 'all' || (v.lay === 'w075' && r.W <= 0.75) || (v.lay === 'sink' && r.N === 0);
        var z = (v.zpos === 'bot' ? r.z : (top + r.z) / 2) - Df;
        var c = (45 * r.W + 0.75 * r.N) / 2;
        if (!(c > 0)) K.stop(f(r.z) + ' m：c = 0（Wsw・Nsw を確認）');
        var mv = 1 / (80 * c);
        var dc = corner(q, B, L, z) + v.qf, dm = 4 * corner(q, B / 2, L / 2, z) + v.qf;
        var sc = use ? mv * dc * h : 0, sm = use ? mv * dm * h : 0;
        K.out('dpc' + i, '隅角部 Δσ ' + f(r.z) + 'm', dc, 'kN/m2'); K.out('dpm' + i, '中央 Δσ ' + f(r.z) + 'm', dm, 'kN/m2');
        K.out('mv' + i, 'mv ' + f(r.z) + 'm', mv, 'm2/kN'); K.out('Sc' + i, '隅角部 S ' + f(r.z) + 'm', sc, 'm');
        if (!use) return;
        nUse++;
        K.txt(f(r.z0) + '〜' + f(r.z) + ' m', 'Wsw=' + f(r.W) + '、Nsw=' + f(r.N) + '、c=' + f(c) + '、mv=' + f(mv * 1e3) + '×10⁻³、z=' + f(z) + '、ΔH=' + f(h) +
          '、Δσ 中央 ' + f(dm) + '・隅角部 ' + f(dc) + '、S 中央 ' + f(sm * 100) + '・隅角部 ' + f(sc * 100) + ' cm');
        Sc += sc; Sm += sm;
      });
      if (!nUse) K.note('沈下を見込む層がない');

      K.h('沈下量と傾斜');
      var S1 = K.v('中央の沈下量', 'S中央', Sm * 100, 'cm', 'Σ mv·Δσ·ΔH（Δσ は 4 × B/2×L/2 の隅角部）', '', 'Sm');
      var S2 = K.v('隅角部の沈下量', 'S隅角', Sc * 100, 'cm', 'Σ mv·Δσ·ΔH', '', 'Sc');
      var dS = K.v('相対沈下量', 'ΔS', Math.abs(S1 - S2), 'cm', '|S中央 − S隅角|', f(S1) + '−' + f(S2), 'dS');
      var Lc = Math.sqrt(B * B + L * L) / 2;
      var th = K.v('傾斜角', 'θ', dS / (Lc * 100) * 1000, '/1000', 'ΔS/√((B/2)² + (L/2)²)', f(dS) + '/' + f(Lc * 100) + '×1000', 'theta');
      if (v.Slim > 0) K.check('沈下量', Math.max(S1, S2), v.Slim, 'cm', { key: 'rS', sym: 'S/目安' });
      if (v.tlim > 0) K.check('傾斜角', th, v.tlim, '/1000', { key: 'rT', sym: 'θ/目安' });
    },
    excel: [
      {
        id: 'w3a871482', label: 'SWSによる圧密計算.xls（深度 3.75m の層）', sheet: '圧密（SWS)',
        set: function (v) {
          var o = { C3: v.q, C4: v.B, C5: v.L, C6: v.Df };
          String(v.data || '').split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 32).forEach(function (t, i) {
            var a = t.split(/[,\s、]+/).map(Number); o['B' + (11 + i)] = a[0]; o['C' + (11 + i)] = a[1]; o['D' + (11 + i)] = a[2];
          });
          return o;
        },
        get: [
          { key: 'dpc14', cell: 'K25', label: '隅角部 Δp（3.75m）', unit: 'kN/m2' },
          { key: 'mv14', cell: 'L25', label: 'mv（3.75m）', unit: 'm2/kN' },
          { key: 'Sc14', cell: 'M25', label: '隅角部 S（3.75m）', unit: 'm' },
          { key: 'dpm14', cell: 'Q25', label: '中央 Δp（3.75m）', unit: 'kN/m2' }
        ],
        note: '「層の下端」で比べる。エクセルの中央 Δp（Q 列）は 4 倍していない'
      },
      {
        id: 'we1f4cc15', label: 'SWS計算シート.xls（沈下検討シート A・B）', sheet: 'SS地耐力検討',
        set: function (v) {
          var o = {}, rows = String(v.data || '').split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean);
          rows.slice(0, 32).forEach(function (t, i) {
            var a = t.split(/[,\s、]+/).map(Number);
            if (i === 0) o.C14 = a[0];
            o['F' + (14 + i)] = a[1]; o['I' + (14 + i)] = a[2];
          });
          for (var i = rows.length; i < 32; i++) { o['F' + (14 + i)] = 0; o['I' + (14 + i)] = 0; }
          o.I5 = 0; o.I50 = 0; o.I51 = v.Df; o.I49 = v.q; o.C67 = v.B; o.G77 = v.L;
          return o;
        },
        get: [
          { key: 'Sm', cell: "'沈下検討シートA'!BI49", label: '中央の沈下量', unit: 'cm' },
          { key: 'Sc', cell: "'沈下検討シートB'!BI49", label: '隅角部の沈下量', unit: 'cm' }
        ],
        note: '「Wsw ≦ 0.75kN の層」「層の下端」で比べる（π を 3.14 で計算）'
      }
    ]
  });
})();
