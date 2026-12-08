/* 3-19 柱梁接合部の設計（チャート8 マニュアル 3-19 / RC規準 2024 15条3 (15.10)〜(15.13)） */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  // 形状：κA（15.10）、梁（左・右）、柱（上・下）。T形＝最上階の中柱、ト形＝外柱（解説図15.16）
  var SHAPE = {
    '十字形': { k: 10, bl: 1, br: 1, cu: 1, cd: 1 },
    'ト形（梁は左）': { k: 5, bl: 1, br: 0, cu: 1, cd: 1 },
    'ト形（梁は右）': { k: 5, bl: 0, br: 1, cu: 1, cd: 1 },
    'T形（最上階）': { k: 7, bl: 1, br: 1, cu: 0, cd: 1 },
    'L形（最上階、梁は左）': { k: 3, bl: 1, br: 0, cu: 0, cd: 1 },
    'L形（最上階、梁は右）': { k: 3, bl: 0, br: 1, cu: 0, cd: 1 }
  };
  var BS = ['左の梁', '右の梁'];

  function figJoint(v) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var sh = SHAPE[v.shape] || SHAPE['十字形'], out = [], s = '';
    var kk = 0.07, wc = Math.max(20, (v.Dc || 600) * kk), cx = 230, cy = 132, i0 = sh.bl ? 0 : 1;
    var db = Math.max(24, Math.max(sh.bl ? v.Db[0] : 0, sh.br ? v.Db[1] : 0) * kk);
    var bl = 120, ch = 80;
    // 柱（上・下）
    if (sh.cu) s += R(cx - wc / 2, cy - db / 2 - ch, wc, ch, { fill: FILL, w: 1.2 }) + L(cx - wc / 2 - 6, cy - db / 2 - ch, cx + wc / 2 + 6, cy - db / 2 - ch, { dash: '3 3', w: 0.8 });
    if (sh.cd) s += R(cx - wc / 2, cy + db / 2, wc, ch, { fill: FILL, w: 1.2 }) + L(cx - wc / 2 - 6, cy + db / 2 + ch, cx + wc / 2 + 6, cy + db / 2 + ch, { dash: '3 3', w: 0.8 });
    // 梁
    var dbL = Math.max(20, v.Db[0] * kk), dbR = Math.max(20, v.Db[1] * kk);
    if (sh.bl) s += R(cx - wc / 2 - bl, cy - dbL / 2, bl, dbL, { fill: FILL, w: 1.2 }) + L(cx - wc / 2 - bl, cy - dbL / 2 - 6, cx - wc / 2 - bl, cy + dbL / 2 + 6, { dash: '3 3', w: 0.8 });
    if (sh.br) s += R(cx + wc / 2, cy - dbR / 2, bl, dbR, { fill: FILL, w: 1.2 }) + L(cx + wc / 2 + bl, cy - dbR / 2 - 6, cx + wc / 2 + bl, cy + dbR / 2 + 6, { dash: '3 3', w: 0.8 });
    // 接合部（網掛け）
    var jh = Math.max(sh.bl ? dbL : 0, sh.br ? dbR : 0, 24);
    s += R(cx - wc / 2, cy - jh / 2, wc, jh, { fill: '#d9dee3', w: 1.6 });
    s += T(cx, cy + 4, '接合部', { size: 10.5 });
    // 梁主筋（上下端筋）
    if (sh.bl) s += L(cx - wc / 2 - bl + 4, cy - dbL / 2 + 6, cx + wc / 2 - 6, cy - dbL / 2 + 6, { w: 2.4 }) + L(cx - wc / 2 - bl + 4, cy + dbL / 2 - 6, cx + wc / 2 - 6, cy + dbL / 2 - 6, { w: 2.4 });
    if (sh.br) s += L(cx - wc / 2 + 6, cy - dbR / 2 + 6, cx + wc / 2 + bl - 4, cy - dbR / 2 + 6, { w: 2.4 }) + L(cx - wc / 2 + 6, cy + dbR / 2 - 6, cx + wc / 2 + bl - 4, cy + dbR / 2 - 6, { w: 2.4 });
    // 梁端の曲げ（地震時：左は時計回り、右も時計回り＝逆向きの水平力）と柱せん断
    if (sh.bl) s += mom(cx - wc / 2 - 34, cy - dbL / 2 - 14, 11, true);
    if (sh.br) s += mom(cx + wc / 2 + 34, cy - dbR / 2 - 14, 11, true);
    if (sh.cu) s += arr(cx - wc / 2 - 30, cy - db / 2 - ch + 14, cx - wc / 2 - 2, cy - db / 2 - ch + 14, 1.6);
    if (sh.cd) s += arr(cx + wc / 2 + 30, cy + db / 2 + ch - 14, cx + wc / 2 + 2, cy + db / 2 + ch - 14, 1.6);
    s += T(cx - wc / 2 - 34, cy - dbL / 2 - 32, 'M', { size: 10, c: MUTE });
    // 寸法・名称
    if (sh.bl) { s += T(cx - wc / 2 - 6, cy + dbL / 2 + 16, '左の梁 L = ' + v.L[0] + ' m（柱芯間）', { a: 'end', size: 10.5 }) + T(cx - wc / 2 - 6, cy + dbL / 2 + 31, 'B×D = ' + v.bb[0] + '×' + v.Db[0] + '　' + v.nTop[0] + '-' + v.barT + ' / ' + v.nBot[0] + '-' + v.barB, { a: 'end', size: 10, c: MUTE }); }
    if (sh.br) { s += T(cx + wc / 2 + 6, cy + dbR / 2 + 16, '右の梁 L = ' + v.L[1] + ' m（柱芯間）', { a: 'start', size: 10.5 }) + T(cx + wc / 2 + 6, cy + dbR / 2 + 31, 'B×D = ' + v.bb[1] + '×' + v.Db[1] + '　' + v.nTop[1] + '-' + v.barT + ' / ' + v.nBot[1] + '-' + v.barB, { a: 'start', size: 10, c: MUTE }); }
    if (sh.cu) s += T(cx + wc / 2 + 10, cy - db / 2 - ch / 2, '上の柱 H = ' + v.H[0] + ' m', { a: 'start', size: 10.5 });
    if (sh.cd) s += T(cx + wc / 2 + 10, cy + db / 2 + ch / 2 + 16, '下の柱 H = ' + v.H[1] + ' m', { a: 'start', size: 10.5 });
    s += T(cx, cy - db / 2 - ch - 8, '柱 B×D = ' + v.bc + '×' + v.Dc, { a: 'middle', size: 10, c: MUTE });
    var wd = 460, ht = cy + db / 2 + ch + 36;
    out.push({ title: '接合部の形（' + v.shape + '、網掛けが接合部、太線は梁主筋）', svg: G.svg(wd, ht, s) });
    var ib = sh.bl ? 0 : 1;
    out.push(G.rcSec({ b: v.bb[ib], D: v.Db[ib], top: v.nTop[ib], bot: v.nBot[ib], dia: v.barT, diaB: v.barB, title: '梁の断面（' + (ib ? '右' : '左') + 'の梁、スラブ筋は除く）' }));
    return out;
  }

  C.register({
    id: 'rc_joint', group: 'RC', no: '3-19', title: '柱梁接合部の設計',
    ref: 'RC規準（2024）15条3（15.10）〜（15.13）／チャート8 マニュアル 3-19',
    figure: figJoint,
    inputs: [
      { h: '接合部' },
      { key: 'shape', label: '接合部の形状', type: 'sel', def: '十字形', options: Object.keys(SHAPE) },
      { key: 'qd', label: '設計せん断力の算定', type: 'sel', def: 'my', options: [{ v: 'my', l: '梁の My による（15.11）' }, { v: 'col', l: '柱の設計せん断力による（15.12）' }] },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { h: '梁' },
      { key: 'L', label: 'スパン長', sym: 'L', unit: 'm', def: [7.0, 7.0], cols: BS, note: '柱芯間' },
      { key: 'bb', label: '梁幅', sym: 'B', unit: 'mm', def: [400, 400], cols: BS },
      { key: 'Db', label: '梁せい', sym: 'D', unit: 'mm', def: [750, 750], cols: BS },
      { key: 'dtb', label: '梁の dt', sym: 'dt', unit: 'mm', def: [80, 80], cols: BS },
      { key: 'nTop', label: '上端筋 本数', unit: '本', def: [6, 6], cols: BS },
      { key: 'barT', label: '上端筋 径', type: 'bar', def: 'D22' },
      { key: 'nBot', label: '下端筋 本数', unit: '本', def: [3, 3], cols: BS },
      { key: 'barB', label: '下端筋 径', type: 'bar', def: 'D22' },
      { key: 'nSl', label: 'スラブ筋 本数（上端）', unit: '本', def: [0, 0], cols: BS },
      { key: 'barSl', label: 'スラブ筋 径', type: 'bar', def: 'D10' },
      { key: 'gM', label: '梁主筋 材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: '径で自動（D16以下 SD295・D19以上 SD345）' }, 'SD295', 'SD345', 'SD390', 'SD490'] },
      { key: 'kMy', label: '梁の My の割増し率', def: 1.0 },
      { h: '柱' },
      { key: 'H', label: '柱の高さ', sym: 'H', unit: 'm', def: [3.8, 3.8], cols: ['上の柱', '下の柱'], note: '上下の梁の中心間' },
      { key: 'bc', label: '柱の幅', sym: 'B', unit: 'mm', def: 600 },
      { key: 'Dc', label: '柱のせい（加力方向）', sym: 'D', unit: 'mm', def: 600 },
      { key: 'Qc', label: '柱の設計用せん断力', sym: 'QD', unit: 'kN', def: 0, note: '上下の柱の平均（最上階は直下の柱）', show: function (v) { return v.qd === 'col'; } }
    ],
    calc: function (v, K) {
      var S = SHAPE[v.shape]; if (!S) K.stop('形状が不明');
      var bT = rc.bar(v.barT), bB = rc.bar(v.barB), bSl = rc.bar(v.barSl);
      if (!bT || !bB) K.stop('鉄筋径は D10〜D51');
      var use = [S.bl, S.br], idx = [0, 1].filter(function (i) { return use[i]; });
      var Fc = v.Fc, bc = v.bc, Dc = v.Dc;
      if (bc <= 0 || Dc <= 0) K.stop('柱の B・D を入力');

      K.h('許容せん断力（RC規準 (15.10)）');
      K.v('形状による係数', 'κA', S.k, '', '十字形 10・T形 7・ト形 5・L形 3', v.shape);
      var fs = K.v('短期許容せん断応力度', 'fs', rc.fs(Fc, 'S'), 'N/mm2', '1.5×min(Fc/30, 0.49+Fc/100)', '', 'fs');
      var bb = Math.max.apply(null, idx.map(function (i) { return v.bb[i]; }));
      if (bb > bc) { K.note('梁幅 > 柱幅のため bb を柱幅とする'); bb = bc; }
      var ba = K.v('有効幅の加算分（片側）', 'ba', Math.min((bc - bb) / 2 / 2, Dc / 4), 'mm', 'min(bi/2, D/4)、bi=(柱幅−梁幅)/2', 'min(' + f((bc - bb) / 2) + '/2, ' + f(Dc) + '/4)');
      var bj = K.v('接合部の有効幅', 'bj', bb + 2 * ba, 'mm', 'bb + ba1 + ba2', f(bb) + '+2×' + f(ba), 'bj');
      var Dj = Dc;
      var QAj = K.v('許容せん断力', 'QAj', S.k * (fs - 0.5) * bj * Dj / 1e3, 'kN', 'κA·(fs − 0.5)·bj·D', f(S.k) + '×(' + f(fs) + '−0.5)×' + f(bj) + '×' + f(Dj), 'QAj');

      K.h('設計せん断力（RC規準 ' + (v.qd === 'my' ? '(15.11)' : '(15.12)') + '）');
      var jb = idx.map(function (i) { return 7 / 8 * (v.Db[i] - v.dtb[i]); });
      var j = K.v('梁の応力中心距離（左右の平均）', 'j', jb.reduce(function (a, c) { return a + c; }, 0) / jb.length, 'mm', '7/8·(D − dt)', '');
      var Hm = K.v('上下の柱の平均高さ', 'Hc', (v.H[0] * S.cu + v.H[1] * S.cd) / 2, 'm', '(H上 + H下)/2（最上階は H下/2）', '(' + f(v.H[0] * S.cu) + '+' + f(v.H[1] * S.cd) + ')/2');
      if (!(Hm > 0)) K.stop('柱の高さを入力');
      var Lb = K.v('左右の梁の平均長さ', 'Lb', idx.reduce(function (a, i) { return a + v.L[i]; }, 0) / idx.length, 'm', idx.length > 1 ? '(L左 + L右)/2' : '外端の梁の長さ', '');
      if (!(Lb > Dc / 1000)) K.stop('梁の長さを入力');
      var xi = K.v('架構の形状に関する係数', 'ξ', j / 1000 / (Hm * (1 - Dc / 1000 / Lb)), '', 'j/{Hc(1 − D/Lb)}（15.13）', f(j / 1000) + '/{' + f(Hm) + '×(1−' + f(Dc / 1000) + '/' + f(Lb) + ')}');
      var QDj;
      if (v.qd === 'my') {
        var gT = v.gM === 'auto' ? rc.autoGrade(bT.name) : v.gM, gB = v.gM === 'auto' ? rc.autoGrade(bB.name) : v.gM;
        var gS = v.gM === 'auto' && bSl ? rc.autoGrade(bSl.name) : v.gM;
        var sT = rc.ft(gT, bT.name, 'S'), sB = rc.ft(gB, bB.name, 'S'), sS = bSl ? rc.ft(gS, bSl.name, 'S') : 0;
        var my = {};
        idx.forEach(function (i) {
          var d = v.Db[i] - v.dtb[i];
          my['T' + i] = K.v(BS[i] + ' 上端引張り My', 'My', 0.9 * (v.nTop[i] * bT.a * sT + (v.nSl[i] > 0 ? v.nSl[i] * bSl.a * sS : 0)) * d / 1e6, 'kN·m', '0.9·at·σy·d',
            '0.9×(' + f(v.nTop[i]) + '×' + f(bT.a) + '×' + f(sT) + (v.nSl[i] > 0 ? '+' + f(v.nSl[i]) + '×' + f(bSl.a) + '×' + f(sS) : '') + ')×' + f(d));
          my['B' + i] = K.v(BS[i] + ' 下端引張り My', 'My', 0.9 * v.nBot[i] * bB.a * sB * d / 1e6, 'kN·m', '0.9·at·σy·d', '0.9×' + f(v.nBot[i]) + '×' + f(bB.a) + '×' + f(sB) + '×' + f(d));
        });
        // 左から加力：左の梁は下端引張り（正曲げ）、右の梁は上端引張り。逆向きも調べて大きい方
        var jj = [jb[idx.indexOf(0)], jb[idx.indexOf(1)]];
        var s1 = (use[0] ? my.B0 / jj[0] : 0) + (use[1] ? my.T1 / jj[1] : 0), s2 = (use[0] ? my.T0 / jj[0] : 0) + (use[1] ? my.B1 / jj[1] : 0);
        var sMy = K.v('Σ(My/j)（大きい加力方向）', 'ΣMy/j', v.kMy * Math.max(s1, s2) * 1e3, 'kN', '割増し率×max(My左下/j左 + My右上/j右, My左上/j左 + My右下/j右)', f(v.kMy) + '×max(' + f(s1 * 1e3) + ', ' + f(s2 * 1e3) + ')', 'sMy');
        QDj = K.v('設計せん断力', 'QDj', sMy * (1 - xi), 'kN', 'Σ(My/j)·(1 − ξ)（15.11）', f(sMy) + '×(1−' + f(xi) + ')', 'QDj');
      } else {
        if (!(v.Qc > 0)) K.stop('柱の設計用せん断力を入力');
        QDj = K.v('設計せん断力', 'QDj', v.Qc * (1 - xi) / xi, 'kN', 'QD·(1 − ξ)/ξ（15.12）', f(v.Qc) + '×(1−' + f(xi) + ')/' + f(xi), 'QDj');
      }
      K.check('接合部 せん断', QDj, QAj, 'kN', { key: 'rQj', sym: 'QDj/QAj' });

    }
  });
})();
