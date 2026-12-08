/* 3-5 耐震壁の設計（チャート8 マニュアル 3-5 / RC規準 2024 19条 (19.2)〜(19.12)） */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  function autoGrade(bar) { return C.rc.dia(bar) <= 16 ? 'SD295' : 'SD345'; }

  function figWall(v) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var out = [], Lm = +v.span || 5, hm = +v.h || 4, sll = +v.sll || 0, slr = +v.slr || 0;
    var k = Math.min(230 / (Lm + sll + slr), 150 / hm), s = '', x0 = 70 + sll * k, y0 = 38, wL = (v.DL || 500) * k / 1000, wR = (v.DR || 500) * k / 1000, bh = 12;
    var xr = x0 + Lm * k, yb = y0 + hm * k;
    // そで壁
    if (sll > 0) s += R(x0 - sll * k, y0 + bh, sll * k, hm * k - bh, { fill: '#e2dccd' }) + T(x0 - sll * k / 2, y0 + hm * k / 2, 'そで壁', { size: 10, rot: -90 });
    if (slr > 0) s += R(xr, y0 + bh, slr * k, hm * k - bh, { fill: '#e2dccd' }) + T(xr + slr * k / 2, y0 + hm * k / 2, 'そで壁', { size: 10, rot: -90 });
    // 壁板
    var px = x0 + wL / 2, pw = xr - wR / 2 - px;
    s += R(px, y0 + bh, pw, hm * k - bh, { fill: '#f4f1ea', w: 1.4 });
    if (v.op === '1' && v.lop > 0 && v.hop > 0) {
      var ow = Math.min(v.lop * k, pw - 6), oh = Math.min(v.hop * k, hm * k - bh - 6), ox = px + (pw - ow) / 2, oy = yb - oh;
      s += R(ox, oy, ow, oh, { fill: '#fff' }) + T(ox + ow / 2, oy - 4, '開口 ' + v.lop + '×' + v.hop + ' m', { size: 10 });
    }
    // 柱・梁
    s += R(x0 - wL / 2, y0, wL, hm * k + bh, { fill: FILL, w: 1.2 }) + R(xr - wR / 2, y0, wR, hm * k + bh, { fill: FILL, w: 1.2 });
    s += R(x0 + wL / 2, y0, xr - x0 - (wL + wR) / 2, bh, { fill: FILL, w: 1.2 }) + R(x0 + wL / 2, yb, xr - x0 - (wL + wR) / 2, bh, { fill: FILL, w: 1.2 });
    s += T(px + pw / 2, y0 + bh - 2, '梁', { size: 10 }) + T(px + pw / 2, yb + bh - 2, '梁', { size: 10 }) + T(x0, y0 - 5, '柱', { size: 10 }) + T(xr, y0 - 5, '柱', { size: 10 });
    s += T(px + pw / 2, y0 + bh + 16, '壁厚 t = ' + v.t + ' mm', { size: 10.5 });
    // 水平力
    var xl = x0 - sll * k - wL / 2;
    s += arr(xl - 54, y0 + 6, xl - 3, y0 + 6, 2) + T(xl - 3, y0 + 24, 'Q = ' + v.Q + ' kN', { a: 'end', size: 10 });
    s += L(xl - 20, yb + bh, xr + wR / 2 + 20 + slr * k, yb + bh, { w: 2 }) + hatch(xl - 20, yb + bh, xr + wR / 2 + 20 + slr * k, yb + bh, 0, 1);
    s += G.dimH(x0, xr, yb + bh + 34, '柱芯間 L = ' + Lm + ' m') + G.dimV(xr + wR / 2 + slr * k + 22, y0, yb, 'h = ' + hm + ' m');
    var hs = '横筋 ' + v.hbar + '@' + v.hpit + '、縦筋 ' + (v.same === '1' ? v.hbar + '@' + v.hpit : v.vbar + '@' + v.vpit) + '（' + (v.single === '1' ? 'シングル' : 'ダブル') + '）';
    s += T(20, yb + bh + 56, '壁筋 ' + hs, { a: 'start', size: 10.5 });
    out.push({ title: '耐震壁の立面（柱・梁に囲まれた壁、脚部固定、頂部に水平力）', svg: G.svg(xr + wR / 2 + slr * k + 60, yb + bh + 66, s) });
    // 平面（水平断面）
    var tot = (sll + Lm + slr) * 1000 + (v.DL + v.DR) / 2, k2 = 290 / tot, s2 = '', X0 = 50, yc = 56;
    var xa = X0 + sll * 1000 * k2 + v.DL * k2 / 2, xb2 = xa + Lm * 1000 * k2;
    var tw = Math.max(4, v.t * k2), bl = v.BL * k2, br = v.BR * k2;
    s2 += R(X0, yc - tw / 2, tot * k2, tw, { fill: '#e2dccd' });
    s2 += R(xa - v.DL * k2 / 2, yc - bl / 2, v.DL * k2, bl, { fill: '#f4f1ea', w: 1.4 }) + R(xb2 - v.DR * k2 / 2, yc - br / 2, v.DR * k2, br, { fill: '#f4f1ea', w: 1.4 });
    var hl = v.hnL + '-' + v.hdL + '@' + v.hpL, hr = v.hnR + '-' + v.hdR + '@' + v.hpR;
    s2 += T(xa, yc + bl / 2 + 16, 'B×D = ' + v.BL + '×' + v.DL, { size: 10.5 });
    s2 += T(xa, yc + bl / 2 + 32, '帯筋 ' + hl, { size: 10 }) + T(xb2, yc + br / 2 + 32, '帯筋 ' + hr, { size: 10 }) + T(xb2, yc + br / 2 + 16, 'B×D = ' + v.BR + '×' + v.DR, { size: 10.5 });
    s2 += T((xa + xb2) / 2, yc - tw / 2 - 8, 't = ' + v.t, { size: 10.5 });
    var dbl = v.single !== '1';
    s2 += L(xa + v.DL * k2 / 2, yc - tw / 2 + 1.5, xb2 - v.DR * k2 / 2, yc - tw / 2 + 1.5, { w: 1.6 }) + (dbl ? L(xa + v.DL * k2 / 2, yc + tw / 2 - 1.5, xb2 - v.DR * k2 / 2, yc + tw / 2 - 1.5, { w: 1.6 }) : '');
    out.push({ title: '平面（壁と両側の柱）', svg: G.svg(X0 + tot * k2 + 60, yc + Math.max(bl, br) / 2 + 44, s2) });
    return out;
  }

  C.register({
    id: 'rc_wall', group: 'RC', no: '3-5', title: '耐震壁の設計',
    ref: 'RC規準 19条（式番号は 2024 年版）／チャート8 マニュアル 3-5（柱の j=0.8D、α=1.5）',
    figure: figWall,
    inputs: [
      { h: '形状' },
      { key: 'span', label: 'スパン長（柱芯間）', sym: 'L', unit: 'm', def: 5.4 },
      { key: 'h', label: '階高（梁上端間）', sym: 'h', unit: 'm', def: 4.875 },
      { key: 't', label: '壁厚', sym: 't', unit: 'mm', def: 250 },
      { key: 'sll', label: '左そで壁長（柱芯から）', unit: 'm', def: 0, note: 'なしは 0' },
      { key: 'slr', label: '右そで壁長（柱芯から）', unit: 'm', def: 0, note: 'なしは 0' },
      { key: 'BL', label: '左柱 幅 B（壁に直交）', unit: 'mm', def: 500 },
      { key: 'DL', label: '左柱 せい D（壁方向）', unit: 'mm', def: 500 },
      { key: 'BR', label: '右柱 幅 B', unit: 'mm', def: 500 },
      { key: 'DR', label: '右柱 せい D', unit: 'mm', def: 500 },
      { h: '開口' },
      { key: 'op', label: '開口', type: 'sel', def: '1', options: [{ v: '0', l: 'なし' }, { v: '1', l: 'あり' }] },
      { key: 'lop', label: '開口の水平投影長さの和', sym: 'l0p', unit: 'm', def: 1.2, show: function (v) { return v.op === '1'; } },
      { key: 'hop', label: '開口の鉛直投影高さの和', sym: 'h0p', unit: 'm', def: 2.3, show: function (v) { return v.op === '1'; } },
      { key: 'r3', label: '開口の高さによる低減率 r3', type: 'sel', def: '0', options: [{ v: '0', l: '考慮しない' }, { v: '11', l: '考慮する λ=1' }, { v: '12', l: '考慮する λ=(1+l0/l)/2（19.12）' }], show: function (v) { return v.op === '1'; } },
      { key: 'sh0', label: 'Σh0（当該階から最上階までの開口高さの和）', unit: 'm', def: 0, show: function (v) { return v.op === '1' && v.r3 !== '0'; } },
      { key: 'sh', label: 'Σh（当該階の下枠梁から最上階の梁上端まで）', unit: 'm', def: 0, show: function (v) { return v.op === '1' && v.r3 !== '0'; } },
      { key: 'l0', label: '縦一列の開口の長さ', sym: 'l0', unit: 'm', def: 0, show: function (v) { return v.op === '1' && v.r3 === '12'; } },
      { h: '配筋' },
      { key: 'hbar', label: '壁横筋 径', type: 'bar', def: 'D13' },
      { key: 'hpit', label: '壁横筋 間隔', unit: 'mm', def: 200 },
      { key: 'same', label: '縦筋', type: 'sel', def: '1', options: [{ v: '1', l: '横筋と同じ' }, { v: '0', l: '別に入力' }] },
      { key: 'vbar', label: '壁縦筋 径', type: 'bar', def: 'D13', show: function (v) { return v.same === '0'; } },
      { key: 'vpit', label: '壁縦筋 間隔', unit: 'mm', def: 200, show: function (v) { return v.same === '0'; } },
      { key: 'single', label: '壁筋', type: 'sel', def: '0', options: [{ v: '0', l: 'ダブル' }, { v: '1', l: 'シングル' }] },
      { key: 'hnL', label: '左柱 帯筋 本数', def: 2 }, { key: 'hdL', label: '左柱 帯筋 径', type: 'bar', def: 'D10' }, { key: 'hpL', label: '左柱 帯筋 間隔', unit: 'mm', def: 140 },
      { key: 'hnR', label: '右柱 帯筋 本数', def: 2 }, { key: 'hdR', label: '右柱 帯筋 径', type: 'bar', def: 'D10' }, { key: 'hpR', label: '右柱 帯筋 間隔', unit: 'mm', def: 140 },
      { key: 'grade', label: '鉄筋材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: 'D16 以下 SD295・D19 以上 SD345' }, 'SD295', 'SD345', 'SD390', 'SD490'] },
      { h: '応力・材料' },
      { key: 'Q', label: '短期せん断力', unit: 'kN', def: 236 },
      { key: 'nQ', label: '応力割増率', sym: 'n', def: 2.0 },
      { key: 'adopt', label: '許容せん断力', type: 'sel', def: 'max', options: [{ v: 'max', l: 'max(Q1, Q2)（19.2）' }, { v: 'q1', l: 'Q1' }, { v: 'q2', l: 'Q2' }] },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 21 },
      { key: 'ctype', label: 'コンクリート種別', type: 'sel', def: 'n', options: [{ v: 'n', l: '普通' }, { v: 'l', l: '軽量 1種・2種' }] }
    ],
    calc: function (v, K) {
      if (v.span <= 0 || v.h <= 0 || v.t <= 0) K.stop('スパン長・階高・壁厚を入力');
      var DL = v.DL / 1000, DR = v.DR / 1000;
      K.h('形状');
      var eL = Math.max(DL / 2, v.sll), eR = Math.max(DR / 2, v.slr);
      var l = K.v('壁部材の全せい', 'l', (v.span + eL + eR) * 1000, 'mm', 'L + 左端 + 右端', f(v.span) + '+' + f(eL) + '+' + f(eR), 'l');
      var lin = (v.span - DL / 2 - DR / 2) * 1000;
      if (lin <= 0) K.stop('壁板の内法長さが 0 以下');
      var sl = Math.max(0, v.sll - DL / 2) + Math.max(0, v.slr - DR / 2);
      var le = K.v('壁板の有効長さ', 'le', lin + 0.9 * sl * 1000, 'mm', "l'（そで壁は 0.9l'）", f(lin) + (sl ? '+0.9×' + f(sl * 1000) : ''), 'le');

      K.h('開口による低減（19.7）〜（19.12）');
      var r = 1;
      if (v.op === '1') {
        var r1 = K.v('開口の幅による低減率', 'r1', 1 - 1.1 * v.lop * 1000 / l, '', '1 − 1.1·l0p/l　(19.9)', '1−1.1×' + f(v.lop * 1000) + '/' + f(l), 'r1');
        var r2 = K.v('開口の見付面積による低減率', 'r2', 1 - 1.1 * Math.sqrt(v.hop * v.lop * 1000 / (v.h * l)), '', '1 − 1.1·√(h0p·l0p/(h·l))　(19.10)',
          '1−1.1×√(' + f(v.hop) + '×' + f(v.lop) + '/(' + f(v.h) + '×' + f(l / 1000) + '))', 'r2');
        if (r2 < 0.6) K.stop('r2 < 0.6 は開口低減の適用範囲外（19条 4）');
        var r3 = 1;
        if (v.r3 !== '0') {
          if (!(v.sh > 0)) K.stop('Σh を入力');
          var lam = 1;
          if (v.r3 === '12') {
            if (!(v.l0 > 0)) K.stop('l0 を入力');
            lam = K.v('開口の高さによる低減の緩和係数', 'λ', (1 + v.l0 * 1000 / l) / 2, '', '(1 + l0/l)/2　(19.12)', '(1+' + f(v.l0 * 1000) + '/' + f(l) + ')/2');
          }
          r3 = K.v('開口の高さによる低減率', 'r3', 1 - lam * v.sh0 / v.sh, '', '1 − λ·Σh0/Σh　(19.11)', '1−' + f(lam) + '×' + f(v.sh0) + '/' + f(v.sh), 'r3');
        }
        r = K.v('開口低減率', 'r', Math.min(r1, r2, r3), '', 'min(r1, r2, r3)　(19.8)', '', 'r');
        if (r <= 0) K.stop('r ≦ 0');
      } else K.note('開口なし r = 1');

      K.h('短期許容せん断力（19.2）〜（19.6）');
      var fsL = C.rc.fs(v.Fc, 'L') * (v.ctype === 'l' ? 0.9 : 1), fs = 1.5 * fsL;
      K.v('コンクリートの短期許容せん断応力度', 'fs', fs, 'N/mm2', '1.5·min(Fc/30, 0.49+Fc/100)' + (v.ctype === 'l' ? '×0.9' : ''), '', 'fs');
      var Q1 = K.v('コンクリートによる許容せん断力', 'Q1', r * v.t * l * fs / 1000, 'kN', 'r·t·l·fs　(19.3)', f(r) + '×' + f(v.t) + '×' + f(l) + '×' + f(fs) + '/10³', 'Q1');
      var hb = C.rc.bar(v.hbar), vb = C.rc.bar(v.same === '1' ? v.hbar : v.vbar);
      if (!hb || !vb) K.stop('壁筋の径が不正');
      var hp = v.hpit, vp = v.same === '1' ? v.hpit : v.vpit, nl = v.single === '1' ? 1 : 2;
      if (!(hp > 0 && vp > 0)) K.stop('壁筋の間隔を入力');
      var ph = K.v('横筋比', 'ph', nl * hb.a / (v.t * hp) * 100, '%', 'n·a/(t·@)', nl + '×' + f(hb.a) + '/(' + f(v.t) + '×' + f(hp) + ')');
      var pv = K.v('縦筋比', 'pv', nl * vb.a / (v.t * vp) * 100, '%', 'n·a/(t·@)', nl + '×' + f(vb.a) + '/(' + f(v.t) + '×' + f(vp) + ')');
      var cols = [['左', v.BL, v.DL, v.hnL, v.hdL, v.hpL], ['右', v.BR, v.DR, v.hnR, v.hdR, v.hpR]].map(function (c) {
        var hbx = C.rc.bar(c[4]);
        if (!(c[1] > 0 && c[2] > 0)) K.stop(c[0] + '柱の寸法を入力');
        if (!hbx || !(c[5] > 0) || !(c[3] > 0)) K.stop(c[0] + '柱の帯筋を入力');
        var pw = K.v(c[0] + '柱 帯筋比', 'pw', Math.min(c[3] * hbx.a / (c[1] * c[5]), 0.012) * 100, '%', 'n·a/(b·@)、1.2% 以下', c[3] + '×' + f(hbx.a) + '/(' + f(c[1]) + '×' + f(c[5]) + ')') / 100;
        return { nm: c[0], b: c[1], D: c[2], bar: hbx, pw: pw };
      });
      var psb = Math.min.apply(null, cols.map(function (c) { return c.pw * c.b / v.t * 100; }));
      var ps = K.v('壁板のせん断補強筋比', 'ps', Math.min(ph, 2 * pv, 1.2, psb), '%', 'min(ph, 2pv, 1.2%, pw·b/t)', 'min(' + f(ph) + ', ' + f(2 * pv) + ', 1.2, ' + f(psb) + ')', 'ps');
      var gw = v.grade === 'auto' ? autoGrade(hb.name) : v.grade, ft0 = C.rc.wft(gw, 'S');
      if (!isFinite(ft0)) K.stop('鉄筋材料が未対応: ' + gw);
      var ft = Math.min(ft0, 390);
      var Qw;
      if (sl > 0) {
        var ps2 = Math.min(ps, 0.6);
        Qw = K.v('壁板の許容せん断力', 'Qw', (ps * lin + ps2 * 0.9 * sl * 1000) / 100 * v.t * ft / 1000, 'kN', "Σps·t·le·ft　(19.5)、そで壁は ps≦0.6%",
          '(' + f(ps / 100) + '×' + f(lin) + '+' + f(ps2 / 100) + '×' + f(0.9 * sl * 1000) + ')×' + f(v.t) + '×' + f(ft) + '/10³', 'Qw');
      } else Qw = K.v('壁板の許容せん断力', 'Qw', ps / 100 * v.t * le * ft / 1000, 'kN', 'ps·t·le·ft　(19.5)', f(ps / 100) + '×' + f(v.t) + '×' + f(le) + '×' + f(ft) + '/10³', 'Qw');
      var sQc = 0;
      cols.forEach(function (c) {
        var gc = v.grade === 'auto' ? autoGrade(c.bar.name) : v.grade, wftc = Math.min(C.rc.wft(gc, 'S'), 390);
        var j = 0.8 * c.D;
        var Qc = K.v(c.nm + '柱の許容せん断力', 'Qc', c.b * j * (1.5 * fs + 0.5 * wftc * (c.pw - 0.002)) / 1000, 'kN', 'b·j{α·fs + 0.5·wft(pw−0.002)}　(19.6)、j=0.8D、α=1.5',
          f(c.b) + '×' + f(j) + '×{1.5×' + f(fs) + '+0.5×' + f(wftc) + '×(' + f(c.pw) + '−0.002)}/10³', 'Qc' + (c.nm === '左' ? 'L' : 'R'));
        sQc += Qc;
      });
      var Q2 = K.v('壁筋と柱による許容せん断力', 'Q2', r * (Qw + sQc), 'kN', 'r·(Qw + ΣQc)　(19.4)', f(r) + '×(' + f(Qw) + '+' + f(sQc) + ')', 'Q2');
      var QA = K.v('許容せん断力', 'QA', v.adopt === 'q1' ? Q1 : v.adopt === 'q2' ? Q2 : Math.max(Q1, Q2), 'kN', v.adopt === 'q1' ? 'Q1' : v.adopt === 'q2' ? 'Q2' : 'max(Q1, Q2)　(19.2)', '', 'QA');
      var QD = K.v('設計せん断力', 'QD', v.nQ * v.Q, 'kN', 'n·Q', f(v.nQ) + '×' + f(v.Q), 'QD');
      K.check('せん断', QD, QA, 'kN', { key: 'rQ', sym: 'QD/QA' });

      K.h('構造規定（19条 7）');
      K.judge('壁厚 ≧ 120mm かつ h/30', v.t >= 120 && v.t >= v.h * 1000 / 30, 't=' + v.t + '、h/30=' + f(v.h * 1000 / 30));
      K.judge('壁筋比 ≧ 0.25%（各方向）', ph >= 0.25 - 1e-9 && pv >= 0.25 - 1e-9, 'ph=' + f(ph) + '%、pv=' + f(pv) + '%');
      if (v.t >= 200) K.judge('壁厚 200mm 以上は複配筋', v.single !== '1', v.single === '1' ? 'シングル' : 'ダブル');
      K.judge('壁筋の間隔 ≦ 300mm', hp <= 300 && vp <= 300, '横 @' + hp + '、縦 @' + vp);
      if (v.op === '1') K.note('開口補強（19.13）〜（19.15）は未対応');
    },
    excel: [{
      id: 'w85472866', label: '耐震壁.xls（計算書 1 列目）', sheet: '計算書',
      set: function (v) {
        var hb = C.rc.bar(v.hbar), nl = v.single === '1' ? 1 : 2, hd = C.rc.bar(v.hdL);
        return {
          E5: v.t, E6: v.Fc, E7: v.span * 1000, E8: v.h * 1000, E11: v.op === '1' ? v.lop * 1000 : 0, E12: v.op === '1' ? v.hop * 1000 : 0,
          E15: 0, E17: v.Q, E18: v.nQ, E22: hb ? nl * hb.a / (v.t * v.hpit) * 100 : 0, E23: 295,
          E27: v.DL, F27: v.DR, E28: v.DL, F28: v.DR, E32: 295, E33: hd ? Math.min(v.hnL * hd.a / (v.BL * v.hpL), 0.012) * 100 : 0
        };
      },
      get: [
        { key: 'Q1', cell: 'E21', label: 'Q1', unit: 'kN' },
        { key: 'Qw', cell: 'E24', label: 'Qw', unit: 'kN' },
        { key: 'QcL', cell: 'E34', label: 'Qc（左柱）', unit: 'kN' },
        { key: 'Q2', cell: 'E35', label: 'Q2', unit: 'kN' }
      ],
      note: '1999 年版の開口低減、Q2 に低減なし（E35）'
    }]
  });
})();
