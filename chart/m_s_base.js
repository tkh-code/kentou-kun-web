/* S：露出柱脚の設計（チャート8 マニュアル 4-8 相当）
 * 許容応力度：鋼管構造設計施工指針（1990）付録 柱脚の設計例の慣用法（表4-8-1、図4-8-1〜3）
 * 回転剛性：同指針 (4.87) 式　終局耐力：同 (9.65)〜(9.67)・技術基準解説書 付録1-2.6
 * 単位：kN・m・mm・N/mm2（計算は N・mm で行い、表示を kN・m に直す）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var NRAT = 15; // ヤング係数比 n

  function sec(name) {
    var s = C.steel && C.steel.get(name);
    if (!s) return null;
    return s;
  }
  // 表4-8-1：σc（N/mm2）と T（片側1列の引張力 N）
  function bearing(N, M, D, b, dt, at) {
    var e = M / N, r = { e: e };
    if (e <= D / 6) { r.case = 1; r.sc = N / (b * D) * (1 + 6 * e / D); r.T = 0; }
    else if (e <= D / 6 + dt / 3) { r.case = 2; r.sc = 2 * N / (3 * b * (D / 2 - e)); r.T = 0; }
    else {
      r.case = 3;
      var k = 6 * NRAT * at / b * (e + D / 2 - dt);
      var g = function (x) { return x * x * x + 3 * (e - D / 2) * x * x - k * (D - dt - x); };
      var lo = 1e-9, hi = D - dt;
      if (g(lo) * g(hi) > 0) return null;
      for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (g(lo) * g(mid) <= 0) hi = mid; else lo = mid; }
      var xn = (lo + hi) / 2;
      r.xn = xn;
      r.sc = 2 * N * (e + D / 2 - dt) / (b * xn * (D - dt - xn / 3));
      r.T = N * (e - D / 2 + xn / 3) / (D - dt - xn / 3);
    }
    return r;
  }

  C.register({
    id: 's_base', group: 'S', no: '4-8', title: '露出柱脚の設計',
    ref: '鋼管構造設計施工指針(1990) 付録・(4.87)・(9.65)〜(9.67)式、技術基準解説書 付録1-2.6、S規準(6.5)式',
    inputs: [
      { h: '柱とボルト配置' },
      { key: 'col', label: '柱断面', type: 'sec', kinds: ['H', 'BOX'], def: 'H-244x175x7x11', note: 'H形鋼、角形鋼管（正方形）' },
      { key: 'dir', label: '検討方向（H形鋼）', type: 'sel', options: ['強軸', '弱軸'], def: '強軸' },
      { key: 'colMat', label: '柱の鋼材', type: 'sel', options: ['SS400', 'SN400B', 'SM490', 'SN490B', 'SM520', 'BCP235', 'BCP325', 'BCR295', 'STKR400', 'STKR490'], def: 'SN400B' },
      { key: 'nt', label: '片側（引張側1列）のボルト本数', sym: 'nt', unit: '本', def: 2 },
      { key: 'n', label: 'ボルト総本数', sym: 'n', unit: '本', def: 4 },
      { h: 'ベースプレート' },
      { key: 't', label: '厚さ（0 で必要厚さ）', sym: 't', unit: 'mm', def: 25 },
      { key: 'D', label: 'せい（検討方向）', sym: 'D', unit: 'mm', def: 400 },
      { key: 'B', label: '幅', sym: 'B', unit: 'mm', def: 250, note: 'ボックス柱は B = D' },
      { key: 'a', label: 'ボルト縁端距離（BP縁〜ボルト中心）', sym: 'a', unit: 'mm', def: 50 },
      { key: 'rib', label: 'リブプレート', type: 'sel', options: ['なし', 'あり'], def: 'なし' },
      { key: 'Fbp', label: 'ベースプレートの F 値', sym: 'F', unit: 'N/mm2', def: 325 },
      { key: 'fbF', label: '短期許容曲げ fb を F とする', type: 'sel', options: ['しない', 'する'], def: 'しない' },
      { h: 'アンカーボルト・コンクリート' },
      { key: 'd', label: 'アンカーボルトの径', sym: 'd', unit: 'mm', def: 20 },
      { key: 'Ae', label: 'ねじ部の断面積（0 で軸断面積×0.75）', sym: 'Ae', unit: 'cm2', def: 2.6 },
      { key: 'Fab', label: 'アンカーボルトの F 値（= 短期 ft）', sym: 'F', unit: 'N/mm2', def: 325 },
      { key: 'Fc', label: 'コンクリート強度', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { h: '応力（短期）' },
      { key: 'NL', label: '長期軸力（圧縮+）', sym: 'NL', unit: 'kN', def: 30 },
      { key: 'NE', label: '地震時軸力', sym: 'NE', unit: 'kN', def: [0, 0], cols: ['条件1', '条件2'], note: '条件2 は NE・M・Q がすべて 0 なら計算しない' },
      { key: 'M', label: '短期曲げモーメント', sym: 'M', unit: 'kN・m', def: [15, 0], cols: ['条件1', '条件2'] },
      { key: 'Q', label: '短期せん断力', sym: 'Q', unit: 'kN', def: [15, 0], cols: ['条件1', '条件2'] },
      { h: 'せん断の設計方法' },
      { key: 'shear', label: 'せん断に抵抗する方法', type: 'sel', options: ['ベースプレート下面の摩擦', 'アンカーボルトのせん断', '根巻き柱のせん断'], def: 'アンカーボルトのせん断' },
      { key: 'fs', label: 'アンカーボルトの短期 fs（ねじ部）', sym: 'fs', unit: 'N/mm2', def: 187.6, show: function (v) { return v.shear === 'アンカーボルトのせん断' && v.fsAuto !== 'する'; } },
      { key: 'fsAuto', label: 'fs を自動設定（0.25 ft）', type: 'sel', options: ['しない', 'する'], def: 'しない', show: function (v) { return v.shear === 'アンカーボルトのせん断'; } },
      { key: 'ftRed', label: 'せん断を考慮した ft の低減（S規準 (6.5)）', type: 'sel', options: ['しない', 'する'], def: 'する', show: function (v) { return v.shear === 'アンカーボルトのせん断'; } },
      { key: 'nB', label: '根巻き柱の幅', sym: 'B', unit: 'mm', def: 500, show: function (v) { return v.shear === '根巻き柱のせん断'; } },
      { key: 'nD', label: '根巻き柱のせい', sym: 'D', unit: 'mm', def: 500, show: function (v) { return v.shear === '根巻き柱のせん断'; } },
      { h: '終局耐力・回転剛性' },
      { key: 'ult', label: '終局耐力の検定', type: 'sel', options: ['しない', 'する'], def: 'する' },
      { key: 'duct', label: 'アンカーボルトの伸び能力', type: 'sel', options: ['あり', 'なし'], def: 'あり', show: function (v) { return v.ult === 'する'; } },
      { key: 'gam', label: '終局時応力の割増率', sym: 'γ', def: 1.0, show: function (v) { return v.ult === 'する'; } },
      { key: 'alAuto', label: 'α を 400N級1.3・490N級1.2 とする', type: 'sel', options: ['する', 'しない'], def: 'する', show: function (v) { return v.ult === 'する' && v.duct === 'あり'; } },
      { key: 'alpha', label: '全塑性モーメントの割増率', sym: 'α', def: 1.3, show: function (v) { return v.ult === 'する' && v.duct === 'あり' && v.alAuto !== 'する'; } },
      { key: 'lb', label: 'アンカーボルトの長さ（0 で回転剛性なし）', sym: 'lb', unit: 'mm', def: 500 }
    ],
    calc: function (v, K) {
      var s = sec(v.col);
      if (!s) K.stop('柱断面を読めない: ' + v.col);
      if (s.kind !== 'H' && s.kind !== 'BOX') K.stop('柱断面は H形鋼か角形鋼管のみ対応');
      if (s.kind === 'BOX' && s.H !== s.B) K.stop('ボックス柱は正方形のみ対応（チャート8と同じ）');
      if (v.rib === 'あり') K.stop('リブプレート付き（二辺・三辺固定版）は未対応');
      var D = v.D, b = s.kind === 'BOX' ? v.D : v.B, a = v.a, t = v.t;
      var weak = s.kind === 'H' && v.dir === '弱軸';
      var hc = weak ? s.B : s.H;                       // 検討方向の柱せい
      var bc = weak ? s.H : s.B;
      if (D <= 0 || b <= 0) K.stop('ベースプレートの D・B が未入力');
      if (hc >= D) K.stop('ベースプレートのせい D が柱せい以下');
      if (b < bc) K.stop('ベースプレートの幅 B が柱幅より小さい');
      if (v.nt <= 0 || v.n < 2 * v.nt) K.stop('ボルト本数が不適（総本数 ≧ 2×片側本数）');
      var Ab = Math.PI * v.d * v.d / 4;                // 軸断面積 mm2
      var Ae = v.Ae > 0 ? v.Ae * 100 : 0.75 * Ab;      // ねじ部 mm2
      var Fc = v.Fc, ft = v.Fab;
      var fc = 2 / 3 * Fc;
      var fb = v.fbF === 'する' ? v.Fbp : 1.5 * v.Fbp / 1.3;
      var dt = a;                                       // BP縁〜引張側ボルト
      var at = v.nt * Ab;
      var lc = (D - hc) / 2;                            // 片持ち長さ（柱フランジ外面〜BP縁）
      var g = lc - a;                                   // ボルト中心〜柱フランジ面
      if (g <= 0) K.stop('ボルトが柱面より内側（a を確認）');

      K.h('断面と諸定数');
      K.txt('柱', s.name + '（' + (s.kind === 'H' ? (weak ? '弱軸' : '強軸') + '方向' : 'ボックス') + '）');
      K.v('アンカーボルト 1本の軸断面積', 'Ab', Ab, 'mm2', 'π・d²/4', 'π×' + f(v.d) + '²/4');
      K.v('ねじ部の断面積', 'Ae', Ae, 'mm2', v.Ae > 0 ? '入力値' : '0.75・Ab');
      K.v('片側のボルト軸断面積', 'at', at, 'mm2', 'nt・Ab', f(v.nt) + '×' + f(Ab));
      K.v('コンクリートの短期許容圧縮応力度', 'fc', fc, 'N/mm2', '2/3・Fc', '2/3×' + f(Fc));
      K.v('ベースプレートの短期許容曲げ応力度', 'fb', fb, 'N/mm2', v.fbF === 'する' ? 'F' : '1.5・F/1.3', v.fbF === 'する' ? '' : '1.5×' + f(v.Fbp) + '/1.3');
      K.v('片持ち長さ（柱面〜BP縁）', 'l', lc, 'mm', '(D − hc)/2', '(' + f(D) + '−' + f(hc) + ')/2');
      K.v('ボルト中心〜柱面', 'g', g, 'mm', 'l − a', f(lc) + '−' + f(a));

      var tReq = 0;
      var conds = [0, 1].filter(function (j) { return j === 0 || v.NE[1] || v.M[1] || v.Q[1]; });
      conds.forEach(function (j) {
        var sfx = j ? '_2' : '', lab = '条件' + (j + 1);
        var N = (v.NL + v.NE[j]) * 1e3, M = Math.abs(v.M[j]) * 1e6, Q = Math.abs(v.Q[j]) * 1e3;
        K.h(lab + '：コンクリートの圧縮とアンカーボルトの引張（表4-8-1）');
        K.v('短期軸力', 'N', N / 1e3, 'kN', 'NL + NE', f(v.NL) + '+' + f(v.NE[j]));
        if (N <= 0) K.stop(lab + '：引張軸力（N ≦ 0）は未対応');
        var e = K.v('偏心距離', 'e', M / N, 'mm', 'M/N', f(M / 1e6) + '×10⁶/' + f(N));
        var r = bearing(N, M, D, b, dt, at);
        if (!r) K.stop('中立軸 Xn が求まらない');
        if (r.case === 1) K.note('e ≦ D/6 = ' + f(D / 6) + ' mm：全面圧縮');
        else if (r.case === 2) K.note('D/6 < e ≦ D/6 + dt/3 = ' + f(D / 6 + dt / 3) + ' mm：ボルトに引張なし');
        else K.note('e > D/6 + dt/3 = ' + f(D / 6 + dt / 3) + ' mm');
        if (r.case === 3) K.v('中立軸位置', 'Xn', r.xn, 'mm', 'Xn³ + 3(e−D/2)Xn² − 6n・at/b・(e+D/2−dt)(D−dt−Xn) = 0', 'n = 15', 'xn' + sfx);
        var sc = K.v('コンクリートの最大圧縮応力度', 'σc', r.sc, 'N/mm2',
          r.case === 1 ? 'N/(b・D)・(1+6e/D)' : r.case === 2 ? '2N/{3b(D/2−e)}' : '2N(e+D/2−dt)/{b・Xn(D−dt−Xn/3)}',
          r.case === 1 ? f(N) + '/(' + f(b) + '×' + f(D) + ')×(1+6×' + f(e) + '/' + f(D) + ')' :
            r.case === 2 ? '2×' + f(N) + '/{3×' + f(b) + '×(' + f(D / 2) + '−' + f(e) + ')}' :
              '2×' + f(N) + '×(' + f(e) + '+' + f(D / 2) + '−' + f(dt) + ')/{' + f(b) + '×' + f(r.xn) + '×(' + f(D - dt) + '−' + f(r.xn) + '/3)}', 'sc' + sfx);
        var T = K.v('アンカーボルトの引張力（片側1列）', 'T', r.T / 1e3, 'kN', r.case === 3 ? 'N(e−D/2+Xn/3)/(D−dt−Xn/3)' : '0', '', 'T' + sfx) * 1e3;
        K.check(lab + ' コンクリートの圧縮 σc/fc', sc, fc, 'N/mm2', { key: 'rc' + sfx, sym: 'σc/fc' });

        // せん断（ボルトで抵抗する場合は ft の低減に使う）
        var R = 0, fts = ft, tau = 0;
        if (v.shear === 'ベースプレート下面の摩擦') R = 0.4 * N;
        else if (v.shear === 'アンカーボルトのせん断') {
          var fs = v.fsAuto === 'する' ? 0.25 * ft : v.fs;
          R = v.n * Ae * fs;
          tau = Q / (v.n * Ae);
          if (v.ftRed === 'する') fts = Math.min(ft, 1.4 * ft - 1.6 * tau);
        } else {
          var bb = v.nB - b, rj = 7 / 8 * (v.nD - 60);
          if (bb <= 0 || rj <= 0) K.stop('根巻き柱の寸法が不適');
          var cfs = 1.5 * Math.min(Fc / 30, 0.49 + Fc / 100);
          R = 4 * bb * rj * cfs;
        }
        if (T > 0) {
          var st = K.v('アンカーボルトの引張応力度', 'σt', T / (v.nt * Ae), 'N/mm2', 'T/(nt・Ae)', f(T) + '/(' + f(v.nt) + '×' + f(Ae) + ')', 'st' + sfx);
          if (fts !== ft) K.v('せん断を考慮した許容引張応力度（S規準 6.5）', 'fts', fts, 'N/mm2', 'min(ft, 1.4ft − 1.6τ)、τ = Q/(n・Ae)', '1.4×' + f(ft) + '−1.6×' + f(tau), 'fts' + sfx);
          if (fts <= 0) K.stop('せん断による低減後の ft が 0 以下');
          K.check(lab + ' アンカーボルトの引張 σt/ft', st, fts, 'N/mm2', { key: 'rt' + sfx, sym: 'σt/ft' });
        } else K.note('アンカーボルトに引張なし');

        K.h(lab + '：ベースプレートの曲げ（片持ち版・ボルト引張）');
        var Mc = K.v('圧縮側 単位幅の曲げ（片持ち版）', 'Mc', sc * lc * lc / 2, 'N・mm/mm', 'σc・l²/2', f(sc) + '×' + f(lc) + '²/2', 'Mc' + sfx);
        var T1 = T / v.nt, Mt = T1 * g, Bt = 2 * g;
        if (T > 0) {
          K.v('引張側 ボルト1本の曲げ（図4-8-2）', 'Mt', Mt / 1e6, 'kN・m', 'T/nt・g', f(T1) + '×' + f(g) + '×10⁻⁶');
          K.v('引張側の作用幅', 'Bt', Bt, 'mm', '2・g', '2×' + f(g));
        }
        // 必要厚さ（σb = 6M/t²（単位幅）、引張側 6Mt/(Bt・t²)）
        var tq = Math.sqrt(Math.max(6 * Mc / fb, T > 0 ? 6 * Mt / (Bt * fb) : 0));
        K.v('必要厚さ', 't_req', tq, 'mm', 'max(√(6Mc/fb), √(6Mt/(Bt・fb)))', '', 'treq' + sfx);
        tReq = Math.max(tReq, tq);
        if (t > 0) {
          var sbc = K.v('圧縮側の曲げ応力度', 'σb', 6 * Mc / (t * t), 'N/mm2', 'Mc/(t²/6)', f(Mc) + '/(' + f(t) + '²/6)');
          var sbt = T > 0 ? K.v('引張側の曲げ応力度', 'σb', 6 * Mt / (Bt * t * t), 'N/mm2', 'Mt/(Bt・t²/6)', f(Mt) + '/(' + f(Bt) + '×' + f(t) + '²/6)') : 0;
          K.out('sb' + sfx, 'ベースプレートの曲げ応力度（最大）', Math.max(sbc, sbt), 'N/mm2');
          K.check(lab + ' ベースプレートの曲げ σb/fb', Math.max(sbc, sbt), fb, 'N/mm2', { key: 'rb' + sfx, sym: 'σb/fb' });
        }

        K.h(lab + '：ベース下面のせん断（' + v.shear + '）');
        if (v.shear === 'ベースプレート下面の摩擦') K.v('せん断抵抗力', 'R', R / 1e3, 'kN', '0.4・N', '0.4×' + f(N / 1e3), 'R' + sfx);
        else if (v.shear === 'アンカーボルトのせん断') K.v('せん断抵抗力', 'R', R / 1e3, 'kN', 'n・Ae・fs', f(v.n) + '×' + f(Ae) + '×' + f(v.fsAuto === 'する' ? 0.25 * ft : v.fs) + '×10⁻³', 'R' + sfx);
        else K.v('せん断抵抗力（SRC規準 22.7）', 'R', R / 1e3, 'kN', "4・b'・rj・cfs、b'=根巻き幅−BP幅、rj=7/8(D−60)、cfs=1.5・min(Fc/30, 0.49+Fc/100)", '4×' + f(v.nB - b) + '×' + f(7 / 8 * (v.nD - 60)) + '×' + f(1.5 * Math.min(Fc / 30, 0.49 + Fc / 100)) + '×10⁻³', 'R' + sfx);
        K.check(lab + ' 作用せん断力 Q/R', Q / 1e3, R / 1e3, 'kN', { key: 'rq' + sfx, sym: 'Q/R' });

        // 終局耐力
        if (v.ult === 'する') {
          var gam = v.gam;
          K.h(lab + '：終局耐力（技術基準解説書 付録1-2.6）');
          if (v.duct === 'あり') {
            var Fcol = C.steel.F(v.colMat, s.kind === 'H' ? s.tf : s.t);
            if (!isFinite(Fcol)) K.stop('柱の鋼材の F 値なし: ' + v.colMat);
            var Zp = weak ? s.Zpy : s.Zpx;
            var Mp = K.v('柱の全塑性モーメント', 'Mp', Zp * Fcol / 1e6, 'kN・m', 'Zp・F', f(Zp / 1e3) + '×10³×' + f(Fcol) + '×10⁻⁶', 'Mp' + sfx);
            var Nu = 0.85 * b * D * Fc, Tu = v.nt * Ab * ft, du = D / 2 - a;
            K.v('ベース下コンクリートの圧縮耐力', 'Nu', Nu / 1e3, 'kN', '0.85・B・D・Fc', '0.85×' + f(b) + '×' + f(D) + '×' + f(Fc) + '×10⁻³', 'Nu' + sfx);
            K.v('引張側ボルトの降伏耐力', 'Tu', Tu / 1e3, 'kN', 'nt・Ab・F（軸部）', f(v.nt) + '×' + f(Ab) + '×' + f(ft) + '×10⁻³', 'Tu' + sfx);
            K.v('柱芯〜引張側ボルト', 'dt', du, 'mm', 'D/2 − a', f(D / 2) + '−' + f(a));
            var Mu;
            if (N > Nu) K.stop(lab + '：N > Nu');
            if (N > Nu - Tu) Mu = K.v('終局曲げ耐力 (9.65)', 'Mu', (Nu - N) * du / 1e6, 'kN・m', '(Nu − N)・dt（Nu ≧ N > Nu − Tu）', '(' + f(Nu / 1e3) + '−' + f(N / 1e3) + ')×' + f(du) + '×10⁻³', 'Mu' + sfx);
            else Mu = K.v('終局曲げ耐力 (9.66)', 'Mu', (Tu * du + (N + Tu) * D / 2 * (1 - (N + Tu) / Nu)) / 1e6, 'kN・m', 'Tu・dt + (N+Tu)・D/2・{1 − (N+Tu)/Nu}',
              f(Tu / 1e3) + '×' + f(du) + '×10⁻³+(' + f(N / 1e3) + '+' + f(Tu / 1e3) + ')×' + f(D / 2) + '×10⁻³×{1−(' + f((N + Tu) / 1e3) + ')/' + f(Nu / 1e3) + '}', 'Mu' + sfx);
            var al = v.alAuto === 'する' ? (Fcol >= 300 ? 1.2 : 1.3) : v.alpha;
            var aMp = K.v('α・Mp', 'αMp', al * Mp, 'kN・m', 'α・Mp', f(al) + '×' + f(Mp));
            var gMd = K.v('γ・Md', 'γMd', gam * M / 1e6, 'kN・m', 'γ・Md', f(gam) + '×' + f(M / 1e6));
            var okM = Mu >= aMp || Mu >= gMd;
            K.judge(lab + ' 終局曲げ Mu ≧ α・Mp または Mu ≧ γ・Md', okM, 'Mu=' + f(Mu) + ' / α・Mp=' + f(aMp) + '、γ・Md=' + f(gMd) + ' kN・m', 'uM' + sfx);
            K.out('uMr' + sfx, 'α・Mp / Mu', aMp / Mu, '');
            var Tn = N > Nu - Tu ? 0 : Tu;
            var Qfu = 0.5 * (N + Tn), Qsu = v.n * Ab * ft / Math.sqrt(3);
            K.v('摩擦によるせん断耐力', 'Qfu', Qfu / 1e3, 'kN', '0.5・(N + Tu)', '0.5×(' + f(N / 1e3) + '+' + f(Tn / 1e3) + ')');
            K.v('ボルトのせん断耐力', 'Qsu', Qsu / 1e3, 'kN', 'n・Ab・F/√3', f(v.n) + '×' + f(Ab) + '×' + f(ft) + '/√3×10⁻³');
            var Qu = K.v('終局せん断耐力', 'Qu', Math.max(Qfu, Qsu) / 1e3, 'kN', 'max(Qfu, Qsu)', '', 'Qu' + sfx);
            K.check(lab + ' 終局せん断 γ・Qd/Qu', gam * Q / 1e3, Qu, 'kN', { key: 'uQ' + sfx, sym: 'γQd/Qu' });
            K.note('Qu は簡略式（(9.72)〜(9.75) は未実装）');
          } else {
            var ru = bearing(N, gam * M, D, b, dt, at);
            if (!ru) K.stop('γ倍応力で中立軸が求まらない');
            var scu = K.v('γ・M による最大圧縮応力度', 'σc', ru.sc, 'N/mm2', '表4-8-1（M→γM）', '', 'scu' + sfx);
            K.check(lab + ' 終局 σc/Fc', scu, Fc, 'N/mm2', { key: 'ruc' + sfx });
            var Pb = v.nt * Ae * ft;
            K.v('γ・M によるボルト引張力', 'Tb', ru.T / 1e3, 'kN', '表4-8-1（M→γM）', '', 'Tbu' + sfx);
            K.v('ボルトのねじ部降伏耐力', 'Pb', Pb / 1e3, 'kN', 'nt・Ae・F', f(v.nt) + '×' + f(Ae) + '×' + f(ft) + '×10⁻³');
            K.check(lab + ' 終局 Tb/Pb', ru.T / 1e3, Pb / 1e3, 'kN', { key: 'rut' + sfx });
            var Rq = R; // 許容と同じ抵抗機構
            K.check(lab + ' 終局 γ・Q/R', gam * Q / 1e3, Rq / 1e3, 'kN', { key: 'ruq' + sfx });
          }
        }
      });

      if (t <= 0) K.out('treq', '必要厚さ（最大）', tReq, 'mm');

      // 参考：ボルト降伏時の引張側ベースプレートの曲げ（BP がボルトより先に降伏しないこと）
      if (t > 0) {
        K.h('参考：アンカーボルト降伏時の引張側ベースプレート');
        var Py = Ae * ft;
        var sy = K.v('ボルト1本降伏時の曲げ応力度', 'σb', 6 * Py * g / (2 * g * t * t), 'N/mm2', '(Ae・F)・g / (2g・t²/6) = 3・Ae・F/t²', '3×' + f(Ae) + '×' + f(ft) + '/' + f(t) + '²');
        K.out('bpY', 'ボルト降伏時 σb/F（BP）', sy / v.Fbp, '');
        K.note('σb/F = ' + f(sy / v.Fbp) + '（判定に含めない）');
      }

      if (v.lb > 0) {
        K.h('柱脚の回転剛性（設計施工指針 4.87 式）');
        var dtk = D / 2 - a, dck = hc / 2;
        K.v('柱芯〜引張側ボルト群の図心', 'dt', dtk, 'mm', 'D/2 − a', f(D / 2) + '−' + f(a));
        K.v('柱芯〜圧縮側フランジ外縁', 'dc', dck, 'mm', 'hc/2', f(hc) + '/2');
        K.v('回転剛性', 'KBS', C.steel.E * v.nt * Ab * Math.pow(dtk + dck, 2) / (2 * v.lb) / 1e6, 'kN・m/rad', 'E・nt・Ab・(dt+dc)²/(2・lb)',
          f(C.steel.E) + '×' + f(v.nt) + '×' + f(Ab) + '×' + f(dtk + dck) + '²/(2×' + f(v.lb) + ')×10⁻⁶', 'KBS');
      }
    },
    excel: [
      { id: 'w7d0c0830', label: 'S柱脚の設計.xls（露出柱脚：回転剛性・保有耐力接合）', sheet: '露出柱脚',
        set: function (v) {
          var s = C.steel.get(v.col) || {}, weak = s.kind === 'H' && v.dir === '弱軸';
          var hc = weak ? s.B : s.H, b = s.kind === 'BOX' ? v.D : v.B;
          return { E28: v.D / 10, F28: b / 10, E30: v.Fab, E31: Math.PI * v.d * v.d / 400, E32: v.lb / 10, E33: v.nt, E34: (v.D / 2 - v.a) / 10, E35: hc / 20, E36: 20500,
            E59: v.NL + v.NE[0], E60: C.steel.F(v.colMat, s.tf || s.t), E61: (weak ? s.Zpy : s.Zpx) / 1e3, E63: v.Fc };
        },
        get: [{ key: 'KBS', cell: 'E37', label: '回転剛性 KBS', unit: 'kN・m/rad' },
          { key: 'Mp', cell: 'E62', label: '柱 Mp', unit: 'kN・m' },
          { key: 'Nu', cell: 'E64', label: 'Nu', unit: 'kN' },
          { key: 'Tu', cell: 'E65', label: 'Tu', unit: 'kN' },
          { key: 'Mu', cell: 'E66', label: '終局曲げ耐力 Mu', unit: 'kN・m' }],
        note: 'エクセルの Mu は (9.66) 式のみ。Ab は軸断面積で照合。' },
      { id: 'w9b6ae034', label: 'ベースプレートの設計.xls', sheet: 'ベースプレート',
        set: function (v) {
          var s = C.steel.get(v.col) || {}, weak = s.kind === 'H' && v.dir === '弱軸';
          var hc = weak ? s.B : s.H, b = s.kind === 'BOX' ? v.D : v.B;
          var Ae = v.Ae > 0 ? v.Ae : 0.75 * Math.PI * v.d * v.d / 400;
          return { E24: v.D / 10, F24: b / 10, E25: v.t / 10, E26: v.Fbp, E28: v.Fab, E29: Ae, E30: (v.D / 2 - v.a) / 10, E31: hc / 20, E34: v.NL + v.NE[0] };
        },
        get: [{ key: 'bpY', cell: 'E44', label: '引張側：ボルト降伏時 σb/F' }],
        note: 'エクセルの圧縮側は別の簡略法のため、ボルト降伏時の引張側のみ比較。' }
    ]
  });
})();
