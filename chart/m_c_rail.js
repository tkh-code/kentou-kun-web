/* 共通-9 手すりの検討（鋼製の支柱と笠木）
 * 笠木の高さに水平荷重 w（N/m）がかかるとして、
 *   笠木：支柱間の連続梁（M = w·p²/10）または単純梁（M = w·p²/8）、たわみ δ = k·w·p⁴/(EI)
 *   支柱：根元固定の片持ち（M = w·p·h、Q = w·p）、頂部のたわみ δ = w·p·h³/(3EI)
 *   取付ボルト（任意）：引張 T = M/(j·nt)、せん断 = Q/n。1 本の許容値は入力（あと施工アンカー等は製品の値）
 * 荷重の大きさは用途に応じて設計者が入れる。
 * 未対応：ガラス・パネルの検討、支柱の座屈（軸力なし）、アルミ材。
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var YN = ['しない', 'する'];
  CHART.register({
    id: 'c_rail', group: '共通', no: '共通-9', title: '手すりの検討',
    ref: 'S規準 2005（許容応力度）、片持ち・連続梁の弾性解',
    figure: function (v) {
      var F = CHART.fig, s = '', y0 = 30, yb = 160, x0 = 60, pw = 90, n = 3;
      for (var i = 0; i <= n; i++) { var x = x0 + i * pw; s += F.R(x - 3, y0, 6, yb - y0, { fill: '#e9edf1' }); s += F.L(x - 10, yb, x + 10, yb, { w: 2 }); }
      s += F.R(x0 - 6, y0 - 6, pw * n + 12, 7, { fill: '#cfd6dc' });
      s += F.dimH(x0, x0 + pw, yb + 20, 'p = ' + v.p) + F.dimV(x0 + pw * n + 26, y0 - 3, yb, 'h = ' + v.h);
      s += F.T(x0 + pw * n + 32, y0 + 4, '笠木 ' + v.rsec, { a: 'start', size: 10.5 }) + F.T(x0 + pw * n + 32, y0 + 60, '支柱 ' + v.psec, { a: 'start', size: 10.5 });
      // 横から見た図：支柱の頂部に水平荷重、根元固定
      var t = '', xs = 70, ys = 30;
      t += F.R(xs - 3, ys, 6, yb - ys, { fill: '#e9edf1' }) + F.C(xs, ys - 4, 6, { fill: '#cfd6dc' });
      var hs = ''; for (var k = -24; k < 24; k += 6) hs += F.L(xs + k, yb, xs + k - 6, yb + 6, { w: 0.8 });
      t += F.L(xs - 26, yb, xs + 26, yb, { w: 2 }) + hs;
      t += F.L(xs - 56, ys - 4, xs - 12, ys - 4, { w: 2 }) + F.P('M' + (xs - 20) + ' ' + (ys - 9) + 'L' + (xs - 11) + ' ' + (ys - 4) + 'L' + (xs - 20) + ' ' + (ys + 1) + 'Z', { fill: '#1f2a33' });
      t += F.T(xs - 58, ys - 12, 'w·p = ' + CHART.fmt(v.w * v.p / 1e6) + ' kN', { a: 'start', size: 10.5 });
      t += F.dimV(xs + 30, ys - 4, yb, 'h = ' + v.h) + F.T(xs + 40, yb - 6, 'M = w·p·h', { a: 'start', size: 10.5 });
      return [{ title: '手すりの立面', svg: F.svg(x0 + pw * n + 150, yb + 32, s) }, { title: '横から見た図（荷重は笠木の高さで水平 w = ' + v.w + ' N/m）', svg: F.svg(170, yb + 14, t) }, F.steelSec(v.psec, '支柱の断面'), F.steelSec(v.rsec, '笠木の断面')];
    },
    inputs: [
      { h: '荷重・寸法' },
      { key: 'w', label: '笠木にかかる水平荷重', sym: 'w', unit: 'N/m', def: 1470, note: '用途に応じて設計者が決める' },
      { key: 'term', label: '荷重種別', type: 'sel', options: ['短期', '長期'], def: '短期' },
      { key: 'h', label: '手すりの高さ（支柱の根元から笠木まで）', sym: 'h', unit: 'mm', def: 1100 },
      { key: 'p', label: '支柱の間隔', sym: 'p', unit: 'mm', def: 1200 },
      { h: '部材' },
      { key: 'psec', label: '支柱の断面', type: 'sec', kinds: ['BOX', 'PIPE', 'H', 'CH', 'LC'], def: '□-60x60x3.2' },
      { key: 'rsec', label: '笠木の断面', type: 'sec', kinds: ['BOX', 'PIPE', 'H', 'CH', 'LC'], def: '○-48.6x2.3' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'STKR400' },
      { key: 'cont', label: '笠木の支持', type: 'sel', options: [{ v: '1', l: '連続（3 スパン以上）' }, { v: '0', l: '単純梁' }], def: '1' },
      { h: '取付ボルト（任意）' },
      { key: 'bolt', label: '取付ボルトを検討する', type: 'sel', options: YN, def: 'しない' },
      { key: 'n', label: 'ボルトの本数（1 支柱あたり）', unit: '本', def: 4, show: function (v) { return v.bolt === 'する'; } },
      { key: 'nt', label: '引張側の本数', unit: '本', def: 2, show: function (v) { return v.bolt === 'する'; } },
      { key: 'j', label: '引張ボルトと圧縮縁の距離', sym: 'j', unit: 'mm', def: 100, show: function (v) { return v.bolt === 'する'; } },
      { key: 'Ta', label: 'ボルト 1 本の許容引張力', sym: 'Ta', unit: 'kN', def: 10, show: function (v) { return v.bolt === 'する'; }, note: '荷重種別に合う値（製品の資料など）' },
      { key: 'Qa', label: 'ボルト 1 本の許容せん断力', sym: 'Qa', unit: 'kN', def: 7, show: function (v) { return v.bolt === 'する'; } },
      { h: 'たわみ（任意）' },
      { key: 'dlim', label: '支柱頂部のたわみの上限（0 で無し）', unit: 'mm', def: 0 }
    ],
    calc: function (v, K) {
      if (!(v.h > 0 && v.p > 0)) K.stop('高さ h と支柱の間隔 p を入れる');
      var kk = C.k(v.term), w = v.w / 1000; // N/mm
      K.h('支柱の断面');
      var po = C.section(K, v.psec, v.mat, ['BOX', 'PIPE', 'H', 'CH', 'LC']), ps = po.sec;
      K.h('支柱（根元固定の片持ち）');
      var P = K.v('支柱 1 本が受ける水平力', 'Q', w * v.p / 1000, 'kN', 'w·p', f(v.w) + '×' + f(v.p) + '/10⁶', 'Q');
      var M = K.v('根元の曲げモーメント', 'M', P * v.h / 1000, 'kN·m', 'Q·h', f(P) + '×' + f(v.h) + '/1000', 'M');
      var fbP = C.fb(K, { sec: ps, F: po.F, kk: kk, lt: false });
      K.check('支柱 曲げ', M * 1e6 / ps.Zx, fbP, 'N/mm2', { key: 'rP', sym: 'σb/fb' });
      var dP = K.v('支柱頂部のたわみ', 'δ', P * 1000 * Math.pow(v.h, 3) / (3 * S.E * ps.Ix), 'mm', 'Q·h³/(3EI)', '', 'dP');
      if (v.dlim > 0) K.check('支柱頂部のたわみ', dP, v.dlim, 'mm', { sym: 'δ' });
      K.h('笠木の断面');
      var ro = C.section(K, v.rsec, v.mat, ['BOX', 'PIPE', 'H', 'CH', 'LC']), rs = ro.sec;
      K.h('笠木（支柱間の梁）');
      var c = v.cont === '1';
      var Mr = K.v('笠木の曲げモーメント', 'Mr', w * v.p * v.p / (c ? 10 : 8) / 1e6, 'kN·m', c ? 'w·p²/10' : 'w·p²/8', f(w) + '×' + f(v.p) + '²/' + (c ? 10 : 8) + '/10⁶', 'Mr');
      var fbR = C.fb(K, { sec: rs, F: ro.F, kk: kk, lt: false });
      K.check('笠木 曲げ', Mr * 1e6 / rs.Zx, fbR, 'N/mm2', { key: 'rR', sym: 'σb/fb' });
      K.v('笠木のたわみ', 'δr', (c ? 1 / 145 : 5 / 384) * w * Math.pow(v.p, 4) / (S.E * rs.Ix), 'mm', c ? 'w·p⁴/(145EI)（連続梁の端スパン）' : '5w·p⁴/(384EI)', '', 'dR');
      if (v.bolt === 'する') {
        K.h('取付ボルト');
        if (!(v.nt > 0 && v.n > 0 && v.j > 0)) K.stop('ボルトの本数と距離 j を入れる');
        var T = K.v('引張ボルト 1 本の引張力', 'T', M * 1000 / (v.j * v.nt), 'kN', 'M/(j·nt)', f(M) + '×1000/(' + f(v.j) + '×' + f(v.nt) + ')');
        var Qb = K.v('ボルト 1 本のせん断力', 'q', P / v.n, 'kN', 'Q/n', f(P) + '/' + f(v.n));
        K.check('ボルト 引張', T, v.Ta, 'kN', { sym: 'T/Ta' });
        K.check('ボルト せん断', Qb, v.Qa, 'kN', { sym: 'q/Qa' });
        K.check('ボルト 引張＋せん断', Math.pow(T / v.Ta, 2) + Math.pow(Qb / v.Qa, 2), 1, '', { sym: '(T/Ta)²+(q/Qa)²' });
      }
    }
  });
})();
