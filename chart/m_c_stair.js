/* 共通 階段の設計（長期）
 * RC：1方向スラブ階段・2辺固定スラブ階段は単純梁、片持ちスラブ階段は片持ち梁として、計算幅 B の帯で検定。
 *   Ma = at·ft·j、Qa = b·j·fs（RC規準 13条・15条、j = 7d/8）、δ = 弾性たわみ（全断面、Ec は RC規準 表5.1 の式）× 変形倍率。
 * 鉄骨：ささら桁を単純梁、荷重は W·B/本数。段板で横座屈が拘束されるとして fb = ft（S規準 5.1）。
 * 未対応：折板・螺旋階段、踊場の支持条件の詳細、短期荷重。
 */
(function () {
  'use strict';
  var f = CHART.f, rc = CHART.rc, S = CHART.steel;
  var TYPE = ['1方向スラブ階段', '2辺固定スラブ階段', '片持ちスラブ階段', '鉄骨ささら桁'];
  var isRC = function (v) { return v.type !== TYPE[3]; };
  var isS = function (v) { return v.type === TYPE[3]; };

  CHART.register({
    id: 'c_stair', group: '共通', no: '共通-7', title: '階段の設計',
    ref: 'RC規準（13条・15条・表5.1）、S規準 2005（5.1）',
    inputs: [
      { h: '形式' },
      { key: 'type', label: '階段の種類', type: 'sel', options: TYPE, def: '片持ちスラブ階段' },
      { key: 'L', label: 'スパン（片持ちは出の長さ）', sym: 'L', unit: 'mm', def: 1600 },
      { key: 'B', label: '計算幅（片持ちは 1 段の幅）', sym: 'B', unit: 'mm', def: 250 },
      { key: 'W1', label: '設計用荷重（床用）', sym: 'W1', unit: 'N/m2', def: 9400 },
      { key: 'W2', label: '設計用荷重（変形用）', sym: 'W2', unit: 'N/m2', def: 8000 },
      { h: 'RC' },
      { key: 't', label: 'スラブ厚', sym: 't', unit: 'mm', def: 180, show: isRC },
      { key: 'dt', label: '引張鉄筋の重心までの距離', sym: 'dt', unit: 'mm', def: 30, show: isRC },
      { key: 'Fc', label: 'コンクリートの設計基準強度', sym: 'Fc', unit: 'N/mm2', def: 24, show: isRC },
      { key: 'bar', label: '主筋', type: 'bar', def: 'D16', show: isRC },
      { key: 'nb', label: '計算幅内の主筋の本数', unit: '本', def: 1, show: isRC },
      { key: 'grade', label: '主筋の鋼種', type: 'sel', options: ['自動', 'SD295', 'SD345', 'SD390', 'SD490'], def: '自動', show: isRC },
      { key: 'cr', label: '長期たわみの倍率', def: 8, show: isRC },
      { h: '鉄骨' },
      { key: 'skind', label: 'ささら桁の断面', type: 'sel', options: ['平鋼', '形鋼'], def: '平鋼', show: isS },
      { key: 'ft_', label: '平鋼の板厚', unit: 'mm', def: 16, show: function (v) { return isS(v) && v.skind === '平鋼'; } },
      { key: 'fh', label: '平鋼のせい', unit: 'mm', def: 250, show: function (v) { return isS(v) && v.skind === '平鋼'; } },
      { key: 'sec', label: '形鋼', type: 'sec', kinds: ['H', 'CH', 'LC', 'BOX', 'PIPE'], def: '[-250x90x9x13', show: function (v) { return isS(v) && v.skind === '形鋼'; } },
      { key: 'mat', label: '鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SS400', show: isS },
      { key: 'ns', label: 'ささら桁の本数', unit: '本', def: 2, show: isS },
      { h: 'たわみ' },
      { key: 'dlim', label: 'たわみの制限 δ/L ≦ 1/', def: 250 }
    ],
    figure: function (v, K) {
      var G = CHART.fig, nf = function (x) { return String(+(+x).toPrecision(5)); }, out = [], rcb = isRC(v);
      var sup = v.type === TYPE[2] ? 'cant' : v.type === TYPE[1] ? 'fixed' : 'simple';
      var ns = isS(v) ? Math.max(1, Math.round(v.ns) || 1) : 1, w1 = v.W1 * v.B / ns / 1e6;
      var bo = G.beam({
        sup: sup, L: nf(v.L / 1000), w: 'w1 = ' + nf(w1) + ' kN/m（W1 = ' + nf(v.W1) + ' N/m2 × B = ' + nf(v.B) + ' mm' + (isS(v) ? ' ÷ ' + ns + ' 本' : '') + '）', marks: sup === 'cant' ? ['固定端', '自由端'] : ['', '中央', ''],
        title: (rcb ? '階段スラブ（幅 B の帯）' : 'ささら桁 1 本') + 'のモデル（' + v.type + (sup === 'fixed' ? '、計算は単純梁' : '') + '）'
      });
      out.push(bo);
      var s = '', x0 = 60, y0 = 24, W = 340;
      if (rcb) {
        var bar = rc.bar(v.bar), dia = bar ? bar.name : 'D16', n1 = Math.max(1, Math.round(v.nb) || 1);
        var o = { b: v.B, D: v.t, dia: dia, cover: Math.max(10, v.dt - (rc.dia ? rc.dia(dia) : 16) / 2), title: '計算幅の断面（B × t、引張側に主筋 ' + n1 + ' 本）' };
        if (sup === 'cant') o.top = n1; else o.bot = n1;
        out.push(G.rcSec(o));
      } else if (v.skind === '平鋼') {
        var tp = v.ft_, h = v.fh, k = Math.min(110 / Math.max(tp, 1), 170 / Math.max(h, 1), 3), w = tp * k, hh = h * k;
        s += G.R(x0, y0, w, hh, { fill: '#dfe5ea' }) + G.dimH(x0, x0 + w, y0 + hh + 22, 't = ' + nf(tp)) + G.dimV(x0 - 18, y0, y0 + hh, 'h = ' + nf(h)) + G.T(x0 + w + 16, y0 + hh / 2, '平鋼 ' + nf(tp) + '×' + nf(h) + '（' + v.mat + '）', { a: 'start', size: 10.5 });
        out.push({ title: 'ささら桁の断面（平鋼）', svg: G.svg(W + 60, y0 + hh + 36, s) });
      } else out.push(G.steelSec(v.sec, 'ささら桁の断面（' + v.mat + '）'));
      return out;
    },
    calc: function (v, K) {
      var L = v.L, B = v.B, cant = v.type === TYPE[2];
      if (!(L > 0 && B > 0 && v.W1 > 0)) K.stop('L・B・W1 を入力');
      var w1, w2, M, Q, d0;
      if (isRC(v)) {
        w1 = v.W1 * B / 1e6; w2 = v.W2 * B / 1e6;   // N/mm
        K.h('応力（' + (cant ? '片持ち梁' : '単純梁') + '、幅 B）');
        if (v.type === TYPE[1]) K.note('2辺固定スラブ階段も単純梁として中央の曲げを求める（端部の固定曲げは見込まない）');
        K.v('荷重', 'w1', w1, 'N/mm', 'W1·B', f(v.W1) + '×' + f(B) + '/10⁶');
        if (cant) {
          M = K.v('設計曲げモーメント', 'M', w1 * L * L / 2 / 1e6, 'kN·m', 'w1·L²/2', f(w1) + '×' + f(L) + '²/2', 'M');
          Q = K.v('設計せん断力', 'Q', w1 * L / 1e3, 'kN', 'w1·L', f(w1) + '×' + f(L), 'Q');
        } else {
          M = K.v('設計曲げモーメント', 'M', w1 * L * L / 8 / 1e6, 'kN·m', 'w1·L²/8', f(w1) + '×' + f(L) + '²/8', 'M');
          Q = K.v('設計せん断力', 'Q', w1 * L / 2 / 1e3, 'kN', 'w1·L/2', f(w1) + '×' + f(L) + '/2', 'Q');
        }
        var t = v.t, bar = rc.bar(v.bar);
        if (!(t > v.dt && v.dt > 0)) K.stop('スラブ厚・dt が不正');
        if (!bar) K.stop('主筋の径を読めません');
        if (!(v.nb > 0)) K.stop('主筋の本数を入力');
        var grade = v.grade === '自動' ? rc.autoGrade(bar.name) : v.grade;
        K.h('長期許容耐力（RC規準）');
        var d = K.v('有効せい', 'd', t - v.dt, 'mm', 't − dt', f(t) + ' − ' + f(v.dt));
        var j = K.v('応力中心距離', 'j', 7 * d / 8, 'mm', '7d/8', '7×' + f(d) + '/8');
        var at = K.v('引張鉄筋断面積', 'at', bar.a * v.nb, 'mm2', bar.name + '×' + f(v.nb) + ' 本', f(bar.a) + '×' + f(v.nb));
        var ft = K.v('鉄筋の長期許容引張応力度（' + grade + '）', 'ft', rc.ft(grade, bar.name, 'L'), 'N/mm2', 'RC規準 表6.2', '', 'ft');
        var fs = K.v('コンクリートの長期許容せん断応力度', 'fs', rc.fs(v.Fc, 'L'), 'N/mm2', 'min(Fc/30, 0.49 + Fc/100)', 'min(' + f(v.Fc) + '/30, 0.49 + ' + f(v.Fc) + '/100)', 'fs');
        var Ma = K.v('長期許容曲げモーメント', 'Ma', at * ft * j / 1e6, 'kN·m', 'at·ft·j', f(at) + '×' + f(ft) + '×' + f(j) + '/10⁶', 'Ma');
        var Qa = K.v('長期許容せん断力', 'Qa', B * j * fs / 1e3, 'kN', 'b·j·fs', f(B) + '×' + f(j) + '×' + f(fs) + '/10³', 'Qa');
        K.check('曲げ', M, Ma, 'kN·m', { key: 'rM' });
        K.check('せん断', Q, Qa, 'kN', { key: 'rQ' });
        K.h('たわみ');
        var Ec = K.v('コンクリートのヤング係数', 'Ec', rc.Ec(v.Fc), 'N/mm2', '3.35×10⁴(γ/24)²(Fc/60)^(1/3)', 'γ=' + f(rc.gammaC(v.Fc)), 'Ec');
        var I = K.v('断面二次モーメント（全断面）', 'I', B * Math.pow(t, 3) / 12, 'mm4', 'B·t³/12', f(B) + '×' + f(t) + '³/12');
        var de = cant ? w2 * Math.pow(L, 4) / (8 * Ec * I) : 5 * w2 * Math.pow(L, 4) / (384 * Ec * I);
        de = K.v('弾性たわみ', 'δe', de, 'mm', cant ? 'w2·L⁴/(8EI)' : '5w2·L⁴/(384EI)', 'w2 = ' + f(w2) + ' N/mm', 'de');
        d0 = K.v('長期たわみ', 'δ', de * v.cr, 'mm', 'δe × ' + f(v.cr), '', 'delta');
      } else {
        var ns = Math.round(v.ns);
        if (!(ns >= 1)) K.stop('ささら桁の本数を入力');
        K.h('ささら桁の断面');
        var sec, F, A, Z, Iz, Aw;
        if (v.skind === '平鋼') {
          var tp = v.ft_, h = v.fh;
          if (!(tp > 0 && h > 0)) K.stop('平鋼の寸法を入力');
          F = S.F(v.mat, tp);
          A = K.v('断面積', 'A', tp * h, 'mm2', 't·h', f(tp) + '×' + f(h));
          Z = K.v('断面係数', 'Z', tp * h * h / 6, 'mm3', 't·h²/6', f(tp) + '×' + f(h) + '²/6');
          Iz = K.v('断面二次モーメント', 'I', tp * Math.pow(h, 3) / 12, 'mm4', 't·h³/12', f(tp) + '×' + f(h) + '³/12');
          Aw = A;
          K.v('F 値（' + v.mat + '）', 'F', F, 'N/mm2');
        } else {
          var o = S.calc.section(K, v.sec, v.mat, ['H', 'CH', 'LC', 'BOX', 'PIPE']); sec = o.sec; F = o.F;
          A = sec.A; Z = sec.Zx; Iz = sec.Ix;
          Aw = sec.kind === 'BOX' ? 2 * (sec.H - 2 * sec.t) * sec.t : sec.kind === 'PIPE' ? sec.A / 2 : sec.Aw;
        }
        if (!(F > 0)) K.stop('鋼材の F 値が不明');
        K.h('応力（単純梁、1 本あたり）');
        w1 = v.W1 * B / ns / 1e6; w2 = v.W2 * B / ns / 1e6;
        K.v('荷重', 'w1', w1, 'N/mm', 'W1·B/n', f(v.W1) + '×' + f(B) + '/' + ns + '/10⁶');
        M = K.v('設計曲げモーメント', 'M', w1 * L * L / 8 / 1e6, 'kN·m', 'w1·L²/8', f(w1) + '×' + f(L) + '²/8', 'M');
        Q = K.v('設計せん断力', 'Q', w1 * L / 2 / 1e3, 'kN', 'w1·L/2', f(w1) + '×' + f(L) + '/2', 'Q');
        K.h('長期許容耐力');
        var ftS = S.calc.ft(K, F, 1.0), fsS = S.calc.fs(K, F, 1.0);
        K.note('段板で横座屈を拘束するとして fb = ft');
        var Ma2 = K.v('長期許容曲げモーメント', 'Ma', Z * ftS / 1e6, 'kN·m', 'Z·fb', f(Z) + '×' + f(ftS) + '/10⁶', 'Ma');
        var Qa2 = K.v('長期許容せん断力', 'Qa', Aw * fsS / 1e3, 'kN', 'Aw·fs', f(Aw) + '×' + f(fsS) + '/10³', 'Qa');
        K.check('曲げ', M, Ma2, 'kN·m', { key: 'rM' });
        K.check('せん断', Q, Qa2, 'kN', { key: 'rQ' });
        K.h('たわみ');
        d0 = K.v('たわみ', 'δ', 5 * w2 * Math.pow(L, 4) / (384 * S.E * Iz), 'mm', '5w2·L⁴/(384EI)', 'w2 = ' + f(w2) + ' N/mm、E = ' + S.E, 'delta');
      }
      K.v('', 'L/δ', L / Math.max(d0, 1e-9), '', '', f(L) + '/' + f(d0), 'Ld');
      if (v.dlim > 0) K.check('たわみ', d0 / L, 1 / v.dlim, '', { sym: 'δ/L' });
    },
    excel: [{
      id: 'w73d077ee', label: '階段の設計.xls（RC階段 符号1）', sheet: 'RC階段',
      set: function (v) {
        if (!isRC(v)) throw new Error('RC の階段で照合');
        return { C60: v.type, E60: v.t, F60: v.L, G60: v.B, H60: v.nb, I60: v.bar, K60: v.W1, L60: v.W2, F83: v.cr };
      },
      get: [
        { key: 'M', cell: 'F75', label: 'M' },
        { key: 'Q', cell: 'F76', label: 'Q' },
        { key: 'Ma', cell: 'F77', label: '長期許容曲げ Ma' },
        { key: 'Qa', cell: 'F78', label: '長期許容せん断 Qa' },
        { key: 'de', cell: 'F82', label: '弾性たわみ δe' },
        { key: 'Ld', cell: 'F85', label: 'L/δ' }
      ],
      note: 'エクセルは dt=30 固定、fs = 0.8（Fc/30）、ft = 196、E = 21000（照合メモ 7）。'
    }, {
      id: 'w73d077ee', label: '階段の設計.xls（S階段 符号1）', sheet: 'S階段',
      set: function (v) {
        if (!isS(v) || v.skind !== '平鋼') throw new Error('鉄骨ささら桁・平鋼で照合');
        var tp = v.ft_, h = v.fh;
        return { F26: v.ns, G26: tp * h / 100, H26: tp * h * h / 6 / 1000, I26: tp * Math.pow(h, 3) / 12 / 1e4, J26: S.F(v.mat, tp), K26: v.L, L26: v.B, M26: v.W1, N26: v.W2 };
      },
      get: [
        { key: 'M', cell: 'F41', label: 'M' },
        { key: 'Q', cell: 'F42', label: 'Q' },
        { key: 'Ma', cell: 'F43', label: 'Ma' },
        { key: 'Qa', cell: 'F44', label: 'Qa' },
        { key: 'delta', cell: 'F48', label: 'δ' }
      ],
      note: 'エクセルは E = 2.1×10⁵（チャート 2.05×10⁵）。'
    }]
  });
})();
