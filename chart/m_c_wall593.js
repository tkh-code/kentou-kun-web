/* 共通 告示593号 壁量・柱量（RC・SRC造、1 層分）
 * 平19国交告593号 第二号イ：Σ2.5αAw + Σ0.7αAc ≧ Z·W·Ai·β（SRC造の柱は 0.7 を 1.0）。α = √(Fc/18)（√2 以下）。
 * Aw：計算方向の耐力壁（開口周比 0.4 以下）、Ac：柱と耐力壁以外の壁（上下端が主要な部分に緊結されたもの）の計算方向の断面積。
 * 斜めの壁は t·(l − 開口)·cos²θ。Ai は直接入力か令88条（昭55建告1793号）の式。
 * 要素は 'text' に 1 件ずつ「;」区切り：壁「t, l[, 開口[, 角度]]」、柱「Dx, Dy[, 本数]」、その他の壁「t, l[, 本数]」。
 */
(function () {
  'use strict';
  var f = CHART.f;
  function rows(s, K, name, min, max) {
    var out = [];
    String(s || '').split(/[;；\n]/).forEach(function (t) {
      t = t.trim(); if (!t) return;
      var a = t.split(/[,，\s]+/).filter(function (x) { return x !== ''; }).map(Number);
      if (a.length < min || a.length > max || a.some(function (x) { return !isFinite(x); })) K.stop(name + 'の入力を読めません「' + t + '」');
      out.push(a);
    });
    return out;
  }
  function wallArea(a) { var th = (a[3] || 0) * Math.PI / 180; return a[0] * (a[1] - (a[2] || 0)) * Math.pow(Math.cos(th), 2); }

  CHART.register({
    id: 'c_wall593', group: '共通', no: '共通-6', title: '告示593号 壁量・柱量',
    ref: '平19国交告593号 第二号イ、令88条・昭55建告1793号（Ai）',
    inputs: [
      { h: '共通' },
      { key: 'kind', label: '構造', type: 'sel', options: ['RC造', 'SRC造'], def: 'RC造' },
      { key: 'Fc', label: 'コンクリートの設計基準強度', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'Z', label: '地震地域係数', sym: 'Z', def: 1.0 },
      { key: 'beta', label: '右辺の割増係数（重要度係数など）', sym: 'β', def: 1.0 },
      { h: '地震力（この階）' },
      { key: 'W', label: 'この階が支える重量', sym: 'W', unit: 'kN', def: 440 },
      { key: 'aimode', label: 'Ai', type: 'sel', options: ['直接入力', '令88条の式'], def: '直接入力' },
      { key: 'Ai', label: 'Ai', sym: 'Ai', def: 3.2881, show: function (v) { return v.aimode === '直接入力'; } },
      { key: 'ai', label: 'αi（この階が支える重量／地上部の全重量）', sym: 'αi', def: 0.5, show: function (v) { return v.aimode !== '直接入力'; } },
      { key: 'h', label: '建物の高さ（T = 0.02h）', sym: 'h', unit: 'm', def: 10, show: function (v) { return v.aimode !== '直接入力'; } },
      { h: '壁・柱（mm）' },
      { key: 'wx', label: 'X 方向の耐力壁（t, l, 開口, 角度°）', type: 'text', def: '200, 2100; 250, 1720', note: '開口・角度は省略可' },
      { key: 'wy', label: 'Y 方向の耐力壁（t, l, 開口, 角度°）', type: 'text', def: '250, 600; 250, 2025; 250, 925; 250, 2025; 250, 925; 250, 761; 250, 1560' },
      { key: 'col', label: '柱（Dx, Dy, 本数）', type: 'text', def: '250, 500, 12' },
      { key: 'ox', label: 'X 方向のその他の壁（t, l, 本数）', type: 'text', def: '200, 620' },
      { key: 'oy', label: 'Y 方向のその他の壁（t, l, 本数）', type: 'text', def: '200, 620' }
    ],
    figure: function (v, K) {
      var G = CHART.fig, K0 = new CHART.Calc(), outs = (K && K.outs) || {}, nf = function (x) { return String(+(+x).toPrecision(5)); }, out = [], cs, d3 = ['X', 'Y'];
      var card = function (m) { return [{ title: '壁・柱の一覧', svg: G.svg(300, 50, G.T(150, 30, m)) }]; };
      try { cs = rows(v.col, K0, '柱', 2, 3); } catch (e) { return card('柱の入力を確認してください'); }
      var all = [];
      var data = d3.map(function (d) {
        var ws, os;
        try { ws = rows(v['w' + d.toLowerCase()], K0, 'w', 2, 4); os = rows(v['o' + d.toLowerCase()], K0, 'o', 2, 3); } catch (e) { return null; }
        return { d: d, ws: ws, os: os };
      });
      if (!data[0] || !data[1]) return card('壁の入力を確認してください');
      data.forEach(function (o) { o.ws.forEach(function (a) { all.push(a[1]); }); o.os.forEach(function (a) { all.push(a[1]); }); });
      var lmax = Math.max.apply(null, all.concat([1])), x0 = 120, bw = 260, k = bw / lmax, rh = 18;
      data.forEach(function (o) {
        var s = '', y = 24, cnt = 0, d = o.d;
        o.ws.forEach(function (a, i) {
          var l = a[1] * k, op = (a[2] || 0) * k;
          s += G.T(x0 - 8, y + rh / 2 + 1, '耐力壁 ' + (i + 1), { a: 'end', size: 10.5 }) + G.R(x0, y, l, rh - 6, { fill: '#cfd6dc' });
          if (op > 0) s += G.R(x0 + l - op, y, op, rh - 6, { fill: '#fff', w: 0.8 });
          s += G.T(x0 + l + 6, y + rh / 2 + 1, 't' + nf(a[0]) + ' × l' + nf(a[1]) + (a[2] ? '（開口 ' + nf(a[2]) + '）' : '') + (a[3] ? ' ' + nf(a[3]) + '°' : ''), { a: 'start', size: 10 });
          y += rh; cnt++;
        });
        o.os.forEach(function (a, i) {
          var l = a[1] * k, nn = a.length > 2 ? a[2] : 1;
          s += G.T(x0 - 8, y + rh / 2 + 1, 'その他の壁 ' + (i + 1), { a: 'end', size: 10.5 }) + G.R(x0, y, l, rh - 6, { fill: '#fff' });
          s += G.T(x0 + l + 6, y + rh / 2 + 1, 't' + nf(a[0]) + ' × l' + nf(a[1]) + ' ×' + nn + ' 枚', { a: 'start', size: 10 });
          y += rh; cnt++;
        });
        cs.forEach(function (a, i) {
          var nn = a.length > 2 ? a[2] : 1, wx = Math.max(3, a[0] * k), wy = Math.max(3, a[1] * k);
          s += G.T(x0 - 8, y + rh / 2 + 1, '柱 ' + (i + 1), { a: 'end', size: 10.5 }) + G.R(x0, y, wx, Math.min(rh - 6, wy), { fill: '#1f2a33' });
          s += G.T(x0 + wx + 6, y + rh / 2 + 1, nf(a[0]) + ' × ' + nf(a[1]) + ' ×' + nn + ' 本', { a: 'start', size: 10 });
          y += rh;
        });
        var L = outs['L' + d], R = outs.R, q = outs['q' + d];
        s += G.dimH(x0, x0 + lmax * k, y + 14, 'スケール：l = ' + nf(lmax) + ' mm');
        if (L && R) s += G.T(x0 - 100, y + 38, d + ' 方向　左辺 ' + nf(L.value / 1000) + ' kN ／ 右辺 ' + nf(R.value / 1000) + ' kN' + (q ? ' ＝ ' + nf(q.value) : ''), { a: 'start', size: 10.5 });
        out.push({ title: d + ' 方向の耐力壁・その他の壁・柱（長さは壁長 l に比例、白抜き部は開口）', svg: G.svg(560, y + 50, s) });
      });
      return out;
    },
    calc: function (v, K) {
      if (!(v.Fc > 0 && v.Z > 0 && v.beta > 0 && v.W > 0)) K.stop('Fc・Z・β・W を入力');
      var src = v.kind === 'SRC造', kc = src ? 1.0 : 0.7;
      K.h('係数');
      var a0 = Math.sqrt(v.Fc / 18), al = K.v('Fc による割増係数', 'α', Math.min(a0, Math.SQRT2), '', '√(Fc/18)' + (a0 > Math.SQRT2 ? '、√2 以下' : ''), '√(' + f(v.Fc) + '/18)', 'alpha');
      if (v.Fc < 18) K.warn('Fc が 18 N/mm2 未満');
      var Ai;
      if (v.aimode === '直接入力') Ai = K.v('層せん断力分布係数', 'Ai', v.Ai, '', '入力', '', 'Ai');
      else {
        if (!(v.ai > 0 && v.ai <= 1 && v.h > 0)) K.stop('αi（0〜1）・h を入力');
        var T = K.v('設計用一次固有周期', 'T', 0.02 * v.h, 's', '0.02h（RC・SRC）', '0.02×' + f(v.h));
        Ai = K.v('層せん断力分布係数', 'Ai', 1 + (1 / Math.sqrt(v.ai) - v.ai) * 2 * T / (1 + 3 * T), '', '1 + (1/√αi − αi)·2T/(1+3T)', '1 + (1/√' + f(v.ai) + ' − ' + f(v.ai) + ')×2×' + f(T) + '/(1+3×' + f(T) + ')', 'Ai');
      }
      var R = K.v('右辺', 'Z·W·Ai·β', v.Z * v.W * 1000 * Ai * v.beta, 'N', 'Z·W·Ai·β', f(v.Z) + '×' + f(v.W) + '×10³×' + f(Ai) + '×' + f(v.beta), 'R');

      K.h('柱');
      var cs = rows(v.col, K, '柱', 2, 3), Ac = 0;
      cs.forEach(function (a, i) { var n = a.length > 2 ? a[2] : 1; Ac += a[0] * a[1] * n; K.txt('柱 ' + (i + 1), f(a[0]) + '×' + f(a[1]) + ' × ' + n + ' 本 = ' + f(a[0] * a[1] * n) + ' mm2'); });
      K.v('柱の断面積', 'ΣAc柱', Ac, 'mm2', 'ΣDx·Dy·本数', '', 'Ac');

      ['X', 'Y'].forEach(function (d) {
        K.h(d + ' 方向');
        var ws = rows(v['w' + d.toLowerCase()], K, d + ' 方向の耐力壁', 2, 4), os = rows(v['o' + d.toLowerCase()], K, d + ' 方向のその他の壁', 2, 3);
        var Aw = 0, Ao = 0;
        ws.forEach(function (a, i) {
          if ((a[2] || 0) >= a[1]) K.stop(d + ' 方向の耐力壁 ' + (i + 1) + '：開口が壁長以上');
          var x = wallArea(a); Aw += x;
          K.txt('耐力壁 ' + (i + 1), 't' + f(a[0]) + ' × (' + f(a[1]) + (a[2] ? ' − ' + f(a[2]) : '') + ')' + (a[3] ? ' × cos²' + f(a[3]) + '°' : '') + ' = ' + f(x) + ' mm2');
        });
        os.forEach(function (a, i) { var n = a.length > 2 ? a[2] : 1; Ao += a[0] * a[1] * n; K.txt('その他の壁 ' + (i + 1), f(a[0]) + '×' + f(a[1]) + ' × ' + n + ' = ' + f(a[0] * a[1] * n) + ' mm2'); });
        K.v('耐力壁の断面積', 'ΣAw', Aw, 'mm2', '', '', 'Aw' + d);
        K.v('その他の壁の断面積', 'ΣAw′', Ao, 'mm2', '', '', 'Ao' + d);
        var L = K.v('左辺', 'Σ2.5αAw + Σ' + kc + 'αAc', al * (2.5 * Aw + kc * Ac + 0.7 * Ao), 'N',
          'α(2.5ΣAw + ' + kc + 'ΣAc柱 + 0.7ΣAw′)', f(al) + '×(2.5×' + f(Aw) + ' + ' + kc + '×' + f(Ac) + ' + 0.7×' + f(Ao) + ')', 'L' + d);
        K.v('左辺／右辺', '', L / R, '', '', f(L) + '/' + f(R), 'q' + d);
        K.check('壁量・柱量（' + d + ' 方向）', R, L, 'N', { sym: 'ZWAiβ/左辺', key: 'c' + d });
      });
    },
    excel: [{
      id: 'w8b261f6b', label: '告示593号 壁量（合計 PHF X・Y）', sheet: '合計',
      set: function (v) {
        if (v.aimode !== '直接入力' || v.kind !== 'RC造') throw new Error('RC造・Ai 直接入力で照合');
        var K0 = new CHART.Calc(), o = { "'告示593号'!K21": v.Fc, "'告示593号'!K16": v.beta, "'告示593号'!K17": v.Z, S14: v.W, T14: v.Ai, S18: v.W, T18: v.Ai };
        var wx = rows(v.wx, K0, 'X', 2, 4), wy = rows(v.wy, K0, 'Y', 2, 4), cs = rows(v.col, K0, '柱', 2, 3), ox = rows(v.ox, K0, 'X', 2, 3), oy = rows(v.oy, K0, 'Y', 2, 3);
        if (wx.length > 15 || wy.length > 15 || cs.length > 10 || ox.length > 10) throw new Error('件数がエクセルの行数を超える');
        if (JSON.stringify(ox) !== JSON.stringify(oy)) throw new Error('エクセルはその他の壁が X・Y 共通。同じ入力で照合');
        function put(list, r0, ws) {
          for (var i = 0; i < 15; i++) {
            var a = list[i], r = r0 + i;
            o["'壁'!F" + r] = a && a[3] ? a[3] : null; o["'壁'!G" + r] = a ? a[0] : null; o["'壁'!H" + r] = a ? a[1] : null;
            o["'壁'!I" + r] = a && a[2] ? a[2] : null; o["'壁'!J" + r] = null; o["'壁'!K" + r] = null;
          }
        }
        put(wx, 14); put(wy, 75);
        for (var i = 0; i < 10; i++) {
          var c = cs[i], q = ox[i];
          o["'柱'!D" + (10 + i)] = c ? '*' : null; o["'柱'!E" + (10 + i)] = c ? c[0] : null; o["'柱'!F" + (10 + i)] = c ? c[1] : null; o["'柱'!H" + (10 + i)] = c ? (c[2] || 1) : null;
          o["'その他の壁'!D" + (10 + i)] = q ? '*' : null; o["'その他の壁'!E" + (10 + i)] = q ? q[1] : null; o["'その他の壁'!F" + (10 + i)] = q ? q[0] : null; o["'その他の壁'!H" + (10 + i)] = q ? (q[2] || 1) : null;
        }
        return o;
      },
      get: [
        { key: 'AwX', cell: 'D14', label: 'ΣAw（X）' },
        { key: 'Ac', cell: 'E14', label: 'ΣAc（柱）' },
        { key: 'LX', cell: 'G14', label: '左辺（X）' },
        { key: 'R', cell: 'L14', label: '右辺（X）' },
        { key: 'qX', cell: 'M14', label: '左辺／右辺（X）' },
        { key: 'AwY', cell: 'D18', label: 'ΣAw（Y）' },
        { key: 'LY', cell: 'G18', label: '左辺（Y）' },
        { key: 'qY', cell: 'M18', label: '左辺／右辺（Y）' }
      ],
      note: 'エクセルの X 方向は I・Z を 1 で固定（I14・J14）。Z・β を 1 以外にすると X の右辺が違う（照合メモ 6）。'
    }]
  });
})();
