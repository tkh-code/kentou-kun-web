/* 3-4 柱の設計（チャート8 マニュアル 3-4 / RC規準 2024 14条・15条） 長方形断面・1 方向 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var POS = ['柱頭', '柱脚'];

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
  function figCol(v) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var ny = Math.max(2, Math.round((v.ntot - 2 * v.nt) / 2) + 2);
    var nsr = Math.max(0, v.nt);
    var m = colModel({ h: v.h0, N: 'NL = ' + v.NL + ' kN（NE = ' + v.NE + '）', Q: 'QL ' + v.QL + ' ／ QE ' + v.QE, mt: '柱頭 ML ' + v.ML[0] + ' / ME ' + v.ME[0], mb: '柱脚 ML ' + v.ML[1] + ' / ME ' + v.ME[1], title: '柱のモデル（両端固定・単位 kN, kN·m）' });
    var sec = G.rcColSec({ b: v.b, D: v.D, nx: Math.max(2, nsr), ny: ny, dia: v.barM, main: v.ntot + '-' + v.barM, hoop: v.nH + '-' + v.barH + '@' + v.xH, cover: v.cov, title: '柱断面（加力方向 D、引張側 ' + nsr + ' 本）' });
    return [m, sec];
  }

  C.register({
    id: 'rc_col', group: 'RC', no: '3-4', title: '柱の設計',
    ref: 'RC規準（2024）14条・15条（15.1・15.3・15.4・15.6・15.8・15.9）／チャート8 マニュアル 3-4',
    figure: figCol,
    inputs: [
      { h: '断面（長方形・1 方向）' },
      { key: 'b', label: '柱幅', sym: 'B', unit: 'mm', def: 600 },
      { key: 'D', label: '柱せい（加力方向）', sym: 'D', unit: 'mm', def: 600 },
      { h: '応力' },
      { key: 'NL', label: '長期 軸力', sym: 'NL', note: '圧縮を正', unit: 'kN', def: 1500 },
      { key: 'NE', label: '地震時 軸力（正加力）', sym: 'NE', note: '引張は負', unit: 'kN', def: 300 },
      { key: 'ML', label: '長期 曲げ', sym: 'ML', unit: 'kN·m', def: [60, 40], cols: POS },
      { key: 'ME', label: '地震時 曲げ', sym: 'ME', note: '正で入力', unit: 'kN·m', def: [250, 350], cols: POS },
      { key: 'QL', label: '長期 せん断', sym: 'QL', unit: 'kN', def: 30 },
      { key: 'QE', label: '地震時 せん断', sym: 'QE', unit: 'kN', def: 170 },
      { key: 'QSd', label: '短期 設計せん断', sym: 'QS', unit: 'kN', def: 0, show: function (v) { return v.qs === 'direct'; } },
      { key: 'Lf', label: '計算位置', note: '節点からフェイスまで', sym: 'Lf', unit: 'm', def: [0, 0], cols: POS },
      { h: '配筋' },
      { key: 'nt', label: '主筋 引張側本数', unit: '本', def: 4 },
      { key: 'ntot', label: '主筋 全本数', unit: '本', def: 12 },
      { key: 'barM', label: '主筋 径', type: 'bar', def: 'D25' },
      { key: 'nH', label: 'フープ 本数', unit: '本', def: 4 },
      { key: 'xH', label: 'フープ 間隔', unit: 'mm', def: 100 },
      { key: 'barH', label: 'フープ 径', type: 'bar', def: 'D13' },
      { key: 'gM', label: '主筋 材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: '径で自動（D16以下 SD295・D19以上 SD345）' }, 'SD295', 'SD345', 'SD390', 'SD490'] },
      { key: 'gH', label: 'フープ 材料', type: 'sel', def: 'SD295', options: ['SD295', 'SD345', 'SD390'] },
      { h: '材料・かぶり' },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'cov', label: 'フープのかぶり厚', sym: 'do', unit: 'mm', def: 40 },
      { key: 'dtIn', label: 'dt を直接入力する', type: 'sel', def: '0', options: [{ v: '0', l: 'しない（かぶりと径から計算）' }, { v: '1', l: 'する' }] },
      { key: 'dt', label: 'dt（直接入力）', sym: 'dt', unit: 'mm', def: 60, show: function (v) { return v.dtIn === '1'; } },
      { h: '短期せん断力 QS' },
      { key: 'qs', label: 'QS の設定', type: 'sel', def: 'mech', options: [{ v: 'direct', l: '直接入力（安全性の確保）' }, { v: 'mech', l: '降伏モーメント（メカニズム時）から（安全性の確保）' }, { v: 'nQE', l: 'QL + n·QE（安全性の確保）' }, { v: 'dmg', l: '損傷制御' }] },
      { key: 'yT', label: '柱頭の降伏', type: 'sel', def: 'col', options: [{ v: 'col', l: '柱降伏' }, { v: 'beam', l: '梁降伏' }], show: function (v) { return v.qs === 'mech'; } },
      { key: 'yB', label: '柱脚の降伏', type: 'sel', def: 'col', options: [{ v: 'col', l: '柱降伏' }, { v: 'beam', l: '梁降伏' }], show: function (v) { return v.qs === 'mech'; } },
      { key: 'MbT', label: '柱頭 梁降伏時の曲げ', unit: 'kN·m', def: 0, note: 'ΣMy/2（上に柱がない節点は ΣMy）', show: function (v) { return v.qs === 'mech' && v.yT === 'beam'; } },
      { key: 'MbB', label: '柱脚 梁降伏時の曲げ', unit: 'kN·m', def: 0, note: 'ΣMy/2（下に柱がない節点は ΣMy）', show: function (v) { return v.qs === 'mech' && v.yB === 'beam'; } },
      { key: 'h0', label: '内のり高さ', sym: "h'", unit: 'm', def: 3.2 },
      { key: 'kQ', label: 'ΣMy/h\' の割増率', def: 1.1, show: function (v) { return v.qs === 'mech'; } },
      { key: 'kN', label: 'My 算定用 NE の割増率', def: 1.0, show: function (v) { return v.qs === 'mech'; } },
      { key: 'nQ', label: 'QE の割増率', sym: 'n', def: 1.5, show: function (v) { return v.qs === 'nQE'; } },
      { key: 'kSy', label: 'My の σy（規格降伏点に対する倍率）', def: 1.1, show: function (v) { return v.qs === 'mech'; } },
      { key: 'alw', label: '常に短期の許容応力度を使用', type: 'sel', def: '0', options: [{ v: '0', l: 'しない' }, { v: '1', l: 'する' }] }
    ],
    calc: function (v, K) {
      if (v.b <= 0 || v.D <= 0) K.stop('B・D を入力');
      var bM = rc.bar(v.barM), bH = rc.bar(v.barH);
      if (!bM || !bH) K.stop('鉄筋径は D10〜D51');
      var gM = v.gM === 'auto' ? rc.autoGrade(bM.name) : v.gM;
      if (!rc.STEEL[gM] || !rc.STEEL[v.gH]) K.stop('鉄筋材料が未対応');
      if (v.ME[0] < 0 || v.ME[1] < 0 || v.QL < 0 || v.QE < 0) K.stop('ME・QL・QE は正で入力');
      if (v.nt <= 0) K.stop('主筋本数を入力');
      var b = v.b, D = v.D, Fc = v.Fc, n = rc.n(Fc), TL = v.alw === '1' ? 'S' : 'L';

      K.h('材料・断面');
      K.v('ヤング係数比', 'n', n, '', '表5.1', 'Fc=' + f(Fc));
      var dt = v.dtIn === '1' ? K.v('dt（直接入力）', 'dt', v.dt, 'mm') :
        K.v('dt', 'dt', v.cov + bH.od + bM.od / 2, 'mm', 'do + Ds + Dm/2', f(v.cov) + '+' + f(bH.od) + '+' + f(bM.od) + '/2', 'dt');
      var d = K.v('有効せい', 'd', D - dt, 'mm', 'D − dt', f(D) + '−' + f(dt), 'd'), j = 7 / 8 * d;
      var at = K.v('引張鉄筋断面積', 'at', v.nt * bM.a, 'mm2', 'n·a1', f(v.nt) + '×' + f(bM.a), 'at');
      K.v('引張鉄筋比', 'pt', at / (b * D) * 100, '%', 'at/(b·D)', '', 'pt');
      var pg = K.v('主筋比', 'pg', v.ntot * bM.a / (b * D) * 100, '%', 'ag/(b·D)', f(v.ntot) + '×' + f(bM.a) + '/(' + f(b) + '×' + f(D) + ')×100', 'pg');
      K.judge('主筋比 pg ≧ 0.8%（RC規準 14条 4(2)）', pg >= 0.8 - 1e-9, f(pg) + '%');
      if (v.h0 > 0) K.judge('小径 ≧ 内のり高さの 1/15（RC規準 14条 4(1)）', Math.min(b, D) >= v.h0 * 1000 / 15 - 1e-9, 'min(B,D)=' + f(Math.min(b, D)) + '、h\'/15=' + f(v.h0 * 1000 / 15));
      var pw = K.v('帯筋比', 'pw', v.nH * bH.a / (b * v.xH) * 100, '%', 'aw/(b·x)', f(v.nH * bH.a) + '/(' + f(b) + '×' + f(v.xH) + ')×100', 'pw') / 100;
      K.judge('帯筋比 pw ≧ 0.2%（RC規準 15条 2(4)）', pw >= 0.002 - 1e-9, f(pw * 100) + '%');

      // 短期の設計曲げ（フェイス位置）
      var MEd = [0, 1].map(function (i) {
        return v.Lf[i] > 0 ? K.v(POS[i] + ' 地震時曲げ（フェイス）', "ME'", Math.max(0, v.ME[i] - v.QE * v.Lf[i]), 'kN·m', 'ME − QE·Lf', f(v.ME[i]) + '−' + f(v.QE) + '×' + f(v.Lf[i])) : v.ME[i];
      });
      var cases = [{ nm: '長期', T: TL, N: v.NL, M: [Math.abs(v.ML[0]), Math.abs(v.ML[1])], k: 'L' },
        { nm: '短期（N = NL + NE）', T: 'S', N: v.NL + v.NE, M: [Math.abs(v.ML[0]) + MEd[0], Math.abs(v.ML[1]) + MEd[1]], k: 'S1' },
        { nm: '短期（N = NL − NE）', T: 'S', N: v.NL - v.NE, M: [Math.abs(v.ML[0]) + MEd[0], Math.abs(v.ML[1]) + MEd[1]], k: 'S2' }];
      if (v.NE === 0) cases.pop();
      cases.forEach(function (cs) {
        K.h(cs.nm + '：軸力と曲げ（RC規準 14条）');
        var ft = rc.ft(gM, bM.name, cs.T), fc = rc.fc(Fc, cs.T);
        K.txt('許容応力度', 'fc = ' + f(fc) + '、ft = ' + f(ft) + ' N/mm2');
        var r = rc.colMa(b, D, dt, at, at, n, ft, ft, fc, cs.N * 1e3);
        if (!r) { K.judge(cs.nm + ' 軸力', false, 'N = ' + f(cs.N) + ' kN が許容軸力の範囲外'); return; }
        K.v('N/(b·D)', 'σ0', cs.N * 1e3 / (b * D), 'N/mm2', '', f(cs.N) + 'e3/(' + f(b) + '×' + f(D) + ')');
        K.v('中立軸比（' + r.by + 'で決まる）', 'xn1', r.xn1, '', 'xn/D');
        var Ma = K.v(cs.nm + ' 許容曲げ', 'Ma', r.M / 1e6, 'kN·m', '14条 2（平面保持、引張側コンクリート無視）', '', 'Ma' + cs.k);
        [0, 1].forEach(function (i) { K.check(cs.nm + ' ' + POS[i] + ' 曲げ', cs.M[i], Ma, 'kN·m', { key: 'rM' + cs.k + '_' + i, sym: 'M/Ma' }); });
      });

      // せん断
      K.h('せん断：長期（RC規準 15条 (15.1)）');
      var fsL = rc.fs(Fc, TL), fsS = rc.fs(Fc, 'S');
      var MLm = Math.max(Math.abs(v.ML[0]), Math.abs(v.ML[1]));
      var aL = K.v('割増係数', 'α', rc.alpha(MLm * 1e6, v.QL * 1e3, d, 1.5), '', '4/(M/(Q·d)+1)、1≦α≦1.5', '4/(' + f(MLm) + 'e6/(' + f(v.QL) + 'e3×' + f(d) + ')+1)', 'aL');
      if (v.QL > 0) {
        var QAL = K.v('長期許容せん断力', 'QAL', b * j * aL * fsL / 1e3, 'kN', 'b·j·α·fs（15.1）', f(b) + '×' + f(j) + '×' + f(aL) + '×' + f(fsL), 'QAL');
        K.check('長期 せん断', v.QL, QAL, 'kN', { key: 'rQL', sym: 'QL/QAL' });
      }
      K.h('せん断：短期（RC規準 15条 ' + (v.qs === 'dmg' ? '損傷制御 (15.3)(15.4)' : '安全性の確保 (15.6)') + '）');
      var wftS = rc.wft(v.gH, 'S', v.qs === 'dmg'), pwS = Math.min(pw, 0.012), QS;
      if (v.qs === 'direct') QS = K.v('短期設計せん断力（直接入力）', 'QD', v.QSd, 'kN', '', '', 'QS');
      else if (v.qs === 'nQE') {
        QS = K.v('短期設計せん断力', 'QD', v.QL + v.nQ * v.QE, 'kN', 'QL + n·QE（15.9）', f(v.QL) + '+' + f(v.nQ) + '×' + f(v.QE), 'QS');
        K.judge('n ≧ 1.5（15条 2(3)）', v.nQ >= 1.5 - 1e-9, 'n=' + f(v.nQ));
      }
      else if (v.qs === 'dmg') QS = K.v('短期設計せん断力', 'QD', v.QL + v.QE, 'kN', 'QL + QE（15.4）', f(v.QL) + '+' + f(v.QE), 'QS');
      else {
        if (!(v.h0 > 0)) K.stop('内のり高さ h\' を入力');
        var sy = v.kSy * rc.FY[gM], Nm = v.NL + v.kN * Math.abs(v.NE);
        var My = function (N) { // 0<N≦0.4bDFc は (解15.15)。N≦0・N>0.4bDFc は略算（照合メモ）
          var Nb = 0.4 * b * D * Fc, Nmax = b * D * Fc + v.ntot * bM.a * sy, N1 = N * 1e3;
          if (N1 < 0) return Math.max(0, 0.8 * at * sy * D + 0.4 * N1 * D);
          if (N1 <= Nb) return 0.8 * at * sy * D + 0.5 * N1 * D * (1 - N1 / (b * D * Fc));
          if (N1 >= Nmax) return 0;
          return (0.8 * at * sy * D + 0.12 * b * D * D * Fc) * (Nmax - N1) / (Nmax - Nb);
        };
        var myc = K.v('柱の My（N = NL + ' + f(v.kN) + '·|NE| = ' + f(Nm) + ' kN）', 'My', My(Nm) / 1e6, 'kN·m',
          Nm <= 0 ? '0.8·at·σy·D + 0.4·N·D' : Nm * 1e3 <= 0.4 * b * D * Fc ? '0.8·at·σy·D + 0.5·N·D(1 − N/(b·D·Fc))（解15.15）' : '(0.8·at·σy·D + 0.12·b·D²·Fc)(Nmax − N)/(Nmax − 0.4bDFc)', 'σy=' + f(sy), 'Myc');
        var mT = v.yT === 'beam' ? v.MbT : myc, mB = v.yB === 'beam' ? v.MbB : myc;
        var Qm = K.v('メカニズム時のせん断力', 'Qy', (mT + mB) / v.h0, 'kN', '(M柱頭 + M柱脚)/h\'', '(' + f(mT) + '+' + f(mB) + ')/' + f(v.h0));
        QS = K.v('短期設計せん断力', 'QD', v.kQ * Qm, 'kN', '割増率×Qy（15.8）', f(v.kQ) + '×' + f(Qm), 'QS');
      }
      var QAS;
      if (v.qs === 'dmg') {
        var MSm = Math.max(Math.abs(v.ML[0]) + MEd[0], Math.abs(v.ML[1]) + MEd[1]);
        var aS = K.v('割増係数', 'α', rc.alpha(MSm * 1e6, QS * 1e3, d, 1.5), '', '4/(M/(Q·d)+1)、1≦α≦1.5', '4/(' + f(MSm) + 'e6/(' + f(QS) + 'e3×' + f(d) + ')+1)', 'aS');
        QAS = K.v('短期許容せん断力', 'QAS', b * j * (2 / 3 * aS * fsS + 0.5 * wftS * Math.max(0, pwS - 0.002)) / 1e3, 'kN', 'b·j{2/3·α·fs + 0.5·wft(pw−0.002)}（15.3）',
          f(b) + '×' + f(j) + '×{2/3×' + f(aS) + '×' + f(fsS) + '+0.5×' + f(wftS) + '×(' + f(pwS) + '−0.002)}', 'QAS');
      } else QAS = K.v('短期許容せん断力', 'QAS', b * j * (fsS + 0.5 * wftS * Math.max(0, pwS - 0.002)) / 1e3, 'kN', 'b·j{fs + 0.5·wft(pw−0.002)}（15.6、pw≦1.2%）',
        f(b) + '×' + f(j) + '×{' + f(fsS) + '+0.5×' + f(wftS) + '×(' + f(pwS) + '−0.002)}', 'QAS');
      K.check('短期 せん断', QS, QAS, 'kN', { key: 'rQS', sym: 'QS/QAS' });
    },
    excel: [{
      id: 'w58788376', label: 'RC柱の設計.xls', sheet: '算定表(1)',
      // X 方向（算定表 F〜I 列）。柱シートの最初の符号（20〜21 行）に入れる。b＝Dy、D＝Dx
      set: function (v) {
        return {
          "'柱'!C20": v.D / 10, "'柱'!C21": v.b / 10, "'柱'!E20": v.nt, "'柱'!F20": v.barM, "'柱'!G20": (v.ntot - 2 * (v.nt - 1)) / 2 + 1,
          "'柱'!K20": v.nH, "'柱'!L20": v.barH, "'柱'!K21": v.xH,
          F8: v.cov / 10, F17: v.Fc, F43: v.NL, F44: v.ML[0], H44: -v.ML[1], F45: v.QL, H45: v.QL, F46: v.NE,
          F47: v.ME[0], H47: -v.ME[1], F48: v.QE, F53: v.nQ
        };
      },
      get: [
        { key: 'MaL', cell: 'F64', label: '長期 許容曲げ' },
        { key: 'MaS1', cell: 'F75', label: '短期 許容曲げ（NL+NE）' },
        { key: 'MaS2', cell: 'F85', label: '短期 許容曲げ（NL−NE）' },
        { key: 'QAL', cell: 'F89', label: '長期 許容せん断' },
        { key: 'QS', cell: 'F54', label: '短期 設計せん断' },
        { key: 'QAS', cell: 'F91', label: '短期 許容せん断' }
      ],
      note: 'dc1=0.1 固定・n・fs が違う（照合メモ）'
    }]
  });
})();
