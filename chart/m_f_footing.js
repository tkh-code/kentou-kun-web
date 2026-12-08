/* 3-13 独立基礎の設計（チャート8 マニュアル 3-13／RC規準 20条・13条・16条、式番号は 2024 年版） */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;

  function autoGrade(bar) { return C.rc.dia(bar) <= 16 ? 'SD295' : 'SD345'; }

  C.register({
    id: 'f_footing', group: '基礎', no: '3-13', title: '独立基礎の設計',
    ref: 'RC規準 20条・13条・16条（式番号は 2024 年版）／チャート8 マニュアル 3-13',
    figure: function (v, K) {
      var G = CHART.fig, Lx = +v.Lx || 0, Ly = +v.Ly || 0, ax = +v.ax || 0, ay = +v.ay || 0;
      var el = G.footing({ B: Lx || 2000, D: +v.D1 || 700, col: ax || 600, N: 'NL = ' + v.NL + ' kN', title: '独立基礎（X 方向断面）' });
      (function () { var kk = Math.min(240 / (Lx || 2000), 0.12), cw = Math.max(16, (ax || 600) * kk); el.svg = el.svg.replace(/(<text x=")([\d.\-]+)(" y="18")/, function (m, a, x, c) { return a + (+x + cw / 2) + c; }); })();
      if (!(Lx > 0 && Ly > 0)) return [el];
      var k = Math.min(220 / Math.max(Lx, Ly), 0.2), w = Lx * k, h = Ly * k, x0 = 50, y0 = 24, s = '', i;
      s += G.R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 });
      var cx = x0 + w / 2 + (+v.ex || 0) * k, cy = y0 + h / 2 - (+v.ey || 0) * k;
      var cov = (+v.dt || 80) * k;
      var nx = Math.min(30, Math.max(0, Math.round(v.nx || 0))), ny = Math.min(30, Math.max(0, Math.round(v.ny || 0)));
      for (i = 0; i < nx; i++) { var yy = y0 + cov + (h - 2 * cov) * (nx === 1 ? 0.5 : i / (nx - 1)); s += G.L(x0 + cov, yy, x0 + w - cov, yy, { w: 0.6, c: '#5d6b77' }); }
      for (i = 0; i < ny; i++) { var xx = x0 + cov + (w - 2 * cov) * (ny === 1 ? 0.5 : i / (ny - 1)); s += G.L(xx, y0 + cov, xx, y0 + h - cov, { w: 0.6, c: '#5d6b77' }); }
      s += G.R(cx - ax * k / 2, cy - ay * k / 2, ax * k, ay * k, { fill: '#e9edf1', w: 1.4 }) + G.T(cx, cy + 4, '柱', { size: 10 });
      s += G.dimH(x0, x0 + w, y0 + h + 22, 'Lx = ' + Lx) + G.dimV(x0 - 16, y0, y0 + h, 'Ly = ' + Ly);
      s += G.T(x0 + w + 8, y0 + 12, 'X 方向 ' + v.nx + '-' + v.barx, { a: 'start', size: 10.5 }) + G.T(x0 + w + 8, y0 + 27, 'Y 方向 ' + v.ny + '-' + v.bary, { a: 'start', size: 10.5 });
      if (v.ex || v.ey) s += G.T(x0 + w + 8, y0 + 42, '偏心 ex=' + (+v.ex || 0) + ' ey=' + (+v.ey || 0), { a: 'start', size: 10, c: '#5d6b77' });
      return [el, { title: '配筋（平面）', svg: G.svg(x0 + w + 130, y0 + h + 34, s) }];
    },
    inputs: [
      { h: '形状' },
      { key: 'Lx', label: '基礎スラブ X 辺長', sym: 'Lx', unit: 'mm', def: 2500 },
      { key: 'Ly', label: '基礎スラブ Y 辺長', sym: 'Ly', unit: 'mm', def: 2500 },
      { key: 'ax', label: '柱 X 辺長', sym: 'ax', unit: 'mm', def: 600 },
      { key: 'ay', label: '柱 Y 辺長', sym: 'ay', unit: 'mm', def: 600 },
      { key: 'D1', label: '基端のせい', sym: 'D1', unit: 'mm', def: 700 },
      { key: 'D2', label: '先端のせい', sym: 'D2', unit: 'mm', def: 700 },
      { key: 'dt', label: '縁から鉄筋重心まで', sym: 'dt', unit: 'mm', def: 80 },
      { key: 'Df', label: '根入れ長', sym: 'Df', unit: 'mm', def: 1500, note: '0 は埋戻し土を含めない' },
      { key: 'ex', label: '柱の偏心 X', sym: 'ex', unit: 'mm', def: 0, note: '基礎スラブ図心から柱図心まで（図3-13-3）' },
      { key: 'ey', label: '柱の偏心 Y', sym: 'ey', unit: 'mm', def: 0 },
      { key: 'fe', label: '地盤の長期許容支持力度', sym: 'fe', unit: 'kN/m2', def: 300, note: '0 は検定しない' },
      { h: '応力' },
      { key: 'NL', label: '長期軸力', sym: 'NL', unit: 'kN', def: 1000 },
      { key: 'NE', label: '地震時軸力', sym: 'NE', unit: 'kN', def: 300, note: '引張は負' },
      { key: 'MLx', label: 'X 方向断面の曲げ 長期', sym: 'MLx', unit: 'kN·m', def: 0 },
      { key: 'MEx', label: 'X 方向断面の曲げ 地震時', sym: 'MEx', unit: 'kN·m', def: 150 },
      { key: 'MLy', label: 'Y 方向断面の曲げ 長期', sym: 'MLy', unit: 'kN·m', def: 0 },
      { key: 'MEy', label: 'Y 方向断面の曲げ 地震時', sym: 'MEy', unit: 'kN·m', def: 0 },
      { key: 'ecc', label: '曲げによる付加応力', type: 'sel', def: '1', options: [{ v: '1', l: '考慮する' }, { v: '0', l: '考慮しない' }] },
      { key: 'biax', label: '二軸曲げの取扱い', type: 'sel', def: 'xy', options: [{ v: 'xy', l: '二軸曲げを受ける' }, { v: 'x', l: 'MLx・MEx のみ' }, { v: 'y', l: 'MLy・MEy のみ' }] },
      { h: '材料' },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'gam', label: '鉄筋コンクリートの単位重量', sym: 'γ', unit: 'kN/m3', def: 24 },
      { h: 'その他の設定' },
      { key: 'selfw', label: '基礎自重', type: 'sel', def: 'auto', options: [{ v: 'auto', l: '自動計算する' }, { v: 'none', l: 'NL に含む' }] },
      { key: 'subw', label: '応力計算時に基礎自重を', type: 'sel', def: '1', options: [{ v: '1', l: '引く' }, { v: '0', l: '引かない' }] },
      { key: 'ewt', label: '偏心距離の計算に基礎自重を', type: 'sel', def: '0', options: [{ v: '0', l: '考慮しない' }, { v: '1', l: '考慮する' }] },
      { key: 'bond', label: '付着の検定', type: 'sel', def: 'flex', options: [{ v: 'flex', l: '曲げ付着応力度（16.1）（16.3）' }, { v: 'avg', l: '平均付着応力度（16.2）（16.4）' }] },
      { key: 'hook', label: '鉄筋端のフック', type: 'sel', def: '0', options: [{ v: '0', l: 'なし' }, { v: '1', l: 'あり' }], show: function (v) { return v.bond === 'avg'; } },
      { h: '設計配筋' },
      { key: 'nx', label: 'X 方向 本数', unit: '本', def: 12 },
      { key: 'barx', label: 'X 方向 鉄筋径', type: 'bar', def: 'D19' },
      { key: 'ny', label: 'Y 方向 本数', unit: '本', def: 12 },
      { key: 'bary', label: 'Y 方向 鉄筋径', type: 'bar', def: 'D19' },
      { key: 'grade', label: '鉄筋材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: 'D16 以下 SD295・D19 以上 SD345' }, 'SD295', 'SD345', 'SD390', 'SD490'] }
    ],
    calc: function (v, K) {
      if (v.Lx <= 0 || v.Ly <= 0 || v.ax <= 0 || v.ay <= 0 || v.D1 <= 0 || v.D2 <= 0) K.stop('寸法を正の値で入力');
      if (v.D2 > v.D1) K.stop('D2 > D1 は未対応');
      if (v.ax >= v.Lx || v.ay >= v.Ly) K.stop('柱が基礎スラブより大きい');
      if (v.NL <= 0) K.stop('NL を正の値で入力');
      var bx = C.rc.bar(v.barx), by = C.rc.bar(v.bary);
      if (!bx || !by) K.stop('鉄筋径が不正（D10〜D51）');
      var Lx = v.Lx / 1000, Ly = v.Ly / 1000; // m
      var ecc = v.ecc === '1';
      var useX = v.biax !== 'y', useY = v.biax !== 'x';

      K.h('基礎自重');
      var A = K.v('底面積', 'A', Lx * Ly, 'm2', 'Lx·Ly', f(Lx) + '×' + f(Ly), 'A');
      var W = 0;
      if (v.selfw === 'auto') {
        if (v.Df > 0) {
          var g2 = K.v('平均単位重量', "γ'", (v.gam + 16) / 2, 'kN/m3', '(γ+16)/2', '(' + f(v.gam) + '+16)/2');
          W = K.v('基礎と埋戻し土の重量', "N'", g2 * A * v.Df / 1000, 'kN', "γ'·A·Df", f(g2) + '×' + f(A) + '×' + f(v.Df / 1000), 'W');
        } else {
          var Dm = K.v('基礎スラブの平均せい', 'D', (v.D1 + v.D2) / 2, 'mm', '(D1+D2)/2', '(' + f(v.D1) + '+' + f(v.D2) + ')/2');
          W = K.v('基礎スラブの重量', "N'", v.gam * A * Dm / 1000, 'kN', 'γ·A·D', f(v.gam) + '×' + f(A) + '×' + f(Dm / 1000), 'W');
        }
      } else K.note('基礎自重は NL に含む');
      var Zx = Ly * Lx * Lx / 6, Zy = Lx * Ly * Ly / 6;
      K.v('断面係数（X 方向の曲げ）', 'Zx', Zx, 'm3', 'Ly·Lx²/6', f(Ly) + '×' + f(Lx) + '²/6');
      K.v('断面係数（Y 方向の曲げ）', 'Zy', Zy, 'm3', 'Lx·Ly²/6', f(Lx) + '×' + f(Ly) + '²/6');

      // 鉄筋・許容応力度
      var gx = v.grade === 'auto' ? autoGrade(bx.name) : v.grade, gy = v.grade === 'auto' ? autoGrade(by.name) : v.grade;
      if (!C.rc.STEEL[gx] || !C.rc.STEEL[gy]) K.stop('鉄筋材料が未対応: ' + v.grade);
      var n = C.rc.n(v.Fc);

      var cases = [{ t: 'L', name: '長期', N: v.NL, Mx: v.MLx, My: v.MLy }];
      var hasS = v.NE !== 0 || v.MEx !== 0 || v.MEy !== 0;
      if (hasS && v.NL + v.NE > 0) cases.push({ t: 'S', name: '短期', N: v.NL + v.NE, Mx: v.MLx + v.MEx, My: v.MLy + v.MEy });
      else if (hasS) K.warn('NL+NE ≦ 0 のため短期は計算しない');

      cases.forEach(function (cs) {
        var T = cs.t, sfx = T;
        K.h(cs.name + '：接地圧（RC規準 20条 解説 (解 20.1)〜(解 20.6)）');
        var N = cs.N, SN = K.v('設計軸力＋基礎自重', 'ΣN', N + W, 'kN', 'N+N\'', f(N) + '+' + f(W), 'SN' + sfx);
        // 偏心による曲げ（M = e·N）を加える
        var Mx = 0, My = 0;
        if (ecc) {
          if (useX) Mx = K.v('X 方向の曲げ（偏心を含む）', 'Mx', cs.Mx + N * v.ex / 1000, 'kN·m', 'M + N·ex', f(cs.Mx) + '+' + f(N) + '×' + f(v.ex / 1000));
          if (useY) My = K.v('Y 方向の曲げ（偏心を含む）', 'My', cs.My + N * v.ey / 1000, 'kN·m', 'M + N·ey', f(cs.My) + '+' + f(N) + '×' + f(v.ey / 1000));
        } else K.note('偏心と曲げによる付加応力は考慮しない');
        var biax = Mx !== 0 && My !== 0;
        var Ne = (v.ewt === '1' && !biax) ? SN : N;
        var ex = Mx / Ne, ey = My / Ne;
        if (Mx !== 0) K.v('偏心距離 X', 'e_x', ex * 1000, 'mm', 'Mx/' + (Ne === SN ? 'ΣN' : 'N'), f(Mx) + '/' + f(Ne));
        if (My !== 0) K.v('偏心距離 Y', 'e_y', ey * 1000, 'mm', 'My/' + (Ne === SN ? 'ΣN' : 'N'), f(My) + '/' + f(Ne));
        if (Math.abs(ex) / Lx > 0.5 || Math.abs(ey) / Ly > 0.5) K.stop(cs.name + '：e/l > 1/2（転倒）');
        if (Math.abs(ex) / Lx > 1 / 6 + 1e-9 || Math.abs(ey) / Ly > 1 / 6 + 1e-9) K.stop(cs.name + '：e/l > 1/6（接地圧の一部が負）は未対応');
        var s0 = SN / A, sx = Math.abs(Mx) / Zx, sy = Math.abs(My) / Zy;
        var smax = K.v('最大接地圧', 'σmax', s0 + sx + sy, 'kN/m2', 'ΣN/A + Mx/Zx + My/Zy', f(SN) + '/' + f(A) + '+' + f(Math.abs(Mx)) + '/' + f(Zx) + '+' + f(Math.abs(My)) + '/' + f(Zy), 'smax' + sfx);
        var smin = K.v('最小接地圧', 'σmin', s0 - sx - sy, 'kN/m2', 'ΣN/A − Mx/Zx − My/Zy', '', 'smin' + sfx);
        if (smin < 0) K.stop(cs.name + '：二軸曲げで接地圧が負は未対応');
        if (v.fe > 0) {
          var fea = T === 'S' ? 2 * v.fe : v.fe;
          K.check(cs.name + ' 接地圧', smax, fea, 'kN/m2', { key: 'sig' + sfx, sym: 'σmax/' + (T === 'S' ? '2fe' : 'fe') });
        }

        // 設計用の地反力（自重分を引く）
        var w0 = v.subw === '1' && v.selfw === 'auto' ? W / A : 0;
        if (w0) K.v('差し引く基礎自重分', 'w', w0, 'kN/m2', "N'/A", f(W) + '/' + f(A));
        var q0 = s0 - w0; // 平均の地反力
        var ft = { x: C.rc.ft(gx, bx.name, T), y: C.rc.ft(gy, by.name, T) };
        var fs = C.rc.fs(v.Fc, T), fc = C.rc.fc(v.Fc, T), fa = C.rc.fa(v.Fc, false, T);

        // 方向ごとの応力・断面（X 方向：X 方向断面＝Y 軸まわりの曲げ、幅 Ly）
        [['x', Lx, Ly, v.ax, v.ex, Mx, v.nx, bx, gx], ['y', Ly, Lx, v.ay, v.ey, My, v.ny, by, gy]].forEach(function (a) {
          var dir = a[0], L = a[1], B = a[2], ac = a[3] / 1000, e0 = a[4] / 1000, M = a[5], nb = a[6], bar = a[7], gr = a[8];
          var D = dir.toUpperCase();
          K.h(cs.name + '：' + D + ' 方向の設計応力（柱面の外側の外力、20条 1(1)）');
          var I = B * L * L * L / 12; // m4
          var k = M / I; // q(x) = q0 + k·x （x は図心から）
          // 柱面の位置
          var xr = e0 + ac / 2, xl = e0 - ac / 2;
          function seg(x1, x2, face) { // x1..x2 の区間の合力と柱面まわりのモーメント（幅 B）
            var Q = B * (q0 * (x2 - x1) + k * (x2 * x2 - x1 * x1) / 2);
            var Mm = B * (q0 * ((x2 - face) * (x2 - face) - (x1 - face) * (x1 - face)) / 2 + k * ((Math.pow(x2, 3) - Math.pow(x1, 3)) / 3 - face * (x2 * x2 - x1 * x1) / 2));
            return { Q: Math.abs(Q), M: Math.abs(Mm), l: Math.abs(x2 - x1) };
          }
          var R = seg(xr, L / 2, xr), Lf = seg(-L / 2, xl, xl);
          var use = R.M >= Lf.M ? R : Lf, side = R.M >= Lf.M ? '正側' : '負側';
          var c = use.l;
          K.v('柱面から端部までの長さ（' + side + '）', 'l', c * 1000, 'mm', k === 0 ? '(L−a)/2' : 'L/2 ∓ e − a/2', k === 0 ? '(' + f(L * 1000) + '−' + f(ac * 1000) + ')/2' : '');
          var Md = K.v('設計曲げモーメント', 'M', use.M, 'kN·m', k === 0 ? 'q·B·l²/2' : '∫ q(x)·B·(x−x₀)dx', k === 0 ? f(q0) + '×' + f(B) + '×' + f(c) + '²/2' : 'q(x) = ' + f(q0) + ' + ' + f(k) + '·x', 'M' + D + sfx);
          var Qd = K.v('設計せん断力', 'Q', use.Q, 'kN', k === 0 ? 'q·B·l' : '∫ q(x)·B dx', k === 0 ? f(q0) + '×' + f(B) + '×' + f(c) : '', 'Q' + D + sfx);
          if (use.l <= 0) K.stop('柱面が基礎スラブの外');

          K.h(cs.name + '：' + D + ' 方向の断面算定');
          var d = K.v('有効せい（柱面）', 'd', v.D1 - v.dt, 'mm', 'D1 − dt', f(v.D1) + '−' + f(v.dt));
          var j = K.v('応力中心距離', 'j', 7 / 8 * d, 'mm', '7/8·d', '7/8×' + f(d));
          var b = B * 1000;
          var at = K.v('必要鉄筋断面積', 'at', Md * 1e6 / (ft[dir] * j), 'mm2', 'M/(ft·j)　(13.1)', f(Md) + '×10⁶/(' + f(ft[dir]) + '×' + f(j) + ')', 'at' + D + sfx);
          var ag = K.v('設計配筋の断面積 ' + nb + '-' + bar.name + '（' + gr + '）', 'a', nb * bar.a, 'mm2', 'n·a1', nb + '×' + f(bar.a));
          // 釣り合い鉄筋比（単筋）
          var xn1 = 1 / (1 + ft[dir] / (n * fc)), ptb = xn1 * fc / (2 * ft[dir]);
          var ptr = at / (b * d);
          if (ptr > ptb) K.stop(D + ' 方向：必要鉄筋比 ' + f(ptr * 100) + '% が釣合い鉄筋比 ' + f(ptb * 100) + '% を超える');
          K.check(D + ' 方向 曲げ（' + cs.name + '）', at, ag, 'mm2', { key: 'rM' + D + sfx, sym: 'at/a' });
          var tau = K.v('せん断応力度', 'τ', Qd * 1000 / (b * j), 'N/mm2', 'Q/(l·j)　(20.1)', f(Qd) + '×10³/(' + f(b) + '×' + f(j) + ')');
          K.check(D + ' 方向 せん断（' + cs.name + '）', tau, fs, 'N/mm2', { key: 'rQ' + D + sfx, sym: 'τ/fs' });
          var psi = nb * bar.psi;
          var cv = v.dt - bar.d / 2, fab = fa * (cv < 1.5 * bar.d ? cv / (1.5 * bar.d) : 1);
          K.v('許容付着応力度', 'fa', fab, 'N/mm2', (T === 'S' ? '1.5×' : '') + 'min(Fc/10, 1.35+Fc/25)' + (cv < 1.5 * bar.d ? '×c/(1.5db)' : '') + '　表6.3', '');
          if (v.bond === 'flex') {
            var ta = K.v('曲げ付着応力度', 'τa1', Qd * 1000 / (psi * j), 'N/mm2', 'Q/(Σψ·j)　(16.' + (T === 'L' ? '1' : '3') + ')', f(Qd) + '×10³/(' + f(psi) + '×' + f(j) + ')');
            K.check(D + ' 方向 付着（' + cs.name + '）', ta, fab, 'N/mm2', { key: 'rB' + D + sfx, sym: 'τa1/fa' });
          } else {
            var hook = v.hook === '1';
            var ld = K.v('付着長さ', 'ld', c * 1000 - 70 - (hook ? 3.5 * bar.d : 0), 'mm', hook ? 'l − 70 − 3.5db（折曲げ開始点まで）' : 'l − 70', f(c * 1000) + '−70' + (hook ? '−3.5×' + f(bar.d) : ''));
            var sg = K.v('鉄筋の存在応力度', 'σt', Md * 1e6 / (ag * j) * (hook ? 2 / 3 : 1), 'N/mm2', 'M/(a·j)' + (hook ? '×2/3' : ''), f(Md) + '×10⁶/(' + f(ag) + '×' + f(j) + ')' + (hook ? '×2/3' : ''));
            var noCr = tau <= C.rc.fs(v.Fc, 'L') + 1e-12, lde = noCr ? ld : ld - d;
            if (!(lde > 0)) K.stop(D + ' 方向：ld − d ≦ 0');
            var ta2 = K.v('平均付着応力度', 'τa2', sg * bar.d / (4 * lde), 'N/mm2', 'σt·db/(4(ld − d))　(16.' + (T === 'L' ? '2' : '4') + ')' + (noCr ? '、τ ≦ 長期 fs のため d=0' : ''),
              f(sg) + '×' + f(bar.d) + '/(4×' + f(lde) + ')');
            K.check(D + ' 方向 付着（' + cs.name + '）', ta2, 0.8 * fab, 'N/mm2', { key: 'rB' + D + sfx, sym: 'τa2/0.8fa' });
          }
        });

        K.h(cs.name + '：パンチングシア（20条 1(2)）');
        var d0 = v.D1 - v.dt, j0 = 7 / 8 * d0;
        var b0 = K.v('算定断面の延べ幅', 'b0', 2 * (v.ax + v.ay) + Math.PI * d0, 'mm', '2(ax+ay) + π·d', '2×(' + f(v.ax) + '+' + f(v.ay) + ')+π×' + f(d0));
        var A0 = K.v('算定断面の内側の面積', 'A0', (v.ax * v.ay + (v.ax + v.ay) * d0 + Math.PI * d0 * d0 / 4) / 1e6, 'm2', 'ax·ay + (ax+ay)·d + π·d²/4', '');
        var QP = K.v('設計用せん断力', 'QPD', q0 * (A - A0), 'kN', 'q·(A − A0)', f(q0) + '×(' + f(A) + '−' + f(A0) + ')', 'QPD' + sfx);
        var QPA = K.v('許容せん断力', 'QPA', 1.5 * b0 * j0 * fs / 1000, 'kN', '1.5·b0·j·fs　(20.2)', '1.5×' + f(b0) + '×' + f(j0) + '×' + f(fs) + '/10³', 'QPA' + sfx);
        K.check('パンチング（' + cs.name + '）', QP, QPA, 'kN', { key: 'rP' + sfx, sym: 'QPD/QPA' });
      });
    },
    excel: [
      {
        id: 'w9a310da5', label: 'フーチングの設計.xls（独立基礎 1 行目）', sheet: '独立基礎',
        set: function (v) {
          var b = C.rc.bar(v.barx);
          return { D28: v.NL, E28: v.NL + v.NE, F28: v.Lx, G28: v.D1, H28: v.ax, I28: v.Fc, J28: v.nx, K28: v.barx, Z28: b ? v.nx * b.a / 100 : 0 };
        },
        get: [
          { key: 'MXL', cell: 'Q28', label: '長期 設計曲げ ML', unit: 'kN·m' },
          { key: 'QXL', cell: 'R28', label: '長期 設計せん断 QL', unit: 'kN' },
          { key: 'MXS', cell: 'V28', label: '短期 設計曲げ MS', unit: 'kN·m' },
          { key: 'QXS', cell: 'W28', label: '短期 設計せん断 QS', unit: 'kN' }
        ],
        note: 'エクセルは M=N(B−Dc)/4、Q=N/2 の略算'
      },
      {
        id: 'wa1c5b840', label: '独立基礎の接地圧.xls（独立基礎）', sheet: '独立基礎',
        set: function (v) {
          var auto = v.selfw === 'auto';
          return { C22: v.Lx / 1000, D22: v.Ly / 1000, E22: !auto ? 0 : v.Df > 0 ? v.Df / 2000 : (v.D1 + v.D2) / 2000, F22: v.gam, H22: auto && v.Df > 0 ? v.Df / 2000 : 0, I22: 16, C29: v.NL, D29: 0, E29: v.MLx, F29: 0, E52: v.ex / 1000, F52: 0, I64: '=G64' };
        },
        get: [{ key: 'smaxL', cell: 'E75', label: '長期 最大接地圧', unit: 'kN/m2' }],
        note: 'X 方向の一軸曲げのみ。I64 は =G64 に置換'
      }
    ]
  });
})();
