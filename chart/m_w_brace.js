/* 木造 ブレース置換（壁倍率・床倍率 → 等価ブレースの断面積）
 *   耐力壁（水平構面）は せん断変形角 1/γ のとき 1m 当たり 倍率×1.96kN の耐力を持つとする（グレー本の考え方、γ は入力）
 *   Kw = 1.96·α·L/(H/γ)、n 本のブレースの水平剛性 Kb = n·E·A·L²/ℓb³、Kw = Kb から A を求める
 *   解析で得た斜材軸力があれば、水平成分の合計と許容せん断耐力 Pa = 1.96·α·L を比べる
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  function lines(s) {
    return String(s || '').split(/[\n;]/).map(function (x) { return x.trim(); }).filter(function (x) { return x; })
      .map(function (x) { return x.split(/[,，、\t]/).map(function (y) { return y.trim(); }); });
  }
  function n(s) { return s === '' || s == null ? NaN : Number(String(s).replace(/[０-９．]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })); }

  CHART.register({
    id: 'w_brace', group: '木造', no: '木-23', title: '木造ブレース置換（壁倍率）',
    ref: '壁倍率 1 = 1.96kN/m（令46条・昭56建告1100）、グレー本（許容応力度設計）',
    figure: function (v) {
      var G = CHART.fig, T = G.T, L = G.L, R = G.R, ok = function (x) { return isFinite(x) && x > 0; };
      var row = String(v.list || '').split(/[\n;]/)[0].split(/[,，、\t]/).map(function (s) { return s.trim(); });
      var a = +row[1], Lw = +row[2], H = +row[3], nm = row[0] || '1';
      if (!ok(Lw) || !ok(H)) return [{ title: '壁・床', svg: G.svg(240, 40, T(120, 24, '寸法を入力してください')) }];
      var wall = v.obj === '耐力壁', two = Number(v.nb) !== 1;
      var k = Math.min(210 / Lw, 150 / H), w = Lw * k, h = H * k, x0 = 60, y0 = 24, s = '';
      s += R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 });
      s += L(x0, y0 + h, x0 + w, y0, { w: 1.6 });
      if (two) s += L(x0, y0, x0 + w, y0 + h, { w: 1.6 });
      s += G.L(x0, y0 + h + 24, x0 + w, y0 + h + 24, { w: 0.8 }) + G.L(x0, y0 + h + 20, x0, y0 + h + 28, { w: 0.8 }) + G.L(x0 + w, y0 + h + 20, x0 + w, y0 + h + 28, { w: 0.8 }) + T(x0 + w / 2, y0 + h + 38, (wall ? 'L = ' : 'L（加力方向） = ') + Lw + ' mm', { size: 10.5 }) + G.dimV(x0 - 16, y0, y0 + h, (wall ? 'H = ' : 'H（直交方向） = ') + H + ' mm');
      s += T(x0 + w + 10, y0 + 14, nm + (ok(a) ? '（' + (wall ? '壁倍率 ' : '床倍率 ') + a + '）' : ''), { a: 'start', size: 10.5 });
      s += T(x0 + w + 10, y0 + 30, (two ? 'たすき掛け 2 本' : 'ブレース 1 本') + '（等価）', { a: 'start', size: 10.5 });
      s += T(x0 + w + 10, y0 + 46, '加力 →', { a: 'start', size: 10, c: '#5d6b77' });
      return [{ title: (wall ? '耐力壁' : '水平構面') + ' → 等価ブレース（1 件目）', svg: G.svg(x0 + w + 150, h + 70, s) }];
    },
    inputs: [
      { h: '条件' },
      { key: 'obj', label: '対象', type: 'sel', options: ['耐力壁', '水平構面'], def: '耐力壁' },
      { key: 'E', label: 'ブレースのヤング係数', sym: 'E', unit: 'N/mm2', def: 5000 },
      { key: 'gam', label: '倍率の耐力に達する変形角 1/γ の γ', sym: 'γ', def: 150, note: '1/150 rad（エクセル）。1/120 とする場合は 120' },
      { key: 'nb', label: '置換するブレースの本数（たすき掛け 2）', sym: 'n', type: 'sel', options: ['2', '1'], def: '2' },
      { h: '壁・床の並び' },
      { key: 'list', label: '符号, 倍率, 幅 L mm, 高さ H mm, 斜材軸力 kN（任意）', type: 'text', def: 'A1,4.9,3000,7000,10; A3,4.9,1800,2800,9; A4,4.9,900,6000',
        note: '水平構面は L = 加力方向の長さ、H = 直交方向の幅。1 件ずつ ; か改行で区切る' }
    ],
    calc: function (v, K) {
      if (!(v.E > 0)) K.stop('E が未入力');
      if (!(v.gam > 0)) K.stop('γ が未入力');
      var nb = Number(v.nb), rows = lines(v.list);
      if (!rows.length) K.stop('壁・床が未入力');
      var wall = v.obj === '耐力壁';
      rows.forEach(function (x, k) {
        var no = k + 1, name = x[0] || String(no), a = n(x[1]), L = n(x[2]), H = n(x[3]), Nb = n(x[4]);
        if (!(a > 0 && L > 0 && H > 0)) K.stop(no + ' 件目：倍率・L・H が数値でない');
        var key = k === 0 ? '' : String(no);
        K.h(name + '（' + (wall ? '壁倍率' : '床倍率') + ' ' + f(a) + '、' + f(L) + '×' + f(H) + '）');
        var Pa = K.v('許容せん断耐力', 'Pa', 1.96 * a * L / 1000, 'kN', '1.96·α·L', '1.96×' + f(a) + '×' + f(L) + '/1000', 'Pa' + key);
        var Kw = K.v((wall ? '壁' : '床') + 'のせん断剛性', 'Kw', Pa * v.gam / H, 'kN/mm', 'Pa/(H/γ)', f(Pa) + '/(' + f(H) + '/' + f(v.gam) + ')', 'Kw' + key);
        var lb = K.v('ブレースの長さ', 'ℓb', Math.sqrt(L * L + H * H), 'mm', '√(L²+H²)', '√(' + f(L) + '²+' + f(H) + '²)');
        var A = K.v('等価なブレースの断面積', 'A', Kw * 1000 * Math.pow(lb, 3) / (nb * v.E * L * L), 'mm2', 'Kw·ℓb³/(n·E·L²)', f(Kw) + '×10³×' + f(lb) + '³/(' + nb + '×' + f(v.E) + '×' + f(L) + '²)', 'A' + key);
        K.v('等価な丸鋼の直径', 'D', 2 * Math.sqrt(A / Math.PI), 'mm', '2√(A/π)', '2√(' + f(A) + '/π)', 'D' + key);
        K.v('ブレース 1 本の許容軸力', 'Na', Pa * lb / L / nb, 'kN', 'Pa·ℓb/(L·n)', f(Pa) + '×' + f(lb) + '/(' + f(L) + '×' + nb + ')', 'Na' + key);
        if (isFinite(Nb)) {
          var Q = K.v('斜材軸力の水平成分', 'Q', Math.abs(Nb) * L / lb * nb, 'kN', 'n·N·L/ℓb', nb + '×' + f(Math.abs(Nb)) + '×' + f(L) + '/' + f(lb), 'Q' + key);
          K.check(name + ' せん断', Q, Pa, 'kN', { key: 'r' + key, sym: 'Q/Pa' });
        }
      });
    },
    excel: [{
      id: 'wa655f4d0', label: '木造ブレース置換(壁倍率).xlsx（耐力壁 1 件目、kgf・cm）', sheet: '耐力壁',
      set: function (v) {
        var x = lines(v.list)[0] || [];
        return { C76: n(x[1]), H76: n(x[2]) / 10, H77: n(x[3]) / 10, C77: v.E / 0.0980665 };
      },
      get: [
        { key: 'A', cell: 'O77', label: '等価な断面積 A', unit: 'mm2', scale: 100 },
        { key: 'D', cell: 'S78', label: '等価な直径 D', unit: 'mm' }
      ],
      note: 'エクセルは γ=150・n=2 固定、倍率 1 = 200kgf/m。直径は π=3.14。'
    }, {
      id: 'wab3dd3a7', label: '木造ブレース置換(壁倍率) N mm.xlsx（耐力壁 A1）', sheet: '耐力壁',
      set: function (v) {
        var x = lines(v.list)[0] || [];
        return { C74: n(x[1]), H74: n(x[2]), H75: n(x[3]), C75: v.E, Z75: isFinite(n(x[4])) ? n(x[4]) : 0 };
      },
      get: [
        { key: 'A', cell: 'O75', label: '等価な断面積 A', unit: 'mm2' },
        { key: 'D', cell: 'S76', label: '等価な直径 D', unit: 'mm' },
        { key: 'Pa', cell: 'Y75', label: '許容せん断耐力 Pa', unit: 'kN' },
        { key: 'Q', cell: 'AA75', label: '斜材軸力の水平成分 Q', unit: 'kN' }
      ],
      note: 'A の差 2% はエクセルが倍率 1 = 2N/mm（1.96 のところ）を使うため。Pa の 10 倍の差はエクセル Y75 の式（L に ×10）の誤り、照合メモ参照。'
    }]
  });
})();
