/* 木造 木-6 ホームコネクタ接合部の耐力（挿入鋼棒の引抜き＋木材の圧縮で曲げに抵抗する接合部、メーカー設計法）
 *   引抜き耐力（1 本）T = At·ft·R、At = π·dh·l、R = tanh ω/ω、ω = 0.016·l/√dh
 *   (1) 引張側の鋼棒が引き抜ける場合：k1 = S·b·Ew/l、中立軸 λ の 2 次式、Mu1 = Σ T·m(g−λ)²/(g1−λ) + k1·λ³/(3(g1−λ))
 *       木材の圧縮応力 σc = 2Cw/(b·λ) ≦ Fc のときこれを採る。超えるときは (2)
 *   (2) 圧縮側の木材が降伏する場合：k = T/S、Mu2 = Σ (k·l·Fc/(Ew·λ))·m(g−λ)² + b·Fc·λ²/3
 *   短期 SMh = 2/3·Mu、長期 LMh = 1.1/2·SMh、短期 SNh = 2/3·T·本数、長期 LNh = SNh/2
 *   せん断 SQh・LQh はメーカーの表（径・定着長さ）×本数
 *   回転剛性 k = SMh/θ、θ = atan(2S/3/(g1−λ))
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var R4 = ['1', '2', '3', '4'];
  // メーカー表：径 → [[定着長さ, 短期 SQh, 長期 LQh], ...]（1 本あたり kN）
  var QT = {
    10: [[35, 1.52, 0.84], [50, 1.91, 1.05]],
    18: [[50, 3.91, 2.15], [75, 5.78, 3.18], [100, 6.48, 3.56], [125, 7.33, 4.03], [150, 8.25, 4.54]],
    24: [[150, 12.24, 6.73], [200, 14.67, 8.07]]
  };

  C.register({
    id: 'w_connector', group: '木造', no: '木-6', title: 'ホームコネクタ接合部の耐力',
    ref: 'ホームコネクタ接合部の設計法（メーカー資料）',
    figure: function (v) {
      var G = CHART.fig, T = G.T, L = G.L, R = G.R, C = G.C, arr = function (x, n) { x = [].concat(x == null ? [] : x); var o = []; for (var i = 0; i < (n || 4); i++) o.push(+x[i] || 0); return o; };
      var g = arr(v.g), m = arr(v.m), q = arr(v.q), nq = arr(v.nq), b = +v.b > 0 ? +v.b : 120;
      var mx = Math.max.apply(null, g.concat(q).concat([50])), D = mx + 40, k = Math.min(210 / D, 1.2), h = D * k, x0 = 70, y0 = 30, w = 70, s = '', i;
      s += R(x0, y0, w, h, { fill: '#e8d9c0', w: 1.4 });
      s += T(x0 + w / 2, y0 - 8, '圧縮縁', { size: 10, c: '#5d6b77' });
      function rod(p, nn, lab) {
        if (!(p > 0 && nn > 0)) return '';
        var yy = y0 + p * k, t = L(x0 - 14, yy, x0 + w + 14, yy, { w: 2.2 }) + C(x0 - 14, yy, 3, { fill: '#1f2a33' }) + C(x0 + w + 14, yy, 3, { fill: '#1f2a33' });
        t += L(x0 + w + 24, y0, x0 + w + 24, yy, { w: 0.6, c: '#5d6b77' }) + T(x0 + w + 30, yy + 4, lab + ' ' + p + 'mm × ' + nn + '本', { a: 'start', size: 10.5 });
        return t;
      }
      for (i = 0; i < 4; i++) { s += rod(q[i], nq[i], '圧縮側'); s += rod(g[i], m[i], '引張側'); }
      s += G.dimH(x0, x0 + w, y0 + h + 22, 'b = ' + b + ' mm');
      s += T(x0 + w / 2, y0 + h + 40, 'コネクタ φ' + (v.d || '') + '、定着 ' + (v.l || '') + ' mm', { size: 10.5 });
      return [{ title: '木部材の断面とコネクタ位置（圧縮縁から）', svg: G.svg(x0 + w + 200, h + 76, s) }];
    },
    inputs: [{ h: 'コネクタ' },
      { key: 'd', label: '外径', sym: 'd', unit: 'mm', def: 18 },
      { key: 'dh', label: '先孔径（通常 d+3）', sym: 'dh', unit: 'mm', def: 21 },
      { key: 'l', label: '定着長さ', sym: 'l', unit: 'mm', def: 100 },
      { key: 'dir', label: '挿入方向', type: 'sel', options: ['繊維に平行', '繊維に直交'], def: '繊維に直交' },
      { key: 'S', label: '最外端の引抜け量', sym: 'S', unit: 'mm', def: 0.67 },
      { key: 'nsh', label: 'せん断筋の本数', unit: '本', def: 2 },
      { h: '部材・配置（圧縮縁からの距離）' },
      { key: 'b', label: '部材幅', sym: 'b', unit: 'mm', def: 120 },
      { key: 'g', label: '引張側コネクタの位置', sym: 'g', unit: 'mm', def: [160, 0, 0, 0], cols: R4 },
      { key: 'm', label: '引張側コネクタの本数', sym: 'm', unit: '本', def: [2, 0, 0, 0], cols: R4 },
      { key: 'q', label: '圧縮側コネクタの位置', sym: 'q', unit: 'mm', def: [50, 0, 0, 0], cols: R4 },
      { key: 'nq', label: '圧縮側コネクタの本数', sym: 'n', unit: '本', def: [2, 0, 0, 0], cols: R4 },
      { h: '木材' },
      { key: 'Ew', label: 'ヤング係数', sym: 'Ew', unit: 'N/mm2', def: 10500 },
      { key: 'ft', label: '付着の強度（Fs×3）', sym: 'ft', unit: 'N/mm2', def: 6.3 },
      { key: 'Fc', label: '圧縮の基準強度', sym: 'Fc', unit: 'N/mm2', def: 23.5 },
      { key: 'Fcv', label: 'めり込みの基準強度', sym: 'Fcv', unit: 'N/mm2', def: 7.8 },
      { h: '設計応力' },
      { key: 'M', label: '曲げモーメント', sym: 'M', unit: 'kN·m', def: [1.66, 0], cols: ['長期', '短期'] },
      { key: 'Q', label: 'せん断力', sym: 'Q', unit: 'kN', def: [0, 0], cols: ['長期', '短期'] },
      { key: 'N', label: '引張軸力', sym: 'N', unit: 'kN', def: [0, 0], cols: ['長期', '短期'] }
    ],
    calc: function (v, K) {
      var l = v.l, dh = v.dh, b = v.b, S = v.S, par = v.dir === '繊維に平行';
      if (!(v.d > 0 && dh > 0 && l > 0 && b > 0 && S > 0)) K.stop('径・先孔径・定着長さ・部材幅・引抜け量を入れてください');
      var tg = [], cp = [];
      for (var i = 0; i < 4; i++) {
        if (v.m[i] > 0) { if (!(v.g[i] > 0)) K.stop('引張側 ' + (i + 1) + ' の位置がありません'); tg.push([v.g[i], v.m[i]]); }
        if (v.nq[i] > 0) { if (!(v.q[i] >= 0)) K.stop('圧縮側 ' + (i + 1) + ' の位置がありません'); cp.push([v.q[i], v.nq[i]]); }
      }
      if (!tg.length) K.stop('引張側のコネクタがありません');
      var g1 = tg[0][0];
      tg.forEach(function (x) { if (x[0] > g1) K.stop('引張側 1 を最外端（圧縮縁から最も遠い）にしてください'); });
      var Sm = tg.reduce(function (a, x) { return a + x[1]; }, 0), Sn = cp.reduce(function (a, x) { return a + x[1]; }, 0);
      var Smg = tg.reduce(function (a, x) { return a + x[0] * x[1]; }, 0) + cp.reduce(function (a, x) { return a + x[0] * x[1]; }, 0);
      var nAll = Sm + Sn + v.nsh;

      K.h('コネクタ 1 本の引抜き耐力');
      var At = K.v('有効表面積', 'At', Math.PI * dh * l, 'mm2', 'π·dh·l', 'π×' + f(dh) + '×' + f(l), 'At');
      var om = K.v('', 'ω', 0.016 * l / Math.sqrt(dh), '', '0.016·l/√dh', '0.016×' + f(l) + '/√' + f(dh), 'om');
      var R = K.v('', 'R', Math.tanh(om) / om, '', 'tanh ω/ω', '', 'R');
      var T = K.v('引抜き耐力', 'T', At * v.ft * R, 'N', 'At·ft·R', f(At) + '×' + f(v.ft) + '×' + f(R), 'T');
      var Ew = K.v('ヤング係数', 'Ew', par ? v.Ew : v.Ew / 30, 'N/mm2', par ? '繊維に平行' : 'Ew/30（繊維に直交）', '', 'Ewe');
      var Fc = K.v('圧縮の強度', 'Fc', par ? v.Fc : v.Fcv, 'N/mm2', par ? 'Fc' : 'Fcv（繊維に直交）', '', 'Fce');

      K.h('(1) 引張側のコネクタが引き抜ける場合');
      var k1 = K.v('', 'k1', S * b * Ew / l, 'N/mm2', 'S·b·Ew/l', f(S) + '×' + f(b) + '×' + f(Ew) + '/' + f(l), 'k1');
      var A1 = T * (Sm + Sn);
      var lam1 = K.v('圧縮縁から中立軸まで', 'λ', (-A1 + Math.sqrt(A1 * A1 + 2 * k1 * T * Smg)) / k1, 'mm', '(−T·Σ + √((T·Σ)² + 2k1·T·Σ(n·g)))/k1', '', 'lam1');
      if (!(lam1 > 0 && lam1 < g1)) K.stop('中立軸が引張側コネクタの外にあります');
      var d1 = g1 - lam1, Mu1 = 0;
      tg.forEach(function (x, i) { Mu1 += K.v('引張側 ' + (i + 1) + ' の負担', 'M' + (i + 1), T * x[1] * Math.pow(x[0] - lam1, 2) / d1 / 1e6, 'kN·m', 'T·m(g−λ)²/(g1−λ)', '', ''); });
      cp.forEach(function (x, i) { Mu1 += K.v('圧縮側 ' + (i + 1) + ' の負担', 'C' + (i + 1), T * x[1] * Math.pow(lam1 - x[0], 2) / d1 / 1e6, 'kN·m', 'T·n(λ−q)²/(g1−λ)', '', ''); });
      var Cw = k1 * lam1 * lam1 / (2 * d1);
      Mu1 += K.v('圧縮側木材の負担', 'Mw', k1 * Math.pow(lam1, 3) / (3 * d1) / 1e6, 'kN·m', 'k1·λ³/(3(g1−λ))', '', '');
      K.v('基準モーメント', 'Mu1', Mu1, 'kN·m', 'Σ', '', 'Mu1');
      var scc = K.v('木材の圧縮応力度', 'σc', 2 * Cw / (b * lam1), 'N/mm2', '2Cw/(b·λ)、Cw = k1·λ²/(2(g1−λ))', '', 'scc');
      var useB = scc >= Fc;
      K.txt('木材の圧縮', 'σc = ' + f(scc) + (useB ? ' ≧ ' : ' < ') + 'Fc = ' + f(Fc) + (useB ? ' → (2) で求める' : ' → (1) で決まる'));

      var Mu = Mu1;
      if (useB) {
        K.h('(2) 圧縮側の木材が降伏する場合');
        var kl = K.v('', 'k·l', T / S * l, 'N/mm', 'T/S·l', '', 'kl');
        var A2 = kl * (Sm + Sn);
        var lam2 = K.v('圧縮縁から中立軸まで', 'λ', (-A2 + Math.sqrt(A2 * A2 + 2 * b * Ew * kl * Smg)) / (b * Ew), 'mm', '(−kl·Σ + √((kl·Σ)² + 2b·Ew·kl·Σ(n·g)))/(b·Ew)', '', 'lam2');
        var c2 = kl * Fc / (Ew * lam2), Mu2 = 0;
        tg.forEach(function (x, i) { Mu2 += K.v('引張側 ' + (i + 1) + ' の負担', 'M' + (i + 1), c2 * x[1] * Math.pow(x[0] - lam2, 2) / 1e6, 'kN·m', 'k·l·Fc/(Ew·λ)·m(g−λ)²', '', ''); });
        cp.forEach(function (x, i) { Mu2 += K.v('圧縮側 ' + (i + 1) + ' の負担', 'C' + (i + 1), c2 * x[1] * Math.pow(lam2 - x[0], 2) / 1e6, 'kN·m', 'k·l·Fc/(Ew·λ)·n(λ−q)²', '', ''); });
        Mu2 += K.v('圧縮側木材の負担', 'Mw', b * Fc * lam2 * lam2 / 3 / 1e6, 'kN·m', 'b·Fc·λ²/3', '', '');
        Mu = K.v('基準モーメント', 'Mu2', Mu2, 'kN·m', 'Σ', '', 'Mu2');
      }

      K.h('許容耐力');
      var SM = K.v('短期許容曲げ', 'SMh', Mu * 2 / 3, 'kN·m', '2/3·Mu', '2/3×' + f(Mu), 'SM');
      var LM = K.v('長期許容曲げ', 'LMh', SM * 1.1 / 2, 'kN·m', '1.1/2·SMh', '1.1/2×' + f(SM), 'LM');
      var SN = K.v('短期許容引張', 'SNh', nAll * T * 2 / 3 / 1000, 'kN', '2/3·T·本数（せん断筋を含む）', '2/3×' + f(T) + '×' + nAll, 'SN');
      var LN = K.v('長期許容引張', 'LNh', SN / 2, 'kN', 'SNh/2', '', 'LN');
      var tb = QT[v.d], row = null;
      if (tb) tb.forEach(function (r) { if (l >= r[0]) row = r; });
      var SQ = null, LQ = null;
      if (row) {
        SQ = K.v('短期許容せん断', 'SQh', row[1] * nAll, 'kN', 'メーカー表（φ' + v.d + '、l≧' + row[0] + '）×本数', f(row[1]) + '×' + nAll, 'SQ');
        LQ = K.v('長期許容せん断', 'LQh', row[2] * nAll, 'kN', 'メーカー表×本数', f(row[2]) + '×' + nAll, 'LQ');
      } else if (v.Q[0] || v.Q[1]) K.stop('せん断耐力の表に無い径・定着長さです（φ10・18・24）');

      K.h('検定');
      if (v.M[0]) K.check('長期 曲げ', v.M[0], LM, 'kN·m', { key: 'rML' });
      if (v.M[1]) K.check('短期 曲げ', v.M[1], SM, 'kN·m', { key: 'rMS' });
      if (v.Q[0]) K.check('長期 せん断', v.Q[0], LQ, 'kN', { key: 'rQL' });
      if (v.Q[1]) K.check('短期 せん断', v.Q[1], SQ, 'kN', { key: 'rQS' });
      if (v.N[0]) K.check('長期 引張', v.N[0], LN, 'kN', { key: 'rNL' });
      if (v.N[1]) K.check('短期 引張', v.N[1], SN, 'kN', { key: 'rNS' });

      K.h('回転剛性');
      var th = K.v('回転角', 'θ', Math.atan(S * 2 / 3 / d1), 'rad', 'atan(2S/3/(g1−λ))', '', 'th');
      K.v('回転剛性', 'k', SM / th, 'kN·m/rad', 'SMh/θ', f(SM) + '/' + f(th), 'krot');
    },
    excel: [{
      id: 'w4cdf8a24', label: 'ホームコネクタ耐力計算書.xlsx（TYPE-A）', sheet: '設計書',
      set: function (v) {
        var o = { C7: v.d, C8: v.dh, C9: v.l, C10: v.dir === '繊維に平行' ? 0 : 1, C11: v.b, C29: v.S, C32: v.Ew / 1000, C33: v.ft, C34: v.Fc, C35: v.Fcv, C36: v.nsh,
          C38: v.M[0], C39: v.M[1], C40: v.Q[0], C41: v.Q[1], C42: v.N[0], C43: v.N[1] };
        for (var i = 0; i < 4; i++) { o['C' + (13 + i)] = v.g[i] || 0; o['C' + (17 + i)] = v.m[i] || 0; o['C' + (21 + i)] = v.q[i] || 0; o['C' + (25 + i)] = v.nq[i] || 0; }
        return o;
      },
      get: [
        { key: 'T', cell: 'Ａ!F7', label: '引抜き耐力 T（N）' },
        { key: 'lam1', cell: 'Ａ!C35', label: '中立軸 λ' },
        { key: 'Mu1', cell: 'Ａ!C49', label: 'Mu（引抜け）' },
        { key: 'SM', cell: 'C47', label: '短期許容曲げ SMh' },
        { key: 'SN', cell: 'C46', label: '短期許容引張 SNh' },
        { key: 'SQ', cell: 'C45', label: '短期許容せん断 SQh' },
        { key: 'krot', cell: 'C61', label: '回転剛性 k' }
      ],
      note: 'エクセルのせん断表は定着長さが表の値と一致しないと 0。ここでは表の値以下で最も長いものを使う。'
    }]
  });
})();
