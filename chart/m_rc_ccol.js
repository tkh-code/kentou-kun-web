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

  C.register({
    id: 'rc_ccol', group: 'RC', no: '3-4-2', title: 'RC丸柱の設計',
    ref: 'RC規準（2024）14条・15条（15.1・15.3・15.4・15.6・15.9）、円形断面は 1988 年版 15条の仮定／チャート8 マニュアル 3-4',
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
