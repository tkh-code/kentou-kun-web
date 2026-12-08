/* 共通 設計荷重（床の固定荷重・積載荷重）
 * 固定荷重：仕上げ等の内訳の和＋スラブ（t×γ）。合計は 10 N/m2 単位に切り上げ（選択）。
 * 積載荷重：令85条1項の表（床用・架構用・地震用）、廊下等は (7)、屋上・バルコニーは (8)、倉庫業の倉庫は 3項（3900 以上）。
 * 令85条2項：柱・基礎の軸力に使う架構用の積載荷重を、支える床の数で低減（劇場等の客席・集会室は除く）。
 * 内訳は 'text' に「名称, W(N/m2)」または「名称, 厚さ mm, 単位重量 kN/m3」を「;」区切り。
 */
(function () {
  'use strict';
  var f = CHART.f;
  var LL = {
    '(1) 住宅の居室・寝室・病室': [1800, 1300, 600],
    '(2) 事務室': [2900, 1800, 800],
    '(3) 教室': [2300, 2100, 1100],
    '(4) 百貨店・店舗の売場': [2900, 2400, 1300],
    '(5) 劇場等の客席・集会室（固定席）': [2900, 2600, 1600],
    '(5) 劇場等の客席・集会室（その他）': [3500, 3200, 2100],
    '(6) 自動車車庫・自動車通路': [5400, 3900, 2000],
    '(7) 廊下・玄関・階段（(3)〜(5) に連絡）': [3500, 3200, 2100],
    '(8) 屋上広場・バルコニー': [1800, 1300, 600],
    '(8) 屋上広場・バルコニー（学校・百貨店）': [2900, 2400, 1300],
    '倉庫業を営む倉庫（令85条3項）': [3900, 3900, 3900],
    '直接入力': null
  };
  var RED = { 1: 1.0, 2: 0.95, 3: 0.9, 4: 0.85, 5: 0.8, 6: 0.75, 7: 0.7, 8: 0.65 };
  function parseItems(s, K) {
    var out = [];
    String(s || '').split(/[;；\n]/).forEach(function (t) {
      t = t.trim(); if (!t) return;
      var a = t.split(/[,，]/).map(function (x) { return x.trim(); });
      var nm = a[0], nums = a.slice(1).map(Number);
      if (!nm || !nums.length || nums.length > 2 || nums.some(function (x) { return !isFinite(x); })) K.stop('内訳は「名称, W」か「名称, 厚さ, 単位重量」で入力「' + t + '」');
      out.push(nums.length === 1 ? { n: nm, W: nums[0] } : { n: nm, t: nums[0], g: nums[1], W: nums[0] * nums[1] });
    });
    return out;
  }

  CHART.register({
    id: 'c_load', group: '共通', no: '共通-4', title: '設計荷重（床荷重）',
    ref: '令84条・85条（1項の表・2項の低減・3項の倉庫）',
    inputs: [
      { h: '室' },
      { key: 'name', label: '室名', type: 'text', def: '1階 居室' },
      { h: '固定荷重' },
      { key: 'items', label: '内訳（名称, W N/m2 または 名称, 厚さ mm, 単位重量 kN/m3）', type: 'text', def: '床仕上げ, 500; 梁, 200', note: '; で区切る' },
      { key: 'ts', label: 'スラブ厚（0 でなし）', sym: 't', unit: 'mm', def: 180 },
      { key: 'gs', label: 'スラブの単位重量', sym: 'γ', unit: 'kN/m3', def: 24, show: function (v) { return v.ts > 0; } },
      { key: 'round', label: '合計を 10 N/m2 単位に切り上げ', type: 'sel', options: ['する', 'しない'], def: 'する' },
      { h: '積載荷重（令85条）' },
      { key: 'use', label: '室の種類', type: 'sel', options: Object.keys(LL), def: '(1) 住宅の居室・寝室・病室' },
      { key: 'Lf', label: '床用', unit: 'N/m2', def: 1800, show: function (v) { return v.use === '直接入力'; } },
      { key: 'Lr', label: '架構用', unit: 'N/m2', def: 1300, show: function (v) { return v.use === '直接入力'; } },
      { key: 'Le', label: '地震用', unit: 'N/m2', def: 600, show: function (v) { return v.use === '直接入力'; } },
      { key: 'Lw', label: '倉庫の実況による値', unit: 'N/m2', def: 3900, show: function (v) { return /倉庫/.test(v.use); } },
      { key: 'nf', label: '柱・基礎が支える床の数（令85条2項、1 で低減なし）', unit: '', def: 1 }
    ],
    figure: function (v, K) {
      var G = CHART.fig, K0 = new CHART.Calc(), outs = (K && K.outs) || {}, items, nf = function (x) { return String(+(+x).toPrecision(5)); };
      try { items = parseItems(v.items, K0); } catch (e) { return [{ title: '床の固定荷重', svg: G.svg(300, 50, G.T(150, 30, '内訳の入力を確認してください')) }]; }
      var rows = items.map(function (it) { return { n: it.n, t: it.t != null ? 't' + nf(it.t) + ' × ' + nf(it.g) + ' kN/m3' : '', W: it.W, h: 22, fill: '#f4f1ea' }; });
      if (v.ts > 0) rows.push({ n: 'スラブ', t: 't' + nf(v.ts) + ' mm × ' + nf(v.gs) + ' kN/m3', W: v.ts * v.gs, h: 44, fill: '#e9edf1' });
      var x0 = 40, w = 110, y = 34, s = '', tot = 0, y00 = 34;
      s += G.T(x0 + w / 2, 18, (v.name || '床') + '（断面、厚さは模式）', { size: 10.5, c: '#5d6b77' });
      rows.forEach(function (r) {
        s += G.R(x0, y, w, r.h, { fill: r.fill }) + G.T(x0 + w + 10, y + r.h / 2 - 1, r.n + (r.t ? '（' + r.t + '）' : ''), { a: 'start', size: 10.5 }) + G.T(x0 + w + 10, y + r.h / 2 + 12, nf(r.W) + ' N/m2', { a: 'start', size: 10, c: '#5d6b77' });
        y += r.h; tot += r.W;
      });
      s += G.L(x0 - 8, y00, x0 - 8, y, { w: 0.8 }) + G.L(x0 - 12, y00, x0 - 4, y00, { w: 0.8 }) + G.L(x0 - 12, y, x0 - 4, y, { w: 0.8 }) + G.T(x0 - 14, (y00 + y) / 2, 'ΣW = ' + nf(tot) + ' N/m2' + (outs.DL ? '（DL = ' + nf(outs.DL.value) + '）' : ''), { size: 10, rot: -90 });
      var out = [{ title: '固定荷重の内訳', svg: G.svg(380, y + 14, s) }];
      if (outs.DL && outs.Lf && outs.Lr && outs.Le) {
        var DL = outs.DL.value, LL = [outs.Lf.value, outs.Lr.value, outs.Le.value], nm = ['床用', '架構用', '地震用'], mx = Math.max(DL + LL[0], DL + LL[1], DL + LL[2]) || 1, bx = 56, bw = 190, t = '';
        nm.forEach(function (a, i) {
          var yy = 20 + i * 36, wd = DL / mx * bw, wl = LL[i] / mx * bw;
          t += G.T(bx - 8, yy + 15, a, { a: 'end' }) + G.R(bx, yy, wd, 22, { fill: '#e9edf1' }) + G.R(bx + wd, yy, wl, 22, { fill: '#fff' });
          t += G.T(bx + wd / 2, yy + 15, 'DL ' + nf(DL), { size: 10 }) + (wl >= 52 ? G.T(bx + wd + wl / 2, yy + 15, 'LL ' + nf(LL[i]), { size: 10 }) : '') + G.T(bx + wd + wl + 6, yy + 15, (wl >= 52 ? '' : 'LL ' + nf(LL[i]) + '　') + 'TL = ' + nf(DL + LL[i]), { a: 'start', size: 10.5 });
        });
        t += G.T(bx - 40, 140, 'TL ＝ DL（固定）＋ LL（積載）、N/m2' + (v.nf > 1 ? '（柱・基礎は低減）' : ''), { a: 'start', size: 10, c: '#5d6b77' });
        out.push({ title: '設計用荷重（' + String(v.use).replace(/^\(\d\)\s*/, '') + '）', svg: G.svg(380, 154, t) });
      }
      return out;
    },
    figure: function (v, K) {
      var G = CHART.fig, K0 = new CHART.Calc(), outs = (K && K.outs) || {}, items, nf = function (x) { return String(+(+x).toPrecision(5)); };
      try { items = parseItems(v.items, K0); } catch (e) { return [{ title: '床の固定荷重', svg: G.svg(300, 50, G.T(150, 30, '内訳の入力を確認してください')) }]; }
      var rows = items.map(function (it) { return { n: it.n, t: it.t != null ? 't' + nf(it.t) + ' × ' + nf(it.g) + ' kN/m3' : '', W: it.W, h: 30, fill: '#f4f1ea' }; });
      if (v.ts > 0) rows.push({ n: 'スラブ', t: 't' + nf(v.ts) + ' mm × ' + nf(v.gs) + ' kN/m3', W: v.ts * v.gs, h: 48, fill: '#e9edf1' });
      var x0 = 40, w = 110, y = 34, s = '', tot = 0, y00 = 34;
      s += G.T(x0 + w / 2, 18, (v.name || '床') + '（断面、厚さは模式）', { size: 10.5, c: '#5d6b77' });
      rows.forEach(function (r) {
        s += G.R(x0, y, w, r.h, { fill: r.fill }) + G.T(x0 + w + 10, y + r.h / 2 - 1, r.n + (r.t ? '（' + r.t + '）' : ''), { a: 'start', size: 10.5 }) + G.T(x0 + w + 10, y + r.h / 2 + 12, nf(r.W) + ' N/m2', { a: 'start', size: 10, c: '#5d6b77' });
        y += r.h; tot += r.W;
      });
      s += G.T(x0, y + 16, 'ΣW = ' + nf(tot) + ' N/m2' + (outs.DL ? '　DL = ' + nf(outs.DL.value) + ' N/m2' : ''), { a: 'start', size: 10.5 });
      var out = [{ title: '固定荷重の内訳', svg: G.svg(380, y + 26, s) }];
      if (outs.DL && outs.Lf && outs.Lr && outs.Le) {
        var DL = outs.DL.value, LL = [outs.Lf.value, outs.Lr.value, outs.Le.value], nm = ['床用', '架構用', '地震用'], mx = Math.max(DL + LL[0], DL + LL[1], DL + LL[2]) || 1, bx = 56, bw = 180, t = '';
        nm.forEach(function (a, i) {
          var yy = 20 + i * 36, wd = DL / mx * bw, wl = LL[i] / mx * bw;
          t += G.T(bx - 8, yy + 15, a, { a: 'end' }) + G.R(bx, yy, wd, 22, { fill: '#e9edf1' }) + G.R(bx + wd, yy, wl, 22, { fill: '#fff' });
          t += G.T(bx + wd / 2, yy + 15, 'DL ' + nf(DL), { size: 10 }) + (wl >= 52 ? G.T(bx + wd + wl / 2, yy + 15, 'LL ' + nf(LL[i]), { size: 10 }) : '') + G.T(bx + wd + wl + 6, yy + 15, (wl >= 52 ? '' : 'LL ' + nf(LL[i]) + '　') + 'TL = ' + nf(DL + LL[i]), { a: 'start', size: 10.5 });
        });
        t += G.T(bx - 40, 140, 'TL ＝ DL（固定）＋ LL（積載）、N/m2' + (v.nf > 1 ? '（柱・基礎は低減）' : ''), { a: 'start', size: 10, c: '#5d6b77' });
        out.push({ title: '設計用荷重（' + String(v.use).replace(/^\(\d\)\s*/, '') + '）', svg: G.svg(380, 154, t) });
      }
      return out;
    },
    figure: function (v, K) {
      var G = CHART.fig, K0 = new CHART.Calc(), outs = (K && K.outs) || {}, items, nf = function (x) { return String(+(+x).toPrecision(5)); };
      try { items = parseItems(v.items, K0); } catch (e) { return [{ title: '床の固定荷重', svg: G.svg(300, 50, G.T(150, 30, '内訳の入力を確認してください')) }]; }
      var rows = items.map(function (it) { return { n: it.n, t: it.t != null ? 't' + nf(it.t) + ' × ' + nf(it.g) + ' kN/m3' : '', W: it.W, h: 30, fill: '#f4f1ea' }; });
      if (v.ts > 0) rows.push({ n: 'スラブ', t: 't' + nf(v.ts) + ' mm × ' + nf(v.gs) + ' kN/m3', W: v.ts * v.gs, h: 48, fill: '#e9edf1' });
      var x0 = 40, w = 110, y = 34, s = '', tot = 0, y00 = 34;
      s += G.T(x0 + w / 2, 18, (v.name || '床') + '（断面、厚さは模式）', { size: 10.5, c: '#5d6b77' });
      rows.forEach(function (r) {
        s += G.R(x0, y, w, r.h, { fill: r.fill }) + G.T(x0 + w + 10, y + r.h / 2 - 1, r.n + (r.t ? '（' + r.t + '）' : ''), { a: 'start', size: 10.5 }) + G.T(x0 + w + 10, y + r.h / 2 + 12, nf(r.W) + ' N/m2', { a: 'start', size: 10, c: '#5d6b77' });
        y += r.h; tot += r.W;
      });
      s += G.T(x0, y + 16, 'ΣW = ' + nf(tot) + ' N/m2' + (outs.DL ? '　DL = ' + nf(outs.DL.value) + ' N/m2' : ''), { a: 'start', size: 10.5 });
      var out = [{ title: '固定荷重の内訳', svg: G.svg(380, y + 26, s) }];
      if (outs.DL && outs.Lf && outs.Lr && outs.Le) {
        var DL = outs.DL.value, LL = [outs.Lf.value, outs.Lr.value, outs.Le.value], nm = ['床用', '架構用', '地震用'], mx = Math.max(DL + LL[0], DL + LL[1], DL + LL[2]) || 1, bx = 56, bw = 180, t = '';
        nm.forEach(function (a, i) {
          var yy = 20 + i * 36, wd = DL / mx * bw, wl = LL[i] / mx * bw;
          t += G.T(bx - 8, yy + 15, a, { a: 'end' }) + G.R(bx, yy, wd, 22, { fill: '#e9edf1' }) + G.R(bx + wd, yy, wl, 22, { fill: '#fff' });
          t += G.T(bx + wd / 2, yy + 15, 'DL ' + nf(DL), { size: 10 }) + (wl >= 52 ? G.T(bx + wd + wl / 2, yy + 15, 'LL ' + nf(LL[i]), { size: 10 }) : '') + G.T(bx + wd + wl + 6, yy + 15, (wl >= 52 ? '' : 'LL ' + nf(LL[i]) + '　') + 'TL = ' + nf(DL + LL[i]), { a: 'start', size: 10.5 });
        });
        t += G.T(bx - 40, 140, 'TL ＝ DL（固定）＋ LL（積載）、N/m2' + (v.nf > 1 ? '（柱・基礎は低減）' : ''), { a: 'start', size: 10, c: '#5d6b77' });
        out.push({ title: '設計用荷重（' + String(v.use).replace(/^\(\d\)\s*/, '') + '）', svg: G.svg(380, 154, t) });
      }
      return out;
    },
    calc: function (v, K) {
      var items = parseItems(v.items, K), rnd = v.round === 'する';
      K.h('固定荷重（' + (v.name || '') + '）');
      var sum = 0;
      items.forEach(function (it) {
        K.v(it.n, '', it.W, 'N/m2', it.t != null ? 't×γ' : '', it.t != null ? f(it.t) + '×' + f(it.g) : '');
        sum += it.W;
      });
      var Ws = 0;
      if (v.ts > 0) {
        if (!(v.gs > 0)) K.stop('スラブの単位重量が未入力');
        Ws = K.v('スラブ', 'Ws', v.ts * v.gs, 'N/m2', 't×γ', f(v.ts) + '×' + f(v.gs), 'Ws');
        sum += Ws;
      }
      if (!(sum > 0)) K.stop('固定荷重の内訳が未入力');
      K.v('合計', 'ΣW', sum, 'N/m2', 'ΣW', '', 'sum');
      var DL = K.v('固定荷重', 'DL', rnd ? Math.ceil(sum / 10 - 1e-9) * 10 : sum, 'N/m2', rnd ? '10 N/m2 単位に切上げ' : 'ΣW', '', 'DL');
      if (Ws) K.v('スラブを除く固定荷重', 'DL−Ws', DL - Ws, 'N/m2', 'DL − Ws', f(DL) + ' − ' + f(Ws), 'DLx');

      K.h('積載荷重（令85条）');
      var L = LL[v.use];
      if (!L) {
        L = [v.Lf, v.Lr, v.Le];
        if (!(L[0] >= L[1] && L[1] >= L[2] && L[2] >= 0)) K.warn('直接入力の値が 床用 ≧ 架構用 ≧ 地震用 になっていない');
      } else if (/倉庫/.test(v.use)) {
        var lw = Math.max(v.Lw, 3900);
        if (v.Lw < 3900) K.note('令85条3項により 3900 N/m2 とする');
        L = [lw, lw, lw];
      }
      var Lf = K.v('床用', 'LLs', L[0], 'N/m2', v.use, '', 'Lf');
      var Lr = K.v('架構用', 'LLf', L[1], 'N/m2', '', '', 'Lr');
      var Le = K.v('地震用', 'LLe', L[2], 'N/m2', '', '', 'Le');
      var nf = Math.round(v.nf);
      if (!(nf >= 1)) K.stop('支える床の数は 1 以上');
      var red = /\(5\)/.test(v.use) ? 1.0 : (RED[nf] || 0.6);
      if (nf > 1) {
        if (/\(5\)/.test(v.use)) K.note('劇場等の客席・集会室は令85条2項の低減をしない');
        K.v('柱・基礎用の低減係数（令85条2項）', '', red, '', '支える床の数 ' + nf, '', 'red');
        K.v('柱・基礎の軸力用の積載荷重', 'LLc', Lr * red, 'N/m2', 'LLf×低減係数', f(Lr) + '×' + f(red), 'Lc');
      }

      K.h('床の設計用荷重');
      K.v('床用（スラブ・小梁）', 'TL', DL + Lf, 'N/m2', 'DL + LLs', f(DL) + ' + ' + f(Lf), 'TLs');
      K.v('架構用（梁・柱・基礎）', 'TL', DL + Lr, 'N/m2', 'DL + LLf', f(DL) + ' + ' + f(Lr), 'TLf');
      K.v('地震用', 'TL', DL + Le, 'N/m2', 'DL + LLe', f(DL) + ' + ' + f(Le), 'TLe');
    },
    excel: [{
      id: 'w81e6caec', label: '2-1_設計荷重.xlsx（固定 L3）', sheet: '固定',
      set: function (v) {
        var K0 = new CHART.Calc(), it = parseItems(v.items, K0);
        if (it.length > 4) throw new Error('内訳 4 件まで（スラブ別）で照合');
        if (v.round !== 'する' || !(v.ts > 0)) throw new Error('切上げ「する」・スラブありで照合');
        var rows = [21, 22, 24, 25], o = { J23: v.ts, K23: v.gs, L23: v.ts * v.gs };
        rows.forEach(function (r, i) { o['L' + r] = it[i] ? it[i].W : null; });
        var L = LL[v.use] || [v.Lf, v.Lr, v.Le];
        o.G69 = L[0]; o.H69 = L[1]; o.I69 = L[2];
        return o;
      },
      get: [
        { key: 'DL', cell: 'M25', label: '固定荷重 DL' },
        { key: 'DLx', cell: 'N25', label: 'スラブを除く' },
        { key: 'TLs', cell: 'G70', label: '床用 TL' },
        { key: 'TLf', cell: 'H70', label: '架構用 TL' },
        { key: 'TLe', cell: 'I70', label: '地震用 TL' }
      ],
      note: 'エクセルの L3（スラブは 3 行目＝23 行）に入れて照合。スラブを除く値は各ブロック 3 行目を引く式（照合メモ 4）。'
    }]
  });
})();
