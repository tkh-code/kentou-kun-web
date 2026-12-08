/* 木造 壁量計算（令和7年改正前の令46条）・四分割法・N値計算
 *   必要壁量：令46条4項 表2（床面積に乗ずる数値、旧表）・表3（見付面積に乗ずる数値）
 *   存在壁量：Σ 壁長 × 倍率 × cos²θ（X方向）／sin²θ（Y方向）、θ は X軸からの角度
 *   四分割法：平12建告1352（側端部分の壁量充足率、壁率比 ≧ 0.5）
 *   N値計算：平12建告1460 第二号ただし書き（グレー本の N値計算法）。倍率は筋かいの補正値を加えた値を入れる
 * 未対応：多雪区域の割増し（旧表の注）、3階建ての N値、偏心率・許容応力度計算
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var YN = ['しない', 'する'];
  // 令46条4項 表2（旧）：[階数][階] cm/m2
  var TBL = {
    '軽い屋根': { 1: { 1: 11 }, 2: { 1: 29, 2: 15 }, 3: { 1: 46, 2: 34, 3: 18 } },
    '重い屋根': { 1: { 1: 15 }, 2: { 1: 33, 2: 21 }, 3: { 1: 50, 2: 39, 3: 24 } }
  };
  // 平12建告1460 表三（N値の上限と仕様）
  var JOINT = [
    ['い', 0, '短ほぞ差し・かすがい'], ['ろ', 0.65, '長ほぞ差し込み栓・かど金物 CP-L'], ['は', 1.0, 'かど金物 CP-T・山形プレート VP'],
    ['に', 1.4, '羽子板ボルト・短冊金物'], ['ほ', 1.6, '羽子板ボルト＋スクリュー釘'], ['へ', 1.8, '引き寄せ金物 HD-B10'],
    ['と', 2.8, '引き寄せ金物 HD-B15'], ['ち', 3.7, '引き寄せ金物 HD-B20'], ['り', 4.7, '引き寄せ金物 HD-B25'], ['ぬ', 5.6, '引き寄せ金物 HD-B15×2']
  ];
  var FL = ['1階', '2階', '3階'];
  var SIDE = ['X方向 下側', 'X方向 上側', 'Y方向 左側', 'Y方向 右側'];
  function nst(v) { return v.nst === '3階建て' ? 3 : v.nst === '2階建て' ? 2 : 1; }
  function roofKey(v) { return v.roof.indexOf('重い') === 0 ? '重い屋根' : '軽い屋根'; }
  function lines(s) {
    return String(s || '').split(/[\n;]/).map(function (x) { return x.trim(); }).filter(function (x) { return x; })
      .map(function (x) { return x.split(/[,，、\t]/).map(function (y) { return y.trim(); }); });
  }
  function n(s) { return s === '' || s == null ? 0 : Number(String(s).replace(/[０-９．－]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })); }
  function walls(v, K) {
    var ns = nst(v);
    return lines(v.walls).map(function (x, k) {
      var no = k + 1;
      if (x.length < 7) K.stop('耐力壁 ' + no + ' 件目：階, 通り, 長さ, 角度, 倍率, X, Y の 7 項目が必要');
      var w = { fl: n(x[0]), name: x[1], L: n(x[2]), th: n(x[3]), m: n(x[4]), x: n(x[5]), y: n(x[6]) };
      if (!(w.fl >= 1 && w.fl <= ns && w.fl === Math.round(w.fl))) K.stop('耐力壁 ' + no + ' 件目：階が ' + x[0]);
      ['L', 'th', 'm', 'x', 'y'].forEach(function (p) { if (!isFinite(w[p])) K.stop('耐力壁 ' + no + ' 件目：数値でない項目がある'); });
      if (!(w.L > 0)) K.stop('耐力壁 ' + no + ' 件目：長さが 0');
      if (w.m < 0 || w.m > 5) K.stop('耐力壁 ' + no + ' 件目：倍率 ' + w.m + '（旧令46条の上限 5.0）');
      var r = w.th * Math.PI / 180;
      w.cx = Math.cos(r) * Math.cos(r); w.cy = Math.sin(r) * Math.sin(r);
      if (w.cx < 1e-12) w.cx = 0; if (w.cy < 1e-12) w.cy = 0;
      return w;
    });
  }

  CHART.register({
    id: 'w_wallqty', group: '木造', no: '木-22', title: '木造壁量計算（旧基準・四分割法・N値）',
    ref: '令46条4項（令和7年改正前）、平12建告1352・1460、グレー本（N値計算法）',
    figure: function (v) {
      var G = CHART.fig, T = G.T, L = G.L, R = G.R;
      var rows = String(v.walls || '').split(/[\n;]/).map(function (x) { return x.split(/[,，、\t]/).map(function (y) { return y.trim(); }); }).filter(function (r) { return r.length >= 7 && isFinite(+r[2]) && isFinite(+r[5]) && isFinite(+r[6]); });
      var ns = v.nst === '平屋' ? 1 : v.nst === '3階建て' ? 3 : 2, out = [];
      for (var fl = 1; fl <= ns; fl++) {
        var ws = rows.filter(function (r) { return +r[0] === fl; });
        if (!ws.length) continue;
        var ext = [].concat(v['ext' + fl] || []).map(Number), xs = [], ys = [];
        ws.forEach(function (r) { var l = +r[2], a = (+r[3]) * Math.PI / 180, cx = +r[5], cy = +r[6]; xs.push(cx - l / 2 * Math.cos(a), cx + l / 2 * Math.cos(a)); ys.push(cy - l / 2 * Math.sin(a), cy + l / 2 * Math.sin(a)); });
        var hasE = ext.length >= 4 && ext[1] > ext[0] && ext[3] > ext[2];
        var xa = hasE ? ext[0] : Math.min.apply(null, xs), xb = hasE ? ext[1] : Math.max.apply(null, xs), ya = hasE ? ext[2] : Math.min.apply(null, ys), yb = hasE ? ext[3] : Math.max.apply(null, ys);
        var dx = Math.max(xb - xa, 1), dy = Math.max(yb - ya, 1), k = Math.min(260 / dx, 170 / dy), x0 = 50, y0 = 24, s = '';
        s += R(x0, y0, dx * k, dy * k, { fill: '#f4f1ea', w: 1 });
        ws.forEach(function (r) {
          var l = +r[2], a = (+r[3]) * Math.PI / 180, cx = +r[5], cy = +r[6], ax = x0 + (cx - xa) * k, ay = y0 + (cy - ya) * k, ddx = l / 2 * Math.cos(a) * k, ddy = l / 2 * Math.sin(a) * k, hor = Math.abs(Math.cos(a)) > 0.5;
          s += L(ax - ddx, ay - ddy, ax + ddx, ay + ddy, { w: 3.4 });
          s += T(hor ? ax : ax + 6, hor ? ay - 6 : ay + 3, r[4], { size: 9, c: '#5d6b77', a: hor ? 'middle' : 'start' });
        });
        s += G.dimH(x0, x0 + dx * k, y0 + dy * k + 22, 'X ' + (Math.round(dx * 100) / 100) + ' m') + G.dimV(x0 - 16, y0, y0 + dy * k, 'Y ' + (Math.round(dy * 100) / 100) + ' m');
        s += T(x0, y0 + dy * k + 38, '太線：耐力壁（数字は倍率）', { a: 'start', size: 10, c: '#5d6b77' });
        out.push({ title: fl + '階 耐力壁の配置（' + ws.length + ' 本）', svg: G.svg(Math.max(x0 + dx * k + 30, 220), dy * k + 72, s) });
      }
      if (!out.length) out.push({ title: '耐力壁の配置', svg: G.svg(240, 40, T(120, 24, '耐力壁を入力してください')) });
      return out;
    },
    inputs: [
      { h: '建物' },
      { key: 'nst', label: '階数', type: 'sel', options: ['平屋', '2階建て', '3階建て'], def: '2階建て' },
      { key: 'roof', label: '屋根（令43条1項の表）', type: 'sel', options: ['軽い屋根（金属板・スレート等）', '重い屋根（瓦等）'], def: '軽い屋根（金属板・スレート等）' },
      { key: 'A', label: '床面積', unit: 'm2', cols: FL, def: [79.5, 53.0, 0] },
      { key: 'Sx', label: '見付面積（X方向の壁が受ける風）', unit: 'm2', cols: FL, def: [24, 12, 0] },
      { key: 'Sy', label: '見付面積（Y方向の壁が受ける風）', unit: 'm2', cols: FL, def: [30, 14, 0] },
      { key: 'qw', label: '風の必要壁量（見付面積当たり）', unit: 'cm/m2', def: 50, note: '特定行政庁が指定する区域は 50〜75' },
      { h: '耐力壁' },
      { key: 'walls', label: '耐力壁（階, 通り, 長さm, 角度°, 倍率, 中心X m, 中心Y m）', type: 'text',
        def: '1,Y0,1.82,0,2.5,0.91,0; 1,Y0,1.82,0,2.5,5.46,0; 1,Y0,0.91,0,2.5,10.465,0; 1,Y2,1.82,0,2,4.55,3.64; 1,Y4,1.82,0,2.5,0.91,7.28; 1,Y4,2.73,0,2.5,8.19,7.28; ' +
          '1,X0,2.73,90,2.5,0,1.365; 1,X0,1.82,90,2.5,0,6.37; 1,X4,1.82,90,2,7.28,2.73; 1,X6,3.64,90,2.5,10.92,3.64; ' +
          '2,Y0,1.82,0,2.5,0.91,0; 2,Y0,1.82,0,2.5,6.37,0; 2,Y4,2.73,0,2.5,3.64,7.28; 2,X0,2.73,90,2.5,0,3.64; 2,X4,1.82,90,2.5,7.28,0.91; 2,X4,1.82,90,2.5,7.28,6.37',
        note: '角度は X軸から（X方向の壁 0°、Y方向の壁 90°）。1 件ずつ ; か改行で区切る' },
      { h: '四分割法' },
      { key: 'q4', label: '四分割法（告示1352）', type: 'sel', options: YN, def: 'する' },
      { key: 'ext1', label: '1階 平面の範囲', unit: 'm', cols: ['X最小', 'X最大', 'Y最小', 'Y最大'], def: [0, 10.92, 0, 7.28], show: function (v) { return v.q4 === 'する'; } },
      { key: 'ext2', label: '2階 平面の範囲', unit: 'm', cols: ['X最小', 'X最大', 'Y最小', 'Y最大'], def: [0, 7.28, 0, 7.28], show: function (v) { return v.q4 === 'する' && nst(v) >= 2; } },
      { key: 'ext3', label: '3階 平面の範囲', unit: 'm', cols: ['X最小', 'X最大', 'Y最小', 'Y最大'], def: [0, 0, 0, 0], show: function (v) { return v.q4 === 'する' && nst(v) >= 3; } },
      { key: 'sa1', label: '1階 側端部分の床面積', unit: 'm2', cols: SIDE, def: [19.87, 19.87, 19.87, 19.87], show: function (v) { return v.q4 === 'する'; } },
      { key: 'sn1', label: '1階 側端部分の階数', type: 'sel', options: ['1', '2', '3'], cols: SIDE, def: ['2', '2', '2', '1'], show: function (v) { return v.q4 === 'する' && nst(v) >= 2; } },
      { key: 'sa2', label: '2階 側端部分の床面積', unit: 'm2', cols: SIDE, def: [13.25, 13.25, 13.25, 13.25], show: function (v) { return v.q4 === 'する' && nst(v) >= 2; } },
      { key: 'sn2', label: '2階 側端部分の階数', type: 'sel', options: ['2', '3'], cols: SIDE, def: ['3', '3', '3', '3'], show: function (v) { return v.q4 === 'する' && nst(v) >= 3; } },
      { key: 'sa3', label: '3階 側端部分の床面積', unit: 'm2', cols: SIDE, def: [0, 0, 0, 0], show: function (v) { return v.q4 === 'する' && nst(v) >= 3; } },
      { h: 'N値計算' },
      { key: 'nv', label: 'N値計算（告示1460）', type: 'sel', options: YN, def: 'する' },
      { key: 'cols', label: '柱（階, 柱名, 出隅/その他, 左の倍率, 右の倍率, 上階の左, 上階の右, 採用仕様）', type: 'text',
        def: '2,X0Y0,出隅,0,2.5,0,0,ほ; 2,X4Y0,出隅,2.5,0,0,0,ほ; 1,X0Y0,出隅,0,2.5,0,2.5,ち; 1,X4Y4,その他,2.5,0,2.5,0,へ; 1,X6Y0,出隅,2.5,0,0,0,ほ',
        show: function (v) { return v.nv === 'する'; },
        note: '倍率は筋かいの補正値を加えた値。上階の倍率は 2階建ての 1階柱だけ。採用仕様は い〜ぬ（空欄可）' }
    ],
    calc: function (v, K) {
      var ns = nst(v), rk = roofKey(v), W = walls(v, K);
      var fls = []; for (var i = ns; i >= 1; i--) fls.push(i);
      fls.forEach(function (i) { if (!(v.A[i - 1] > 0)) K.stop(i + '階の床面積が未入力'); });
      var sum = {};
      W.forEach(function (w) {
        ['X', 'Y'].forEach(function (d) {
          var c = d === 'X' ? w.cx : w.cy; if (!c) return;
          var o = sum[w.fl + d] = sum[w.fl + d] || { s: 0, t: [] };
          o.s += w.L * w.m * c; o.t.push(f(w.L) + '×' + f(w.m) + (c < 1 - 1e-9 ? '×' + f(c) : ''));
        });
      });
      fls.forEach(function (i) {
        K.h(i + '階 壁量（令46条4項）');
        var beta = TBL[rk][ns][i], Af = v.A[i - 1];
        K.v('床面積に乗ずる数値（' + rk + '・' + v.nst + 'の' + i + '階）', 'Eβ', beta, 'cm/m2', '令46条4項 表2');
        var Le = K.v('地震の必要壁量', 'ELn', Af * beta / 100, 'm', 'Af·Eβ', f(Af) + '×' + beta + '/100', 'ELn' + i);
        ['X', 'Y'].forEach(function (d) {
          var S = (d === 'X' ? v.Sx : v.Sy)[i - 1];
          var Lw = K.v(d + '方向 風の必要壁量', 'WLn', S * v.qw / 100, 'm', 'Aw·Wβ', f(S) + '×' + f(v.qw) + '/100', 'WLn' + i + d);
          var o = sum[i + d] || { s: 0, t: ['0'] };
          var La = K.v(d + '方向 存在壁量', 'ΣLd', o.s, 'm', 'Σ ld·α' + (d === 'X' ? '·cos²θ' : '·sin²θ'), o.t.join('+'), 'Ld' + i + d);
          K.out('Ln' + i + d, i + '階 ' + d + '方向 必要壁量', Math.max(Le, Lw), 'm');
          K.check(i + '階 ' + d + '方向 壁量', Math.max(Le, Lw), La, 'm', { key: 'rW' + i + d });
        });
      });

      if (v.q4 === 'する') {
        fls.forEach(function (i) {
          var ex = v['ext' + i], sa = v['sa' + i], sn = i === ns ? [i, i, i, i] : (v['sn' + i] || []).map(Number);
          if (!(ex[1] > ex[0] && ex[3] > ex[2])) K.stop(i + '階 平面の範囲が未入力');
          K.h(i + '階 四分割法（告示1352）');
          var qx = (ex[3] - ex[2]) / 4, qy = (ex[1] - ex[0]) / 4;
          K.v('X方向 側端部分の幅', 'Ly/4', qx, 'm', '(Ymax−Ymin)/4', '(' + f(ex[3]) + '−' + f(ex[2]) + ')/4');
          K.v('Y方向 側端部分の幅', 'Lx/4', qy, 'm', '(Xmax−Xmin)/4', '(' + f(ex[1]) + '−' + f(ex[0]) + ')/4');
          var zone = [
            function (w) { return w.cx && w.y <= ex[2] + qx + 1e-6; }, function (w) { return w.cx && w.y >= ex[3] - qx - 1e-6; },
            function (w) { return w.cy && w.x <= ex[0] + qy + 1e-6; }, function (w) { return w.cy && w.x >= ex[1] - qy - 1e-6; }];
          var ratio = [];
          SIDE.forEach(function (sd, j) {
            var nsj = Math.min(sn[j] || i, ns);
            if (nsj < i) K.stop(i + '階 ' + sd + '：側端部分の階数が ' + nsj);
            var beta = TBL[rk][nsj][i], d = j < 2 ? 'X' : 'Y';
            var req = K.v(sd + ' 必要壁量', '', sa[j] * beta / 100, 'm', '側端床面積 × ' + beta + '（' + nsj + '階建ての' + i + '階）', f(sa[j]) + '×' + beta + '/100');
            var ws = W.filter(function (w) { return w.fl === i && zone[j](w); }), s = 0, t = [];
            ws.forEach(function (w) { var c = d === 'X' ? w.cx : w.cy; s += w.L * w.m * c; t.push(f(w.L) + '×' + f(w.m) + (c < 1 - 1e-9 ? '×' + f(c) : '')); });
            var ex2 = K.v(sd + ' 存在壁量', '', s, 'm', 'Σ ld·α（側端部分の壁）', t.join('+') || '0');
            var r = req > 0 ? s / req : Infinity;
            ratio.push(r);
            K.v(sd + ' 壁量充足率', '', isFinite(r) ? r : 99, '', '存在/必要', isFinite(r) ? f(s) + '/' + f(req) : '必要壁量 0', 'q4r' + i + j);
          });
          [[0, 1, 'X'], [2, 3, 'Y']].forEach(function (p) {
            var a = ratio[p[0]], b = ratio[p[1]];
            if (a > 1 && b > 1) { K.judge(i + '階 ' + p[2] + '方向 四分割法', true, '両側の壁量充足率 > 1'); return; }
            var mx = Math.max(a, b), rr = mx > 0 && isFinite(mx) ? Math.min(a, b) / mx : 0;
            K.v(p[2] + '方向 壁率比', '', rr, '', '小さい充足率/大きい充足率', f(Math.min(a, b)) + '/' + f(isFinite(mx) ? mx : 99), 'q4b' + i + p[2]);
            K.judge(i + '階 ' + p[2] + '方向 壁率比 ≧ 0.5', rr >= 0.5 - 1e-9, f(rr) + (rr >= 0.5 ? ' ≧ ' : ' < ') + '0.5');
          });
        });
      }

      if (v.nv === 'する') {
        if (ns === 3) K.stop('N値計算は 2階建て以下');
        var cs = lines(v.cols);
        cs.forEach(function (x, k) {
          var no = k + 1;
          if (x.length < 5) K.stop('柱 ' + no + ' 件目：階, 柱名, 出隅/その他, 左の倍率, 右の倍率 が必要');
          var fl = n(x[0]), corner = x[2] === '出隅', a1 = Math.abs(n(x[3]) - n(x[4])), a2 = Math.abs(n(x[5]) - n(x[6])), use = (x[7] || '').replace(/[()（）]/g, '');
          if (!(fl === 1 || (fl === 2 && ns === 2))) K.stop('柱 ' + no + ' 件目：階が ' + x[0]);
          if (x[2] !== '出隅' && x[2] !== 'その他') K.stop('柱 ' + no + ' 件目：位置は 出隅 か その他');
          if (!isFinite(a1) || !isFinite(a2)) K.stop('柱 ' + no + ' 件目：倍率が数値でない');
          var low = fl === 1 && ns === 2;
          K.h('N値 柱 ' + x[1] + '（' + fl + '階・' + x[2] + '）');
          K.v('壁倍率の差', 'A1', a1, '', '|左 − 右|', '|' + f(n(x[3])) + '−' + f(n(x[4])) + '|');
          var N;
          if (low) {
            K.v('上階の壁倍率の差', 'A2', a2, '', '|左 − 右|', '|' + f(n(x[5])) + '−' + f(n(x[6])) + '|');
            var B = corner ? 0.8 : 0.5, L = corner ? 1.0 : 1.6;
            N = K.v('N値', 'N', a1 * B + a2 * B - L, '', 'A1·B1 + A2·B2 − L（B1=B2=' + B + '、L=' + L + '）', f(a1) + '×' + B + '+' + f(a2) + '×' + B + '−' + L, 'N_' + x[1]);
          } else {
            var B1 = corner ? 0.8 : 0.5, L1 = corner ? 0.4 : 0.6;
            N = K.v('N値', 'N', a1 * B1 - L1, '', 'A1·B1 − L（B1=' + B1 + '、L=' + L1 + '）', f(a1) + '×' + B1 + '−' + L1, 'N_' + x[1]);
          }
          var need = null;
          for (var j = 0; j < JOINT.length; j++) if (N <= JOINT[j][1] + 1e-9) { need = JOINT[j]; break; }
          if (need) K.txt('必要な仕様', '(' + need[0] + ') ' + need[2] + '（N ≦ ' + need[1] + '）');
          else K.v('必要な引張耐力', 'T', N * 5.3, 'kN', 'N × 5.3', f(N) + '×5.3');
          if (use) {
            var u = JOINT.filter(function (q) { return q[0] === use; })[0];
            if (!u) K.stop('柱 ' + x[1] + '：採用仕様 ' + use + ' は い〜ぬ のどれか');
            K.judge('柱 ' + x[1] + ' 接合部 (' + u[0] + ')', N <= u[1] + 1e-9, 'N=' + f(N) + (N <= u[1] + 1e-9 ? ' ≦ ' : ' > ') + u[1]);
          }
        });
      }
    },
    excel: [{
      id: 'wec2fc533', label: '木造壁量計算書.xls（1.令46条壁量）', sheet: '1.令46条壁量',
      set: function (v) {
        var ns = nst(v), s = { C22: ns, D22: roofKey(v) === '重い屋根' ? '(1)or(3)' : '(2)' };
        [3, 2, 1].forEach(function (i, k) { s['E' + (22 + k)] = v.A[i - 1]; s['E' + (36 + k)] = v.Sx[i - 1]; s['E' + (39 + k)] = v.Sy[i - 1]; });
        var base = { 3: 64, 2: 80, 1: 96 }, cnt = { 1: 0, 2: 0, 3: 0 };
        for (var r = 64; r <= 111; r++) ['D', 'E', 'F', 'G', 'L', 'M', 'N', 'O'].forEach(function (c) { s[c + r] = null; });
        lines(v.walls).forEach(function (x) {
          var fl = n(x[0]); if (!base[fl] || cnt[fl] >= 16) return;
          var r = base[fl] + cnt[fl]++;
          s['D' + r] = x[1]; s['E' + r] = n(x[2]); s['F' + r] = n(x[3]); s['G' + r] = n(x[4]);
          s['L' + r] = x[1]; s['M' + r] = n(x[2]); s['N' + r] = n(x[3]); s['O' + r] = n(x[4]);
        });
        return s;
      },
      get: [
        { key: 'Ln1X', cell: 'G50', label: '1階 X 必要壁量' }, { key: 'Ln1Y', cell: 'G53', label: '1階 Y 必要壁量' },
        { key: 'Ln2X', cell: 'G49', label: '2階 X 必要壁量' }, { key: 'Ln2Y', cell: 'G52', label: '2階 Y 必要壁量' },
        { key: 'Ld1X', cell: 'I96', label: '1階 X 存在壁量' }, { key: 'Ld1Y', cell: 'Q96', label: '1階 Y 存在壁量' },
        { key: 'Ld2X', cell: 'I80', label: '2階 X 存在壁量' }, { key: 'Ld2Y', cell: 'Q80', label: '2階 Y 存在壁量' }
      ],
      note: 'エクセルは壁を各階 16 件まで。四分割法・N値はエクセルにない（手計算で確認、照合メモ）。'
    }]
  });
})();
