/* 3-18 擁壁の設計（チャート8 マニュアル 3-18／道路土工 擁壁工指針、断面は RC規準 13条）
 * 反力式（逆T・L型）、背面鉛直（T3=0）、背部地表面水平（β=0）。土圧はクーロン・ランキン・直接入力、地震時は物部・岡部。
 * 未対応（K.stop）：重力式、T3≠0、β≠0、試行くさび法、すべり止め突起、前面の受働土圧。
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rad = Math.PI / 180;
  function autoGrade(bar) { return C.rc.dia(bar) <= 16 ? 'SD295' : 'SD345'; }
  // クーロン（θ=0）／物部・岡部の主働土圧係数。α：壁背面と鉛直面の角、β：地表面の角、δ：壁面摩擦角、θ：地震合成角（rad）
  function KMO(phi, alpha, beta, delta, theta) {
    var s = Math.sin(phi + delta) * Math.sin(phi - beta - theta) / (Math.cos(alpha + delta + theta) * Math.cos(alpha - beta));
    if (s < 0) return NaN;
    var den = Math.cos(theta) * Math.pow(Math.cos(alpha), 2) * Math.cos(alpha + delta + theta) * Math.pow(1 + Math.sqrt(s), 2);
    return Math.pow(Math.cos(phi - alpha - theta), 2) / den;
  }
  // 仮想背面に作用する地震時の壁面摩擦角 δE（マニュアル 3-18 ③）
  function deltaE(phi, beta, theta) {
    var sD = Math.sin(beta + theta) / Math.sin(phi); if (Math.abs(sD) > 1) return NaN;
    var D = Math.asin(sD), x = theta + D - beta;
    return Math.atan(Math.sin(phi) * Math.sin(x) / (1 - Math.sin(phi) * Math.cos(x)));
  }

  var PARTS = [{ k: 'wb', l: '壁体基部' }, { k: 'wm', l: '壁体中間' }, { k: 'bf', l: '底版前部' }, { k: 'bb', l: '底版後部' }];
  var inputs = [
    { h: '形状' },
    { key: 'type', label: '形式', type: 'sel', def: 'rc', options: [{ v: 'rc', l: '反力式' }, { v: 'grav', l: '重力式（未対応）' }] },
    { key: 'H1', label: '前面地表面から背部地表面まで', sym: 'H1', unit: 'mm', def: 2000 },
    { key: 'H2', label: '根入れ長（前面地表面から底版底面まで）', sym: 'H2', unit: 'mm', def: 600 },
    { key: 'L1', label: '底版前部の出', sym: 'L1', unit: 'mm', def: 600 },
    { key: 'L2', label: '底版後部の出', sym: 'L2', unit: 'mm', def: 1200 },
    { key: 'T1', label: '壁体基部の厚さ', sym: 'T1', unit: 'mm', def: 300 },
    { key: 'T2', label: '壁体頂部の厚さ', sym: 'T2', unit: 'mm', def: 200 },
    { key: 'T3', label: '基部背面の鉛直線から頂部背面まで', sym: 'T3', unit: 'mm', def: 0 },
    { key: 'D1', label: '底版基端のせい', sym: 'D1', unit: 'mm', def: 350 },
    { key: 'D2', label: '底版先端のせい', sym: 'D2', unit: 'mm', def: 350 },
    { h: '土圧・地盤' },
    { key: 'kmeth', label: '土圧計算', type: 'sel', def: 'coulomb', options: [{ v: 'coulomb', l: 'クーロン式' }, { v: 'rankine', l: 'ランキン式' }, { v: 'direct', l: '直接入力' }, { v: 'wedge', l: '試行くさび法（未対応）' }] },
    { key: 'phi', label: '裏込土の内部摩擦角', sym: 'φ', unit: '度', def: 30, show: function (v) { return v.kmeth !== 'direct'; } },
    { key: 'Kd', label: '土圧係数（水平に作用）', sym: 'K', def: 0.5, show: function (v) { return v.kmeth === 'direct'; } },
    { key: 'gs', label: '土の単位重量', sym: 'γ', unit: 'kN/m3', def: 18 },
    { key: 'q', label: '表面載荷', sym: 'q', unit: 'kN/m2', def: 10 },
    { key: 'beta', label: '背部地表面の傾斜角', sym: 'β', unit: '度', def: 0 },
    { key: 'mu', label: '底版と土の摩擦係数', sym: 'μ', def: 0.5 },
    { key: 'qa', label: '地盤の許容支持力（常時）', unit: 'kN/m2', def: 150, note: '0 は検定しない' },
    { h: '材料' },
    { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
    { key: 'gc', label: '鉄筋コンクリートの単位重量', sym: 'γc', unit: 'kN/m3', def: 24 },
    { key: 'grade', label: '鉄筋材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: 'D16 以下 SD295・D19 以上 SD345' }, 'SD295', 'SD345', 'SD390', 'SD490'] },
    { h: 'その他の設定' },
    { key: 'dtw', label: '壁体の縁から鉄筋重心まで', unit: 'mm', def: 50 },
    { key: 'dtb', label: '底版の縁から鉄筋重心まで', unit: 'mm', def: 50 },
    { key: 'am', label: '壁体中間の設計位置（基端からの高さ／壁体高さ）', def: 0.5 },
    { key: 'Wt', label: '壁頂部の追加重量', unit: 'kN/m', def: 0 },
    { key: 'eq', label: '地震時の検討', type: 'sel', def: '1', options: [{ v: '0', l: '行わない' }, { v: '1', l: '行う' }] },
    { key: 'kh', label: '設計震度', sym: 'kh', def: 0.2, show: function (v) { return v.eq === '1'; } },
    { key: 'front', label: '前面の土の重量', type: 'sel', def: '0', options: [{ v: '0', l: '考慮しない' }, { v: '1', l: '考慮する' }] },
    { key: 'nofric', label: '壁体の応力計算の壁面摩擦角', type: 'sel', def: '0', options: [{ v: '0', l: '考慮する' }, { v: '1', l: '無視する（土圧は水平）' }] },
    { h: '設計配筋（引張側）' }
  ];
  PARTS.forEach(function (p) {
    inputs.push({ key: 'bar_' + p.k, label: p.l + ' 鉄筋径', type: 'bar', def: 'D16' });
    inputs.push({ key: 'pit_' + p.k, label: p.l + ' 間隔', unit: 'mm', def: 200 });
  });

  C.register({
    id: 'rc_retwall', group: '基礎', no: '3-18', title: '擁壁の設計',
    ref: 'チャート8 マニュアル 3-18（道路土工 擁壁工指針）／RC規準 13条',
    figure: function (v, K) {
      var G = CHART.fig, H1 = +v.H1 || 2000, H2 = +v.H2 || 600, L1 = +v.L1 || 0, L2 = +v.L2 || 0, T1 = +v.T1 || 0, T2 = +v.T2 || 0, D1 = +v.D1 || 0, D2 = +v.D2 || 0;
      var B = L1 + T1 + L2, Hv = H1 + H2;
      if (!(B > 0 && Hv > 0)) return [{ title: '擁壁の断面', svg: G.svg(200, 40, G.T(100, 24, '寸法を入力')) }];
      var k = Math.min(200 / B, 190 / Hv), x0 = 72, yb = 52 + Hv * k + 0, s = '';
      var X = function (x) { return x0 + x * k; }, Y = function (y) { return yb - y * k; }, xb = L1 + T1;
      // 地盤（前面 GL・背面 GL）
      s += G.L(X(-L1 * 0.0) - 24, Y(H2), X(0), Y(H2), { w: 0.8, dash: '6 3' }) + G.T(X(0) - 22, Y(H2) - 4, 'GL', { a: 'start', size: 10 });
      s += G.L(X(xb), Y(Hv), X(B) + 36, Y(Hv), { w: 1.4 });
      for (var i = 0; i < 6; i++) { var xx = X(xb) + (X(B) + 36 - X(xb)) * (i + 0.5) / 6; s += G.L(xx, Y(Hv) - 28, xx, Y(Hv) - 4, { w: 1 }) + G.P('M' + (xx - 3) + ' ' + (Y(Hv) - 9) + 'L' + xx + ' ' + (Y(Hv) - 3) + 'L' + (xx + 3) + ' ' + (Y(Hv) - 9) + 'Z', { fill: '#1f2a33', w: 0.5 }); }
      s += G.L(X(xb), Y(Hv) - 28, X(B) + 36, Y(Hv) - 28, { w: 1 }) + G.T(X(B) + 36, Y(Hv) - 33, 'q = ' + v.q + ' kN/m2', { a: 'end', size: 10.5 });
      s += G.T(X(xb) + 8, Y(Hv) + 40, '裏込土 γ=' + v.gs + '  φ=' + v.phi + '°', { a: 'start', size: 10, c: '#5d6b77' });
      // 底版と壁体
      var d = 'M' + X(0) + ' ' + Y(0) + 'H' + X(B) + 'V' + Y(D2) + 'L' + X(xb + L2 * 0 + (L2 > 0 ? L2 : 0)) + ' ' + Y(D2) + 'L' + X(xb) + ' ' + Y(D1);
      // 壁体：基部 前面 (xb-T1, D1) → 頂部 前面 (xb-T2, Hv-H1... 壁頂は背部地表面 Hv)
      d = 'M' + X(0) + ' ' + Y(0) + 'H' + X(B) + 'V' + Y(D2) + 'L' + X(xb) + ' ' + Y(D1) + 'V' + Y(Hv) + 'H' + X(xb - T2) + 'L' + X(xb - T1) + ' ' + Y(D1) + 'L' + X(0) + ' ' + Y(D2) + 'Z';
      s += G.P(d, { fill: '#e9edf1', w: 1.4 });
      // 寸法
      s += G.dimH(X(0), X(L1), Y(0) + 18, 'L1 ' + L1) + (function (x1, x2, y) { return G.L(x1, y, x2, y, { w: 0.8 }) + G.L(x1, y - 4, x1, y + 4, { w: 0.8 }) + G.L(x2, y - 4, x2, y + 4, { w: 0.8 }) + G.T((x1 + x2) / 2, y + 14, 'T1 ' + T1, { size: 10.5 }); })(X(L1), X(xb), Y(0) + 34) + G.dimH(X(xb), X(B), Y(0) + 18, 'L2 ' + L2);
      s += G.T(X(xb - T2) - 5, Y(Hv) + 4, 'T2 ' + T2, { a: 'end', size: 10 });
      s += G.dimV(X(B) + 16, Y(Hv), Y(0), 'H = ' + Hv);
      s += G.dimV(X(0) - 40, Y(H2), Y(0), 'H2 ' + H2);
      s += G.dimV(X(B) + 44, Y(Hv), Y(H2), 'H1 ' + H1);
      s += G.T(X(L1 / 2) - 12, Y(D2) - 4, 'D2 ' + D2, { size: 10 }) + G.T(X(xb) + 5, Y(D1 / 2) + 4, 'D1 ' + D1, { a: 'start', size: 10, c: '#5d6b77' });
      return [{ title: '擁壁の断面（単位 mm）', svg: G.svg(X(B) + 90, Y(0) + 58, s) }];
    },
    inputs: inputs,
    calc: function (v, K) {
      if (v.type !== 'rc') K.stop('重力式擁壁は未対応');
      if (v.kmeth === 'wedge') K.stop('試行くさび法は未対応');
      if (v.T3 !== 0) K.stop('T3≠0 は未対応');
      if (v.beta !== 0) K.stop('β≠0 は未対応');
      if (v.kmeth === 'direct' && v.eq === '1') K.stop('土圧係数の直接入力では地震時は検討しない（マニュアル 3-18）');
      if (v.D2 > v.D1) K.stop('D2 > D1 は未対応');
      if (v.T2 > v.T1) K.stop('T2 > T1 は未対応');
      var mm = function (x) { return x / 1000; };
      var H1 = mm(v.H1), H2 = mm(v.H2), L1 = mm(v.L1), L2 = mm(v.L2), T1 = mm(v.T1), T2 = mm(v.T2), D1 = mm(v.D1), D2 = mm(v.D2);
      var B = L1 + T1 + L2, Hv = H1 + H2, Hw = Hv - D1, xb = L1 + T1;
      if (Hw <= 0 || H2 < D1) K.stop('H2 は D1 以上');
      var gc = v.gc, gs = v.gs, phi = v.phi * rad;
      // 底版の厚さ D(x)（前部・後部とも先端 D2 → 基端 D1）
      function Dx(x) { return x < L1 ? D2 + (D1 - D2) * x / L1 : x <= xb ? D1 : D1 + (D2 - D1) * (x - xb) / L2; }

      K.h('重量（奥行 1m あたり）');
      K.v('底版幅', 'B', B, 'm', 'L1+T1+L2', f(L1) + '+' + f(T1) + '+' + f(L2));
      K.v('壁体の高さ（底版上面から）', "H'", Hw, 'm', 'H1+H2−D1', f(H1) + '+' + f(H2) + '−' + f(D1));
      var W1 = K.v('壁体の重量', 'W1', gc * (T1 + T2) / 2 * Hw + v.Wt, 'kN', 'γc·(T1+T2)/2·H\' + 追加', f(gc) + '×(' + f(T1) + '+' + f(T2) + ')/2×' + f(Hw) + (v.Wt ? '+' + f(v.Wt) : ''), 'W1');
      var x1 = xb - (T1 * T1 + T1 * T2 + T2 * T2) / (3 * (T1 + T2)), y1 = D1 + Hw * (T1 + 2 * T2) / (3 * (T1 + T2));
      if (v.Wt) { var Ww = W1 - v.Wt; x1 = (Ww * x1 + v.Wt * (xb - T2 / 2)) / W1; y1 = (Ww * y1 + v.Wt * (D1 + Hw)) / W1; }
      // 底版・土は数値積分
      var n = 600, items = { W2: [0, 0, 0], W3: [0, 0, 0], W4: [0, 0, 0] };
      for (var k = 0; k < n; k++) {
        var x = (k + 0.5) * B / n, dx = B / n, d = Dx(x);
        items.W2[0] += gc * d * dx; items.W2[1] += gc * d * dx * x; items.W2[2] += gc * d * dx * d / 2;
        if (x > xb) { var hs = Hv - d; items.W3[0] += gs * hs * dx; items.W3[1] += gs * hs * dx * x; items.W3[2] += gs * hs * dx * (d + hs / 2); }
        if (x < L1 && v.front === '1') { var hf = H2 - d; items.W4[0] += gs * hf * dx; items.W4[1] += gs * hf * dx * x; items.W4[2] += gs * hf * dx * (d + hf / 2); }
      }
      var W2 = K.v('底版の重量', 'W2', items.W2[0], 'kN', '∫γc·D(x)dx', '', 'W2');
      var W3 = K.v('底版後部上の土の重量', 'W3', items.W3[0], 'kN', '∫γ·(H1+H2−D(x))dx', '', 'W3');
      var W4 = v.front === '1' ? K.v('底版前部上の土の重量', 'W4', items.W4[0], 'kN', '∫γ·(H2−D(x))dx', '', 'W4') : 0;
      var Ws = [[W1, x1, y1], [W2, items.W2[1] / W2, items.W2[2] / W2], [W3, W3 ? items.W3[1] / W3 : 0, W3 ? items.W3[2] / W3 : 0]];
      if (W4) Ws.push([W4, items.W4[1] / W4, items.W4[2] / W4]);
      var SW = Ws.reduce(function (s, w) { return s + w[0]; }, 0);
      K.v('重量の合計', 'ΣW', SW, 'kN', 'W1+W2+W3' + (W4 ? '+W4' : ''));

      // 土圧係数
      K.h('土圧係数');
      var Ka, Kw, dw = 0;
      if (v.kmeth === 'direct') { Ka = Kw = K.v('土圧係数（直接入力）', 'K', v.Kd, ''); }
      else {
        Ka = K.v('安定計算用 主働土圧係数（仮想背面、δ=β）', 'Ka', Math.pow(Math.tan(Math.PI / 4 - phi / 2), 2), '', 'tan²(45°−φ/2)', 'tan²(45−' + f(v.phi) + '/2)', 'Ka');
        if (v.kmeth === 'coulomb') {
          dw = 2 / 3 * phi;
          Kw = K.v('壁体設計用 主働土圧係数（δ=2φ/3）', 'Ka', KMO(phi, 0, 0, dw, 0), '', 'クーロン式', 'φ=' + f(v.phi) + '°, δ=' + f(dw / rad) + '°', 'Kw');
        } else Kw = K.v('壁体設計用 主働土圧係数（ランキン式）', 'Ka', Ka, '');
      }
      if (v.nofric === '1') dw = 0;

      var cases = [{ eq: false, name: '常時' }];
      if (v.eq === '1') cases.push({ eq: true, name: '地震時' });
      var res = {};
      cases.forEach(function (cs) {
        var th = 0, KE = Ka, dE = 0, KwE = Kw, dwE = dw;
        if (cs.eq) {
          K.h('地震時の土圧係数（物部・岡部）');
          th = K.v('地震合成角', 'θ', Math.atan(v.kh) / rad, '度', 'tan⁻¹ kh', 'tan⁻¹ ' + f(v.kh)) * rad;
          dE = K.v('仮想背面の壁面摩擦角', 'δE', deltaE(phi, 0, th) / rad, '度', 'tan⁻¹{sinφ·sin(θ+Δ−β)/(1−sinφ·cos(θ+Δ−β))}、sinΔ=sin(β+θ)/sinφ', '') * rad;
          KE = K.v('安定計算用 地震時主働土圧係数', 'KEA', KMO(phi, 0, 0, dE, th), '', '物部・岡部', '', 'KEA');
          dwE = v.nofric === '1' ? 0 : phi / 2;
          KwE = K.v('壁体設計用 地震時主働土圧係数（δ=φ/2）', 'KEA', KMO(phi, 0, 0, phi / 2, th), '', '物部・岡部', '', 'KwE');
        }
        K.h(cs.name + '：安定計算');
        var PA = KE * gs * Hv * Hv / 2;
        var PH = K.v('土圧の水平成分', 'PH', PA * Math.cos(dE), 'kN', 'K·γ·H²/2·cosδ', f(KE) + '×' + f(gs) + '×' + f(Hv) + '²/2' + (dE ? '×cos' + f(dE / rad) + '°' : ''));
        var PV = K.v('土圧の鉛直成分', 'PV', PA * Math.sin(dE), 'kN', 'K·γ·H²/2·sinδ');
        var PH2 = cs.eq ? 0 : K.v('表面載荷による土圧', "PH'", Ka * v.q * Hv, 'kN', 'K·q·H', f(Ka) + '×' + f(v.q) + '×' + f(Hv));
        var PE = cs.eq ? K.v('自重による地震力', 'PE', v.kh * SW, 'kN', 'kh·ΣW', f(v.kh) + '×' + f(SW)) : 0;
        var MT = K.v('転倒モーメント（つま先まわり）', 'MT', PH * Hv / 3 + PH2 * Hv / 2 + (cs.eq ? Ws.reduce(function (s, w) { return s + v.kh * w[0] * w[2]; }, 0) : 0), 'kN·m', 'PH·H/3 + PH\'·H/2' + (cs.eq ? ' + Σkh·Wi·yi' : ''), '', 'MT' + (cs.eq ? 'E' : ''));
        var MR = K.v('転倒抵抗モーメント', 'MR', Ws.reduce(function (s, w) { return s + w[0] * w[1]; }, 0) + PV * B, 'kN·m', 'ΣWi·xi + PV·B', '', 'MR' + (cs.eq ? 'E' : ''));
        var V = K.v('鉛直力の合計', 'ΣV', SW + PV, 'kN', 'ΣW + PV');
        var Hs = K.v('水平力の合計', 'ΣH', PH + PH2 + PE, 'kN', 'PH + PH\' + PE');
        var dd = K.v('合力の作用位置（つま先から）', 'd', (MR - MT) / V, 'm', '(MR−MT)/ΣV', '(' + f(MR) + '−' + f(MT) + ')/' + f(V));
        if (dd <= 0) K.stop(cs.name + '：合力が底版の外（転倒）');
        var e = K.v('偏心距離', 'e', B / 2 - dd, 'm', 'B/2 − d', f(B) + '/2−' + f(dd), 'e' + (cs.eq ? 'E' : ''));
        var elim = cs.eq ? B / 3 : B / 6;
        K.check(cs.name + ' 転倒（|e| ≦ B/' + (cs.eq ? 3 : 6) + '）', Math.abs(e), elim, 'm', { key: 'rOT' + (cs.eq ? 'E' : '') });
        var Fs = K.v('滑動の安全率', 'Fs', v.mu * V / Hs, '', 'μ·ΣV/ΣH', f(v.mu) + '×' + f(V) + '/' + f(Hs), 'Fs' + (cs.eq ? 'E' : ''));
        var Fsr = cs.eq ? 1.2 : 1.5;
        K.check(cs.name + ' 滑動（Fs ≧ ' + Fsr + '）', Fsr, Fs, '', { key: 'rSL' + (cs.eq ? 'E' : '') });
        var sig;
        if (Math.abs(e) <= B / 6) {
          var s1 = V / B * (1 + 6 * e / B), s2 = V / B * (1 - 6 * e / B);
          K.v('つま先の地盤反力', 'q1', s1, 'kN/m2', 'ΣV/B·(1+6e/B)', '', 'q1' + (cs.eq ? 'E' : ''));
          K.v('かかとの地盤反力', 'q2', s2, 'kN/m2', 'ΣV/B·(1−6e/B)');
          sig = function (x) { return s1 + (s2 - s1) * x / B; };
        } else {
          if (e < 0) K.stop(cs.name + '：合力がかかと側で e > B/6 は未対応');
          var s1b = K.v('つま先の地盤反力（三角形分布）', 'q1', 2 * V / (3 * dd), 'kN/m2', '2ΣV/(3d)', '', 'q1' + (cs.eq ? 'E' : ''));
          sig = function (x) { return x < 3 * dd ? s1b * (1 - x / (3 * dd)) : 0; };
        }
        if (v.qa > 0) K.check(cs.name + ' 地盤反力', sig(0), cs.eq ? 1.5 * v.qa : v.qa, 'kN/m2', { key: 'rQa' + (cs.eq ? 'E' : ''), sym: 'q1/' + (cs.eq ? '1.5qa' : 'qa') });

        // ---- 断面
        var T = cs.eq ? 'S' : 'L', fs = C.rc.fs(v.Fc, T);
        K.h(cs.name + '：断面算定（' + (cs.eq ? '短期' : '長期') + '、幅 1m）');
        function design(p, M, Q, tmm, dt) {
          var bar = C.rc.bar(v['bar_' + p.k]); if (!bar) K.stop(p.l + ' の鉄筋径が不正');
          var pit = v['pit_' + p.k]; if (!(pit > 0)) K.stop(p.l + ' の鉄筋間隔を入力');
          var gr = v.grade === 'auto' ? autoGrade(bar.name) : v.grade, ft = C.rc.ft(gr, bar.name, T);
          var dd2 = tmm - dt, j = 7 / 8 * dd2;
          K.v(p.l + ' 曲げモーメント', 'M', M, 'kN·m/m', '', '', 'M_' + p.k + T);
          K.v(p.l + ' せん断力', 'Q', Q, 'kN/m');
          var at = K.v(p.l + ' 必要鉄筋断面積', 'at', Math.max(0, M) * 1e6 / (ft * j), 'mm2', 'M/(ft·j)　(13.1)、j=7/8·d', f(M) + '×10⁶/(' + f(ft) + '×7/8×' + f(dd2) + ')', 'at_' + p.k + T);
          var fc = C.rc.fc(v.Fc, T), nn = C.rc.n(v.Fc), xn1 = 1 / (1 + ft / (nn * fc)), ptb = xn1 * fc / (2 * ft);
          if (at / (1000 * dd2) > ptb) K.stop(p.l + '：必要鉄筋比が釣合い鉄筋比を超える');
          var a = bar.a * 1000 / pit;
          K.check(p.l + ' 曲げ ' + bar.name + '@' + pit + '（' + gr + '）', at, a, 'mm2', { key: 'r_' + p.k + T, sym: 'at/a' });
          var tau = Math.abs(Q) * 1000 / (1000 * j);
          K.check(p.l + ' せん断', tau, fs, 'N/mm2', { key: 'rQ_' + p.k + T, sym: 'τ/fs' });
        }
        // 壁体：上端から h の位置の応力
        var Kd = cs.eq ? KwE : Kw, dd0 = cs.eq ? dwE : dw;
        function wallMQ(h) {
          var c = Kd * Math.cos(dd0);
          var M = c * gs * h * h * h / 6 + (cs.eq ? 0 : c * v.q * h * h / 2), Q = c * gs * h * h / 2 + (cs.eq ? 0 : c * v.q * h);
          if (cs.eq) { // 壁体の慣性力（切断位置より上）
            var tb = T2 + (T1 - T2) * h / Hw, Wa = gc * (T2 + tb) / 2 * h, ya = h * (tb + 2 * T2) / (3 * (T2 + tb)); // ya：切断位置から重心まで
            M += v.kh * (Wa * ya + v.Wt * h); Q += v.kh * (Wa + v.Wt);
          }
          return { M: M, Q: Q, t: (T2 + (T1 - T2) * h / Hw) * 1000 };
        }
        var wb = wallMQ(Hw); design(PARTS[0], wb.M, wb.Q, wb.t, v.dtw);
        if (v.am <= 0 || v.am >= 1) K.stop('壁体中間の設計位置は 0〜1 の間');
        var wm = wallMQ(Hw * (1 - v.am)); design(PARTS[1], wm.M, wm.Q, wm.t, v.dtw);
        // 底版前部：x=0..L1、柱面 x=L1（上向き地盤反力 − 自重 − 前面土）
        var Mf = 0, Qf = 0, Mb = 0, Qb = 0, nn2 = 400;
        for (k = 0; k < nn2; k++) {
          var xf = (k + 0.5) * L1 / nn2, wf = sig(xf) - gc * Dx(xf) - (v.front === '1' ? gs * (H2 - Dx(xf)) : 0);
          Mf += wf * (L1 - xf) * L1 / nn2; Qf += wf * L1 / nn2;
          var xk = xb + (k + 0.5) * L2 / nn2, wk = gc * Dx(xk) + gs * (Hv - Dx(xk)) + (cs.eq ? 0 : v.q) - sig(xk);
          Mb += wk * (xk - xb) * L2 / nn2; Qb += wk * L2 / nn2;
        }
        Mb += PV * L2; Qb += PV;
        design(PARTS[2], Mf, Qf, v.D1, v.dtb);
        design(PARTS[3], Mb, Qb, v.D1, v.dtb);
        if (Mf < 0) K.warn('底版前部の曲げが負（上端引張り）');
        if (Mb < 0) K.warn('底版後部の曲げが負（下端引張り）');
      });
    },
    excel: [{
      id: 'wf7a4e5d2', label: '塀･擁壁･ドライエリアの設計.xlsx（擁壁）', sheet: '擁壁',
      set: function (v) {
        return { D30: v.gs, E30: 0, F30: v.phi, G30: 0, H30: 0, I30: 0, L30: v.q, D62: v.H1 + v.H2, E62: v.H2 - v.D1, F62: v.D1, G62: v.T2, H62: v.T1, I62: v.L1, J62: v.L2, H133: v.mu, D146: v.qa };
      },
      get: [
        { key: 'MT', cell: 'I91', label: '常時 転倒モーメント', unit: 'kN·m' },
        { key: 'M_wbL', cell: 'D177', label: '壁体基部の曲げ（常時）', unit: 'kN·m' }
      ],
      note: 'エクセルは δ=0（ランキン）、壁の高さ H−t2（D172）'
    }]
  });
})();
