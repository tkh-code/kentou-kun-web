/* SWS（スクリューウエイト貫入試験）による地盤の許容応力度
 *   告示1113 第2（3）：qa = 30 + 0.6·N̄sw（長期、kN/m2）、N̄sw は基礎底から下方 2m の平均（150 を上限）
 *   小規模建築物基礎設計指針（5.4.5）：qa = 30·W̄sw + 0.64·N̄sw
 *   告示1113 第2（3）ただし書：2m 以内に 1kN 以下、2〜5m に 0.5kN 以下で自沈する層があれば沈下の検討
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var DEF = '0.25,1,12; 0.5,0.75,0; 0.75,0.75,0; 1,1,12; 1.25,1,16; 1.5,1,12; 1.75,0.75,0; 2,0.5,0; 2.25,1,16; 2.5,1,15; 2.75,1,16; 3,1,16; 3.25,0.75,0; 3.5,1,0; 3.75,1,0; 4,1,16; 4.25,1,20; 4.5,1,12; 4.75,1,0; 5,1,0; 5.25,1,0';

  // 「深度 m, Wsw kN, Nsw 回/m」を ; か改行で区切る。各記録は直前の深度からその深度までの区間を表す
  function parse(s, K) {
    var rows = String(s || '').split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t, i) {
      var a = t.split(/[,\s、]+/).map(Number);
      if (a.length < 3 || a.some(function (x) { return !isFinite(x); })) K.stop('試験結果の ' + (i + 1) + ' 件目が読めない：' + t);
      return { z: a[0], W: a[1], N: a[2] };
    });
    if (!rows.length) K.stop('試験結果を入力');
    rows.forEach(function (r, i) {
      r.z0 = i ? rows[i - 1].z : Math.max(0, r.z - 0.25);
      if (!(r.z > r.z0)) K.stop('深度は増える順に入力（' + (i + 1) + ' 件目）');
      if (r.W < 0 || r.W > 1 || r.N < 0) K.stop('Wsw は 0〜1kN、Nsw は 0 以上（' + (i + 1) + ' 件目）');
    });
    return rows;
  }

/*FZ-BEGIN*/
  function fzArr(x1, y1, x2, y2) {
    var G = CHART.fig, a = Math.atan2(y2 - y1, x2 - x1), s = 7, co = Math.cos, si = Math.sin;
    return G.L(x1, y1, x2, y2, { w: 1.4 }) + G.P('M' + x2 + ' ' + y2 + 'L' + (x2 - s * co(a - 0.4)) + ' ' + (y2 - s * si(a - 0.4)) + 'L' + (x2 - s * co(a + 0.4)) + ' ' + (y2 - s * si(a + 0.4)) + 'Z', { fill: '#1f2a33', w: 0.6 });
  }
  function fzRows(s) { return String(s == null ? '' : s).split(/[;；\n]/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) { return t.split(/[,，、\s]+/).filter(function (x) { return x !== ''; }); }); }
  function fzGround(x1, x2, y) { var G = CHART.fig, s = G.L(x1, y, x2, y, { w: 1.6 }); for (var x = x1 + 5; x < x2; x += 7) s += G.L(x, y, x - 5, y + 7, { w: 0.6 }); return s; }
  function fzAdd(fig, extra) { return { title: fig.title, svg: fig.svg.replace(/<\/svg>$/, extra + '</svg>') }; }
  function fzMom(x, y, r) { var G = CHART.fig; return G.P('M' + (x + r) + ' ' + y + 'A ' + r + ' ' + r + ' 0 1 1 ' + x + ' ' + (y - r), { w: 1.3 }) + G.P('M' + (x + 6) + ' ' + (y - r) + 'L' + (x - 1) + ' ' + (y - r - 4) + 'L' + (x - 1) + ' ' + (y - r + 4) + 'Z', { fill: '#1f2a33', w: 0.5 }); }
  function fzFig(v) { var f = fzProfile(v, 'sws'); return f ? [f] : null; }
  function fzProfile(v, mode) {
    var G = CHART.fig, T = G.T, L = G.L, R = G.R, MU = '#5d6b77', sw = mode === 'consol';
    var rows = fzRows(v.data).map(function (a) { return { z: +a[0], W: +a[1], N: +a[2] }; }).filter(function (r) { return isFinite(r.z + r.W + r.N); });
    if (!rows.length) return null;
    rows.forEach(function (r, i) { r.z0 = i ? rows[i - 1].z : Math.max(0, r.z - 0.25); });
    var zmax = rows[rows.length - 1].z, k = Math.min(30, 230 / zmax), y0 = 74, Df = +v.Df || 0, s = '', i;
    var nmax = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r.N; })));
    var xa = 128, wa = 80, xb = 216, wb = 76, qv = sw ? v.q : v.sig;
    function cnt(r) { return sw && r.z0 >= Df - 1e-9 && (v.lay === 'all' || (v.lay === 'w075' && r.W <= 0.75 + 1e-9) || (v.lay === 'sink' && r.N === 0)); }
    rows.forEach(function (r) {
      var yy = y0 + r.z0 * k, hh = (r.z - r.z0) * k, fl = cnt(r) ? '#9fb0c0' : '#eef1f4';
      s += R(xa, yy, r.W * wa, hh, { fill: fl, w: 0.5 }) + R(xb, yy, r.N / nmax * wb, hh, { fill: fl, w: 0.5 });
    });
    var yb = y0 + zmax * k;
    s += L(xa, y0, xa, yb) + L(xb, y0, xb, yb) + L(xa + wa, y0, xa + wa, yb, { w: 0.5, dash: '3 3', c: MU });
    s += T(xa, y0 - 26, 'Wsw (kN)', { a: 'start', size: 10.5 }) + T(xa, y0 - 14, '0', { size: 9, c: MU }) + T(xa + wa, y0 - 14, '1', { size: 9, c: MU });
    s += T(xb, y0 - 26, 'Nsw (回/m)', { a: 'start', size: 10.5 }) + T(xb, y0 - 14, '0', { size: 9, c: MU }) + T(xb + wb, y0 - 14, String(nmax), { size: 9, c: MU });
    s += T(xa - 7, y0 - 14, '深さ m', { a: 'end', size: 9.5, c: MU });
    for (i = 1; i <= Math.floor(zmax); i++) s += L(xa - 4, y0 + i * k, xa, y0 + i * k, { w: 0.8 }) + T(xa - 7, y0 + i * k + 3.5, String(i), { a: 'end', size: 9.5 });
    s += R(10, y0 - 16, 60, 16 + Df * k, { fill: '#e9edf1', w: 1.4 }) + T(40, y0 - 4, '基礎', { size: 10 });
    if (qv > 0) { for (i = 0; i < 3; i++) s += fzArr(22 + i * 18, y0 - 52, 22 + i * 18, y0 - 18); s += T(10, y0 - 58, (sw ? 'q = ' : 'σ = ') + qv + ' kN/m2', { a: 'start', size: 10.5 }); }
    s += L(10, y0, 320, y0, { w: 0.8, dash: '6 3' }) + T(76, y0 - 3, 'GL（孔口）', { a: 'start', size: 9.5, c: MU });
    s += L(10, y0 + Df * k, 320, y0 + Df * k, { w: 0.8, dash: '2 2' }) + T(10, y0 + Df * k + 12, 'Df = ' + Df + ' m', { a: 'start', size: 10 });
    if (!sw) s += G.dimV(314, y0 + Df * k, y0 + (Df + 2) * k, '平均範囲 2 m') + L(xa - 4, y0 + (Df + 2) * k, 310, y0 + (Df + 2) * k, { w: 0.6, dash: '4 3', c: MU });
    s += T(10, yb + 18, sw ? '濃い灰：沈下を見込む層（基礎底より下）' : 'Nsw = 0 は自沈（棒なし）。基礎底から 2 m の平均で許容応力度', { a: 'start', size: 10, c: MU });
    return { title: sw ? '貫入試験の結果と沈下を見込む層' : '貫入試験の結果と基礎底', svg: G.svg(330, yb + 28, s) };
  }


/*FZ-END*/
  C.register({
    id: 'f_sws', group: '基礎', no: '基-5', title: 'SWS による地盤の許容応力度',
    ref: '平13国交告1113 第2（3）、小規模建築物基礎設計指針（2008）5.4',
    figure: fzFig, /*FZ*/
    inputs: [
      { h: '試験結果' },
      { key: 'data', label: '深度 m, Wsw kN, Nsw 回/m', type: 'text', def: DEF, note: '1 件ずつ ; で区切る（孔口からの深度）' },
      { key: 'Df', label: '基礎底の深さ（孔口から）', sym: 'Df', unit: 'm', def: 0.44 },
      { h: '検定' },
      { key: 'eq', label: '算定式', type: 'sel', def: 'kokuji', options: [{ v: 'kokuji', l: '告示1113（3）qa = 30 + 0.6Nsw' }, { v: 'aij', l: '小規模指針（5.4.5）qa = 30Wsw + 0.64Nsw' }] },
      { key: 'sig', label: '接地圧（長期）', sym: 'σ', unit: 'kN/m2', def: 20 }
    ],
    calc: function (v, K) {
      var rows = parse(v.data, K), Df = v.Df;
      if (!(Df >= 0)) K.stop('基礎底の深さを入力');
      var z2 = Df + 2;
      if (rows[rows.length - 1].z < z2 - 1e-9) K.stop('試験結果が基礎底から 2m に届かない（最終 ' + f(rows[rows.length - 1].z) + ' m）');

      K.h('基礎底から下方 2m の平均（' + f(Df) + '〜' + f(z2) + ' m、区間の重なりで重み付け）');
      var sW = 0, sN = 0, sH = 0, nCap = false;
      rows.forEach(function (r) {
        var h = Math.min(r.z, z2) - Math.max(r.z0, Df);
        if (h <= 1e-9) return;
        var N = Math.min(r.N, 150); if (r.N > 150) nCap = true;
        sW += r.W * h; sN += N * h; sH += h;
      });
      var Wm = K.v('Wsw の平均', 'W̄sw', sW / sH, 'kN', 'Σ(Wsw·h)/Σh', f(sW) + '/' + f(sH), 'Wm');
      var Nm = K.v('Nsw の平均', 'N̄sw', sN / sH, '回/m', 'Σ(Nsw·h)/Σh' + (nCap ? '（150 を上限）' : ''), f(sN) + '/' + f(sH), 'Nm');

      K.h('許容応力度');
      var qa;
      if (v.eq === 'aij') qa = K.v('長期許容応力度', 'qa', 30 * Wm + 0.64 * Nm, 'kN/m2', '30·W̄sw + 0.64·N̄sw（小規模指針 5.4.5）', '30×' + f(Wm) + '+0.64×' + f(Nm), 'qa');
      else qa = K.v('長期許容応力度', 'qa', 30 + 0.6 * Nm, 'kN/m2', '30 + 0.6·N̄sw（告示1113 第2（3））', '30+0.6×' + f(Nm), 'qa');
      K.v('短期許容応力度', 'qas', 2 * qa, 'kN/m2', '2·qa', '', 'qas');
      if (v.sig > 0) K.check('接地圧', v.sig, qa, 'kN/m2', { key: 'rq', sym: 'σ/qa' });

      K.h('自沈層（告示1113 第2（3）ただし書）');
      var bad1 = [], bad2 = [];
      rows.forEach(function (r) {
        var sink = r.N === 0;
        if (!sink) return;
        if (r.z > Df + 1e-9 && r.z0 < Df + 2 - 1e-9 && r.W <= 1) bad1.push(f(r.z0) + '〜' + f(r.z) + 'm（' + f(r.W) + 'kN）');
        if (r.z > Df + 2 + 1e-9 && r.z0 < Df + 5 - 1e-9 && r.W <= 0.5) bad2.push(f(r.z0) + '〜' + f(r.z) + 'm（' + f(r.W) + 'kN）');
      });
      if (rows[rows.length - 1].z < Df + 5 - 1e-9) K.warn('試験結果が基礎底から 5m に届かない（2〜5m の判定は ' + f(rows[rows.length - 1].z) + ' m まで）');
      K.judge('基礎底から 2m 以内に 1kN 以下で自沈する層がない', !bad1.length, bad1.length ? bad1.join('、') : 'なし', 'j1');
      K.judge('基礎底から 2〜5m に 0.5kN 以下で自沈する層がない', !bad2.length, bad2.length ? bad2.join('、') : 'なし', 'j2');
      if (bad1.length || bad2.length) K.note('自沈層があるため沈下の検討が必要（SWS による圧密沈下）');
    },
    excel: [{
      id: 'we1f4cc15', label: 'SWS計算シート.xls（SS地耐力検討）', sheet: 'SS地耐力検討',
      set: function (v) {
        var o = {}, rows = String(v.data || '').split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean);
        rows.slice(0, 32).forEach(function (t, i) {
          var a = t.split(/[,\s、]+/).map(Number);
          if (i === 0) o.C14 = a[0];
          o['F' + (14 + i)] = a[1]; o['I' + (14 + i)] = a[2];
        });
        for (var i = rows.length; i < 32; i++) { o['F' + (14 + i)] = 0; o['I' + (14 + i)] = 0; }
        o.I5 = 0; o.I50 = 0; o.I51 = v.Df; o.I49 = v.sig;
        return o;
      },
      get: [{ key: 'qa', cell: 'F60', label: '許容支持力度 qa', unit: 'kN/m2' }],
      note: 'エクセルは 30Wsw + 0.6Nsw（告示・指針のどちらでもない）を区間ごとに平均'
    }]
  });
})();
