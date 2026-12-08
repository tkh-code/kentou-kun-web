/* 基礎小梁の設計（床荷重＝下向き／接地圧＝上向き）
 *   荷重項：台形荷重（床・接地圧の 45° 分担）・等分布・中央集中・梁自重の単純梁の C・M0・Q・δ0
 *   設計用曲げ：RC規準（2024）9条 解説図9.3 の略算（等分布荷重を受ける連続小梁）
 *   断面：RC規準 13条（長方形梁の許容曲げ）・15条（15.1）（15.2）、平12建告1459
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var POS = ['左端', '中央', '右端'], LD = ['荷重1', '荷重2', '荷重3'];
  // 解説図9.3 の係数：端部 βL·C・βR·C、中央 M0 − βc·C
  var METH = {
    single: { l: '単スパン（端 0.6C・中央 M0−0.35C）', L: 0.6, R: 0.6, c: 0.35 },
    out2: { l: '2スパンの外スパン（外端 0.6C・内端 1.3C・中央 M0−0.65C）', L: 0.6, R: 1.3, c: 0.65 },
    outN: { l: '多スパンの外スパン（外端 0.6C・内端 1.2C・中央 M0−0.65C）', L: 0.6, R: 1.2, c: 0.65 },
    in1: { l: '外スパンの隣の内スパン（1.2C・C・中央 M0−0.75C）', L: 1.2, R: 1.0, c: 0.75 },
    inn: { l: '内スパン（C・C・中央 M0−0.75C）', L: 1.0, R: 1.0, c: 0.75 },
    env: { l: '端 1.2C・中央 M0−0.35C（包絡）', L: 1.2, R: 1.2, c: 0.35 }
  };

  C.register({
    id: 'f_fsbeam', group: '基礎', no: '基-1', title: '基礎小梁の設計',
    ref: 'RC規準（2024）9条 解説図9.3・13条・15条、平12建告1459',
    figure: function (v, K) {
      var G = CHART.fig, out = [], up = v.dir === 'up', L = +v.L > 0 ? +v.L : undefined, i, parts = [];
      for (i = 0; i < 3; i++) if (v.wq && v.wq[i] && v.nq && v.nq[i]) parts.push(v.wq[i] + 'kN/m2×a' + ((v.aq || [])[i] || '?') + 'm');
      var lab = (up ? '接地圧（上向き）' : '床荷重') + ' ' + (parts.join(' + ') || 'w'), mk = ['左端', '中央', '右端'];
      if (!up) out.push(G.beam({ sup: 'fixed', L: L, w: lab, marks: mk, title: '基礎小梁（荷重と支持）' }));
      else {
        var x1 = 40, x2 = 340, y = 40, s = '', xs;
        s += G.R(x1, y - 3, x2 - x1, 6, { fill: '#e9edf1' });
        s += G.L(x1, y - 22, x1, y + 22, { w: 2 }) + G.L(x2, y - 22, x2, y + 22, { w: 2 });
        for (i = 0; i <= 10; i++) { xs = x1 + (x2 - x1) * i / 10; s += G.L(xs, y + 34, xs, y + 6, { w: 1 }) + G.P('M' + (xs - 3.5) + ' ' + (y + 12) + 'L' + xs + ' ' + (y + 5) + 'L' + (xs + 3.5) + ' ' + (y + 12) + 'Z', { fill: '#1f2a33', w: 0.6 }); }
        s += G.L(x1, y + 34, x2, y + 34, { w: 1 }) + G.T((x1 + x2) / 2, y + 48, lab, { size: 10.5 });
        mk.forEach(function (m, j) { s += G.T(x1 + (x2 - x1) * j / 2, y - 28, m, { size: 10, c: '#5d6b77' }); });
        if (L) s += G.dimH(x1, x2, y + 70, "l' = " + L + ' m');
        out.push({ title: '基礎小梁（接地圧を上向きに受ける）', svg: G.svg(380, y + 80, s) });
      }
      var cov = Math.max(10, (+v.dtT || 60) - (rc.dia(String(v.barM || '')) || 22) / 2);
      var sec = G.rcSec({ b: +v.b, D: +v.D, top: (v.nT || [])[0] || 0, bot: (v.nB || [])[0] || 0, dia: v.barM, cover: cov, st: (v.nS || 0) + '-' + v.barS + '@' + v.xS, title: '梁断面（左端）' });
      sec.svg = sec.svg.replace(/(<text x="[\d.]+" y=")([\d.]+)("[^>]*>B = )/, function (m, a1, y, c) { return a1 + (y - 6) + c; });
      out.push(sec);
      return out;
    },
    inputs: [
      { h: '形状' },
      { key: 'L', label: 'スパン（内法）', sym: "l'", unit: 'm', def: 5.725 },
      { key: 'b', label: '梁幅', sym: 'b', unit: 'mm', def: 300 },
      { key: 'D', label: '梁せい', sym: 'D', unit: 'mm', def: 2600 },
      { key: 'dtT', label: '上端筋の dt', unit: 'mm', def: 100 },
      { key: 'dtB', label: '下端筋の dt', unit: 'mm', def: 100 },
      { h: '荷重' },
      { key: 'dir', label: '荷重条件', type: 'sel', def: 'down', options: [{ v: 'down', l: '床荷重（下向き）' }, { v: 'up', l: '接地圧（上向き）' }] },
      { key: 'wq', label: '床荷重・接地圧', sym: 'w', unit: 'kN/m2', def: [25.18, 8.6, 0], cols: LD },
      { key: 'aq', label: '負担幅（台形の高さ）', sym: 'a', unit: 'm', def: [1.5, 2.5, 0], cols: LD, note: 'a ≧ l\'/2 は三角形' },
      { key: 'nq', label: '倍率（両側は 2）', sym: 'μ', def: [1, 1, 1], cols: LD },
      { key: 'w0', label: '等分布荷重（荷重条件と同じ向き）', sym: 'w0', unit: 'kN/m', def: 0 },
      { key: 'P', label: '中央集中荷重（荷重条件と同じ向き）', sym: 'P', unit: 'kN', def: 0 },
      { key: 'self', label: '梁自重（下向き）', type: 'sel', def: '1', options: [{ v: '1', l: '考慮する（γ·b·D）' }, { v: '0', l: '考慮しない' }] },
      { key: 'gam', label: '鉄筋コンクリートの単位重量', sym: 'γ', unit: 'kN/m3', def: 24 },
      { h: '設計用応力' },
      { key: 'meth', label: '略算の種別（解説図9.3）', type: 'sel', def: 'single', options: Object.keys(METH).map(function (k) { return { v: k, l: METH[k].l }; }) },
      { key: 'term', label: '荷重種別', type: 'sel', def: 'L', options: [{ v: 'L', l: '長期' }, { v: 'S', l: '短期' }] },
      { key: 'shear', label: '許容せん断力', type: 'sel', def: '151', options: [{ v: '151', l: 'α·fs·b·j（15.1）' }, { v: '152', l: 'b·j{α·fs + 0.5·wft(pw−0.002)}（15.2）' }] },
      { key: 'kd', label: '変形増大係数', def: 8, note: '平12建告1459' },
      { h: '材料・配筋' },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'nT', label: '上端筋 本数', unit: '本', def: [4, 4, 4], cols: POS },
      { key: 'nB', label: '下端筋 本数', unit: '本', def: [4, 4, 4], cols: POS },
      { key: 'barM', label: '主筋 径', type: 'bar', def: 'D22' },
      { key: 'gM', label: '主筋 材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: 'D16 以下 SD295・D19 以上 SD345' }, 'SD295', 'SD345', 'SD390'] },
      { key: 'nS', label: 'あばら筋 本数', unit: '本', def: 2 },
      { key: 'barS', label: 'あばら筋 径', type: 'bar', def: 'D13' },
      { key: 'xS', label: 'あばら筋 間隔', unit: 'mm', def: 200 },
      { key: 'gS', label: 'あばら筋 材料', type: 'sel', def: 'SD295', options: ['SD295', 'SD345', 'SD390'] }
    ],
    calc: function (v, K) {
      var L = v.L, b = v.b, D = v.D, mt = METH[v.meth];
      if (!mt) K.stop('略算の種別が不明');
      if (!(L > 0 && b > 0 && D > 0)) K.stop('スパン・b・D を入力');
      if (!(v.dtT > 0 && v.dtB > 0 && v.dtT + v.dtB < D)) K.stop('dt を確認');
      var bM = rc.bar(v.barM), bS = rc.bar(v.barS);
      if (!bM || !bS) K.stop('鉄筋径は D10〜D51');
      var up = v.dir === 'up', sg = up ? -1 : 1; // 下向き正
      var Fc = v.Fc, T = v.term;
      var E = rc.Ec(Fc), EI = E * 1e3 * (b / 1000) * Math.pow(D / 1000, 3) / 12; // kN·m2
      var Ctot = 0, M0 = 0, Q0 = 0, d0 = 0;
      function add(c, m, q, dl) { Ctot += c; M0 += m; Q0 += q; d0 += dl; }

      K.h('荷重項（単純梁、下向き正）');
      for (var i = 0; i < 3; i++) {
        var w = v.wq[i], a = v.aq[i], mu = v.nq[i];
        if (!w || !mu) continue;
        if (!(a > 0)) K.stop(LD[i] + '：負担幅を入力');
        var a1 = Math.min(a, L / 2);
        var W = K.v(LD[i] + ' 線荷重の最大値', 'W', sg * mu * w * a1, 'kN/m', (up ? '−' : '') + 'μ·w·min(a, l\'/2)', (up ? '−' : '') + f(mu) + '×' + f(w) + '×' + f(a1));
        var c = W * (L * L * L - 2 * a1 * a1 * L + a1 * a1 * a1) / (12 * L), m = W * (3 * L * L - 4 * a1 * a1) / 24, q = W * (L - a1) / 2;
        add(c, m, q, W * Math.pow(5 * L * L - 4 * a1 * a1, 2) / (1920 * EI));
        K.v(LD[i] + ' 固定端モーメント', 'C', c, 'kN·m', 'W(l³ − 2a²l + a³)/(12l)', f(W) + '×(' + f(L) + '³−2×' + f(a1) + '²×' + f(L) + '+' + f(a1) + '³)/(12×' + f(L) + ')');
        K.v(LD[i] + ' 中央モーメント', 'M0', m, 'kN·m', 'W(3l² − 4a²)/24', f(W) + '×(3×' + f(L) + '²−4×' + f(a1) + '²)/24');
        K.v(LD[i] + ' せん断力', 'Q0', q, 'kN', 'W(l − a)/2', f(W) + '×(' + f(L) + '−' + f(a1) + ')/2');
      }
      if (v.w0) {
        var w0 = sg * v.w0;
        add(w0 * L * L / 12, w0 * L * L / 8, w0 * L / 2, 5 * w0 * Math.pow(L, 4) / (384 * EI));
        K.v('等分布荷重 C・M0・Q0', 'w0', w0, 'kN/m', 'C = w0·l²/12、M0 = w0·l²/8、Q0 = w0·l/2', 'C=' + f(w0 * L * L / 12) + '、M0=' + f(w0 * L * L / 8) + '、Q0=' + f(w0 * L / 2));
      }
      if (v.P) {
        var P = sg * v.P;
        add(P * L / 8, P * L / 4, P / 2, P * L * L * L / (48 * EI));
        K.v('中央集中荷重 C・M0・Q0', 'P', P, 'kN', 'C = P·l/8、M0 = P·l/4、Q0 = P/2', 'C=' + f(P * L / 8) + '、M0=' + f(P * L / 4) + '、Q0=' + f(P / 2));
      }
      if (v.self === '1') {
        var ws = K.v('梁自重', 'ws', v.gam * b * D / 1e6, 'kN/m', 'γ·b·D', f(v.gam) + '×' + f(b / 1000) + '×' + f(D / 1000));
        add(ws * L * L / 12, ws * L * L / 8, ws * L / 2, 5 * ws * Math.pow(L, 4) / (384 * EI));
        K.v('梁自重 C・M0・Q0', '', ws * L * L / 12, 'kN·m', 'C = ws·l²/12、M0 = ws·l²/8、Q0 = ws·l/2', 'M0=' + f(ws * L * L / 8) + '、Q0=' + f(ws * L / 2));
      }
      if (Ctot === 0 && Q0 === 0) K.stop('荷重を入力');
      var Cs = K.v('固定端モーメント 合計', 'C', Ctot, 'kN·m', 'ΣC', '', 'C');
      var M0s = K.v('単純梁の中央モーメント 合計', 'M0', M0, 'kN·m', 'ΣM0', '', 'M0');
      K.v('単純梁のせん断力 合計', 'Q0', Q0, 'kN', 'ΣQ0', '', 'Q0');
      if (up && Cs > 0) K.warn('接地圧より自重が大きい（正味は下向き）');
      if (!up && Cs < 0) K.warn('正味の荷重が上向き');

      K.h('設計用応力（RC規準 9条 解説図9.3、下端引張り正）');
      K.txt('略算の種別', mt.l);
      var ML = K.v('左端の曲げ', 'ML', -mt.L * Cs, 'kN·m', '−' + f(mt.L) + '·C', '−' + f(mt.L) + '×' + f(Cs), 'ML');
      var MR = K.v('右端の曲げ', 'MR', -mt.R * Cs, 'kN·m', '−' + f(mt.R) + '·C', '−' + f(mt.R) + '×' + f(Cs), 'MR');
      var MC = K.v('中央の曲げ', 'MC', M0s - mt.c * Cs, 'kN·m', 'M0 − ' + f(mt.c) + '·C', f(M0s) + '−' + f(mt.c) + '×' + f(Cs), 'MC');
      var QL = K.v('左端のせん断力', 'QL', Math.abs(Q0 + (MR - ML) / L), 'kN', '|Q0 + (MR − ML)/l\'|', '|' + f(Q0) + '+(' + f(MR) + '−(' + f(ML) + '))/' + f(L) + '|', 'QL');
      var QR = K.v('右端のせん断力', 'QR', Math.abs(-Q0 + (MR - ML) / L), 'kN', '|−Q0 + (MR − ML)/l\'|', '', 'QR');
      K.note('解説図9.3 の適用：隣接スパン比 1.2 以下、積載荷重 ≦ 固定荷重の 2 倍');

      K.h('断面算定（RC規準 13条）');
      var gM = v.gM === 'auto' ? rc.autoGrade(bM.name) : v.gM;
      var ft = rc.ft(gM, bM.name, T), fc = rc.fc(Fc, T), n = rc.n(Fc);
      K.v('許容引張応力度（' + gM + '）', 'ft', ft, 'N/mm2', '表6.2');
      K.v('許容圧縮応力度', 'fc', fc, 'N/mm2', T === 'S' ? '2Fc/3' : 'Fc/3');
      K.v('ヤング係数比', 'n', n, '', '表5.1');
      var Ms = [ML, MC, MR], dEnd = [];
      Ms.forEach(function (M, i) {
        var nm = POS[i];
        if (Math.abs(M) < 1e-9) { dEnd.push(D - v.dtT); return; }
        var bot = M > 0; // 下端引張り
        var nt = bot ? v.nB[i] : v.nT[i], nc = bot ? v.nT[i] : v.nB[i];
        var dt = bot ? v.dtB : v.dtT, dc = bot ? v.dtT : v.dtB;
        var at = nt * bM.a, ac = nc * bM.a, d = D - dt, j = 7 / 8 * d;
        dEnd.push(d);
        var side = bot ? '下端' : '上端';
        if (!(at > 0)) { K.judge(nm + '（' + side + '引張り）', false, '引張鉄筋がない'); return; }
        var pt = at / (b * d), gm = Math.min(ac / at, 1);
        var r = rc.rectC(pt, gm, dc / d, n, ft, fc);
        var Ma = K.v(nm + '（' + side + '引張り ' + nt + '-' + bM.name + '）許容曲げ', 'Ma', r.C * b * d * d / 1e6, 'kN·m', 'C·b·d²、C = min(C1, C2)',
          'pt=' + f(pt * 100) + '%、γ=' + f(gm) + '、dc1=' + f(dc / d) + '、C=' + f(r.C) + '（' + r.by + '）→ ' + f(r.C) + '×' + f(b) + '×' + f(d) + '²/10⁶', 'Ma' + i);
        K.check(nm + ' 曲げ', Math.abs(M), Ma, 'kN·m', { key: 'rM' + i, sym: 'M/Ma' });
        if (T === 'L') {
          var areq = Math.abs(M) * 1e6 / (ft * j), amin = Math.min(0.004 * b * d, 4 / 3 * areq);
          K.judge(nm + ' 最小鉄筋量（13条）', at >= amin - 1e-9, 'at=' + f(at) + ' ≧ min(0.004bd, 4/3·M/(ft·j))=' + f(amin) + ' mm2');
        }
      });

      K.h('せん断（RC規準 15条）');
      var fs = rc.fs(Fc, T), wft = rc.wft(v.gS, T, T === 'S');
      K.v('許容せん断応力度', 'fs', fs, 'N/mm2', (T === 'S' ? '1.5×' : '') + 'min(Fc/30, 0.49+Fc/100)');
      var pw = K.v('あばら筋比', 'pw', v.nS * bS.a / (b * v.xS) * 100, '%', 'aw/(b·x)', f(v.nS) + '×' + f(bS.a) + '/(' + f(b) + '×' + f(v.xS) + ')×100', 'pw') / 100;
      K.judge('pw ≧ 0.2%（15条）', pw >= 0.002 - 1e-9, f(pw * 100) + '%');
      [[0, ML, QL], [2, MR, QR]].forEach(function (e) {
        var i = e[0], M = e[1], Q = e[2], nm = POS[i];
        var d = Math.abs(M) > 1e-9 ? dEnd[i] : D - Math.max(v.dtT, v.dtB), j = 7 / 8 * d;
        var al = K.v(nm + ' 割増係数', 'α', rc.alpha(M * 1e6, Q * 1e3, d, 2), '', '4/(M/(Q·d)+1)、1≦α≦2（15.1）', '4/(' + f(Math.abs(M)) + '/(' + f(Q) + '×' + f(d / 1000) + ')+1)');
        var QA;
        if (v.shear === '151') QA = K.v(nm + ' 許容せん断力', 'QA', al * fs * b * j / 1e3, 'kN', 'α·fs·b·j（15.1）', f(al) + '×' + f(fs) + '×' + f(b) + '×' + f(j) + '/10³', 'QA' + i);
        else {
          var pwc = Math.min(pw, T === 'S' ? 0.012 : 0.006);
          QA = K.v(nm + ' 許容せん断力', 'QA', b * j * ((T === 'S' ? 2 / 3 : 1) * al * fs + 0.5 * wft * Math.max(0, pwc - 0.002)) / 1e3, 'kN',
            T === 'S' ? 'b·j{2/3·α·fs + 0.5·wft(pw−0.002)}（15.3）' : 'b·j{α·fs + 0.5·wft(pw−0.002)}（15.2）', '', 'QA' + i);
        }
        K.check(nm + ' せん断', Q, QA, 'kN', { key: 'rQ' + i, sym: 'Q/QA' });
      });

      K.h('たわみ（平12建告1459）');
      if (D / (L * 1000) > 1 / 10) K.judge('D/l\' > 1/10（たわみの確認不要）', true, 'D=' + f(D) + ' ＞ l\'/10=' + f(L * 100));
      else if (up) K.note('接地圧（上向き）はたわみを確認しない');
      else {
        K.v('ヤング係数', 'E', E, 'N/mm2', '表5.1');
        var d2 = (ML + MR) * L * L / (16 * EI);
        var dl = K.v('中央のたわみ', 'δ', v.kd * (d0 + d2) * 1000, 'mm', 'κ(δ0 + (ML+MR)l²/(16EI))', f(v.kd) + '×(' + f(d0 * 1000) + '+' + f(d2 * 1000) + ')', 'delta');
        K.check('たわみ δ/l\' ≦ 1/250', dl / (L * 1000), 1 / 250, '', { key: 'rd', sym: '(δ/l)/(1/250)' });
      }
    },
    excel: [mkXl('w296c9342', '基礎小梁の設計.xls', 10, 1), mkXl('wdb45d824', '基礎小梁の設計(接地応力).xls', 11, -1)]
  });

  // r0：'小梁' シートの 1 行目（上端の行）、s：エクセルの荷重の向き（1 = 下向き正、−1 = 上向き正）
  function mkXl(id, label, r0, s) {
    var MS = { single: 'RC規準（単スパン）', out2: 'RC規準（多スパン）', outN: 'RC規準（多スパン）', in1: 'RC規準（多スパン）', inn: 'RC規準（多スパン）', env: 'RC規準（端：多ｽﾊﾟﾝ・中：単ｽﾊﾟﾝ）' };
    return {
      id: id, label: label, sheet: '算定表',
      set: function (v) {
        var sg = (v.dir === 'up' ? -1 : 1) * s, r1 = r0 + 1, o = {};
        o["'CM0Q'!F4"] = v.L; o["'CM0Q'!F11"] = v.Fc;
        o["'小梁'!C" + r0] = v.b / 10; o["'小梁'!C" + r1] = v.D / 10;
        o["'小梁'!E" + r0] = v.nT[0]; o["'小梁'!G" + r0] = v.nT[1]; o["'小梁'!I" + r0] = v.nT[2]; o["'小梁'!F" + r0] = v.barM;
        o["'小梁'!E" + r1] = v.nB[0]; o["'小梁'!G" + r1] = v.nB[1]; o["'小梁'!I" + r1] = v.nB[2];
        o["'小梁'!K" + r0] = v.nS; o["'小梁'!L" + r0] = v.barS; o["'小梁'!K" + r1] = v.xS;
        [16, 36, 56].forEach(function (r, i) {
          var on = v.wq[i] && v.nq[i];
          if (!on && i === 2 && v.w0) { // 3 つ目の枠に等分布荷重
            o["'CM0Q'!F56"] = 6; o["'CM0Q'!H57"] = v.w0; o["'CM0Q'!J57"] = v.w0; o["'CM0Q'!F59"] = sg; o["'CM0Q'!F60"] = 1; return;
          }
          o["'CM0Q'!F" + r] = on ? 15 : 999;
          o["'CM0Q'!H" + (r + 1)] = on ? v.wq[i] : 0; o["'CM0Q'!J" + (r + 1)] = on ? v.wq[i] : 0;
          o["'CM0Q'!F" + (r + 3)] = on ? sg * v.nq[i] : 1; o["'CM0Q'!F" + (r + 4)] = on ? v.aq[i] : 0;
        });
        o["'CM0Q'!F79"] = v.self === '1' ? s : 0;
        o.F39 = MS[v.meth];
        ['F', 'H', 'J'].forEach(function (c) { o[c + '10'] = v.dtT / 10; o[c + '13'] = v.dtB / 10; });
        return o;
      },
      get: [
        { key: 'ML', cell: 'F43', label: '左端 ML', unit: 'kN·m' },
        { key: 'MC', cell: 'H43', label: '中央 ML', unit: 'kN·m' },
        { key: 'Ma0', cell: 'F53', label: '左端 MAL', unit: 'kN·m' },
        { key: 'Ma1', cell: 'H53', label: '中央 MAL', unit: 'kN·m' },
        { key: 'QA0', cell: 'F56', label: '左端 QAL', unit: 'kN' },
        { key: 'rQ0', cell: 'F57', label: '左端 QL/QAL' }
      ],
      note: s > 0 ? '荷重条件「床荷重」で比べる。pt=at/(b·D)・n・fs が違う（照合メモ）' : '荷重条件「接地圧」で比べる。pt=at/(b·D)・n・fs が違う（照合メモ）'
    };
  }
})();
