/* Sチャート 鉄骨接合部（ボルト・構造ピン・あと施工アンカー）
 * ボルト：S規準 2005 5.2・表5.2（高力ボルト摩擦接合・中ボルト）、引張併用は S規準 5.2 の fst = fs0(1 - T/T0)、中ボルトは ft' = 1.4ft - 1.6τ ≦ ft。
 * 構造ピン：せん断 fs = F/(1.5√3)、ピン孔の支圧 fl = 1.25F。
 * あと施工アンカー：各種合成構造設計指針 第4編の式（φ1・φ2）に低減係数 αc を乗じる。接着系の付着は検討しない。
 */
(function () {
  'use strict';
  var S = CHART.steel, f = CHART.f, PI = Math.PI;
  var KINDS = ['高力ボルト', '中ボルト', '構造ピン', 'あと施工アンカー'];
  // 設計ボルト張力 T0（kN）S規準 表
  var T0 = { F8T: { 12: 45.8, 16: 84.2, 20: 131, 22: 163, 24: 189, 27: 245, 30: 299 }, F10T: { 12: 56.9, 16: 106, 20: 165, 22: 205, 24: 238, 27: 310, 30: 379 } };
  var FTB = { F8T: 250, F10T: 310, F11T: 340 };   // 高力ボルトの長期許容引張応力度（軸断面）
  var isB = function (v) { return v.kind === '高力ボルト' || v.kind === '中ボルト'; };
  var isP = function (v) { return v.kind === '構造ピン'; };
  var isA = function (v) { return v.kind === 'あと施工アンカー'; };
  var cur = '高力ボルト', curN = 1;   // エクセル照合で使うシートの切替え（set で更新）

  CHART.register({
    id: 's_bolt', group: 'S', no: 'S-1', title: '鉄骨接合部（ボルト・ピン・アンカー）',
    ref: 'S規準 2005（5.1・5.2・表5.2）、各種合成構造設計指針 第4編',
    inputs: [
      { h: '基本' },
      { key: 'kind', label: '接合の種類', type: 'sel', options: KINDS, def: '高力ボルト' },
      { key: 'term', label: '荷重種別', type: 'sel', options: ['長期', '短期'], def: '短期' },
      { key: 'Qd', label: '設計せん断力（接合部全体）', sym: 'Qd', unit: 'kN', def: 281 },
      { key: 'Td', label: '設計引張力（接合部全体）', sym: 'Td', unit: 'kN', def: 0 },
      { key: 'n', label: '本数', sym: 'n', unit: '本', def: 4 },
      { h: 'ボルト・ピン' },
      { key: 'grade', label: '高力ボルトの種類', type: 'sel', options: ['F8T', 'F10T', 'F11T'], def: 'F10T', show: function (v) { return v.kind === '高力ボルト'; } },
      { key: 'd', label: '径', sym: 'd', unit: 'mm', def: 22 },
      { key: 'm', label: 'せん断面の数', sym: 'm', unit: '面', def: 2, show: function (v) { return !isA(v); } },
      { key: 'mu04', label: '摩擦係数 0.4（溶融亜鉛めっき）', type: 'sel', options: ['しない', 'する'], def: 'しない', show: function (v) { return v.kind === '高力ボルト'; } },
      { key: 'Fp', label: 'ピンの基準強度', sym: 'F', unit: 'N/mm2', def: 235, show: isP },
      { key: 'tp', label: '支圧を受ける板厚（最小）', sym: 't', unit: 'mm', def: 0, show: function (v) { return v.kind === '中ボルト' || isP(v); }, note: '0 で支圧を検討しない' },
      { key: 'Fpl', label: '板の基準強度', sym: 'F', unit: 'N/mm2', def: 235, show: function (v) { return v.kind === '中ボルト' || isP(v); } },
      { h: 'あと施工アンカー' },
      { key: 'sy', label: 'アンカーの降伏点', sym: 'σy', unit: 'N/mm2', def: 235, show: isA },
      { key: 'sca', label: 'アンカーの断面積（0 で πd²/4）', sym: 'sca', unit: 'mm2', def: 0, show: isA },
      { key: 'le', label: '有効埋込み長さ', sym: 'le', unit: 'mm', def: 100, show: isA },
      { key: 'Ac', label: 'コーンの有効水平投影面積（0 で π·le(le+d)）', sym: 'Ac', unit: 'mm2', def: 0, show: isA },
      { key: 'c', label: 'へりあき', sym: 'c', unit: 'mm', def: 125, show: isA },
      { key: 'Fc', label: 'コンクリートの設計基準強度', sym: 'Fc', unit: 'N/mm2', def: 24, show: isA },
      { key: 'gam', label: 'コンクリートの単位体積重量', sym: 'γ', unit: 'kN/m3', def: 23, show: isA },
      { key: 'ac', label: 'あと施工の低減係数', sym: 'αc', def: 0.75, show: isA }
    ],
    calc: function (v, K) {
      var kk = v.term === '短期' ? 1.5 : 1.0, sh = v.term === '短期';
      var n = v.n, d = v.d, Qd = Math.abs(v.Qd), Td = Math.abs(v.Td);
      if (!(n >= 1) || Math.round(n) !== n) K.stop('本数は 1 以上の整数');
      if (!(d > 0)) K.stop('径が未入力');
      if (isA(v)) return anchor(v, K, sh, n, d, Qd, Td);
      var m = v.m;
      if (m !== 1 && m !== 2) K.stop('せん断面の数は 1 または 2');
      K.h('設計応力（1 本あたり）');
      var q = K.v('せん断力', 'q', Qd / n, 'kN', 'Qd/n', f(Qd) + '/' + n, 'q');
      var t = K.v('引張力', 't', Td / n, 'kN', 'Td/n', f(Td) + '/' + n, 't');
      var Ab = K.v('軸断面積', 'Ab', PI * d * d / 4, 'mm2', 'πd²/4', 'π×' + f(d) + '²/4');

      if (v.kind === '高力ボルト') {
        var g = v.grade, mu = v.mu04 === 'する';
        K.h('高力ボルト ' + g + ' M' + d + '（摩擦接合・' + m + '面）');
        var b = S.boltQa(g, d, m, mu);
        var fs0 = K.v('長期許容せん断応力度', 'fs0', b.fs, 'N/mm2', 'S規準 表5.2' + (mu ? '×0.4/0.45' : ''));
        var qa1 = K.v('1 本 1 面の長期許容せん断力', 'qa1', b.fs * Ab / 1000, 'kN', 'fs0·Ab', f(b.fs) + '×' + f(Ab) + '/1000', 'qaL1');
        var qa = K.v('1 本の許容せん断力（' + v.term + '）', 'qa', qa1 * m * kk, 'kN', (sh ? '1.5×' : '') + 'm·qa1', (sh ? '1.5×' : '') + m + '×' + f(qa1), 'qa');
        if (t > 0) {
          if (!T0[g] || !T0[g][d]) K.stop(g + ' M' + d + ' の設計ボルト張力 T0 がない（引張併用は F8T・F10T の M12〜M30）');
          var ta = K.v('1 本の許容引張力（' + v.term + '）', 'ta', FTB[g] * Ab / 1000 * kk, 'kN', (sh ? '1.5×' : '') + 'ft·Ab', (sh ? '1.5×' : '') + FTB[g] + '×' + f(Ab) + '/1000', 'ta');
          K.check('引張', t, ta, 'kN', { key: 'rT' });
          var t0 = K.v('設計ボルト張力', 'T0', T0[g][d], 'kN', 'S規準');
          qa = K.v('引張を受けるときの許容せん断力', 'qst', qa * (1 - t / t0), 'kN', 'qa(1 - t/T0)', f(qa) + '×(1 - ' + f(t) + '/' + f(t0) + ')', 'qst');
          if (qa <= 0) K.stop('引張力が設計ボルト張力以上');
        }
        K.check('せん断', q, qa, 'kN', { key: 'rQ' });
        K.v('接合部の許容せん断力', 'Qa', qa * n, 'kN', 'n·qa', n + '×' + f(qa), 'Qa');
        return;
      }

      if (v.kind === '中ボルト') {
        K.h('中ボルト M' + d + '（強度区分 4.6・' + m + '面）');
        var ft0 = K.v('長期許容引張応力度', 'ft', 240 / 1.5, 'N/mm2', 'F/1.5', '240/1.5');
        var fsb = K.v('長期許容せん断応力度', 'fs', 240 / (1.5 * Math.sqrt(3)), 'N/mm2', 'F/(1.5√3)', '240/(1.5√3)');
        K.v('1 本 1 面の長期許容せん断力', 'qa1', fsb * Ab / 1000, 'kN', 'fs·Ab', f(fsb) + '×' + f(Ab) + '/1000', 'qaL1');
        var qb = K.v('1 本の許容せん断力（' + v.term + '）', 'qa', fsb * Ab * m * kk / 1000, 'kN', (sh ? '1.5×' : '') + 'm·fs·Ab', '', 'qa');
        K.check('せん断', q, qb, 'kN', { key: 'rQ' });
        K.v('接合部の許容せん断力', 'Qa', qb * n, 'kN', 'n·qa', n + '×' + f(qb), 'Qa');
        if (t > 0) {
          var tau = K.v('せん断応力度', 'τ', q * 1000 / (Ab * m), 'N/mm2', 'q/(m·Ab)', f(q) + '×10³/(' + m + '×' + f(Ab) + ')');
          var fts = K.v('せん断を受けるときの許容引張応力度', 'fts', Math.min(1.4 * ft0 * kk - 1.6 * tau, ft0 * kk), 'N/mm2', '1.4ft - 1.6τ ≦ ft', '1.4×' + f(ft0 * kk) + ' - 1.6×' + f(tau));
          if (fts <= 0) K.stop('せん断応力度が大きく許容引張応力度が 0 以下');
          K.check('引張（せん断との組合せ）', t * 1000 / Ab, fts, 'N/mm2', { key: 'rT' });
        }
        bearing(v, K, q, d, kk);
        return;
      }

      // 構造ピン
      if (Td > 0) K.stop('構造ピンの引張は未対応');
      K.h('構造ピン φ' + d + '（' + m + '面せん断）');
      var Fp = v.Fp;
      if (!(Fp > 0)) K.stop('ピンの基準強度が未入力');
      var fsp = K.v('長期許容せん断応力度', 'fs', Fp / (1.5 * Math.sqrt(3)), 'N/mm2', 'F/(1.5√3)', f(Fp) + '/(1.5√3)');
      K.v('1 本 1 面の長期許容せん断力', 'qa1', fsp * Ab / 1000, 'kN', 'fs·A', f(fsp) + '×' + f(Ab) + '/1000', 'qaL1');
      var qp = K.v('1 本の許容せん断力（' + v.term + '）', 'qa', fsp * Ab * m * kk / 1000, 'kN', (sh ? '1.5×' : '') + 'm·fs·A', '', 'qa');
      K.check('せん断', q, qp, 'kN', { key: 'rQ' });
      K.v('接合部の許容せん断力', 'Qa', qp * n, 'kN', 'n·qa', n + '×' + f(qp), 'Qa');
      bearing(v, K, q, d, kk);
    },
    excel: [{
      id: 'w90b81e56', label: '鉄骨接合部（ボルト・アンカー・構造ピン）.xlsx（種類に応じたシート）',
      get sheet() { return cur === '構造ピン' ? 'ピン' : cur === 'あと施工アンカー' ? '鉄筋２' : 'HTB'; },
      set: function (v) {
        cur = v.kind; curN = v.n || 1;
        if (v.kind === '構造ピン') return { C17: 'A', D17: v.d, F17: v.Fp, D27: v.Qd, J27: 'A' };
        if (v.kind === 'あと施工アンカー') {
          return { C27: 'A', D27: v.d, F27: v.sy, G27: v.Fc, I27: v.c, D36: v.Qd, K36: 'A', L36: v.n,
            "鉄筋１!D30": v.d, "鉄筋１!E30": v.le, "鉄筋１!G30": v.sy, "鉄筋１!H30": v.Fc, "鉄筋１!J30": v.Ac > 0 ? v.Ac : PI * v.le * (v.le + v.d) };
        }
        var ds = v.kind === '中ボルト' ? [12, 16, 20, 22, 24, 27, 30, 33] : [12, 16, 20, 22, 24, 27, 30];
        var r0 = v.kind === '中ボルト' ? 11 : v.grade === 'F8T' ? 19 : 26;
        var o = { C11: null, I39: 'A', J39: v.n, D39: v.Qd };
        var i = ds.indexOf(v.d); if (i >= 0) o['C' + (r0 + i)] = 'A';
        return o;
      },
      get get() {
        if (cur === '構造ピン') return [{ key: 'qaL1', cell: 'G17', label: '1 本 1 面の長期許容せん断力' }, { key: 'rQ', cell: 'M27', label: 'せん断の検定比' }];
        if (cur === 'あと施工アンカー') return [
          { key: 'qaL', cell: 'N27', label: '1 本の許容せん断力（長期）' }, { key: 'qaS', cell: 'R27', label: '1 本の許容せん断力（短期）' },
          { key: 'paL', cell: '鉄筋１!M30', label: '1 本の許容引張力（長期）' }, { key: 'paS', cell: '鉄筋１!P30', label: '1 本の許容引張力（短期）' },
          { key: 'rQL', cell: 'O36', label: 'せん断の検定比（長期）' }];
        return [{ key: 'qaL1', cell: 'K39', label: '1 本 1 面の長期許容せん断力', scale: 1 / curN }, { key: 'rQ', cell: 'M39', label: 'せん断の検定比' }];
      },
      note: 'エクセルは表の長期 1 面の値で検定（短期・2 面でも同じ）。ボルト表は tf 単位の換算で S規準 SI 値より約 2% 小さい。ピンはせん断に F/1.5 を使う（√3 で割っていない）。照合メモ参照。'
    }]
  });

  function bearing(v, K, q, d, kk) {
    if (!(v.tp > 0)) return;
    K.h('支圧');
    var F = v.kind === '構造ピン' ? Math.min(v.Fp, v.Fpl) : v.Fpl;
    var fl = K.v('許容支圧応力度（' + v.term + '）', 'fl', 1.25 * F * kk, 'N/mm2', (kk > 1 ? '1.5×' : '') + '1.25F', (kk > 1 ? '1.5×' : '') + '1.25×' + f(F));
    var sp = K.v('支圧応力度', 'σp', q * 1000 / (d * v.tp), 'N/mm2', 'q/(d·t)', f(q) + '×10³/(' + f(d) + '×' + f(v.tp) + ')');
    K.check('支圧', sp, fl, 'N/mm2', { key: 'rP' });
  }

  function anchor(v, K, sh, n, d, Qd, Td) {
    var p1 = sh ? 1 : 2 / 3, p2 = sh ? 2 / 3 : 1 / 3, ac = v.ac, Fc = v.Fc, sy = v.sy;
    if (!(Fc > 0) || !(sy > 0)) K.stop('Fc・σy が未入力');
    if (!(ac > 0 && ac <= 1)) K.stop('αc は 0 を超え 1 以下');
    K.h('設計応力（1 本あたり）');
    var q = K.v('せん断力', 'q', Qd / n, 'kN', 'Qd/n', f(Qd) + '/' + n, 'q');
    var p = K.v('引張力', 'p', Td / n, 'kN', 'Td/n', f(Td) + '/' + n, 'p');
    K.h('材料・係数（' + v.term + '）');
    var sca = v.sca > 0 ? K.v('アンカーの断面積', 'sca', v.sca, 'mm2', '入力') : K.v('アンカーの断面積', 'sca', PI * d * d / 4, 'mm2', 'πd²/4', 'π×' + f(d) + '²/4');
    var Ec = K.v('コンクリートのヤング係数', 'Ec', 3.35e4 * Math.pow(v.gam / 24, 2) * Math.pow(Fc / 60, 1 / 3), 'N/mm2', '3.35×10⁴(γ/24)²(Fc/60)^(1/3)', '3.35×10⁴×(' + f(v.gam) + '/24)²×(' + f(Fc) + '/60)^(1/3)');
    var ct = K.v('コーン状破壊の引張強度', 'cσt', 0.31 * Math.sqrt(Fc), 'N/mm2', '0.31√Fc', '0.31×√' + f(Fc));
    K.v('低減係数', 'φ1', p1, '', sh ? '短期 1.0' : '長期 2/3');
    K.v('低減係数', 'φ2', p2, '', sh ? '短期 2/3' : '長期 1/3');
    K.v('あと施工の低減係数', 'αc', ac, '', '入力');

    K.h('引張');
    if (!(v.le > 0)) K.stop('有効埋込み長さが未入力');
    var Ac = v.Ac > 0 ? K.v('コーンの有効水平投影面積', 'Ac', v.Ac, 'mm2', '入力') :
      K.v('コーンの有効水平投影面積', 'Ac', PI * v.le * (v.le + d), 'mm2', 'π·le(le+d)', 'π×' + f(v.le) + '×(' + f(v.le) + '+' + f(d) + ')');
    var pa1 = K.v('鋼材の降伏で決まる許容引張力', 'pa1', p1 * sy * sca / 1000, 'kN', 'φ1·σy·sca', f(p1) + '×' + f(sy) + '×' + f(sca) + '/1000');
    var pa2 = K.v('コーン状破壊で決まる許容引張力', 'pa2', p2 * ac * ct * Ac / 1000, 'kN', 'φ2·αc·cσt·Ac', f(p2) + '×' + f(ac) + '×' + f(ct) + '×' + f(Ac) + '/1000');
    var pa = K.v('1 本の許容引張力', 'pa', Math.min(pa1, pa2), 'kN', 'min(pa1, pa2)', '', 'pa');
    K.out(sh ? 'paS' : 'paL', '1 本の許容引張力（' + v.term + '）', pa, 'kN');
    var po = sh ? 2 / 3 : 1, p2o = sh ? 1 / 3 : 2 / 3;   // 照合用：もう一方の荷重種別
    K.out(sh ? 'paL' : 'paS', '1 本の許容引張力（' + (sh ? '長期' : '短期') + '）', Math.min(po * sy * sca, p2o * ac * ct * Ac) / 1000, 'kN');
    K.warn('接着系の付着で決まる引張耐力は検討していない');

    K.h('せん断');
    if (!(v.c > 0)) K.stop('へりあきが未入力');
    var Aqc = K.v('せん断のコーンの有効投影面積', 'Aqc', 0.5 * PI * v.c * v.c, 'mm2', '0.5πc²', '0.5π×' + f(v.c) + '²');
    var qa1 = K.v('鋼材のせん断強度で決まる許容せん断力', 'qa1', p1 * 0.7 * sy * sca / 1000, 'kN', 'φ1·0.7σy·sca', f(p1) + '×0.7×' + f(sy) + '×' + f(sca) + '/1000');
    var qa2 = K.v('コンクリートの支圧で決まる許容せん断力', 'qa2', p2 * ac * 0.5 * Math.sqrt(Fc * Ec) * sca / 1000, 'kN', 'φ2·αc·0.5√(Fc·Ec)·sca', f(p2) + '×' + f(ac) + '×0.5×√(' + f(Fc) + '×' + f(Ec) + ')×' + f(sca) + '/1000');
    var qa3 = K.v('へりあきのコーン状破壊で決まる許容せん断力', 'qa3', p2 * ac * ct * Aqc / 1000, 'kN', 'φ2·αc·cσt·Aqc', f(p2) + '×' + f(ac) + '×' + f(ct) + '×' + f(Aqc) + '/1000');
    var qa = K.v('1 本の許容せん断力', 'qa', Math.min(qa1, qa2, qa3), 'kN', 'min(qa1, qa2, qa3)', '', 'qa');
    K.out(sh ? 'qaS' : 'qaL', '1 本の許容せん断力（' + v.term + '）', qa, 'kN');
    var qo = Math.min(po * 0.7 * sy * sca, p2o * ac * 0.5 * Math.sqrt(Fc * Ec) * sca, p2o * ac * ct * Aqc) / 1000;
    K.out(sh ? 'qaL' : 'qaS', '1 本の許容せん断力（' + (sh ? '長期' : '短期') + '）', qo, 'kN');
    K.out('rQL', 'せん断の検定比（長期）', q / (sh ? qo : qa), '');

    K.h('断面検定');
    if (p > 0) K.check('引張', p, pa, 'kN', { key: 'rT' });
    K.check('せん断', q, qa, 'kN', { key: 'rQ' });
    if (p > 0 && q > 0) {
      var r = K.v('組合せ', '(p/pa)² + (q/qa)²', Math.pow(p / pa, 2) + Math.pow(q / qa, 2), '', '', '(' + f(p) + '/' + f(pa) + ')² + (' + f(q) + '/' + f(qa) + ')²');
      K.check('引張とせん断の組合せ', r, 1, '', { key: 'rPQ' });
    }
  }
})();
