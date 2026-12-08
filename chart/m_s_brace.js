/* S：ブレース接合部の設計（チャート8 マニュアル 4-15）
 * 技術基準解説書 付録1-2.4(2) (付1.2-6)〜(付1.2-12)：Aj・σu ≧ α・Ag・F
 * 断面積 Ag と突出脚の無効部分 h（付表1.2-1）は鋼材表・付表から入力する（形鋼の断面表は持たない）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var SB = { F8T: 800, F10T: 1000, F11T: 1100 };
  var GR = { '400N級': [235, 400], '490N級': [325, 490] };


  // ---- 部材図用の作図部品（このファイル内だけで使う）
  function figKit() {
    var G = CHART.fig, T = G.T, L = G.L, R = G.R, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1', k = {};
    k.r = function (x) { return Math.round(x * 10) / 10; };
    k.g = function (x) { return String(Math.round(x * 100) / 100); };
    k.ar = function (x1, y1, x2, y2, w) {
      var a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), s = Math.sin(a), h = 8, b = 3.5;
      return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + k.r(x2) + ' ' + k.r(y2) + 'L' + k.r(x2 - h * c + b * s) + ' ' + k.r(y2 - h * s - b * c) + 'L' + k.r(x2 - h * c - b * s) + ' ' + k.r(y2 - h * s + b * c) + 'Z', { fill: INK, w: 0.5 });
    };
    k.pin = function (x, y) { return P('M' + x + ' ' + y + 'L' + (x - 8) + ' ' + (y + 13) + 'H' + (x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); };
    k.roller = function (x, y) { return P('M' + x + ' ' + y + 'L' + (x - 8) + ' ' + (y + 11) + 'H' + (x + 8) + 'Z', { fill: '#fff' }) + G.C(x - 4, y + 14, 2.5) + G.C(x + 4, y + 14, 2.5) + L(x - 12, y + 17, x + 12, y + 17); };
    k.wallL = function (x, y, h) { var s = L(x, y - h, x, y + h, { w: 2 }); for (var i = -h; i < h; i += 6) s += L(x, y + i, x - 6, y + i + 6, { w: 0.8 }); return s; };
    k.hatchB = function (x1, x2, y) { var s = L(x1, y, x2, y, { w: 2 }); for (var i = x1; i < x2; i += 6) s += L(i, y, i - 5, y + 6, { w: 0.8 }); return s; };
    // H 形断面（左上 x0,y0・寸法は描画単位）
    k.hsec = function (x0, y0, H, B, tw, tf) {
      var cx = x0 + B / 2, r = k.r;
      return P('M' + r(x0) + ' ' + r(y0) + 'h' + r(B) + 'v' + r(tf) + 'H' + r(cx + tw / 2) + 'V' + r(y0 + H - tf) + 'H' + r(x0 + B) + 'v' + r(tf) + 'H' + r(x0) + 'v' + r(-tf) + 'H' + r(cx - tw / 2) + 'V' + r(y0 + tf) + 'H' + r(x0) + 'Z', { fill: FILL });
    };
    // 梁の線モデル（連続スパン／片持ち）o: { n, labels, w, P, cant, title }
    k.beam = function (o) {
      var n = o.n || 1, x1 = 40, x2 = o.cant ? 320 : 340, y = 66, s = '', i, xs = [];
      for (i = 0; i <= n; i++) xs.push(x1 + (x2 - x1) * i / n);
      if (o.w) { for (i = 0; i <= 10; i++) { var xa = x1 + (x2 - x1) * i / 10; s += k.ar(xa, y - 30, xa, y - 3, 1); } s += L(x1, y - 30, x2, y - 30, { w: 1 }) + T((x1 + x2) / 2, y - 36, o.w); }
      if (o.P) { for (i = 0; i < n; i++) { var xp = o.cant ? x2 : (xs[i] + xs[i + 1]) / 2; s += k.ar(xp, y - 52, xp, y - 3, 2) + T(xp + 6, y - 46, o.P, { a: 'start' }); } }
      s += R(x1, y - 3, x2 - x1, 6, { fill: FILL });
      if (o.cant) s += k.wallL(x1, y, 22);
      else xs.forEach(function (x, j) { s += j === 0 ? k.pin(x, y + 3) : k.roller(x, y + 3); });
      for (i = 0; i < n; i++) s += G.dimH(xs[i], xs[i + 1], y + 48, (o.labels && o.labels[i]) || '');
      return { title: o.title || '梁のモデル', svg: G.svg(380, y + 62, s) };
    };
    // 断面図に荷重方向の矢印を足す（dir: 'v' 鉛直 / 'h' 水平）
    k.addArrow = function (fig, dir, label) {
      var m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(fig.svg); if (!m) return fig;
      var W = +m[1], H = +m[2], cx = W - 52, cy = H / 2 + 6, b;
      b = dir === 'v' ? k.ar(cx, cy - 26, cx, cy + 22) + T(cx, cy + 38, label, { size: 10.5 }) : k.ar(cx - 26, cy, cx + 24, cy) + T(cx, cy + 18, label, { size: 10.5 });
      return { title: fig.title, svg: fig.svg.replace('</svg>', b + '</svg>') };
    };
    // 合成梁の断面（H 形鋼＋スラブ＋スタッド）o: { name, aL, aR, t, hd, st: { rows, g, d } }
    k.comp = function (o) {
      var p = CHART.steel && CHART.steel.get ? CHART.steel.get(o.name) : null, s = '', r = k.r;
      if (!p || p.kind !== 'H') return null;
      var kk = Math.min(150 / p.H, 0.6), cx = 190, ys = 36, t = (o.t || 100) * kk, hd = (o.hd || 0) * kk, yb = ys + t + hd, bw = p.B * kk, hh = p.H * kk;
      var x1 = 40, x2 = 340;
      s += P('M' + x1 + ' ' + ys + 'H' + x2 + 'V' + r(ys + t) + 'H' + x1 + 'Z', { fill: '#f4f1ea', w: 1.2 });
      [x1, x2].forEach(function (x, i) { var d = i ? 1 : -1; s += L(x + d * 4, ys - 3, x - d * 4, ys + t / 2, { w: 0.8 }) + L(x - d * 4, ys + t / 2, x + d * 4, ys + t + 3, { w: 0.8 }); });
      s += k.hsec(cx - bw / 2, yb, hh, bw, Math.max(2, p.tw * kk), Math.max(2, p.tf * kk));
      if (o.st) {
        var rows = Math.max(1, +o.st.rows || 1), gg = (+o.st.g || 100) * kk, dd = Math.max(2.5, (+o.st.d || 19) * kk), sh = hd + t * 0.75 + 0;
        for (var i = 0; i < rows; i++) {
          var xs = rows === 1 ? cx : cx - gg * (rows - 1) / 2 + gg * i;
          s += R(xs - dd / 2, yb - sh, dd, sh, { fill: '#fff', w: 0.9 }) + R(xs - dd * 0.9, yb - sh - 2.5, dd * 1.8, 2.5, { fill: INK });
        }
        if (rows >= 2) s += G.dimH(cx - gg * (rows - 1) / 2, cx + gg * (rows - 1) / 2, yb + hh + 16, 'g = ' + o.st.g);
      }
      s += G.dimV(x2 + 12, ys, ys + t, 't = ' + o.t);
      if (o.hd > 0) s += G.dimV(x2 + 12, ys + t, yb, "t' = " + o.hd);
      s += G.dimV(cx + bw / 2 + 24, yb, yb + hh, 'H = ' + p.H) + T(x1 + 4, yb + 14, p.name, { a: 'start', size: 10.5 });
      s += T(x1 + 2, ys - 8, o.aL > 0 ? '左 a1 = ' + o.aL + ' m' : '左：スラブなし', { a: 'start', size: 10.5 }) + T(x2 - 2, ys - 8, o.aR > 0 ? '右 a2 = ' + o.aR + ' m' : '右：スラブなし', { a: 'end', size: 10.5 }) + T(cx, ys - 22, 'a1・a2：隣の梁との内法', { size: 10, c: MUTE });
      return { title: o.title || '合成梁の断面', svg: G.svg(380, yb + hh + 30, s) };
    };
    return k;
  }

  C.register({
    id: 's_brace', group: 'S', no: '4-15', title: 'ブレース接合部の設計（保有耐力接合）',
    ref: '技術基準解説書 付録1-2.4(2)（付1.2-6）〜（付1.2-12）・付表1.2-1',
    figure: function (v) {
      var G = CHART.fig, kt = figKit(), T = G.T, L = G.L, s = '', i, j, out = [];
      var nr = +v.nr || 1, n = Math.max(1, +v.n || 1), per = Math.ceil(n / nr), p = v.p || 60, g = v.g || 70, be = v.be || 40, ge = v.ge || 40, d = v.d || 20;
      var span = (per - 1) * p + be + ge, kk = Math.min(1.1, 170 / span), xb0 = 150, yc = 100;
      var gh = Math.max((nr - 1) * g + 90, 90) * kk, bh = ((nr - 1) * g + 60) * kk;
      var xl = xb0 + (per - 1) * p * kk, xg0 = xb0 - ge * kk, xbe = xl + be * kk, xw = xbe + 40;
      s += G.R(xg0, yc - gh / 2, xw - xg0, gh, { fill: '#f4f1ea', w: 1.4 });
      s += G.R(14, yc - bh / 2, xbe - 14, bh, { fill: '#e9edf1', w: 1.4 });
      for (i = 0; i < nr; i++) for (j = 0; j < per; j++) {
        var bx = xb0 + j * p * kk, by = nr === 1 ? yc : yc - (nr - 1) * g * kk / 2 + i * g * kk;
        s += G.C(bx, by, Math.max(3.5, d * kk / 2), { fill: '#fff' }) + L(bx - 3, by - 3, bx + 3, by + 3, { w: 0.7 }) + L(bx - 3, by + 3, bx + 3, by - 3, { w: 0.7 });
      }
      s += L(xw, yc - gh / 2, xw, yc + gh / 2, { w: 4 }) + T(xw + 6, yc - gh / 2 + 12, '溶接（隅肉 S = ' + v.S + '）', { a: 'start', size: 10 }) + T(xw + 6, yc - gh / 2 + 26, 'L1 = ' + v.L1 + ' ・ L2 = ' + v.L2, { a: 'start', size: 10 });
      s += kt.ar(40, yc - bh / 2 - 12, 8, yc - bh / 2 - 12, 2) + T(44, yc - bh / 2 - 8, 'ブレース軸力 N', { a: 'start', size: 10.5 });
      s += T(24, yc + 4, v.type.replace(/（.*/, ''), { a: 'start', size: 10.5 });
      s += T(xw + 6, yc - gh / 2 + 40, 'ガセット tg = ' + v.tg, { a: 'start', size: 10 });
      if (per > 1) s += G.dimH(xb0, xb0 + p * kk, yc + gh / 2 + 16, 'p = ' + p);
      if (nr > 1) s += G.dimV(xb0 - 10, yc - (nr - 1) * g * kk / 2, yc + (nr - 1) * g * kk / 2, 'g = ' + g);
      var dU = function (x1, x2, y, lab) { return G.L(x1, y, x2, y, { w: 0.8 }) + G.L(x1, y - 4, x1, y + 4, { w: 0.8 }) + G.L(x2, y - 4, x2, y + 4, { w: 0.8 }) + G.T((x1 + x2) / 2, y - 8, lab, { size: 10.5 }); };
      s += dU(xl, xbe, yc - gh / 2 - 8, 'be = ' + be) + dU(xg0, xb0, yc - gh / 2 - 8, 'ge = ' + ge);
      s += T(xg0, yc + gh / 2 + 38, 'ボルト ' + v.bmat + ' M' + d + ' × ' + n + ' 本（' + nr + ' 列 × ' + per + ' 本）', { a: 'start', size: 10.5 });
      out.push({ title: 'ブレース接合部（ボルト配置とガセット）', svg: G.svg(Math.max(380, xw + 150), yc + gh / 2 + 52, s) });
      // 断面
      var s2 = '', xg = 170, tg = Math.max(8, v.tg * 1.2), tb = Math.max(6, v.t * 1.2), both = (+v.m >= 2) || /2/.test(v.type), ty = v.type.replace(/（.*/, ''), y0 = 30, hh = 100;
      s2 += G.R(xg, y0 - 6, tg, hh + 12, { fill: '#e9edf1', w: 1.2 });
      function member(side) { // side: -1 左 / +1 右
        var x = side < 0 ? xg - tb : xg + tg, t = '';
        if (/FB/.test(ty)) t += G.R(x, y0, tb, hh, { fill: '#e9edf1' });
        else if (/L/.test(ty)) t += G.R(x, y0, tb, hh, { fill: '#e9edf1' }) + G.R(side < 0 ? x - 40 : x + tb, y0 + hh - tb, 40, tb, { fill: '#e9edf1' });
        else t += G.R(x, y0, tb, hh, { fill: '#e9edf1' }) + G.R(side < 0 ? x - 34 : x + tb, y0, 34, tb, { fill: '#e9edf1' }) + G.R(side < 0 ? x - 34 : x + tb, y0 + hh - tb, 34, tb, { fill: '#e9edf1' });
        return t;
      }
      s2 += member(-1); if (both) s2 += member(1);
      var bl = tb * (both ? 2 : 1) + tg + 28, bx0 = xg - tb - 14;
      s2 += G.R(bx0, y0 + hh / 2 - 3, bl, 6, { fill: '#fff', w: 1 }) + G.R(bx0 - 6, y0 + hh / 2 - 8, 6, 16, { fill: '#1f2a33' }) + G.R(bx0 + bl, y0 + hh / 2 - 8, 6, 16, { fill: '#1f2a33' });
      s2 += T(14, y0 - 12, 'ブレース ' + ty + '：板厚 ' + v.t + (both ? '（両側）' : ''), { a: 'start', size: 10.5 }) + T(xg + tg + 60, y0 + 40, 'ガセット tg = ' + v.tg, { a: 'start', size: 10.5 }) + T(xg + tg + 60, y0 + 54, 'せん断面 m = ' + v.m, { a: 'start', size: 10.5 });
      out.push({ title: '接合部の断面（ボルト 1 本あたりのせん断面）', svg: G.svg(380, y0 + hh + 30, s2) });
      return out;
    },
    inputs: [
      { h: 'ブレース' },
      { key: 'type', label: '種別', type: 'sel', options: ['FB（平鋼・鋼板）', 'L', '2L', '[', '2['], def: 'FB（平鋼・鋼板）' },
      { key: 'Ag', label: '全断面積（2L・2[ は 2 本分）', sym: 'Ag', unit: 'cm2', def: 32 },
      { key: 't', label: '接合部の板厚（1 本）', sym: 't', unit: 'mm', def: 16 },
      { key: 'h', label: '突出脚の無効部分の幅（付表1.2-1、1 本）', sym: 'h', unit: 'mm', def: 0, show: function (v) { return !/FB/.test(v.type); } },
      { key: 'gr', label: 'ブレースの鋼材', type: 'sel', options: ['400N級', '490N級'], def: '400N級' },
      { key: 'alpha', label: '安全率', sym: 'α', def: 1.2 },
      { h: 'ボルト' },
      { key: 'bmat', label: '高力ボルト', type: 'sel', options: ['F8T', 'F10T', 'F11T'], def: 'F10T' },
      { key: 'n', label: '総本数', sym: 'n', unit: '本', def: 8 },
      { key: 'd', label: '径', sym: 'd', unit: 'mm', def: 20 },
      { key: 'nr', label: '列数（応力方向に並ぶ列）', type: 'sel', options: ['1', '2'], def: '2' },
      { key: 'm', label: 'せん断面の数', sym: 'm', def: 1 },
      { key: 'p', label: 'ピッチ', sym: 'p', unit: 'mm', def: 60 },
      { key: 'g', label: '列の間隔（2 列のとき）', sym: 'g', unit: 'mm', def: 70 },
      { key: 'be', label: 'はしあき（ブレース側）', sym: 'be', unit: 'mm', def: 40 },
      { key: 'ge', label: 'はしあき（ガセット側）', sym: 'ge', unit: 'mm', def: 40 },
      { key: 'thr', label: 'ねじ部がせん断面にかかる', type: 'sel', options: ['しない', 'する'], def: 'しない' },
      { h: 'ガセットプレート' },
      { key: 'tg', label: '厚さ', sym: 'tg', unit: 'mm', def: 16 },
      { key: 'ggr', label: 'ガセットの鋼材', type: 'sel', options: ['400N級', '490N級'], def: '400N級' },
      { key: 'L1', label: '溶接長さ L1', unit: 'mm', def: 300 },
      { key: 'L2', label: '溶接長さ L2', unit: 'mm', def: 300 },
      { key: 'S', label: '隅肉サイズ（両面）', sym: 'S', unit: 'mm', def: 12 }
    ],
    calc: function (v, K) {
      var nm = /^2/.test(v.type) ? 2 : 1, nr = +v.nr;
      var Ag = v.Ag * 100, t = v.t, dh = v.d + 2;
      var F = GR[v.gr][0], su = GR[v.gr][1], sug = GR[v.ggr][1], sB = SB[v.bmat];
      if (!(Ag > 0 && t > 0 && v.n > 0 && v.d > 0)) K.stop('断面積・板厚・ボルトが未入力');
      if (v.n % nr) K.stop('ボルト本数が列数で割り切れない');
      if (v.m < 1) K.stop('せん断面の数は 1 以上');
      var nl = v.n / nr; // 1 列の本数
      K.h('必要強度（付1.2-6）');
      var req = K.v('必要強度', 'α・Ag・F', v.alpha * Ag * F / 1e3, 'kN', 'α・Ag・F', f(v.alpha) + '×' + f(Ag) + '×' + F + '×10⁻³', 'req');

      K.h('1. ブレース端部の破断（付1.2-7・付1.2-12）');
      var Ad = K.v('ボルト穴の欠損', 'Ad', nm * nr * dh * t, 'mm2', '材数×列数×(d+2)×t', nm + '×' + nr + '×' + f(dh) + '×' + f(t));
      var dA = K.v('突出脚の無効部分', 'ΔA', nm * (v.h || 0) * t, 'mm2', 'h・t（付表1.2-1）', nm + '×' + f(v.h || 0) + '×' + f(t));
      var A1 = K.v('有効断面積', 'A1', Ag - Ad - dA, 'mm2', 'Ag − Ad − ΔA', f(Ag) + '−' + f(Ad) + '−' + f(dA));
      var P1 = K.v('破断強度', 'A1・σu', A1 * su / 1e3, 'kN', 'A1・σu', f(A1) + '×' + su + '×10⁻³', 'P1');
      K.check('ブレース端部 必要強度/破断強度', req, P1, 'kN', { key: 'r1' });

      K.h('2. 接合部ボルトの破断（付1.2-8）');
      var AB = Math.PI * v.d * v.d / 4 * (v.thr === 'する' ? 0.75 : 1);
      var A2 = K.v('ボルトのせん断断面積', 'A2', v.n * v.m * AB, 'mm2', 'n・m・AB' + (v.thr === 'する' ? '（×0.75 ねじ部）' : ''), v.n + '×' + f(v.m) + '×' + f(AB));
      var P2 = K.v('破断強度', '0.75・A2・σB', 0.75 * A2 * sB / 1e3, 'kN', '0.75・A2・σB', '0.75×' + f(A2) + '×' + sB + '×10⁻³', 'P2');
      K.check('ボルト 必要強度/破断強度', req, P2, 'kN', { key: 'r2' });

      K.h('3. ボルトのはしあき部の破断（付1.2-9）');
      var A3a = K.v('ブレース側', '1A3', v.n * v.be * t * nm, 'mm2', 'n・e・t（2L・2[ は ×2）', v.n + '×' + f(v.be) + '×' + f(t) + (nm > 1 ? '×2' : ''));
      var P3a = K.v('破断強度（ブレース側）', '1A3・σu', A3a * su / 1e3, 'kN', '', f(A3a) + '×' + su + '×10⁻³', 'P3a');
      K.check('はしあき（ブレース側）', req, P3a, 'kN', { key: 'r3a' });
      var A3b = K.v('ガセット側', '2A3', v.n * v.ge * v.tg, 'mm2', 'n・e・tg', v.n + '×' + f(v.ge) + '×' + f(v.tg));
      var P3b = K.v('破断強度（ガセット側）', '2A3・σu', A3b * sug / 1e3, 'kN', '', f(A3b) + '×' + sug + '×10⁻³', 'P3b');
      K.check('はしあき（ガセット側）', req, P3b, 'kN', { key: 'r3b' });

      K.h('4. ガセットプレートの破断（付1.2-10）');
      var l1 = K.v('応力方向の両端ボルト間距離', 'l1', (nl - 1) * v.p, 'mm', '(1 列の本数 − 1)・p', '(' + nl + '−1)×' + f(v.p));
      var l2 = K.v('応力直交方向の両端ボルト間距離', 'l2', (nr - 1) * v.g, 'mm', '(列数 − 1)・g', '(' + nr + '−1)×' + f(v.g));
      var Adg = nr * dh * v.tg;
      var A4 = K.v('有効断面積', 'A4', (2 / Math.sqrt(3) * l1 + l2) * v.tg - Adg, 'mm2', '(2/√3・l1 + l2)・tg − Ad', '(2/√3×' + f(l1) + '+' + f(l2) + ')×' + f(v.tg) + '−' + f(Adg));
      var P4 = K.v('破断強度', 'A4・σu', A4 * sug / 1e3, 'kN', '', f(A4) + '×' + sug + '×10⁻³', 'P4');
      K.check('ガセットプレート', req, P4, 'kN', { key: 'r4' });

      K.h('5. 溶接部の破断（付1.2-11a、両面隅肉）');
      var le = K.v('隅肉溶接の有効長さ', 'le', v.L1 + v.L2 - 2 * v.S, 'mm', 'L1 + L2 − 2S', f(v.L1) + '+' + f(v.L2) + '−2×' + f(v.S));
      var A5 = K.v('溶接部の有効断面積', 'A5', 2 * 0.7 * v.S * le, 'mm2', '2・0.7S・le', '2×0.7×' + f(v.S) + '×' + f(le));
      var P5 = K.v('破断強度', 'A5・σu/√3', A5 * sug / Math.sqrt(3) / 1e3, 'kN', 'A5・σu/√3（σu はガセット）', f(A5) + '×' + sug + '/√3×10⁻³', 'P5');
      K.check('溶接部', req, P5, 'kN', { key: 'r5' });
    },
    excel: [
      { id: 'w9611f71e', label: 'ブレース保有耐力接合の検討.xls', sheet: 'ブレース保有耐力接合',
        set: function (v) {
          var nm = /^2/.test(v.type) ? 2 : 1, F = GR[v.gr][0], su = GR[v.gr][1], sug = GR[v.ggr][1];
          var AB = Math.PI * v.d * v.d / 4 * (v.thr === 'する' ? 0.75 : 1);
          var le = v.L1 + v.L2 - 2 * v.S;
          return { D5: v.Ag, D6: F / 10, K7: su / 10, D9: (nm * (+v.nr) * (v.d + 2) * v.t + nm * (v.h || 0) * v.t) / 100, D11: v.n, D12: v.m, D13: AB / 100, K13: SB[v.bmat] / 10,
            D14: v.be / 10, D15: v.t * nm / 10, D16: v.ge / 10, D17: v.tg / 10, K20: su / 10, K26: sug / 10, D18: (v.n / v.nr - 1) * v.p / 10, K32: sug / 10, K37: 2 * 0.7 * v.S * le / 100, K38: sug / 10 };
        },
        get: [{ key: 'req', cell: 'D7', label: '必要強度', unit: 'kN' }, { key: 'P1', cell: 'K8', label: '端部', unit: 'kN' }, { key: 'P2', cell: 'K14', label: 'ボルト', unit: 'kN' },
          { key: 'P3a', cell: 'K21', label: 'はしあき ブレース側', unit: 'kN' }, { key: 'P3b', cell: 'K27', label: 'はしあき ガセット側', unit: 'kN' },
          { key: 'P4', cell: 'K33', label: 'ガセット', unit: 'kN' }, { key: 'P5', cell: 'K39', label: '溶接部', unit: 'kN' }],
        note: 'ガセットの差はエクセル K31 の式の誤り（照合メモ 2）。' },
      { id: 'w8d1a46d9', label: '保有耐力接合.xls（ブレース）', sheet: 'ブレース',
        set: function (v) {
          var nm = /^2/.test(v.type) ? 2 : 1;
          return { F12: GR[v.gr][0] / 10, F13: GR[v.gr][1] / 10, F14: v.Ag, F15: v.t * nm / 10, F16: v.n, F17: v.d, F20: SB[v.bmat] / 10, F21: v.tg / 10, F22: GR[v.ggr][1] / 10,
            F23: (nm * (+v.nr) * (v.d + 2) * v.t + nm * (v.h || 0) * v.t) / 100, F24: v.be / 10, F25: (v.n / v.nr - 1) * v.p / 10, F26: (v.nr - 1) * v.g / 10, D45: v.alpha };
        },
        get: [{ key: 'req', cell: 'E41', label: '必要強度', unit: 'kN' }, { key: 'P1', cell: 'G54', label: '端部', unit: 'kN' }, { key: 'P2', cell: 'G62', label: 'ボルト（m=1 固定）', unit: 'kN' },
          { key: 'P3a', cell: 'G72', label: 'はしあき ブレース側', unit: 'kN' }, { key: 'P3b', cell: 'G80', label: 'はしあき ガセット側', unit: 'kN' }, { key: 'P4', cell: 'G89', label: 'ガセット', unit: 'kN' }],
        note: 'エクセルは m = 1 固定、ガセット側のはしあき・欠損にブレース側の値を流用（照合メモ 3）。' }
    ]
  });
})();
