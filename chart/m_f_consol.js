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

/*FZ-BEGIN*/
  function fzArr(x1, y1, x2, y2) {
    var G = CHART.fig, a = Math.atan2(y2 - y1, x2 - x1), s = 7, co = Math.cos, si = Math.sin;
    return G.L(x1, y1, x2, y2, { w: 1.4 }) + G.P('M' + x2 + ' ' + y2 + 'L' + (x2 - s * co(a - 0.4)) + ' ' + (y2 - s * si(a - 0.4)) + 'L' + (x2 - s * co(a + 0.4)) + ' ' + (y2 - s * si(a + 0.4)) + 'Z', { fill: '#1f2a33', w: 0.6 });
  }
  function fzRows(s) { return String(s == null ? '' : s).split(/[;；\n]/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) { return t.split(/[,，、\s]+/).filter(function (x) { return x !== ''; }); }); }
  function fzGround(x1, x2, y) { var G = CHART.fig, s = G.L(x1, y, x2, y, { w: 1.6 }); for (var x = x1 + 5; x < x2; x += 7) s += G.L(x, y, x - 5, y + 7, { w: 0.6 }); return s; }
  function fzAdd(fig, extra) { return { title: fig.title, svg: fig.svg.replace(/<\/svg>$/, extra + '</svg>') }; }
  function fzMom(x, y, r) { var G = CHART.fig; return G.P('M' + (x + r) + ' ' + y + 'A ' + r + ' ' + r + ' 0 1 1 ' + x + ' ' + (y - r), { w: 1.3 }) + G.P('M' + (x + 6) + ' ' + (y - r) + 'L' + (x - 1) + ' ' + (y - r - 4) + 'L' + (x - 1) + ' ' + (y - r + 4) + 'Z', { fill: '#1f2a33', w: 0.5 }); }
  function fzFig(v) {
    var f = fzProfile(v, 'consol'), G = CHART.fig, T = G.T, L = G.L, R = G.R, B = +v.B, Lg = +v.L, s = '';
    var k = Math.min(220 / Lg, 130 / B), w = Lg * k, h = B * k, x0 = 56, y0 = 26;
    s += R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 }) + R(x0, y0, w / 2, h / 2, { fill: '#dfe6ec', w: 0.8 });
    s += L(x0 + w / 2, y0, x0 + w / 2, y0 + h, { dash: '5 3', w: 0.8 }) + L(x0, y0 + h / 2, x0 + w, y0 + h / 2, { dash: '5 3', w: 0.8 });
    s += G.C(x0 + w / 2, y0 + h / 2, 4, { fill: '#1f2a33' }) + T(x0 + w / 2 + 8, y0 + h / 2 + 14, '中央', { a: 'start', size: 10 });
    s += G.C(x0, y0, 4, { fill: '#1f2a33' }) + T(x0 + 8, y0 + 14, '隅角部', { a: 'start', size: 10 });
    s += T(x0 + w * 0.75, y0 + h * 0.25 + 4, 'q = ' + v.q + ' kN/m2' + (v.qf > 0 ? ' + q′ ' + v.qf : ''), { size: 10.5 });
    s += G.dimH(x0, x0 + w, y0 + h + 22, 'L = ' + Lg + ' m') + G.dimV(x0 - 14, y0, y0 + h, 'B = ' + B + ' m');
    s += T(x0, y0 + h + 46, '網掛け：B/2 × L/2 の隅角部（中央の増加応力はこの 4 倍）', { a: 'start', size: 10, c: '#5d6b77' });
    return [f, { title: '基礎を包む長方形（平面）と増加応力の点', svg: G.svg(Math.max(330, x0 + w + 40), y0 + h + 56, s) }];
  }
  function fzProfile(v, mode) {
    var G = CHART.fig, T = G.T, L = G.L, R = G.R, MU = '#5d6b77', sw = mode === 'consol';
    var rows = fzRows(v.data).map(function (a) { return { z: +a[0], W: +a[1], N: +a[2] }; }).filter(function (r) { return isFinite(r.z + r.W + r.N); });
    if (!rows.length) return null;
    rows.forEach(function (r, i) { r.z0 = i ? rows[i - 1].z : Math.max(0, r.z - 0.25); });
    var zmax = rows[rows.length - 1].z, k = Math.min(30, 230 / zmax), y0 = 74, Df = +v.Df || 0, s = '', i;
    var nmax = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r.N; })));
    var xa = 128, wa = 80, xb = 216, wb = 76, qv = sw ? v.q : v.sig;
    function cnt(r) { return sw && r.z0 >= Df - 1e-9 && (v.lay === 'all' || (v.lay === 'w075' && r.W <= 0.75 + 1e-9) || (v.lay === 'sink' && r.N === 0)); }
    rows.forEach(function (r) {
      var yy = y0 + r.z0 * k, hh = (r.z - r.z0) * k, fl = cnt(r) ? '#9fb0c0' : '#eef1f4';
      s += R(xa, yy, r.W * wa, hh, { fill: fl, w: 0.5 }) + R(xb, yy, r.N / nmax * wb, hh, { fill: fl, w: 0.5 });
    });
    var yb = y0 + zmax * k;
    s += L(xa, y0, xa, yb) + L(xb, y0, xb, yb) + L(xa + wa, y0, xa + wa, yb, { w: 0.5, dash: '3 3', c: MU });
    s += T(xa, y0 - 26, 'Wsw (kN)', { a: 'start', size: 10.5 }) + T(xa, y0 - 14, '0', { size: 9, c: MU }) + T(xa + wa, y0 - 14, '1', { size: 9, c: MU });
    s += T(xb, y0 - 26, 'Nsw (回/m)', { a: 'start', size: 10.5 }) + T(xb, y0 - 14, '0', { size: 9, c: MU }) + T(xb + wb, y0 - 14, String(nmax), { size: 9, c: MU });
    s += T(xa - 7, y0 - 14, '深さ m', { a: 'end', size: 9.5, c: MU });
    for (i = 1; i <= Math.floor(zmax); i++) s += L(xa - 4, y0 + i * k, xa, y0 + i * k, { w: 0.8 }) + T(xa - 7, y0 + i * k + 3.5, String(i), { a: 'end', size: 9.5 });
    s += R(10, y0 - 16, 60, 16 + Df * k, { fill: '#e9edf1', w: 1.4 }) + T(40, y0 - 4, '基礎', { size: 10 });
    if (qv > 0) { for (i = 0; i < 3; i++) s += fzArr(22 + i * 18, y0 - 52, 22 + i * 18, y0 - 18); s += T(10, y0 - 58, (sw ? 'q = ' : 'σ = ') + qv + ' kN/m2', { a: 'start', size: 10.5 }); }
    s += L(10, y0, 320, y0, { w: 0.8, dash: '6 3' }) + T(76, y0 - 3, 'GL（孔口）', { a: 'start', size: 9.5, c: MU });
    s += L(10, y0 + Df * k, 320, y0 + Df * k, { w: 0.8, dash: '2 2' }) + T(10, y0 + Df * k + 12, 'Df = ' + Df + ' m', { a: 'start', size: 10 });
    if (!sw) s += G.dimV(314, y0 + Df * k, y0 + (Df + 2) * k, '平均範囲 2 m') + L(xa - 4, y0 + (Df + 2) * k, 310, y0 + (Df + 2) * k, { w: 0.6, dash: '4 3', c: MU });
    s += T(10, yb + 18, sw ? '濃い灰：沈下を見込む層（基礎底より下）' : 'Nsw = 0 は自沈（棒なし）。基礎底から 2 m の平均で許容応力度', { a: 'start', size: 10, c: MU });
    return { title: sw ? '貫入試験の結果と沈下を見込む層' : '貫入試験の結果と基礎底', svg: G.svg(330, yb + 28, s) };
  }


/*FZ-END*/
  C.register({
    id: 'f_consol', group: '基礎', no: '基-6', title: 'SWS による圧密沈下',
    ref: '小規模建築物基礎設計指針（2008）3.3（3.3.5）・5.5',
    figure: fzFig, /*FZ*/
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
