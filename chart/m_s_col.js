/* Sチャート 4-7 柱の設計（S規準 2005）
 * チャート8 マニュアル 4-7 の方法：
 *   fc は (5.3)(5.4)（λ は lkx/i・lky/i の大きい方、全断面積）、H の強軸 fb は (5.7)〜(5.9)（C は柱頭・柱脚の曲げから、単曲率／複曲率を指定）。
 *   検定：圧縮 max(σc/fc + σb/fb, (σb - σc)/ft)、引張 (σt + σb)/ft。二軸曲げを考慮すると直交方向の長期 σb/fb を加算。
 *   短期は正加力 (NL+NE, ML+ME) と負加力 (NL-NE) の両方。せん断 τ = Q/Aw。
 *   幅厚比ランク（技術基準解説書：柱 H フランジ 9.5・12・15.5／ウェブ 43・45・48、□ 33・37・48、○ 50・70・100）。
 * 未対応：充填鋼管コンクリート、2C 組立材、冷間成形角形鋼管の応力割増し（割増は ME に掛けて入力）、ウェブ有効率
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f;
  var YN = ['しない', 'する'];
  var ENDS = ['柱頭', '柱脚'];

  function rank(sec, F) {
    var k = Math.sqrt(235 / F);
    function rk(x, a) { return x <= a[0] * k ? 'FA' : x <= a[1] * k ? 'FB' : x <= a[2] * k ? 'FC' : 'FD'; }
    if (sec.kind === 'H') { var bf = sec.B / 2 / sec.tf, dw = (sec.H - 2 * sec.tf) / sec.tw; return 'フランジ b/tf = ' + f(bf) + '（' + rk(bf, [9.5, 12, 15.5]) + '）／ウェブ d/tw = ' + f(dw) + '（' + rk(dw, [43, 45, 48]) + '）'; }
    if (sec.kind === 'BOX') { var dt = sec.H / sec.t; return 'D/t = ' + f(dt) + '（' + rk(dt, [33, 37, 48]) + '）'; }
    var d2 = sec.D / sec.t, k2 = 235 / F;
    return 'D/t = ' + f(d2) + '（' + (d2 <= 50 * k2 ? 'FA' : d2 <= 70 * k2 ? 'FB' : d2 <= 100 * k2 ? 'FC' : 'FD') + '）';
  }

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

  CHART.register({
    id: 's_col', group: 'S', no: '4-7', title: '柱の設計',
    ref: 'S規準 2005（5.3〜5.9・6.1〜6.4）、技術基準解説書（幅厚比）、チャート8 マニュアル 4-7',
    figure: function (v) {
      var G = CHART.fig, kt = figKit(), T = G.T, L = G.L, P = G.P, out = [];
      function model(ax, NE, ML, ME, QL, QE, lk) {
        var s = '', xc = 84, y1 = 50, y2 = 200, mx = Math.max(Math.abs(ML[0]), Math.abs(ML[1]), Math.abs(ME[0]), Math.abs(ME[1]), 1), ks = 36 / mx;
        s += G.R(xc - 8, y1, 16, y2 - y1, { fill: '#e9edf1' }) + L(xc - 30, y1, xc + 30, y1, { w: 2 }) + kt.hatchB(xc - 30, xc + 30, y2);
        s += kt.ar(xc, 8, xc, y1 - 2, 2) + T(xc + 8, 16, 'NL = ' + v.NL + ' kN', { a: 'start', size: 10.5 }) + T(xc + 8, 30, 'NE = ' + NE + ' kN', { a: 'start', size: 10.5 });
        s += kt.ar(xc - 52, y1 + 30, xc - 10, y1 + 30, 2) + T(xc + 14, y1 + 26, 'QL = ' + QL, { a: 'start', size: 10 }) + T(xc + 14, y1 + 40, 'QE = ' + QE + ' kN', { a: 'start', size: 10 });
        s += G.dimV(xc - 62, y1, y2, 'lk' + ax.toLowerCase() + ' = ' + (ax === 'X' ? v.lkx : v.lky) + ' m');
        [[ML, 164, '長期 ML'], [ME, 284, '地震時 ME']].forEach(function (d) {
          var x0 = d[1], a = d[0], dd = 'M' + x0 + ' ' + y1 + 'L' + kt.r(x0 + a[0] * ks) + ' ' + y1 + 'L' + kt.r(x0 + a[1] * ks) + ' ' + y2 + 'L' + x0 + ' ' + y2 + 'Z';
          s += P(dd, { fill: '#e6eefb', w: 1, c: '#3b6fd8' }) + L(x0, y1, x0, y2, { w: 1 }) + T(x0 + a[0] * ks + (a[0] >= 0 ? 4 : -4), y1 + 4, kt.g(a[0]), { a: a[0] >= 0 ? 'start' : 'end', size: 10.5, c: '#2a55b0' }) + T(x0 + a[1] * ks + (a[1] >= 0 ? 4 : -4), y2 - 2, kt.g(a[1]), { a: a[1] >= 0 ? 'start' : 'end', size: 10.5, c: '#2a55b0' }) + T(x0, y2 + 40, d[2] + '（kN·m）', { size: 10.5, c: '#5d6b77' });
        });
        s += T(xc, y2 + 40, ax + ' 方向', { size: 11 }) + T(xc + 34, y1 + 4, '柱頭', { a: 'start', size: 10, c: '#5d6b77' }) + T(xc + 34, y2 - 2, '柱脚', { a: 'start', size: 10, c: '#5d6b77' });
        return { title: ax + ' 方向の柱モデルと曲げモーメント（柱頭・柱脚）', svg: G.svg(374, y2 + 56, s) };
      }
      out.push(model('X', v.NEX, v.MLX, v.MEX, v.QLX, v.QEX));
      out.push(model('Y', v.NEY, v.MLY, v.MEY, v.QLY, v.QEY));
      out.push(G.steelSec(v.sec, '柱の断面'));
      return out;
    },
    inputs: [
      { h: '基本' },
      { key: 'sec', label: '部材', type: 'sec', kinds: ['H', 'BOX', 'PIPE'], def: 'H-200x200x8x12' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SN400B' },
      { key: 'strong', label: '強軸の向き（H）', type: 'sel', options: ['X', 'Y'], def: 'X', note: 'ウェブが X 軸に平行なとき X' },
      { key: 'lkx', label: 'X 方向の座屈長さ', sym: 'lkx', unit: 'm', def: 3.5 },
      { key: 'lky', label: 'Y 方向の座屈長さ', sym: 'lky', unit: 'm', def: 3.5 },
      { key: 'lb', label: '圧縮フランジの支点間距離（0 で fb = ft）', sym: 'lb', unit: 'm', def: 3.5 },
      { key: 'dbl', label: '横座屈区間内で曲げを複曲率とする', type: 'sel', options: YN, def: 'しない' },
      { key: 'old', label: '旧規準で fb を計算（H のみ）', type: 'sel', options: YN, def: 'しない' },
      { key: 'biax', label: '長期の二軸曲げを考慮する', type: 'sel', options: YN, def: 'する' },
      { key: 'allS', label: '全応力を短期扱いにする', type: 'sel', options: YN, def: 'しない' },
      { h: '応力（軸力は圧縮を正）' },
      { key: 'NL', label: '長期軸力', sym: 'NL', unit: 'kN', def: 300 },
      { key: 'NEX', label: 'X 方向 地震時軸力（正加力時）', sym: 'NEX', unit: 'kN', def: 50, note: '引張は負' },
      { key: 'NEY', label: 'Y 方向 地震時軸力（正加力時）', sym: 'NEY', unit: 'kN', def: 30, note: '引張は負' },
      { key: 'MLX', label: 'X 方向 長期曲げ', unit: 'kN·m', cols: ENDS, def: [10, 5] },
      { key: 'MEX', label: 'X 方向 地震時曲げ', unit: 'kN·m', cols: ENDS, def: [40, 50] },
      { key: 'QLX', label: 'X 方向 長期せん断力', unit: 'kN', def: 4 },
      { key: 'QEX', label: 'X 方向 地震時せん断力', unit: 'kN', def: 26 },
      { key: 'MLY', label: 'Y 方向 長期曲げ', unit: 'kN·m', cols: ENDS, def: [6, 3] },
      { key: 'MEY', label: 'Y 方向 地震時曲げ', unit: 'kN·m', cols: ENDS, def: [15, 20] },
      { key: 'QLY', label: 'Y 方向 長期せん断力', unit: 'kN', def: 3 },
      { key: 'QEY', label: 'Y 方向 地震時せん断力', unit: 'kN', def: 10 }
    ],
    calc: function (v, K) {
      K.h('断面');
      var o = C.section(K, v.sec, v.mat, ['H', 'BOX', 'PIPE']), sec = o.sec, F = o.F;
      K.txt('幅厚比ランク', rank(sec, F));
      // 方向ごとの断面性能（X 方向の応力 = X 方向の曲げ）
      var sx = v.strong === 'X' || sec.kind !== 'H';
      var D = {
        X: { Z: sx ? sec.Zx : sec.Zy, i: sx ? sec.ix : sec.iy, strong: sec.kind === 'H' ? sx : true, lk: v.lkx },
        Y: { Z: sx ? sec.Zy : sec.Zx, i: sx ? sec.iy : sec.ix, strong: sec.kind === 'H' ? !sx : true, lk: v.lky }
      };
      ['X', 'Y'].forEach(function (d) {
        var p = D[d];
        if (sec.kind === 'H') p.Aw = p.strong ? sec.Aw : 2 * sec.B * sec.tf;
        else if (sec.kind === 'BOX') p.Aw = 2 * (sec.H - 2 * sec.t) * sec.t;
        else p.Aw = sec.A / 2;
      });

      K.h('許容応力度（長期）');
      if (!(v.lkx > 0) || !(v.lky > 0)) K.stop('座屈長さ lkx・lky が未入力');
      var lx = K.v('細長比（X 方向）', 'λx', v.lkx * 1000 / D.X.i, '', 'lkx/i', f(v.lkx * 1000) + '/' + f(D.X.i), 'lamx');
      var ly = K.v('細長比（Y 方向）', 'λy', v.lky * 1000 / D.Y.i, '', 'lky/i', f(v.lky * 1000) + '/' + f(D.Y.i), 'lamy');
      K.out('lam', '細長比 λ（大きい方）', Math.max(lx, ly), '');
      var ft = C.ft(K, F, 1);
      var fc = C.fc(K, F, Math.max(lx, ly), 1, 200);
      var fs = C.fs(K, F, 1);
      // fb：H の強軸は柱頭・柱脚の曲げから C を出す（長期・短期で別）
      function fbOf(d, Mt, Mb, label) {
        var p = D[d];
        if (sec.kind !== 'H' || !p.strong) return ft;
        var lb = v.lb * 1000;
        if (!(lb > 0)) return ft;
        var M1 = Math.max(Math.abs(Mt), Math.abs(Mb)), M2 = Math.min(Math.abs(Mt), Math.abs(Mb));
        var r = M1 > 0 ? (v.dbl === 'する' ? 1 : -1) * M2 / M1 : null;
        var Cc = r == null ? 1 : Math.min(1.75 + 1.05 * r + 0.3 * r * r, 2.3);
        K.txt('fb（' + label + '）', 'M1 = ' + f(M1) + '、M2 = ' + f(M2) + ' kN·m（' + (v.dbl === 'する' ? '複曲率' : '単曲率') + '）');
        return C.fb(K, { sec: sec, F: F, kk: 1, lt: true, lb: lb, C: Cc, r: r, old: v.old === 'する' });
      }
      if (sec.kind !== 'H') K.note('鋼管のため fb = ft');

      var biax = v.biax === 'する', allS = v.allS === 'する';
      var fbLX = fbOf('X', v.MLX[0], v.MLX[1], '長期 X'), fbLY = fbOf('Y', v.MLY[0], v.MLY[1], '長期 Y');
      K.out('fbLX', 'fb 長期 X', fbLX, 'N/mm2');

      // 1 ケースの検定（kk：許容応力度の倍率）
      function one(label, N, d, M, fb, kk, Mo, fbo, key) {
        var p = D[d], po = D[d === 'X' ? 'Y' : 'X'];
        var sb = M * 1e6 / p.Z;
        K.v(label + ' 曲げ応力度', 'σb', sb, 'N/mm2', 'M/Z', f(M) + '×10⁶/' + f(p.Z));
        var add = 0;
        if (biax && Mo) { add = Mo * 1e6 / po.Z / (fbo * kk); K.v('直交方向の長期 σb/fb', '', add, '', '', f(Mo) + '×10⁶/' + f(po.Z) + '/' + f(fbo * kk)); }
        var r;
        if (N > 0) {
          var sc = N * 1000 / sec.A;
          r = Math.max(sc / (fc * kk) + sb / (fb * kk) + add, (sb - sc) / (ft * kk) + add);
          K.v(label + ' σc/fc + σb/fb' + (add ? ' + 直交' : ''), '', r, '', '', f(sc / (fc * kk)) + ' + ' + f(sb / (fb * kk)) + (add ? ' + ' + f(add) : ''));
        } else {
          var st = -N * 1000 / sec.A, q1 = (st + sb) / (ft * kk) + add, q2 = (sb - st) / (fb * kk) + add;
          r = Math.max(q1, q2);
          K.v(label + ' (σt + σb)/ft' + (add ? ' + 直交' : ''), '', q1, '', '', '(' + f(st) + ' + ' + f(sb) + ')/' + f(ft * kk) + (add ? ' + ' + f(add) : ''));
          if (q2 > q1) K.v(label + ' (σb − σt)/fb' + (add ? ' + 直交' : ''), '', q2, '', '', '(' + f(sb) + ' − ' + f(st) + ')/' + f(fb * kk) + (add ? ' + ' + f(add) : ''));
        }
        return K.check(label, r, 1, '', { key: key });
      }

      var kL = allS ? 1.5 : 1;
      K.h('長期の検定');
      for (var e = 0; e < 2; e++) {
        one('長期 X ' + ENDS[e], v.NL, 'X', Math.abs(v.MLX[e]), fbLX, kL, Math.abs(v.MLY[e]), fbLY, 'rLX' + e);
        if (!biax) one('長期 Y ' + ENDS[e], v.NL, 'Y', Math.abs(v.MLY[e]), fbLY, kL, 0, 0, 'rLY' + e);
      }
      K.v('長期 X せん断応力度', 'τ', v.QLX * 1000 / D.X.Aw, 'N/mm2', 'QL/Aw', f(v.QLX) + '×10³/' + f(D.X.Aw));
      K.check('長期 X せん断', (v.QLX * 1000 / D.X.Aw), fs * kL, 'N/mm2', { key: 'rQLX' });
      K.v('長期 Y せん断応力度', 'τ', v.QLY * 1000 / D.Y.Aw, 'N/mm2', 'QL/Aw', f(v.QLY) + '×10³/' + f(D.Y.Aw));
      K.check('長期 Y せん断', (v.QLY * 1000 / D.Y.Aw), fs * kL, 'N/mm2', { key: 'rQLY' });

      [['X', v.NEX, v.MLX, v.MEX, v.QLX, v.QEX, v.MLY, fbLY], ['Y', v.NEY, v.MLY, v.MEY, v.QLY, v.QEY, v.MLX, fbLX]].forEach(function (c) {
        var d = c[0];
        K.h('短期 ' + d + ' 方向');
        var Ms = [Math.abs(c[2][0]) + Math.abs(c[3][0]), Math.abs(c[2][1]) + Math.abs(c[3][1])];
        K.v('短期曲げ 柱頭', 'MS', Ms[0], 'kN·m', '|ML| + |ME|', f(Math.abs(c[2][0])) + ' + ' + f(Math.abs(c[3][0])));
        K.v('短期曲げ 柱脚', 'MS', Ms[1], 'kN·m', '|ML| + |ME|', f(Math.abs(c[2][1])) + ' + ' + f(Math.abs(c[3][1])));
        var fbS = fbOf(d, Ms[0], Ms[1], '短期 ' + d);
        [['正加力', v.NL + c[1]], ['負加力', v.NL - c[1]]].forEach(function (g) {
          K.v('軸力（' + g[0] + '）', 'N', g[1], 'kN', g[0] === '正加力' ? 'NL + NE' : 'NL - NE');
          for (var e2 = 0; e2 < 2; e2++) one('短期 ' + d + g[0] + ' ' + ENDS[e2], g[1], d, Ms[e2], fbS, 1.5, Math.abs(c[6][e2]), c[7], 'rS' + d + (g[0] === '正加力' ? 'p' : 'm') + e2);
        });
        var Qs = Math.abs(c[4]) + Math.abs(c[5]);
        K.v('短期せん断応力度', 'τ', Qs * 1000 / D[d].Aw, 'N/mm2', '(QL + QE)/Aw', f(Qs) + '×10³/' + f(D[d].Aw));
        K.check('短期 ' + d + ' せん断', Qs * 1000 / D[d].Aw, fs * 1.5, 'N/mm2', { key: 'rQS' + d });
      });
    },
    excel: [{
      id: 'wba93a2b9', label: '鉄骨柱の設計.xls（柱検定(1)、断面と応力を上書き）', sheet: '柱検定(1)',
      set: function (v) {
        var p = S.get(v.sec) || {};
        return {
          E5: v.lkx * 1000, E6: v.mat, E7: S.F(v.mat, 0), E9: p.A / 100, E10: p.Zx / 1e3, E11: p.Zy / 1e3, E13: p.ix / 10, E14: p.iy / 10, E15: 1,
          E32: -v.NL, E33: v.MLX[1], F33: v.MLX[0], E34: v.MLY[1], F34: v.MLY[0], E35: v.QLX, F35: v.QLX, E36: v.QLY, F36: v.QLY
        };
      },
      get: [
        { key: 'fc', cell: 'E20', label: 'fc（長期）' },
        { key: 'ft', cell: 'E21', label: 'ft（長期）' },
        { key: 'fbLX', cell: 'E24', label: 'fb（長期、強軸）' },
        { key: 'rLX0', cell: 'F72', label: '長期 柱頭 検定比（二軸）' }
      ],
      note: 'lkx = lky のときだけ比較可。fc の差はエクセル E20 の ν の誤り、fb はエクセルが常に ft（照合メモ④）。'
    }, {
      id: 'wb1a0cbde', label: '鉄骨ポスト柱の設計.xls（P3 の行に断面・長さ・軸力を入れる、軸力のみ）', sheet: 'ポスト柱の設計',
      set: function (v) {
        var p = S.get(v.sec) || {};
        return { G13: p.A / 100, H13: p.ix / 10, I13: p.iy / 10, E23: v.NL, E50: v.lkx * 1000, F50: v.lkx * 1000 };
      },
      get: [{ key: 'lam', cell: 'G50', label: '細長比 λ（P3）' }],
      note: 'エクセルの fc は手入力のため λ のみ比較。'
    }, {
      id: 'w487c0570', label: '圧縮と座屈.xls（Sheet1 の 1 行目の λ を上書き）', sheet: 'Sheet1',
      set: function (v) {
        var p = S.get(v.sec) || {}, lam = Math.max(v.lkx * 1000 / (v.strong === 'X' || p.kind !== 'H' ? p.ix : p.iy), v.lky * 1000 / (v.strong === 'X' || p.kind !== 'H' ? p.iy : p.ix));
        return { C2: S.F(v.mat, 0), G9: lam };
      },
      get: [{ key: 'fc', cell: 'K9', label: 'fc（長期）' }],
      note: 'エクセルの Λ は重力単位系の式（1.2% 大）。'
    }]
  });
})();
