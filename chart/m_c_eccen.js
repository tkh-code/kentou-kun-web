/* 共通 偏心率・層間変形角（1 層分）
 * 令82条の6・昭55建告1791号・1792号。剛心 = ΣD·座標/ΣD、ねじり剛性 KR = ΣDx(Y−YK)² + ΣDy(X−XK)²、
 * 弾力半径 rex = √(KR/ΣDx)、偏心率 Rex = ey/rex（X 方向加力、ey = |YG − YK|）。
 * Fe は告示1792号 第7（Re ≦ 0.15 で 1.0、0.15〜0.45 は直線、0.45 以上 1.5）。
 * 耐震要素は 'text' に 1 件ずつ「;」区切り。剛性は壁量（t×(l − 開口)）に比例とするか、D を直接入れる。
 */
(function () {
  'use strict';
  var f = CHART.f;
  var MODE = ['壁量 t×(l−開口)', '剛性 D を直接入力'];
  var wallMode = function (v) { return v.mode === MODE[0]; };

  // 「座標, t, l, 開口…; …」または「座標, D; …」
  function parseEl(s, wall, K, name) {
    var out = [];
    String(s || '').split(/[;；\n]/).forEach(function (t) {
      t = t.trim(); if (!t) return;
      var a = t.split(/[,，\s]+/).filter(function (x) { return x !== ''; }).map(Number);
      if (a.some(function (x) { return !isFinite(x); })) K.stop(name + '：数値でない値「' + t + '」');
      if (wall) {
        if (a.length < 3) K.stop(name + '：「座標, t, l[, 開口…]」の形で入力「' + t + '」');
        var op = a.slice(3).reduce(function (p, q) { return p + q; }, 0);
        if (op > a[2]) K.stop(name + '：開口が壁長を超えています「' + t + '」');
        out.push({ c: a[0], t: a[1], l: a[2], op: op, D: a[1] * (a[2] - op) });
      } else {
        if (a.length !== 2) K.stop(name + '：「座標, D」の形で入力「' + t + '」');
        out.push({ c: a[0], D: a[1] });
      }
    });
    return out;
  }
  function Fe(Re) { return Re <= 0.15 ? 1.0 : Re >= 0.45 ? 1.5 : 1.0 + 0.5 * (Re - 0.15) / 0.3; }

  CHART.register({
    id: 'c_eccen', group: '共通', no: '共通-2', title: '偏心率・層間変形角',
    ref: '令82条の2・82条の6、昭55建告1791号・1792号 第7（Fe）',
    inputs: [
      { h: '耐震要素' },
      { key: 'mode', label: '剛性の与え方', type: 'sel', options: MODE, def: MODE[0] },
      { key: 'ex', label: 'X 方向の要素（Y 座標 m, t mm, l mm, 開口 mm…）', type: 'text', def: '0, 150, 1750; 1.545, 200, 1750; 5.065, 300, 1750; 8.745, 300, 1750', show: wallMode, note: '1 件ずつ ; で区切る。開口は複数可' },
      { key: 'ey', label: 'Y 方向の要素（X 座標 m, t mm, l mm, 開口 mm…）', type: 'text', def: '0, 200, 4400; 2.35, 200, 9500; 3.8, 200, 1500; 5.429, 200, 4400', show: wallMode },
      { key: 'dx', label: 'X 方向の要素（Y 座標 m, D kN/mm）', type: 'text', def: '0, 50; 6, 50', show: function (v) { return !wallMode(v); } },
      { key: 'dy', label: 'Y 方向の要素（X 座標 m, D kN/mm）', type: 'text', def: '0, 50; 8, 50', show: function (v) { return !wallMode(v); } },
      { h: '重心' },
      { key: 'gmode', label: '重心の与え方', type: 'sel', options: ['直接入力', '柱の長期軸力から'], def: '直接入力' },
      { key: 'XG', label: '重心 X 座標', sym: 'XG', unit: 'm', def: 2.914, show: function (v) { return v.gmode === '直接入力'; } },
      { key: 'YG', label: '重心 Y 座標', sym: 'YG', unit: 'm', def: 6.285, show: function (v) { return v.gmode === '直接入力'; } },
      { key: 'Ns', label: '柱軸力（X m, Y m, N kN）', type: 'text', def: '0, 0, 300; 6, 0, 300; 0, 8, 300; 6, 8, 300', show: function (v) { return v.gmode !== '直接入力'; } },
      { key: 'Rlim', label: '偏心率の制限', sym: 'Re ≦', def: 0.15 },
      { h: '層間変形角（0 で省略）' },
      { key: 'h', label: '階高', sym: 'h', unit: 'mm', def: 0 },
      { key: 'dX', label: 'X 方向の層間変位', sym: 'δx', unit: 'mm', def: 0 },
      { key: 'dY', label: 'Y 方向の層間変位', sym: 'δy', unit: 'mm', def: 0 },
      { key: 'rlim', label: '層間変形角の制限 1/', def: 200 }
    ],
    figure: function (v, K) {
      var G = CHART.fig, wall = wallMode(v), K0 = new CHART.Calc(), outs = (K && K.outs) || {}, EX, EY, nf = function (x) { return String(+(+x).toPrecision(5)); };
      try { EX = parseEl(wall ? v.ex : v.dx, wall, K0, 'X'); EY = parseEl(wall ? v.ey : v.dy, wall, K0, 'Y'); } catch (e) { return [{ title: '耐震要素の配置', svg: G.svg(300, 50, G.T(150, 30, '耐震要素の入力を確認してください')) }]; }
      if (!EX.length || !EY.length) return [{ title: '耐震要素の配置', svg: G.svg(300, 50, G.T(150, 30, 'X・Y 両方向の要素を入力してください')) }];
      var val = function (k) { return outs[k] && isFinite(outs[k].value) ? outs[k].value : null; };
      var XG = null, YG = null, XK = val('XK'), YK = val('YK');
      if (v.gmode === '直接入力') { XG = v.XG; YG = v.YG; }
      else { var sn = 0, sx = 0, sy = 0; String(v.Ns || '').split(/[;；\n]/).forEach(function (t) { var a = t.trim().split(/[,，\s]+/).map(Number); if (a.length === 3 && a.every(isFinite)) { sn += a[2]; sx += a[0] * a[2]; sy += a[1] * a[2]; } }); if (sn > 0) { XG = sx / sn; YG = sy / sn; } }
      var cx = EY.map(function (e) { return e.c; }), cy = EX.map(function (e) { return e.c; });
      [XG, XK].forEach(function (a) { if (a != null) cx.push(a); }); [YG, YK].forEach(function (a) { if (a != null) cy.push(a); });
      var x0 = Math.min.apply(null, cx), x1 = Math.max.apply(null, cx), y0 = Math.min.apply(null, cy), y1 = Math.max.apply(null, cy);
      var spX = (x1 - x0) || 1, spY = (y1 - y0) || 1;
      var lx = EX.map(function (e) { return wall ? e.l / 1000 : spX * 0.4; }), ly = EY.map(function (e) { return wall ? e.l / 1000 : spY * 0.4; });
      var xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
      var bx0 = Math.min(x0, xm - Math.max.apply(null, lx) / 2), bx1 = Math.max(x1, xm + Math.max.apply(null, lx) / 2);
      var by0 = Math.min(y0, ym - Math.max.apply(null, ly) / 2), by1 = Math.max(y1, ym + Math.max.apply(null, ly) / 2);
      var W = 560, H = 360, pl = 120, pr = 120, pt = 20, pb = 92;
      var sc = Math.min((W - pl - pr) / ((bx1 - bx0) || 1), (H - pt - pb) / ((by1 - by0) || 1));
      var ox = pl + ((W - pl - pr) - (bx1 - bx0) * sc) / 2, oy = pt + ((H - pt - pb) - (by1 - by0) * sc) / 2;
      var X = function (x) { return ox + (x - bx0) * sc; }, Y = function (y) { return oy + (by1 - y) * sc; };
      var s = '';
      EX.forEach(function (e) { s += G.L(X(bx0), Y(e.c), X(bx1), Y(e.c), { w: 0.5, dash: '4 3', c: '#9aa5af' }) + G.T(X(bx0) - 6, Y(e.c) + 4, 'Y=' + nf(e.c) + (wall ? '  t' + nf(e.t) + '×' + nf(e.l) + (e.op ? '−' + nf(e.op) : '') : '  D=' + nf(e.D)), { a: 'end', size: 9.5 }); });
      EY.forEach(function (e, i) { var dy = (i % 2) * 24; s += G.L(X(e.c), Y(by0), X(e.c), Y(by1), { w: 0.5, dash: '4 3', c: '#9aa5af' }) + G.T(X(e.c), Y(by0) + 14 + dy, 'X=' + nf(e.c), { size: 9.5 }) + G.T(X(e.c), Y(by0) + 26 + dy, wall ? 't' + nf(e.t) + '×' + nf(e.l) + (e.op ? '−' + nf(e.op) : '') : 'D=' + nf(e.D), { size: 9, c: '#5d6b77' }); });
      EX.forEach(function (e, i) {
        var a = X(xm - lx[i] / 2), b = X(xm + lx[i] / 2);
        s += G.L(a, Y(e.c), b, Y(e.c), { w: 4 });
      });
      EY.forEach(function (e, i) {
        var a = Y(ym - ly[i] / 2), b = Y(ym + ly[i] / 2);
        s += G.L(X(e.c), a, X(e.c), b, { w: 4 });
      });
      var lxp = W - pr + 10, gy = XG != null && YG != null ? Y(YG) : 0, ky = XK != null && YK != null ? Y(YK) : 0;
      if (gy && ky && Math.abs(gy - ky) < 16) { if (gy <= ky) { gy -= 8; ky += 8; } else { gy += 8; ky -= 8; } }
      if (XG != null && YG != null) s += G.C(X(XG), Y(YG), 4.5, { fill: '#1f2a33' }) + G.L(X(XG) + 5, Y(YG), lxp - 3, gy, { w: 0.6 }) + G.T(lxp, gy + 4, 'G (' + nf(XG) + ', ' + nf(YG) + ')', { a: 'start', size: 10.5 });
      if (XK != null && YK != null) s += G.L(X(XK) - 7, Y(YK), X(XK) + 7, Y(YK), { w: 1.6 }) + G.L(X(XK), Y(YK) - 7, X(XK), Y(YK) + 7, { w: 1.6 }) + G.C(X(XK), Y(YK), 7, { w: 0.8 }) + G.L(X(XK) + 7, Y(YK), lxp - 3, ky, { w: 0.6 }) + G.T(lxp, ky + 4, 'K (' + nf(XK) + ', ' + nf(YK) + ')', { a: 'start', size: 10.5 });
      s += G.L(10, H - 30, 40, H - 30, { w: 1 }) + G.T(44, H - 26, 'X', { a: 'start' }) + G.L(10, H - 30, 10, H - 60, { w: 1 }) + G.T(10, H - 64, 'Y');
      s += G.T(W / 2 + 40, H - 6, '太線＝' + (wall ? '耐力壁（t×l−開口、mm）' : '耐震要素（D）') + '。壁の長さ方向の位置は模式', { size: 9.5, c: '#5d6b77' });
      var out = [{ title: '耐震要素の平面（G 重心・K 剛心）', svg: G.svg(W, H, s) }];
      if (v.h > 0 && (v.dX > 0 || v.dY > 0)) {
        var t = '', fx = 90, fw = 90, fh = 120, fy = 36, dd = 22, dv = v.dX > 0 ? v.dX : v.dY;
        t += G.L(fx - 20, fy + fh, fx + fw + 40, fy + fh, { w: 2 }) + G.L(fx, fy + fh, fx + dd, fy, { w: 2 }) + G.L(fx + fw, fy + fh, fx + fw + dd, fy, { w: 2 }) + G.L(fx + dd, fy, fx + fw + dd, fy, { w: 2 });
        t += G.L(fx, fy, fx + fw, fy, { w: 0.6, dash: '3 3', c: '#9aa5af' }) + G.dimV(fx - 22, fy, fy + fh, 'h = ' + nf(v.h) + ' mm');
        t += G.dimH(fx, fx + dd, fy - 10, 'δ = ' + nf(dv) + ' mm');
        t += G.T(fx + fw + 50, fy + 60, 'δ/h = 1/' + nf(v.h / dv) + '（制限 1/' + nf(v.rlim) + '）', { a: 'start' });
        out.push({ title: '層間変形角（' + (v.dX > 0 ? 'X' : 'Y') + ' 方向）', svg: G.svg(420, fy + fh + 30, t) });
      }
      return out;
    },
    calc: function (v, K) {
      var wall = wallMode(v), uD = wall ? 'mm²' : 'kN/mm';
      var EX = parseEl(wall ? v.ex : v.dx, wall, K, 'X 方向の要素'), EY = parseEl(wall ? v.ey : v.dy, wall, K, 'Y 方向の要素');
      if (!EX.length || !EY.length) K.stop('X・Y 両方向の耐震要素を入力');
      if (wall) K.note('剛性は壁量に比例するとして D = t×(l − 開口)');

      function rigid(E, dir) {
        var axis = dir === 'X' ? 'Y' : 'X';
        K.h(dir + ' 方向加力の要素と剛心');
        E.forEach(function (e, i) {
          K.txt((i + 1) + '', axis + ' = ' + f(e.c) + ' m　' + (wall ? 't = ' + f(e.t) + '、l = ' + f(e.l) + (e.op ? '、開口 ' + f(e.op) : '') + '　' : '') + 'D = ' + f(e.D) + ' ' + uD);
        });
        var SD = E.reduce(function (p, e) { return p + e.D; }, 0), SDc = E.reduce(function (p, e) { return p + e.D * e.c; }, 0);
        if (!(SD > 0)) K.stop(dir + ' 方向の剛性の和が 0');
        K.v('剛性の和', 'ΣD' + dir.toLowerCase(), SD, uD, '', '', 'SD' + dir);
        K.v('', 'ΣD' + dir.toLowerCase() + '·' + axis, SDc, uD + '·m');
        var c = K.v('剛心', axis + 'K', SDc / SD, 'm', 'ΣD·' + axis + '/ΣD', f(SDc) + '/' + f(SD), axis + 'K');
        var I = E.reduce(function (p, e) { return p + e.D * Math.pow(e.c - c, 2); }, 0);
        K.v('', 'ΣD' + dir.toLowerCase() + '(' + axis + '−' + axis + 'K)²', I, uD + '·m²', '', '', 'I' + dir);
        return { SD: SD, c: c, I: I };
      }
      var X = rigid(EX, 'X'), Y = rigid(EY, 'Y');

      K.h('重心');
      var XG, YG;
      if (v.gmode === '直接入力') {
        XG = K.v('重心', 'XG', v.XG, 'm', '入力'); YG = K.v('重心', 'YG', v.YG, 'm', '入力');
      } else {
        var Ns = [];
        String(v.Ns || '').split(/[;；\n]/).forEach(function (t) {
          t = t.trim(); if (!t) return;
          var a = t.split(/[,，\s]+/).filter(function (x) { return x !== ''; }).map(Number);
          if (a.length !== 3 || a.some(function (x) { return !isFinite(x); })) K.stop('柱軸力：「X, Y, N」の形で入力「' + t + '」');
          Ns.push(a);
        });
        var SN = Ns.reduce(function (p, a) { return p + a[2]; }, 0);
        if (!(SN > 0)) K.stop('柱軸力の和が 0');
        K.v('軸力の和', 'ΣN', SN, 'kN', '', '', 'SN');
        XG = K.v('重心', 'XG', Ns.reduce(function (p, a) { return p + a[0] * a[2]; }, 0) / SN, 'm', 'ΣN·X/ΣN', '', 'XG');
        YG = K.v('重心', 'YG', Ns.reduce(function (p, a) { return p + a[1] * a[2]; }, 0) / SN, 'm', 'ΣN·Y/ΣN', '', 'YG');
      }

      K.h('ねじり剛性・弾力半径・偏心率');
      var KR = K.v('ねじり剛性', 'KR', X.I + Y.I, uD + '·m²', 'ΣDx(Y−YK)² + ΣDy(X−XK)²', f(X.I) + ' + ' + f(Y.I), 'KR');
      var rex = K.v('弾力半径（X 方向）', 'rex', Math.sqrt(KR / X.SD), 'm', '√(KR/ΣDx)', '√(' + f(KR) + '/' + f(X.SD) + ')', 'rex');
      var rey = K.v('弾力半径（Y 方向）', 'rey', Math.sqrt(KR / Y.SD), 'm', '√(KR/ΣDy)', '√(' + f(KR) + '/' + f(Y.SD) + ')', 'rey');
      var ey = K.v('偏心距離（X 方向加力）', 'ey', Math.abs(YG - X.c), 'm', '|YG − YK|', '|' + f(YG) + ' − ' + f(X.c) + '|', 'ey');
      var ex = K.v('偏心距離（Y 方向加力）', 'ex', Math.abs(XG - Y.c), 'm', '|XG − XK|', '|' + f(XG) + ' − ' + f(Y.c) + '|', 'ex');
      var Rex = K.v('偏心率（X 方向）', 'Rex', ey / rex, '', 'ey/rex', f(ey) + '/' + f(rex), 'Rex');
      var Rey = K.v('偏心率（Y 方向）', 'Rey', ex / rey, '', 'ex/rey', f(ex) + '/' + f(rey), 'Rey');
      [['X', Rex], ['Y', Rey]].forEach(function (a) {
        var R = a[1], fe = Fe(R);
        K.v('Fe（' + a[0] + ' 方向）', 'Fe' + a[0].toLowerCase(), fe, '', R <= 0.15 ? 'Re ≦ 0.15 → 1.0' : R >= 0.45 ? 'Re ≧ 0.45 → 1.5' : '1.0 + 0.5(Re − 0.15)/0.3',
          R > 0.15 && R < 0.45 ? '1.0 + 0.5×(' + f(R) + ' − 0.15)/0.3' : '', 'Fe' + a[0].toLowerCase());
      });
      if (v.Rlim > 0) {
        K.check('偏心率（X 方向）', Rex, v.Rlim, '', { sym: 'Rex', key: 'cRex' });
        K.check('偏心率（Y 方向）', Rey, v.Rlim, '', { sym: 'Rey', key: 'cRey' });
      }

      if (v.h > 0 && (v.dX > 0 || v.dY > 0)) {
        if (!(v.rlim > 0)) K.stop('層間変形角の制限が未入力');
        K.h('層間変形角（令82条の2）');
        [['X', v.dX], ['Y', v.dY]].forEach(function (a) {
          if (!(a[1] > 0)) return;
          var r = K.v('層間変形角（' + a[0] + ' 方向）', 'δ/h', a[1] / v.h, 'rad', 'δ/h', f(a[1]) + '/' + f(v.h), 'r' + a[0]);
          K.v('', 'h/δ', v.h / a[1], '', '', '1/' + f(v.h / a[1], 0), 'inv' + a[0]);
          K.check('層間変形角（' + a[0] + ' 方向）', r, 1 / v.rlim, 'rad', { sym: 'δ/h' });
        });
      }
    },
    excel: [{
      id: 'wcac76532', label: '偏心率.xls（偏心率 4 階）', sheet: '偏心率',
      set: function (v) {
        if (!wallMode(v) || v.gmode !== '直接入力') throw new Error('「壁量」「重心は直接入力」で照合');
        var K0 = new CHART.Calc(), EX = parseEl(v.ex, true, K0, 'X'), EY = parseEl(v.ey, true, K0, 'Y'), o = {};
        if (EX.length > 5 || EY.length > 5) throw new Error('エクセルは各方向 5 件まで');
        if (EX.concat(EY).some(function (e) { return e.op; })) throw new Error('開口なしのときだけ照合');
        for (var i = 0; i < 5; i++) {
          var a = EX[i], b = EY[i];
          o['E' + (17 + i)] = a ? a.c : null; o['F' + (17 + i)] = a ? a.t : null; o['G' + (17 + i)] = a ? a.l : null;
          o['E' + (52 + i)] = b ? b.c : null; o['F' + (52 + i)] = b ? b.t : null; o['G' + (52 + i)] = b ? b.l : null;
        }
        o.D82 = v.YG; o.D92 = v.XG;
        return o;
      },
      get: [
        { key: 'YK', cell: 'N22', label: '剛心 YK' },
        { key: 'XK', cell: 'N57', label: '剛心 XK' },
        { key: 'KR', cell: 'H82', label: 'ねじり剛性 KR' },
        { key: 'rex', cell: 'J82', label: '弾力半径 rex' },
        { key: 'ey', cell: 'L82', label: '偏心距離 ey' },
        { key: 'Rex', cell: 'N82', label: '偏心率 Rex' },
        { key: 'Rey', cell: 'N92', label: '偏心率 Rey' },
        { key: 'Fex', cell: 'P82', label: 'Fex' }
      ],
      note: 'エクセルの Σ 行 P22・P57 が SUM でなく (E−N)²×L のため KR が違う。Fe の式も告示と違う（照合メモ 2）。'
    }, {
      id: 'wcac76532', label: '偏心率.xls（層間変形角 12 行）', sheet: '層間変形角',
      set: function (v) {
        if (!(v.h > 0 && v.dX > 0 && v.dY > 0)) throw new Error('階高と X・Y の層間変位を入れて照合');
        return { E12: v.h / 10, F12: v.dX / 10, G12: v.dY / 10 };
      },
      get: [{ key: 'invX', cell: 'H12', label: 'h/δx' }, { key: 'invY', cell: 'I12', label: 'h/δy' }]
    }]
  });
})();
