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
