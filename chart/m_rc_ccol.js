/* RC丸柱の設計（RC規準 2024 14条・15条、チャート8 マニュアル 3-4 の円形柱）
 *   許容曲げ：平面保持・引張側コンクリート無視・主筋は円周上に一様に分布した薄肉円環に置換（1988 年版 RC規準 15条の円形断面と同じ仮定）
 *   許容せん断：断面積が等しい正方形（一辺 √π/2·D）に置換して 15条（チャート8 と同じ）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;

  /* 円形断面の許容曲げ。D, dt mm、As 全主筋 mm2、n、ft（引張）・ftc（圧縮鉄筋）・fc N/mm2、N（圧縮正）N
   * 圧縮縁からの深さ y、中立軸 xn。応力度 = s·(xn − y)（鉄筋は n 倍）。s はいずれかの材料が許容値に達する最小値
   * 戻り {M N·mm, xn1, by}。N が範囲外は null */
  function circMa(D, dt, As, n, ft, ftc, fc, N) {
    var R = D / 2, rs = R - dt, NS = 400, NR = 360;
    function st(xn) {
      var lim = [];
      if (xn > 0) lim.push([fc / xn, '圧縮縁コンクリート']);
      if (R + rs > xn) lim.push([ft / (n * (R + rs - xn)), '引張鉄筋']);
      if (xn > R - rs) lim.push([ftc / (n * (xn - (R - rs))), '圧縮鉄筋']);
      var s = Infinity, by = '';
      lim.forEach(function (l) { if (l[0] < s) { s = l[0]; by = l[1]; } });
      // コンクリート（0〜min(xn, D) を Simpson 積分）
      var c = Math.min(Math.max(xn, 0), D), Nc = 0, Mc = 0;
      if (c > 0) {
        var h = c / NS;
        for (var i = 0; i <= NS; i++) {
          var y = i * h, w = (i === 0 || i === NS) ? 1 : (i % 2 ? 4 : 2);
          var b = 2 * Math.sqrt(Math.max(0, R * R - (R - y) * (R - y))), sg = (xn - y) * b;
          Nc += w * sg; Mc += w * sg * (R - y);
        }
        Nc *= h / 3; Mc *= h / 3;
      }
      // 鉄筋（円環、角度で積分）
      var Ns = 0, Ms = 0;
      for (var k = 0; k < NR; k++) {
        var th = (k + 0.5) * 2 * Math.PI / NR, ys = R - rs * Math.cos(th), dA = As / NR;
        Ns += n * (xn - ys) * dA; Ms += n * (xn - ys) * dA * (R - ys);
      }
      return { N: s * (Nc + Ns), M: s * (Mc + Ms), by: by };
    }
    var lo = -Math.PI / 2 + 1e-6, hi = Math.PI / 2 - 1e-6;
    if (st(D * Math.tan(hi)).N < N || st(D * Math.tan(lo)).N > N) return null;
    for (var i = 0; i < 100; i++) {
      var mid = (lo + hi) / 2;
      if (st(D * Math.tan(mid)).N < N) lo = mid; else hi = mid;
    }
    var xn = D * Math.tan((lo + hi) / 2), r = st(xn);
    return { M: Math.abs(r.M), xn1: xn / D, by: r.by };
  }

  // 柱の立面モデル：o = { h(m)、N、Q、mt、mb（文字）、title }
  function colModel(o) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var x = 175, y1 = 46, y2 = 196, s = '';
    s += R(x - 9, y1, 18, y2 - y1, { fill: FILL });
    s += L(x - 26, y1, x + 26, y1, { w: 2 }) + hatch(x - 26, y1, x + 26, y1, 0, -1) + L(x - 26, y2, x + 26, y2, { w: 2 }) + hatch(x - 26, y2, x + 26, y2, 0, 1);
    if (o.N) s += arr(x, y1 - 36, x, y1 - 10, 2) + T(x + 8, y1 - 22, o.N, { a: 'start' });
    if (o.Q) s += arr(60, (y1 + y2) / 2, x - 12, (y1 + y2) / 2, 2) + T(60, (y1 + y2) / 2 - 7, o.Q, { a: 'start' });
    if (o.mt) s += mom(x + 38, y1 + 26, 13, true) + T(x + 58, y1 + 30, o.mt, { a: 'start', size: 10.5 });
    if (o.mb) s += mom(x + 38, y2 - 26, 13, false) + T(x + 58, y2 - 22, o.mb, { a: 'start', size: 10.5 });
    if (o.h > 0) s += G.dimV(30, y1, y2, "h′ = " + o.h + ' m');
    return { title: o.title || '柱のモデル', svg: G.svg(340, y2 + 28, s) };
  }
  function figCcol(v) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var D = +v.D || 450, k = 150 / D, R0 = D * k / 2, cx = 90, cy = 20 + R0, s = '', i, cv = (v.cov || 40) * k, dm = dia(v.barM), dh = dia(v.barH);
    s += Cc(cx, cy, R0, { fill: '#f4f1ea', w: 1.4 });
    var rh = R0 - cv - dh * k / 2;
    s += Cc(cx, cy, Math.max(4, rh), { w: 0.9 });
    var rb = rh - dh * k / 2 - dm * k / 2 - 1, n = Math.max(3, v.ntot | 0), rr = Math.max(2.5, dm * k / 2);
    for (i = 0; i < n; i++) { var a = -Math.PI / 2 + 2 * Math.PI * i / n; s += Cc(cx + rb * Math.cos(a), cy + rb * Math.sin(a), rr, { fill: INK, w: 0 }); }
    s += G.dimH(cx - R0, cx + R0, cy + R0 + 22, 'D = ' + D);
    s += T(cx + R0 + 14, cy - 14, '主筋 ' + v.ntot + '-' + v.barM, { a: 'start', size: 10.5 }) + T(cx + R0 + 14, cy + 2, 'HOOP ' + v.nH + '-' + v.barH + '@' + v.xH, { a: 'start', size: 10.5 }) + T(cx + R0 + 14, cy + 18, 'かぶり ' + v.cov + ' mm', { a: 'start', size: 10, c: MUTE });
    var sec = { title: '柱断面（円形）', svg: G.svg(cx + R0 + 130, cy + R0 + 36, s) };
    var m = colModel({ h: v.h0, N: 'NL = ' + v.NL + ' kN（NE = ' + v.NE + '）', Q: 'QL ' + v.QL + ' ／ QE ' + v.QE, mt: 'ML ' + v.ML + ' / ME ' + v.ME, title: '柱のモデル（設計位置の応力、単位 kN, kN·m）' });
    return [m, sec];
  }

  C.register({
    id: 'rc_ccol', group: 'RC', no: '3-4-2', title: 'RC丸柱の設計',
    ref: 'RC規準（2024）14条・15条（15.1・15.3・15.4・15.6・15.9）、円形断面は 1988 年版 15条の仮定／チャート8 マニュアル 3-4',
    figure: figCcol,
    inputs: [
      { h: '断面' },
      { key: 'D', label: '直径', sym: 'D', unit: 'mm', def: 450 },
      { h: '応力（設計位置）' },
      { key: 'NL', label: '長期 軸力', sym: 'NL', note: '圧縮を正', unit: 'kN', def: 600 },
      { key: 'NE', label: '地震時 軸力', sym: 'NE', unit: 'kN', def: 0 },
      { key: 'ML', label: '長期 曲げ', sym: 'ML', unit: 'kN·m', def: 0 },
      { key: 'ME', label: '地震時 曲げ', sym: 'ME', unit: 'kN·m', def: 50 },
      { key: 'QL', label: '長期 せん断', sym: 'QL', unit: 'kN', def: 10 },
      { key: 'QE', label: '地震時 せん断', sym: 'QE', unit: 'kN', def: 30 },
      { key: 'QSd', label: '短期 設計せん断', sym: 'QS', unit: 'kN', def: 0, show: function (v) { return v.qs === 'direct'; } },
      { h: '配筋' },
      { key: 'ntot', label: '主筋 全本数', unit: '本', def: 8 },
      { key: 'barM', label: '主筋 径', type: 'bar', def: 'D22' },
      { key: 'nH', label: 'フープ 本数', unit: '本', def: 2 },
      { key: 'xH', label: 'フープ 間隔', unit: 'mm', def: 100 },
      { key: 'barH', label: 'フープ 径', type: 'bar', def: 'D13' },
      { key: 'gM', label: '主筋 材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: '径で自動（D16以下 SD295・D19以上 SD345）' }, 'SD295', 'SD345', 'SD390', 'SD490'] },
      { key: 'gH', label: 'フープ 材料', type: 'sel', def: 'SD295', options: ['SD295', 'SD345', 'SD390'] },
      { h: '材料・かぶり' },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'cov', label: 'フープのかぶり厚', sym: 'do', unit: 'mm', def: 40 },
      { key: 'h0', label: '内のり高さ（0 は確認しない）', sym: "h'", unit: 'm', def: 0 },
      { h: '短期せん断力 QS' },
      { key: 'qs', label: 'QS の設定', type: 'sel', def: 'nQE', options: [{ v: 'direct', l: '直接入力（安全性の確保）' }, { v: 'nQE', l: 'QL + n·QE（安全性の確保）' }, { v: 'dmg', l: '損傷制御' }] },
      { key: 'nQ', label: 'QE の割増率', sym: 'n', def: 1.5, show: function (v) { return v.qs === 'nQE'; } }
    ],
    calc: function (v, K) {
      var D = v.D, Fc = v.Fc;
      if (!(D > 0)) K.stop('D を入力');
      var bM = rc.bar(v.barM), bH = rc.bar(v.barH);
      if (!bM || !bH) K.stop('鉄筋径は D10〜D51');
      var gM = v.gM === 'auto' ? rc.autoGrade(bM.name) : v.gM;
      if (!rc.STEEL[gM] || !rc.STEEL[v.gH]) K.stop('鉄筋材料が未対応');
      if (v.ntot < 6) K.stop('主筋は 6 本以上（円環に置換するため）');
      if (v.ME < 0 || v.QL < 0 || v.QE < 0) K.stop('ME・QL・QE は正で入力');
      var n = rc.n(Fc);

      K.h('材料・断面');
      K.v('ヤング係数比', 'n', n, '', '表5.1', 'Fc=' + f(Fc));
      var dt = K.v('dt', 'dt', v.cov + bH.od + bM.od / 2, 'mm', 'do + Ds + Dm/2', f(v.cov) + '+' + f(bH.od) + '+' + f(bM.od) + '/2', 'dt');
      var Ag = K.v('コンクリート断面積', 'Ac', Math.PI * D * D / 4, 'mm2', 'π·D²/4', 'π×' + f(D) + '²/4');
      var As = K.v('主筋断面積', 'ag', v.ntot * bM.a, 'mm2', 'n·a1', f(v.ntot) + '×' + f(bM.a));
      var pg = K.v('主筋比', 'pg', As / Ag * 100, '%', 'ag/Ac', '', 'pg');
      K.judge('主筋比 pg ≧ 0.8%（14条 4(2)）', pg >= 0.8 - 1e-9, f(pg) + '%');
      if (v.h0 > 0) K.judge('直径 ≧ 内のり高さの 1/15（14条 4(1)）', D >= v.h0 * 1000 / 15 - 1e-9, 'D=' + f(D) + '、h\'/15=' + f(v.h0 * 1000 / 15));

      var cases = [{ nm: '長期', T: 'L', N: v.NL, M: Math.abs(v.ML), k: 'L' },
        { nm: '短期（N = NL + NE）', T: 'S', N: v.NL + v.NE, M: Math.abs(v.ML) + v.ME, k: 'S1' },
        { nm: '短期（N = NL − NE）', T: 'S', N: v.NL - v.NE, M: Math.abs(v.ML) + v.ME, k: 'S2' }];
      if (v.NE === 0) cases.pop();
      cases.forEach(function (cs) {
        K.h(cs.nm + '：軸力と曲げ（14条、円形断面）');
        var ft = rc.ft(gM, bM.name, cs.T), fc = rc.fc(Fc, cs.T);
        K.txt('許容応力度', 'fc = ' + f(fc) + '、ft = ' + f(ft) + ' N/mm2');
        K.v('N/(D²·fc)', '', cs.N * 1e3 / (D * D * fc), '', '', f(cs.N) + 'e3/(' + f(D) + '²×' + f(fc) + ')', 'nN' + cs.k);
        K.v('M/(D³·fc)', '', cs.M * 1e6 / (D * D * D * fc), '', '', f(cs.M) + 'e6/(' + f(D) + '³×' + f(fc) + ')', 'nM' + cs.k);
        var r = circMa(D, dt, As, n, ft, ft, fc, cs.N * 1e3);
        if (!r) { K.judge(cs.nm + ' 軸力', false, 'N = ' + f(cs.N) + ' kN が許容軸力の範囲外'); return; }
        K.v('中立軸比（' + r.by + 'で決まる）', 'xn1', r.xn1, '', 'xn/D');
        var Ma = K.v(cs.nm + ' 許容曲げ', 'Ma', r.M / 1e6, 'kN·m', '平面保持・引張側コンクリート無視・主筋は半径 D/2−dt の円環', '', 'Ma' + cs.k);
        K.check(cs.nm + ' 曲げ', cs.M, Ma, 'kN·m', { key: 'rM' + cs.k, sym: 'M/Ma' });
      });

      K.h('せん断：等価正方形断面');
      var b = K.v('等価正方形の一辺', 'b', Math.sqrt(Math.PI) / 2 * D, 'mm', '√π/2·D', '√π/2×' + f(D));
      var d = K.v('有効せい', 'd', b - dt, 'mm', 'b − dt', f(b) + '−' + f(dt)), j = 7 / 8 * d;
      var pw = K.v('帯筋比', 'pw', v.nH * bH.a / (b * v.xH) * 100, '%', 'aw/(b·x)', f(v.nH * bH.a) + '/(' + f(b) + '×' + f(v.xH) + ')×100', 'pw') / 100;
      K.judge('帯筋比 pw ≧ 0.2%（15条）', pw >= 0.002 - 1e-9, f(pw * 100) + '%');
      var fsL = rc.fs(Fc, 'L'), fsS = rc.fs(Fc, 'S');
      K.h('せん断：長期（15.1）');
      var aL = K.v('割増係数', 'α', rc.alpha(Math.abs(v.ML) * 1e6, v.QL * 1e3, d, 1.5), '', '4/(M/(Q·d)+1)、1≦α≦1.5', '');
      var QAL = K.v('長期許容せん断力', 'QAL', b * j * aL * fsL / 1e3, 'kN', 'b·j·α·fs', f(b) + '×' + f(j) + '×' + f(aL) + '×' + f(fsL) + '/1000', 'QAL');
      if (v.QL > 0) K.check('長期 せん断', v.QL, QAL, 'kN', { key: 'rQL', sym: 'QL/QAL' });
      K.h('せん断：短期（' + (v.qs === 'dmg' ? '損傷制御 (15.3)(15.4)' : '安全性の確保 (15.6)') + '）');
      var wftS = rc.wft(v.gH, 'S', v.qs === 'dmg'), pwS = Math.min(pw, 0.012), QS, QAS;
      if (v.qs === 'direct') QS = K.v('短期設計せん断力（直接入力）', 'QD', v.QSd, 'kN', '', '', 'QS');
      else if (v.qs === 'nQE') {
        QS = K.v('短期設計せん断力', 'QD', v.QL + v.nQ * v.QE, 'kN', 'QL + n·QE（15.9）', f(v.QL) + '+' + f(v.nQ) + '×' + f(v.QE), 'QS');
        K.judge('n ≧ 1.5', v.nQ >= 1.5 - 1e-9, 'n=' + f(v.nQ));
      } else QS = K.v('短期設計せん断力', 'QD', v.QL + v.QE, 'kN', 'QL + QE（15.4）', f(v.QL) + '+' + f(v.QE), 'QS');
      if (v.qs === 'dmg') {
        var aS = K.v('割増係数', 'α', rc.alpha((Math.abs(v.ML) + v.ME) * 1e6, QS * 1e3, d, 1.5), '', '4/(M/(Q·d)+1)、1≦α≦1.5', '');
        QAS = K.v('短期許容せん断力', 'QAS', b * j * (2 / 3 * aS * fsS + 0.5 * wftS * Math.max(0, pwS - 0.002)) / 1e3, 'kN', 'b·j{2/3·α·fs + 0.5·wft(pw−0.002)}（15.3）',
          f(b) + '×' + f(j) + '×{2/3×' + f(aS) + '×' + f(fsS) + '+0.5×' + f(wftS) + '×(' + f(pwS) + '−0.002)}/1000', 'QAS');
      } else QAS = K.v('短期許容せん断力', 'QAS', b * j * (fsS + 0.5 * wftS * Math.max(0, pwS - 0.002)) / 1e3, 'kN', 'b·j{fs + 0.5·wft(pw−0.002)}（15.6、pw≦1.2%）',
        f(b) + '×' + f(j) + '×{' + f(fsS) + '+0.5×' + f(wftS) + '×(' + f(pwS) + '−0.002)}/1000', 'QAS');
      K.check('短期 せん断', QS, QAS, 'kN', { key: 'rQS', sym: 'QS/QAS' });
    },
    excel: [{
      id: 'wc73708f4', label: 'RC丸柱の設計.xls', sheet: '杭水平耐力',
      // 1 行目（18 行）に入れる。エクセルは図表の読取値（Pg）を手入力する形なので、図表に入る無次元量だけ比べる
      set: function (v) {
        return { B18: '1C2', C18: v.D, E18: v.Fc, F18: v.ntot, G18: v.barM, I18: v.NL + Math.abs(v.NE), J18: v.NL - Math.abs(v.NE), K18: Math.abs(v.ML) + v.ME, F28: '1C2' };
      },
      get: [
        { key: 'nMS1', cell: 'P18', label: '短期 M/(D³·fc)' },
        { key: 'nNS1', cell: 'Q18', label: '短期 Nmax/(D²·fc)' }
      ],
      note: 'エクセルは図表から読んだ Pg を手入力。必要鉄筋量 F41 が空欄の F30 を参照して常に 0（照合メモ）'
    }]
  });
})();
