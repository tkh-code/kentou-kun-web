/* Sチャート 鉄骨接合部（ボルト・構造ピン・あと施工アンカー）
 * ボルト：S規準 2005 5.2・表5.2（高力ボルト摩擦接合・中ボルト）、引張併用は S規準 5.2 の fst = fs0(1 - T/T0)、中ボルトは ft' = 1.4ft - 1.6τ ≦ ft。
 * 構造ピン：せん断 fs = F/(1.5√3)、ピン孔の支圧 fl = 1.25F。
 * あと施工アンカー：各種合成構造設計指針 第4編の式（φ1・φ2）に低減係数 αc を乗じる。接着系の付着は検討しない。
 */
(function () {
  'use strict';
  var S = CHART.steel, f = CHART.f, PI = Math.PI;
  var KINDS = ['高力ボルト', '中ボルト', '構造ピン', 'あと施工アンカー'];
  // 設計ボルト張力 T0（kN）S規準 表
  var T0 = { F8T: { 12: 45.8, 16: 84.2, 20: 131, 22: 163, 24: 189, 27: 245, 30: 299 }, F10T: { 12: 56.9, 16: 106, 20: 165, 22: 205, 24: 238, 27: 310, 30: 379 } };
  var FTB = { F8T: 250, F10T: 310, F11T: 340 };   // 高力ボルトの長期許容引張応力度（軸断面）
  var isB = function (v) { return v.kind === '高力ボルト' || v.kind === '中ボルト'; };
  var isP = function (v) { return v.kind === '構造ピン'; };
  var isA = function (v) { return v.kind === 'あと施工アンカー'; };
  var cur = '高力ボルト', curN = 1;   // エクセル照合で使うシートの切替え（set で更新）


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
    id: 's_bolt', group: 'S', no: 'S-1', title: '鉄骨接合部（ボルト・ピン・アンカー）',
    ref: 'S規準 2005（5.1・5.2・表5.2）、各種合成構造設計指針 第4編',
    figure: function (v) {
      var G = CHART.fig, kt = figKit(), T = G.T, L = G.L, P = G.P, s = '', n = Math.max(1, +v.n || 1), out = [], r = kt.r;
      var Qd = v.Qd || 0, Td = v.Td || 0;
      if (isA(v)) {
        var kk = Math.min(0.9, 120 / Math.max(v.le + 40, v.c)), le = v.le * kk, c = v.c * kk, xe = 50, xa = xe + c, ys = 50, W = 380;
        s += P('M' + xe + ' ' + ys + 'H340V' + (ys + le + 60) + 'H' + xe + 'Z', { fill: '#f4f1ea', w: 1.2 }) + T(xe + 6, ys + le + 76, 'コンクリート（へりあき側が左端）Fc = ' + v.Fc, { a: 'start', size: 10, c: '#5d6b77' });
        s += P('M' + r(xa - le) + ' ' + ys + 'L' + r(xa) + ' ' + (ys + le) + 'L' + r(xa + le) + ' ' + ys, { w: 0.8, c: '#5d6b77' });
        s += G.R(xa - 2.5, ys - 8, 5, le + 8, { fill: '#fff', w: 1 }) + G.R(xa - 9, ys - 14, 18, 6, { fill: '#1f2a33' }) + G.R(xa - 24, ys - 8, 48, 8, { fill: '#d9dee3' });
        s += kt.ar(xa + 40, ys - 14, xa - 6, ys - 14, 2) + T(xa + 44, ys - 18, 'Q = ' + Qd + ' kN（へり側へ）', { a: 'start' });
        if (Td > 0) s += kt.ar(xa + 26, ys - 6, xa + 26, ys - 40, 2) + T(xa + 32, ys - 32, 'T = ' + Td + ' kN', { a: 'start' });
        s += G.dimH(xe, xa, ys + le + 30, 'c = ' + v.c) + G.dimV(xa + le + 18, ys, ys + le, 'le = ' + v.le);
        s += T(xa + le + 40, ys + 16, 'アンカー φ' + v.d, { a: 'start', size: 10.5 }) + T(xa + le + 40, ys + 30, '1 組 n = ' + n + ' 本', { a: 'start', size: 10.5 }) + T(xa - le - 4, ys + le / 2 + 4, 'コーン 45°', { a: 'end', size: 10, c: '#5d6b77' });
        out.push({ title: 'あと施工アンカー（埋込み長さ・へりあき）', svg: G.svg(W, ys + le + 90, s) });
      } else {
        var m = Math.min(2, +v.m || 1), tt = 16, xb = 150, y0 = 52, x1 = 30, x2 = 300, kind = v.kind, nm = kind === '構造ピン' ? 'ピン φ' + v.d + '（F=' + v.Fp + '）' : (kind === '高力ボルト' ? v.grade + ' M' + v.d : '中ボルト M' + v.d);
        if (m === 1) {
          s += G.R(x1, y0, 190, tt, { fill: '#e9edf1' }) + G.R(xb - 50, y0 + tt, 200, tt, { fill: '#e9edf1' });
          s += G.R(xb - 6, y0 - 8, 12, 2 * tt + 16, { fill: '#fff', w: 1.2 }) + G.R(xb - 11, y0 - 14, 22, 6, { fill: '#1f2a33' }) + G.R(xb - 11, y0 + 2 * tt + 8, 22, 6, { fill: '#1f2a33' });
          s += kt.ar(x1 + 40, y0 + tt / 2, x1 - 4, y0 + tt / 2, 2) + kt.ar(x2 - 40, y0 + tt * 1.5, x2 + 30, y0 + tt * 1.5, 2) + L(xb - 24, y0 + tt, xb + 24, y0 + tt, { w: 1.4, dash: '3 2' });
          s += T(xb, y0 + 2 * tt + 30, '破線：せん断面 m = 1', { size: 10.5 });
        } else {
          s += G.R(x1, y0 + tt, 190, tt, { fill: '#e9edf1' }) + G.R(xb - 50, y0, 200, tt, { fill: '#e9edf1' }) + G.R(xb - 50, y0 + 2 * tt, 200, tt, { fill: '#e9edf1' });
          s += G.R(xb - 6, y0 - 8, 12, 3 * tt + 16, { fill: '#fff', w: 1.2 }) + G.R(xb - 11, y0 - 14, 22, 6, { fill: '#1f2a33' }) + G.R(xb - 11, y0 + 3 * tt + 8, 22, 6, { fill: '#1f2a33' });
          s += kt.ar(x1 + 40, y0 + tt * 1.5, x1 - 4, y0 + tt * 1.5, 2) + kt.ar(x2 - 40, y0 + tt * 1.5, x2 + 30, y0 + tt * 1.5, 2) + L(xb - 24, y0 + tt, xb + 24, y0 + tt, { w: 1.4, dash: '3 2' }) + L(xb - 24, y0 + 2 * tt, xb + 24, y0 + 2 * tt, { w: 1.4, dash: '3 2' });
          s += T(xb, y0 + 3 * tt + 30, '破線：せん断面 m = 2', { size: 10.5 });
        }
        var hh = y0 + (m + 1) * tt + 44;
        s += T(x1, 20, nm, { a: 'start', size: 11 }) + T(x2 + 30, 20, 'Qd = ' + Qd + ' kN（接合部全体）', { a: 'end' });
        if (Td > 0) s += kt.ar(xb + 40, y0 - 4, xb + 40, y0 - 24, 2) + T(xb + 46, y0 - 20, 'Td = ' + Td + ' kN', { a: 'start', size: 10.5 });
        s += T(x1, hh + 8, '全 ' + n + ' 本で Qd を分担' + (v.tp > 0 ? '、支圧板厚 t = ' + v.tp + ' mm' : ''), { a: 'start', size: 10.5 });
        out.push({ title: kind + 'の接合（断面）', svg: G.svg(380, hh + 18, s) });
        var cols = n >= 4 ? Math.ceil(n / 2) : n, rows = n >= 4 ? 2 : 1;
        out.push(G.bolts({ rows: rows, cols: cols, label: nm + ' × ' + n + ' 本', P: 'Qd = ' + Qd + ' kN', title: 'ボルト・ピンの配置（本数のみ入力。配置は模式）' }));
      }
      return out;
    },
    inputs: [
      { h: '基本' },
      { key: 'kind', label: '接合の種類', type: 'sel', options: KINDS, def: '高力ボルト' },
      { key: 'term', label: '荷重種別', type: 'sel', options: ['長期', '短期'], def: '短期' },
      { key: 'Qd', label: '設計せん断力（接合部全体）', sym: 'Qd', unit: 'kN', def: 281 },
      { key: 'Td', label: '設計引張力（接合部全体）', sym: 'Td', unit: 'kN', def: 0 },
      { key: 'n', label: '本数', sym: 'n', unit: '本', def: 4 },
      { h: 'ボルト・ピン' },
      { key: 'grade', label: '高力ボルトの種類', type: 'sel', options: ['F8T', 'F10T', 'F11T'], def: 'F10T', show: function (v) { return v.kind === '高力ボルト'; } },
      { key: 'd', label: '径', sym: 'd', unit: 'mm', def: 22 },
      { key: 'm', label: 'せん断面の数', sym: 'm', unit: '面', def: 2, show: function (v) { return !isA(v); } },
      { key: 'mu04', label: '摩擦係数 0.4（溶融亜鉛めっき）', type: 'sel', options: ['しない', 'する'], def: 'しない', show: function (v) { return v.kind === '高力ボルト'; } },
      { key: 'Fp', label: 'ピンの基準強度', sym: 'F', unit: 'N/mm2', def: 235, show: isP },
      { key: 'tp', label: '支圧を受ける板厚（最小）', sym: 't', unit: 'mm', def: 0, show: function (v) { return v.kind === '中ボルト' || isP(v); }, note: '0 で支圧を検討しない' },
      { key: 'Fpl', label: '板の基準強度', sym: 'F', unit: 'N/mm2', def: 235, show: function (v) { return v.kind === '中ボルト' || isP(v); } },
      { h: 'あと施工アンカー' },
      { key: 'sy', label: 'アンカーの降伏点', sym: 'σy', unit: 'N/mm2', def: 235, show: isA },
      { key: 'sca', label: 'アンカーの断面積（0 で πd²/4）', sym: 'sca', unit: 'mm2', def: 0, show: isA },
      { key: 'le', label: '有効埋込み長さ', sym: 'le', unit: 'mm', def: 100, show: isA },
      { key: 'Ac', label: 'コーンの有効水平投影面積（0 で π·le(le+d)）', sym: 'Ac', unit: 'mm2', def: 0, show: isA },
      { key: 'c', label: 'へりあき', sym: 'c', unit: 'mm', def: 125, show: isA },
      { key: 'Fc', label: 'コンクリートの設計基準強度', sym: 'Fc', unit: 'N/mm2', def: 24, show: isA },
      { key: 'gam', label: 'コンクリートの単位体積重量', sym: 'γ', unit: 'kN/m3', def: 23, show: isA },
      { key: 'ac', label: 'あと施工の低減係数', sym: 'αc', def: 0.75, show: isA }
    ],
    calc: function (v, K) {
      var kk = v.term === '短期' ? 1.5 : 1.0, sh = v.term === '短期';
      var n = v.n, d = v.d, Qd = Math.abs(v.Qd), Td = Math.abs(v.Td);
      if (!(n >= 1) || Math.round(n) !== n) K.stop('本数は 1 以上の整数');
      if (!(d > 0)) K.stop('径が未入力');
      if (isA(v)) return anchor(v, K, sh, n, d, Qd, Td);
      var m = v.m;
      if (m !== 1 && m !== 2) K.stop('せん断面の数は 1 または 2');
      K.h('設計応力（1 本あたり）');
      var q = K.v('せん断力', 'q', Qd / n, 'kN', 'Qd/n', f(Qd) + '/' + n, 'q');
      var t = K.v('引張力', 't', Td / n, 'kN', 'Td/n', f(Td) + '/' + n, 't');
      var Ab = K.v('軸断面積', 'Ab', PI * d * d / 4, 'mm2', 'πd²/4', 'π×' + f(d) + '²/4');

      if (v.kind === '高力ボルト') {
        var g = v.grade, mu = v.mu04 === 'する';
        K.h('高力ボルト ' + g + ' M' + d + '（摩擦接合・' + m + '面）');
        var b = S.boltQa(g, d, m, mu);
        var fs0 = K.v('長期許容せん断応力度', 'fs0', b.fs, 'N/mm2', 'S規準 表5.2' + (mu ? '×0.4/0.45' : ''));
        var qa1 = K.v('1 本 1 面の長期許容せん断力', 'qa1', b.fs * Ab / 1000, 'kN', 'fs0·Ab', f(b.fs) + '×' + f(Ab) + '/1000', 'qaL1');
        var qa = K.v('1 本の許容せん断力（' + v.term + '）', 'qa', qa1 * m * kk, 'kN', (sh ? '1.5×' : '') + 'm·qa1', (sh ? '1.5×' : '') + m + '×' + f(qa1), 'qa');
        if (t > 0) {
          if (!T0[g] || !T0[g][d]) K.stop(g + ' M' + d + ' の設計ボルト張力 T0 がない（引張併用は F8T・F10T の M12〜M30）');
          var ta = K.v('1 本の許容引張力（' + v.term + '）', 'ta', FTB[g] * Ab / 1000 * kk, 'kN', (sh ? '1.5×' : '') + 'ft·Ab', (sh ? '1.5×' : '') + FTB[g] + '×' + f(Ab) + '/1000', 'ta');
          K.check('引張', t, ta, 'kN', { key: 'rT' });
          var t0 = K.v('設計ボルト張力', 'T0', T0[g][d], 'kN', 'S規準');
          qa = K.v('引張を受けるときの許容せん断力', 'qst', qa * (1 - t / t0), 'kN', 'qa(1 - t/T0)', f(qa) + '×(1 - ' + f(t) + '/' + f(t0) + ')', 'qst');
          if (qa <= 0) K.stop('引張力が設計ボルト張力以上');
        }
        K.check('せん断', q, qa, 'kN', { key: 'rQ' });
        K.v('接合部の許容せん断力', 'Qa', qa * n, 'kN', 'n·qa', n + '×' + f(qa), 'Qa');
        return;
      }

      if (v.kind === '中ボルト') {
        K.h('中ボルト M' + d + '（強度区分 4.6・' + m + '面）');
        var ft0 = K.v('長期許容引張応力度', 'ft', 240 / 1.5, 'N/mm2', 'F/1.5', '240/1.5');
        var fsb = K.v('長期許容せん断応力度', 'fs', 240 / (1.5 * Math.sqrt(3)), 'N/mm2', 'F/(1.5√3)', '240/(1.5√3)');
        K.v('1 本 1 面の長期許容せん断力', 'qa1', fsb * Ab / 1000, 'kN', 'fs·Ab', f(fsb) + '×' + f(Ab) + '/1000', 'qaL1');
        var qb = K.v('1 本の許容せん断力（' + v.term + '）', 'qa', fsb * Ab * m * kk / 1000, 'kN', (sh ? '1.5×' : '') + 'm·fs·Ab', '', 'qa');
        K.check('せん断', q, qb, 'kN', { key: 'rQ' });
        K.v('接合部の許容せん断力', 'Qa', qb * n, 'kN', 'n·qa', n + '×' + f(qb), 'Qa');
        if (t > 0) {
          var tau = K.v('せん断応力度', 'τ', q * 1000 / (Ab * m), 'N/mm2', 'q/(m·Ab)', f(q) + '×10³/(' + m + '×' + f(Ab) + ')');
          var fts = K.v('せん断を受けるときの許容引張応力度', 'fts', Math.min(1.4 * ft0 * kk - 1.6 * tau, ft0 * kk), 'N/mm2', '1.4ft - 1.6τ ≦ ft', '1.4×' + f(ft0 * kk) + ' - 1.6×' + f(tau));
          if (fts <= 0) K.stop('せん断応力度が大きく許容引張応力度が 0 以下');
          K.check('引張（せん断との組合せ）', t * 1000 / Ab, fts, 'N/mm2', { key: 'rT' });
        }
        bearing(v, K, q, d, kk);
        return;
      }

      // 構造ピン
      if (Td > 0) K.stop('構造ピンの引張は未対応');
      K.h('構造ピン φ' + d + '（' + m + '面せん断）');
      var Fp = v.Fp;
      if (!(Fp > 0)) K.stop('ピンの基準強度が未入力');
      var fsp = K.v('長期許容せん断応力度', 'fs', Fp / (1.5 * Math.sqrt(3)), 'N/mm2', 'F/(1.5√3)', f(Fp) + '/(1.5√3)');
      K.v('1 本 1 面の長期許容せん断力', 'qa1', fsp * Ab / 1000, 'kN', 'fs·A', f(fsp) + '×' + f(Ab) + '/1000', 'qaL1');
      var qp = K.v('1 本の許容せん断力（' + v.term + '）', 'qa', fsp * Ab * m * kk / 1000, 'kN', (sh ? '1.5×' : '') + 'm·fs·A', '', 'qa');
      K.check('せん断', q, qp, 'kN', { key: 'rQ' });
      K.v('接合部の許容せん断力', 'Qa', qp * n, 'kN', 'n·qa', n + '×' + f(qp), 'Qa');
      bearing(v, K, q, d, kk);
    },
    excel: [{
      id: 'w90b81e56', label: '鉄骨接合部（ボルト・アンカー・構造ピン）.xlsx（種類に応じたシート）',
      get sheet() { return cur === '構造ピン' ? 'ピン' : cur === 'あと施工アンカー' ? '鉄筋２' : 'HTB'; },
      set: function (v) {
        cur = v.kind; curN = v.n || 1;
        if (v.kind === '構造ピン') return { C17: 'A', D17: v.d, F17: v.Fp, D27: v.Qd, J27: 'A' };
        if (v.kind === 'あと施工アンカー') {
          return { C27: 'A', D27: v.d, F27: v.sy, G27: v.Fc, I27: v.c, D36: v.Qd, K36: 'A', L36: v.n,
            "鉄筋１!D30": v.d, "鉄筋１!E30": v.le, "鉄筋１!G30": v.sy, "鉄筋１!H30": v.Fc, "鉄筋１!J30": v.Ac > 0 ? v.Ac : PI * v.le * (v.le + v.d) };
        }
        var ds = v.kind === '中ボルト' ? [12, 16, 20, 22, 24, 27, 30, 33] : [12, 16, 20, 22, 24, 27, 30];
        var r0 = v.kind === '中ボルト' ? 11 : v.grade === 'F8T' ? 19 : 26;
        var o = { C11: null, I39: 'A', J39: v.n, D39: v.Qd };
        var i = ds.indexOf(v.d); if (i >= 0) o['C' + (r0 + i)] = 'A';
        return o;
      },
      get get() {
        if (cur === '構造ピン') return [{ key: 'qaL1', cell: 'G17', label: '1 本 1 面の長期許容せん断力' }, { key: 'rQ', cell: 'M27', label: 'せん断の検定比' }];
        if (cur === 'あと施工アンカー') return [
          { key: 'qaL', cell: 'N27', label: '1 本の許容せん断力（長期）' }, { key: 'qaS', cell: 'R27', label: '1 本の許容せん断力（短期）' },
          { key: 'paL', cell: '鉄筋１!M30', label: '1 本の許容引張力（長期）' }, { key: 'paS', cell: '鉄筋１!P30', label: '1 本の許容引張力（短期）' },
          { key: 'rQL', cell: 'O36', label: 'せん断の検定比（長期）' }];
        return [{ key: 'qaL1', cell: 'K39', label: '1 本 1 面の長期許容せん断力', scale: 1 / curN }, { key: 'rQ', cell: 'M39', label: 'せん断の検定比' }];
      },
      note: 'エクセルは表の長期 1 面の値で検定（短期・2 面でも同じ）。ボルト表は tf 単位の換算で S規準 SI 値より約 2% 小さい。ピンはせん断に F/1.5 を使う（√3 で割っていない）。照合メモ参照。'
    }]
  });

  function bearing(v, K, q, d, kk) {
    if (!(v.tp > 0)) return;
    K.h('支圧');
    var F = v.kind === '構造ピン' ? Math.min(v.Fp, v.Fpl) : v.Fpl;
    var fl = K.v('許容支圧応力度（' + v.term + '）', 'fl', 1.25 * F * kk, 'N/mm2', (kk > 1 ? '1.5×' : '') + '1.25F', (kk > 1 ? '1.5×' : '') + '1.25×' + f(F));
    var sp = K.v('支圧応力度', 'σp', q * 1000 / (d * v.tp), 'N/mm2', 'q/(d·t)', f(q) + '×10³/(' + f(d) + '×' + f(v.tp) + ')');
    K.check('支圧', sp, fl, 'N/mm2', { key: 'rP' });
  }

  function anchor(v, K, sh, n, d, Qd, Td) {
    var p1 = sh ? 1 : 2 / 3, p2 = sh ? 2 / 3 : 1 / 3, ac = v.ac, Fc = v.Fc, sy = v.sy;
    if (!(Fc > 0) || !(sy > 0)) K.stop('Fc・σy が未入力');
    if (!(ac > 0 && ac <= 1)) K.stop('αc は 0 を超え 1 以下');
    K.h('設計応力（1 本あたり）');
    var q = K.v('せん断力', 'q', Qd / n, 'kN', 'Qd/n', f(Qd) + '/' + n, 'q');
    var p = K.v('引張力', 'p', Td / n, 'kN', 'Td/n', f(Td) + '/' + n, 'p');
    K.h('材料・係数（' + v.term + '）');
    var sca = v.sca > 0 ? K.v('アンカーの断面積', 'sca', v.sca, 'mm2', '入力') : K.v('アンカーの断面積', 'sca', PI * d * d / 4, 'mm2', 'πd²/4', 'π×' + f(d) + '²/4');
    var Ec = K.v('コンクリートのヤング係数', 'Ec', 3.35e4 * Math.pow(v.gam / 24, 2) * Math.pow(Fc / 60, 1 / 3), 'N/mm2', '3.35×10⁴(γ/24)²(Fc/60)^(1/3)', '3.35×10⁴×(' + f(v.gam) + '/24)²×(' + f(Fc) + '/60)^(1/3)');
    var ct = K.v('コーン状破壊の引張強度', 'cσt', 0.31 * Math.sqrt(Fc), 'N/mm2', '0.31√Fc', '0.31×√' + f(Fc));
    K.v('低減係数', 'φ1', p1, '', sh ? '短期 1.0' : '長期 2/3');
    K.v('低減係数', 'φ2', p2, '', sh ? '短期 2/3' : '長期 1/3');
    K.v('あと施工の低減係数', 'αc', ac, '', '入力');

    K.h('引張');
    if (!(v.le > 0)) K.stop('有効埋込み長さが未入力');
    var Ac = v.Ac > 0 ? K.v('コーンの有効水平投影面積', 'Ac', v.Ac, 'mm2', '入力') :
      K.v('コーンの有効水平投影面積', 'Ac', PI * v.le * (v.le + d), 'mm2', 'π·le(le+d)', 'π×' + f(v.le) + '×(' + f(v.le) + '+' + f(d) + ')');
    var pa1 = K.v('鋼材の降伏で決まる許容引張力', 'pa1', p1 * sy * sca / 1000, 'kN', 'φ1·σy·sca', f(p1) + '×' + f(sy) + '×' + f(sca) + '/1000');
    var pa2 = K.v('コーン状破壊で決まる許容引張力', 'pa2', p2 * ac * ct * Ac / 1000, 'kN', 'φ2·αc·cσt·Ac', f(p2) + '×' + f(ac) + '×' + f(ct) + '×' + f(Ac) + '/1000');
    var pa = K.v('1 本の許容引張力', 'pa', Math.min(pa1, pa2), 'kN', 'min(pa1, pa2)', '', 'pa');
    K.out(sh ? 'paS' : 'paL', '1 本の許容引張力（' + v.term + '）', pa, 'kN');
    var po = sh ? 2 / 3 : 1, p2o = sh ? 1 / 3 : 2 / 3;   // 照合用：もう一方の荷重種別
    K.out(sh ? 'paL' : 'paS', '1 本の許容引張力（' + (sh ? '長期' : '短期') + '）', Math.min(po * sy * sca, p2o * ac * ct * Ac) / 1000, 'kN');
    K.warn('接着系の付着で決まる引張耐力は検討していない');

    K.h('せん断');
    if (!(v.c > 0)) K.stop('へりあきが未入力');
    var Aqc = K.v('せん断のコーンの有効投影面積', 'Aqc', 0.5 * PI * v.c * v.c, 'mm2', '0.5πc²', '0.5π×' + f(v.c) + '²');
    var qa1 = K.v('鋼材のせん断強度で決まる許容せん断力', 'qa1', p1 * 0.7 * sy * sca / 1000, 'kN', 'φ1·0.7σy·sca', f(p1) + '×0.7×' + f(sy) + '×' + f(sca) + '/1000');
    var qa2 = K.v('コンクリートの支圧で決まる許容せん断力', 'qa2', p2 * ac * 0.5 * Math.sqrt(Fc * Ec) * sca / 1000, 'kN', 'φ2·αc·0.5√(Fc·Ec)·sca', f(p2) + '×' + f(ac) + '×0.5×√(' + f(Fc) + '×' + f(Ec) + ')×' + f(sca) + '/1000');
    var qa3 = K.v('へりあきのコーン状破壊で決まる許容せん断力', 'qa3', p2 * ac * ct * Aqc / 1000, 'kN', 'φ2·αc·cσt·Aqc', f(p2) + '×' + f(ac) + '×' + f(ct) + '×' + f(Aqc) + '/1000');
    var qa = K.v('1 本の許容せん断力', 'qa', Math.min(qa1, qa2, qa3), 'kN', 'min(qa1, qa2, qa3)', '', 'qa');
    K.out(sh ? 'qaS' : 'qaL', '1 本の許容せん断力（' + v.term + '）', qa, 'kN');
    var qo = Math.min(po * 0.7 * sy * sca, p2o * ac * 0.5 * Math.sqrt(Fc * Ec) * sca, p2o * ac * ct * Aqc) / 1000;
    K.out(sh ? 'qaL' : 'qaS', '1 本の許容せん断力（' + (sh ? '長期' : '短期') + '）', qo, 'kN');
    K.out('rQL', 'せん断の検定比（長期）', q / (sh ? qo : qa), '');

    K.h('断面検定');
    if (p > 0) K.check('引張', p, pa, 'kN', { key: 'rT' });
    K.check('せん断', q, qa, 'kN', { key: 'rQ' });
    if (p > 0 && q > 0) {
      var r = K.v('組合せ', '(p/pa)² + (q/qa)²', Math.pow(p / pa, 2) + Math.pow(q / qa, 2), '', '', '(' + f(p) + '/' + f(pa) + ')² + (' + f(q) + '/' + f(qa) + ')²');
      K.check('引張とせん断の組合せ', r, 1, '', { key: 'rPQ' });
    }
  }
})();
