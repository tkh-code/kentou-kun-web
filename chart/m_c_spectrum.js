/* 共通 応答スペクトル（1 質点系の地震応答）
 *   x'' + 2hωx' + ω²x = −ag を Nigam-Jennings 法（加速度を区間ごとに直線とみなした厳密解）で解く。
 *   Sa = max|x'' + ag|（絶対加速度）、Sv = max|x'|（相対速度）、Sd = max|x|（相対変位）。
 *   告示スペクトルは平12建告1461号 第4号イ の解放工学的基盤（h = 5%、Gs を掛けない値）。
 *   波形はファイル（CSV・テキスト）。数値だけの行を読み、見出しなど数値でない行は飛ばす。
 */
(function () {
  'use strict';
  var f = CHART.f;
  var FMT = ['時刻, 加速度（1 行 1 点）', '加速度のみ（数値を順に読む）'];
  var UNIT = { 'cm/s²（gal）': 1, 'm/s²': 100, 'G': 980.665 };
  var REF = ['なし', '極めて稀に発生する地震動（基盤）', '稀に発生する地震動（基盤）'];

  // サンプル：1 Hz・100 gal の正弦波 10 秒（dt = 0.01 s）
  var SAMPLE = (function () {
    var a = ['時刻(s),加速度(gal)'];
    for (var i = 0; i <= 1000; i++) a.push((i * 0.01).toFixed(2) + ',' + (100 * Math.sin(2 * Math.PI * i * 0.01)).toFixed(4));
    return { name: 'サンプル（1Hz 正弦波 100gal 10秒）', data: a.join('\n') };
  })();

  function readWave(v, K) {
    var w = v.wave;
    if (!w || !w.data) K.stop('波形ファイルを選んでください');
    var rows = [];
    String(w.data).split(/\r?\n/).forEach(function (s) {
      s = s.trim(); if (!s) return;
      var a = s.split(/[,\t ]+/).filter(function (x) { return x !== ''; });
      var n = a.map(Number);
      if (!a.length || n.some(function (x) { return !isFinite(x); })) return;
      rows.push(n);
    });
    if (!rows.length) K.stop('波形ファイルに数値の行がありません');
    var ag = [], dt;
    if (v.fmt === FMT[0]) {
      var ct = Math.round(v.ct) - 1, ca = Math.round(v.ca) - 1;
      rows.forEach(function (r, i) {
        if (r.length <= Math.max(ct, ca)) K.stop((i + 1) + ' 行目の数値の行に ' + (Math.max(ct, ca) + 1) + ' 列目がありません');
      });
      var t = rows.map(function (r) { return r[ct]; });
      ag = rows.map(function (r) { return r[ca]; });
      if (t.length < 3) K.stop('波形の点数が少なすぎます');
      dt = (t[t.length - 1] - t[0]) / (t.length - 1);
      if (!(dt > 0)) K.stop('時刻が増えていません');
      for (var i = 1; i < t.length; i++) {
        if (Math.abs(t[i] - t[i - 1] - dt) > dt * 0.01) K.stop('時刻の間隔が一定ではありません（' + (i + 1) + ' 点目 t = ' + t[i] + '）。等間隔の波形にしてください');
      }
    } else {
      rows.forEach(function (r) { r.forEach(function (x) { ag.push(x); }); });
      dt = v.dt;
      if (!(dt > 0)) K.stop('時間刻み dt を入れてください');
    }
    var sc = UNIT[v.unit] * v.scale;
    return { ag: ag.map(function (x) { return x * sc; }), dt: dt };
  }

  // 1 周期の応答の最大値（ag は cm/s²）
  function resp(ag, dt, T, h) {
    var w = 2 * Math.PI / T, s1 = Math.sqrt(1 - h * h), wd = w * s1;
    var E = Math.exp(-h * w * dt), S = Math.sin(wd * dt), C = Math.cos(wd * dt);
    var a11 = E * (h / s1 * S + C), a12 = E * S / wd;
    var a21 = -w / s1 * E * S, a22 = E * (C - h / s1 * S);
    var p = (2 * h * h - 1) / (w * w * dt), q = 2 * h / (w * w * w * dt);
    var b11 = E * ((p + h / w) * S / wd + (q + 1 / (w * w)) * C) - q;
    var b12 = -E * (p * S / wd + q * C) - 1 / (w * w) + q;
    var b21 = E * ((p + h / w) * (C - h / s1 * S) - (q + 1 / (w * w)) * (wd * S + h * w * C)) + 1 / (w * w * dt);
    var b22 = -E * (p * (C - h / s1 * S) - q * (wd * S + h * w * C)) - 1 / (w * w * dt);
    var x = 0, vv = 0, sd = 0, sv = 0, sa = 0;
    for (var i = 0; i < ag.length - 1; i++) {
      var f0 = -ag[i], f1 = -ag[i + 1];
      var xn = a11 * x + a12 * vv + b11 * f0 + b12 * f1;
      var vn = a21 * x + a22 * vv + b21 * f0 + b22 * f1;
      x = xn; vv = vn;
      var aa = Math.abs(2 * h * w * vv + w * w * x);
      if (Math.abs(x) > sd) sd = Math.abs(x);
      if (Math.abs(vv) > sv) sv = Math.abs(vv);
      if (aa > sa) sa = aa;
    }
    return { sa: sa, sv: sv, sd: sd };
  }

  // 平12建告1461号 第4号イ（m/s² → cm/s²）
  function kokuji(T, kind) {
    var s = T < 0.16 ? 3.2 + 30 * T : T < 0.64 ? 8.0 : 5.12 / T;
    return s * 100 * (kind === REF[2] ? 0.2 : 1);
  }

  function plot(Ts, ys, ref, T1, ylab) {
    var W = 560, H = 300, L = 60, R = 15, Tp = 15, B = 40;
    var lx0 = Math.log10(Ts[0]), lx1 = Math.log10(Ts[Ts.length - 1]);
    var ymax = Math.max.apply(null, ys.concat(ref || [0])) * 1.1 || 1;
    var e = Math.pow(10, Math.floor(Math.log10(ymax))), st = ymax / e > 5 ? e : ymax / e > 2 ? e / 2 : e / 5;
    ymax = Math.ceil(ymax / st) * st;
    var X = function (T) { return L + (Math.log10(T) - lx0) / (lx1 - lx0) * (W - L - R); };
    var Y = function (y) { return Tp + (1 - y / ymax) * (H - Tp - B); };
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" style="max-width:100%;font-size:11px;font-family:inherit">';
    for (var y = 0; y <= ymax + 1e-9; y += st) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(y) + '" y2="' + Y(y) + '" stroke="#ddd"/><text x="' + (L - 4) + '" y="' + (Y(y) + 4) + '" text-anchor="end">' + f(y) + '</text>';
    for (var d = Math.floor(lx0); d <= Math.ceil(lx1); d++) [1, 2, 5].forEach(function (m) {
      var T = m * Math.pow(10, d); if (T < Ts[0] * 0.999 || T > Ts[Ts.length - 1] * 1.001) return;
      g += '<line x1="' + X(T) + '" x2="' + X(T) + '" y1="' + Tp + '" y2="' + (H - B) + '" stroke="#ddd"/><text x="' + X(T) + '" y="' + (H - B + 14) + '" text-anchor="middle">' + T + '</text>';
    });
    var path = function (arr) { return arr.map(function (y, i) { return (i ? 'L' : 'M') + X(Ts[i]).toFixed(1) + ',' + Y(y).toFixed(1); }).join(''); };
    if (ref) g += '<path d="' + path(ref) + '" fill="none" stroke="#888" stroke-dasharray="5,3"/>';
    g += '<path d="' + path(ys) + '" fill="none" stroke="#000" stroke-width="1.5"/>';
    if (T1 >= Ts[0] && T1 <= Ts[Ts.length - 1]) g += '<line x1="' + X(T1) + '" x2="' + X(T1) + '" y1="' + Tp + '" y2="' + (H - B) + '" stroke="#c00"/>';
    g += '<rect x="' + L + '" y="' + Tp + '" width="' + (W - L - R) + '" height="' + (H - Tp - B) + '" fill="none" stroke="#000"/>';
    g += '<text x="' + ((L + W - R) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">周期 T (s)</text>';
    g += '<text x="14" y="' + ((Tp + H - B) / 2) + '" text-anchor="middle" transform="rotate(-90 14 ' + ((Tp + H - B) / 2) + ')">' + ylab + '</text>';
    return g + '</svg>';
  }

  function interp(Ts, ys, T) {
    for (var i = 1; i < Ts.length; i++) if (T <= Ts[i]) {
      var r = (Math.log(T) - Math.log(Ts[i - 1])) / (Math.log(Ts[i]) - Math.log(Ts[i - 1]));
      return ys[i - 1] + r * (ys[i] - ys[i - 1]);
    }
    return ys[ys.length - 1];
  }

  CHART.register({
    id: 'c_spectrum', group: '共通', no: '共通-8', title: '応答スペクトル',
    ref: '1 質点系の地震応答（Nigam-Jennings 法）、平12建告1461号 第4号イ',
    inputs: [
      { h: '地震波' },
      { key: 'wave', label: '波形ファイル', type: 'wave', def: SAMPLE, note: 'CSV・テキスト。見出しの行は飛ばす' },
      { key: 'fmt', label: 'ファイルの形式', type: 'sel', options: FMT, def: FMT[0] },
      { key: 'ct', label: '時刻の列', def: 1, show: function (v) { return v.fmt === FMT[0]; } },
      { key: 'ca', label: '加速度の列', def: 2, show: function (v) { return v.fmt === FMT[0]; } },
      { key: 'dt', label: '時間刻み', sym: 'dt', unit: 's', def: 0.01, show: function (v) { return v.fmt === FMT[1]; } },
      { key: 'unit', label: '加速度の単位', type: 'sel', options: Object.keys(UNIT), def: 'cm/s²（gal）' },
      { key: 'scale', label: '倍率', def: 1, note: '波形に掛ける' },
      { h: 'スペクトル' },
      { key: 'h', label: '減衰定数', sym: 'h', def: 0.05 },
      { key: 'Tmin', label: '周期の範囲 下限', unit: 's', def: 0.05 },
      { key: 'Tmax', label: '周期の範囲 上限', unit: 's', def: 5 },
      { key: 'nT', label: '周期の点数', def: 200 },
      { key: 'T1', label: '建物の周期', sym: 'T', unit: 's', def: 1 },
      { key: 'ref', label: '重ねる告示スペクトル', type: 'sel', options: REF, def: REF[0] }
    ],
    figure: function (v, K) {
      var G = CHART.fig, nf = function (x) { return String(+(+x).toPrecision(5)); }, wv;
      try { wv = readWave(v, new CHART.Calc()); } catch (e) { return [{ title: '入力地震波', svg: G.svg(300, 50, G.T(150, 30, '波形ファイルを選んでください')) }]; }
      var ag = wv.ag, dt = wv.dt, n = ag.length, W = 520, H = 200, pl = 56, pr = 16, pt = 20, pb = 36, pw = W - pl - pr, ph = H - pt - pb;
      var amax = 0; ag.forEach(function (a) { if (Math.abs(a) > amax) amax = Math.abs(a); });
      var td = dt * (n - 1), e = Math.pow(10, Math.floor(Math.log10(amax || 1))), st = amax / e > 5 ? e : amax / e > 2 ? e / 2 : e / 5, ym = Math.ceil((amax || 1) / st) * st;
      var X = function (t) { return pl + t / (td || 1) * pw; }, Y = function (a) { return pt + (1 - (a + ym) / (2 * ym)) * ph; };
      var s = '', y;
      for (y = -ym; y <= ym + 1e-9; y += st) s += G.L(pl, Y(y), W - pr, Y(y), { w: Math.abs(y) < 1e-9 ? 0.9 : 0.4, c: Math.abs(y) < 1e-9 ? '#1f2a33' : '#cfd6dc' }) + G.T(pl - 5, Y(y) + 4, nf(Math.round(y * 100) / 100), { a: 'end', size: 10 });
      var ts = td > 60 ? 10 : td > 20 ? 5 : td > 8 ? 2 : td > 3 ? 1 : 0.5;
      for (var t = 0; t <= td + 1e-9; t += ts) s += G.L(X(t), pt + ph, X(t), pt + ph + 4, { w: 0.8 }) + G.T(X(t), pt + ph + 16, nf(Math.round(t * 100) / 100), { size: 10 });
      // 区間ごとの最大・最小で折れ線にする（点が多くても軽く）
      var nb = Math.min(n, pw * 2), path = '';
      if (n <= nb) { for (var i = 0; i < n; i++) path += (i ? 'L' : 'M') + (+X(i * dt).toFixed(1)) + ' ' + (+Y(ag[i]).toFixed(1)); }
      else { for (var b = 0; b < nb / 2; b++) { var i0 = Math.floor(b * n / (nb / 2)), i1 = Math.min(n, Math.floor((b + 1) * n / (nb / 2))), lo = Infinity, hi = -Infinity; for (var q = i0; q < i1; q++) { lo = Math.min(lo, ag[q]); hi = Math.max(hi, ag[q]); } path += (b ? 'L' : 'M') + (+X(i0 * dt).toFixed(1)) + ' ' + (+Y(lo).toFixed(1)) + 'L' + (+X(i0 * dt).toFixed(1)) + ' ' + (+Y(hi).toFixed(1)); } }
      s += G.P(path, { w: 0.8 }) + G.R(pl, pt, pw, ph, { w: 0.8 });
      s += G.T(pl + pw / 2, H - 4, '時刻 (s)　継続 ' + nf(td) + ' s、dt = ' + nf(dt) + ' s、' + n + ' 点、最大 ' + nf(amax) + ' cm/s2', { size: 10.5 }) + G.T(14, pt + ph / 2, '加速度 (cm/s2)', { rot: -90, size: 10.5 });
      return [{ title: '入力地震波（' + (v.wave.name || '') + '、倍率 ' + nf(v.scale) + '）', svg: G.svg(W, H, s) }];
    },
    calc: function (v, K) {
      if (!(v.h >= 0 && v.h < 1)) K.stop('減衰定数は 0 以上 1 未満');
      if (!(v.Tmin > 0 && v.Tmax > v.Tmin)) K.stop('周期の範囲を見直してください');
      var nT = Math.round(v.nT); if (nT < 10 || nT > 1000) K.stop('周期の点数は 10〜1000');
      if (!(v.T1 > 0)) K.stop('建物の周期を入れてください');
      var wv = readWave(v, K), ag = wv.ag, dt = wv.dt;

      K.h('地震波');
      K.txt('波形', v.wave.name);
      K.v('データ数', 'n', ag.length, '点');
      K.v('時間刻み', 'dt', dt, 's');
      K.v('継続時間', 'td', dt * (ag.length - 1), 's', '(n−1)·dt');
      var pga = 0; ag.forEach(function (a) { if (Math.abs(a) > pga) pga = Math.abs(a); });
      K.v('最大加速度', 'Amax', pga, 'cm/s²', '', '', 'pga');
      if (v.Tmin < 5 * dt) K.warn('周期の下限が 5·dt（' + f(5 * dt) + ' s）より短い。短周期側は波形の刻みで決まり、精度が落ちます');

      var Ts = [], sa = [], sv = [], sd = [];
      for (var i = 0; i < nT; i++) {
        var T = v.Tmin * Math.pow(v.Tmax / v.Tmin, i / (nT - 1));
        var r = resp(ag, dt, T, v.h);
        Ts.push(T); sa.push(r.sa); sv.push(r.sv); sd.push(r.sd);
      }
      var ref = v.ref !== REF[0] ? Ts.map(function (T) { return kokuji(T, v.ref); }) : null;
      if (ref && Math.abs(v.h - 0.05) > 1e-9) K.warn('告示スペクトルは h = 5% の値。減衰定数が 5% と違います');

      K.h('建物の周期での応答（h = ' + f(v.h) + '）');
      var r1 = resp(ag, dt, v.T1, v.h);
      K.v('加速度応答', 'Sa', r1.sa, 'cm/s²', '', '', 'Sa');
      K.v('速度応答', 'Sv', r1.sv, 'cm/s', '', '', 'Sv');
      K.v('変位応答', 'Sd', r1.sd, 'cm', '', '', 'Sd');
      K.v('応答倍率', 'Sa/Amax', r1.sa / pga, '', '', f(r1.sa) + '/' + f(pga));
      if (ref) {
        var k1 = kokuji(v.T1, v.ref);
        K.v('告示スペクトル（基盤）', 'Sa0', k1, 'cm/s²', v.T1 < 0.16 ? '3.2+30T' : v.T1 < 0.64 ? '8.0' : '5.12/T', '', 'Sa0');
        K.v('告示との比', 'Sa/Sa0', r1.sa / k1, '', '', f(r1.sa) + '/' + f(k1));
        K.note('告示の値は解放工学的基盤。地盤増幅 Gs は掛けていない');
      }

      K.h('加速度応答スペクトル');
      K.fig(plot(Ts, sa, ref, v.T1, 'Sa (cm/s²)'));
      if (ref) K.note('実線：入力波、破線：告示（基盤）、縦線：建物の周期');
      var imax = 0; sa.forEach(function (s, j) { if (s > sa[imax]) imax = j; });
      K.out('Samax', '最大の加速度応答', sa[imax], 'cm/s²'); K.txt('最大の加速度応答', f(sa[imax]) + ' cm/s²（T = ' + f(Ts[imax]) + ' s）');
      K.h('速度応答スペクトル');
      K.fig(plot(Ts, sv, null, v.T1, 'Sv (cm/s)'));
      K.h('変位応答スペクトル');
      K.fig(plot(Ts, sd, null, v.T1, 'Sd (cm)'));
      K.h('主な周期の値');
      [0.1, 0.2, 0.3, 0.5, 0.7, 1, 1.5, 2, 3, 5].filter(function (T) { return T >= v.Tmin && T <= v.Tmax; }).forEach(function (T) {
        K.txt('T = ' + T + ' s', 'Sa ' + f(interp(Ts, sa, T)) + ' cm/s²　Sv ' + f(interp(Ts, sv, T)) + ' cm/s　Sd ' + f(interp(Ts, sd, T)) + ' cm');
      });
    }
  });
  CHART._spectrumResp = resp;
})();
