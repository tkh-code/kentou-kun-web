/* Sチャート S柱からSRC柱への応力伝達の検討（軸力の伝達）
 * 性能評価を踏まえた超高層建築物の構造設計実務（日本建築センター）の考え方：
 *   S 柱の軸力 N = N柱 + Nブレース·sinθ を、SRC 内蔵鉄骨（NF+NW）・付着（NC）・ベースプレートの支圧（Nb）・スタッド（Ns）の和で伝える。
 * 短期：鉄骨 F、付着 1.5fa（長期 fa は RC規準・SRC規準の表）、支圧 2Fc/3、スタッド φ2·0.5·sca√(Fc·Ec)（φ2 = 2/3、合成指針 第4編）。
 * 終局：鉄骨 αF、付着 β·fa、支圧 Fc、スタッド 0.5·sca√(Fc·Ec)。
 */
(function () {
  'use strict';
  var f = CHART.f, PI = Math.PI;
  var BOND = ['形鋼・鋼板・鋼管の外面', '円形鋼管の内面', '角形鋼管の内面'];
  var CS = ['短期', '終局'];

  CHART.register({
    id: 's_srccol', group: 'S', no: 'S-5', title: 'S柱からSRC柱への応力伝達の検討',
    ref: '性能評価を踏まえた超高層建築物の構造設計実務（日本建築センター）、SRC規準（付着）、各種合成構造設計指針 第4編（スタッド）',
    figure: function (v) {
      var G = CHART.fig, s = '', cx = 210, th = (+v.th || 60) * Math.PI / 180, bl = 90, bx = cx - Math.cos(th) * bl, by = 150 - Math.sin(th) * bl * 0.9;
      var a = function (x) { return Array.isArray(x) ? x.join(' / ') : x; };
      s += G.R(cx - 14, 40, 28, 90, { fill: '#e9edf1' }) + G.R(cx - 24, 130, 48, 130, { fill: '#f4f1ea', w: 1.4 }) + G.R(cx - 12, 130, 24, 130, { fill: '#e9edf1' });
      s += G.L(cx, 22, cx, 40, { w: 2 }) + G.P('M' + (cx - 4) + ' 32L' + cx + ' 40L' + (cx + 4) + ' 32Z', { fill: '#1f2a33' }) + G.T(cx + 10, 30, 'N柱 = ' + a(v.Nc) + ' kN（短期 / 終局）', { a: 'start', size: 10 });
      s += G.L(bx, by, cx - 14, 130, { w: 2.2 }) + G.T(bx - 6, by - 6, 'ブレース Nb = ' + a(v.Nb) + ' kN', { a: 'end', size: 10 });
      s += G.P('M' + (cx - 14 - 30) + ' 130A30 30 0 0 0 ' + (cx - 14 - 30 * Math.cos(th)) + ' ' + (130 - 30 * Math.sin(th)), { w: 0.8 }) + G.T(cx - 52, 124, 'θ = ' + v.th + '°', { a: 'end', size: 10 });
      for (var i = 0; i < 5; i++) s += G.L(cx - 12, 150 + i * 22, cx - 20, 150 + i * 22, { w: 1.4 }) + G.L(cx + 12, 150 + i * 22, cx + 20, 150 + i * 22, { w: 1.4 });
      s += G.dimV(cx + 56, 130, 260, 'L = ' + v.Lb + ' mm');
      s += G.T(cx + 68, 150, 'SRC 柱（付着長さ L）', { a: 'start', size: 10.5 }) + G.T(cx + 68, 166, 'スタッド φ' + v.sd + ' × ' + v.sn + ' 本', { a: 'start', size: 10.5 }) + G.T(cx + 68, 182, '周長 ψ = ' + v.phi + ' mm', { a: 'start', size: 10.5 });
      return [{ title: 'S柱 → SRC 柱の応力伝達（立面）', svg: G.svg(460, 276, s) }];
    },
    inputs: [
      { h: '設計応力' },
      { key: 'Nc', label: '柱の軸力（圧縮）', sym: 'N柱', unit: 'kN', cols: CS, def: [252, 2394] },
      { key: 'Nb', label: '取り付くブレースの軸力', sym: 'Nブ', unit: 'kN', cols: CS, def: [235, 1672] },
      { key: 'th', label: 'ブレースの水平面からの角度', sym: 'θ', unit: '度', def: 60 },
      { h: 'SRC 内蔵鉄骨' },
      { key: 'AF', label: 'フランジの断面積', sym: 'AF', unit: 'mm2', def: 0 },
      { key: 'AW', label: 'ウェブの断面積', sym: 'AW', unit: 'mm2', def: 0 },
      { key: 'F', label: '鉄骨の基準強度', sym: 'F', unit: 'N/mm2', def: 235 },
      { key: 'aF', label: '終局時の材料強度の割増', sym: 'α', def: 1.1 },
      { h: '付着・支圧' },
      { key: 'Fc', label: 'コンクリートの設計基準強度', sym: 'Fc', unit: 'N/mm2', def: 36 },
      { key: 'bond', label: '付着面', type: 'sel', options: BOND, def: BOND[0] },
      { key: 'phi', label: '付着面の周長', sym: 'ψ', unit: 'mm', def: 300 },
      { key: 'Lb', label: '付着長さ', sym: 'L', unit: 'mm', def: 4240 },
      { key: 'bu', label: '終局時の付着強度（長期 fa の倍率）', sym: 'β', def: 2 },
      { key: 'Ab', label: 'ベースプレートの面積', sym: 'Ab', unit: 'mm2', def: 26000 },
      { h: 'スタッド' },
      { key: 'sd', label: 'スタッドの径', sym: 'd', unit: 'mm', def: 16 },
      { key: 'sn', label: 'スタッドの本数', sym: 'n', unit: '本', def: 40 },
      { key: 'ssy', label: 'スタッドの降伏点', sym: 'σy', unit: 'N/mm2', def: 235 }
    ],
    calc: function (v, K) {
      var Fc = v.Fc, F = v.F, th = v.th;
      if (!(Fc > 0) || !(F > 0)) K.stop('Fc・F が未入力');
      if (!(th >= 0 && th <= 90)) K.stop('角度は 0〜90 度');
      K.h('材料');
      var Ec = K.v('コンクリートのヤング係数', 'Ec', 3.35e4 * Math.pow(23 / 24, 2) * Math.pow(Fc / 60, 1 / 3), 'N/mm2', '3.35×10⁴(23/24)²(Fc/60)^(1/3)', '3.35×10⁴×(23/24)²×(' + f(Fc) + '/60)^(1/3)');
      var fa;
      if (v.bond === BOND[0]) fa = K.v('長期許容付着応力度', 'fa', Math.min(2 * Fc / 100, 0.45), 'N/mm2', 'min(2Fc/100, 0.45)', 'min(2×' + f(Fc) + '/100, 0.45)');
      else fa = K.v('長期許容付着応力度', 'fa', v.bond === BOND[1] ? 0.15 : 0.10, 'N/mm2', v.bond);
      var sca = PI * v.sd * v.sd / 4;
      if (v.sn > 0) {
        if (!(v.sd > 0)) K.stop('スタッドの径が未入力');
        K.v('スタッドの軸断面積', 'sca', sca, 'mm2', 'πd²/4', 'π×' + f(v.sd) + '²/4');
      }
      var cs = Math.sin(th * PI / 180);
      CS.forEach(function (c, j) {
        var ult = j === 1, tag = ult ? 'U' : 'S';
        K.h('軸力の伝達（' + c + '）');
        var N = K.v('設計軸力', 'N', v.Nc[j] + v.Nb[j] * cs, 'kN', 'N柱 + Nブ·sinθ', f(v.Nc[j]) + ' + ' + f(v.Nb[j]) + '×sin' + f(th) + '°', 'N' + tag);
        var fs = ult ? v.aF * F : F;
        var NF = K.v('内蔵鉄骨（フランジ）', 'NF', v.AF * fs / 1000, 'kN', 'AF×' + (ult ? 'αF' : 'F'), f(v.AF) + '×' + f(fs) + '/1000', 'NF' + tag);
        var NW = K.v('内蔵鉄骨（ウェブ）', 'NW', v.AW * fs / 1000, 'kN', 'AW×' + (ult ? 'αF' : 'F'), f(v.AW) + '×' + f(fs) + '/1000', 'NW' + tag);
        var fb = ult ? v.bu * fa : 1.5 * fa;
        var NC = K.v('付着', 'NC', v.phi * v.Lb * fb / 1000, 'kN', 'ψ·L×' + (ult ? 'β·fa' : '1.5fa'), f(v.phi) + '×' + f(v.Lb) + '×' + f(fb) + '/1000', 'NC' + tag);
        var fcb = ult ? Fc : 2 * Fc / 3;
        var Nbp = K.v('ベースプレートの支圧', 'Nb', v.Ab * fcb / 1000, 'kN', 'Ab×' + (ult ? 'Fc' : '2Fc/3'), f(v.Ab) + '×' + f(fcb) + '/1000', 'Nb' + tag);
        var Ns = 0;
        if (v.sn > 0) {
          var qc = 0.5 * sca * Math.sqrt(Fc * Ec) / 1000, qs;
          if (ult) qs = K.v('スタッド 1 本の耐力', 'qs', qc, 'kN', '0.5·sca·√(Fc·Ec)', '0.5×' + f(sca) + '×√(' + f(Fc) + '×' + f(Ec) + ')/1000');
          else qs = K.v('スタッド 1 本の短期許容せん断力', 'qa', Math.min(0.7 * v.ssy * sca / 1000, 2 / 3 * qc), 'kN', 'min(0.7σy·sca, 2/3×0.5·sca·√(Fc·Ec))', 'min(' + f(0.7 * v.ssy * sca / 1000) + ', ' + f(2 / 3 * qc) + ')');
          Ns = K.v('スタッド', 'Ns', v.sn * qs, 'kN', 'n·qs', f(v.sn) + '×' + f(qs), 'Ns' + tag);
        }
        var Na = K.v('伝達できる軸力', 'ΣN', NF + NW + NC + Nbp + Ns, 'kN', 'NF + NW + NC + Nb + Ns', '', 'Na' + tag);
        K.check('軸力の伝達（' + c + '）', N, Na, 'kN', { key: 'r' + tag });
      });
    },
    excel: [{
      id: 'w4fc9076b', label: 'S柱からSRC柱への応力伝達の検討.xlsx（C1 の 1 組目）', sheet: '検討',
      set: function (v) {
        return { E27: v.Fc, G35: v.AF, H35: v.AW, G36: 0, H36: 0, I35: v.Ab, J35: v.phi, K35: v.Lb, J36: 0, K36: 0, L35: v.sd, N35: v.sn,
          F43: v.Nc[0], G43: v.Nb[0], F44: v.Nc[1], G44: v.Nb[1] };
      },
      get: [
        { key: 'NS', cell: 'H43', label: '短期 N' }, { key: 'NCS', cell: 'K43', label: '短期 付着 NC' }, { key: 'NbS', cell: 'L43', label: '短期 支圧 Nb' },
        { key: 'NsS', cell: 'M43', label: '短期 スタッド Ns' }, { key: 'NaS', cell: 'N43', label: '短期 合計' },
        { key: 'NU', cell: 'H44', label: '終局 N' }, { key: 'NCU', cell: 'K44', label: '終局 付着 NC' }, { key: 'NbU', cell: 'L44', label: '終局 支圧 Nb' },
        { key: 'NsU', cell: 'M44', label: '終局 スタッド Ns' }, { key: 'NaU', cell: 'N44', label: '終局 合計' }
      ],
      note: 'エクセルのスタッド短期は √(2Fc/3·Ec) を使い φ2 を掛けない。内蔵鉄骨は短期も 258.5（1.1F）。判定欄は「OK」の文字だけ。'
    }]
  });
})();
