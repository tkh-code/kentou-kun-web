/* 雑壁による剛度増大率
 *   垂壁・腰壁・袖壁：せいと断面積が等しい長方形断面に置換（2020 年版 建築物の構造関係技術基準解説書 付録1-2 の考え方）
 *   3 方向スリット付き壁が取り付く梁：構造スリット設計指針（JSCA）の略算式（エクセルの式。原典は手元になく未確認）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var ZK = '垂壁・腰壁・袖壁', SL = 'スリット付き壁（梁）';
  var isZ = function (v) { return v.kind === ZK; }, isS = function (v) { return v.kind === SL; };

  C.register({
    id: 'rc_stiff', group: 'RC', no: '3-24', title: '雑壁による剛度増大率',
    ref: '技術基準解説書（2020）付録1-2 等価長方形断面、構造スリット設計指針（JSCA）',
    figure: function (v, K) {
      var G = CHART.fig, s = '', x0 = 50, y0 = 30, i;
      if (isZ(v)) {
        var B = +v.B || 0, D = +v.D || 0, L1 = v.L1 > 0 ? +v.L1 : 0, L2 = v.L2 > 0 ? +v.L2 : 0, t1 = L1 ? +v.t1 || 0 : 0, t2 = L2 ? +v.t2 || 0 : 0;
        var tot = D + L1 + L2, mx = Math.max(B, t1, t2);
        if (!(tot > 0 && mx > 0)) return [{ title: '平面', svg: G.svg(200, 40, G.T(100, 24, '寸法を入力')) }];
        var k = Math.min(260 / tot, 130 / mx), xc = x0 + L1 * k, yc = y0 + (mx * k) / 2;
        s += G.R(xc, yc - B * k / 2, D * k, B * k, { fill: '#e9edf1', w: 1.4 });
        if (L1 > 0) s += G.R(x0, yc - t1 * k / 2, L1 * k, t1 * k, { fill: '#f4f1ea' }) + G.dimH(x0, xc, yc + mx * k / 2 + 20, 'L1 ' + L1) + G.T(x0 + L1 * k / 2, yc - t1 * k / 2 - 6, 't1 ' + t1, { size: 10 });
        if (L2 > 0) s += G.R(xc + D * k, yc - t2 * k / 2, L2 * k, t2 * k, { fill: '#f4f1ea' }) + G.dimH(xc + D * k, xc + (D + L2) * k, yc + mx * k / 2 + 20, 'L2 ' + L2) + G.T(xc + (D + L2 / 2) * k, yc - t2 * k / 2 - 6, 't2 ' + t2, { size: 10 });
        s += G.T(xc + D * k / 2, yc - B * k / 2 - 6, (v.mem || '柱') + ' ' + B + '×' + D, { size: 10.5 });
        s += G.L(xc, yc + mx * k / 2 + 40, xc + D * k, yc + mx * k / 2 + 40, { w: 0.8 }) + G.L(xc, yc + mx * k / 2 + 36, xc, yc + mx * k / 2 + 44, { w: 0.8 }) + G.L(xc + D * k, yc + mx * k / 2 + 36, xc + D * k, yc + mx * k / 2 + 44, { w: 0.8 }) + G.T(xc + D * k / 2, yc + mx * k / 2 + 55, 'D = ' + D, { size: 10.5 });
        return [{ title: (v.mem || '柱') + 'と壁（平面）', svg: G.svg(x0 + tot * k + 40, y0 + mx * k + 70, s) }];
      }
      var b = +v.b || 0, Dm = +v.Db || 0, l = +v.l0 || 0, hw = +v.hwS || 0, t = +v.t || 0;
      if (!(l > 0 && Dm > 0 && hw > 0)) return [{ title: '立面', svg: G.svg(200, 40, G.T(100, 24, '寸法を入力')) }];
      var ks = Math.min(280 / l, 150 / (Dm + hw)), w = l * ks, hb = Dm * ks, hh = hw * ks;
      s += G.R(x0, y0, w, hb, { fill: '#e9edf1', w: 1.4 }) + G.R(x0, y0 + hb, w, hh, { fill: '#f4f1ea', w: 1.4 });
      s += G.T(x0 + w / 2, y0 + hb / 2 + 4, '梁 b×D = ' + b + '×' + Dm, { size: 10.5 });
      if (v.op === 'あり' && v.lw > 0 && v.lw < l) {
        var ow = (l - v.lw) * ks;
        s += G.R(x0 + (w - ow) / 2, y0 + hb + 12, ow, hh - 12, { fill: '#fff' }) + G.T(x0 + w / 2, y0 + hb + hh / 2 + 6, '開口', { size: 10 });
        s += G.T(x0 + w / 2, y0 + hb + hh + 34, 'lw = ' + v.lw + '（開口を除く）  Σl0.25w = ' + v.lq, { size: 10, c: '#5d6b77' });
      } else s += G.T(x0 + w / 2, y0 + hb + hh / 2 + 4, '壁 t = ' + t, { size: 10.5 });
      s += G.dimH(x0, x0 + w, y0 + hb + hh + 20, "l' = " + l) + G.dimV(x0 + w + 16, y0 + hb, y0 + hb + hh, 'hw ' + hw);
      return [{ title: 'スリット付き壁と梁（立面）', svg: G.svg(x0 + w + 50, y0 + hb + hh + 44, s) }];
    },
    inputs: [
      { key: 'kind', label: '検討', type: 'sel', def: ZK, options: [ZK, SL] },
      { key: 'mem', label: '部材', type: 'sel', def: '柱', options: ['柱', '梁'], show: isZ },
      { key: 'B', label: '幅（加力直交方向）', sym: 'B', unit: 'mm', def: 500, show: isZ },
      { key: 'D', label: 'せい（加力方向）', sym: 'D', unit: 'mm', def: 250, show: isZ },
      { key: 't1', label: '壁 1 の厚さ', sym: 't1', unit: 'mm', def: 250, show: isZ },
      { key: 'L1', label: '壁 1 の長さ', sym: 'L1', unit: 'mm', def: 1470, show: isZ },
      { key: 't2', label: '壁 2 の厚さ（反対側）', sym: 't2', unit: 'mm', def: 0, show: isZ },
      { key: 'L2', label: '壁 2 の長さ（0 はなし）', sym: 'L2', unit: 'mm', def: 0, show: isZ },
      { key: 'hw', label: '袖壁の高さ（0 は確認しない）', unit: 'mm', def: 0, show: function (v) { return isZ(v) && v.mem === '柱'; } },
      { key: 'b', label: '梁幅', sym: 'b', unit: 'mm', def: 750, show: isS },
      { key: 'Db', label: '梁せい', sym: 'D', unit: 'mm', def: 1000, show: isS },
      { key: 't', label: '壁厚', sym: 't', unit: 'mm', def: 160, show: isS },
      { key: 'l0', label: '壁の内法スパン', sym: "l'", unit: 'mm', def: 5900, show: isS },
      { key: 'hwS', label: '壁の高さ', sym: 'hw', unit: 'mm', def: 3100, show: isS },
      { key: 'op', label: '壁に開口', type: 'sel', def: 'あり', options: ['なし', 'あり'], show: isS },
      { key: 'lw', label: '壁の長さ（開口を除く）', sym: 'lw', unit: 'mm', def: 2310, show: function (v) { return isS(v) && v.op === 'あり'; } },
      { key: 'lq', label: '両端から l\'/4 の範囲にある壁の長さの和', sym: 'Σl0.25w', unit: 'mm', def: 555, show: function (v) { return isS(v) && v.op === 'あり'; } }
    ],
    calc: function (v, K) {
      if (isZ(v)) {
        var B = v.B, D = v.D, t1 = v.L1 > 0 ? v.t1 : 0, t2 = v.L2 > 0 ? v.t2 : 0, L1 = v.L1 > 0 ? v.L1 : 0, L2 = v.L2 > 0 ? v.L2 : 0;
        if (!(B > 0 && D > 0)) K.stop('B・D を入力');
        if (L1 > 0 && !(t1 > 0) || L2 > 0 && !(t2 > 0)) K.stop('壁の厚さを入力');
        if (L1 + L2 <= 0) K.stop('壁の長さを入力');
        if (t1 > B || t2 > B) K.stop('壁厚が部材幅を超える（未対応）');
        K.h('柱・梁の断面');
        var A1 = K.v('断面積', 'A1', B * D, 'mm2', 'B·D', f(B) + '×' + f(D));
        var I1 = K.v('断面二次モーメント', 'I1', B * D * D * D / 12, 'mm4', 'B·D³/12', f(B) + '×' + f(D) + '³/12', 'I1');
        if (v.mem === '柱' && v.hw > 0) {
          [[L1, '壁 1'], [L2, '壁 2']].forEach(function (x) {
            if (x[0] > 0) K.judge(x[1] + '：袖壁の長さ ≧ 450mm かつ 長さ/高さ > 0.3', x[0] >= 450 && x[0] / v.hw > 0.3, 'L=' + f(x[0]) + '、L/h=' + f(x[0] / v.hw));
          });
        }
        K.h('等価長方形断面（せい・断面積が等しい）');
        var De = K.v('等価部材のせい', 'De', D + L1 + L2, 'mm', 'D + L1 + L2', f(D) + '+' + f(L1) + '+' + f(L2));
        var Ae = K.v('等価部材の断面積', 'Ae', A1 + t1 * L1 + t2 * L2, 'mm2', 'A1 + t1·L1 + t2·L2', f(A1) + '+' + f(t1) + '×' + f(L1) + '+' + f(t2) + '×' + f(L2));
        var Be = K.v('等価部材の幅', 'Be', Ae / De, 'mm', 'Ae/De', f(Ae) + '/' + f(De), 'Be');
        var Ie = K.v('等価部材の断面二次モーメント', 'Ie', Be * De * De * De / 12, 'mm4', 'Be·De³/12', f(Be) + '×' + f(De) + '³/12', 'Ie');
        K.v('剛性増大率', 'Φ', Ie / I1, '', 'Ie/I1', f(Ie) + '/' + f(I1), 'phi');
        return;
      }
      var b = v.b / 1000, Dm = v.Db / 1000, t = v.t / 1000, l = v.l0 / 1000, hw = v.hwS / 1000;
      if (!(b > 0 && Dm > 0 && t > 0 && l > 0 && hw > 0)) K.stop('b・D・t・l\'・hw を入力');
      K.h('3 方向スリット付き壁が取り付く梁');
      var h1 = Math.min(1, hw);
      if (hw > 1) K.note('hw > 1.0m は 1.0m として計算');
      var g = K.v('曲げせん断剛性の比（開口なし）', 'G/G0', Math.max(1, (0.17 * l + 0.51) * h1 / Dm * Math.pow(2.78 * t / b, 0.24) + (1 - h1)), '',
        'max(1, (0.17·l\' + 0.51)·hw/D·(2.78·t/b)^0.24 + (1 − hw))、単位 m',
        '(0.17×' + f(l) + '+0.51)×' + f(h1) + '/' + f(Dm) + '×(2.78×' + f(t) + '/' + f(b) + ')^0.24+(1−' + f(h1) + ')', 'G');
      var phi = g;
      if (v.op === 'あり') {
        if (!(v.lw > 0 && v.lw <= v.l0 && v.lq >= 0 && v.lq <= v.l0 / 2)) K.stop('lw ≦ l\'、Σl0.25w ≦ l\'/2 で入力');
        phi = K.v('曲げせん断剛性の比（開口あり）', 'Gopen/G0', (g - 1) * (v.lw / v.l0) * Math.pow(2 * v.lq / v.l0, 2) + 1, '', '(G/G0 − 1)·(lw/l\')·(2Σl0.25w/l\')² + 1',
          '(' + f(g) + '−1)×(' + f(v.lw) + '/' + f(v.l0) + ')×(2×' + f(v.lq) + '/' + f(v.l0) + ')²+1', 'Gop');
      }
      K.v('剛性増大率', 'Φ', phi, '', '', '', 'phiS');
    },
    excel: [{
      id: 'w076eca18', label: '雑壁による剛度増大率.xls（雑壁剛性 31 行／スリット壁剛性 48 行）', sheet: '雑壁剛性',
      set: function (v) {
        if (isZ(v)) {
          if (v.L2 > 0) throw new Error('エクセルは片側の壁のみ');
          return { G31: v.B, H31: v.D, K31: v.t1, L31: v.L1 };
        }
        return {
          "'スリット壁剛性'!F48": v.b, "'スリット壁剛性'!G48": v.Db, "'スリット壁剛性'!H48": v.t, "'スリット壁剛性'!I48": v.l0, "'スリット壁剛性'!J48": v.hwS,
          "'スリット壁剛性'!L48": v.op === 'あり' ? v.lw : v.l0, "'スリット壁剛性'!M48": v.op === 'あり' ? v.lq : v.l0 / 2, "'スリット壁剛性'!N48": 0
        };
      },
      get: [
        { key: 'Be', cell: 'M31', label: '等価部材の幅 Be' },
        { key: 'phi', cell: 'P31', label: '剛性増大率 Φ（雑壁）' },
        { key: 'G', cell: "'スリット壁剛性'!K48", label: 'G/G0' },
        { key: 'phiS', cell: "'スリット壁剛性'!Q48", label: '剛性増大率 Φ（スリット）' }
      ],
      note: 'エクセルは片側の壁 1 枚のみ'
    }]
  });
})();
