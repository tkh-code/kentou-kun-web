/* S：保有耐力横補剛（チャート8 マニュアル 4-12）＋横補剛材の強度・剛性（同 4-1 ⑥）
 * 技術基準解説書 付録1-2.4(4)：(付1.2-18) 均等配置、(付1.2-19) 端部に近い部分に配置、付表1.2-3 安全率
 * S規準(2005) (5.7)〜(5.9) の許容曲げ応力度（lib_steel の fbNew）
 * 横補剛材の検証：ビルディングレター 2010.8「横補剛材の強度と剛性の具体的な検討方法について」（拘束なしの式）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var STEELS = ['SS400', 'SN400B', 'SM490', 'SN490B', 'SM520'];

  function props(name, mat, K, what) {
    var s = C.steel.get(name);
    if (!s) K.stop(what + 'の断面を読めない: ' + name);
    if (s.kind !== 'H') K.stop(what + 'は H 形鋼（BH を含む）のみ対応');
    var F = C.steel.F(mat, s.tf);
    if (!isFinite(F)) K.stop(what + 'の鋼材の F 値なし: ' + mat);
    return { s: s, F: F, hi: F >= 300 }; // hi: 490N 級以上
  }
  // S規準(2005) (5.7)〜(5.9) 長期許容曲げ応力度。r は M2/M1（複曲率で正、null は C=1・pλb=0.3）
  function fbS(p, lb, Cc, r) { return C.steel.fbNew(p.s, p.F, lb, Cc, r).fb; }
  // S規準 (5.3)(5.4) 長期許容圧縮応力度
  function fcS(F, lam) { return C.steel.fc(F, lam).fc; }
  var BOLT = { F10T: 150, S10T: 150, F8T: 120 }; // 長期許容せん断応力度（1面・軸断面）

  C.register({
    id: 's_lateral', group: 'S', no: '4-12', title: '保有耐力横補剛',
    ref: '技術基準解説書 付録1-2.4(4)（付1.2-18・付1.2-19）、S規準(2005)、ビルディングレター2010.8（横補剛材の強度・剛性）',
    figure: function (v) {
      var G = CHART.fig, W = 380, x1 = 40, x2 = 340, y = 54, L = +v.L || 8, Lj = +v.Lj || 0, s = '', pos = [], acc = 0;
      function X(m) { return x1 + (x2 - x1) * m / L; }
      s += G.R(x1, y - 4, x2 - x1, 8, { fill: '#e9edf1' }) + G.P('M' + x1 + ' ' + (y + 4) + 'l-7 12h14Z', { fill: '#fff' }) + G.P('M' + x2 + ' ' + (y + 4) + 'l-7 12h14Z', { fill: '#fff' });
      if (Lj > 0 && Lj < L / 2) [Lj, L - Lj].forEach(function (m) { s += G.L(X(m), y - 9, X(m), y + 9, { w: 2 }) + G.T(X(m), y - 13, '継手', { size: 9.5 }); });
      var nb = Math.round(+v.nb) || 0;
      if (/①/.test(v.method || '') && nb > 0) { for (var i = 1; i <= nb; i++) pos.push(L * i / (nb + 1)); }
      else if (/②/.test(v.method || '') && nb > 0) {
        String(v.lbs || '').split(/[,、 ]+/).forEach(function (t) { if (t !== '' && !isNaN(+t) && +t > 0) { acc += +t; if (acc < L / 2 + 1e-6) pos.push(acc); } });
        var mir = pos.map(function (m) { return L - m; }).reverse();
        pos = v.hinge === '左端' ? pos : v.hinge === '右端' ? mir : pos.concat(mir);
      }
      pos.forEach(function (m) { s += G.L(X(m), y + 4, X(m), y + 30, { w: 1 }) + G.P('M' + (X(m) - 4) + ' ' + (y + 40) + 'L' + X(m) + ' ' + (y + 30) + 'L' + (X(m) + 4) + ' ' + (y + 40) + 'Z', { fill: '#1f2a33' }); });
      s += G.T((x1 + x2) / 2, y + 58, pos.length ? '横補剛 ' + pos.length + ' 本（▲）' : '横補剛の数・位置：自動計算', { size: 10, c: '#5d6b77' });
      if (/②/.test(v.method || '') && v.hinge !== 'なし') {
        if (v.hinge !== '右端') s += G.C(x1 + 6, y, 5, { fill: '#fff' });
        if (v.hinge !== '左端') s += G.C(x2 - 6, y, 5, { fill: '#fff' });
        s += G.T((x1 + x2) / 2, y - 22, '○：塑性ヒンジ位置', { size: 10, c: '#5d6b77' });
      }
      s += G.dimH(x1, x2, y + 86, 'L = ' + L + ' m');
      var out = [{ title: '大梁と横補剛の配置（' + (v.method || '') + '）', svg: G.svg(W, y + 98, s) }, G.steelSec(v.secE, '大梁の断面（端部）')];
      if (v.bchk === 'する') out.push(G.bolts({ rows: +v.ny || 2, cols: +v.nx || 2, label: (v.bolt || '') + ' M' + v.bd, title: '横補剛材のボルト（px = ' + v.px + '、py = ' + v.py + ' mm）' }));
      return out;
    },
    inputs: [
      { h: '大梁' },
      { key: 'L', label: 'スパン', sym: 'L', unit: 'm', def: 8.0 },
      { key: 'Lj', label: '継手長（左右端から継手まで）', unit: 'm', def: 1.0 },
      { key: 'secE', label: '部材（端部）', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13' },
      { key: 'matE', label: '鋼材（端部）', type: 'sel', options: STEELS, def: 'SN400B' },
      { key: 'secC', label: '部材（中央）', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13' },
      { key: 'matC', label: '鋼材（中央）', type: 'sel', options: STEELS, def: 'SN400B' },
      { h: '横補剛の配置' },
      { key: 'method', label: '配置方法', type: 'sel', options: ['① 全長に均等間隔', '② 端部に近い部分'], def: '② 端部に近い部分' },
      { key: 'nb', label: '横補剛の数（0 で自動計算）', sym: 'n', unit: '本', def: 0 },
      { key: 'lbs', label: '補剛の設計間隔（左端から、補剛数と同数）', unit: 'm', type: 'text', def: '1.0, 1.0', show: function (v) { return /②/.test(v.method) && v.nb > 0; }, note: '例 1.0, 1.5（最右端は自動）' },
      { key: 'hinge', label: '塑性ヒンジの位置', type: 'sel', options: ['両端', '左端', '右端', 'なし'], def: '両端', show: function (v) { return /②/.test(v.method); } },
      { key: 'Mend', label: '材端曲げ（ヒンジ端以外）', sym: 'M', unit: 'kN・m', def: 0, show: function (v) { return /②/.test(v.method) && v.hinge !== '両端'; } },
      { key: 'k1', label: '(付1.2-18) 右辺の係数（0 で 400N級170・490N級130）', def: 0, show: function (v) { return /①/.test(v.method); } },
      { key: 'sf', label: '設計モーメントの安全率（0 で 400N級1.2・490N級1.1）', def: 0, show: function (v) { return /②/.test(v.method); } },
      { h: '横補剛材の強度・剛性（4-1 ⑥）' },
      { key: 'bchk', label: '横補剛材の検証', type: 'sel', options: ['しない', 'する'], def: 'する' },
      { key: 'bLb', label: '大梁の補剛間隔', sym: 'lb', unit: 'mm', def: 3200, show: function (v) { return v.bchk === 'する'; } },
      { key: 'sy', label: '大梁 σy の割増率（σy = F×）', def: 1.0, show: function (v) { return v.bchk === 'する'; } },
      { key: 'bSec', label: '横補剛材（小梁）', type: 'sec', kinds: ['H'], def: 'H-250x125x6x9', show: function (v) { return v.bchk === 'する'; } },
      { key: 'bMat', label: '横補剛材の鋼材', type: 'sel', options: STEELS, def: 'SS400', show: function (v) { return v.bchk === 'する'; } },
      { key: 'bL', label: '横補剛材の長さ', sym: 'L', unit: 'mm', def: 4500, show: function (v) { return v.bchk === 'する'; } },
      { key: 'side', label: '横補剛材の取り付き', type: 'sel', options: ['片側', '両側'], def: '片側', show: function (v) { return v.bchk === 'する'; } },
      { key: 'ecc', label: '偏心による曲げを考慮', type: 'sel', options: ['する', 'しない'], def: 'する', show: function (v) { return v.bchk === 'する'; } },
      { key: 'e', label: '偏心距離（大梁フランジ端〜小梁中心）', sym: 'e', unit: 'mm', def: 275, show: function (v) { return v.bchk === 'する'; } },
      { key: 'Qv', label: '鉛直荷重によるせん断力', sym: 'Q', unit: 'kN', def: 0, show: function (v) { return v.bchk === 'する'; } },
      { key: 'Mv', label: '鉛直荷重による曲げ（中央）', sym: 'Mv', unit: 'kN・m', def: 0, show: function (v) { return v.bchk === 'する'; } },
      { key: 'bolt', label: 'ボルト', type: 'sel', options: ['F10T', 'S10T', 'F8T'], def: 'F10T', show: function (v) { return v.bchk === 'する'; } },
      { key: 'bd', label: 'ボルト径', unit: 'mm', def: 16, show: function (v) { return v.bchk === 'する'; } },
      { key: 'bm', label: '摩擦面の数', def: 1, show: function (v) { return v.bchk === 'する'; } },
      { key: 'nx', label: 'ボルト列数（材軸方向）', def: 2, show: function (v) { return v.bchk === 'する'; } },
      { key: 'ny', label: 'ボルト行数（鉛直方向）', def: 2, show: function (v) { return v.bchk === 'する'; } },
      { key: 'px', label: '列のピッチ', unit: 'mm', def: 80, show: function (v) { return v.bchk === 'する'; } },
      { key: 'py', label: '行のピッチ', unit: 'mm', def: 80, show: function (v) { return v.bchk === 'する'; } }
    ],
    calc: function (v, K) {
      var L = v.L * 1000, Lj = v.Lj * 1000;
      if (L <= 0) K.stop('スパンが未入力');
      if (Lj < 0 || 2 * Lj > L) K.stop('継手長が不適');
      var pE = props(v.secE, v.matE, K, '端部'), pC = props(v.secC, v.matC, K, '中央');
      var hi = pE.hi || pC.hi;
      K.h('大梁の断面');
      K.txt('端部', pE.s.name + '（' + v.matE + '、F=' + pE.F + '）');
      K.txt('中央', pC.s.name + '（' + v.matC + '、F=' + pC.F + '）');

      var iy = K.v('弱軸の断面二次半径（端部・中央の小さい方）', 'iy', Math.min(pE.s.iy, pC.s.iy), 'mm');
      var lam = K.v('弱軸の細長比（全長）', 'λy', L / iy, '', 'L/iy', f(L) + '/' + f(iy), 'lamy');
      if (/①/.test(v.method)) {
        K.h('① 全長に均等間隔（付1.2-18）');
        var k = v.k1 > 0 ? v.k1 : (hi ? 130 : 170);
        var nreq = Math.max(0, Math.ceil((lam - k) / 20 - 1e-9));
        K.v('必要な横補剛の数', 'n', nreq, '本', 'λy ≦ ' + k + ' + 20n を満たす最小の n', '(' + f(lam) + '−' + k + ')/20 の切上げ', 'nreq');
        var nd = v.nb > 0 ? v.nb : nreq;
        K.v('設計の横補剛の数', 'n', nd, '本', v.nb > 0 ? '入力' : '自動（= 必要数）');
        K.check('横補剛の数 λy/(' + k + '+20n)', lam, k + 20 * nd, '', { key: 'r1', sym: 'λy' });
      } else {
        var sf = v.sf > 0 ? v.sf : (pE.hi ? 1.1 : 1.2);
        K.h('② 端部に近い部分（付1.2-19）：応力分布');
        var MpE = K.v('端部の全塑性モーメント', 'Mp', pE.s.Zpx * pE.F / 1e6, 'kN・m', 'Zp・F', f(pE.s.Zpx / 1e3) + '×10³×' + f(pE.F) + '×10⁻⁶', 'Mp');
        var ML = (v.hinge === '両端' || v.hinge === '左端') ? sf * MpE : v.Mend;
        var MR = (v.hinge === '両端' || v.hinge === '右端') ? sf * MpE : v.Mend;
        K.v('左端の設計モーメント', 'ML', ML, 'kN・m', (v.hinge === '両端' || v.hinge === '左端') ? '安全率×Mp' : '入力', (v.hinge === '両端' || v.hinge === '左端') ? f(sf) + '×' + f(MpE) : '');
        K.v('右端の設計モーメント', 'MR', MR, 'kN・m', (v.hinge === '両端' || v.hinge === '右端') ? '安全率×Mp' : '入力', (v.hinge === '両端' || v.hinge === '右端') ? f(sf) + '×' + f(MpE) : '');
        K.note('曲げは左端 +ML から右端 −MR まで直線分布');
        var Mx = function (x) { return ML * (1 - x / L) - MR * x / L; };
        function secAt(x1, x2) { // 区間にかかる断面
          var a = [];
          if (x1 < Lj - 1e-6 || x2 > L - Lj + 1e-6) a.push(pE);
          if (x2 > Lj + 1e-6 && x1 < L - Lj - 1e-6) a.push(pC);
          return a.length ? a : [pE];
        }
        function lbReq(p) { return p.hi ? Math.min(200 * p.s.Af / p.s.H, 50 * p.s.iy) : Math.min(250 * p.s.Af / p.s.H, 65 * p.s.iy); }
        function My(p) { return p.s.Zx * p.F / 1e6; }
        K.v('端部の降伏モーメント', 'My', My(pE), 'kN・m', 'Z・F', f(pE.s.Zx / 1e3) + '×10³×' + f(pE.F) + '×10⁻⁶', 'My');
        var lrE = K.v('補剛の最小間隔（端部断面）', 'lb', lbReq(pE), 'mm', pE.hi ? 'min(200・Af/H, 50・iy)' : 'min(250・Af/H, 65・iy)',
          pE.hi ? 'min(200×' + f(pE.s.Af) + '/' + f(pE.s.H) + ', 50×' + f(pE.s.iy) + ')' : 'min(250×' + f(pE.s.Af) + '/' + f(pE.s.H) + ', 65×' + f(pE.s.iy) + ')', 'lbreq');
        var xs = [0];
        if (v.nb > 0) {
          var ls = String(v.lbs).split(/[,、\s]+/).filter(function (z) { return z !== ''; }).map(Number);
          if (ls.length !== v.nb || ls.some(function (z) { return !(z > 0); })) K.stop('補剛の設計間隔は補剛数（' + v.nb + '）と同じ個数の正の値');
          var acc = 0; ls.forEach(function (z) { acc += z * 1000; xs.push(acc); });
          if (acc >= L) K.stop('補剛間隔の合計がスパン以上');
          xs.push(L);
          K.h('② 検定計算（入力した補剛位置）');
        } else {
          K.h('② 算定計算（必要本数と間隔）');
          var left = [], right = [], x = 0, guard = 0;
          while (Math.abs(Mx(x)) > My(secAt(x, x)[0]) && guard++ < 50) { x += lbReq(secAt(x, x)[0]); if (x >= L / 2) break; left.push(x); }
          x = L; guard = 0;
          while (Math.abs(Mx(x)) > My(secAt(x, x)[0]) && guard++ < 50) { x -= lbReq(secAt(x, x)[0]); if (x <= L / 2) break; right.push(x); }
          xs = xs.concat(left, right.reverse(), [L]);
          K.v('必要な横補剛の数', 'n', left.length + right.length, '本', '補剛位置の M ≦ My まで最小間隔で配置', '左 ' + left.length + '・右 ' + right.length, 'nauto');
        }
        var worst = 0, allOk = true;
        for (var i = 0; i + 1 < xs.length; i++) {
          var x1 = xs[i], x2 = xs[i + 1], lb = x2 - x1, m1 = Mx(x1), m2 = Mx(x2);
          var Mmax = Math.max(Math.abs(m1), Math.abs(m2));
          var ps = secAt(x1, x2);
          var nm = '区間' + (i + 1) + '（' + f(x1 / 1000) + '〜' + f(x2 / 1000) + 'm、lb=' + f(lb) + 'mm）';
          var myMin = Math.min.apply(null, ps.map(My));
          if (Mmax > myMin) {
            var lr = Math.min.apply(null, ps.map(lbReq));
            K.v(nm + ' 最大M（> My=' + f(myMin) + '）', 'M', Mmax, 'kN・m');
            var r = K.check(nm + ' lb/必要lb', lb, lr, 'mm', { key: 'rseg' + (i + 1) });
            worst = Math.max(worst, r); if (r > 1 + 1e-9) allOk = false;
          } else {
            var big = Math.abs(m1) >= Math.abs(m2) ? m1 : m2, sml = big === m1 ? m2 : m1;
            var rr = big === 0 ? 0 : -sml / big; // 複曲率で正
            var Cc = Math.min(1.75 + 1.05 * rr + 0.3 * rr * rr, 2.3);
            var rN = big === 0 ? null : rr;
            var Ma = Math.min.apply(null, ps.map(function (p) { return 1.5 * fbS(p, lb, big === 0 ? 1 : Cc, rN) * p.s.Zx / 1e6; }));
            K.v(nm + ' 最大M（≦ My）', 'M', Mmax, 'kN・m');
            K.v(nm + ' 短期許容曲げ', 'Ma', Ma, 'kN・m', '1.5・fb・Z（S規準 (5.7)〜(5.9)）', 'M2/M1 = ' + f(rr) + '、C = ' + f(Cc));
            var r2 = K.check(nm + ' M/Ma', Mmax, Ma, 'kN・m', { key: 'rseg' + (i + 1) });
            worst = Math.max(worst, r2); if (r2 > 1 + 1e-9) allOk = false;
          }
        }
        K.out('nseg', '区間数', xs.length - 1, '');
        K.out('worst', '区間の最大比', worst, '');
      }

      if (v.bchk === 'する') {
        K.h('横補剛材の強度（4-1 ⑥、拘束なしの式）');
        var pg = pE, pb = props(v.bSec, v.bMat, K, '横補剛材'), sb = pb.s, E = C.steel.E;
        var sy = K.v('大梁の降伏点強度', 'σy', pg.F * v.sy, 'N/mm2', 'F×割増率', f(pg.F) + '×' + f(v.sy));
        var A = pg.s.A;
        K.v('大梁の断面積', 'A', A, 'mm2');
        var Fp = K.v('横補剛材の軸力', 'F', 0.02 * sy * A / 2 / (v.side === '両側' ? 2 : 1) / 1e3, 'kN', '0.02・σy・A/2' + (v.side === '両側' ? '/2（両側）' : ''), '0.02×' + f(sy) + '×' + f(A) + '/2' + (v.side === '両側' ? '/2' : '') + '×10⁻³', 'Fp') * 1e3;
        var Me = v.ecc === 'する' ? Fp * v.e : 0;
        K.v('偏心による曲げ', 'M', Me / 1e6, 'kN・m', v.ecc === 'する' ? 'F・e' : '考慮しない', v.ecc === 'する' ? f(Fp / 1e3) + '×' + f(v.e) + '×10⁻³' : '', 'Me');
        var Md = K.v('設計曲げ', 'Md', Me / 2 / 1e6 + v.Mv, 'kN・m', 'ΔM + Mv = M/2 + Mv', f(Me / 2e6) + '+' + f(v.Mv), 'Md') * 1e6;
        var lamc = K.v('細長比（弱軸）', 'λ', v.bL / sb.iy, '', 'L/iy', f(v.bL) + '/' + f(sb.iy));
        var fc = K.v('短期許容圧縮応力度', 'fc', 1.5 * fcS(pb.F, lamc), 'N/mm2', '1.5×fc（S規準 (5.3)(5.4)）');
        var fb = K.v('短期許容曲げ応力度', 'fb', 1.5 * fbS(pb, v.bL, 1, null), 'N/mm2', '1.5×fb（S規準 (5.7)〜(5.9)、lb = L、C = 1）');
        var sc = K.v('圧縮応力度', 'σc', Fp / sb.A, 'N/mm2', 'F/A', f(Fp) + '/' + f(sb.A));
        var sbv = K.v('曲げ応力度', 'σb', Md / sb.Zx, 'N/mm2', 'Md/Z', f(Md) + '/' + f(sb.Zx));
        K.out('ratioNM', 'σc/fc+σb/fb', sc / fc + sbv / fb, '');
        K.check('横補剛材 σc/fc + σb/fb', sc / fc + sbv / fb, 1, '', { key: 'rNM' });

        K.h('端部ボルト');
        var nb = v.nx * v.ny;
        if (nb < 1) K.stop('ボルト本数が未入力');
        var Ip = 0, rmax = 0, ymax = 0, xmax = 0;
        for (var ix = 0; ix < v.nx; ix++) for (var iy2 = 0; iy2 < v.ny; iy2++) {
          var xx = (ix - (v.nx - 1) / 2) * v.px, yy = (iy2 - (v.ny - 1) / 2) * v.py, rr2 = xx * xx + yy * yy;
          Ip += rr2; if (rr2 > rmax * rmax) { rmax = Math.sqrt(rr2); xmax = Math.abs(xx); ymax = Math.abs(yy); }
        }
        K.v('ボルト総本数', 'n', nb, '本', 'nx・ny', v.nx + '×' + v.ny);
        K.v('ボルト群の重心からの距離の2乗和', 'Σr²', Ip, 'mm2');
        var Qn = Fp / nb + (Ip > 0 ? Me * ymax / Ip : 0), Qvv = v.Qv * 1e3 / nb + (Ip > 0 ? Me * xmax / Ip : 0);
        K.v('材軸方向', 'Qn', Qn / 1e3, 'kN', 'F/n + M・y/Σr²', f(Fp / 1e3) + '/' + nb + '+' + f(Me / 1e6) + '×10⁶×' + f(ymax) + '/' + f(Ip) + '×10⁻³');
        K.v('材軸直交方向', 'Qv', Qvv / 1e3, 'kN', 'Q/n + M・x/Σr²', f(v.Qv) + '/' + nb + '+' + f(Me / 1e6) + '×10⁶×' + f(xmax) + '/' + f(Ip) + '×10⁻³');
        var Qd = K.v('ボルト1本の設計せん断力', 'Qd', Math.sqrt(Qn * Qn + Qvv * Qvv) / 1e3, 'kN', '√(Qv² + Qn²)', '√(' + f(Qvv / 1e3) + '² + ' + f(Qn / 1e3) + '²)', 'Qd');
        var Ra = K.v('ボルト1本の短期許容せん断力', 'Ra', 1.5 * BOLT[v.bolt] * Math.PI * v.bd * v.bd / 4 * v.bm / 1e3, 'kN', '1.5・fs・π d²/4・m', '1.5×' + BOLT[v.bolt] + '×π×' + f(v.bd) + '²/4×' + v.bm + '×10⁻³', 'Ra');
        K.check('端部ボルト Qd/Ra', Qd, Ra, 'kN', { key: 'rBolt' });

        K.h('横補剛材の剛性');
        var Kd = K.v('必要剛性', 'Kd', 5.0 * sy * A / (2 * v.bLb) / 1e3, 'kN/mm', '5.0・σy・A/(2・lb)', '5.0×' + f(sy) + '×' + f(A) + '/(2×' + f(v.bLb) + ')×10⁻³', 'Kd');
        var dm = K.v('偏心曲げによるたわみ', 'δm', v.ecc === 'する' ? Fp * v.e * v.e * v.bL / (3 * E * sb.Ix) : 0, 'mm', 'F・e²・L/(3E・I)', f(Fp) + '×' + f(v.e) + '²×' + f(v.bL) + '/(3×' + E + '×' + f(sb.Ix) + ')');
        var dc = K.v('軸力によるたわみ', 'δc', Fp * v.bL / (E * sb.A), 'mm', 'F・L/(E・Ab)', f(Fp) + '×' + f(v.bL) + '/(' + E + '×' + f(sb.A) + ')');
        var Kb = K.v('横補剛材の剛性', 'K', Fp / (dm + dc) / 1e3, 'kN/mm', 'F/(δm + δc)', f(Fp) + '/(' + f(dm) + ' + ' + f(dc) + ')×10⁻³', 'K');
        K.check('剛性 Kd/K', Kd, Kb, 'kN/mm', { key: 'rK' });
        K.note('両側取付きでも Kd は低減しない。G.PL は未検定。');
      }
    },
    excel: [
      { id: 'w62409621', label: '鉄骨梁の保有耐力横補剛.xls（均等配置 λy）', sheet: '2-3.',
        set: function (v) {
          var a = C.steel.get(v.secE), b = C.steel.get(v.secC);
          return { E11: v.L * 100, G11: Math.min(a.iy, b.iy) / 10, G8: v.nb };
        },
        get: [{ key: 'lamy', cell: 'E12', label: 'λy' }],
        note: '配置方法①のときだけ比較可。' },
      { id: 'w754868a7', label: '鉄骨梁の横補剛の強度・剛性に対する検討101.xls', sheet: '補剛検討',
        set: function (v) {
          return { AE12: v.secE, AE13: v.matE, AE14: v.bLb, AG16: v.sy, AN12: v.bSec, AN13: v.bMat, AN14: v.bL, AE8: v.side, AE7: '横補剛のみ', AE9: '拘束なし',
            AW13: 0, AW16: 1000, AW17: 200, AE23: v.bolt, AE24: 'M' + v.bd, AE25: v.bm, AE26: v.nx, AE27: v.ny, AH26: v.px, AH27: v.py, AN18: v.Qv, AP18: 0, AQ19: '左' };
        },
        get: [{ key: 'Fp', cell: 'L27', label: '補剛力 Fp', unit: 'kN' },
          { key: 'Kd', cell: 'L37', label: '必要剛性', unit: 'kN/mm' },
          { key: 'K', cell: 'J36', label: '補剛材の剛性', unit: 'kN/mm' },
          { key: 'Qd', cell: 'R41', label: 'ボルト1本の力', unit: 'kN' }],
        note: 'エクセルは G.PL のたわみ δ1 を加える（照合では G.PL 厚 1000mm で δ1≒0）。' }
    ]
  });
})();
