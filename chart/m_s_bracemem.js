/* Sチャート ブレース材の設計（材の引張・圧縮の検定と細長比）
 * S規準 2005：ft = F/1.5、fc は (5.3)(5.4)、細長比は圧縮材 250 以下、
 *   山形鋼を 1 辺だけで接合するときは突出脚の 1/2 を無効、ボルト孔は欠損として引く。
 * ブレースの種別（BA・BB・BC）は 2020 年版 建築物の構造関係技術基準解説書の有効細長比による。
 * 断面：H・□・○・[ は lib_steel、丸鋼 φ24／M24（ねじ部）、山形鋼 L-65x65x6（フィレット無視）、2L-65x65x6（引張のみ）。
 * 接合部（保有耐力接合）は s_brace。
 */
(function () {
  'use strict';
  var S = CHART.steel, C = S.calc, f = CHART.f, PI = Math.PI;
  // ねじ部の有効断面積（mm2、JIS B 1082 並目）
  var AE = { 10: 58.0, 12: 84.3, 16: 157, 20: 245, 22: 303, 24: 353, 27: 459, 30: 561, 33: 694, 36: 817 };

  function angle(A, B, t) {   // 山形鋼（フィレット無視）。A：x 方向の脚、B：y 方向の脚
    var r = [[0, A, 0, t], [0, t, t, B]];   // [x0,x1,y0,y1]
    var Ar = 0, Sx = 0, Sy = 0;
    r.forEach(function (q) { var a = (q[1] - q[0]) * (q[3] - q[2]); Ar += a; Sx += a * (q[0] + q[1]) / 2; Sy += a * (q[2] + q[3]) / 2; });
    var cx = Sx / Ar, cy = Sy / Ar, Ix = 0, Iy = 0, Ixy = 0;
    r.forEach(function (q) {
      var w = q[1] - q[0], h = q[3] - q[2], a = w * h, x = (q[0] + q[1]) / 2 - cx, y = (q[2] + q[3]) / 2 - cy;
      Ix += w * h * h * h / 12 + a * y * y; Iy += h * w * w * w / 12 + a * x * x; Ixy += a * x * y;
    });
    var m = (Ix + Iy) / 2, R = Math.sqrt(Math.pow((Ix - Iy) / 2, 2) + Ixy * Ixy);
    return { A: Ar, Ix: Ix, Iy: Iy, Iu: m + R, Iv: m - R, iv: Math.sqrt((m - R) / Ar), ix: Math.sqrt(Ix / Ar), iy: Math.sqrt(Iy / Ar) };
  }
  function parseSec(name) {
    var s = String(name || '').trim().replace(/[×*]/g, 'x').replace(/Φ/g, 'φ'), m;
    if ((m = /^(φ|M)([\d.]+)$/i.exec(s))) return { kind: m[1].toUpperCase() === 'M' ? 'M' : 'RB', d: +m[2], name: s };
    if ((m = /^(2)?L-?([\d.]+)x([\d.]+)x([\d.]+)$/i.exec(s))) return { kind: m[1] ? '2L' : 'L', a: +m[2], b: +m[3], t: +m[4], name: s };
    var p = S.get(s);
    if (p) { p.kind2 = p.kind; return p; }
    return null;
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
    id: 's_bracemem', group: 'S', no: 'S-3', title: 'ブレース材の設計',
    ref: 'S規準 2005（5.1・5.3・5.4・7 章 有効断面積）、技術基準解説書（ブレースの種別）',
    figure: function (v) {
      var G = CHART.fig, kt = figKit(), T = G.T, L = G.L, s = '', x1 = 90, x2 = 270, y1 = 64, y2 = 184;
      s += G.R(x1 - 7, y1 - 12, 14, y2 - y1 + 24, { fill: '#e9edf1' }) + G.R(x2 - 7, y1 - 12, 14, y2 - y1 + 24, { fill: '#e9edf1' });
      s += G.R(x1 - 7, y1 - 12, x2 - x1 + 14, 12, { fill: '#e9edf1' }) + G.R(x1 - 7, y2, x2 - x1 + 14, 12, { fill: '#e9edf1' });
      s += kt.hatchB(x1 - 20, x2 + 20, y2 + 12);
      s += L(x1 + 7, y2, x2 - 7, y1, { w: 3 });
      var ang = Math.atan2(y1 - y2, x2 - x1 - 14) * 180 / Math.PI, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      s += T(mx - 8, my - 14, v.sec + '（' + v.mat + '）', { size: 10.5, rot: r1(ang) }) + T(x1 - 20, y2 + 32, 'L = ' + v.L + ' m' + (v.lk > 0 ? '、座屈長さ lk = ' + v.lk + ' m' : ''), { a: 'start', size: 10.5 });
      s += kt.ar(x2 + 6, y1 - 6, x2 + 40, y1 - 28, 2) + T(x2 + 14, y1 - 32, 'NL = ' + v.NL + ' kN', { a: 'start', size: 10.5 }) + T(x2 + 14, y1 - 46, 'NE = ±' + v.NE + ' kN', { a: 'start', size: 10.5 });
      s += T(x1 - 20, 16, '引張を正（軸力）', { a: 'start', size: 10, c: '#5d6b77' });
      if (v.nh > 0) s += T(x1 - 20, y2 + 48, 'ボルト孔 ' + v.nh + ' 個 φ' + v.dh + ' を有効断面から引く', { a: 'start', size: 10, c: '#5d6b77' });
      var f1 = { title: '架構内のブレース材と軸力', svg: G.svg(400, y2 + 60, s) };
      function r1(a) { return Math.round(a * 10) / 10; }
      return [f1, G.steelSec(v.sec, '断面')];
    },
    inputs: [
      { h: '部材' },
      { key: 'sec', label: '断面', type: 'sec', kinds: ['H', 'BOX', 'PIPE', 'CH'], def: 'H-100x100x6x8', note: '丸鋼 φ24・M24、山形鋼 L-65x65x6・2L-65x65x6 も可' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SS400' },
      { key: 'L', label: '部材長', sym: 'L', unit: 'm', def: 2.37 },
      { key: 'lk', label: '座屈長さ（0 で L）', sym: 'lk', unit: 'm', def: 0 },
      { key: 'tonly', label: '引張材として扱う（圧縮を負担しない）', type: 'sel', options: ['しない', 'する'], def: 'しない', note: '丸鋼・2L は常に引張材' },
      { h: '設計応力（引張を正）' },
      { key: 'NL', label: '長期軸力', sym: 'NL', unit: 'kN', def: 1.50 },
      { key: 'NE', label: '地震時軸力（±）', sym: 'NE', unit: 'kN', def: 36.23 },
      { key: 'beta', label: '地震時の割増係数', sym: 'n', def: 1.0 },
      { h: '有効断面積' },
      { key: 'nh', label: '1 断面のボルト孔数', unit: '個', def: 0 },
      { key: 'dh', label: 'ボルト孔径', unit: 'mm', def: 0 },
      { key: 'th', label: '孔のある板の厚さ（0 で部材の板厚）', unit: 'mm', def: 0 },
      { key: 'one', label: '山形鋼を 1 辺だけで接合', type: 'sel', options: ['する', 'しない'], def: 'する' }
    ],
    calc: function (v, K) {
      var L = v.L, lk = v.lk > 0 ? v.lk : L, n = v.beta;
      if (!(L > 0)) K.stop('部材長が未入力');
      if (!(n > 0)) K.stop('割増係数が未入力');
      var sec = parseSec(v.sec);
      if (!sec) K.stop('断面「' + v.sec + '」を読めない');
      K.h('断面');
      var A, Ae, i = null, F, tmin, tonly = v.tonly === 'する';
      if (sec.kind === 'RB' || sec.kind === 'M') {
        F = S.F(v.mat, sec.d);
        if (!isFinite(F)) K.stop('鋼材「' + v.mat + '」の F 値なし');
        K.txt('断面', (sec.kind === 'RB' ? '丸鋼 φ' : 'ねじ M') + sec.d + '　' + v.mat);
        K.v('基準強度', 'F', F, 'N/mm2', v.mat);
        A = K.v('軸断面積', 'A', PI * sec.d * sec.d / 4, 'mm2', 'πd²/4', 'π×' + f(sec.d) + '²/4', 'A');
        if (sec.kind === 'M') {
          if (!AE[sec.d]) K.stop('M' + sec.d + ' のねじ部有効断面積がない（M10〜M36）');
          Ae = K.v('ねじ部の有効断面積', 'Ae', AE[sec.d], 'mm2', 'JIS B 1082', '', 'Ae');
        } else { Ae = A; K.note('転造ねじ（ねじ部の断面積 ≧ 軸断面積）として Ae = A'); }
        tonly = true; tmin = sec.d;
      } else if (sec.kind === 'L' || sec.kind === '2L') {
        var g = angle(sec.a, sec.b, sec.t), nL = sec.kind === '2L' ? 2 : 1;
        F = S.F(v.mat, sec.t);
        if (!isFinite(F)) K.stop('鋼材「' + v.mat + '」の F 値なし');
        K.txt('断面', sec.name + '（山形鋼' + (nL > 1 ? ' 2 本' : '') + '・フィレット無視）　' + v.mat);
        K.v('基準強度', 'F', F, 'N/mm2', v.mat);
        A = K.v('断面積', 'A', g.A * nL, 'mm2', nL + '×t(A + B - t)', nL + '×' + f(sec.t) + '×(' + f(sec.a) + '+' + f(sec.b) + '-' + f(sec.t) + ')', 'A');
        if (nL === 1) i = K.v('最小断面二次半径', 'iv', g.iv, 'mm', '√(Iv/A)', 'Iv=' + f(g.Iv / 1e4) + 'cm4', 'i');
        else tonly = true;
        tmin = sec.t;
        Ae = A;
        if (v.one === 'する') {
          var dA = nL * 0.5 * (sec.b - sec.t) * sec.t;
          Ae = K.v('突出脚の 1/2 を引いた断面積', 'A1', A - dA, 'mm2', 'A - n·(B - t)t/2', f(A) + ' - ' + nL + '×(' + f(sec.b) + '-' + f(sec.t) + ')×' + f(sec.t) + '/2');
        }
      } else {
        var o = C.section(K, v.sec, v.mat, ['H', 'BOX', 'PIPE', 'CH']);
        sec = o.sec; F = o.F; A = sec.A; Ae = A;
        i = K.v('最小断面二次半径', 'i', Math.min(sec.ix, sec.iy), 'mm', 'min(ix, iy)', '', 'i');
        tmin = sec.kind === 'H' || sec.kind === 'CH' ? sec.tw : sec.t;
      }
      if (v.nh > 0) {
        if (!(v.dh > 0)) K.stop('ボルト孔径が未入力');
        var th = v.th > 0 ? v.th : tmin;
        Ae = K.v('ボルト孔を引いた有効断面積', 'Ae', Ae - v.nh * v.dh * th, 'mm2', 'A - n·d·t', f(Ae) + ' - ' + v.nh + '×' + f(v.dh) + '×' + f(th));
        if (Ae <= 0) K.stop('有効断面積が 0 以下');
      }
      K.out('Ae', '引張の有効断面積', Ae, 'mm2');

      K.h('設計応力');
      var NL = v.NL, NE = Math.abs(v.NE);
      var Np = K.v('短期軸力（引張側）', 'NS+', NL + n * NE, 'kN', 'NL + n·NE', f(NL) + ' + ' + f(n) + '×' + f(NE), 'Nsp');
      var Nm = K.v('短期軸力（圧縮側）', 'NS-', NL - n * NE, 'kN', 'NL - n·NE', f(NL) + ' - ' + f(n) + '×' + f(NE), 'Nsm');

      K.h('許容応力度');
      var ft = K.v('長期許容引張応力度', 'ft', F / 1.5, 'N/mm2', 'F/1.5', f(F) + '/1.5', 'ft');
      var fc = null, lam = null;
      if (!tonly) {
        lam = K.v('細長比', 'λ', lk * 1000 / i, '', 'lk/i', f(lk * 1000) + '/' + f(i), 'lam');
        fc = C.fc(K, F, lam, 1.0, 250);
        K.out('fcL', '長期許容圧縮応力度', fc, 'N/mm2');
        var Fs = Math.sqrt(F);
        var cls = lam <= 495 / Fs ? 'BA' : (lam <= 890 / Fs || lam >= 1980 / Fs) ? 'BB' : 'BC';
        K.txt('ブレースの種別', cls + '（λ = ' + f(lam) + '、495/√F = ' + f(495 / Fs) + '、890/√F = ' + f(890 / Fs) + '、1980/√F = ' + f(1980 / Fs) + '）');
      } else K.note('引張材として扱い、圧縮は負担しない');

      K.h('断面検定');
      if (NL >= 0) K.check('長期 引張', NL * 1000 / Ae, ft, 'N/mm2', { key: 'rL', sym: 'σt/ft' });
      else {
        if (tonly) K.stop('引張材に長期の圧縮力がある');
        K.check('長期 圧縮', -NL * 1000 / A, fc, 'N/mm2', { key: 'rL', sym: 'σc/fc' });
      }
      if (Np > 0) K.check('短期 引張', Np * 1000 / Ae, 1.5 * ft, 'N/mm2', { key: 'rSt', sym: 'σt/ft' });
      if (Nm < 0 && !tonly) K.check('短期 圧縮', -Nm * 1000 / A, 1.5 * fc, 'N/mm2', { key: 'rSc', sym: 'σc/fc' });
    },
    excel: [{
      id: 'w07ae69ad', label: 'ブレースの設計.xls（ブレース検定 1 行目、符号 V1 を上書き）', sheet: 'ブレース検定',
      set: function (v) {
        var p = parseSec(v.sec) || {}, A, i;
        if (p.kind === 'RB' || p.kind === 'M') { A = PI * p.d * p.d / 4; i = 0; }
        else if (p.kind === 'L') { var g = angle(p.a, p.b, p.t); A = g.A; i = g.iv; }
        else { A = p.A; i = Math.min(p.ix, p.iy); }
        return { "STAN!E4": 'V1', "STAN!F4": v.lk > 0 ? v.lk : v.L, "STAN!G4": v.NL, "STAN!H4": Math.abs(v.NE), "STAN!I4": 0, "STAN!J4": -Math.abs(v.NE), "STAN!K4": 0,
          "断面リスト!D17": A / 100, "断面リスト!E17": i / 10, "断面リスト!G17": S.F(v.mat, 0), I7: v.beta };
      },
      get: [
        { key: 'lam', cell: 'P7', label: '細長比 λ' },
        { key: 'fcL', cell: 'R7', label: '長期 fc' },
        { key: 'rL', cell: 'Y7', label: '長期の検定比' },
        { key: 'rSt', cell: 'AA7', label: '短期 引張の検定比' },
        { key: 'rSc', cell: 'AB7', label: '短期 圧縮の検定比' }
      ],
      note: 'エクセルの短期軸力は地震時軸力×割増だけで長期軸力を足していない。引張は全断面積で検定。'
    }]
  });
})();
