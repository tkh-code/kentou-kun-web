/* S-7 はね出し梁（大梁に剛接合した片持ち小梁）
 * 片持ち小梁の根元を「完全固定」とみなすと、先端のたわみを小さく見積もりやすい。実際の根元は次のどれかで回転する。
 *   1. 完全固定（理想）            θ = 0
 *   2. 背後の梁と連続（大梁を通して内側の小梁につなぐ）  θ = Mc·Lb/(3EI) − wb·Lb³/(24EI)（遠端ピン）
 *                                                   θ = Mc·Lb/(4EI) − wb·Lb³/(48EI)（遠端固定）
 *   3. 大梁のねじり剛性だけで支持    θ = Mc / kθ、kθ = G·J·(1/a + 1/b)（大梁の両端でねじりを拘束、反りねじりは無視）
 * 先端のたわみ δ = δ0（根元固定の片持ち） + θ·Lc + 支点（大梁）の沈下量。
 * 断面検定は S規準 2005（5.7〜5.9 の横座屈、片持ちは曲げを直線として M2 = M1(1 − lb/Lc)、s_sbeam と同じ）。
 * 未対応：大梁の反りねじり（安全側に無視）、小梁の断面変化、斜め荷重、合成梁。
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var G = 79000; // N/mm2
  var SUP = [{ v: 'fix', l: '完全固定とみなす（理想）' }, { v: 'cont', l: '背後の梁と連続（大梁を通して内側の梁につなぐ）' }, { v: 'tors', l: '大梁のねじり剛性だけで支持' }];
  var isC = function (v) { return v.sup === 'cont'; }, isT = function (v) { return v.sup === 'tors'; };

  CHART.register({
    id: 's_overhang', group: 'S', no: 'S-7', title: 'はね出し梁（大梁に剛接合）',
    ref: 'S規準 2005（5.7〜5.9・6.1）、弾性たわみの重ね合わせ（根元の回転を考慮）',
    figure: function (v, K) {
      var F = CHART.fig, s = '', W = 480, y = 70, xs = v.sup === 'cont' ? 190 : 70, Lpx = 200, xt = xs + Lpx, xb = 30;
      // 片持ち部の荷重
      if (v.wc) { for (var i = 0; i <= 8; i++) { var xx = xs + Lpx * i / 8; s += F.L(xx, y - 28, xx, y - 4, { w: 1 }) + F.P('M' + (xx - 3) + ' ' + (y - 10) + 'L' + xx + ' ' + (y - 3) + 'L' + (xx + 3) + ' ' + (y - 10) + 'Z', { fill: '#1f2a33', w: 0.5 }); } s += F.L(xs, y - 28, xt, y - 28, { w: 1 }) + F.T(xs + Lpx / 2, y - 33, 'wc = ' + v.wc + ' kN/m'); }
      if (v.P) s += F.L(xt, y - 52, xt, y - 4, { w: 2 }) + F.P('M' + (xt - 5) + ' ' + (y - 12) + 'L' + xt + ' ' + (y - 3) + 'L' + (xt + 5) + ' ' + (y - 12) + 'Z', { fill: '#1f2a33' }) + F.T(xt - 6, y - 46, 'P = ' + v.P + ' kN', { a: 'end' });
      // 梁
      var x0 = v.sup === 'cont' ? xb : xs;
      s += F.R(x0, y - 3, xt - x0, 6, { fill: '#e9edf1' });
      // 大梁（断面を〇印で）
      s += F.R(xs - 7, y - 3, 14, 26, { fill: '#cfd6dc' }) + F.T(xs, y + 36, '大梁', { size: 10 });
      if (v.sup === 'fix') { var h = ''; for (var j = -22; j < 22; j += 6) h += F.L(xs - 7, y + j, xs - 13, y + j + 6, { w: 0.8 }); s += F.L(xs - 7, y - 22, xs - 7, y + 22, { w: 2 }) + h; }
      if (v.sup === 'tors') s += F.P('M' + (xs - 16) + ' ' + (y + 14) + 'A 16 16 0 1 1 ' + (xs + 6) + ' ' + (y + 20), { w: 1 }) + F.T(xs - 18, y + 52, 'ねじりで回転 kθ', { size: 10, a: 'start' });
      if (v.sup === 'cont') {
        if (v.wb) { for (var k = 0; k <= 6; k++) { var xb2 = xb + (xs - xb) * k / 6; s += F.L(xb2, y - 22, xb2, y - 4, { w: 0.8 }); } s += F.L(xb, y - 22, xs, y - 22, { w: 0.8 }) + F.T((xb + xs) / 2, y - 27, 'wb = ' + v.wb + ' kN/m', { size: 10 }); }
        s += v.far === 'fix' ? F.L(xb, y - 18, xb, y + 18, { w: 2 }) : F.P('M' + xb + ' ' + (y + 3) + 'L' + (xb - 7) + ' ' + (y + 15) + 'H' + (xb + 7) + 'Z', { fill: '#fff' });
        s += F.dimH(xb, xs, y + 66, 'Lb = ' + v.Lb + ' m');
      }
      s += F.dimH(xs, xt, y + 66, 'Lc = ' + v.Lc + ' m');
      // たわみ形（破線）：固定とみなした形と実際の形
      var out = K && K.outs, d0 = out && out.d0 ? out.d0.value : null, d = out && out.delta ? out.delta.value : null;
      if (d0 != null && d != null && d > 0) {
        var kk = 26 / Math.max(d, 1e-9), th = out.th ? out.th.value * 1e-3 : 0;
        var path = function (dd, rot) { var p = 'M' + xs + ' ' + y; for (var q = 1; q <= 20; q++) { var t = q / 20, yy = (dd - rot) * (3 * t * t - t * t * t) / 2 + rot * t; p += 'L' + (xs + Lpx * t).toFixed(1) + ' ' + (y + yy * kk).toFixed(1); } return p; };
        s += F.P(path(d0, 0), { c: '#8a96a0', w: 1 }).replace('/>', ' stroke-dasharray="4 3"/>');
        s += F.P(path(d, th * v.Lc * 1000), { c: '#3b6fd8', w: 1.4 });
        s += F.T(xt + 6, y + d0 * kk + 4, '固定 ' + CHART.fmt(d0) + ' mm', { a: 'start', size: 10, c: '#5d6b77' });
        s += F.T(xt + 6, y + d * kk + 4, '実状 ' + CHART.fmt(d) + ' mm', { a: 'start', size: 10, c: '#2a55b0' });
      }
      return [{ title: '架構と先端のたわみ（' + SUP.filter(function (o) { return o.v === v.sup; })[0].l + '）', svg: F.svg(W, y + 80, s) }, F.steelSec(v.sec, '小梁の断面'), isT(v) ? F.steelSec(v.gsec, '大梁の断面') : null];
    },
    inputs: [
      { h: '片持ち部（小梁）' },
      { key: 'Lc', label: '片持ちの出', sym: 'Lc', unit: 'm', def: 1.8 },
      { key: 'sec', label: '小梁の断面', type: 'sec', kinds: ['H'], def: 'H-250x125x6x9' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SN400B' },
      { key: 'wc', label: '片持ち部の等分布荷重', sym: 'wc', unit: 'kN/m', def: 6.0 },
      { key: 'P', label: '先端の集中荷重（手すり・壁など）', sym: 'P', unit: 'kN', def: 3.0 },
      { key: 'Kv', label: '鉛直震度（短期の検定、0 で省略）', sym: 'Kv', def: 0 },
      { h: '根元の支持' },
      { key: 'sup', label: '根元の支持', type: 'sel', options: SUP, def: 'cont' },
      { key: 'Lb', label: '背後の梁の長さ', sym: 'Lb', unit: 'm', def: 3.6, show: isC },
      { key: 'wb', label: '背後の梁の等分布荷重', sym: 'wb', unit: 'kN/m', def: 6.0, show: isC, note: '小さいほど根元が回りやすい（安全側は小さめ）' },
      { key: 'far', label: '背後の梁の遠端', type: 'sel', options: [{ v: 'pin', l: 'ピン（大梁に普通の小梁接合）' }, { v: 'fix', l: '固定' }], def: 'pin', show: isC },
      { key: 'gsec', label: '大梁の断面', type: 'sec', kinds: ['H', 'BOX'], def: 'H-500x200x10x16', show: isT },
      { key: 'Lg', label: '大梁のスパン', sym: 'Lg', unit: 'm', def: 7.2, show: isT },
      { key: 'a', label: '大梁の端から取付位置まで', sym: 'a', unit: 'm', def: 3.6, show: isT },
      { key: 'ds', label: '支点（大梁）のたわみ', sym: 'δs', unit: 'mm', def: 0, note: '大梁のその位置のたわみ。先端のたわみに足す' },
      { h: '許容曲げ・たわみ' },
      { key: 'lb', label: '圧縮フランジの支点間距離（下フランジ）', sym: 'lb', unit: 'm', def: 1.8, note: '片持ちは下フランジが圧縮。先端までの長さが目安' },
      { key: 'tipfree', label: '先端の横移動', type: 'sel', options: [{ v: '1', l: '拘束なし（C = 1）' }, { v: '0', l: '先端を横に拘束（C を曲げ分布から）' }], def: '1' },
      { key: 'dlim', label: 'たわみの制限 δ/Lc ≦ 1/', def: 250 },
      { key: 'dmax', label: 'たわみの上限（0 で無し）', unit: 'mm', def: 0 }
    ],
    calc: function (v, K) {
      var Lc = v.Lc, Lcm = Lc * 1000;
      if (!(Lc > 0)) K.stop('片持ちの出 Lc が未入力');
      K.h('小梁の断面');
      var o = C.section(K, v.sec, v.mat, ['H']), sec = o.sec, Fy = o.F, EI = S.E * sec.Ix;

      K.h('片持ち部の応力（長期）');
      var Mc = K.v('根元の曲げモーメント', 'Mc', v.wc * Lc * Lc / 2 + v.P * Lc, 'kN·m', 'wc·Lc²/2 + P·Lc', f(v.wc) + '×' + f(Lc) + '²/2 + ' + f(v.P) + '×' + f(Lc), 'Mc');
      var Qc = K.v('根元のせん断力', 'Qc', v.wc * Lc + v.P, 'kN', 'wc·Lc + P', f(v.wc) + '×' + f(Lc) + ' + ' + f(v.P), 'Qc');

      K.h('根元の回転');
      var th = 0, Mb = null;
      if (v.sup === 'fix') {
        K.note('根元を完全固定とみなす（θ = 0）。実際は大梁のねじれ・背後の梁の変形で回る');
      } else if (v.sup === 'cont') {
        var Lb = v.Lb, Lbm = Lb * 1000;
        if (!(Lb > 0)) K.stop('背後の梁の長さ Lb が未入力');
        if (v.far === 'fix') {
          th = 1e-3 * K.v('根元の回転角', 'θ', 1e3 * ((Mc * 1e6 * Lbm / (4 * EI)) - v.wb * Math.pow(Lbm, 3) / (48 * EI)), '×10⁻³ rad', 'Mc·Lb/(4EI) − wb·Lb³/(48EI)', '遠端固定', 'th');
          Mb = K.v('背後の梁 遠端の曲げ（上端引張を正）', 'MA', v.wb * Lb * Lb / 8 - Mc / 2, 'kN·m', 'wb·Lb²/8 − Mc/2', f(v.wb) + '×' + f(Lb) + '²/8 − ' + f(Mc) + '/2');
          var RA2 = K.v('背後の梁 遠端の反力（上向きを正）', 'RA', v.wb * Lb / 2 - (Mc - Mb) / Lb, 'kN', 'wb·Lb/2 − (Mc − MA)/Lb', '', 'RA');
          if (RA2 < 0) K.warn('背後の梁の遠端が浮き上がる（引張）。遠端の接合に引張がかかる');
        } else {
          th = 1e-3 * K.v('根元の回転角', 'θ', 1e3 * ((Mc * 1e6 * Lbm / (3 * EI)) - v.wb * Math.pow(Lbm, 3) / (24 * EI)), '×10⁻³ rad', 'Mc·Lb/(3EI) − wb·Lb³/(24EI)', '遠端ピン', 'th');
          var RA = K.v('背後の梁 遠端の反力（上向きを正）', 'RA', v.wb * Lb / 2 - Mc / Lb, 'kN', 'wb·Lb/2 − Mc/Lb', f(v.wb) + '×' + f(Lb) + '/2 − ' + f(Mc) + '/' + f(Lb), 'RA');
          if (RA < 0) K.warn('背後の梁の遠端が浮き上がる（引張）。遠端の小梁接合に引張がかかる');
          var Mpos = RA > 0 ? RA * RA / (2 * v.wb || 1) : 0;
          if (RA > 0 && v.wb > 0) K.v('背後の梁の正曲げの最大', 'Mb+', Mpos, 'kN·m', 'RA²/(2wb)', '', 'Mbp');
        }
        if (th < 0) { K.note('背後の荷重が勝って根元は上向きに回る（θ < 0）。先端のたわみは固定より小さい'); }
      } else {
        var gs = S.get(v.gsec);
        if (!gs) K.stop('大梁の断面「' + v.gsec + '」を読めない');
        var a = v.a, b = v.Lg - v.a;
        if (!(a > 0 && b > 0)) K.stop('取付位置 a は 0 < a < Lg にする');
        K.txt('大梁', gs.name);
        K.v('大梁のサンブナンねじり定数', 'J', gs.J / 1e4, 'cm4', '', '', 'Jg');
        var kth = K.v('根元の回転ばね', 'kθ', G * gs.J * (1 / (a * 1000) + 1 / (b * 1000)) / 1e6, 'kN·m/rad', 'G·J·(1/a + 1/b)', 'G=' + G + ', a=' + f(a) + ', b=' + f(b), 'kth');
        K.note('大梁の両端（柱）でねじりを拘束、反りねじりは無視（たわみは大きめに出る）');
        th = 1e-3 * K.v('根元の回転角', 'θ', 1e3 * Mc / kth, '×10⁻³ rad', 'Mc/kθ', f(Mc) + '/' + f(kth), 'th');
        var T1 = K.v('大梁のねじりモーメント（大きい側）', 'T', Mc * Math.max(a, b) / v.Lg, 'kN·m', 'Mc·max(a,b)/Lg', '', 'T');
        var tmax = gs.kind === 'H' ? Math.max(gs.tf, gs.tw) : gs.t;
        var tauT = K.v('大梁のねじりせん断応力度', 'τT', gs.kind === 'BOX' ? T1 * 1e6 / (2 * (gs.H - gs.t) * (gs.B - gs.t) * gs.t) : T1 * 1e6 * tmax / gs.J, 'N/mm2', gs.kind === 'BOX' ? 'T/(2·Am·t)' : 'T·tmax/J', '', 'tauT');
        var fsG = S.F(v.mat, tmax) / (1.5 * Math.sqrt(3));
        K.check('大梁 ねじりせん断', tauT, fsG, 'N/mm2', { key: 'rT', sym: 'τT/fs' });
      }

      K.h('許容応力度（長期）');
      var r = null, Cc = 1;
      if (v.tipfree === '1') K.note('先端が横に拘束されていないので C = 1');
      else { r = -(1 - Math.min(v.lb / Lc, 1)); Cc = Math.min(1.75 + 1.05 * r + 0.3 * r * r, 2.3); K.note('曲げを直線と仮定し M2 = M1(1 − lb/Lc)'); }
      var fb = C.fb(K, { sec: sec, F: Fy, kk: 1, lt: true, lb: v.lb * 1000, C: Cc, r: r });
      var fs = C.fs(K, Fy, 1);

      K.h('断面検定（長期）');
      var sb = K.v('曲げ応力度', 'σb', Mc * 1e6 / sec.Zx, 'N/mm2', 'Mc/Zx', f(Mc) + '×10⁶/' + f(sec.Zx));
      K.check('根元 曲げ', sb, fb, 'N/mm2', { key: 'rM', sym: 'σb/fb' });
      var tau = K.v('せん断応力度', 'τ', Qc * 1000 / sec.Aw, 'N/mm2', 'Qc/Aw', f(Qc) + '×10³/' + f(sec.Aw));
      K.check('根元 せん断', tau, fs, 'N/mm2', { key: 'rS', sym: 'τ/fs' });
      if (v.sup === 'cont' && v.far === 'fix' && Mb != null && Mb > 0) {
        K.check('背後の梁 遠端 曲げ', Mb * 1e6 / sec.Zx, fb, 'N/mm2', { sym: 'σb/fb' });
      }
      if (v.Kv > 0) {
        K.h('断面検定（短期：鉛直震度 Kv = ' + v.Kv + '）');
        var sbS = K.v('曲げ応力度', 'σb', (1 + v.Kv) * Mc * 1e6 / sec.Zx, 'N/mm2', '(1+Kv)·Mc/Zx');
        K.check('根元 曲げ（短期）', sbS, 1.5 * fb, 'N/mm2', { sym: 'σb/1.5fb' });
        K.check('根元 せん断（短期）', (1 + v.Kv) * tau, 1.5 * fs, 'N/mm2', { sym: 'τ/1.5fs' });
      }

      K.h('先端のたわみ');
      var d0 = K.v('根元固定とみなした先端のたわみ', 'δ0', v.wc * Math.pow(Lcm, 4) / (8 * EI) + v.P * 1000 * Math.pow(Lcm, 3) / (3 * EI), 'mm', 'wc·Lc⁴/(8EI) + P·Lc³/(3EI)', 'E=' + S.E + ', I=' + f(sec.Ix / 1e4) + 'cm4', 'd0');
      var dth = K.v('根元の回転による分', 'θ·Lc', th * Lcm, 'mm', 'θ·Lc', f(th * 1e3) + '×10⁻³×' + f(Lcm), 'dth');
      var d = K.v('先端のたわみ', 'δ', d0 + dth + v.ds, 'mm', 'δ0 + θ·Lc + δs', f(d0) + ' + ' + f(dth) + ' + ' + f(v.ds), 'delta');
      if (d0 > 0) K.v('固定とみなした値との比', 'δ/δ0', d / d0, '', '', '', 'dr');
      if (v.dlim > 0) K.check('たわみ', d / Lcm, 1 / v.dlim, '', { key: 'rD', sym: 'δ/Lc' });
      if (v.dmax > 0) K.check('たわみの上限', d, v.dmax, 'mm', { sym: 'δ' });
    }
  });
})();
