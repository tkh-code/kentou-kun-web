/* RC終局強度（梁・柱の曲げ終局強度とせん断終局強度、2020 年版 建築物の構造関係技術基準解説書 付録1-3）
 *   梁の曲げ：Mu = 0.9·at·σy·d
 *   柱の曲げ：Mu = 0.8·at·σy·D + 0.5·N·D(1 − N/(b·D·Fc))（0 ≦ N ≦ 0.4bDFc）ほか
 *   せん断：荒川 min 式（0.053）・mean 式（0.068）
 *   せん断余裕度：Qsu / QMu、QMu = ΣMu/L' (+ Q0)
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var BEAM = '梁', COL = '柱';
  var isB = function (v) { return v.kind === BEAM; }, isC = function (v) { return v.kind === COL; };
  var ENDS = ['左端', '右端'], CE = ['柱頭', '柱脚'];
  var GR = [{ v: 'auto', l: '径で自動（D16以下 SD295・D19以上 SD345）' }, 'SD295', 'SD345', 'SD390', 'SD490'];

  C.register({
    id: 'rc_ult', group: 'RC', no: '3-21', title: 'RC終局強度',
    ref: '建築物の構造関係技術基準解説書（2020）付録1-3（梁・柱の曲げ終局強度、荒川式によるせん断終局強度）',
    figure: function (v, K) {
      var G = CHART.fig, out = [], b = +v.b || 0, D = +v.D || 0, bn = String(v.barM || ''), L0 = +v.L0 > 0 ? +v.L0 : null;
      var cov = Math.max(10, (+v.dt || 50) - (rc.dia(bn) || 20) / 2), st = (v.nw || 0) + '-' + v.barW + '@' + v.sw;
      if (isB(v)) {
        out.push(G.rcSec({ b: b, D: D, top: (v.nTop || [])[0] || 0, bot: (v.nBot || [])[0] || 0, dia: bn, cover: cov, st: st, title: '梁断面（左端）' }));
        out.push(G.beam({ sup: 'fixed', L: L0 == null ? undefined : L0, marks: ['左端 Mu', '右端 Mu'], title: '梁（両端で曲げ終局、QMu = ΣMu/内法長さ）' }));
      } else {
        var nt0 = Math.max(2, (v.nt || [])[0] || 2), nx = nt0, ny = Math.max(2, Math.round(((+v.ntot || 8) + 4 - 2 * nx) / 2));
        out.push(G.rcColSec({ b: b, D: D, dia: bn, cover: cov, nx: nx, ny: ny, main: '全 ' + v.ntot + '-' + bn, hoop: st, title: '柱断面（配置は略図）' }));
        out.push(G.column({ N: 'N = ' + CHART.fmt((v.N || [])[0] || 0) + ' kN', top: 'fix', H: L0 == null ? undefined : L0, M: 'Mu', title: '柱（柱頭・柱脚で曲げ終局）' }));
      }
      return out;
    },
    inputs: [
      { key: 'kind', label: '部材', type: 'sel', def: BEAM, options: [BEAM, COL] },
      { h: '断面・材料' },
      { key: 'b', label: '幅', sym: 'b', unit: 'mm', def: 250 },
      { key: 'D', label: 'せい（加力方向）', sym: 'D', unit: 'mm', def: 1000 },
      { key: 'dt', label: '引張鉄筋重心までの距離', sym: 'dt', unit: 'mm', def: 100 },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { h: '主筋' },
      { key: 'nTop', label: '上端筋 本数', unit: '本', def: [2, 2], cols: ENDS, show: isB },
      { key: 'nBot', label: '下端筋 本数', unit: '本', def: [2, 2], cols: ENDS, show: isB },
      { key: 'nt', label: '引張側 本数', unit: '本', def: [3, 3], cols: CE, show: isC },
      { key: 'ntot', label: '全本数', unit: '本', def: 8, show: isC },
      { key: 'barM', label: '径', type: 'bar', def: 'D19' },
      { key: 'gM', label: '材料', type: 'sel', def: 'auto', options: GR },
      { key: 'ky', label: 'σy（規格降伏点に対する倍率）', def: 1.1 },
      { h: 'せん断補強筋' },
      { key: 'nw', label: '本数（1 組）', unit: '本', def: 2 },
      { key: 'barW', label: '径', type: 'bar', def: 'D10' },
      { key: 'sw', label: '間隔', unit: 'mm', def: 100 },
      { key: 'gW', label: '材料', type: 'sel', def: 'SD295', options: ['SD295', 'SD345', 'SD390', 'SD490'] },
      { h: '応力・せん断' },
      { key: 'N', label: '軸力（圧縮を正）', unit: 'kN', def: [1570, 1570], cols: CE, show: isC },
      { key: 'form', label: 'せん断終局強度式', type: 'sel', def: 'min', options: [{ v: 'min', l: '荒川 min 式（0.053）' }, { v: 'mean', l: '荒川 mean 式（0.068）' }] },
      { key: 'mqd', label: 'シアスパン比', sym: 'M/(Qd)', def: 1.0, note: '1〜3 の範囲で用いる' },
      { key: 'L0', label: '内法長さ（0 は余裕度を出さない）', sym: "L'", unit: 'm', def: 5.0 },
      { key: 'Q0', label: '長期荷重によるせん断力', sym: 'Q0', unit: 'kN', def: 0, show: isB }
    ],
    calc: function (v, K) {
      var b = v.b, D = v.D, dt = v.dt, Fc = v.Fc, beam = isB(v);
      if (!(b > 0 && D > 0 && dt > 0 && dt < D / 2)) K.stop('b・D・dt を入力');
      var bM = rc.bar(v.barM), bW = rc.bar(v.barW);
      if (!bM || !bW) K.stop('鉄筋径は D10〜D51');
      var gM = v.gM === 'auto' ? rc.autoGrade(bM.name) : v.gM;
      if (!rc.FY[gM] || !rc.FY[v.gW]) K.stop('鉄筋材料が未対応');
      if (v.ky < 1 || v.ky > 1.1 + 1e-9) K.stop('σy の倍率は 1.0〜1.1');

      K.h('材料・断面');
      var d = K.v('有効せい', 'd', D - dt, 'mm', 'D − dt', f(D) + '−' + f(dt)), j = 7 / 8 * d;
      K.v('応力中心距離', 'j', j, 'mm', '7/8·d', '7/8×' + f(d));
      var sy = K.v('主筋の降伏強度（' + gM + '）', 'σy', v.ky * rc.FY[gM], 'N/mm2', '倍率×規格降伏点', f(v.ky) + '×' + rc.FY[gM]);
      var swy = K.v('せん断補強筋の降伏強度（' + v.gW + '）', 'σwy', rc.FY[v.gW], 'N/mm2', '規格降伏点', '');
      var pw = K.v('せん断補強筋比', 'pw', v.nw * bW.a / (b * v.sw), '', 'aw/(b·s)', f(v.nw * bW.a) + '/(' + f(b) + '×' + f(v.sw) + ')', 'pw');
      if (pw > 0.012) K.note('pw > 1.2% は 1.2% として計算');
      var pwu = Math.min(pw, 0.012);
      var mqd = Math.max(1, Math.min(3, v.mqd));
      if (mqd !== v.mqd) K.note('M/(Qd) = ' + f(v.mqd) + ' → ' + f(mqd) + '（1〜3）');
      var a1 = bM.a, ku = v.form === 'mean' ? 0.068 : 0.053;

      var Mu = [], pts = [];
      if (beam) {
        K.h('曲げ終局強度　Mu = 0.9·at·σy·d');
        [0, 1].forEach(function (i) {
          [['上端', v.nTop[i], '上'], ['下端', v.nBot[i], '下']].forEach(function (x) {
            var at = x[1] * a1;
            var m = K.v(ENDS[i] + ' ' + x[0] + '引張（' + x[1] + '-' + bM.name + '）', 'Mu', 0.9 * at * sy * d / 1e6, 'kN·m', '0.9·at·σy·d',
              '0.9×' + f(at) + '×' + f(sy) + '×' + f(d) + '/1e6', 'Mu' + x[2] + i);
            pts.push(at / (b * d));
            x.push(m);
          });
        });
        Mu = [0.9 * v.nTop[0] * a1 * sy * d / 1e6, 0.9 * v.nBot[0] * a1 * sy * d / 1e6, 0.9 * v.nTop[1] * a1 * sy * d / 1e6, 0.9 * v.nBot[1] * a1 * sy * d / 1e6];
      } else {
        K.h('曲げ終局強度（柱）');
        var ag = v.ntot * a1;
        var Nmax = K.v('中心圧縮耐力', 'Nmax', (b * D * Fc + ag * sy) / 1e3, 'kN', 'b·D·Fc + ag·σy', '(' + f(b) + '×' + f(D) + '×' + f(Fc) + '+' + f(ag) + '×' + f(sy) + ')/1000');
        var Nmin = -ag * sy / 1e3, Nb = 0.4 * b * D * Fc / 1e3;
        K.v('0.4·b·D·Fc', 'Nb', Nb, 'kN', '', '0.4×' + f(b) + '×' + f(D) + '×' + f(Fc) + '/1000');
        [0, 1].forEach(function (i) {
          var at = v.nt[i] * a1, N = v.N[i], N1 = N * 1e3, m, ex, sub;
          pts.push(at / (b * d));
          var A = 0.8 * at * sy * D;
          if (N > Nmax || N < Nmin) K.stop(CE[i] + ' の N が Nmin〜Nmax の範囲外');
          if (N > Nb) {
            m = (A + 0.12 * b * D * D * Fc) * (Nmax - N) / (Nmax - Nb); ex = '(0.8·at·σy·D + 0.12·b·D²·Fc)(Nmax − N)/(Nmax − 0.4bDFc)';
            sub = '(' + f(A / 1e6) + '+' + f(0.12 * b * D * D * Fc / 1e6) + ')×(' + f(Nmax) + '−' + f(N) + ')/(' + f(Nmax) + '−' + f(Nb) + ')';
          } else if (N >= 0) {
            m = (A + 0.5 * N1 * D * (1 - N1 / (b * D * Fc))) / 1e6; ex = '0.8·at·σy·D + 0.5·N·D(1 − N/(b·D·Fc))';
            sub = '0.8×' + f(at) + '×' + f(sy) + '×' + f(D) + '/1e6+0.5×' + f(N) + '×' + f(D / 1000) + '×(1−' + f(N1) + '/(' + f(b) + '×' + f(D) + '×' + f(Fc) + '))';
          } else {
            m = (A + 0.4 * N1 * D) / 1e6; ex = '0.8·at·σy·D + 0.4·N·D';
            sub = '0.8×' + f(at) + '×' + f(sy) + '×' + f(D) + '/1e6+0.4×' + f(N) + '×' + f(D / 1000);
          }
          Mu.push(K.v(CE[i] + '（at = ' + v.nt[i] + '-' + bM.name + '、N = ' + f(N) + ' kN）', 'Mu', Math.max(0, m), 'kN·m', ex, sub, 'Mu' + i));
        });
      }

      K.h('せん断終局強度（荒川 ' + v.form + ' 式）');
      var pt = Math.max.apply(null, pts);
      K.v('引張鉄筋比（大きい方）', 'pt', pt * 100, '%', 'at/(b·d)', '', 'pt');
      var t1 = K.v('第1項', '', ku * Math.pow(pt * 100, 0.23) * (Fc + 18) / (mqd + 0.12), 'N/mm2', f(ku) + '·pt^0.23·(Fc+18)/(M/(Qd)+0.12)',
        f(ku) + '×' + f(pt * 100) + '^0.23×(' + f(Fc) + '+18)/(' + f(mqd) + '+0.12)', 't1');
      var t2 = K.v('第2項', '', 0.85 * Math.sqrt(pwu * swy), 'N/mm2', '0.85·√(pw·σwy)', '0.85×√(' + f(pwu) + '×' + f(swy) + ')', 't2');
      var Qsu = [];
      if (beam) {
        Qsu = [K.v('せん断終局強度', 'Qsu', (t1 + t2) * b * j / 1e3, 'kN', '(第1項 + 第2項)·b·j', '(' + f(t1) + '+' + f(t2) + ')×' + f(b) + '×' + f(j) + '/1000', 'Qsu')];
      } else {
        [0, 1].forEach(function (i) {
          var s0 = Math.min(8, Math.max(0, v.N[i] * 1e3 / (b * D)));
          var t3 = K.v(CE[i] + ' 第3項', '0.1σ0', 0.1 * s0, 'N/mm2', '0.1·N/(b·D)、0 ≦ σ0 ≦ 8', '0.1×' + f(s0), 't3_' + i);
          Qsu.push(K.v(CE[i] + ' せん断終局強度', 'Qsu', (t1 + t2 + t3) * b * j / 1e3, 'kN', '(第1項 + 第2項 + 第3項)·b·j', '(' + f(t1) + '+' + f(t2) + '+' + f(t3) + ')×' + f(b) + '×' + f(j) + '/1000', 'Qsu' + i));
        });
      }

      if (v.L0 > 0) {
        K.h('せん断余裕度');
        var QMu;
        if (beam) {
          var m1 = Mu[0] + Mu[3], m2 = Mu[1] + Mu[2], sM = Math.max(m1, m2);
          QMu = K.v('曲げ終局時せん断力', 'QMu', sM / v.L0 + v.Q0, 'kN', 'max(Mu左上+Mu右下, Mu左下+Mu右上)/L\' + Q0', f(sM) + '/' + f(v.L0) + '+' + f(v.Q0), 'QMu');
        } else {
          QMu = K.v('曲げ終局時せん断力', 'QMu', (Mu[0] + Mu[1]) / v.L0, 'kN', '(Mu柱頭 + Mu柱脚)/h\'', '(' + f(Mu[0]) + '+' + f(Mu[1]) + ')/' + f(v.L0), 'QMu');
        }
        var Qs = Math.min.apply(null, Qsu);
        K.v('せん断余裕度', 'Qsu/QMu', Qs / QMu, '', '', f(Qs) + '/' + f(QMu), 'ratio');
        K.check('曲げ降伏先行（Qsu ≧ QMu）', QMu, Qs, 'kN', { key: 'rQ', sym: 'QMu/Qsu' });
      }
    },
    excel: [{
      id: 'w7747e6b0', label: 'RC終局強度.xls（梁算定表 G1／柱算定表 X 方向）', sheet: '梁算定表',
      set: function (v) {
        var fm = v.form === 'mean' ? '荒川mean式(0.068)' : '荒川min式(0.053)';
        if (isB(v)) return {
          "'大梁'!B10": 'G1', "'大梁'!C10": v.b / 10, "'大梁'!C11": v.D / 10, "'大梁'!E10": v.nTop[0], "'大梁'!F10": v.barM, "'大梁'!E11": v.nBot[0],
          "'大梁'!I10": v.nTop[1], "'大梁'!I11": v.nBot[1], "'大梁'!K10": v.nw, "'大梁'!L10": v.barW, "'大梁'!K11": v.sw,
          I2: 'G1', F4: v.dt / 10, F7: v.Fc, F29: fm, F30: v.mqd
        };
        return {
          "'柱'!B20": 'C1X', "'柱'!C20": v.D / 10, "'柱'!C21": v.b / 10, "'柱'!E20": v.nt[0], "'柱'!F20": v.barM, "'柱'!E21": v.nt[1],
          "'柱'!K20": v.nw, "'柱'!L20": v.barW, "'柱'!K21": v.sw,
          "'柱算定表'!J2": 'C1X', "'柱算定表'!F5": v.dt / 10, "'柱算定表'!F8": v.Fc, "'柱算定表'!F28": v.N[0], "'柱算定表'!F33": fm, "'柱算定表'!F34": v.mqd
        };
      },
      get: [
        { key: 'Mu上0', cell: 'F27', label: '梁 左端 Mu上' },
        { key: 'Mu下0', cell: 'F28', label: '梁 左端 Mu下' },
        { key: 'Qsu', cell: 'F34', label: '梁 Qsu' },
        { key: 'Mu0', cell: "'柱算定表'!F32", label: '柱 柱頭 Mu' },
        { key: 'Qsu0', cell: "'柱算定表'!F40", label: '柱 柱頭 Qsu' }
      ],
      note: 'エクセルは σy＝規格値（倍率 1.0 で比べる）、pt＝at/(b·D)。柱の Mu の σy に帯筋の 295 を使っている（照合メモ）'
    }]
  });
})();
