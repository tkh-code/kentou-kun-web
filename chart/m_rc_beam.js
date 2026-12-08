/* 3-3 大梁の設計（チャート8 マニュアル 3-3 / RC規準 2024 13条・15条・8条） */
(function () {
  'use strict';
  var C = window.CHART, f = C.f, rc = C.rc;
  var POS = ['左端', '中央', '右端'];

  // エクセル（RC大梁の設計.xls・基礎梁の設計.xlsx 共通様式）への入力。r0=大梁シートの符号の行、u=寸法の単位（1:mm、10:cm）
  function xlSet(v, r0, u, atVal) {
    var nT = function (i) { return v.nT1[i] + v.nT2[i]; }, nB = function (i) { return v.nB1[i] + v.nB2[i]; };
    var bT = rc.bar(v.barT), r1 = r0 + 1, sh = "'大梁'!";
    var o = {};
    o[sh + 'C' + r0] = v.b / u; o[sh + 'C' + r1] = v.D / u; o[sh + 'F' + r0] = v.barT;
    o[sh + 'E' + r0] = nT(0); o[sh + 'G' + r0] = nT(1); o[sh + 'I' + r0] = nT(2);
    o[sh + 'E' + r1] = nB(0); o[sh + 'G' + r1] = nB(1); o[sh + 'I' + r1] = nB(2);
    o[sh + 'K' + r0] = v.nS[0]; o[sh + 'L' + r0] = v.barS; o[sh + 'K' + r1] = v.xS[0];
    // RC大梁の設計.xls は算定表の上端筋断面積が数式でなく値なので入れ直す
    if (atVal) { o.F32 = nT(0) * bT.a / 100; o.H32 = nT(1) * bT.a / 100; o.J32 = nT(2) * bT.a / 100; }
    // エクセルの曲げは「上端引張り＝負」（解析の符号）、せん断は左端も正で入れる（負にすると QS の MIN が符号で誤る）
    Object.assign(o, {
      F3: v.L, F7: v.cov / 10, F24: v.Fc,
      F43: -v.ML[0], H43: v.ML[1], J43: -v.ML[2], F44: v.QL[0], H44: 0, J44: v.QL[2],
      F46: v.ME[0], H46: v.ME[1], J46: v.ME[2], F47: Math.max(v.QE[0], v.QE[2]), H47: Math.max(v.QE[0], v.QE[2]), J47: Math.max(v.QE[0], v.QE[2]),
      F48: v.Lf[0], J48: v.Lf[2], F51: v.n1
    });
    return o;
  }
  function xlGet(qal) {
    return [
      { key: 'MaLT_l', cell: 'F66', label: '左端 長期許容曲げ（上端）' },
      { key: 'MaST_l', cell: 'F77', label: '左端 短期許容曲げ（上端）' },
      { key: 'MaSB_l', cell: 'F88', label: '左端 短期許容曲げ（下端）' },
      { key: 'MaLB_c', cell: 'H66', label: '中央 長期許容曲げ（下端）' },
      { key: 'QAL_l', cell: qal || 'F92', label: '左端 長期許容せん断（エクセルは左右共通）' },
      { key: 'QS', cell: 'F56', label: '短期設計せん断力' },
      { key: 'QAS_l', cell: 'F97', label: '左端 短期許容せん断' },
      { key: 'MyT_l', cell: 'F52', label: '左端 上端 My' }
    ];
  }

  C.register({
    id: 'rc_beam', group: 'RC', no: '3-3', title: '大梁の設計',
    ref: 'RC規準（2024）13条・15条（15.1〜15.9）・8条／チャート8 マニュアル 3-3',
    figure: function (v) {
      var G = CHART.fig, sec = function (i, t) { return G.rcSec({ b: v.b, D: v.D, top: [v.nT1[i], v.nT2[i]], bot: [v.nB1[i], v.nB2[i]], dia: v.barT, diaB: v.barB, st: v.nS[i] + '-' + v.barS + '@' + v.xS[i], cover: v.cov, title: t }); };
      return [G.beam({ sup: 'cont', L: v.L, marks: POS, M: { vals: v.ML, label: '長期の曲げモーメント ML（kN·m）' }, title: '梁のモデル（両端：柱）' }), sec(0, '端部の断面（左端）'), sec(1, '中央の断面')];
    },
    // 簡潔な計算書：断面・配筋を 1 行ずつにまとめる（左端・中央・右端）
    short: {
      hide: ['b', 'D', 'barT', 'nT1', 'nT2', 'barB', 'nB1', 'nB2', 'barS', 'nS', 'xS'],
      rows: function (v, pos) {
        var j = function (q) { return POS.indexOf(q); };
        var bars = function (n1, n2, d, q) { var a = n1[j(q)], b = n2[j(q)]; return (b > 0 ? a + '/' + b : a) + '-' + d; };
        return [
          ['B×D mm', pos.map(function () { return v.b + '×' + v.D; })],
          ['主筋 上', pos.map(function (q) { return bars(v.nT1, v.nT2, v.barT, q); })],
          ['主筋 下', pos.map(function (q) { return bars(v.nB1, v.nB2, v.barB, q); })],
          ['ST', pos.map(function (q) { return v.nS[j(q)] + '-' + v.barS + '@' + v.xS[j(q)]; })]
        ];
      }
    },
    inputs: [
      { h: '断面' },
      { key: 'b', label: '梁幅', sym: 'B', unit: 'mm', def: 400 },
      { key: 'D', label: '梁せい', sym: 'D', unit: 'mm', def: 750 },
      { h: '応力（端部は上引張り・中央は下引張りを正）' },
      { key: 'ML', label: '長期 曲げ', sym: 'ML', unit: 'kN·m', def: [150, 100, 150], cols: POS },
      { key: 'ME', label: '地震時 曲げ', sym: 'ME', unit: 'kN·m', def: [250, 0, 250], cols: POS, note: '正で入力' },
      { key: 'QL', label: '長期 せん断', sym: 'QL', unit: 'kN', def: [120, 0, 120], cols: POS, note: '正で入力' },
      { key: 'QE', label: '地震時 せん断', sym: 'QE', unit: 'kN', def: [0, 0, 0], cols: POS, note: '0 のとき (ME左+ME右)/L' },
      { key: 'L', label: '部材長', note: '節点間', sym: 'L', unit: 'm', def: 7.0 },
      { key: 'Lf', label: '計算位置', note: '節点からフェイスまで', sym: 'Lf', unit: 'm', def: [0.4, 0, 0.4], cols: POS },
      { h: '主筋・スタラップ' },
      { key: 'barT', label: '上端筋 径', type: 'bar', def: 'D22' },
      { key: 'nT1', label: '上端筋 1段筋 本数', unit: '本', def: [4, 2, 4], cols: POS },
      { key: 'nT2', label: '上端筋 2段筋 本数', unit: '本', def: [2, 0, 2], cols: POS },
      { key: 'barB', label: '下端筋 径', type: 'bar', def: 'D22' },
      { key: 'nB1', label: '下端筋 1段筋 本数', unit: '本', def: [3, 4, 3], cols: POS },
      { key: 'nB2', label: '下端筋 2段筋 本数', unit: '本', def: [0, 0, 0], cols: POS },
      { key: 'barS', label: 'スタラップ 径', type: 'bar', def: 'D10' },
      { key: 'nS', label: 'スタラップ 本数', unit: '本', def: [2, 2, 2], cols: POS },
      { key: 'xS', label: 'スタラップ ピッチ', unit: 'mm', def: [150, 200, 150], cols: POS },
      { key: 'gM', label: '主筋 材料', type: 'sel', def: 'auto', options: [{ v: 'auto', l: '径で自動（D16以下 SD295・D19以上 SD345）' }, 'SD295', 'SD345', 'SD390', 'SD490'] },
      { key: 'gS', label: 'スタラップ 材料', type: 'sel', def: 'SD295', options: ['SD295', 'SD345', 'SD390'] },
      { h: '材料・かぶり' },
      { key: 'Fc', label: 'コンクリート', sym: 'Fc', unit: 'N/mm2', def: 24 },
      { key: 'conc', label: 'コンクリート種別', type: 'sel', def: '普通', options: ['普通', '軽量'] },
      { key: 'cov', label: 'スタラップのかぶり厚', sym: 'do', unit: 'mm', def: 40 },
      { key: 'dtIn', label: 'dt を直接入力する', type: 'sel', def: '0', options: [{ v: '0', l: 'しない（かぶりと径から計算）' }, { v: '1', l: 'する' }] },
      { key: 'dt', label: 'dt（直接入力）', sym: 'dt', unit: 'mm', def: [80, 80, 80], cols: POS, show: function (v) { return v.dtIn === '1'; } },
      { h: 'その他の設定' },
      { key: 'short', label: '短期応力を考慮', type: 'sel', def: '1', options: [{ v: '1', l: '考慮する' }, { v: '0', l: '考慮しない' }] },
      { key: 'mpos', label: '地震時の断面計算位置', type: 'sel', def: 'face', options: [{ v: 'face', l: '部材フェイス' }, { v: 'node', l: '節点' }] },
      { key: 'qs', label: '短期の設計せん断力', type: 'sel', def: '3', options: [{ v: '1', l: '1. QL + n1·QE（安全性の確保）' }, { v: '2', l: '2. QL + n2·Qy（安全性の確保）' }, { v: '3', l: '3. 1・2 の小さい方（安全性の確保）' }, { v: '4', l: '4. 損傷制御' }] },
      { key: 'n1', label: 'QE の割増し率', sym: 'n1', def: 2.0 },
      { key: 'n2', label: 'Qy の割増し率', sym: 'n2', def: 1.1 },
      { key: 'kSy', label: 'My の σy（規格降伏点に対する倍率）', sym: 'σy/Fy', def: 1.1 },
      { key: 'nSlab', label: 'My に算入するスラブ筋の本数（上端）', unit: '本', def: 0 },
      { key: 'barSlab', label: 'スラブ筋 径', type: 'bar', def: 'D10' },
      { key: 'crackL', label: '長期のせん断ひび割れ', type: 'sel', def: 'allow', options: [{ v: 'allow', l: '許容する（15.2）' }, { v: 'no', l: '許容しない（15.1）' }] },
      { key: 'alw', label: '常に短期の許容応力度を使用', type: 'sel', def: '0', options: [{ v: '0', l: 'しない' }, { v: '1', l: 'する' }] }
    ],
    calc: function (v, K) {
      if (v.b <= 0 || v.D <= 0) K.stop('B・D を入力');
      if (v.conc !== '普通') K.stop('軽量コンクリートは未対応');
      var bT = rc.bar(v.barT), bB = rc.bar(v.barB), bS = rc.bar(v.barS);
      if (!bT || !bB || !bS) K.stop('鉄筋径は D10〜D51');
      var gT = v.gM === 'auto' ? rc.autoGrade(bT.name) : v.gM, gB = v.gM === 'auto' ? rc.autoGrade(bB.name) : v.gM;
      if (!rc.STEEL[gT] || !rc.STEEL[gB] || !rc.STEEL[v.gS]) K.stop('鉄筋材料が未対応');
      for (var i = 0; i < 3; i++) {
        if (v.ME[i] < 0 || v.QL[i] < 0 || v.QE[i] < 0) K.stop('ME・QL・QE は正で入力（' + POS[i] + '）');
        if (v.nT1[i] < 0 || v.nT2[i] < 0 || v.nB1[i] < 0 || v.nB2[i] < 0) K.stop('主筋本数が負');
        if (v.nT2[i] > v.nT1[i] || v.nB2[i] > v.nB1[i]) K.stop('2段筋が 1段筋より多い配筋は未対応（' + POS[i] + '）');
      }
      var b = v.b, D = v.D, Fc = v.Fc, n = rc.n(Fc), useS = v.short === '1';
      var TL = v.alw === '1' ? 'S' : 'L';

      K.h('材料・許容応力度（RC規準 表5.1・6.1・6.2）');
      K.v('ヤング係数比', 'n', n, '', '表5.1', 'Fc=' + f(Fc));
      var fcL = K.v('コンクリート 長期許容圧縮', 'fc', rc.fc(Fc, TL), 'N/mm2', TL === 'S' ? '2Fc/3' : 'Fc/3', f(Fc) + (TL === 'S' ? '×2/3' : '/3'));
      var fcS = K.v('コンクリート 短期許容圧縮', 'fc', rc.fc(Fc, 'S'), 'N/mm2', '2Fc/3', f(Fc) + '×2/3');
      var fsL = K.v('コンクリート 長期許容せん断', 'fs', rc.fs(Fc, TL), 'N/mm2', 'min(Fc/30, 0.49+Fc/100)' + (TL === 'S' ? '×1.5' : ''), 'min(' + f(Fc / 30) + ', ' + f(0.49 + Fc / 100) + ')', 'fsL');
      var fsS = K.v('コンクリート 短期許容せん断', 'fs', rc.fs(Fc, 'S'), 'N/mm2', '1.5×min(Fc/30, 0.49+Fc/100)', '', 'fsS');
      var ftTL = rc.ft(gT, bT.name, TL), ftTS = rc.ft(gT, bT.name, 'S'), ftBL = rc.ft(gB, bB.name, TL), ftBS = rc.ft(gB, bB.name, 'S');
      K.txt('主筋', '上端 ' + bT.name + '（' + gT + '） ft = ' + ftTL + ' / ' + ftTS + '、下端 ' + bB.name + '（' + gB + '） ft = ' + ftBL + ' / ' + ftBS + ' N/mm2（長期/短期）');
      var wftL = rc.wft(v.gS, TL), wftS = rc.wft(v.gS, 'S', v.qs === '4');
      K.txt('スタラップ', bS.name + '（' + v.gS + '） wft = ' + wftL + ' / ' + wftS + ' N/mm2（長期/短期）');

      // ---- dt = do + Ds + Dm/2 + ⊿（マニュアル 3-3）。段の芯々は 最外径 + あき max(25, 1.5d)
      function dtOf(bar, n1, n2) {
        var s = bar.od + Math.max(25, 1.5 * bar.d);
        var dl = n1 + n2 > 0 ? s * n2 / (n1 + n2) : 0;
        return { dt: v.cov + bS.od + bar.od / 2 + dl, s: s, dl: dl };
      }

      // ---- 応力（短期）
      var QE = Math.max(v.QE[0], v.QE[2]);
      var QEc = QE;
      if (useS) {
        K.h('短期の設計応力');
        if (QE === 0 && (v.ME[0] > 0 || v.ME[2] > 0)) {
          if (!(v.L > 0)) K.stop('部材長 L を入力');
          QEc = K.v('地震時せん断力', 'QE', (v.ME[0] + v.ME[2]) / v.L, 'kN', '(ME左 + ME右)/L', '(' + f(v.ME[0]) + '+' + f(v.ME[2]) + ')/' + f(v.L), 'QE');
        } else K.v('地震時せん断力（左右端の大きい方）', 'QE', QE, 'kN', 'max(QE左, QE右)', '', 'QE');
      }
      var MEd = [0, 0, 0];
      for (i = 0; i < 3; i++) {
        if (!useS) break;
        if (i !== 1 && v.mpos === 'face' && v.Lf[i] > 0) {
          MEd[i] = K.v(POS[i] + ' 地震時曲げ（フェイス位置）', "ME'", Math.max(0, v.ME[i] - QEc * v.Lf[i]), 'kN·m', 'ME − QE·Lf', f(v.ME[i]) + '−' + f(QEc) + '×' + f(v.Lf[i]));
        } else MEd[i] = v.ME[i];
      }

      // ---- 位置ごとの設計
      var sec = [], dmin = Infinity, MLmax = 0, MSmax = 0;
      for (i = 0; i < 3; i++) {
        var end = i !== 1, ML = v.ML[i];
        // 引張側：端部は ML>0 で上端、中央は ML>0 で下端
        var LtopM = end ? Math.max(ML, 0) : Math.max(-ML, 0), LbotM = end ? Math.max(-ML, 0) : Math.max(ML, 0);
        var StopM = 0, SbotM = 0;
        if (useS) {
          var sgnTop = end ? ML : -ML; // 上引張りを正とした長期曲げ
          StopM = Math.max(0, sgnTop + MEd[i]); SbotM = Math.max(0, -sgnTop + MEd[i]);
        }
        var aT = (v.nT1[i] + v.nT2[i]) * bT.a, aB = (v.nB1[i] + v.nB2[i]) * bB.a;
        var dT = dtOf(bT, v.nT1[i], v.nT2[i]), dB = dtOf(bB, v.nB1[i], v.nB2[i]);
        var topGov = Math.max(LtopM, StopM) >= Math.max(LbotM, SbotM);
        sec.push({ ML: ML, LtopM: LtopM, LbotM: LbotM, StopM: StopM, SbotM: SbotM, aT: aT, aB: aB, dT: dT, dB: dB, topGov: topGov });
        MLmax = Math.max(MLmax, Math.abs(ML));
        if (end) MSmax = Math.max(MSmax, StopM, SbotM);
      }

      var outM = {};
      for (i = 0; i < 3; i++) {
        var s = sec[i], P = POS[i], k = ['l', 'c', 'r'][i];
        K.h(P + '：曲げ（RC規準 13条）');
        var dt;
        if (v.dtIn === '1') dt = K.v('dt（直接入力）', 'dt', v.dt[i], 'mm');
        else {
          var g = s.topGov ? s.dT : s.dB, bar = s.topGov ? bT : bB;
          dt = K.v('dt（' + (s.topGov ? '上端' : '下端') + '）', 'dt', g.dt, 'mm', 'do + Ds + Dm/2 + ⊿',
            f(v.cov) + '+' + f(bS.od) + '+' + f(bar.od) + '/2+' + f(g.dl) + (g.dl ? '（⊿=2段筋本数/全本数×' + f(g.s) + '）' : ''));
        }
        var d = K.v('有効せい', 'd', D - dt, 'mm', 'D − dt', f(D) + '−' + f(dt), 'd_' + k);
        if (d <= dt) K.stop(P + '：d ≦ dt');
        var j = 7 / 8 * d;
        s.d = d; s.j = j; s.dt = dt;
        if (i !== 1) dmin = Math.min(dmin, d);
        var dc1 = dt / d;

        // 上端引張り・下端引張りそれぞれの Ma
        var sides = [{ nm: '上端引張り', at: s.aT, ac: s.aB, ftL: ftTL, ftS: ftTS, Lm: s.LtopM, Sm: s.StopM, tag: 'T' },
          { nm: '下端引張り', at: s.aB, ac: s.aT, ftL: ftBL, ftS: ftBS, Lm: s.LbotM, Sm: s.SbotM, tag: 'B' }];
        sides.forEach(function (sd) {
          var needL = sd.Lm > 0, needS = useS && sd.Sm > 0;
          if (!needL && !needS) return;
          if (!(sd.at > 0)) { K.judge(P + ' ' + sd.nm + '：引張鉄筋', false, '引張側の主筋がない'); return; }
          var pt = sd.at / (b * d), gam = sd.ac / sd.at;
          K.v(P + ' ' + sd.nm + ' 引張鉄筋比', 'pt', pt * 100, '%', 'at/(b·d)', f(sd.at) + '/(' + f(b) + '×' + f(d) + ')×100', 'pt' + sd.tag + '_' + k);
          K.v('複筋比', 'γ', gam, '', 'ac/at', f(sd.ac) + '/' + f(sd.at));
          [['L', needL, sd.Lm, sd.ftL, fcL, '長期'], ['S', needS, sd.Sm, sd.ftS, fcS, '短期']].forEach(function (t) {
            if (!t[1]) return;
            var r = rc.rectC(pt, gam, dc1, n, t[3], t[4]);
            K.v(t[5] + ' 中立軸比', 'xn1', r.xn1, '', 'n·pt{√((1+γ)²+2(1+γ·dc1)/(n·pt)) − (1+γ)}', 'dc1=' + f(dc1));
            K.v(t[5] + ' 係数 C1（引張鉄筋）', 'C1', r.C1, 'N/mm2', 'pt·ft/(3(1−xn1))·{(1−xn1)(3−xn1)+γ(xn1−dc1)(xn1−3dc1)}', 'ft=' + f(t[3]));
            K.v(t[5] + ' 係数 C2（圧縮縁）', 'C2', r.C2, 'N/mm2', 'n·pt·fc/(3xn1)·{…}', 'fc=' + f(t[4]));
            var Ma = K.v(P + ' ' + sd.nm + ' ' + t[5] + '許容曲げ', 'Ma', r.C * b * d * d / 1e6, 'kN·m', 'min(C1,C2)·b·d²', f(r.C) + '×' + f(b) + '×' + f(d) + '²', 'Ma' + t[0] + sd.tag + '_' + k);
            K.check(P + ' ' + sd.nm + ' ' + t[5] + ' 曲げ', t[2], Ma, 'kN·m', { key: 'rM' + t[0] + sd.tag + '_' + k, sym: 'M' + t[0] + '/Ma' });
          });
        });
        if (useS) outM[k] = s;
      }

      // ---- せん断（RC規準 15条）
      var dS = dmin === Infinity ? sec[1].d : dmin;
      var QLmax = Math.max(v.QL[0], v.QL[2]);
      K.h('せん断：長期（RC規準 15条 ' + (v.crackL === 'no' ? '(15.1)' : '(15.2)') + '）');
      var aL = K.v('割増係数', 'αL', rc.alpha(MLmax * 1e6, QLmax * 1e3, dS), '',
        '4/(M/(Q·d)+1)、1≦α≦2', '4/(' + f(MLmax) + 'e6/(' + f(QLmax) + 'e3×' + f(dS) + ')+1)', 'aL');
      var Qy = null, QS = null, ends = [0, 2];
      ends.forEach(function (i2) {
        var s = sec[i2], P = POS[i2], k = ['l', 'c', 'r'][i2];
        var pw = (v.nS[i2] * bS.a) / (b * v.xS[i2]);
        if (!(v.xS[i2] > 0)) K.stop(P + '：スタラップピッチを入力');
        s.pw = K.v(P + ' せん断補強筋比', 'pw', pw * 100, '%', 'aw/(b·x)', f(v.nS[i2] * bS.a) + '/(' + f(b) + '×' + f(v.xS[i2]) + ')×100', 'pw_' + k) / 100;
        K.judge(P + ' pw ≧ 0.2%（RC規準 15条 2(4)）', pw >= 0.002 - 1e-9, f(pw * 100) + '%');
        if (v.QL[i2] <= 0) return;
        var QAL;
        if (v.crackL === 'no') QAL = K.v(P + ' 長期許容せん断力', 'QAL', b * s.j * aL * fsL / 1e3, 'kN', 'b·j·α·fs（15.1）', f(b) + '×' + f(s.j) + '×' + f(aL) + '×' + f(fsL), 'QAL_' + k);
        else {
          var pwL = Math.min(pw, 0.006);
          QAL = K.v(P + ' 長期許容せん断力', 'QAL', b * s.j * (aL * fsL + 0.5 * wftL * Math.max(0, pwL - 0.002)) / 1e3, 'kN',
            'b·j{α·fs + 0.5·wft(pw−0.002)}（15.2、pw≦0.6%）', f(b) + '×' + f(s.j) + '×{' + f(aL) + '×' + f(fsL) + '+0.5×' + f(wftL) + '×(' + f(pwL) + '−0.002)}', 'QAL_' + k);
        }
        K.check(P + ' 長期 せん断', v.QL[i2], QAL, 'kN', { key: 'rQL_' + k, sym: 'QL/QAL' });
      });

      if (useS) {
        K.h('せん断：短期（RC規準 15条 ' + (v.qs === '4' ? '損傷制御 (15.3)(15.4)' : '安全性の確保 (15.5)') + '）');
        if (v.qs === '4') {
          QS = K.v('短期設計せん断力', 'QD', QLmax + QEc, 'kN', 'QL + QE（15.4）', f(QLmax) + '+' + f(QEc), 'QS');
        } else {
          var Q1 = null, Q2 = null;
          if (v.qs === '1' || v.qs === '3') Q1 = K.v('割増しによる設計せん断力', 'QD1', QLmax + v.n1 * QEc, 'kN', 'QL + n1·QE（15.9）', f(QLmax) + '+' + f(v.n1) + '×' + f(QEc), 'QS1');
          if (v.qs === '2' || v.qs === '3') {
            if (!(v.L > 0)) K.stop('部材長 L を入力');
            var Lin = K.v('内のり長さ', "L'", v.L - v.Lf[0] - v.Lf[2], 'm', 'L − Lf左 − Lf右', f(v.L) + '−' + f(v.Lf[0]) + '−' + f(v.Lf[2]));
            if (Lin <= 0) K.stop("L' ≦ 0");
            var sl = rc.bar(v.barSlab); if (v.nSlab > 0 && !sl) K.stop('スラブ筋の径は D10〜D51');
            var aSl = v.nSlab > 0 ? v.nSlab * sl.a : 0;
            var my = {};
            [0, 2].forEach(function (i2) {
              var s = sec[i2], P = POS[i2];
              var syT = v.kSy * rc.FY[gT], syB = v.kSy * rc.FY[gB];
              my['T' + i2] = K.v(P + ' 上端引張り My', 'My', 0.9 * (s.aT * syT + aSl * v.kSy * 295) * s.d / 1e6, 'kN·m', '0.9·at·σy·d（解15.14）',
                '0.9×(' + f(s.aT) + '×' + f(syT) + (aSl ? '+' + f(aSl) + '×' + f(v.kSy * 295) : '') + ')×' + f(s.d), 'MyT_' + (i2 ? 'r' : 'l'));
              my['B' + i2] = K.v(P + ' 下端引張り My', 'My', 0.9 * s.aB * syB * s.d / 1e6, 'kN·m', '0.9·at·σy·d', '0.9×' + f(s.aB) + '×' + f(syB) + '×' + f(s.d), 'MyB_' + (i2 ? 'r' : 'l'));
            });
            if (aSl) K.note('スラブ筋の σy は SD295 の値');
            var sMy = Math.max(my.T0 + my.B2, my.B0 + my.T2);
            Qy = K.v('メカニズム時のせん断力', 'Qy', sMy / Lin, 'kN', 'max(My上左+My下右, My下左+My上右)/L\'', f(sMy) + '/' + f(Lin), 'Qy');
            Q2 = K.v('メカニズムによる設計せん断力', 'QD2', QLmax + v.n2 * Qy, 'kN', 'QL + n2·Qy（15.7）', f(QLmax) + '+' + f(v.n2) + '×' + f(Qy), 'QS2');
          }
          QS = K.v('短期設計せん断力', 'QD', Q1 == null ? Q2 : Q2 == null ? Q1 : Math.min(Q1, Q2), 'kN', v.qs === '3' ? 'min(QD1, QD2)' : '', '', 'QS');
          if (Q1 != null && QS === Q1) K.judge('n1 ≧ 1.5（15条 2(3)）', v.n1 >= 1.5 - 1e-9, 'n1=' + f(v.n1));
        }
        var aS = K.v('短期 割増係数', 'αS', rc.alpha(MSmax * 1e6, QS * 1e3, dS), '', '4/(M/(Q·d)+1)、1≦α≦2', '4/(' + f(MSmax) + 'e6/(' + f(QS) + 'e3×' + f(dS) + ')+1)', 'aS');
        ends.forEach(function (i2) {
          var s = sec[i2], P = POS[i2], k = ['l', 'c', 'r'][i2];
          var pwS = Math.min(s.pw, 0.012), QAS;
          if (s.pw > 0.012) K.note(P + '：pw は 1.2% で計算');
          if (v.qs === '4') QAS = K.v(P + ' 短期許容せん断力', 'QAS', b * s.j * (2 / 3 * aS * fsS + 0.5 * wftS * Math.max(0, pwS - 0.002)) / 1e3, 'kN',
            'b·j{2/3·α·fs + 0.5·wft(pw−0.002)}（15.3）', f(b) + '×' + f(s.j) + '×{2/3×' + f(aS) + '×' + f(fsS) + '+0.5×' + f(wftS) + '×(' + f(pwS) + '−0.002)}', 'QAS_' + k);
          else QAS = K.v(P + ' 短期許容せん断力', 'QAS', b * s.j * (aS * fsS + 0.5 * wftS * Math.max(0, pwS - 0.002)) / 1e3, 'kN',
            'b·j{α·fs + 0.5·wft(pw−0.002)}（15.5）', f(b) + '×' + f(s.j) + '×{' + f(aS) + '×' + f(fsS) + '+0.5×' + f(wftS) + '×(' + f(pwS) + '−0.002)}', 'QAS_' + k);
          K.check(P + ' 短期 せん断', QS, QAS, 'kN', { key: 'rQS_' + k, sym: 'QS/QAS' });
        });
      }

      // ---- ひび割れモーメント
      K.h('ひび割れモーメント（RC規準 8条 (解8.19)）');
      for (i = 0; i < 3; i++) {
        var s2 = sec[i], k2 = ['l', 'c', 'r'][i];
        var top = s2.topGov, at = top ? s2.aT : s2.aB, ac = top ? s2.aB : s2.aT;
        if (!(at > 0)) continue;
        var m = rc.mcr(b, D, Fc, n, at / (b * D), ac / at, s2.dt / D, s2.dt / D);
        K.v(POS[i] + ' 中立軸比', 'g1', m.g1, '', '{0.5 + n·pt(1 − dt1 + dc1·γ)}/{1 + n·pt(1+γ)}', 'pt=at/(bD)=' + f(at / (b * D)));
        K.v('係数', 'φ', m.phi, '', '12(1/3 − g1 + g1²) + 12·n·pt{(1 − g1 − dt1)² + (g1 − dc1)²γ}');
        K.v('等価断面係数', 'Ze', m.Ze, 'mm3', 'φ·I0/((1−g1)D)');
        K.v(POS[i] + ' ひび割れモーメント（' + (top ? '上端' : '下端') + '引張り）', 'Mcr', m.Mcr / 1e6, 'kN·m', '0.56√Fc·Ze', '0.56×√' + f(Fc) + '×' + f(m.Ze), 'Mcr_' + k2);
      }
    },
    excel: [{
      id: 'w08a371e4', label: 'RC大梁の設計.xls', sheet: '算定表',
      set: function (v) { return xlSet(v, 10, 1, true); }, get: xlGet(),
      note: 'pt・n・fs・dt・QS の求め方が違う（照合メモ）'
    }, {
      id: 'wfe9f30cf', label: '基礎梁の設計.xlsx', sheet: '算定表(1)',
      set: function (v) { return xlSet(v, 8, 10, false); }, get: xlGet('H92'),
      note: 'RC大梁の設計.xls と同じ様式'
    }]
  });
})();
