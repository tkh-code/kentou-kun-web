/* 塀の設計（風圧・地震、基礎の偏心を考慮、幅 1m あたり）
 *   転倒：基礎の両端まわりの抵抗モーメントと転倒モーメントを比べる
 *   接地圧：偏心 e = |e0| + MT/N、e/B ≦ 1/6 は台形、1/6 < e/B < 1/2 は三角形分布
 *   断面：壁の脚部・基礎スラブの壁面位置で M ≦ at·ft·j（RC規準 13条、短期）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;

  // 接地圧の分布（最大側の縁からの距離 s の関数）
  function press(N, B, e) {
    var eb = e / B;
    if (eb <= 1 / 6 + 1e-12) { var s1 = N / B * (1 + 6 * eb), s2 = N / B * (1 - 6 * eb); return { max: s1, min: s2, Lc: B, at: function (s) { return s1 - (s1 - s2) * s / B; } }; }
    var Lc = 3 * (B / 2 - e), sm = 2 * N / Lc;
    return { max: sm, min: 0, Lc: Lc, at: function (s) { return s < Lc ? sm * (1 - s / Lc) : 0; } };
  }
  // 片持ち長さ c の基礎スラブの壁面位置の曲げ（上向き正味）
  function slabM(p, c, q0) {
    var n = 200, h = c / n, M = 0;
    for (var i = 0; i < n; i++) { var s = (i + 0.5) * h; M += (p.at(s) - q0) * (c - s) * h; }
    return M;
  }

/*FZ-BEGIN*/
  function fzArr(x1, y1, x2, y2) {
    var G = CHART.fig, a = Math.atan2(y2 - y1, x2 - x1), s = 7, co = Math.cos, si = Math.sin;
    return G.L(x1, y1, x2, y2, { w: 1.4 }) + G.P('M' + x2 + ' ' + y2 + 'L' + (x2 - s * co(a - 0.4)) + ' ' + (y2 - s * si(a - 0.4)) + 'L' + (x2 - s * co(a + 0.4)) + ' ' + (y2 - s * si(a + 0.4)) + 'Z', { fill: '#1f2a33', w: 0.6 });
  }
  function fzRows(s) { return String(s == null ? '' : s).split(/[;；\n]/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) { return t.split(/[,，、\s]+/).filter(function (x) { return x !== ''; }); }); }
  function fzGround(x1, x2, y) { var G = CHART.fig, s = G.L(x1, y, x2, y, { w: 1.6 }); for (var x = x1 + 5; x < x2; x += 7) s += G.L(x, y, x - 5, y + 7, { w: 0.6 }); return s; }
  function fzAdd(fig, extra) { return { title: fig.title, svg: fig.svg.replace(/<\/svg>$/, extra + '</svg>') }; }
  function fzMom(x, y, r) { var G = CHART.fig; return G.P('M' + (x + r) + ' ' + y + 'A ' + r + ' ' + r + ' 0 1 1 ' + x + ' ' + (y - r), { w: 1.3 }) + G.P('M' + (x + 6) + ' ' + (y - r) + 'L' + (x - 1) + ' ' + (y - r - 4) + 'L' + (x - 1) + ' ' + (y - r + 4) + 'Z', { fill: '#1f2a33', w: 0.5 }); }
  function fzFig(v) {
    var G = CHART.fig, T = G.T, L = G.L, R = G.R, tw = +v.tw, H = +v.H, tb = +v.tb, b1 = +v.b1, b2 = +v.b2, h = +v.h, s = '', i;
    var k = Math.min(0.11, 210 / (H + tb + 100)), xw = 150, yt = 50, ys = yt + H * k, yb = ys + tb * k, xl = xw - b1 * k, xr = xw + tw * k + b2 * k, yg = ys - h * k, xwr = xw + tw * k;
    if (h > 0) s += R(xl, yg, xw - xl, ys - yg, { fill: '#efe7d6' }) + R(xwr, yg, xr - xwr, ys - yg, { fill: '#efe7d6' });
    s += R(xw, yt, tw * k, H * k, { fill: '#e9edf1', w: 1.4 }) + R(xl, ys, xr - xl, tb * k, { fill: '#f4f1ea', w: 1.4 });
    s += L(10, yg, xl, yg, { w: 0.8, dash: '6 3' }) + L(xr, yg, 260, yg, { w: 0.8, dash: '6 3' }) + T(12, yg - 3, 'GL', { a: 'start', size: 10 });
    for (i = 0; i < 4; i++) { var yy = yt + 6 + (yg - yt - 12) * i / 3; s += fzArr(30, yy, xw - 2, yy); }
    s += T(10, yt - 24, '地震：水平震度 k = ' + v.k, { a: 'start', size: 10.5 }) + T(10, yt - 10, '風：q·Cf = ' + v.q + '×' + v.Cf + ' N/m2', { a: 'start', size: 10.5 });
    for (i = 0; i < 5; i++) { var xx = xl - 10 + (xr - xl + 20) * i / 4; s += fzArr(xx, yb + 28, xx, yb + 3); }
    s += T((xl + xr) / 2, yb + 44, '接地圧（長期 fe = ' + v.fe + ' kN/m2）', { size: 10.5 });
    s += G.dimV(xr + 34, yt, ys, 'H = ' + H) + T(xr + 42, (ys + yb) / 2 + 4, 'tb = ' + tb, { a: 'start', size: 10 });
    s += T(xwr + 6, yt + 12, 'tw = ' + tw, { a: 'start', size: 10 });
    if (h > 0) s += T(xl - 4, (yg + ys) / 2 + 4, 'h = ' + h, { a: 'end', size: 10 });
    s += G.dimH(xl, xr, yb + 72, '') + T(xw + 4, yb + 86, 'b1 = ' + b1, { a: 'end', size: 10 }) + T(xwr - 4, yb + 86, 'b2 = ' + b2, { a: 'start', size: 10 });
    s += T(10, yb + 106, '検討：壁脚部の曲げ／基礎スラブの曲げ（壁面位置）／転倒・接地圧', { a: 'start', size: 10, c: '#5d6b77' });
    return [{ title: '塀の断面（幅 1 m あたり）', svg: G.svg(340, yb + 116, s) }];
  }

/*FZ-END*/
  C.register({
    id: 'f_fence', group: '基礎', no: '基-4', title: '塀の設計（風圧・偏心考慮）',
    ref: 'RC規準（2024）13条、平12建告1355・1454（風圧）',
    figure: fzFig, /*FZ*/
    inputs: [
      { h: '形状' },
      { key: 'tw', label: '壁厚', sym: 'tw', unit: 'mm', def: 100 },
      { key: 'H', label: '壁高さ（基礎上端から）', sym: 'H', unit: 'mm', def: 2000 },
      { key: 'w0', label: '仕上げ重量（壁面）', sym: 'W0', unit: 'N/m2', def: 200 },
      { key: 'tb', label: '基礎スラブ厚', sym: 'tb', unit: 'mm', def: 150 },
      { key: 'b1', label: '基礎の出（片側 1）', sym: 'b1', unit: 'mm', def: 300 },
      { key: 'b2', label: '基礎の出（片側 2）', sym: 'b2', unit: 'mm', def: 300 },
      { key: 'h', label: '土被り厚', sym: 'h', unit: 'mm', def: 300 },
      { key: 'gw', label: '壁の単位重量', sym: 'γw', unit: 'kN/m3', def: 24 },
      { key: 'gc', label: '基礎の単位重量', sym: 'γc', unit: 'kN/m3', def: 24 },
      { key: 'gs', label: '土の単位重量', sym: 'γs', unit: 'kN/m3', def: 16 },
      { h: '外力' },
      { key: 'k', label: '水平震度', sym: 'k', def: 0.3 },
      { key: 'q', label: '速度圧', sym: 'q', unit: 'N/m2', def: 954 },
      { key: 'Cf', label: '風力係数', sym: 'Cf', def: 1.2 },
      { key: 'fe', label: '地盤の長期許容支持力度', sym: 'fe', unit: 'kN/m2', def: 50 },
      { h: '配筋' },
      { key: 'barW', label: '壁 縦筋 径', type: 'bar', def: 'D13' },
      { key: 'sW', label: '壁 縦筋 間隔', unit: 'mm', def: 400 },
      { key: 'dW', label: '壁 縦筋の位置（引張縁から）', unit: 'mm', def: 0, note: '0 は壁厚の中心' },
      { key: 'barB', label: '基礎 主筋 径', type: 'bar', def: 'D13' },
      { key: 'sB', label: '基礎 主筋 間隔', unit: 'mm', def: 200 },
      { key: 'dtB', label: '基礎 主筋の dt', unit: 'mm', def: 75 },
      { key: 'grade', label: '鉄筋材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: 'D16 以下 SD295・D19 以上 SD345' }, 'SD295', 'SD345', 'SD390'] }
    ],
    calc: function (v, K) {
      var tw = v.tw / 1000, H = v.H / 1000, tb = v.tb / 1000, b1 = v.b1 / 1000, b2 = v.b2 / 1000, h = v.h / 1000;
      if (!(tw > 0 && H > 0 && tb > 0) || b1 < 0 || b2 < 0 || h < 0) K.stop('寸法を確認');
      if (h >= H) K.stop('土被り厚 ≧ 壁高さ');
      var B = b1 + tw + b2;

      K.h('重量（幅 1m）');
      K.v('基礎幅', 'B', B * 1000, 'mm', 'b1 + tw + b2', f(v.b1) + '+' + f(v.tw) + '+' + f(v.b2));
      var xw = b1 + tw / 2;
      var W = [
        ['壁', 'W1', v.gw * tw * H, xw, 'γw·tw·H', f(v.gw) + '×' + f(tw) + '×' + f(H)],
        ['基礎', 'W2', v.gc * tb * B, B / 2, 'γc·tb·B', f(v.gc) + '×' + f(tb) + '×' + f(B)],
        ['土被り（片側 1）', 'W3', v.gs * h * b1, b1 / 2, 'γs·h·b1', f(v.gs) + '×' + f(h) + '×' + f(b1)],
        ['土被り（片側 2）', "W3'", v.gs * h * b2, b1 + tw + b2 / 2, 'γs·h·b2', f(v.gs) + '×' + f(h) + '×' + f(b2)],
        ['仕上げ', 'W4', v.w0 * H / 1000, xw, 'W0·H', f(v.w0 / 1000) + '×' + f(H)]
      ];
      var N = 0, Sx = 0;
      W.forEach(function (w) { K.v(w[0], w[1], w[2], 'kN', w[4], w[5]); N += w[2]; Sx += w[2] * w[3]; });
      N = K.v('合計', 'N', N, 'kN', 'ΣW', '', 'N');
      var e0 = K.v('重心の偏心（基礎中心から片側 2 へ正）', 'e0', C.r((Sx / N - B / 2) * 1000, 6), 'mm', 'ΣW·x/N − B/2', '') / 1000;

      K.h('転倒');
      var QE = K.v('地震時の水平力', 'QE', v.k * (W[0][2] + W[4][2]), 'kN', 'k·(W1 + W4)', f(v.k) + '×(' + f(W[0][2]) + '+' + f(W[4][2]) + ')', 'QE');
      var MTE = K.v('地震時の転倒モーメント', 'MTE', QE * (tb + H / 2), 'kN·m', 'QE·(tb + H/2)', f(QE) + '×(' + f(tb) + '+' + f(H / 2) + ')', 'MTE');
      var Hw = H - h;
      var QW = K.v('風圧力', 'QW', v.q * v.Cf * Hw / 1000, 'kN', 'q·Cf·(H − h)', f(v.q / 1000) + '×' + f(v.Cf) + '×' + f(Hw), 'QW');
      var MTW = K.v('風圧時の転倒モーメント', 'MTW', QW * (tb + h + Hw / 2), 'kN·m', 'QW·(tb + h + (H − h)/2)', f(QW) + '×(' + f(tb) + '+' + f(h) + '+' + f(Hw / 2) + ')', 'MTW');
      var MT = Math.max(MTE, MTW), by = MTE >= MTW ? '地震' : '風';
      var MR1 = Sx, MR2 = N * B - Sx;
      K.v('抵抗モーメント（片側 1 の端まわり）', 'MR1', MR1, 'kN·m', 'ΣW·x', '');
      K.v('抵抗モーメント（片側 2 の端まわり）', 'MR2', MR2, 'kN·m', 'ΣW·(B − x)', '');
      var MR = K.v('抵抗モーメント', 'MR', Math.min(MR1, MR2), 'kN·m', 'min(MR1, MR2)', '', 'MR');
      K.check('転倒（' + by + '）', MT, MR, 'kN·m', { key: 'rOT', sym: 'MT/MR' });

      K.h('接地圧');
      var fe = v.fe;
      [['長期', Math.abs(e0), fe, 'L'], ['短期（' + by + '）', Math.abs(e0) + MT / N, 2 * fe, 'S']].forEach(function (c) {
        var e = c[1];
        K.v(c[0] + ' 偏心距離', 'e', e * 1000, 'mm', c[3] === 'L' ? '|e0|' : '|e0| + MT/N', c[3] === 'L' ? '' : f(Math.abs(e0)) + '+' + f(MT) + '/' + f(N));
        if (e / B >= 0.5) K.stop(c[0] + '：e/B ≧ 1/2（転倒）');
        if (e / B > 1 / 3) K.warn(c[0] + '：e/B > 1/3');
        var p = press(N, B, e);
        K.v(c[0] + ' 最大接地圧', 'σmax', p.max, 'kN/m2', e / B <= 1 / 6 ? 'N/B·(1 + 6e/B)' : '2N/(3(B/2 − e))', 'e/B=' + f(e / B), 'smax' + c[3]);
        if (fe > 0) K.check(c[0] + ' 接地圧', p.max, c[2], 'kN/m2', { key: 'rP' + c[3], sym: 'σmax/' + (c[3] === 'L' ? 'fe' : '2fe') });
        c.push(p);
      });

      K.h('壁の脚部（短期）');
      var bw = rc.bar(v.barW), bb = rc.bar(v.barB);
      if (!bw || !bb) K.stop('鉄筋径は D10〜D51');
      if (!(v.sW > 0 && v.sB > 0)) K.stop('鉄筋間隔を入力');
      var gW = v.grade === 'auto' ? rc.autoGrade(bw.name) : v.grade, gB = v.grade === 'auto' ? rc.autoGrade(bb.name) : v.grade;
      var ftW = rc.ft(gW, bw.name, 'S'), ftB = rc.ft(gB, bb.name, 'S');
      var MwE = v.k * (W[0][2] + W[4][2]) * H / 2, MwW = QW * (h + Hw / 2);
      var Mw = K.v('壁脚部の曲げ', 'Mw', Math.max(MwE, MwW), 'kN·m', 'max(QE·H/2, QW·(h + (H − h)/2))', 'max(' + f(MwE) + ', ' + f(MwW) + ')', 'Mw');
      var dw = v.dW > 0 ? v.tw - v.dW : v.tw / 2;
      var aw = bw.a * 1000 / v.sW;
      var MAw = K.v('許容曲げ ' + bw.name + '@' + v.sW + '（' + gW + '）', 'MA', aw * ftW * 7 / 8 * dw / 1e6, 'kN·m', 'at·ft·7/8·d', f(aw) + '×' + f(ftW) + '×7/8×' + f(dw) + '/10⁶', 'MAw');
      K.check('壁脚部 曲げ', Mw, MAw, 'kN·m', { key: 'rW', sym: 'Mw/MA' });

      K.h('基礎スラブ（壁面位置）');
      var q0 = K.v('基礎と土被りの重量', 'q0', v.gc * tb + v.gs * h, 'kN/m2', 'γc·tb + γs·h', f(v.gc) + '×' + f(tb) + '+' + f(v.gs) + '×' + f(h));
      var cmax = Math.max(b1, b2), Mb;
      var pL = press(N, B, Math.abs(e0)), pS = press(N, B, Math.abs(e0) + MT / N);
      var ML = slabM(pL, cmax, q0), MS = slabM(pS, cmax, q0);
      K.v('長期 曲げ（出 ' + f(cmax * 1000) + ' mm、最大接地圧側）', 'MbL', ML, 'kN·m', '∫(σ(s) − q0)(c − s)ds', '', 'MbL');
      Mb = K.v('短期 曲げ（出 ' + f(cmax * 1000) + ' mm、最大接地圧側）', 'MbS', MS, 'kN·m', '∫(σ(s) − q0)(c − s)ds', '', 'MbS');
      var db = v.tb - v.dtB; if (!(db > 0)) K.stop('基礎の dt を確認');
      var ab = bb.a * 1000 / v.sB, ftBL = rc.ft(gB, bb.name, 'L');
      var MAbL = K.v('長期 許容曲げ ' + bb.name + '@' + v.sB, 'MA', ab * ftBL * 7 / 8 * db / 1e6, 'kN·m', 'at·ft·7/8·d', f(ab) + '×' + f(ftBL) + '×7/8×' + f(db) + '/10⁶');
      if (ML > 0) K.check('基礎スラブ 曲げ（長期）', ML, MAbL, 'kN·m', { key: 'rBL', sym: 'M/MA' });
      var MAb = K.v('短期 許容曲げ ' + bb.name + '@' + v.sB + '（' + gB + '）', 'MA', ab * ftB * 7 / 8 * db / 1e6, 'kN·m', 'at·ft·7/8·d', f(ab) + '×' + f(ftB) + '×7/8×' + f(db) + '/10⁶', 'MAb');
      if (Mb > 0) K.check('基礎スラブ 曲げ（短期）', Mb, MAb, 'kN·m', { key: 'rB', sym: 'M/MA' });
    },
    excel: [{
      id: 'w3b942e0a', label: '塀の設計(風圧・偏心考慮).xlsx（1 行目）', sheet: '塀',
      set: function (v) {
        return { C12: v.tw, D12: v.H, E12: v.w0, F12: v.tb, G12: v.b1 + v.tw + v.b2, H12: v.b1, I12: v.b2, J12: v.gs, K12: v.h, G19: v.k, G24: v.q, G25: v.Cf, E43: v.barW, F43: v.sW, L43: v.barB, M43: v.sB, F50: v.fe };
      },
      get: [
        { key: 'N', cell: 'P12', label: '重量 W', unit: 'kN' },
        { key: 'QE', cell: 'C33', label: '地震時 QT', unit: 'kN' },
        { key: 'MTE', cell: 'D33', label: '地震時 MT', unit: 'kN·m' },
        { key: 'QW', cell: 'E33', label: '風 QT', unit: 'kN' },
        { key: 'MR', cell: 'K33', label: '抵抗モーメント MR', unit: 'kN·m' },
        { key: 'MAw', cell: 'I43', label: '壁 許容モーメント', unit: 'kN·m' },
        { key: 'smaxS', cell: 'L56', label: '短期 接地圧', unit: 'kN/m2' }
      ],
      note: 'エクセルは転倒の腕 (H+tb)/2、MR2=W2·B、風の受圧高さ H（照合メモ）'
    }]
  });
})();
