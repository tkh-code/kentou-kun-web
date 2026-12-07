/* RC 共通：鉄筋・コンクリートの材料と許容応力度、長方形断面の許容曲げ（RC規準 2018・2024）
 *   許容応力度  : 6条 表6.1（コンクリート）・表6.2（鉄筋）・表6.3（付着）
 *   ヤング係数比: 表5.1（Fc≦27:15、≦36:13、≦48:11、≦60:9）
 *   許容曲げ    : 13条 解説（平面保持・引張コンクリート無視・複筋）、14条（軸力と曲げ）
 *   許容せん断  : 15条 (15.1)〜(15.6) の α
 */
(function () {
  'use strict';
  // 異形鉄筋 JIS G 3112：公称直径 d(mm)、断面積 a(mm2)、周長 ψ(mm)、最外径 od(mm, JIS 付表)
  var BARS = {
    D10: [9.53, 71.33, 30, 11], D13: [12.7, 126.7, 40, 14], D16: [15.9, 198.6, 50, 18], D19: [19.1, 286.5, 60, 21],
    D22: [22.2, 387.1, 70, 25], D25: [25.4, 506.7, 80, 28], D29: [28.6, 642.4, 90, 33], D32: [31.8, 794.2, 100, 36],
    D35: [34.9, 956.6, 110, 40], D38: [38.1, 1140, 120, 43], D41: [41.3, 1340, 130, 46], D51: [50.8, 2027, 160, 58]
  };
  // 鉄筋の許容応力度（N/mm2、RC規準 表6.2）
  //   lt: 長期 引張・圧縮（D25 以下）、lt29: 長期（D29 以上）、st: 短期 引張・圧縮、
  //   wl: 長期 せん断補強、ws: 短期 せん断補強、wsd: 損傷制御の検討の短期せん断補強（表6.2 注**）
  var STEEL = {
    SD295: { lt: 195, lt29: 195, st: 295, wl: 195, ws: 295 },
    SD345: { lt: 215, lt29: 195, st: 345, wl: 195, ws: 345 },
    SD390: { lt: 215, lt29: 195, st: 390, wl: 195, ws: 390 },
    SD490: { lt: 215, lt29: 195, st: 490, wl: 195, ws: 490, wsd: 390 }
  };
  STEEL.SD295A = STEEL.SD295; STEEL.SD295B = STEEL.SD295;
  // 規格降伏点（N/mm2）
  var FY = { SD295: 295, SD295A: 295, SD295B: 295, SD345: 345, SD390: 390, SD490: 490 };

  var rc = {
    BARS: BARS, STEEL: STEEL, FY: FY, Es: 2.05e5,
    barNames: function () { return Object.keys(BARS); },
    // 'D22' → {name, d, a, psi, od}。丸鋼・不明は null
    bar: function (name) {
      var k = String(name || '').trim().toUpperCase().replace(/^Ｄ/, 'D');
      var b = BARS[k]; return b ? { name: k, d: b[0], a: b[1], psi: b[2], od: b[3] } : null;
    },
    dia: function (name) { var m = /(\d+)/.exec(name || ''); return m ? +m[1] : NaN; },
    steelNames: function () { return ['SD295', 'SD345', 'SD390', 'SD490']; },
    // チャート8 の初期値：D16 以下 SD295、D19 以上 SD345
    autoGrade: function (barName) { return rc.dia(barName) <= 16 ? 'SD295' : 'SD345'; },
    // 主筋の許容引張（圧縮）応力度。term='L'|'S'
    ft: function (grade, barName, term) {
      var s = STEEL[grade]; if (!s) return NaN;
      if (term === 'S') return s.st;
      return rc.dia(barName) >= 29 ? s.lt29 : s.lt;
    },
    // せん断補強筋の許容引張応力度。dmg=true は損傷制御の検討
    wft: function (grade, term, dmg) { var s = STEEL[grade]; return s ? (term === 'S' ? (dmg && s.wsd ? s.wsd : s.ws) : s.wl) : NaN; },
    // コンクリート（普通コンクリート、表6.1）
    fc: function (Fc, term) { return term === 'S' ? 2 * Fc / 3 : Fc / 3; },
    fs: function (Fc, term) { var L = Math.min(Fc / 30, 0.49 + Fc / 100); return term === 'S' ? 1.5 * L : L; },
    // 許容付着応力度（表6.3、異形鉄筋）：上端筋 min(Fc/15, 0.9+2Fc/75)、その他 min(Fc/10, 1.35+Fc/25)。短期は長期の 1.5 倍
    //   かぶり < 1.5db の低減（注3）は呼ぶ側で行う
    fa: function (Fc, top, term) {
      var L = top ? Math.min(Fc / 15, 0.9 + 2 * Fc / 75) : Math.min(Fc / 10, 1.35 + Fc / 25);
      return term === 'S' ? 1.5 * L : L;
    },
    // ヤング係数（N/mm2、表5.1）。gamma=コンクリートの気乾単位体積重量 kN/m3。省略時は表7.1 の値 −1.0（普通コンクリート）
    gammaC: function (Fc) { return (Fc <= 36 ? 24 : Fc <= 48 ? 24.5 : 25) - 1; },
    Ec: function (Fc, gamma) { gamma = gamma || rc.gammaC(Fc); return 3.35e4 * Math.pow(gamma / 24, 2) * Math.pow(Fc / 60, 1 / 3); },
    // ヤング係数比 n（表5.1）
    n: function (Fc) { return Fc <= 27 ? 15 : Fc <= 36 ? 13 : Fc <= 48 ? 11 : 9; },

    /* 長方形断面（複筋）の許容曲げモーメント係数（13条 解説、圧縮鉄筋とコンクリートの重複を許容した簡便式。チャート8 と同じ）
     *   pt=at/(b d)、gam=ac/at、dc1=dc/d、n、ft、fc
     *   xn1 = n pt {√((1+γ)² + 2(1+γ dc1)/(n pt)) − (1+γ)}
     *   C1（鉄筋で決まる）= pt ft /(3(1−xn1)) · G、C2（コンクリートで決まる）= n pt fc /(3 xn1) · G
     *   G = (1−xn1)(3−xn1) + γ(xn1−dc1)(xn1−3 dc1)
     *   Ma = min(C1, C2) b d²
     */
    rectC: function (pt, gam, dc1, n, ft, fc) {
      var A = (1 + gam) * (1 + gam) + 2 * (1 + gam * dc1) / (n * pt);
      var xn1 = n * pt * (Math.sqrt(A) - (1 + gam));
      var G = (1 - xn1) * (3 - xn1) + gam * (xn1 - dc1) * (xn1 - 3 * dc1);
      var C1 = pt * ft / (3 * (1 - xn1)) * G, C2 = n * pt * fc / (3 * xn1) * G;
      return { xn1: xn1, G: G, C1: C1, C2: C2, C: Math.min(C1, C2), by: C1 <= C2 ? '引張鉄筋' : '圧縮縁コンクリート' };
    },
    /* 軸力と曲げを受ける長方形断面の許容曲げ（RC規準 14条 の仮定：平面保持・引張コンクリート無視・鉄筋はヤング係数比 n）
     *   b, D, dt（縁から主筋重心）mm、at（引張側）・ac（圧縮側）mm2、ft（引張）・ftc（圧縮鉄筋）・fc N/mm2、N（圧縮正）N
     *   中立軸 xn を動かし、いずれかの材料が許容応力度に達する応力分布の軸力が N に一致する点を求める。
     *   戻り：{M (N·mm, 図心まわり), xn1 = xn/D, by: 決まった材料}。N が許容圧縮軸力を超えるときは null
     */
    colMa: function (b, D, dt, at, ac, n, ft, ftc, fc, N) {
      var yc = dt, yt = D - dt, h = D / 2;
      function st(xn) {
        var lim = [], c = Math.min(Math.max(xn, 0), D);
        if (xn > 0) lim.push([fc / xn, '圧縮縁コンクリート']);
        if (yt > xn) lim.push([ft / (n * (yt - xn)), '引張鉄筋']);
        if (xn > yc && ac > 0) lim.push([ftc / (n * (xn - yc)), '圧縮鉄筋']);
        if (xn > yt) lim.push([ftc / (n * (xn - yt)), '圧縮鉄筋']);
        if (yc > xn && ac > 0) lim.push([ft / (n * (yc - xn)), '引張鉄筋']);
        var s = Infinity, by = '';
        lim.forEach(function (l) { if (l[0] < s) { s = l[0]; by = l[1]; } });
        var Nc = b * (xn * c - c * c / 2), Mc = b * (xn * h * c - (xn + h) * c * c / 2 + c * c * c / 3);
        var Ns = n * ac * (xn - yc) + n * at * (xn - yt), Ms = n * ac * (xn - yc) * (h - yc) + n * at * (xn - yt) * (h - yt);
        return { N: s * (Nc + Ns), M: s * (Mc + Ms), by: by };
      }
      // xn = D·tan(φ)、φ∈(−π/2, π/2) で N が単調に増える
      var lo = -Math.PI / 2 + 1e-6, hi = Math.PI / 2 - 1e-6;
      if (st(D * Math.tan(hi)).N < N) return null;
      if (st(D * Math.tan(lo)).N > N) return null;
      for (var i = 0; i < 200; i++) {
        var mid = (lo + hi) / 2;
        if (st(D * Math.tan(mid)).N < N) lo = mid; else hi = mid;
      }
      var xn = D * Math.tan((lo + hi) / 2), r = st(xn);
      return { M: Math.abs(r.M), xn1: xn / D, by: r.by };
    },
    // せん断スパン比による割増係数 α = 4/(M/(Q d)+1)、1≦α≦amax（梁 2、柱 1.5）（M:N·mm、Q:N、d:mm）
    alpha: function (M, Q, d, amax) {
      if (!(Math.abs(Q) > 0)) return 1;
      var r = Math.abs(M) / (Math.abs(Q) * d);
      return Math.max(1, Math.min(amax || 2, 4 / (r + 1)));
    },
    // 曲げひび割れモーメント（8条 解説 (解8.19)、Z は鉄筋を考慮した等価断面係数。チャート8 3-3）。寸法 mm、戻り N·mm
    //   pt=at/(b D)、dt1=dt/D、dc1=dc/D
    mcr: function (b, D, Fc, n, pt, gam, dt1, dc1) {
      var g1 = (0.5 + n * pt * (1 - dt1 + dc1 * gam)) / (1 + n * pt * (1 + gam));
      var phi = 12 * (1 / 3 - g1 + g1 * g1) + 12 * n * pt * (Math.pow(1 - g1 - dt1, 2) + Math.pow(g1 - dc1, 2) * gam);
      var I0 = b * D * D * D / 12, Ie = phi * I0, Ze = Ie / ((1 - g1) * D);
      return { g1: g1, phi: phi, Ie: Ie, Ze: Ze, Mcr: 0.56 * Math.sqrt(Fc) * Ze };
    }
  };
  (window.CHART || (window.CHART = {})).rc = rc;
})();
