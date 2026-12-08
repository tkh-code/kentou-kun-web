/* 3-2 小梁の設計（チャート8 マニュアル 3-2 / RC規準 2024 13条・15条、平12建告1459）
 *   応力：連続梁（最大 3 スパン、等分布＋中央集中）をたわみ角法で解く。端部の固定度 f は回転ばね k=f/(1−f)·4EI/L
 *   （チャート8 は固定モーメント法で分配 3 回。収束解との差は小さいが一致はしない）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var SP = ['スパン1', 'スパン2', 'スパン3'];

  function solve(n, L, EI, w, P, fixL, fixR) {
    // 節点回転角 θ0..θn。部材端モーメント（時計回り正）
    var N = n + 1, A = [], B = [];
    for (var i = 0; i < N; i++) { A.push(new Array(N).fill(0)); B.push(0); }
    var FEM = [];
    for (var s = 0; s < n; s++) {
      var k = EI[s] / L[s], C0 = w[s] * L[s] * L[s] / 12 + P[s] * L[s] / 8;
      FEM.push([-C0, C0]); // 左端（反時計）−、右端 +
      A[s][s] += 4 * k; A[s][s + 1] += 2 * k; A[s + 1][s] += 2 * k; A[s + 1][s + 1] += 4 * k;
      B[s] -= -C0; B[s + 1] -= C0;
    }
    var spring = function (fx, s) { return fx >= 1 ? Infinity : fx / (1 - fx) * 4 * EI[s] / L[s]; };
    var kL = spring(fixL, 0), kR = spring(fixR, n - 1);
    if (kL === Infinity) { A[0] = A[0].map(function () { return 0; }); A[0][0] = 1; B[0] = 0; } else A[0][0] += kL;
    if (kR === Infinity) { A[n] = A[n].map(function () { return 0; }); A[n][n] = 1; B[n] = 0; } else A[n][n] += kR;
    // ガウス消去
    for (i = 0; i < N; i++) {
      for (var r = i + 1; r < N; r++) { var fc = A[r][i] / A[i][i]; for (var c = i; c < N; c++) A[r][c] -= fc * A[i][c]; B[r] -= fc * B[i]; }
    }
    var th = new Array(N);
    for (i = N - 1; i >= 0; i--) { var sm = B[i]; for (c = i + 1; c < N; c++) sm -= A[i][c] * th[c]; th[i] = sm / A[i][i]; }
    var out = [];
    for (s = 0; s < n; s++) {
      var kk = EI[s] / L[s];
      var Ml = FEM[s][0] + kk * (4 * th[s] + 2 * th[s + 1]), Mr = FEM[s][1] + kk * (2 * th[s] + 4 * th[s + 1]);
      // 梁の符号（端部 上引張り正）：左端は −Ml（時計回り正の端モーメントが負なら上引張り）、右端は +Mr
      var cl = function (x) { return Math.abs(x) < 1e-9 ? 0 : x; };
      out.push({ Ml: cl(-Ml), Mr: cl(Mr) });
    }
    return out;
  }

  function figSbeam(v) {
  var G = C.fig, T = G.T, L = G.L, R = G.R, Cc = G.C, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1';
  var r = function (x) { return Math.round(x * 10) / 10; };
  function arr(x1, y1, x2, y2, w) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7; return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + r(x2 - h * Math.cos(a - 0.4)) + ' ' + r(y2 - h * Math.sin(a - 0.4)) + 'L' + r(x2) + ' ' + r(y2) + 'L' + r(x2 - h * Math.cos(a + 0.4)) + ' ' + r(y2 - h * Math.sin(a + 0.4)) + 'Z', { fill: INK, w: 0.6 }); }
  function hatch(x1, y1, x2, y2, nx, ny) { var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, s = ''; for (var d = 0; d <= len; d += 7) { var px = x1 + ux * d, py = y1 + uy * d; s += L(px, py, px + nx * 7 + ux * 5, py + ny * 7 + uy * 5, { w: 0.8 }); } return s; }
  function mom(cx, cy, rd, cw) { var a0 = -40 * Math.PI / 180, a1 = 220 * Math.PI / 180; if (!cw) { var t = a0; a0 = a1; a1 = t; } var x0 = cx + rd * Math.cos(a0), y0 = cy + rd * Math.sin(a0), x1 = cx + rd * Math.cos(a1), y1 = cy + rd * Math.sin(a1), ta = a1 + (cw ? 1 : -1) * Math.PI / 2, h = 6; return P('M' + r(x0) + ' ' + r(y0) + 'A' + rd + ' ' + rd + ' 0 1 ' + (cw ? 1 : 0) + ' ' + r(x1) + ' ' + r(y1), { w: 1.4 }) + P('M' + r(x1) + ' ' + r(y1) + 'L' + r(x1 - h * Math.cos(ta - 0.45)) + ' ' + r(y1 - h * Math.sin(ta - 0.45)) + 'L' + r(x1 - h * Math.cos(ta + 0.45)) + ' ' + r(y1 - h * Math.sin(ta + 0.45)) + 'Z', { fill: INK, w: 0.6 }); }
  function pinS(x, y) { return P('M' + r(x) + ' ' + r(y) + 'L' + r(x - 8) + ' ' + r(y + 13) + 'H' + r(x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); }
  function dia(n) { return C.rc.dia(n) || 0; }
    var n = Math.max(1, Math.min(3, Math.round(v.n) || 1)), Ls = v.L.slice(0, n), tot = 0, i, s = '';
    Ls.forEach(function (a) { tot += a; });
    var x1 = 50, XW = 290, k = XW / tot, y = 88, xs = [x1];
    for (i = 0; i < n; i++) xs.push(xs[i] + Ls[i] * k);
    for (i = 0; i < n; i++) {
      var xa = xs[i], xb = xs[i + 1], w = v.w[i], xm = (xa + xb) / 2;
      if (w) { for (var j = 0; j <= 8; j++) s += arr(xa + (xb - xa) * j / 8, y - 30, xa + (xb - xa) * j / 8, y - 3, 1); s += L(xa, y - 30, xb, y - 30, { w: 1 }) + T(xa + (xb - xa) * 0.3, y - 36, 'w = ' + w + ' kN/m', { size: 10.5 }); }
      if (v.P[i]) s += arr(xm, y - 64, xm, y - 3, 2) + T(xm + 6, y - 58, 'P = ' + v.P[i] + ' kN', { a: 'start', size: 10.5 });
    }
    s += R(x1, y - 3, tot * k, 6, { fill: FILL });
    for (i = 1; i < n; i++) s += pinS(xs[i], y + 3);
    function endSup(x, fx, nx) {
      if (fx >= 0.99) return L(x, y - 22, x, y + 22, { w: 2 }) + hatch(x, y - 22, x, y + 22, nx, 0) + T(x, y + 36, '固定', { size: 10, c: MUTE });
      return pinS(x, y + 3) + T(x, y + 36, fx > 0.01 ? '固定度 ' + fx : 'ピン', { size: 10, c: MUTE });
    }
    s += endSup(xs[0], v.fixL, -1) + endSup(xs[n], v.fixR, 1);
    for (i = 0; i < n; i++) {
      s += G.dimH(xs[i], xs[i + 1], y + 52, 'L' + (n > 1 ? (i + 1) : '') + ' = ' + Ls[i] + ' m');
      s += T((xs[i] + xs[i + 1]) / 2, y + 72, 'B×D = ' + v.b[i] + '×' + v.D[i], { size: 10, c: MUTE });
    }
    var out = [{ title: '梁のモデル（' + n + ' スパン連続梁、両端の固定度 ' + v.fixL + ' / ' + v.fixR + '）', svg: G.svg(390, y + 84, s) }];
    var st = v.nS[0] + '-' + v.barS + '@' + v.xS[0];
    out.push(G.rcSec({ b: v.b[0], D: v.D[0], top: v.nTe[0], bot: v.nBe[0], dia: v.barM, st: st, cover: v.cov, title: '端部の断面（スパン1）' }));
    out.push(G.rcSec({ b: v.b[0], D: v.D[0], top: v.nTc[0], bot: v.nBc[0], dia: v.barM, st: st, cover: v.cov, title: '中央の断面（スパン1）' }));
    return out;
  }

  C.register({
    id: 'rc_sbeam', group: 'RC', no: '3-2', title: '小梁の設計',
    ref: 'RC規準（2024）13条・15条（15.1〜15.3）、平12建告1459／チャート8 マニュアル 3-2',
    figure: figSbeam,
    inputs: [
      { h: '梁のデータ' },
      { key: 'n', label: 'スパン数', def: 1, note: '1〜3' },
      { key: 'L', label: 'スパン長', sym: 'L', unit: 'm', def: [6.0, 6.0, 6.0], cols: SP },
      { key: 'b', label: '梁幅', sym: 'B', unit: 'mm', def: [300, 300, 300], cols: SP },
      { key: 'D', label: '梁せい', sym: 'D', unit: 'mm', def: [600, 600, 600], cols: SP },
      { key: 'phi', label: 'I の増大率（変位用）', sym: 'φ', def: [1.0, 1.0, 1.0], cols: SP },
      { key: 'w', label: '等分布荷重（自重を含む）', sym: 'w', unit: 'kN/m', def: [20, 20, 20], cols: SP },
      { key: 'P', label: '中央集中荷重', sym: 'P', unit: 'kN', def: [0, 0, 0], cols: SP },
      { key: 'fixL', label: '最左端の固定度', def: 0.5, note: '固定 1.0・ピン 0' },
      { key: 'fixR', label: '最右端の固定度', def: 0.5 },
      { key: 'kd', label: '変形増大係数', def: 8, note: '平12建告1459' },
      { key: 'E', label: 'ヤング係数', sym: 'E', unit: 'N/mm2', def: 0, note: '0 のとき Fc から' },
      { h: '断面計算' },
      { key: 'term', label: '荷重種別', type: 'sel', def: 'L', options: [{ v: 'L', l: '長期' }, { v: 'S', l: '短期' }] },
      { key: 'cen', label: '中央部の計算', type: 'sel', def: 'atftj', options: [{ v: 'atftj', l: 'M = at·ft·j（初期値）' }, { v: 'rect', l: '長方形梁' }] },
      { key: 'crackL', label: '長期のせん断ひび割れ', type: 'sel', def: 'allow', options: [{ v: 'allow', l: '許容する（15.2）' }, { v: 'no', l: '許容しない（15.1）' }] },
      { key: 'useA', label: '許容せん断力に α を考慮', type: 'sel', def: '1', options: [{ v: '1', l: 'する' }, { v: '0', l: 'しない（α=1）' }] },
      { key: 'nTe', label: '端部 上端筋 本数', unit: '本', def: [3, 3, 3], cols: SP },
      { key: 'nBe', label: '端部 下端筋 本数', unit: '本', def: [2, 2, 2], cols: SP },
      { key: 'nTc', label: '中央 上端筋 本数', unit: '本', def: [2, 2, 2], cols: SP },
      { key: 'nBc', label: '中央 下端筋 本数', unit: '本', def: [3, 3, 3], cols: SP },
      { key: 'barM', label: '主筋 径', type: 'bar', def: 'D22' },
      { key: 'nS', label: 'スタラップ 本数', unit: '本', def: [2, 2, 2], cols: SP },
      { key: 'xS', label: 'スタラップ 間隔', unit: 'mm', def: [200, 200, 200], cols: SP },
      { key: 'barS', label: 'スタラップ 径', type: 'bar', def: 'D10' },
      { key: 'gM', label: '主筋 材料', type: 'sel', def: 'SD345', options: ['SD295', 'SD345', 'SD390'] },
      { key: 'gS', label: 'スタラップ 材料', type: 'sel', def: 'SD295', options: ['SD295', 'SD345', 'SD390'] },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'cov', label: 'スタラップのかぶり厚', sym: 'do', unit: 'mm', def: 40 }
    ],
    calc: function (v, K) {
      var n = Math.round(v.n);
      if (!(n >= 1 && n <= 3)) K.stop('スパン数は 1〜3（4 以上・片持梁付きは未対応）');
      if (v.fixL < 0 || v.fixL > 1 || v.fixR < 0 || v.fixR > 1) K.stop('固定度は 0〜1');
      var bM = rc.bar(v.barM), bS = rc.bar(v.barS);
      if (!bM || !bS) K.stop('鉄筋径は D10〜D51');
      var Fc = v.Fc, nE = rc.n(Fc), T = v.term;
      var gc = rc.gammaC(Fc), E = v.E > 0 ? v.E : rc.Ec(Fc, gc);
      K.h('応力計算（たわみ角法）');
      K.v('ヤング係数', 'E', E, 'N/mm2', v.E > 0 ? '入力' : '3.35×10⁴×(γ/24)²×(Fc/60)^(1/3)（表5.1）', v.E > 0 ? '' : 'γ=' + f(gc)); 
      var L = [], EI = [], w = [], P = [];
      for (var s = 0; s < n; s++) {
        if (!(v.L[s] > 0 && v.b[s] > 0 && v.D[s] > 0)) K.stop(SP[s] + '：L・B・D を入力');
        L.push(v.L[s]); EI.push(E * 1e3 * v.b[s] / 1000 * Math.pow(v.D[s] / 1000, 3) / 12); w.push(v.w[s]); P.push(v.P[s]);
      }
      var R = solve(n, L, EI, w, P, v.fixL, v.fixR);
      var fsL = rc.fs(Fc, T), fsS = rc.fs(Fc, 'S'), ft = rc.ft(v.gM, bM.name, T), fc = rc.fc(Fc, T), wft = rc.wft(v.gS, T, T === 'S');
      for (s = 0; s < n; s++) {
        var Ls = L[s], k = 's' + (s + 1), b = v.b[s], D = v.D[s];
        K.h(SP[s] + '（L = ' + f(Ls) + ' m）');
        var Ml = K.v('左端の曲げ（上引張り正）', 'M1', R[s].Ml, 'kN·m', 'たわみ角法', '', 'M1_' + k);
        var Mr = K.v('右端の曲げ', 'M2', R[s].Mr, 'kN·m', 'たわみ角法', '', 'M2_' + k);
        var M0 = w[s] * Ls * Ls / 8 + P[s] * Ls / 4;
        var Mc = K.v('中央の曲げ（下引張り正）', 'Mc', M0 - (Ml + Mr) / 2, 'kN·m', 'M0 − (M1+M2)/2', f(M0) + '−(' + f(Ml) + '+' + f(Mr) + ')/2', 'Mc_' + k);
        var Q0 = w[s] * Ls / 2 + P[s] / 2;
        var Q1 = K.v('左端のせん断力', 'Q1', Q0 + (Ml - Mr) / Ls, 'kN', 'wL/2 + P/2 + (M1 − M2)/L', '', 'Q1_' + k);
        var Q2 = K.v('右端のせん断力', 'Q2', Q0 - (Ml - Mr) / Ls, 'kN', 'wL/2 + P/2 − (M1 − M2)/L', '', 'Q2_' + k);
        var EIp = EI[s] * v.phi[s];
        var d1 = 5 * w[s] * Math.pow(Ls, 4) / (384 * EIp) + P[s] * Math.pow(Ls, 3) / (48 * EIp), d2 = -(Ml + Mr) * Ls * Ls / (16 * EIp);
        var dl = K.v('中央の変位（×変形増大係数）', 'δ', (d1 + d2) * 1000 * v.kd, 'mm', 'κ(δ1 + δ2)、δ1=5wL⁴/(384EIφ)+PL³/(48EIφ)、δ2=−(M1+M2)L²/(16EIφ)', f(v.kd) + '×(' + f(d1 * 1000) + (d2 < 0 ? '' : '+') + f(d2 * 1000) + ')', 'delta_' + k);
        if (D / (Ls * 1000) > 1 / 10) K.note('D/L > 1/10 のため平12建告1459 の確認は不要（δ/L = 1/' + f(Ls * 1000 / dl, 0) + '）');
        else K.check('たわみ δ/L ≦ 1/250', dl / (Ls * 1000), 1 / 250, '', { key: 'rd_' + k });

        // 断面
        var dt = v.cov + bS.od + bM.od / 2, d = D - dt, j = 7 / 8 * d;
        K.v('dt', 'dt', dt, 'mm', 'do + Ds + Dm/2（1段筋）', f(v.cov) + '+' + f(bS.od) + '+' + f(bM.od) + '/2');
        var pos = [['左端', Ml, true, v.nTe[s], v.nBe[s]], ['中央', Mc, false, v.nTc[s], v.nBc[s]], ['右端', Mr, true, v.nTe[s], v.nBe[s]]];
        pos.forEach(function (p, i) {
          var M = p[1]; if (Math.abs(M) < 1e-9) return;
          var topT = p[2] ? M > 0 : M < 0; // 上端引張り
          var at = (topT ? p[3] : p[4]) * bM.a, ac = (topT ? p[4] : p[3]) * bM.a;
          var nm = SP[s] + ' ' + p[0] + '（' + (topT ? '上端' : '下端') + '引張り）';
          if (!(at > 0)) { K.judge(nm, false, '引張鉄筋がない'); return; }
          var Ma;
          if (i === 1 && v.cen === 'atftj' && !topT) Ma = K.v(nm + ' 許容曲げ', 'Ma', at * ft * j / 1e6, 'kN·m', 'at·ft·j', f(at) + '×' + f(ft) + '×' + f(j), 'Ma_' + k + '_' + i);
          else {
            var r = rc.rectC(at / (b * d), ac / at, dt / d, nE, ft, fc);
            Ma = K.v(nm + ' 許容曲げ', 'Ma', r.C * b * d * d / 1e6, 'kN·m', 'min(C1,C2)·b·d²（13条）', 'pt=' + f(at / (b * d) * 100) + '%、γ=' + f(ac / at) + '、C=' + f(r.C), 'Ma_' + k + '_' + i);
          }
          K.check(nm + ' 曲げ', Math.abs(M), Ma, 'kN·m', { key: 'rM_' + k + '_' + i });
        });
        var pw = v.nS[s] * bS.a / (b * v.xS[s]);
        K.v('せん断補強筋比', 'pw', pw * 100, '%', 'aw/(b·x)', '', 'pw_' + k);
        K.judge(SP[s] + ' pw ≧ 0.2%（15条 2(4)）', pw >= 0.002 - 1e-9, f(pw * 100) + '%');
        var Mm = Math.max(Math.abs(Ml), Math.abs(Mc), Math.abs(Mr)), Qm = Math.max(Math.abs(Q1), Math.abs(Q2));
        var a = v.useA === '1' ? rc.alpha(Mm * 1e6, Qm * 1e3, d) : 1;
        K.v('割増係数', 'α', a, '', v.useA === '1' ? '4/(M/(Q·d)+1)、M は 3 か所の最大' : 'α=1', '', 'a_' + k);
        var QA;
        if (T === 'S') QA = K.v('短期許容せん断力（損傷制御）', 'QA', b * j * (2 / 3 * a * fsS + 0.5 * wft * Math.max(0, Math.min(pw, 0.012) - 0.002)) / 1e3, 'kN', 'b·j{2/3·α·fs + 0.5·wft(pw−0.002)}（15.3）', '', 'QA_' + k);
        else if (v.crackL === 'no') QA = K.v('長期許容せん断力', 'QA', b * j * a * fsL / 1e3, 'kN', 'b·j·α·fs（15.1）', f(b) + '×' + f(j) + '×' + f(a) + '×' + f(fsL), 'QA_' + k);
        else QA = K.v('長期許容せん断力', 'QA', b * j * (a * fsL + 0.5 * wft * Math.max(0, Math.min(pw, 0.006) - 0.002)) / 1e3, 'kN', 'b·j{α·fs + 0.5·wft(pw−0.002)}（15.2）',
          f(b) + '×' + f(j) + '×{' + f(a) + '×' + f(fsL) + '+0.5×' + f(wft) + '×(' + f(Math.min(pw, 0.006)) + '−0.002)}', 'QA_' + k);
        K.check(SP[s] + ' せん断', Qm, QA, 'kN', { key: 'rQ_' + k });
      }
    }
  });
})();
