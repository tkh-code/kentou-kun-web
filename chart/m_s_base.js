/* S：露出柱脚の設計（チャート8 マニュアル 4-8 相当）
 * 許容応力度：鋼管構造設計施工指針（1990）付録 柱脚の設計例の慣用法（表4-8-1、図4-8-1〜3）
 * 回転剛性：同指針 (4.87) 式　終局耐力：同 (9.65)〜(9.67)・技術基準解説書 付録1-2.6
 * 単位：kN・m・mm・N/mm2（計算は N・mm で行い、表示を kN・m に直す）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var NRAT = 15; // ヤング係数比 n

  function sec(name) {
    var s = C.steel && C.steel.get(name);
    if (!s) return null;
    return s;
  }
  // 表4-8-1：σc（N/mm2）と T（片側1列の引張力 N）
  function bearing(N, M, D, b, dt, at) {
    var e = M / N, r = { e: e };
    if (e <= D / 6) { r.case = 1; r.sc = N / (b * D) * (1 + 6 * e / D); r.T = 0; }
    else if (e <= D / 6 + dt / 3) { r.case = 2; r.sc = 2 * N / (3 * b * (D / 2 - e)); r.T = 0; }
    else {
      r.case = 3;
      var k = 6 * NRAT * at / b * (e + D / 2 - dt);
      var g = function (x) { return x * x * x + 3 * (e - D / 2) * x * x - k * (D - dt - x); };
      var lo = 1e-9, hi = D - dt;
      if (g(lo) * g(hi) > 0) return null;
      for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (g(lo) * g(mid) <= 0) hi = mid; else lo = mid; }
      var xn = (lo + hi) / 2;
      r.xn = xn;
      r.sc = 2 * N * (e + D / 2 - dt) / (b * xn * (D - dt - xn / 3));
      r.T = N * (e - D / 2 + xn / 3) / (D - dt - xn / 3);
    }
    return r;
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

  C.register({
    id: 's_base', group: 'S', no: '4-8', title: '露出柱脚の設計',
    ref: '鋼管構造設計施工指針(1990) 付録・(4.87)・(9.65)〜(9.67)式、技術基準解説書 付録1-2.6、S規準(6.5)式',
    figure: function (v) {
      var G = CHART.fig, kt = figKit(), T = G.T, L = G.L, R = G.R, P = G.P, p = sec(v.col);
      if (!p || !(v.D > 0)) return null;
      var weak = p.kind === 'H' && v.dir === '弱軸', hc = weak ? p.B : p.H, bc = weak ? p.H : p.B, D = v.D, Bp = p.kind === 'BOX' ? v.D : v.B;
      var nt = v.nt, a = v.a, t = v.t || 0, d = v.d, lb = v.lb || 0, r = kt.r, s = '', i;
      var dimA = function (x1, x2, y, lab) { return L(x1, y, x2, y, { w: 0.8 }) + L(x1, y - 4, x1, y + 4, { w: 0.8 }) + L(x2, y - 4, x2, y + 4, { w: 0.8 }) + T(x1 - 4, y + 4, lab, { a: 'end', size: 10.5 }); };
      var N0 = (v.NL || 0) + ((v.NE || [0])[0] || 0), M0 = (v.M || [0])[0], Q0 = (v.Q || [0])[0];
      // 1) 立面（検討方向）
      var kx = Math.min(1, 170 / D), x0 = 100, xe = x0 + D * kx, cx = x0 + D * kx / 2, yb = 124, tp = Math.max(5, t * kx), yc = yb + tp;
      var blen = lb > 0 ? Math.min(lb * kx, 130) : 60, cb = yc + blen + 24;
      s += G.R(cx - hc * kx / 2, 34, hc * kx, yb - 34, { fill: '#e9edf1' }) + T(cx, yb - 12, p.name, { size: 10 });
      s += G.R(x0, yb, D * kx, tp, { fill: '#d9dee3', w: 1.4 });
      s += G.R(x0 - 34, yc, D * kx + 68, cb - yc, { fill: '#f4f1ea', w: 1.2 });
      [x0 + a * kx, xe - a * kx].forEach(function (xb) {
        var bw = Math.max(3, d * kx);
        s += G.R(xb - bw / 2, yb - 8, bw, yc + blen - yb + 8, { fill: '#fff', w: 1 }) + G.R(xb - bw, yb - 8, bw * 2, 4, { fill: '#1f2a33' });
        s += G.R(xb - bw * 1.5, yc + blen - 3, bw * 3, 3, { fill: '#1f2a33' });
      });
      s += kt.ar(cx, 4, cx, 32, 2) + T(cx + 8, 16, 'N = ' + kt.g(N0) + ' kN', { a: 'start' });
      s += kt.ar(cx - hc * kx / 2 - 62, 52, cx - hc * kx / 2 - 2, 52, 2) + T(cx - hc * kx / 2 - 62, 44, 'Q = ' + kt.g(Q0) + ' kN', { a: 'start' });
      s += P('M' + r(cx + hc * kx / 2 + 20) + ' 70A 16 16 0 1 0 ' + r(cx + hc * kx / 2 + 20) + ' 46', { w: 1 }) + T(cx + hc * kx / 2 + 54, 62, 'M = ' + kt.g(M0) + ' kN·m', { a: 'start' });
      s += T(x0 - 4, yb + tp - 4, 't = ' + t, { a: 'end', size: 10 });
      s += dimA(x0, x0 + a * kx, yb - 16, 'a = ' + a);
      s += G.dimH(x0, xe, cb + 24, 'BP せい D = ' + D + '（検討方向）');
      s += G.dimV(xe + 48, yb, yc + blen, 'lb = ' + lb);
      s += T(xe + 60, yc + 12, 'AB φ' + d, { a: 'start', size: 10.5 }) + T(xe + 60, yc + 26, '片側 ' + nt + ' 本', { a: 'start', size: 10.5 });
      var inner = (D - 2 * a) * kx - 12, tx = inner >= 108 ? cx : xe + 60, ta = inner >= 108 ? 'middle' : 'start';
      s += T(tx, yc + 40, 'コンクリート Fc = ' + v.Fc, { a: ta, size: 9.5, c: '#5d6b77' });
      if (lb * kx > 130) s += T(tx, yc + 54, '（ボルト長さ途中省略）', { a: ta, size: 9.5, c: '#5d6b77' });
      var f1 = { title: '柱脚の立面（検討方向）', svg: G.svg(440, cb + 34, s) };
      // 2) 平面（ベースプレートとアンカーボルト）
      var kp = Math.min(230 / D, 130 / Bp), px0 = 70, py0 = 44, w = D * kp, h = Bp * kp, cy = py0 + h / 2, s2 = '';
      s2 += G.R(px0, py0, w, h, { fill: '#f4f1ea', w: 1.4 });
      var sw = hc * kp, sh = bc * kp, tf = Math.max(1.5, (p.tf || p.t) * kp), tw = Math.max(1.5, (p.tw || p.t) * kp), pcx = px0 + w / 2;
      if (p.kind === 'BOX') s2 += G.R(pcx - sw / 2, cy - sh / 2, sw, sh, { fill: '#e9edf1', rx: 2 }) + G.R(pcx - sw / 2 + tf, cy - sh / 2 + tf, sw - 2 * tf, sh - 2 * tf, { fill: '#fff' });
      else if (!weak) s2 += G.R(pcx - sw / 2, cy - sh / 2, tf, sh, { fill: '#e9edf1' }) + G.R(pcx + sw / 2 - tf, cy - sh / 2, tf, sh, { fill: '#e9edf1' }) + G.R(pcx - sw / 2 + tf, cy - tw / 2, sw - 2 * tf, tw, { fill: '#e9edf1' });
      else s2 += G.R(pcx - sw / 2, cy - sh / 2, sw, tf, { fill: '#e9edf1' }) + G.R(pcx - sw / 2, cy + sh / 2 - tf, sw, tf, { fill: '#e9edf1' }) + G.R(pcx - tw / 2, cy - sh / 2 + tf, tw, sh - 2 * tf, { fill: '#e9edf1' });
      var ab = Math.max(3, d * kp / 2 + 1);
      [px0 + a * kp, px0 + w - a * kp].forEach(function (xb) {
        for (i = 0; i < nt; i++) { var yy = nt === 1 ? cy : py0 + a * kp + (h - 2 * a * kp) * i / (nt - 1); s2 += G.C(xb, yy, ab, { fill: '#fff' }) + G.C(xb, yy, ab + 3, { w: 0.6 }); }
      });
      s2 += G.dimH(px0, px0 + w, py0 + h + 22, 'D = ' + D) + G.dimV(px0 - 16, py0, py0 + h, 'B = ' + Bp);
      s2 += dimA(px0, px0 + a * kp, py0 - 8, 'a = ' + a);
      s2 += kt.ar(px0 + w + 14, cy, px0 + w + 54, cy, 1.6) + T(px0 + w + 14, cy - 8, '曲げの向き', { a: 'start', size: 10 });
      s2 += T(px0 + w + 14, py0 + 12, 'AB φ' + d, { a: 'start', size: 10.5 }) + T(px0 + w + 14, py0 + 26, '総本数 n = ' + v.n, { a: 'start', size: 10.5 }) + T(px0 + w + 14, py0 + 40, '片側 nt = ' + nt, { a: 'start', size: 10.5 });
      s2 += T(pcx, py0 + h + 42, '柱 ' + p.name + (p.kind === 'H' ? (weak ? '（弱軸）' : '（強軸）') : ''), { size: 10.5 });
      return [f1, { title: 'ベースプレートの平面（アンカーボルト配置）', svg: G.svg(Math.max(380, px0 + w + 100), py0 + h + 52, s2) }];
    },
    inputs: [
      { h: '柱とボルト配置' },
      { key: 'col', label: '柱断面', type: 'sec', kinds: ['H', 'BOX'], def: 'H-244x175x7x11', note: 'H形鋼、角形鋼管（正方形）' },
      { key: 'dir', label: '検討方向（H形鋼）', type: 'sel', options: ['強軸', '弱軸'], def: '強軸' },
      { key: 'colMat', label: '柱の鋼材', type: 'sel', options: ['SS400', 'SN400B', 'SM490', 'SN490B', 'SM520', 'BCP235', 'BCP325', 'BCR295', 'STKR400', 'STKR490'], def: 'SN400B' },
      { key: 'nt', label: '片側（引張側1列）のボルト本数', sym: 'nt', unit: '本', def: 2 },
      { key: 'n', label: 'ボルト総本数', sym: 'n', unit: '本', def: 4 },
      { h: 'ベースプレート' },
      { key: 't', label: '厚さ（0 で必要厚さ）', sym: 't', unit: 'mm', def: 25 },
      { key: 'D', label: 'せい（検討方向）', sym: 'D', unit: 'mm', def: 400 },
      { key: 'B', label: '幅', sym: 'B', unit: 'mm', def: 250, note: 'ボックス柱は B = D' },
      { key: 'a', label: 'ボルト縁端距離（BP縁〜ボルト中心）', sym: 'a', unit: 'mm', def: 50 },
      { key: 'rib', label: 'リブプレート', type: 'sel', options: ['なし', 'あり'], def: 'なし' },
      { key: 'Fbp', label: 'ベースプレートの F 値', sym: 'F', unit: 'N/mm2', def: 325 },
      { key: 'fbF', label: '短期許容曲げ fb を F とする', type: 'sel', options: ['しない', 'する'], def: 'しない' },
      { h: 'アンカーボルト・コンクリート' },
      { key: 'd', label: 'アンカーボルトの径', sym: 'd', unit: 'mm', def: 20 },
      { key: 'Ae', label: 'ねじ部の断面積（0 で軸断面積×0.75）', sym: 'Ae', unit: 'cm2', def: 2.6 },
      { key: 'Fab', label: 'アンカーボルトの F 値（= 短期 ft）', sym: 'F', unit: 'N/mm2', def: 325 },
      { key: 'Fc', label: 'コンクリート強度', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { h: '応力（短期）' },
      { key: 'NL', label: '長期軸力（圧縮+）', sym: 'NL', unit: 'kN', def: 30 },
      { key: 'NE', label: '地震時軸力', sym: 'NE', unit: 'kN', def: [0, 0], cols: ['条件1', '条件2'], note: '条件2 は NE・M・Q がすべて 0 なら計算しない' },
      { key: 'M', label: '短期曲げモーメント', sym: 'M', unit: 'kN・m', def: [15, 0], cols: ['条件1', '条件2'] },
      { key: 'Q', label: '短期せん断力', sym: 'Q', unit: 'kN', def: [15, 0], cols: ['条件1', '条件2'] },
      { h: 'せん断の設計方法' },
      { key: 'shear', label: 'せん断に抵抗する方法', type: 'sel', options: ['ベースプレート下面の摩擦', 'アンカーボルトのせん断', '根巻き柱のせん断'], def: 'アンカーボルトのせん断' },
      { key: 'fs', label: 'アンカーボルトの短期 fs（ねじ部）', sym: 'fs', unit: 'N/mm2', def: 187.6, show: function (v) { return v.shear === 'アンカーボルトのせん断' && v.fsAuto !== 'する'; } },
      { key: 'fsAuto', label: 'fs を自動設定（0.25 ft）', type: 'sel', options: ['しない', 'する'], def: 'しない', show: function (v) { return v.shear === 'アンカーボルトのせん断'; } },
      { key: 'ftRed', label: 'せん断を考慮した ft の低減（S規準 (6.5)）', type: 'sel', options: ['しない', 'する'], def: 'する', show: function (v) { return v.shear === 'アンカーボルトのせん断'; } },
      { key: 'nB', label: '根巻き柱の幅', sym: 'B', unit: 'mm', def: 500, show: function (v) { return v.shear === '根巻き柱のせん断'; } },
      { key: 'nD', label: '根巻き柱のせい', sym: 'D', unit: 'mm', def: 500, show: function (v) { return v.shear === '根巻き柱のせん断'; } },
      { h: '終局耐力・回転剛性' },
      { key: 'ult', label: '終局耐力の検定', type: 'sel', options: ['しない', 'する'], def: 'する' },
      { key: 'duct', label: 'アンカーボルトの伸び能力', type: 'sel', options: ['あり', 'なし'], def: 'あり', show: function (v) { return v.ult === 'する'; } },
      { key: 'gam', label: '終局時応力の割増率', sym: 'γ', def: 1.0, show: function (v) { return v.ult === 'する'; } },
      { key: 'alAuto', label: 'α を 400N級1.3・490N級1.2 とする', type: 'sel', options: ['する', 'しない'], def: 'する', show: function (v) { return v.ult === 'する' && v.duct === 'あり'; } },
      { key: 'alpha', label: '全塑性モーメントの割増率', sym: 'α', def: 1.3, show: function (v) { return v.ult === 'する' && v.duct === 'あり' && v.alAuto !== 'する'; } },
      { key: 'lb', label: 'アンカーボルトの長さ（0 で回転剛性なし）', sym: 'lb', unit: 'mm', def: 500 }
    ],
    calc: function (v, K) {
      var s = sec(v.col);
      if (!s) K.stop('柱断面を読めない: ' + v.col);
      if (s.kind !== 'H' && s.kind !== 'BOX') K.stop('柱断面は H形鋼か角形鋼管のみ対応');
      if (s.kind === 'BOX' && s.H !== s.B) K.stop('ボックス柱は正方形のみ対応（チャート8と同じ）');
      if (v.rib === 'あり') K.stop('リブプレート付き（二辺・三辺固定版）は未対応');
      var D = v.D, b = s.kind === 'BOX' ? v.D : v.B, a = v.a, t = v.t;
      var weak = s.kind === 'H' && v.dir === '弱軸';
      var hc = weak ? s.B : s.H;                       // 検討方向の柱せい
      var bc = weak ? s.H : s.B;
      if (D <= 0 || b <= 0) K.stop('ベースプレートの D・B が未入力');
      if (hc >= D) K.stop('ベースプレートのせい D が柱せい以下');
      if (b < bc) K.stop('ベースプレートの幅 B が柱幅より小さい');
      if (v.nt <= 0 || v.n < 2 * v.nt) K.stop('ボルト本数が不適（総本数 ≧ 2×片側本数）');
      var Ab = Math.PI * v.d * v.d / 4;                // 軸断面積 mm2
      var Ae = v.Ae > 0 ? v.Ae * 100 : 0.75 * Ab;      // ねじ部 mm2
      var Fc = v.Fc, ft = v.Fab;
      var fc = 2 / 3 * Fc;
      var fb = v.fbF === 'する' ? v.Fbp : 1.5 * v.Fbp / 1.3;
      var dt = a;                                       // BP縁〜引張側ボルト
      var at = v.nt * Ab;
      var lc = (D - hc) / 2;                            // 片持ち長さ（柱フランジ外面〜BP縁）
      var g = lc - a;                                   // ボルト中心〜柱フランジ面
      if (g <= 0) K.stop('ボルトが柱面より内側（a を確認）');

      K.h('断面と諸定数');
      K.txt('柱', s.name + '（' + (s.kind === 'H' ? (weak ? '弱軸' : '強軸') + '方向' : 'ボックス') + '）');
      K.v('アンカーボルト 1本の軸断面積', 'Ab', Ab, 'mm2', 'π・d²/4', 'π×' + f(v.d) + '²/4');
      K.v('ねじ部の断面積', 'Ae', Ae, 'mm2', v.Ae > 0 ? '入力値' : '0.75・Ab');
      K.v('片側のボルト軸断面積', 'at', at, 'mm2', 'nt・Ab', f(v.nt) + '×' + f(Ab));
      K.v('コンクリートの短期許容圧縮応力度', 'fc', fc, 'N/mm2', '2/3・Fc', '2/3×' + f(Fc));
      K.v('ベースプレートの短期許容曲げ応力度', 'fb', fb, 'N/mm2', v.fbF === 'する' ? 'F' : '1.5・F/1.3', v.fbF === 'する' ? '' : '1.5×' + f(v.Fbp) + '/1.3');
      K.v('片持ち長さ（柱面〜BP縁）', 'l', lc, 'mm', '(D − hc)/2', '(' + f(D) + '−' + f(hc) + ')/2');
      K.v('ボルト中心〜柱面', 'g', g, 'mm', 'l − a', f(lc) + '−' + f(a));

      var tReq = 0;
      var conds = [0, 1].filter(function (j) { return j === 0 || v.NE[1] || v.M[1] || v.Q[1]; });
      conds.forEach(function (j) {
        var sfx = j ? '_2' : '', lab = '条件' + (j + 1);
        var N = (v.NL + v.NE[j]) * 1e3, M = Math.abs(v.M[j]) * 1e6, Q = Math.abs(v.Q[j]) * 1e3;
        K.h(lab + '：コンクリートの圧縮とアンカーボルトの引張（表4-8-1）');
        K.v('短期軸力', 'N', N / 1e3, 'kN', 'NL + NE', f(v.NL) + '+' + f(v.NE[j]));
        if (N <= 0) K.stop(lab + '：引張軸力（N ≦ 0）は未対応');
        var e = K.v('偏心距離', 'e', M / N, 'mm', 'M/N', f(M / 1e6) + '×10⁶/' + f(N));
        var r = bearing(N, M, D, b, dt, at);
        if (!r) K.stop('中立軸 Xn が求まらない');
        if (r.case === 1) K.note('e ≦ D/6 = ' + f(D / 6) + ' mm：全面圧縮');
        else if (r.case === 2) K.note('D/6 < e ≦ D/6 + dt/3 = ' + f(D / 6 + dt / 3) + ' mm：ボルトに引張なし');
        else K.note('e > D/6 + dt/3 = ' + f(D / 6 + dt / 3) + ' mm');
        if (r.case === 3) K.v('中立軸位置', 'Xn', r.xn, 'mm', 'Xn³ + 3(e−D/2)Xn² − 6n・at/b・(e+D/2−dt)(D−dt−Xn) = 0', 'n = 15', 'xn' + sfx);
        var sc = K.v('コンクリートの最大圧縮応力度', 'σc', r.sc, 'N/mm2',
          r.case === 1 ? 'N/(b・D)・(1+6e/D)' : r.case === 2 ? '2N/{3b(D/2−e)}' : '2N(e+D/2−dt)/{b・Xn(D−dt−Xn/3)}',
          r.case === 1 ? f(N) + '/(' + f(b) + '×' + f(D) + ')×(1+6×' + f(e) + '/' + f(D) + ')' :
            r.case === 2 ? '2×' + f(N) + '/{3×' + f(b) + '×(' + f(D / 2) + '−' + f(e) + ')}' :
              '2×' + f(N) + '×(' + f(e) + '+' + f(D / 2) + '−' + f(dt) + ')/{' + f(b) + '×' + f(r.xn) + '×(' + f(D - dt) + '−' + f(r.xn) + '/3)}', 'sc' + sfx);
        var T = K.v('アンカーボルトの引張力（片側1列）', 'T', r.T / 1e3, 'kN', r.case === 3 ? 'N(e−D/2+Xn/3)/(D−dt−Xn/3)' : '0', '', 'T' + sfx) * 1e3;
        K.check(lab + ' コンクリートの圧縮 σc/fc', sc, fc, 'N/mm2', { key: 'rc' + sfx, sym: 'σc/fc' });

        // せん断（ボルトで抵抗する場合は ft の低減に使う）
        var R = 0, fts = ft, tau = 0;
        if (v.shear === 'ベースプレート下面の摩擦') R = 0.4 * N;
        else if (v.shear === 'アンカーボルトのせん断') {
          var fs = v.fsAuto === 'する' ? 0.25 * ft : v.fs;
          R = v.n * Ae * fs;
          tau = Q / (v.n * Ae);
          if (v.ftRed === 'する') fts = Math.min(ft, 1.4 * ft - 1.6 * tau);
        } else {
          var bb = v.nB - b, rj = 7 / 8 * (v.nD - 60);
          if (bb <= 0 || rj <= 0) K.stop('根巻き柱の寸法が不適');
          var cfs = 1.5 * Math.min(Fc / 30, 0.49 + Fc / 100);
          R = 4 * bb * rj * cfs;
        }
        if (T > 0) {
          var st = K.v('アンカーボルトの引張応力度', 'σt', T / (v.nt * Ae), 'N/mm2', 'T/(nt・Ae)', f(T) + '/(' + f(v.nt) + '×' + f(Ae) + ')', 'st' + sfx);
          if (fts !== ft) K.v('せん断を考慮した許容引張応力度（S規準 6.5）', 'fts', fts, 'N/mm2', 'min(ft, 1.4ft − 1.6τ)、τ = Q/(n・Ae)', '1.4×' + f(ft) + '−1.6×' + f(tau), 'fts' + sfx);
          if (fts <= 0) K.stop('せん断による低減後の ft が 0 以下');
          K.check(lab + ' アンカーボルトの引張 σt/ft', st, fts, 'N/mm2', { key: 'rt' + sfx, sym: 'σt/ft' });
        } else K.note('アンカーボルトに引張なし');

        K.h(lab + '：ベースプレートの曲げ（片持ち版・ボルト引張）');
        var Mc = K.v('圧縮側 単位幅の曲げ（片持ち版）', 'Mc', sc * lc * lc / 2, 'N・mm/mm', 'σc・l²/2', f(sc) + '×' + f(lc) + '²/2', 'Mc' + sfx);
        var T1 = T / v.nt, Mt = T1 * g, Bt = 2 * g;
        if (T > 0) {
          K.v('引張側 ボルト1本の曲げ（図4-8-2）', 'Mt', Mt / 1e6, 'kN・m', 'T/nt・g', f(T1) + '×' + f(g) + '×10⁻⁶');
          K.v('引張側の作用幅', 'Bt', Bt, 'mm', '2・g', '2×' + f(g));
        }
        // 必要厚さ（σb = 6M/t²（単位幅）、引張側 6Mt/(Bt・t²)）
        var tq = Math.sqrt(Math.max(6 * Mc / fb, T > 0 ? 6 * Mt / (Bt * fb) : 0));
        K.v('必要厚さ', 't_req', tq, 'mm', 'max(√(6Mc/fb), √(6Mt/(Bt・fb)))', '', 'treq' + sfx);
        tReq = Math.max(tReq, tq);
        if (t > 0) {
          var sbc = K.v('圧縮側の曲げ応力度', 'σb', 6 * Mc / (t * t), 'N/mm2', 'Mc/(t²/6)', f(Mc) + '/(' + f(t) + '²/6)');
          var sbt = T > 0 ? K.v('引張側の曲げ応力度', 'σb', 6 * Mt / (Bt * t * t), 'N/mm2', 'Mt/(Bt・t²/6)', f(Mt) + '/(' + f(Bt) + '×' + f(t) + '²/6)') : 0;
          K.out('sb' + sfx, 'ベースプレートの曲げ応力度（最大）', Math.max(sbc, sbt), 'N/mm2');
          K.check(lab + ' ベースプレートの曲げ σb/fb', Math.max(sbc, sbt), fb, 'N/mm2', { key: 'rb' + sfx, sym: 'σb/fb' });
        }

        K.h(lab + '：ベース下面のせん断（' + v.shear + '）');
        if (v.shear === 'ベースプレート下面の摩擦') K.v('せん断抵抗力', 'R', R / 1e3, 'kN', '0.4・N', '0.4×' + f(N / 1e3), 'R' + sfx);
        else if (v.shear === 'アンカーボルトのせん断') K.v('せん断抵抗力', 'R', R / 1e3, 'kN', 'n・Ae・fs', f(v.n) + '×' + f(Ae) + '×' + f(v.fsAuto === 'する' ? 0.25 * ft : v.fs) + '×10⁻³', 'R' + sfx);
        else K.v('せん断抵抗力（SRC規準 22.7）', 'R', R / 1e3, 'kN', "4・b'・rj・cfs、b'=根巻き幅−BP幅、rj=7/8(D−60)、cfs=1.5・min(Fc/30, 0.49+Fc/100)", '4×' + f(v.nB - b) + '×' + f(7 / 8 * (v.nD - 60)) + '×' + f(1.5 * Math.min(Fc / 30, 0.49 + Fc / 100)) + '×10⁻³', 'R' + sfx);
        K.check(lab + ' 作用せん断力 Q/R', Q / 1e3, R / 1e3, 'kN', { key: 'rq' + sfx, sym: 'Q/R' });

        // 終局耐力
        if (v.ult === 'する') {
          var gam = v.gam;
          K.h(lab + '：終局耐力（技術基準解説書 付録1-2.6）');
          if (v.duct === 'あり') {
            var Fcol = C.steel.F(v.colMat, s.kind === 'H' ? s.tf : s.t);
            if (!isFinite(Fcol)) K.stop('柱の鋼材の F 値なし: ' + v.colMat);
            var Zp = weak ? s.Zpy : s.Zpx;
            var Mp = K.v('柱の全塑性モーメント', 'Mp', Zp * Fcol / 1e6, 'kN・m', 'Zp・F', f(Zp / 1e3) + '×10³×' + f(Fcol) + '×10⁻⁶', 'Mp' + sfx);
            var Nu = 0.85 * b * D * Fc, Tu = v.nt * Ab * ft, du = D / 2 - a;
            K.v('ベース下コンクリートの圧縮耐力', 'Nu', Nu / 1e3, 'kN', '0.85・B・D・Fc', '0.85×' + f(b) + '×' + f(D) + '×' + f(Fc) + '×10⁻³', 'Nu' + sfx);
            K.v('引張側ボルトの降伏耐力', 'Tu', Tu / 1e3, 'kN', 'nt・Ab・F（軸部）', f(v.nt) + '×' + f(Ab) + '×' + f(ft) + '×10⁻³', 'Tu' + sfx);
            K.v('柱芯〜引張側ボルト', 'dt', du, 'mm', 'D/2 − a', f(D / 2) + '−' + f(a));
            var Mu;
            if (N > Nu) K.stop(lab + '：N > Nu');
            if (N > Nu - Tu) Mu = K.v('終局曲げ耐力 (9.65)', 'Mu', (Nu - N) * du / 1e6, 'kN・m', '(Nu − N)・dt（Nu ≧ N > Nu − Tu）', '(' + f(Nu / 1e3) + '−' + f(N / 1e3) + ')×' + f(du) + '×10⁻³', 'Mu' + sfx);
            else Mu = K.v('終局曲げ耐力 (9.66)', 'Mu', (Tu * du + (N + Tu) * D / 2 * (1 - (N + Tu) / Nu)) / 1e6, 'kN・m', 'Tu・dt + (N+Tu)・D/2・{1 − (N+Tu)/Nu}',
              f(Tu / 1e3) + '×' + f(du) + '×10⁻³+(' + f(N / 1e3) + '+' + f(Tu / 1e3) + ')×' + f(D / 2) + '×10⁻³×{1−(' + f((N + Tu) / 1e3) + ')/' + f(Nu / 1e3) + '}', 'Mu' + sfx);
            var al = v.alAuto === 'する' ? (Fcol >= 300 ? 1.2 : 1.3) : v.alpha;
            var aMp = K.v('α・Mp', 'αMp', al * Mp, 'kN・m', 'α・Mp', f(al) + '×' + f(Mp));
            var gMd = K.v('γ・Md', 'γMd', gam * M / 1e6, 'kN・m', 'γ・Md', f(gam) + '×' + f(M / 1e6));
            var okM = Mu >= aMp || Mu >= gMd;
            K.judge(lab + ' 終局曲げ Mu ≧ α・Mp または Mu ≧ γ・Md', okM, 'Mu=' + f(Mu) + ' / α・Mp=' + f(aMp) + '、γ・Md=' + f(gMd) + ' kN・m', 'uM' + sfx);
            K.out('uMr' + sfx, 'α・Mp / Mu', aMp / Mu, '');
            var Tn = N > Nu - Tu ? 0 : Tu;
            var Qfu = 0.5 * (N + Tn), Qsu = v.n * Ab * ft / Math.sqrt(3);
            K.v('摩擦によるせん断耐力', 'Qfu', Qfu / 1e3, 'kN', '0.5・(N + Tu)', '0.5×(' + f(N / 1e3) + '+' + f(Tn / 1e3) + ')');
            K.v('ボルトのせん断耐力', 'Qsu', Qsu / 1e3, 'kN', 'n・Ab・F/√3', f(v.n) + '×' + f(Ab) + '×' + f(ft) + '/√3×10⁻³');
            var Qu = K.v('終局せん断耐力', 'Qu', Math.max(Qfu, Qsu) / 1e3, 'kN', 'max(Qfu, Qsu)', '', 'Qu' + sfx);
            K.check(lab + ' 終局せん断 γ・Qd/Qu', gam * Q / 1e3, Qu, 'kN', { key: 'uQ' + sfx, sym: 'γQd/Qu' });
            K.note('Qu は簡略式（(9.72)〜(9.75) は未実装）');
          } else {
            var ru = bearing(N, gam * M, D, b, dt, at);
            if (!ru) K.stop('γ倍応力で中立軸が求まらない');
            var scu = K.v('γ・M による最大圧縮応力度', 'σc', ru.sc, 'N/mm2', '表4-8-1（M→γM）', '', 'scu' + sfx);
            K.check(lab + ' 終局 σc/Fc', scu, Fc, 'N/mm2', { key: 'ruc' + sfx });
            var Pb = v.nt * Ae * ft;
            K.v('γ・M によるボルト引張力', 'Tb', ru.T / 1e3, 'kN', '表4-8-1（M→γM）', '', 'Tbu' + sfx);
            K.v('ボルトのねじ部降伏耐力', 'Pb', Pb / 1e3, 'kN', 'nt・Ae・F', f(v.nt) + '×' + f(Ae) + '×' + f(ft) + '×10⁻³');
            K.check(lab + ' 終局 Tb/Pb', ru.T / 1e3, Pb / 1e3, 'kN', { key: 'rut' + sfx });
            var Rq = R; // 許容と同じ抵抗機構
            K.check(lab + ' 終局 γ・Q/R', gam * Q / 1e3, Rq / 1e3, 'kN', { key: 'ruq' + sfx });
          }
        }
      });

      if (t <= 0) K.out('treq', '必要厚さ（最大）', tReq, 'mm');

      // 参考：ボルト降伏時の引張側ベースプレートの曲げ（BP がボルトより先に降伏しないこと）
      if (t > 0) {
        K.h('参考：アンカーボルト降伏時の引張側ベースプレート');
        var Py = Ae * ft;
        var sy = K.v('ボルト1本降伏時の曲げ応力度', 'σb', 6 * Py * g / (2 * g * t * t), 'N/mm2', '(Ae・F)・g / (2g・t²/6) = 3・Ae・F/t²', '3×' + f(Ae) + '×' + f(ft) + '/' + f(t) + '²');
        K.out('bpY', 'ボルト降伏時 σb/F（BP）', sy / v.Fbp, '');
        K.note('σb/F = ' + f(sy / v.Fbp) + '（判定に含めない）');
      }

      if (v.lb > 0) {
        K.h('柱脚の回転剛性（設計施工指針 4.87 式）');
        var dtk = D / 2 - a, dck = hc / 2;
        K.v('柱芯〜引張側ボルト群の図心', 'dt', dtk, 'mm', 'D/2 − a', f(D / 2) + '−' + f(a));
        K.v('柱芯〜圧縮側フランジ外縁', 'dc', dck, 'mm', 'hc/2', f(hc) + '/2');
        K.v('回転剛性', 'KBS', C.steel.E * v.nt * Ab * Math.pow(dtk + dck, 2) / (2 * v.lb) / 1e6, 'kN・m/rad', 'E・nt・Ab・(dt+dc)²/(2・lb)',
          f(C.steel.E) + '×' + f(v.nt) + '×' + f(Ab) + '×' + f(dtk + dck) + '²/(2×' + f(v.lb) + ')×10⁻⁶', 'KBS');
      }
    },
    excel: [
      { id: 'w7d0c0830', label: 'S柱脚の設計.xls（露出柱脚：回転剛性・保有耐力接合）', sheet: '露出柱脚',
        set: function (v) {
          var s = C.steel.get(v.col) || {}, weak = s.kind === 'H' && v.dir === '弱軸';
          var hc = weak ? s.B : s.H, b = s.kind === 'BOX' ? v.D : v.B;
          return { E28: v.D / 10, F28: b / 10, E30: v.Fab, E31: Math.PI * v.d * v.d / 400, E32: v.lb / 10, E33: v.nt, E34: (v.D / 2 - v.a) / 10, E35: hc / 20, E36: 20500,
            E59: v.NL + v.NE[0], E60: C.steel.F(v.colMat, s.tf || s.t), E61: (weak ? s.Zpy : s.Zpx) / 1e3, E63: v.Fc };
        },
        get: [{ key: 'KBS', cell: 'E37', label: '回転剛性 KBS', unit: 'kN・m/rad' },
          { key: 'Mp', cell: 'E62', label: '柱 Mp', unit: 'kN・m' },
          { key: 'Nu', cell: 'E64', label: 'Nu', unit: 'kN' },
          { key: 'Tu', cell: 'E65', label: 'Tu', unit: 'kN' },
          { key: 'Mu', cell: 'E66', label: '終局曲げ耐力 Mu', unit: 'kN・m' }],
        note: 'エクセルの Mu は (9.66) 式のみ。Ab は軸断面積で照合。' },
      { id: 'w9b6ae034', label: 'ベースプレートの設計.xls', sheet: 'ベースプレート',
        set: function (v) {
          var s = C.steel.get(v.col) || {}, weak = s.kind === 'H' && v.dir === '弱軸';
          var hc = weak ? s.B : s.H, b = s.kind === 'BOX' ? v.D : v.B;
          var Ae = v.Ae > 0 ? v.Ae : 0.75 * Math.PI * v.d * v.d / 400;
          return { E24: v.D / 10, F24: b / 10, E25: v.t / 10, E26: v.Fbp, E28: v.Fab, E29: Ae, E30: (v.D / 2 - v.a) / 10, E31: hc / 20, E34: v.NL + v.NE[0] };
        },
        get: [{ key: 'bpY', cell: 'E44', label: '引張側：ボルト降伏時 σb/F' }],
        note: 'エクセルの圧縮側は別の簡略法のため、ボルト降伏時の引張側のみ比較。' }
    ]
  });
})();
