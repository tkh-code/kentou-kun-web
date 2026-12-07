/* Sチャート 水平構面の設計（水平ブレース・焼抜き栓溶接・頭付きスタッド）
 * 水平力 Q = 負担面積×床重量×水平震度×割増（または直接入力）を、構面内の伝達要素で検定する（短期）。
 *   水平ブレース：N = Q/(n·cosθ)、Na = Ae·F（短期 ft = F）。
 *   焼抜き栓溶接：1 か所の長期許容せん断力 4.9 kN（デッキ 1.2mm）・7.35 kN（1.6mm）、短期は 1.5 倍。個数 = 長さ/ピッチ（切捨て）。
 *   頭付きスタッド：SRC 耐震診断基準 qds = 0.64σmax·as（σmax ≦ 400）または 合成ばり指針 qs = 0.5·sca√(Fc·Ec)。
 */
(function () {
  'use strict';
  var S = CHART.steel, f = CHART.f, PI = Math.PI;
  var TYPES = ['水平ブレース', '焼抜き栓溶接', '頭付きスタッド'];
  var AE = { 10: 58.0, 12: 84.3, 16: 157, 20: 245, 22: 303, 24: 353, 27: 459, 30: 561 };
  var QW = { '1.2': 4.9, '1.6': 7.35 };
  var isT = function (t) { return function (v) { return v.type === t; }; };
  var cur = '水平ブレース';

  CHART.register({
    id: 's_hdiaph', group: 'S', no: 'S-4', title: '水平構面の設計（ブレース・焼抜き栓溶接・スタッド）',
    ref: 'S規準 2005、デッキプレート床構造設計・施工規準（焼抜き栓溶接）、SRC 耐震診断基準・各種合成構造設計指針（スタッド）',
    inputs: [
      { h: '水平力' },
      { key: 'qin', label: '水平力の入力', type: 'sel', options: ['面積×重量×震度', '直接入力'], def: '面積×重量×震度' },
      { key: 'A', label: '負担面積', sym: 'A', unit: 'm2', def: 232, show: function (v) { return v.qin !== '直接入力'; } },
      { key: 'w', label: '床の重量', sym: 'w', unit: 'kN/m2', def: 0.45, show: function (v) { return v.qin !== '直接入力'; } },
      { key: 'k', label: '水平震度', sym: 'k', def: 0.3, show: function (v) { return v.qin !== '直接入力'; } },
      { key: 'al', label: '割増係数', sym: 'α', def: 1.0, show: function (v) { return v.qin !== '直接入力'; } },
      { key: 'Qd', label: '水平力', sym: 'Q', unit: 'kN', def: 30, show: function (v) { return v.qin === '直接入力'; } },
      { key: 'type', label: '伝達要素', type: 'sel', options: TYPES, def: '水平ブレース' },
      { h: '水平ブレース' },
      { key: 'rod', label: 'ブレース', type: 'text', show: isT('水平ブレース'), def: 'φ12', note: '丸鋼 φ12（転造ねじ）・M12（切削ねじ）' },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: function () { return S.matNames(); }, def: 'SS400', show: isT('水平ブレース') },
      { key: 'nb', label: '構面内のブレース本数（片方向に効く本数）', sym: 'n', unit: '本', def: 23, show: isT('水平ブレース') },
      { key: 'th', label: '水平力の方向とブレースの角度', sym: 'θ', unit: '度', def: 30, show: isT('水平ブレース') },
      { h: '焼抜き栓溶接' },
      { key: 'tdk', label: 'デッキプレートの板厚', type: 'sel', options: ['1.2', '1.6'], unit: 'mm', def: '1.6', show: isT('焼抜き栓溶接') },
      { key: 'Lw', label: '溶接する梁の長さ', sym: 'L', unit: 'mm', def: 3030, show: isT('焼抜き栓溶接') },
      { key: 'pw', label: '溶接のピッチ', sym: '@', unit: 'mm', type: 'sel', options: [{ v: '300', l: '300（強辺方向）' }, { v: '600', l: '600（弱辺方向）' }], def: '300', show: isT('焼抜き栓溶接') },
      { h: '頭付きスタッド' },
      { key: 'sf', label: 'スタッドの耐力式', type: 'sel', options: ['SRC耐震診断基準', '合成ばり指針'], def: 'SRC耐震診断基準', show: isT('頭付きスタッド') },
      { key: 'sd', label: 'スタッドの径', sym: 'd', unit: 'mm', type: 'sel', options: ['13', '16', '19', '22'], def: '19', show: isT('頭付きスタッド') },
      { key: 'smax', label: 'スタッドの引張強度（400 以下）', sym: 'σmax', unit: 'N/mm2', def: 400, show: function (v) { return v.type === '頭付きスタッド' && v.sf === 'SRC耐震診断基準'; } },
      { key: 'Fc', label: 'コンクリートの設計基準強度', sym: 'Fc', unit: 'N/mm2', def: 24, show: function (v) { return v.type === '頭付きスタッド' && v.sf === '合成ばり指針'; } },
      { key: 'Ls', label: 'スタッドを打つ梁の長さ', sym: 'L', unit: 'm', def: 13.7, show: isT('頭付きスタッド') },
      { key: 'ps', label: 'スタッドのピッチ', sym: '@', unit: 'mm', def: 250, show: isT('頭付きスタッド') },
      { key: 'rs', label: 'スタッドの列数', unit: '列', def: 1, show: isT('頭付きスタッド') }
    ],
    calc: function (v, K) {
      K.h('設計用水平力（短期）');
      var Q;
      if (v.qin === '直接入力') Q = K.v('水平力', 'Q', Math.abs(v.Qd), 'kN', '入力', '', 'Q');
      else Q = K.v('水平力', 'Q', v.A * v.w * v.k * v.al, 'kN', 'A·w·k·α', f(v.A) + '×' + f(v.w) + '×' + f(v.k) + '×' + f(v.al), 'Q');
      if (!(Q > 0)) K.stop('水平力が 0');

      if (v.type === '水平ブレース') {
        K.h('水平ブレース');
        var m = /^(φ|Φ|M)([\d.]+)$/i.exec(String(v.rod).trim());
        if (!m) K.stop('ブレースは φ12・M12 の形で入力（丸鋼のみ）');
        var d = +m[2], cut = m[1].toUpperCase() === 'M';
        var F = S.F(v.mat, d);
        if (!isFinite(F)) K.stop('鋼材「' + v.mat + '」の F 値なし');
        K.v('基準強度', 'F', F, 'N/mm2', v.mat);
        var Ae;
        if (cut) { if (!AE[d]) K.stop('M' + d + ' のねじ部有効断面積がない'); Ae = K.v('ねじ部の有効断面積', 'Ae', AE[d], 'mm2', 'JIS B 1082'); }
        else Ae = K.v('軸断面積（転造ねじ）', 'Ae', PI * d * d / 4, 'mm2', 'πd²/4', 'π×' + f(d) + '²/4');
        if (!(v.nb >= 1)) K.stop('ブレース本数が未入力');
        if (!(v.th >= 0 && v.th < 90)) K.stop('角度は 0 以上 90 未満');
        var cs = Math.cos(v.th * PI / 180);
        var N = K.v('ブレース 1 本の軸力', 'N', Q / (v.nb * cs), 'kN', 'Q/(n·cosθ)', f(Q) + '/(' + f(v.nb) + '×cos' + f(v.th) + '°)', 'N');
        var Na = K.v('短期許容引張力', 'Na', Ae * F / 1000, 'kN', 'Ae·F', f(Ae) + '×' + f(F) + '/1000', 'Na');
        K.check('水平ブレース 引張', N, Na, 'kN', { key: 'r' });
        return;
      }
      if (v.type === '焼抜き栓溶接') {
        K.h('焼抜き栓溶接（デッキ ' + v.tdk + 'mm）');
        var qL = K.v('1 か所の長期許容せん断力', 'qa', QW[v.tdk], 'kN', 'デッキ ' + v.tdk + 'mm');
        var qS = K.v('1 か所の短期許容せん断力', 'qa', 1.5 * qL, 'kN', '1.5qa', '1.5×' + f(qL), 'qw');
        var p = +v.pw;
        if (!(v.Lw > 0)) K.stop('梁の長さが未入力');
        var nw = K.v('溶接の個数', 'n', Math.floor(v.Lw / p + 1e-9), 'か所', 'L/@（切捨て）', f(v.Lw) + '/' + p, 'nw');
        if (!(nw >= 1)) K.stop('溶接の個数が 0');
        var Qa = K.v('許容せん断力', 'Qa', nw * qS, 'kN', 'n·qa', nw + '×' + f(qS), 'Qa');
        K.check('焼抜き栓溶接', Q, Qa, 'kN', { key: 'r' });
        return;
      }
      K.h('頭付きスタッド φ' + v.sd);
      var sd = +v.sd, as = K.v('スタッドの軸断面積', 'as', PI * sd * sd / 4, 'mm2', 'πd²/4', 'π×' + sd + '²/4');
      var qs;
      if (v.sf === 'SRC耐震診断基準') {
        if (!(v.smax > 0)) K.stop('σmax が未入力');
        var sm = Math.min(v.smax, 400);
        qs = K.v('スタッド 1 本のせん断耐力', 'qds', 0.64 * sm * as / 1000, 'kN', '0.64σmax·as', '0.64×' + f(sm) + '×' + f(as) + '/1000', 'qs');
      } else {
        if (!(v.Fc > 0)) K.stop('Fc が未入力');
        var Ec = K.v('コンクリートのヤング係数', 'Ec', 3.35e4 * Math.pow(23 / 24, 2) * Math.pow(v.Fc / 60, 1 / 3), 'N/mm2', '3.35×10⁴(23/24)²(Fc/60)^(1/3)');
        qs = K.v('スタッド 1 本のせん断耐力', 'qs', 0.5 * as * Math.sqrt(v.Fc * Ec) / 1000, 'kN', '0.5·sca·√(Fc·Ec)', '0.5×' + f(as) + '×√(' + f(v.Fc) + '×' + f(Ec) + ')/1000', 'qs');
      }
      if (!(v.Ls > 0) || !(v.ps > 0) || !(v.rs >= 1)) K.stop('長さ・ピッチ・列数が未入力');
      var ns = K.v('スタッドの本数', 'n', v.rs * Math.floor(v.Ls * 1000 / v.ps + 1e-9), '本', '列数×L/@（切捨て）', f(v.rs) + '×' + f(v.Ls * 1000) + '/' + f(v.ps), 'ns');
      var q = K.v('スタッド 1 本あたりのせん断力', 'q', Q / ns, 'kN', 'Q/n', f(Q) + '/' + f(ns), 'q');
      K.check('頭付きスタッド', q, qs, 'kN', { key: 'r' });
    },
    excel: [{
      id: 'w59743355', label: '水平構面（ブレース・せん溶接・STUD)の設計.xls（伝達要素に応じたシート）',
      get sheet() { return cur === '焼抜き栓溶接' ? '焼抜きせん溶接' : cur === '頭付きスタッド' ? 'STUD' : '水平ブレース'; },
      set: function (v) {
        cur = v.type;
        var Q = v.qin === '直接入力' ? Math.abs(v.Qd) : null;
        if (v.type === '水平ブレース') {
          var d = +(String(v.rod).replace(/[^\d.]/g, ''));
          return Q != null ? { E34: Q, F34: 1, G34: 1, D15: PI * d * d / 400, G15: S.F(v.mat, d), E62: v.nb, F62: v.th } :
            { E34: v.A, F34: v.w, G34: v.k * v.al, D15: PI * d * d / 400, G15: S.F(v.mat, d), E62: v.nb, F62: v.th };
        }
        if (v.type === '焼抜き栓溶接') {
          var w = v.pw === '300';
          var o = Q != null ? { E30: Q, F30: 1, G30: 1, E36: Q, F36: 1, G36: 1 } : { E30: v.A, F30: v.w, G30: v.k * v.al, E36: v.A, F36: v.w, G36: v.k * v.al };
          o[w ? 'E55' : 'E61'] = v.Lw; return o;
        }
        var Qs = Q != null ? Q : v.A * v.w * v.k * v.al;
        return { E36: Qs, E37: v.Ls, E38: v.ps };
      },
      get get() {
        if (cur === '焼抜き栓溶接') {
          return [{ key: 'nw', cell: 'F55', label: '溶接の個数（強辺の行）' }, { key: 'Qa', cell: 'G55', label: '許容せん断力（強辺の行）' }, { key: 'r', cell: 'H55', label: '検定比（強辺の行）' }];
        }
        if (cur === '頭付きスタッド') return [{ key: 'ns', cell: 'E39', label: 'スタッドの本数' }, { key: 'q', cell: 'E40', label: '1 本あたりのせん断力' }, { key: 'r', cell: 'E41', label: '検定比', scale: -1 }];
        return [{ key: 'Q', cell: 'H34', label: '水平力 Q' }, { key: 'N', cell: 'G62', label: 'ブレース軸力 N' }, { key: 'Na', cell: 'H15', label: '許容軸力 Na' }];
      },
      note: 'エクセルの水平ブレースは検定欄が「OK」の文字だけ。焼抜き栓溶接は地震時も長期の 7.35kN。STUD の検定比は φ16 の qds で割り負号付き。'
    }]
  });
})();
