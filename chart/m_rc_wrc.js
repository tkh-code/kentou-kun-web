/* 壁式RC造の設計（壁式鉄筋コンクリート造設計・計算規準・同解説 2015）
 *   壁量・壁率・壁厚：6.3.2 表6.3.1、10.1.1（10.1.2）〜（10.1.5）表10.1.1・表10.1.3（現場打ち）
 *   耐力壁：9.1（軸力と曲げ、平面保持）、9.2（9.2.2）〜（9.2.8）
 *   壁梁  ：9.5（at·ft·j）、9.6（9.6.2）〜（9.6.6）
 *   未対応：PCa 壁式、有開口耐力壁（9.3.2）、保有水平耐力
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var QTY = '壁量・壁厚', WALL = '耐力壁', BEAM = '壁梁';
  var isQ = function (v) { return v.kind === QTY; }, isW = function (v) { return v.kind === WALL; }, isB = function (v) { return v.kind === BEAM; };
  var isWB = function (v) { return v.kind !== QTY; };
  var GR = ['SD295', 'SD345', 'SD390'];

  function parseWalls(s, K) {
    return String(s || '').split(/[\n;]/).map(function (x) { return x.trim(); }).filter(function (x) { return x; }).map(function (x, i) {
      var a = x.split(/[,，、\t\s]+/).map(Number);
      if (a.length < 2 || !(a[0] > 0) || !(a[1] > 0)) K.stop('耐力壁の ' + (i + 1) + ' 件目「' + x + '」は「長さ, 厚さ」で入力');
      return { l: a[0], t: a[1] };
    });
  }

  function calcQty(v, K) {
    var nf = v.nfl, it = v.flr;
    if (!(nf >= 1 && nf <= 5)) K.stop('地階を除く階数は 1〜5（現場打ち壁式 RC 造）');
    var base = v.base === '地階';
    if (!base && !(it >= 1 && it <= nf)) K.stop('最上階から数えた階は 1〜階数');
    if (!(v.Si > 0)) K.stop('床面積を入力');
    var walls = parseWalls(v.walls, K);
    if (!walls.length) K.stop('耐力壁を入力');

    K.h('耐力壁の最小厚さ（表6.3.1・表10.1.3）');
    var t0 = base ? 180 : nf === 1 ? 120 : nf === 2 ? 150 : it === 1 ? 150 : 180;
    var dv = base ? 18 : nf === 1 ? 25 : 22;
    K.txt('条件', base ? '地階' : '地階を除く階数 ' + nf + '、最上階から ' + it + ' 番目の階');
    var tmin = K.v('最小壁厚', 't0', Math.max(t0, v.h / dv), 'mm', 'max(' + t0 + ', h/' + dv + ')', 'max(' + t0 + ', ' + f(v.h) + '/' + dv + ')', 't0');

    K.h('壁量（10.1.4）（10.1.5）');
    var sl = 0, stl = 0, sA = 0, nx = 0, thin = [];
    walls.forEach(function (w) {
      if (w.l < 450) { nx++; return; }
      if (w.t < tmin - 1e-9) thin.push(w.l + '×' + w.t);
      sl += w.l; stl += w.t * w.l; sA += w.t * w.l;
    });
    if (nx) K.note('長さ 450mm 未満の ' + nx + ' 件は耐力壁に数えない');
    K.judge('壁厚 ≧ t0', thin.length === 0, thin.length ? '不足：' + thin.join('、') : '全数 ' + f(tmin) + 'mm 以上');
    var Lw = K.v('壁量', 'Lw', sl / v.Si, 'mm/m2', 'Σl/S', f(sl) + '/' + f(v.Si), 'Lw');
    var Lw0 = base ? 200 : it <= 3 ? 120 : 150, Lwm = base ? 150 : it <= 3 ? 70 : 100;
    K.txt('標準壁量・最少壁量（表10.1.1）', 'Lw0 = ' + Lw0 + '、Lwm = ' + Lwm + ' mm/m2');
    var al = K.v('壁厚による低減係数', 'α', tmin * sl / stl, '', 't0·Σl/Σ(t·l)', f(tmin) + '×' + f(sl) + '/' + f(stl), 'alpha');
    var be = K.v('Fc による低減係数', 'β', Math.max(Math.sqrt(18 / v.Fc), 1 / Math.SQRT2), '', '√(18/Fc)、β ≧ 1/√2（10.1.3）', '√(18/' + f(v.Fc) + ')', 'beta');
    var Lreq = K.v('必要壁量', '', Math.max(al * be * v.Z * Lw0, Lwm), 'mm/m2', 'max(α·β·Z·Lw0, Lwm)', 'max(' + f(al) + '×' + f(be) + '×' + f(v.Z) + '×' + Lw0 + ', ' + Lwm + ')', 'Lreq');
    K.check('壁量', Lreq, Lw, 'mm/m2', { key: 'rLw', sym: '必要/Lw' });

    if (v.W > 0) {
      K.h('壁率（10.1.2）');
      var aw = K.v('壁率', 'aw', sA / v.Si, 'mm2/m2', 'ΣAw/S', f(sA) + '/' + f(v.Si), 'aw');
      K.out('Aw25', '2.5·ΣAw', 2.5 * sA, 'mm2');
      K.out('ZWA', 'Z·W·Ai', v.Z * v.W * 1e3 * v.Ai, 'N');
      var awr = K.v('必要壁率', '', v.Z * v.W * 1e3 * v.Ai * be / (2.5 * v.Si), 'mm2/m2', 'Z·W·Ai·β/(2.5·S)', f(v.Z) + '×' + f(v.W) + 'e3×' + f(v.Ai) + '×' + f(be) + '/(2.5×' + f(v.Si) + ')', 'awreq');
      K.check('壁率', awr, aw, 'mm2/m2', { key: 'raw', sym: '必要/aw' });
    }
  }

  function calcWall(v, K) {
    var t = v.t, l = v.l, Fc = v.Fc;
    if (!(t > 0 && l > 0 && v.dt > 0 && v.dt < l / 2)) K.stop('t・l・dt を入力');
    var bE = rc.bar(v.barE), bH = rc.bar(v.barH);
    if (!bE || !bH) K.stop('鉄筋径が不明');
    var n = rc.n(Fc);
    K.h('断面');
    var d = K.v('有効長さ', 'd', l - v.dt, 'mm', 'l − dt', f(l) + '−' + f(v.dt));
    var j = K.v('応力中心距離', 'j', 7 / 8 * d, 'mm', '7/8·d', '7/8×' + f(d));
    var at = K.v('端部曲げ補強筋（' + v.nE + '-' + bE.name + '）', 'at', v.nE * bE.a, 'mm2', '', '');
    var nl = v.dbl === 'ダブル' ? 2 : 1;
    var ph = K.v('横補強筋比', 'ph', nl * bH.a / (t * v.sH), '', 'aw/(t·s)', nl + '×' + f(bH.a) + '/(' + f(t) + '×' + f(v.sH) + ')', 'ph');
    var r = 1;
    if (v.l0 > 0 && v.h0 > 0) {
      var r1 = 1 - v.l0 / l, r2 = 1 - Math.sqrt(v.h0 * v.l0 / (v.h * l));
      r = K.v('小開口による低減率', 'r', Math.min(r1, r2), '', 'min(1 − l0/l, 1 − √(h0·l0/(h·l)))（9.2.3）', 'min(' + f(r1) + ', ' + f(r2) + ')', 'r');
    }

    var cases = [{ nm: '長期', T: 'L', N: v.NL, M: Math.abs(v.ML), k: 'L' },
      { nm: '短期（NL + NE）', T: 'S', N: v.NL + v.NE, M: Math.abs(v.ML) + Math.abs(v.ME), k: 'S1' },
      { nm: '短期（NL − NE）', T: 'S', N: v.NL - v.NE, M: Math.abs(v.ML) + Math.abs(v.ME), k: 'S2' }];
    if (v.NE === 0) cases.pop();
    cases.forEach(function (cs) {
      K.h(cs.nm + '：軸力と曲げ（9.1）');
      var ft = rc.ft(v.gE, bE.name, cs.T), fc = rc.fc(Fc, cs.T);
      K.txt('許容応力度', 'fc = ' + f(fc) + '、ft = ' + f(ft) + ' N/mm2、n = ' + n);
      var res = rc.colMa(t, l, v.dt, at, at, n, ft, ft, fc, cs.N * 1e3);
      if (!res) { K.judge(cs.nm + ' 軸力', false, 'N = ' + f(cs.N) + ' kN が許容軸力の範囲外'); return; }
      var Ma = K.v(cs.nm + ' 許容曲げ（' + res.by + 'で決まる）', 'Ma', res.M / 1e6, 'kN·m', '平面保持・引張側コンクリート無視・端部曲げ補強筋のみ', '', 'Ma' + cs.k);
      K.check(cs.nm + ' 曲げ', cs.M, Ma, 'kN·m', { key: 'rM' + cs.k, sym: 'M/Ma' });
    });

    K.h('せん断（9.2）');
    var fsL = rc.fs(Fc, 'L'), fsS = rc.fs(Fc, 'S');
    var QAL = K.v('長期許容せん断力', 'QAL', r * t * j * fsL / 1e3, 'kN', 'r·t·j·fs（9.2.2）', f(r) + '×' + f(t) + '×' + f(j) + '×' + f(fsL) + '/1000', 'QAL');
    K.check('長期 せん断', Math.abs(v.QL), QAL, 'kN', { key: 'rQL', sym: 'QL/QAL' });
    var Qs = Math.abs(v.QL) + Math.abs(v.QE);
    var tau = K.v('短期荷重時せん断応力度', 'τ', Qs * 1e3 / (r * t * j), 'N/mm2', 'QS/(r·t·j)（9.2.5）、QS = QL + QE', f(Qs) + 'e3/(' + f(r) + '×' + f(t) + '×' + f(j) + ')', 'tau');
    K.check('短期荷重時せん断応力度（9.2.4）', tau, fsS, 'N/mm2', { key: 'rtau', sym: 'τ/fs' });
    var QDs = v.QDsd > 0 ? K.v('短期設計用せん断力（ΣMy/h\' による直接入力）', 'QDs', v.QDsd, 'kN', '（9.2.7）', '', 'QDs')
      : K.v('短期設計用せん断力', 'QDs', Math.abs(v.QL) + v.nQ * Math.abs(v.QE), 'kN', 'QL + n·QE', f(Math.abs(v.QL)) + '+' + f(v.nQ) + '×' + f(Math.abs(v.QE)), 'QDs');
    if (!(v.QDsd > 0)) K.judge('n ≧ 2.0（9.2 3.）', v.nQ >= 2 - 1e-9, 'n=' + f(v.nQ));
    var wft = rc.wft(v.gH, 'S'), phu = Math.max(0.002, Math.min(0.012, ph));
    var QAS = K.v('短期許容せん断力', 'QAS', r * t * j * (fsS + 0.5 * wft * (phu - 0.002)) / 1e3, 'kN', 'r·t·j·{fs + 0.5·wft·(ph − 0.002)}（9.2.8）、0.002 ≦ ph ≦ 0.012',
      f(r) + '×' + f(t) + '×' + f(j) + '×{' + f(fsS) + '+0.5×' + f(wft) + '×(' + f(phu) + '−0.002)}/1000', 'QAS');
    K.check('短期 せん断', QDs, QAS, 'kN', { key: 'rQS', sym: 'QDs/QAS' });
  }

  function calcBeam(v, K) {
    var b = v.b, D = v.D, Fc = v.Fc;
    if (!(b > 0 && D > 0 && v.dt > 0 && v.dt < D / 2)) K.stop('b・D・dt を入力');
    var bM = rc.bar(v.barM), bW = rc.bar(v.barW);
    if (!bM || !bW) K.stop('鉄筋径が不明');
    K.h('断面');
    var d = K.v('有効せい', 'd', D - v.dt, 'mm', 'D − dt', f(D) + '−' + f(v.dt));
    var j = K.v('応力中心距離', 'j', 7 / 8 * d, 'mm', '7/8·d', '7/8×' + f(d));
    var atT = K.v('上端 端部曲げ補強筋（' + v.nT + '-' + bM.name + '）', 'at上', v.nT * bM.a, 'mm2', '', '');
    var atB = K.v('下端 端部曲げ補強筋（' + v.nB + '-' + bM.name + '）', 'at下', v.nB * bM.a, 'mm2', '', '');
    var pw = K.v('縦補強筋比', 'pw', v.nW * bW.a / (b * v.sW), '', 'aw/(b·s)', f(v.nW * bW.a) + '/(' + f(b) + '×' + f(v.sW) + ')', 'pw');

    K.h('曲げ（9.5）');
    var ftL = rc.ft(v.gM, bM.name, 'L'), ftS = rc.ft(v.gM, bM.name, 'S');
    var MaL = K.v('長期 許容曲げ（上端引張）', 'Ma', atT * ftL * j / 1e6, 'kN·m', 'at·ft·j', f(atT) + '×' + f(ftL) + '×' + f(j) + '/1e6', 'MaL');
    K.check('長期 曲げ', Math.abs(v.ML), MaL, 'kN·m', { key: 'rML', sym: 'M/Ma' });
    var MS1 = Math.abs(v.ML) + Math.abs(v.ME), MS2 = Math.abs(v.ME) - Math.abs(v.ML);
    var MaS1 = K.v('短期 許容曲げ（上端引張）', 'Ma', atT * ftS * j / 1e6, 'kN·m', 'at·ft·j', f(atT) + '×' + f(ftS) + '×' + f(j) + '/1e6', 'MaS1');
    K.check('短期 曲げ（上端引張 ML + ME）', MS1, MaS1, 'kN·m', { key: 'rMS1', sym: 'M/Ma' });
    if (MS2 > 0) {
      var MaS2 = K.v('短期 許容曲げ（下端引張）', 'Ma', atB * ftS * j / 1e6, 'kN·m', 'at·ft·j', f(atB) + '×' + f(ftS) + '×' + f(j) + '/1e6', 'MaS2');
      K.check('短期 曲げ（下端引張 ME − ML）', MS2, MaS2, 'kN·m', { key: 'rMS2', sym: 'M/Ma' });
    }

    K.h('せん断（9.6）');
    var fsL = rc.fs(Fc, 'L'), fsS = rc.fs(Fc, 'S');
    var aL = K.v('割増係数（長期）', 'α', rc.alpha(v.ML * 1e6, v.QL * 1e3, d, 2), '', '4/(M/(Q·d)+1)、1≦α≦2', '');
    var QAL = K.v('長期許容せん断力', 'QAL', b * j * aL * fsL / 1e3, 'kN', 'b·j·α·fs（9.6.2）', f(b) + '×' + f(j) + '×' + f(aL) + '×' + f(fsL) + '/1000', 'QAL');
    K.check('長期 せん断', Math.abs(v.QL), QAL, 'kN', { key: 'rQL', sym: 'QL/QAL' });
    var sy = rc.FY[v.gM];
    var sMy = K.v('両端の降伏曲げの和', 'ΣMy', 0.9 * (atT + atB) * sy * d / 1e6, 'kN·m', 'Σ0.9·at·σy·d（9.6.5）', '0.9×(' + f(atT) + '+' + f(atB) + ')×' + f(sy) + '×' + f(d) + '/1e6');
    var Q1 = Math.abs(v.QL) + (v.L0 > 0 ? sMy / v.L0 : Infinity), Q2 = Math.abs(v.QL) + v.nQ * Math.abs(v.QE);
    var QDs = K.v('短期設計用せん断力', 'QDs', Math.min(Q1, Q2), 'kN', 'min(QL + ΣMy/l\', QL + n·QE)（9.6.4）',
      'min(' + (v.L0 > 0 ? f(Q1) : '−') + ', ' + f(Q2) + ')', 'QDs');
    K.judge('n ≧ 1.5（保有水平耐力等を確かめない場合 2.0）', v.nQ >= 1.5 - 1e-9, 'n=' + f(v.nQ));
    var aS = K.v('割増係数（短期）', 'α', rc.alpha(MS1 * 1e6, QDs * 1e3, d, 2), '', '4/(M/(Q·d)+1)、1≦α≦2', '');
    var wft = rc.wft(v.gW, 'S'), pwu = Math.max(0.002, Math.min(0.012, pw));
    var QAS = K.v('短期許容せん断力', 'QAS', b * j * (aS * fsS + 0.5 * wft * (pwu - 0.002)) / 1e3, 'kN', 'b·j·{α·fs + 0.5·wft·(pw − 0.002)}（9.6.6）',
      f(b) + '×' + f(j) + '×{' + f(aS) + '×' + f(fsS) + '+0.5×' + f(wft) + '×(' + f(pwu) + '−0.002)}/1000', 'QAS');
    K.check('短期 せん断', QDs, QAS, 'kN', { key: 'rQS', sym: 'QDs/QAS' });
  }

  C.register({
    id: 'rc_wrc', group: 'RC', no: '3-22', title: '壁式RC造の設計',
    ref: '壁式鉄筋コンクリート造設計・計算規準（2015）6.3.2・9.1・9.2・9.5・9.6・10.1.1（現場打ち）',
    figure: function (v, K) {
      var G = CHART.fig, s = '', out = [], i;
      if (isQ(v)) {
        var ws = String(v.walls || '').split(/[\n;]/).map(function (x) { return x.trim().split(/[,，、\t\s]+/).map(Number); }).filter(function (a) { return a.length >= 2 && a[0] > 0 && a[1] > 0; });
        if (!ws.length) return [{ title: '耐力壁', svg: G.svg(200, 40, G.T(100, 24, '耐力壁を入力')) }];
        var tot = 0, tmax = 0; ws.forEach(function (a) { tot += a[0]; tmax = Math.max(tmax, a[1]); });
        var gap = 14, k = Math.min(0.2, (320 - gap * (ws.length - 1)) / tot), x = 20, y0 = 40;
        ws.forEach(function (a) {
          var w = a[0] * k, h = Math.max(6, a[1] * k * 3);
          s += G.R(x, y0, w, h, { fill: a[0] < 450 ? '#fff' : '#d9dee3', w: 1.2 });
          s += G.T(x + w / 2, y0 + h + 26, a[0] + '×' + a[1], { size: 9, rot: w < 44 ? -60 : 0, a: w < 44 ? 'end' : 'middle' });
          x += w + gap;
        });
        s += G.T(20, 18, '耐力壁 ' + ws.length + ' 枚（平面、厚さ 3 倍、白は 450 未満）', { a: 'start', size: 10, c: '#5d6b77' });
        s += G.T(20, y0 + 100, 'S = ' + v.Si + ' m2、h = ' + v.h + ' mm、' + (v.base === '地階' ? '地階' : '地上 ' + v.nfl + ' 階建の最上階から ' + v.flr + ' 階目'), { a: 'start', size: 10.5 });
        return [{ title: '壁量の検討に入れる耐力壁', svg: G.svg(Math.max(380, x + 10), y0 + 114, s) }];
      }
      if (isW(v)) {
        var l = +v.l || 0, t = +v.t || 0, h = +v.h || 3000;
        var op = v.l0 > 0 && v.h0 > 0 ? [v.l0 / 1000, v.h0 / 1000] : null;
        out.push(G.wall({ l: l / 1000, h: h / 1000, op: op, t: t, Q: 'QE', title: '耐力壁（立面）' }));
        var k2 = 240 / (l || 1), w = l * k2, th = Math.max(14, t * k2 * 2), x0 = 40, y0 = 20, nE = Math.max(0, Math.round(v.nE || 0));
        s += G.R(x0, y0, w, th, { fill: '#f4f1ea', w: 1.4 });
        var r = Math.max(2.5, (rc.dia(String(v.barE || '')) || 16) * k2 / 2);
        for (i = 0; i < Math.min(nE, 6); i++) { var yy = y0 + th * (nE === 1 ? 0.5 : 0.2 + 0.6 * i / (nE - 1)); s += G.C(x0 + (+v.dt || 60) * k2, yy, r, { fill: '#1f2a33', w: 0 }) + G.C(x0 + w - (+v.dt || 60) * k2, yy, r, { fill: '#1f2a33', w: 0 }); }
        s += G.T(x0 + w / 2, y0 + th / 2 + 4, '横筋 ' + v.barH + '@' + v.sH + '（' + (v.dbl || '') + '）', { size: 10 });
        s += G.T(x0 + w / 2, y0 + th + 16, '端部 ' + v.nE + '-' + v.barE + '（各端）', { size: 10, c: '#5d6b77' });
        s += G.dimH(x0, x0 + w, y0 + th + 40, 'l = ' + l) + G.dimV(x0 - 14, y0, y0 + th, 't ' + t);
        out.push({ title: '耐力壁の断面（平面）', svg: G.svg(x0 + w + 40, y0 + th + 52, s) });
        return out;
      }
      var cov = Math.max(10, (+v.dtB || 60) - (rc.dia(String(v.barM || '')) || 19) / 2);
      out.push(G.rcSec({ b: +v.b, D: +v.D, top: +v.nT || 0, bot: +v.nB || 0, dia: v.barM, cover: cov, st: (v.nW || 0) + '-' + v.barW + '@' + v.sW, title: '壁梁の断面' }));
      out.push(G.beam({ sup: 'fixed', L: +v.L0 > 0 ? +v.L0 : undefined, marks: ['左端', '右端'], title: '壁梁（両端 M、内法スパン）' }));
      return out;
    },
    inputs: [
      { key: 'kind', label: '検討', type: 'sel', def: QTY, options: [QTY, WALL, BEAM] },
      { key: 'nfl', label: '地階を除く階数', def: 5, show: isQ },
      { key: 'base', label: '検討する階', type: 'sel', def: '地上階', options: ['地上階', '地階'], show: isQ },
      { key: 'flr', label: '最上階から数えた階', def: 1, show: function (v) { return isQ(v) && v.base !== '地階'; } },
      { key: 'h', label: '鉛直支点間距離（耐力壁の高さ）', sym: 'h', unit: 'mm', def: 3000, show: function (v) { return isQ(v) || isW(v); } },
      { key: 'Si', label: '壁量算定用床面積', sym: 'S', unit: 'm2', def: 85, show: isQ },
      { key: 'Z', label: '地震地域係数', sym: 'Z', def: 1.0, show: isQ },
      { key: 'walls', label: '耐力壁（長さ mm, 厚さ mm）', type: 'text', def: '800,200; 1250,200; 800,200; 1250,200; 800,200; 1250,200; 800,200; 1900,200', note: '1 件ずつ ; で区切る。長さは実長', show: isQ },
      { key: 'W', label: '当該階が支える重量（0 は壁率を出さない）', sym: 'W', unit: 'kN', def: 390, show: isQ },
      { key: 'Ai', label: 'Ai', def: 1.925, show: isQ },

      { key: 't', label: '厚さ', sym: 't', unit: 'mm', def: 200, show: isW },
      { key: 'l', label: '長さ', sym: 'l', unit: 'mm', def: 2740, show: isW },
      { key: 'dt', label: '端部曲げ補強筋の重心（端から）', sym: 'dt', unit: 'mm', def: 63, show: isW },
      { key: 'l0', label: '小開口の内法長さ', sym: 'l0', unit: 'mm', def: 0, show: isW },
      { key: 'h0', label: '小開口の内法高さ', sym: 'h0', unit: 'mm', def: 0, show: isW },
      { key: 'nE', label: '端部曲げ補強筋 本数', unit: '本', def: 2, show: isW },
      { key: 'barE', label: '端部曲げ補強筋 径', type: 'bar', def: 'D16', show: isW },
      { key: 'gE', label: '端部曲げ補強筋 材料', type: 'sel', def: 'SD295', options: GR, show: isW },
      { key: 'dbl', label: '壁筋', type: 'sel', def: 'シングル', options: ['シングル', 'ダブル'], show: isW },
      { key: 'barH', label: '横補強筋 径', type: 'bar', def: 'D10', show: isW },
      { key: 'sH', label: '横補強筋 間隔', unit: 'mm', def: 200, show: isW },
      { key: 'gH', label: '横補強筋 材料', type: 'sel', def: 'SD295', options: GR, show: isW },
      { key: 'NL', label: '長期 軸力（圧縮正）', unit: 'kN', def: 382, show: isW },
      { key: 'ML', label: '長期 曲げ', unit: 'kN·m', def: 0, show: isW },
      { key: 'QL', label: '長期 せん断', unit: 'kN', def: 0, show: isWB },
      { key: 'NE', label: '地震時 軸力', unit: 'kN', def: 0, show: isW },
      { key: 'ME', label: '地震時 曲げ', unit: 'kN·m', def: 76.4, show: isW },
      { key: 'QE', label: '地震時 せん断', unit: 'kN', def: 61.7, show: isWB },
      { key: 'nQ', label: 'QE の割増係数', sym: 'n', def: 2.0, show: isWB },
      { key: 'QDsd', label: '短期設計用せん断力 ΣMy/h\'（0 は n·QE）', unit: 'kN', def: 0, show: isW },

      { key: 'b', label: '幅', sym: 'b', unit: 'mm', def: 200, show: isB },
      { key: 'D', label: 'せい', sym: 'D', unit: 'mm', def: 750, show: isB },
      { key: 'dtB', label: '主筋重心', sym: 'dt', unit: 'mm', def: 85, show: isB },
      { key: 'nT', label: '上端 端部曲げ補強筋 本数', unit: '本', def: 2, show: isB },
      { key: 'nB', label: '下端 端部曲げ補強筋 本数', unit: '本', def: 2, show: isB },
      { key: 'barM', label: '端部曲げ補強筋 径', type: 'bar', def: 'D19', show: isB },
      { key: 'gM', label: '端部曲げ補強筋 材料', type: 'sel', def: 'SD345', options: GR, show: isB },
      { key: 'nW', label: '縦補強筋（あばら筋） 本数', unit: '本', def: 2, show: isB },
      { key: 'barW', label: '縦補強筋 径', type: 'bar', def: 'D10', show: isB },
      { key: 'sW', label: '縦補強筋 間隔', unit: 'mm', def: 200, show: isB },
      { key: 'gW', label: '縦補強筋 材料', type: 'sel', def: 'SD295', options: GR, show: isB },
      { key: 'MLB', label: '長期 曲げ（端部）', unit: 'kN·m', def: 20, show: isB },
      { key: 'MEB', label: '地震時 曲げ（端部）', unit: 'kN·m', def: 80, show: isB },
      { key: 'L0', label: '内法スパン（0 は ΣMy/l\' を使わない）', sym: "l'", unit: 'm', def: 1.8, show: isB },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 21 }
    ],
    calc: function (v, K) {
      if (isQ(v)) calcQty(v, K);
      else if (isW(v)) calcWall(v, K);
      else calcBeam(Object.assign({}, v, { dt: v.dtB, ML: v.MLB, ME: v.MEB }), K);
    },
    excel: [{
      id: 'w4115c5fc', label: 'WRCの設計.xls（1.適応 X 方向 5 階／■4.算定 W01）', sheet: '1.適応',
      set: function (v) {
        var o = {};
        if (isQ(v)) {
          var ws = String(v.walls || '').split(/[\n;]/).map(function (x) { return x.trim(); }).filter(function (x) { return x; }).map(function (x) { return x.split(/[,，、\t\s]+/).map(Number); });
          if (ws.length > 8) throw new Error('エクセルは 1 階 8 枚まで');
          var nf = v.nfl, it = v.flr, base = v.base === '地階';
          var t0 = base ? 180 : nf === 1 ? 120 : nf === 2 ? 150 : it === 1 ? 150 : 180;
          var dv = base ? 18 : nf === 1 ? 25 : 22, tmin = Math.max(t0, v.h / dv);
          for (var i = 0; i < 8; i++) {
            var r = 18 + i, w = ws[i];
            o['E' + r] = 0; o['F' + r] = w ? w[0] : 0; o['L' + r] = w ? w[1] : 0; o['N' + r] = w ? tmin : 0;
          }
          o.D207 = v.Si; o.F207 = base ? 200 : it <= 3 ? 120 : 150; o.K158 = v.Fc; o.K201 = v.Z;
          o.H163 = v.W * 1e3; o.I163 = v.Z; o.J163 = v.Ai;
          return o;
        }
        if (isW(v)) {
          var hb = rc.bar(v.barH);
          return {
            "'■3.断面'!C9": v.t, "'■3.断面'!F10": v.dbl === 'ダブル' ? 2 : 1, "'■3.断面'!G10": hb ? hb.name : v.barH, "'■3.断面'!H10": v.sH,
            "'■4.算定'!F2": 'W01', "'■4.算定'!F8": v.l, "'■4.算定'!J8": v.h, "'■4.算定'!F11": v.Fc, "'■4.算定'!F39": v.QL || 0.01, "'■4.算定'!F42": v.QE, "'■4.算定'!F44": v.nQ
          };
        }
        return o;
      },
      get: [
        { key: 'Lw', cell: 'E207', label: '壁量 Lw' },
        { key: 'Lreq', cell: 'J207', label: '必要壁量' },
        { key: 'Aw25', cell: 'G163', label: '2.5·ΣAw' },
        { key: 'ZWA', cell: 'K163', label: 'Z·W·Ai' },
        { key: 'QDs', cell: "'■4.算定'!F45", label: '耐力壁 QDs' },
        { key: 'QAL', cell: "'■4.算定'!F48", label: '耐力壁 QAL' },
        { key: 'QAS', cell: "'■4.算定'!F54", label: '耐力壁 QAS' }
      ],
      note: 'エクセルの耐力壁 QAL は fs·t·l（j でなく l）、QAS は旧 RC規準 耐震壁の式。壁率に β なし（照合メモ）'
    }]
  });
})();
