/* 開口補強設計（RC規準 2024）
 *   梁貫通孔：22条 解説 i）単独の円形孔・正方形孔（解22.1）（解22.2）（解22.3）。孔中心は梁せいの中央とする
 *   壁開口  ：19条 5項（19.13）（19.14）（19.15）
 *   未対応：複数孔の近接・長方形孔（解22.4）、補強金物、d < 400mm の ku
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var BEAM = '梁貫通孔', WALL = '壁開口';
  var isB = function (v) { return v.kind === BEAM; }, isW = function (v) { return v.kind === WALL; };
  var GR = ['SD295', 'SD345', 'SD390', 'SD490'];

  function area(K, label, n, bar) {
    if (!(n > 0)) return 0;
    var b = rc.bar(bar); if (!b) K.stop(label + ' の鉄筋径が不明: ' + bar);
    return n * b.a;
  }

  function calcBeam(v, K) {
    var b = v.b, D = v.D, dt = v.dt, Fc = v.Fc;
    if (!(b > 0 && D > 0 && dt > 0 && dt < D / 2)) K.stop('b・D・dt を入力');
    var tb = rc.bar(v.bt), wb = rc.bar(v.bw);
    if (!tb || !wb) K.stop('鉄筋径が不明');
    var H0 = v.H;
    if (!(H0 > 0)) K.stop('孔径を入力');

    K.h('断面・孔');
    var d = K.v('有効せい', 'd', D - dt, 'mm', 'D − dt', f(D) + '−' + f(dt));
    var j = K.v('応力中心距離', 'j', 7 / 8 * d, 'mm', '7/8·d', '7/8×' + f(d));
    if (d < 400) K.stop('d < 400mm の ku は未対応');
    var H = v.shape === '正方形孔' ? K.v('正方形孔の対角線長さ', 'H', Math.SQRT2 * H0, 'mm', '√2·辺', '√2×' + f(H0)) : K.v('孔径', 'H', H0, 'mm', '', '');
    if (H > D / 3 + 1e-9) K.stop('H > D/3（' + f(D / 3) + 'mm）は適用範囲外（長方形孔扱い、未対応）');
    var rH = K.v('孔による低減', '1−1.61H/D', 1 - 1.61 * H / D, '', '1 − 1.61·H/D', '1−1.61×' + f(H) + '/' + f(D));
    var c = K.v('孔周囲補強筋の有効範囲（片側）', 'c', D / 2 - dt, 'mm', 'D/2 − dt（孔中心から 45° 線が主筋重心と交わるまで）', f(D) + '/2−' + f(dt));
    var at = tb.a * v.nt;
    var pt = K.v('引張鉄筋比', 'pt', at / (b * d), '', 'at/(b·d)', f(at) + '/(' + f(b) + '×' + f(d) + ')');
    var aw1 = wb.a * v.nw;
    var pw = K.v('あばら筋比', 'pw', aw1 / (b * v.sw), '', 'aw/(b·s)', f(aw1) + '/(' + f(b) + '×' + f(v.sw) + ')');
    var mqd = Math.max(1, Math.min(3, v.mqd));
    K.v('シアスパン比（1〜3）', 'M/(Qd)', mqd, '', '', v.mqd !== mqd ? '入力 ' + f(v.mqd) + ' → ' + f(mqd) : '');
    var al = K.v('割増係数', 'α', Math.max(1, Math.min(2, 4 / (v.mqd + 1))), '', '4/(M/(Qd)+1)、1≦α≦2（15.2）', '4/(' + f(v.mqd) + '+1)');

    K.h('孔周囲補強筋比');
    var ns = Math.floor(c / v.sw);
    var Aw = K.v('c 内のあばら筋（' + ns + ' 組 × ' + v.nw + '-' + v.bw + '）', 'Σaw', ns * aw1, 'mm2', 'floor(c/s)·aw ×（sinθ+cosθ=1）', ns + '×' + f(aw1));
    var Av = K.v('縦補強筋（' + v.nv + ' 組 × ' + v.mv + '-' + v.bv + '）', 'Σav', area(K, '縦補強筋', v.nv * v.mv, v.bv), 'mm2', 'θ=90°、sinθ+cosθ=1', '');
    var th = v.ang * Math.PI / 180, sc = Math.sin(th) + Math.cos(th);
    var Ad = area(K, '斜め補強筋', v.nd * v.md, v.bd);
    var Adv = K.v('斜め補強筋（' + v.nd + ' 組 × ' + v.md + '-' + v.bd + '、θ=' + f(v.ang) + '°）', 'Σad(sinθ+cosθ)', Ad * sc, 'mm2', 'ad·(sinθ+cosθ)', f(Ad) + '×' + f(sc));
    var pws = K.v('孔周囲補強筋比', 'pws', (Aw + Av + Adv) / (b * c), '', 'Σ{aw(sinθ+cosθ)}/(b·c)', '(' + f(Aw) + '+' + f(Av) + '+' + f(Adv) + ')/(' + f(b) + '×' + f(c) + ')', 'pws');
    var gr = v.wgrade, sy = rc.FY[gr];

    K.h('長期許容せん断力（解22.1）');
    var fsL = rc.fs(Fc, 'L'), wftL = rc.wft(gr, 'L'), pL = Math.min(pws, 0.006);
    var QAL = K.v('長期許容せん断力', 'QAL', b * j * (al * fsL * rH + 0.5 * wftL * Math.max(0, pL - 0.002)) / 1000, 'kN',
      'b·j·{α·fs·(1−1.61H/D) + 0.5·wft·(pws−0.002)}、pws≦0.006',
      f(b) + '×' + f(j) + '×{' + f(al) + '×' + f(fsL) + '×' + f(rH) + '+0.5×' + f(wftL) + '×(' + f(pL) + '−0.002)}/1000', 'QAL');
    if (v.QL > 0) K.check('長期せん断', v.QL, QAL, 'kN', { key: 'rL', sym: 'QL/QAL' });

    K.h('短期許容せん断力（損傷制御、解22.2）');
    var fsS = rc.fs(Fc, 'S'), wftS = Math.min(390, rc.wft(gr, 'S')), pS = Math.min(pws, 0.012);
    var QAS = K.v('短期許容せん断力', 'QAS', b * j * (al * fsS * rH + 0.5 * wftS * Math.max(0, pS - 0.002)) / 1000, 'kN',
      'b·j·{α·fs·(1−1.61H/D) + 0.5·wft·(pws−0.002)}、pws≦0.012、wft≦390',
      f(b) + '×' + f(j) + '×{' + f(al) + '×' + f(fsS) + '×' + f(rH) + '+0.5×' + f(wftS) + '×(' + f(pS) + '−0.002)}/1000', 'QAS');
    if (v.QS > 0) K.check('短期せん断', v.QS, QAS, 'kN', { key: 'rS', sym: 'QS/QAS' });

    K.h('せん断終局強度（解22.3）');
    var ku = 0.72;
    var kp = K.v('引張鉄筋比による係数', 'kp', 0.82 * Math.pow(pt * 100, 0.23), '', '0.82·pt(%)^0.23', '0.82×' + f(pt * 100) + '^0.23');
    var pu = Math.min(pws, 0.012);
    var t1 = K.v('コンクリート項', 'τc', 0.092 * ku * kp * (Fc + 18) * rH / (mqd + 0.12), 'N/mm2', '0.092·ku·kp·(Fc+18)·(1−1.61H/D)/(M/(Qd)+0.12)、ku=0.72',
      '0.092×0.72×' + f(kp) + '×(' + f(Fc) + '+18)×' + f(rH) + '/(' + f(mqd) + '+0.12)', 'tc');
    var t2 = K.v('補強筋項', 'τs', 0.85 * Math.sqrt(pu * sy), 'N/mm2', '0.85·√(pws·σwy)、pws≦0.012', '0.85×√(' + f(pu) + '×' + f(sy) + ')');
    var Qsu = K.v('有孔梁のせん断終局強度', 'Qsu', (t1 + t2) * b * j / 1000, 'kN', '(τc + τs)·b·j', '(' + f(t1) + '+' + f(t2) + ')×' + f(b) + '×' + f(j) + '/1000', 'Qsu');
    var t0 = 0.092 * ku * kp * (Fc + 18) / (mqd + 0.12) + 0.85 * Math.sqrt(Math.min(pw, 0.012) * sy);
    K.v('無孔梁のせん断終局強度（同式で H=0、pws=pw）', 'τsu0', t0, 'N/mm2', '0.092·ku·kp·(Fc+18)/(M/(Qd)+0.12) + 0.85·√(pw·σwy)',
      '0.092×0.72×' + f(kp) + '×(' + f(Fc) + '+18)/(' + f(mqd) + '+0.12)+0.85×√(' + f(Math.min(pw, 0.012)) + '×' + f(sy) + ')', 'tsu0');
    var Qsu0 = K.v('無孔梁のせん断終局強度', 'Qsu0', t0 * b * j / 1000, 'kN', 'τsu0·b·j', f(t0) + '×' + f(b) + '×' + f(j) + '/1000', 'Qsu0');
    K.out('ts0', '有孔梁 τ', t1 + t2, 'N/mm2');
    K.check('有孔梁 ≧ 無孔梁の終局強度', Qsu0, Qsu, 'kN', { key: 'rU0', sym: 'Qsu0/Qsu' });
    if (v.QU > 0) K.check('メカニズム時せん断力', v.QU, Qsu, 'kN', { key: 'rU', sym: 'QU/Qsu' });
  }

  function calcWall(v, K) {
    var l = v.l, h = v.h, t = v.t, l0 = v.l0, h0 = v.h0;
    if (!(l > 0 && h > 0 && t > 0 && l0 > 0 && h0 > 0)) K.stop('l・h・t・l0・h0 を入力');
    var l0p = v.l0p > 0 ? v.l0p : l0, h0p = v.h0p > 0 ? v.h0p : h0;
    if (l0p >= l || h0p >= h) K.stop('l0p < l、h0p < h で入力');
    var hu = v.case === '保有';
    var Q = hu ? v.wQU : v.QD;
    if (!(Q > 0)) K.stop(hu ? 'QU を入力' : 'QD を入力');
    var ft = hu ? 1.1 * rc.FY[v.grade] : rc.ft(v.grade, 'D16', 'S');

    K.h('材料・鉄筋');
    K.v(hu ? '鉄筋の強度（1.1 倍）' : '鉄筋の短期許容引張応力度', 'ft', ft, 'N/mm2', hu ? '1.1·σy' : '表6.2', hu ? '1.1×' + rc.FY[v.grade] : v.grade);
    var nl = v.dbl === 'ダブル' ? 2 : 1;
    var awv = area(K, '壁縦筋', nl, v.wvb), awh = area(K, '壁横筋', nl, v.whb);
    var psv = K.v('壁板の縦筋比', 'psv', awv / (t * v.wvs), '', 'awv/(t·s)', f(awv) + '/(' + f(t) + '×' + f(v.wvs) + ')');
    var psh = K.v('壁板の横筋比', 'psh', awh / (t * v.whs), '', 'awh/(t·s)', f(awh) + '/(' + f(t) + '×' + f(v.whs) + ')');
    var Ad = K.v('斜め筋（' + v.wnd + '-' + v.wbd + '）', 'Ad', area(K, '斜め筋', v.wnd, v.wbd), 'mm2', '', '');
    var Av0 = K.v('縦補強筋（' + v.wnv + '-' + v.wbv + '）', 'Av0', area(K, '縦補強筋', v.wnv, v.wbv), 'mm2', '', '');
    var Ah0 = K.v('横補強筋（' + v.wnh + '-' + v.wbh + '）', 'Ah0', area(K, '横補強筋', v.wnh, v.wbh), 'mm2', '', '');
    var nv1 = Math.floor(v.rng / v.wvs), nh1 = Math.floor(v.rng / v.whs);
    var Av = K.v('付加斜張力を負担する縦筋', 'Av', Av0 + nv1 * awv + v.Avc, 'mm2', 'Av0 + 開口周囲 ' + f(v.rng) + 'mm 内の壁縦筋 ' + nv1 + ' 組 + 柱主筋', f(Av0) + '+' + nv1 + '×' + f(awv) + '+' + f(v.Avc));
    var Ah = K.v('付加斜張力を負担する横筋', 'Ah', Ah0 + nh1 * awh + v.Ahc, 'mm2', 'Ah0 + 開口周囲 ' + f(v.rng) + 'mm 内の壁横筋 ' + nh1 + ' 組 + 梁主筋', f(Ah0) + '+' + nh1 + '×' + f(awh) + '+' + f(v.Ahc));

    K.h('開口隅角部の付加斜張力（19.13）');
    var Td = K.v('付加斜張力', 'Td', (h0 + l0) / (2 * Math.SQRT2 * l) * Q, 'kN', '(h0 + l0)/(2√2·l)·Q', '(' + f(h0) + '+' + f(l0) + ')/(2√2×' + f(l) + ')×' + f(Q), 'Td');
    var Tda = K.v('耐力', 'Ad·ft + (Av·ft + Ah·ft)/√2', (Ad * ft + (Av * ft + Ah * ft) / Math.SQRT2) / 1000, 'kN', '', '(' + f(Ad) + '×' + f(ft) + '+(' + f(Av) + '+' + f(Ah) + ')×' + f(ft) + '/√2)/1000', 'Tda');
    K.check('付加斜張力', Td, Tda, 'kN', { key: 'rd', sym: 'Td/耐力' });

    K.h('開口左右の付加曲げモーメント（19.14）');
    var Mv = K.v('付加曲げ', 'h0/2·Q', h0 / 2 * Q / 1000, 'kN·m', '', f(h0) + '/2×' + f(Q) + '/1000', 'Mv');
    K.out('Tv', '縦筋の縁張力（旧式 h0·Q/(2(l−l0))）', h0 * Q / (2 * (l - l0)), 'kN');
    var Mva = K.v('耐力', 'Mav', ((l - l0p) * (Ad * ft / Math.SQRT2 + Av0 * ft) + t * Math.pow(l - l0p, 2) / (4 * (v.nhp + 1)) * psv * ft) / 1e6, 'kN·m',
      '(l−l0p)(Ad·ft/√2 + Av0·ft) + t(l−l0p)²/(4(nh+1))·psv·ft',
      '(' + f(l - l0p) + '×(' + f(Ad) + '×' + f(ft) + '/√2+' + f(Av0) + '×' + f(ft) + ')+' + f(t) + '×' + f(l - l0p) + '²/(4×' + (v.nhp + 1) + ')×' + f(psv) + '×' + f(ft) + ')/1e6', 'Mva');
    K.check('開口左右の付加曲げ', Mv, Mva, 'kN·m', { key: 'rv', sym: 'M/Mav' });

    K.h('開口上下の付加曲げモーメント（19.15）');
    var Mh = K.v('付加曲げ', 'l0/2·h/l·Q', l0 / 2 * h / l * Q / 1000, 'kN·m', '', f(l0) + '/2×' + f(h) + '/' + f(l) + '×' + f(Q) + '/1000', 'Mh');
    K.out('Th', '横筋の縁張力（旧式 l0·h·Q/(2l(h−h0))）', l0 * h * Q / (2 * l * (h - h0)), 'kN');
    var nvv = v.single === 'する' ? v.nvp + 1 : v.nvp;
    var Mha = K.v('耐力', 'Mah', ((h - h0p) * (Ad * ft / Math.SQRT2 + Ah0 * ft) + t * Math.pow(h - h0p, 2) / (4 * nvv) * psh * ft) / 1e6, 'kN·m',
      '(h−h0p)(Ad·ft/√2 + Ah0·ft) + t(h−h0p)²/(4·nv)·psh·ft' + (v.single === 'する' ? '（単層・ピロティ最下層は nv→nv+1）' : ''),
      '(' + f(h - h0p) + '×(' + f(Ad) + '×' + f(ft) + '/√2+' + f(Ah0) + '×' + f(ft) + ')+' + f(t) + '×' + f(h - h0p) + '²/(4×' + nvv + ')×' + f(psh) + '×' + f(ft) + ')/1e6', 'Mha');
    K.check('開口上下の付加曲げ', Mh, Mha, 'kN·m', { key: 'rh', sym: 'M/Mah' });
  }

  function figOpening(v) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var out = [], s = '', i;
    if (v.kind === BEAM) {
      var D = +v.D || 800, k = 150 / D, hd = D * k, X0 = 40, Y0 = 46, bw = 330, cx = X0 + bw / 2, cy = Y0 + hd / 2, hr = Math.max(8, v.H * k / 2);
      s += R(X0, Y0, bw, hd, { fill: '#f4f1ea', w: 1.4 });
      // 主筋・あばら筋
      var dtp = v.dt * k;
      s += L(X0 + 3, Y0 + dtp, X0 + bw - 3, Y0 + dtp, { w: 2.2 }) + L(X0 + 3, Y0 + hd - dtp, X0 + bw - 3, Y0 + hd - dtp, { w: 2.2 });
      var sp = Math.max(8, v.sw * k);
      for (var x = X0 + sp * 0.6; x < X0 + bw - 4; x += sp) { if (Math.abs(x - cx) < hr + 36) continue; s += L(x, Y0 + 5, x, Y0 + hd - 5, { w: 0.9 }); }
      // 孔
      if (v.shape === '円形孔') s += Cc(cx, cy, hr, { fill: '#fff', w: 1.4 }); else s += R(cx - hr, cy - hr, hr * 2, hr * 2, { fill: '#fff', w: 1.4 });
      s += T(cx, cy + 4, (v.shape === '円形孔' ? 'φ' : '□') + v.H, { size: 10 });
      // 縦補強筋（孔の両側）
      var nvn = Math.max(0, Math.min(3, v.nv | 0));
      for (i = 0; i < nvn; i++) { var dx = hr + 7 + i * 6; s += L(cx - dx, Y0 + 5, cx - dx, Y0 + hd - 5, { w: 1.8 }) + L(cx + dx, Y0 + 5, cx + dx, Y0 + hd - 5, { w: 1.8 }); }
      // 斜め補強筋（孔の上下に X 形）
      var an = (v.ang || 45) * Math.PI / 180, ln = hr * 1.6, dd = 7;
      [-1, 1].forEach(function (sy) {
        var yy = cy + sy * (hr + dd);
        s += L(cx - ln * Math.cos(an), yy - ln * Math.sin(an), cx + ln * Math.cos(an), yy + ln * Math.sin(an), { w: 1.6 }) + L(cx - ln * Math.cos(an), yy + ln * Math.sin(an), cx + ln * Math.cos(an), yy - ln * Math.sin(an), { w: 1.6 });
      });
      // せん断力
      s += arr(X0 + 10, Y0 - 24, X0 + 10, Y0 - 3, 1.6) + T(X0 + 16, Y0 - 12, 'QL ' + v.QL + ' / QS ' + v.QS + (v.QU ? ' / QU ' + v.QU : '') + ' kN', { a: 'start', size: 10.5 });
      s += G.dimV(X0 - 14, Y0, Y0 + hd, 'D = ' + D) + G.dimV(X0 + bw + 14, cy - hr, cy + hr, 'H = ' + v.H);
      var tx = X0, ty = Y0 + hd + 18;
      s += T(tx, ty, '主筋（孔位置）' + v.nt + '-' + v.bt + '　あばら筋 ' + v.nw + '-' + v.bw + '@' + v.sw, { a: 'start', size: 10.5 });
      s += T(tx, ty + 15, '斜め補強筋 ' + v.nd + ' 組×' + v.md + '-' + v.bd + '（θ = ' + v.ang + '°、孔の上下に X 形）', { a: 'start', size: 10.5 });
      s += T(tx, ty + 30, '縦補強筋 ' + v.nv + ' 組×' + v.mv + '-' + v.bv + '（孔の両側）　M/(Qd) = ' + v.mqd, { a: 'start', size: 10.5 });
      out.push({ title: '梁貫通孔の補強（梁の側面図、孔は梁せいの中央と仮定）', svg: G.svg(X0 + bw + 50, ty + 42, s) });
      var cvr = Math.max(25, v.dt - dia(v.bw) - dia(v.bt) / 2);
      out.push(G.rcSec({ b: v.b, D: v.D, top: 0, bot: v.nt, dia: v.bt, st: v.nw + '-' + v.bw + '@' + v.sw, cover: cvr, title: '梁の断面（孔位置：引張主筋 ' + v.nt + '-' + v.bt + '、dt = ' + v.dt + '）' }));
    } else {
      var l = +v.l || 7000, h = +v.h || 3000, k2 = Math.min(250 / l, 150 / h), w = l * k2, hh = h * k2, X1 = 56, Y1 = 36;
      s += R(X1, Y1, w, hh, { fill: '#f4f1ea', w: 1.6 });
      var ow = v.l0 * k2, oh = v.h0 * k2, ox = X1 + (w - ow) / 2, oy = Y1 + (hh - oh) / 2, rg = v.rng * k2;
      s += R(Math.max(X1 + 1, ox - rg), Math.max(Y1 + 1, oy - rg), Math.min(w - 2, ow + 2 * rg), Math.min(hh - 2, oh + 2 * rg), { w: 0.8 }).replace('/>', ' stroke-dasharray="5 3"/>');
      s += R(ox, oy, ow, oh, { fill: '#fff', w: 1.4 }) + T(ox + ow / 2, oy + oh / 2 + 4, '開口', { size: 10.5 });
      // 補強筋：縦・横・斜め
      var nv = Math.max(0, Math.min(4, v.wnv | 0)), nh = Math.max(0, Math.min(5, v.wnh | 0));
      for (i = 0; i < nv; i++) { var dxv = 5 + i * 5; s += L(ox - dxv, oy - 10, ox - dxv, oy + oh + 10, { w: 1.6 }) + L(ox + ow + dxv, oy - 10, ox + ow + dxv, oy + oh + 10, { w: 1.6 }); }
      for (i = 0; i < nh; i++) { var dyh = 5 + i * 5; s += L(ox - 10, oy - dyh, ox + ow + 10, oy - dyh, { w: 1.6 }) + L(ox - 10, oy + oh + dyh, ox + ow + 10, oy + oh + dyh, { w: 1.6 }); }
      var ln2 = 20;
      [[ox, oy, 1, 1], [ox + ow, oy, -1, 1], [ox, oy + oh, 1, -1], [ox + ow, oy + oh, -1, -1]].forEach(function (c) {
        var ss = c[2] * -1, tt = c[3] * -1;
        s += L(c[0] + ss * 3, c[1] + tt * 3, c[0] + ss * 3 + ss * ln2 * 0.7, c[1] + tt * 3 + tt * ln2 * 0.7, { w: 1.6 });
      });
      s += arr(X1 - 46, Y1 + 8, X1 - 3, Y1 + 8, 2) + T(X1 - 46, Y1 + 26, (v.case === '保有' ? 'QU = ' + v.wQU : 'QD = ' + v.QD) + ' kN', { a: 'start' });
      s += L(X1 - 14, Y1 + hh, X1 + w + 14, Y1 + hh, { w: 2 }) + hatch(X1 - 14, Y1 + hh, X1 + w + 14, Y1 + hh, 0, 1);
      s += G.dimH(X1, X1 + w, Y1 + hh + 32, 'l = ' + l + ' mm') + G.dimV(X1 + w + 20, Y1, Y1 + hh, 'h = ' + h);
      s += G.dimH(ox, ox + ow, oy + oh / 2 + 22 > Y1 + hh - 6 ? oy - 14 : oy + oh / 2 + 22, 'l0 = ' + v.l0) + G.dimV(ox + ow + 14 > X1 + w ? ox + ow - 14 : ox + ow + 14, oy, oy + oh, 'h0 = ' + v.h0);
      var tx2 = X1 - 36, ty2 = Y1 + hh + 54;
      s += T(tx2, ty2, '壁 t = ' + v.t + '　縦筋 ' + v.wvb + '@' + v.wvs + '・横筋 ' + v.whb + '@' + v.whs + '（' + v.dbl + '）', { a: 'start', size: 10.5 });
      s += T(tx2, ty2 + 15, '開口補強：縦 ' + v.wnv + '-' + v.wbv + '・横 ' + v.wnh + '-' + v.wbh + '・斜め ' + v.wnd + '-' + v.wbd + '（4 隅）、破線は開口周囲の範囲 ' + v.rng + ' mm', { a: 'start', size: 10.5 });
      out.push({ title: '壁開口の補強（壁の立面、脚部固定・頂部に水平力）', svg: G.svg(X1 + w + 70 + 140, ty2 + 26, s) });
    }
    return out;
  }

  C.register({
    id: 'rc_opening', group: 'RC', no: '3-20', title: '開口補強設計',
    ref: 'RC規準（2024）22条 解説（解22.1）〜（解22.3）梁貫通孔、19条（19.13）〜（19.15）壁開口',
    figure: figOpening,
    inputs: [
      { key: 'kind', label: '検討', type: 'sel', def: BEAM, options: [BEAM, WALL] },
      { key: 'b', label: '梁幅', sym: 'b', unit: 'mm', def: 400, show: isB },
      { key: 'D', label: '梁せい', sym: 'D', unit: 'mm', def: 800, show: isB },
      { key: 'dt', label: '主筋重心までの距離', sym: 'dt', unit: 'mm', def: 70, show: isB },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24, show: isB },
      { key: 'nt', label: '引張主筋（孔位置） 本数', unit: '本', def: 4, show: isB },
      { key: 'bt', label: '引張主筋 径', type: 'bar', def: 'D22', show: isB },
      { key: 'nw', label: 'あばら筋 本数（1 組）', unit: '本', def: 2, show: isB },
      { key: 'bw', label: 'あばら筋 径', type: 'bar', def: 'D13', show: isB },
      { key: 'sw', label: 'あばら筋 間隔', unit: 'mm', def: 200, show: isB },
      { key: 'mqd', label: 'シアスパン比', sym: 'M/(Qd)', def: 1.5, show: isB },
      { key: 'shape', label: '孔の形', type: 'sel', def: '円形孔', options: ['円形孔', '正方形孔'], show: isB },
      { key: 'H', label: '孔径（正方形は辺）', unit: 'mm', def: 250, show: isB },
      { key: 'nd', label: '斜め補強筋 組数', unit: '組', def: 2, show: isB },
      { key: 'md', label: '斜め補強筋 1 組の本数', unit: '本', def: 2, show: isB },
      { key: 'bd', label: '斜め補強筋 径', type: 'bar', def: 'D13', show: isB },
      { key: 'ang', label: '斜め補強筋の角度', sym: 'θ', unit: '°', def: 45, show: isB },
      { key: 'nv', label: '縦補強筋 組数', unit: '組', def: 2, show: isB },
      { key: 'mv', label: '縦補強筋 1 組の本数', unit: '本', def: 2, show: isB },
      { key: 'bv', label: '縦補強筋 径', type: 'bar', def: 'D13', show: isB },
      { key: 'wgrade', label: '補強筋・あばら筋の材料', type: 'sel', def: 'SD295', options: GR, show: isB },
      { key: 'QL', label: '長期', sym: 'QL', unit: 'kN', def: 120, show: isB },
      { key: 'QS', label: '短期', sym: 'QS', unit: 'kN', def: 200, show: isB },
      { key: 'QU', label: 'メカニズム時', sym: 'QU', unit: 'kN', def: 0, show: isB },

      { key: 'case', label: '検討', type: 'sel', def: '短期', options: [{ v: '短期', l: '一次（QD・短期許容応力度）' }, { v: '保有', l: '保有耐力時（QU・1.1σy）' }], show: isW },
      { key: 'QD', label: '設計用せん断力', sym: 'QD', unit: 'kN', def: 801, show: function (v) { return isW(v) && v.case !== '保有'; } },
      { key: 'wQU', label: '保有耐力時せん断力', sym: 'QU', unit: 'kN', def: 2464, show: function (v) { return isW(v) && v.case === '保有'; } },
      { key: 'l', label: '壁の長さ（柱中心間）', sym: 'l', unit: 'mm', def: 7225, show: isW },
      { key: 'h', label: '壁の高さ（梁中心間）', sym: 'h', unit: 'mm', def: 3110, show: isW },
      { key: 't', label: '壁厚', sym: 't', unit: 'mm', def: 150, show: isW },
      { key: 'l0', label: '開口の長さ', sym: 'l0', unit: 'mm', def: 1675, show: isW },
      { key: 'h0', label: '開口の高さ', sym: 'h0', unit: 'mm', def: 1075, show: isW },
      { key: 'l0p', label: '開口の水平投影長さの和（0 は l0）', sym: 'l0p', unit: 'mm', def: 0, show: isW },
      { key: 'h0p', label: '開口の鉛直投影高さの和（0 は h0）', sym: 'h0p', unit: 'mm', def: 0, show: isW },
      { key: 'nhp', label: '水平方向に並ぶ開口の数', sym: 'nh', def: 1, show: isW },
      { key: 'nvp', label: '鉛直方向に並ぶ開口の数', sym: 'nv', def: 1, show: isW },
      { key: 'single', label: '単層壁・ピロティ壁の最下層', type: 'sel', def: 'しない', options: ['しない', 'する'], show: isW },
      { key: 'dbl', label: '壁筋の配筋', type: 'sel', def: 'シングル', options: ['シングル', 'ダブル'], show: isW },
      { key: 'wvb', label: '縦筋 径', type: 'bar', def: 'D13', show: isW },
      { key: 'wvs', label: '縦筋 間隔', unit: 'mm', def: 200, show: isW },
      { key: 'whb', label: '横筋 径', type: 'bar', def: 'D13', show: isW },
      { key: 'whs', label: '横筋 間隔', unit: 'mm', def: 200, show: isW },
      { key: 'wnd', label: '斜め筋 本数', unit: '本', def: 1, show: isW },
      { key: 'wbd', label: '斜め筋 径', type: 'bar', def: 'D13', show: isW },
      { key: 'wnv', label: '縦補強筋 本数', unit: '本', def: 3, show: isW },
      { key: 'wbv', label: '縦補強筋 径', type: 'bar', def: 'D13', show: isW },
      { key: 'wnh', label: '横補強筋 本数', unit: '本', def: 4, show: isW },
      { key: 'wbh', label: '横補強筋 径', type: 'bar', def: 'D16', show: isW },
      { key: 'grade', label: '鉄筋の材料', type: 'sel', def: 'SD295', options: GR, show: isW },
      { key: 'rng', label: '開口周囲の範囲', unit: 'mm', def: 500, note: '開口から 500mm 以内かつ中間線まで', show: isW },
      { key: 'Avc', label: '（19.13）に加える柱主筋', unit: 'mm2', def: 0, show: isW },
      { key: 'Ahc', label: '（19.13）に加える梁主筋', unit: 'mm2', def: 0, show: isW }
    ],
    calc: function (v, K) { if (isB(v)) calcBeam(v, K); else calcWall(v, K); },
    excel: [{
      id: 'w136bfcef', label: '開口補強設計.xls（RC梁 56 行／RC壁 23 行）', sheet: 'RC梁',
      set: function (v) {
        if (isB(v)) {
          var tb = rc.bar(v.bt), wb = rc.bar(v.bw), d = v.D - v.dt;
          var Ad = (rc.bar(v.bd) || { a: 0 }).a * v.nd * v.md, Av = (rc.bar(v.bv) || { a: 0 }).a * v.nv * v.mv;
          return {
            A56: 'X', B56: v.Fc, C56: v.b, C57: v.D, D56: v.shape === '正方形孔' ? Math.SQRT2 * v.H : v.H, E56: v.mqd,
            F56: tb.a * v.nt / (v.b * d) * 100, G56: wb.a * v.nw / (v.b * v.sw) * 100, H56: 'H9', G49: (Ad + Av) / 100,
            Z56: v.D / 2 - v.dt, Y56: rc.FY[v.wgrade], AJ56: rc.FY[v.wgrade]
          };
        }
        var o = {
          "'RC壁'!G23": v.QD, "'RC壁'!H23": v.h, "'RC壁'!I23": v.l, "'RC壁'!J23": v.h0, "'RC壁'!K23": v.l0,
          "'RC壁'!M23": v.wnd, "'RC壁'!N23": v.wbd, "'RC壁'!M24": v.wnv, "'RC壁'!N24": v.wbv, "'RC壁'!M25": v.wnh, "'RC壁'!N25": v.wbh,
          "'RC壁 (保有)'!G23": v.wQU
        };
        return o;
      },
      get: [
        { key: 'tc', cell: 'AC56', label: '梁：有孔梁 コンクリート項 τc', unit: 'N/mm2' },
        { key: 'tsu0', cell: 'AL56', label: '梁：無孔梁 τsu', unit: 'N/mm2' },
        { key: 'ts0', cell: 'AD56', label: '梁：有孔梁 τs0', unit: 'N/mm2' },
        { key: 'Td', cell: "'RC壁'!P23", label: '壁：付加斜張力 Td', unit: 'kN' },
        { key: 'Tv', cell: "'RC壁'!P24", label: '壁：縦筋の縁張力 Tv', unit: 'kN' },
        { key: 'Th', cell: "'RC壁'!P25", label: '壁：横筋の縁張力 Th', unit: 'kN' },
        { key: 'Tda', cell: "'RC壁'!O23", label: '壁：付加斜張力の耐力', unit: 'kN' }
      ],
      note: '梁：エクセルは STP・縦筋にも (sinθ+cosθ) を掛け、c 内のあばら筋を連続量で数える（τs0 が大きい）。壁：エクセルは 2010 年版の縁張力式で、(19.13) の Av・Ah に壁筋を入れない。保有はエクセル「RC壁 (保有)」シート'
    }]
  });
})();
