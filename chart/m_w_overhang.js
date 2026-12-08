/* 木-7 木造のはね出し梁（バルコニー等、引き込み梁と連続）
 * 根元（胴差・外壁線の支点）で連続し、引き込み側の端部はピン（金物で押さえる）とする。
 *   根元の曲げ Mc = wc·Lc²/2 + P·Lc、引き込み端の反力 RA = wb·Lb/2 − Mc/Lb（負なら引抜き → 金物）
 *   根元の回転 θ = Mc·Lb/(3EI) − wb·Lb³/(24EI)（たわみ用荷重で計算）
 *   先端のたわみ δ = 変形増大係数 × (δ0 + θ·Lc)、δ0 = wc·Lc⁴/(8EI) + P·Lc³/(3EI)。片持ちは 2Lc と比べる（木梁の設計と同じ）
 * 未対応：根元の欠損（仕口）は低減係数で入れる、引き込み梁の断面変化、横座屈。
 */
(function () {
  'use strict';
  var W = CHART.wood, f = CHART.f;
  CHART.register({
    id: 'w_overhang', group: '木造', no: '木-7', title: '木造のはね出し梁',
    ref: '木質構造設計規準 2006、平12建告1452・1459、弾性たわみの重ね合わせ（根元の回転を考慮）',
    figure: function (v, K) {
      var F = CHART.fig, s = '', y = 70, xb = 30, xs = 210, Lpx = 190, xt = xs + Lpx;
      for (var i = 0; i <= 8; i++) { var xx = xs + Lpx * i / 8; s += F.L(xx, y - 28, xx, y - 6, { w: 1 }) + F.P('M' + (xx - 3) + ' ' + (y - 12) + 'L' + xx + ' ' + (y - 5) + 'L' + (xx + 3) + ' ' + (y - 12) + 'Z', { fill: '#1f2a33', w: 0.5 }); }
      s += F.L(xs, y - 28, xt, y - 28, { w: 1 }) + F.T(xs + Lpx / 2, y - 33, 'wc = ' + v.wc + ' kN/m');
      for (var k = 0; k <= 6; k++) { var x2 = xb + (xs - xb) * k / 6; s += F.L(x2, y - 22, x2, y - 6, { w: 0.8 }); }
      s += F.L(xb, y - 22, xs, y - 22, { w: 0.8 }) + F.T((xb + xs) / 2, y - 27, 'wb = ' + v.wb + ' kN/m', { size: 10 });
      if (v.P) s += F.L(xt, y - 52, xt, y - 6, { w: 2 }) + F.P('M' + (xt - 5) + ' ' + (y - 14) + 'L' + xt + ' ' + (y - 5) + 'L' + (xt + 5) + ' ' + (y - 14) + 'Z', { fill: '#1f2a33' }) + F.T(xt - 6, y - 46, 'P = ' + v.P + ' kN', { a: 'end' });
      s += F.R(xb, y - 5, xt - xb, 10, { fill: '#e8d9c0' });
      s += F.P('M' + xs + ' ' + (y + 5) + 'L' + (xs - 7) + ' ' + (y + 17) + 'H' + (xs + 7) + 'Z', { fill: '#fff' }) + F.T(xs, y + 30, '外壁線', { size: 10 });
      s += F.P('M' + xb + ' ' + (y + 5) + 'L' + (xb - 7) + ' ' + (y + 17) + 'H' + (xb + 7) + 'Z', { fill: '#fff' }) + F.T(xb + 4, y + 30, '金物で押さえ', { size: 10, a: 'start' });
      var o = K && K.outs;
      if (o && o.RA && o.RA.value < 0) s += F.L(xb, y + 36, xb, y + 56, { w: 2 }) + F.P('M' + (xb - 5) + ' ' + (y + 44) + 'L' + xb + ' ' + (y + 35) + 'L' + (xb + 5) + ' ' + (y + 44) + 'Z', { fill: '#1f2a33' }) + F.T(xb + 8, y + 52, '引抜 ' + CHART.fmt(-o.RA.value) + ' kN', { a: 'start', size: 10 });
      s += F.dimH(xb, xs, y + 74, 'Lb = ' + v.Lb + ' m') + F.dimH(xs, xt, y + 74, 'Lc = ' + v.Lc + ' m');
      if (o && o.d0 && o.delta && o.delta.value > 0) {
        var d0 = o.d0.value * v.cr, d = o.delta.value, kk = 26 / Math.max(d, d0, 1e-9), th = (d / v.cr - o.d0.value) / (v.Lc * 1000) * v.cr;
        var path = function (dd, rot) { var p = 'M' + xs + ' ' + y; for (var q = 1; q <= 20; q++) { var t = q / 20, yy = (dd - rot) * (3 * t * t - t * t * t) / 2 + rot * t; p += 'L' + (xs + Lpx * t).toFixed(1) + ' ' + (y + yy * kk).toFixed(1); } return p; };
        s += F.P(path(d0, 0), { c: '#8a96a0', w: 1 }).replace('/>', ' stroke-dasharray="4 3"/>') + F.P(path(d, th * v.Lc * 1000), { c: '#3b6fd8', w: 1.4 });
        s += F.T(xt + 6, y + d0 * kk + 4, '固定 ' + CHART.fmt(d0) + ' mm', { a: 'start', size: 10, c: '#5d6b77' }) + F.T(xt + 6, y + d * kk + 4, '実状 ' + CHART.fmt(d) + ' mm', { a: 'start', size: 10, c: '#2a55b0' });
      }
      return [{ title: '架構と先端のたわみ（変形増大係数 ' + v.cr + ' 込み）', svg: F.svg(500, y + 86, s) }, F.woodSec(v.b, v.h, '', '断面')];
    },
    inputs: [
      { h: '形状' },
      { key: 'Lc', label: 'はね出しの長さ', sym: 'Lc', unit: 'm', def: 0.91 },
      { key: 'Lb', label: '引き込みの長さ', sym: 'Lb', unit: 'm', def: 1.82, note: '目安は出の 1.5〜2 倍以上' },
      { key: 'b', label: '幅', sym: 'b', unit: 'mm', def: 105 },
      { key: 'h', label: 'せい', sym: 'h', unit: 'mm', def: 240 },
      { h: '材料' }].concat(W.matInputs({ wsp: 'べいまつ' }), [
      { key: 'term', label: '荷重種別', type: 'sel', options: W.TERMS, def: '長期' },
      { h: '荷重（長期）' },
      { key: 'wc', label: 'はね出し部の等分布荷重', sym: 'wc', unit: 'kN/m', def: 2.0, note: '床荷重 × 負担幅' },
      { key: 'P', label: '先端の集中荷重（手すり壁など）', sym: 'P', unit: 'kN', def: 1.0 },
      { key: 'wb', label: '引き込み部の等分布荷重', sym: 'wb', unit: 'kN/m', def: 1.0, note: '小さいほど根元が回りやすく、端部が浮きやすい' },
      { key: 'kd', label: 'たわみ用荷重の比（応力用に対する）', def: 0.7, note: '積載荷重の違いなど。1 で応力用と同じ' },
      { h: '低減・たわみ' },
      { key: 'kZ', label: '根元の断面係数の低減（仕口・欠損）', def: 1.0 },
      { key: 'kb', label: 'Fb の係数（並列材 1.25・寸法調整）', def: 1.0 },
      { key: 'cr', label: '変形増大係数', def: 2 },
      { key: 'dlim', label: 'たわみの制限 δ/(2Lc) ≦ 1/', def: 250 },
      { key: 'dmax', label: 'たわみの上限（0 で無し）', unit: 'mm', def: 0 }
    ]),
    calc: function (v, K) {
      var Lc = v.Lc, Lb = v.Lb, Lcm = Lc * 1000, Lbm = Lb * 1000;
      if (!(Lc > 0 && Lb > 0 && v.b > 0 && v.h > 0)) K.stop('長さ・幅・せいを入れてください');
      K.h('材料');
      var m = W.mat(v, K); W.showMat(K, m);
      K.h('断面');
      var s = W.rect(v.b, v.h), Ze = K.v('根元の有効断面係数', 'Ze', v.kZ * s.Zx, 'mm3', '低減×b·h²/6', '', 'Ze');
      var EI = m.E * s.Ix;
      K.v('断面二次モーメント', 'I', s.Ix, 'mm4', 'b·h³/12');
      if (Lb < 1.5 * Lc) K.warn('引き込みが出の 1.5 倍より短い（' + f(Lb) + ' m ＜ 1.5×' + f(Lc) + ' m）');

      K.h('応力');
      var Mc = K.v('根元の曲げモーメント', 'Mc', v.wc * Lc * Lc / 2 + v.P * Lc, 'kN·m', 'wc·Lc²/2 + P·Lc', f(v.wc) + '×' + f(Lc) + '²/2 + ' + f(v.P) + '×' + f(Lc), 'Mc');
      var Qc = K.v('根元のせん断力（はね出し側）', 'Qc', v.wc * Lc + v.P, 'kN', 'wc·Lc + P', '', 'Qc');
      var RA = K.v('引き込み端の反力（上向きを正）', 'RA', v.wb * Lb / 2 - Mc / Lb, 'kN', 'wb·Lb/2 − Mc/Lb', f(v.wb) + '×' + f(Lb) + '/2 − ' + f(Mc) + '/' + f(Lb), 'RA');
      if (RA < 0) K.warn('引き込み端が浮き上がる。引抜力 ' + f(-RA) + ' kN を金物で押さえる');
      var Qd = K.v('せん断力の最大', 'Q', Math.max(Qc, v.wb * Lb / 2 + Mc / Lb, Math.abs(RA)), 'kN', 'max(Qc, wb·Lb/2 + Mc/Lb, |RA|)', '', 'Q');

      K.h('許容応力度（' + v.term + '）');
      var a = W.allow(K, m, v.term, ['fb', 'fs'], { kb: v.kb });
      K.h('断面検定');
      K.check('根元 曲げ', Mc * 1e6 / Ze, a.fb, 'N/mm2', { key: 'rM', sym: 'σb/fb' });
      K.check('せん断', 1.5 * Qd * 1000 / s.A, a.fs, 'N/mm2', { key: 'rS', sym: '1.5Q/A/fs' });

      K.h('先端のたわみ（告示1459）');
      var kd = v.kd > 0 ? v.kd : 1;
      var Mcd = Mc * kd, wcd = v.wc * kd, Pd = v.P * kd, wbd = v.wb * kd;
      var d0 = K.v('根元固定とみなしたたわみ（弾性）', 'δ0', wcd * Math.pow(Lcm, 4) / (8 * EI) + Pd * 1000 * Math.pow(Lcm, 3) / (3 * EI), 'mm', 'k·{wc·Lc⁴/(8EI) + P·Lc³/(3EI)}', 'k=' + f(kd) + ', E=' + f(m.E), 'd0');
      var th = (Mcd * 1e6 * Lbm / (3 * EI)) - wbd * Math.pow(Lbm, 3) / (24 * EI);
      K.v('根元の回転角（弾性）', 'θ', th * 1e3, '×10⁻³ rad', 'k·{Mc·Lb/(3EI) − wb·Lb³/(24EI)}', '', 'th');
      var d = K.v('先端のたわみ（変形増大係数込み）', 'δ', v.cr * (d0 + th * Lcm), 'mm', '変形増大係数 × (δ0 + θ·Lc)', f(v.cr) + '×(' + f(d0) + ' + ' + f(th * Lcm) + ')', 'delta');
      if (d0 > 0) K.v('固定とみなした値との比', 'δ/(cr·δ0)', d / (v.cr * d0), '', '', '', 'dr');
      if (v.dlim > 0) K.check('たわみ', d / (2 * Lcm), 1 / v.dlim, '', { key: 'rD', sym: 'δ/(2Lc)' });
      if (v.dmax > 0) K.check('たわみの上限', d, v.dmax, 'mm', { sym: 'δ' });
    }
  });
})();
