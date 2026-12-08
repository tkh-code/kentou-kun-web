/* 共通 屋根ふき材等の検討（令82条の4、平12建告1458号）
 * W = q̄·Ĉf、q̄ = 0.6·Er²·V0²（Er は平12建告1454号、粗度区分Ⅳは Ⅲ の値）。
 * 帳壁：正 Ĉpe = Cpe（表8）× Gpe（表9、Z による）、負は表10（H による）。Ĉpi は表11。
 * 屋根（切妻・片流れ・のこぎり）：正 Ĉpe = Cpe（表1、θ）× Gpe（表2、H による）、負は表3。Ĉpi は表6。
 * ガラスの許容耐力 P = 300·k1·k2/A·(t + t²/4)（同告示 第1項第二号）。
 * 未対応：円弧屋根・独立上家、風洞試験。
 */
(function () {
  'use strict';
  var f = CHART.f;
  var RG = { 'Ⅰ': [5, 250, 0.10], 'Ⅱ': [5, 350, 0.15], 'Ⅲ': [5, 450, 0.20], 'Ⅳ': [10, 550, 0.27] };
  var GPE = { 'Ⅰ': [2.2, 1.9], 'Ⅱ': [2.6, 2.1], 'Ⅲ': [3.1, 2.3], 'Ⅳ': [3.1, 2.3] };
  var PART = ['帳壁', '屋根（切妻・片流れ・のこぎり）'];
  var WNEG = ['一般部', '隅角部（端から 0.1a′）'];
  // 表3 の部位（告示の図の部位）。値は θ ≦10°・20°・≧30°
  var RNEG = { '部位1（−2.5）': [-2.5, -2.5, -2.5], '部位2（−3.2）': [-3.2, -3.2, -3.2], '部位3（10°以下 −4.3）': [-4.3, -3.2, -3.2], '部位4（20° −5.4）': [-3.2, -5.4, -3.2] };
  var TYPE = ['閉鎖型', '開放型（風上開放）', '開放型（風下開放）'];
  var K1 = { '普通板ガラス': 1.0, '磨き板ガラス': 0.8, 'フロート板ガラス': 0, '倍強度ガラス': 2.0, '強化ガラス': 3.5, '網入・線入磨き板ガラス': 0.8, '網入・線入型板ガラス': 0.6, '型板ガラス': 0.6, '色焼付ガラス': 2.0 };
  var KOSEI = ['単板ガラス', '合わせガラス', '複層ガラス'];
  var isWall = function (v) { return v.part === PART[0]; };
  var glass = function (v) { return v.chk === 'ガラス'; };
  function lin(x, x1, x2, y1, y2) { return x <= x1 ? y1 : x >= x2 ? y2 : y1 + (y2 - y1) * (x - x1) / (x2 - x1); }
  function k1Of(kind, t) {
    if (kind !== 'フロート板ガラス') return K1[kind];
    return t <= 8 ? 1.0 : t <= 12 ? 0.9 : t <= 20 ? 0.8 : 0.75;
  }

  CHART.register({
    id: 'c_roof', group: '共通', no: '共通-3', title: '屋根ふき材等の検討',
    ref: '令82条の4、平12建告1458号（帳壁 表8〜11、屋根 表1〜3・6、ガラス）、平12建告1454号（Er）',
    inputs: [
      { h: '平均速度圧' },
      { key: 'rough', label: '地表面粗度区分', type: 'sel', options: ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'], def: 'Ⅲ' },
      { key: 'V0', label: '基準風速', sym: 'V0', unit: 'm/s', def: 34 },
      { key: 'H', label: '建築物の高さと軒の高さの平均', sym: 'H', unit: 'm', def: 34.5 },
      { key: 'Y', label: '速度圧の割増（再現期間の補正 Y、告示は 1.0）', sym: 'Y', def: 1.0 },
      { h: '部位' },
      { key: 'part', label: '検討する部位', type: 'sel', options: PART, def: PART[0] },
      { key: 'Z', label: '帳壁の部分の高さ', sym: 'Z', unit: 'm', def: 30.9, show: isWall },
      { key: 'wneg', label: '負圧の部位', type: 'sel', options: WNEG, def: WNEG[1], show: isWall },
      { key: 'theta', label: '屋根勾配', sym: 'θ', unit: '度', def: 5, show: function (v) { return !isWall(v); } },
      { key: 'rneg', label: '負圧の部位（表3）', type: 'sel', options: Object.keys(RNEG), def: '部位3（10°以下 −4.3）', show: function (v) { return !isWall(v); } },
      { key: 'type', label: '建築物の形式', type: 'sel', options: TYPE, def: TYPE[0] },
      { h: '外装材の耐力' },
      { key: 'chk', label: '検定', type: 'sel', options: ['なし', 'ガラス', '許容風圧力を入力'], def: 'ガラス' },
      { key: 'gkind', label: 'ガラスの種類', type: 'sel', options: Object.keys(K1), def: 'フロート板ガラス', show: glass },
      { key: 'gkosei', label: 'ガラスの構成', type: 'sel', options: KOSEI, def: '複層ガラス', show: glass },
      { key: 't1', label: '厚さ（複層・合わせは 1 枚目）', sym: 't1', unit: 'mm', def: 8, show: glass },
      { key: 't2', label: '厚さ（2 枚目）', sym: 't2', unit: 'mm', def: 8, show: function (v) { return glass(v) && v.gkosei !== KOSEI[0]; } },
      { key: 'A', label: 'ガラスの見付面積', sym: 'A', unit: 'm2', def: 3.65, show: glass },
      { key: 'Wa', label: '許容風圧力（正）', unit: 'N/m2', def: 2000, show: function (v) { return v.chk === '許容風圧力を入力'; } },
      { key: 'Wan', label: '許容風圧力（負、絶対値）', unit: 'N/m2', def: 2000, show: function (v) { return v.chk === '許容風圧力を入力'; } }
    ],
    figure: function (v, K) {
      var G = CHART.fig, outs = (K && K.outs) || {}, nf = function (x) { return String(+(+x).toPrecision(5)); }, wall = isWall(v), s = '', out = [];
      var val = function (k) { return outs[k] && isFinite(outs[k].value) ? outs[k].value : null; };
      var arrow = function (x1, y1, x2, y2) {
        var a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), sn = Math.sin(a), hx = x2 - 7 * c, hy = y2 - 7 * sn;
        return G.L(x1, y1, x2, y2, { w: 1.2 }) + G.P('M' + x2 + ' ' + y2 + 'L' + (hx - 3.5 * sn).toFixed(1) + ' ' + (hy + 3.5 * c).toFixed(1) + 'L' + (hx + 3.5 * sn).toFixed(1) + ' ' + (hy - 3.5 * c).toFixed(1) + 'Z', { fill: '#1f2a33', w: 0.5 });
      };
      var WP = val('WP'), WN = val('WN'), W = 440, Hh = 250, gy = 215;
      if (wall) {
        var hp = 160, bx = 180, bw = 90, top = gy - hp, H = v.H > 0 ? v.H : 1, zy = gy - Math.min(Math.max(v.Z, 0), H * 1.1) / H * hp;
        s += G.R(bx, top, bw, hp, { fill: '#f4f1ea' }) + G.L(bx - 30, gy, bx + bw + 60, gy, { w: 2 }) + G.T(bx + bw + 60, gy + 14, 'GL', { a: 'end', size: 10 });
        s += G.R(bx + bw - 4, zy - 10, 8, 20, { fill: '#cfd6dc' }) + G.L(bx + bw + 4, zy, bx + bw + 40, zy, { w: 0.6, dash: '2 2', c: '#5d6b77' });
        s += G.dimV(bx + bw + 76, top, gy, 'H = ' + nf(v.H) + ' m') + G.dimV(bx + bw + 40, zy, gy, 'Z = ' + nf(v.Z) + ' m');
        for (var i = 0; i < 3; i++) { var ay = top + 30 + i * 50; s += arrow(30, ay, bx - 8, ay); }
        s += G.T(30, top + 12, '風  V0 = ' + nf(v.V0) + ' m/s', { a: 'start', size: 10.5 });
        for (var j = 0; j < 3; j++) { var by = top + 30 + j * 50; s += arrow(bx + bw + 2, by, bx + bw + 24, by); }
        s += G.T(bx + bw / 2, top - 8, '帳壁の風圧力（' + (WP != null ? '正 ' + nf(WP) + ' N/m2' : '正') + '、' + (WN != null ? '負 ' + nf(WN) + ' N/m2' : '負') + '）', { size: 10.5 });
                s += G.T(bx + bw / 2, gy + 30, '粗度区分 ' + v.rough + '、' + v.type + '、負圧の部位：' + String(v.wneg).replace(/（.*/, ''), { size: 10, c: '#5d6b77' });
        out.push({ title: '建物の高さ H と検討部位の高さ Z（帳壁）', svg: G.svg(W, Hh, s) });
      } else {
        var th = v.theta, tr = Math.min(Math.max(th, 0), 60) * Math.PI / 180, bw2 = 200, bx2 = 120, wh = 70, half = bw2 / 2, rise = Math.max(2, Math.tan(tr) * half);
        if (rise > 80) rise = 80;
        var top2 = gy - wh;
        s += G.R(bx2, top2, bw2, wh, { fill: '#f4f1ea' }) + G.L(bx2 - 30, gy, bx2 + bw2 + 30, gy, { w: 2 });
        s += G.P('M' + (bx2 - 10) + ' ' + top2 + 'L' + (bx2 + half) + ' ' + (top2 - rise) + 'L' + (bx2 + bw2 + 10) + ' ' + top2, { w: 2 });
        s += G.L(bx2 + half, top2 - rise, bx2 + half, top2, { w: 0.5, dash: '3 3', c: '#9aa5af' });
        s += G.L(bx2 - 10, top2, bx2 + bw2 + 10, top2, { w: 0.5, dash: '3 3', c: '#9aa5af' });
        s += G.T(bx2 + 14, top2 - 6, 'θ = ' + nf(th) + '°', { a: 'start', size: 10.5 });
        s += G.dimV(bx2 + bw2 + 36, top2 - rise, gy, 'H = ' + nf(v.H) + ' m（高さと軒高の平均）');
        for (var k = 0; k < 4; k++) { var px = bx2 + 14 + k * 46, py = top2 - ((px - (bx2 - 10)) / (half + 10)) * rise; if (px > bx2 + half) py = top2 - rise + ((px - (bx2 + half)) / (half + 10)) * rise; s += arrow(px - 14, py - 38, px, py - 4); }
        s += G.T(bx2 + half, top2 - rise - 30, '屋根面の風圧力（' + (WP != null ? '正 ' + nf(WP) + ' N/m2' : '正') + '、' + (WN != null ? '負 ' + nf(WN) + ' N/m2' : '負') + '）', { size: 10.5 });
        s += G.T(bx2 + half, gy + 30, '負圧の部位：' + v.rneg + '、' + v.type, { size: 10, c: '#5d6b77' });
        out.push({ title: '屋根の勾配 θ と建物の高さ H', svg: G.svg(W + 40, Hh, s) });
      }
      if (glass(v)) {
        var g = '', k1 = 7, t1 = v.t1 || 0, t2 = v.gkosei === KOSEI[0] ? 0 : (v.t2 || 0), gx = 30, gh = 90, gyy = 30, gap = 14;
        g += G.T(gx, 18, v.gkind + '／' + v.gkosei, { a: 'start', size: 10.5 });
        g += G.R(gx, gyy, t1 * k1, gh, { fill: '#dbe7f2' });
        var xe = gx + t1 * k1;
        if (t2 > 0) {
          if (v.gkosei === KOSEI[2]) { g += G.L(xe, gyy + 4, xe, gyy + gh - 4, { w: 0.5, dash: '2 2' }) + G.T(xe + gap / 2, gyy + gh + 14, '中空層', { size: 9.5, c: '#5d6b77' }); xe += gap; }
          g += G.R(xe, gyy, t2 * k1, gh, { fill: '#dbe7f2' }); xe += t2 * k1;
        }
        g += G.T(gx + t1 * k1 / 2, gyy + gh + 36, 't1 = ' + nf(t1) + (t2 > 0 ? '  t2 = ' + nf(t2) : '') + ' mm', { a: 'start', size: 10.5 });
        var side = Math.max(30, Math.min(110, Math.sqrt(v.A > 0 ? v.A : 1) * 50)), ex = xe + 90;
        g += G.R(ex, gyy, side, side * 0.9, { fill: '#eef3f8' }) + G.L(ex, gyy, ex + side, gyy + side * 0.9, { w: 0.5, c: '#9aa5af' }) + G.L(ex + side, gyy, ex, gyy + side * 0.9, { w: 0.5, c: '#9aa5af' });
        g += G.T(ex + side / 2, gyy + side * 0.9 + 16, 'A = ' + nf(v.A) + ' m2（見付）', { size: 10.5 });
        out.push({ title: 'ガラスの構成（断面は厚さを拡大）と見付', svg: G.svg(Math.max(ex + side + 30, 380), gyy + gh + 46, g) });
      }
      return out;
    },
    calc: function (v, K) {
      var H = v.H, rg = v.rough, wall = isWall(v);
      if (!(H > 0 && v.V0 > 0)) K.stop('H・V0 が未入力');
      if (!(v.Y >= 1)) K.stop('Y は 1.0 以上');
      var p = RG[rg === 'Ⅳ' ? 'Ⅲ' : rg], Zb = p[0], ZG = p[1], al = p[2];
      K.h('平均速度圧（1458号 第1項、Er は 1454号）');
      if (rg === 'Ⅳ') K.note('粗度区分Ⅳは Ⅲ の Zb・ZG・α を使う（1458号）');
      K.txt('Zb・ZG・α', Zb + ' m・' + ZG + ' m・' + al);
      var Er = K.v('平均風速の高さ方向の分布係数', 'Er', 1.7 * Math.pow(Math.max(H, Zb) / ZG, al), '', H > Zb ? '1.7(H/ZG)^α' : '1.7(Zb/ZG)^α', '1.7×(' + f(Math.max(H, Zb)) + '/' + ZG + ')^' + al, 'Er');
      var q = K.v('平均速度圧', 'q̄', 0.6 * Er * Er * v.V0 * v.V0 * v.Y * v.Y, 'N/m2', '0.6·Er²·V0²' + (v.Y !== 1 ? '·Y²' : ''), '0.6×' + f(Er) + '²×' + f(v.V0) + '²' + (v.Y !== 1 ? '×' + f(v.Y) + '²' : ''), 'q');

      var Cpe, Gpe, Cn, cpiP, cpiN, g = GPE[rg];
      if (wall) {
        var Z = v.Z;
        if (!(Z > 0)) K.stop('Z が未入力');
        if (Z > H * 1.5) K.warn('Z が H よりかなり大きい（H の入力を確認）');
        K.h('帳壁のピーク外圧係数（表8〜10）');
        if (H <= 5) Cpe = K.v('Cpe（表8）', 'Cpe', 1.0, '', 'H ≦ 5 → 1.0', '', 'Cpe');
        else if (Z <= 5) Cpe = K.v('Cpe（表8）', 'Cpe', Math.pow(5 / H, 2 * al), '', '(5/H)^2α', '(5/' + f(H) + ')^' + f(2 * al), 'Cpe');
        else Cpe = K.v('Cpe（表8）', 'Cpe', Math.pow(Z / H, 2 * al), '', '(Z/H)^2α', '(' + f(Z) + '/' + f(H) + ')^' + f(2 * al), 'Cpe');
        Gpe = K.v('Gpe（表9、Z による）', 'Gpe', lin(Z, 5, 40, g[0], g[1]), '', 'Z≦5：' + g[0] + '、Z≧40：' + g[1] + '、間は直線', Z > 5 && Z < 40 ? g[0] + ' + (' + g[1] + '−' + g[0] + ')×(' + f(Z) + '−5)/35' : '', 'Gpe');
        var neg = v.wneg === WNEG[0] ? [-1.8, -2.4] : [-2.2, -3.0];
        Cn = K.v('負のピーク外圧係数（表10、' + v.wneg + '）', 'Ĉpe', lin(H, 45, 60, neg[0], neg[1]), '', 'H≦45：' + neg[0] + '、H≧60：' + neg[1] + '、間は直線', H > 45 && H < 60 ? f(neg[0]) + ' + (' + f(neg[1] - neg[0]) + ')×(' + f(H) + '−45)/15' : '', 'Cn');
      } else {
        var th = v.theta;
        if (!(th >= 0 && th <= 90)) K.stop('θ は 0〜90 度');
        K.h('屋根面のピーク外圧係数（表1〜3）');
        Cpe = th < 10 ? 0 : th <= 30 ? lin(th, 10, 30, 0, 0.2) : th <= 45 ? lin(th, 30, 45, 0.2, 0.4) : lin(th, 45, 90, 0.4, 0.8);
        Cpe = K.v('Cpe（表1、θ）', 'Cpe', Cpe, '', 'θ=10°:0、30°:0.2、45°:0.4、90°:0.8 の直線補間', '', 'Cpe');
        Gpe = K.v('Gpe（表2、H による）', 'Gpe', lin(H, 5, 40, g[0], g[1]), '', 'H≦5：' + g[0] + '、H≧40：' + g[1] + '、間は直線', H > 5 && H < 40 ? g[0] + ' + (' + g[1] + '−' + g[0] + ')×(' + f(H) + '−5)/35' : '', 'Gpe');
        var r = RNEG[v.rneg];
        Cn = K.v('負のピーク外圧係数（表3、' + v.rneg + '）', 'Ĉpe', th <= 10 ? r[0] : th >= 30 ? r[2] : th <= 20 ? lin(th, 10, 20, r[0], r[1]) : lin(th, 20, 30, r[1], r[2]), '',
          'θ≦10：' + r[0] + '、20°：' + r[1] + '、θ≧30：' + r[2] + '、間は直線', '', 'Cn');
        if (th < 10) K.note('θ < 10° は正の Ĉpe（Cpe = 0）の計算を省略できる');
      }
      var Cp = K.v('正のピーク外圧係数', 'Ĉpe', Cpe * Gpe, '', 'Cpe·Gpe', f(Cpe) + '×' + f(Gpe), 'Cp');
      if (v.type === TYPE[0]) { cpiP = -0.5; cpiN = 0; } else if (v.type === TYPE[1]) { cpiP = cpiN = 1.5; } else { cpiP = cpiN = -1.2; }
      K.h('ピーク風力係数・風圧力（Ĉf = Ĉpe − Ĉpi、表' + (wall ? '11' : '6') + '）');
      K.txt('Ĉpi', v.type + '：Ĉpe ≧ 0 のとき ' + cpiP + '、Ĉpe < 0 のとき ' + cpiN);
      var CfP = K.v('ピーク風力係数（正）', 'Ĉf', Cp - cpiP, '', 'Ĉpe − Ĉpi', f(Cp) + ' − (' + f(cpiP) + ')', 'CfP');
      var CfN = K.v('ピーク風力係数（負）', 'Ĉf', Cn - cpiN, '', 'Ĉpe − Ĉpi', f(Cn) + ' − (' + f(cpiN) + ')', 'CfN');
      var WP = K.v('風圧力（正）', 'W', q * CfP, 'N/m2', 'q̄·Ĉf', f(q) + '×' + f(CfP), 'WP');
      var WN = K.v('風圧力（負）', 'W', q * CfN, 'N/m2', 'q̄·Ĉf', f(q) + '×' + f(CfN), 'WN');

      if (v.chk === 'ガラス') {
        K.h('ガラスの許容耐力（1458号 第1項第二号）');
        var A = v.A, t1 = v.t1, t2 = v.t2, ko = v.gkosei;
        if (!(A > 0 && t1 > 0) || (ko !== KOSEI[0] && !(t2 > 0))) K.stop('ガラスの厚さ・面積が未入力');
        var P;
        function Pof(k1, k2, t) { return 300 * k1 * k2 / A * (t + t * t / 4); }
        if (ko === KOSEI[0]) {
          var k1 = K.v('k1（' + v.gkind + '）', 'k1', k1Of(v.gkind, t1), '', '表の値');
          P = K.v('許容耐力', 'P', Pof(k1, 1.0, t1), 'N/m2', '300·k1·k2/A·(t + t²/4)', '300×' + f(k1) + '×1.0/' + f(A) + '×(' + f(t1) + ' + ' + f(t1) + '²/4)', 'P');
        } else if (ko === KOSEI[1]) {
          var tt = t1 + t2, ka = k1Of(v.gkind, tt), kb = Math.min(k1Of(v.gkind, t1), k1Of(v.gkind, t2));
          var k1l = K.v('k1（合計厚さの単板と各ガラスの値の小さい方）', 'k1', Math.min(ka, kb), '', 'min(' + f(ka) + ', ' + f(kb) + ')');
          P = K.v('許容耐力', 'P', Pof(k1l, 0.75, tt), 'N/m2', '300·k1·0.75/A·(t + t²/4)、t = t1 + t2', '300×' + f(k1l) + '×0.75/' + f(A) + '×(' + f(tt) + ' + ' + f(tt) + '²/4)', 'P');
        } else {
          var Ps = [[t1, t2], [t2, t1]].map(function (x, i) {
            var t = x[0], rr = Math.min(x[1] / x[0], 2), k1x = k1Of(v.gkind, t), k2 = 0.75 * (1 + Math.pow(rr, 3));
            K.v('ガラス ' + (i + 1) + '（t = ' + f(t) + '）の r', 'r', rr, '', '対向ガラスの厚さ/t（2 以下）', f(x[1]) + '/' + f(t));
            K.v('', 'k2', k2, '', '0.75(1 + r³)', '0.75×(1 + ' + f(rr) + '³)');
            return K.v('ガラス ' + (i + 1) + ' の許容耐力', 'P' + (i + 1), Pof(k1x, k2, t), 'N/m2', '300·k1·k2/A·(t + t²/4)', '300×' + f(k1x) + '×' + f(k2) + '/' + f(A) + '×(' + f(t) + ' + ' + f(t) + '²/4)');
          });
          P = K.v('許容耐力（小さい方）', 'P', Math.min(Ps[0], Ps[1]), 'N/m2', 'min(P1, P2)', '', 'P');
        }
        K.check('風圧力（正）', WP, P, 'N/m2', { key: 'rP' });
        K.check('風圧力（負）', Math.abs(WN), P, 'N/m2', { key: 'rN' });
      } else if (v.chk === '許容風圧力を入力') {
        K.h('外装材の検定');
        K.check('風圧力（正）', WP, v.Wa, 'N/m2', { key: 'rP' });
        K.check('風圧力（負）', Math.abs(WN), v.Wan, 'N/m2', { key: 'rN' });
      }
    },
    excel: [{
      id: 'w86b7da6b', label: '屋根ふき材等の検討（ガラス 49・63・106 行）', sheet: 'ガラス',
      set: function (v) {
        if (!isWall(v) || v.type !== TYPE[0]) throw new Error('部位「帳壁」・閉鎖型で照合');
        var yl = { 1: '50年', 1.07: '100年', 1.15: '200年', 1.19: '300年', 1.25: '500年' }[v.Y];
        if (!yl) throw new Error('Y は 1.0・1.07・1.15・1.19・1.25 のどれかで照合');
        var p = RG[v.rough === 'Ⅳ' ? 'Ⅲ' : v.rough];
        var o = { B25: v.rough, D25: p[1], E25: p[2], F25: v.V0, G25: v.H, H25: yl, E49: v.Z, I49: -0.5, E63: v.Z, I63: 0 };
        if (glass(v)) {
          var c = [];
          if (v.gkosei === KOSEI[2]) [[v.t1, v.t2], [v.t2, v.t1]].forEach(function (x) { var r = Math.min(x[1] / x[0], 2); c.push([x[0], 0.75 * (1 + r * r * r)]); });
          else c.push(v.gkosei === KOSEI[1] ? [v.t1 + v.t2, 0.75] : [v.t1, 1]);
          c.sort(function (a, b) { return k1Of(v.gkind, a[0]) * a[1] * (a[0] + a[0] * a[0] / 4) - k1Of(v.gkind, b[0]) * b[1] * (b[0] + b[0] * b[0] / 4); });
          o.H106 = k1Of(v.gkind, c[0][0]); o.I106 = c[0][1]; o.J106 = c[0][0]; o.K106 = v.A;
        }
        return o;
      },
      get: [
        { key: 'Er', cell: 'I25', label: 'Er' },
        { key: 'q', cell: 'J25', label: '平均速度圧 q̄' },
        { key: 'Cpe', cell: 'F49', label: 'Cpe（正）' },
        { key: 'Gpe', cell: 'G49', label: 'Gpe' },
        { key: 'WP', cell: 'K49', label: '風圧力（正）' },
        { key: 'Cn', cell: 'F63', label: 'Ĉpe（負、隅角部）' },
        { key: 'WN', cell: 'K63', label: '風圧力（負）' },
        { key: 'P', cell: 'L106', label: 'ガラス許容耐力 P' }
      ],
      note: '帳壁・閉鎖型・隅角部で照合（エクセルの負は隅角部の値）。エクセルは H>45 の補間式と H≧60 の値が告示と違う（照合メモ 3）。複層は P の小さい方のガラスで比べる。'
    }]
  });
})();
