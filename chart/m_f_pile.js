/* 3-11 杭の許容支持力（平成13年国交告第1113号 第5 の形）
 *   Ra = 1/3·{ α'·β'·α·N·Ap + (β·Ns·Ls + γ·qu·Lc)·φ } − W   （長期）
 *   チャート8 は東京都「基礎構造審査要領」の係数と最大耐力表・L/d 低減を使う。表は未対応（係数は入力で変更可）。
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  // 告示 1113 号の係数（極限支持力の係数。長期はこの 1/3）
  var TYPES = {
    cast: { l: '場所打ちコンクリート杭（アースドリル等）', a: 150, b: 10 / 3, g: 1 / 2, W: true },
    bored: { l: '既製杭 セメントミルク工法（埋込み）', a: 200, b: 10 / 3, g: 1 / 2, W: false },
    driven: { l: '既製杭・鋼管杭 打込み', a: 300, b: 10 / 3, g: 1 / 2, W: false }
  };

/*FZ-BEGIN*/
  function fzArr(x1, y1, x2, y2) {
    var G = CHART.fig, a = Math.atan2(y2 - y1, x2 - x1), s = 7, co = Math.cos, si = Math.sin;
    return G.L(x1, y1, x2, y2, { w: 1.4 }) + G.P('M' + x2 + ' ' + y2 + 'L' + (x2 - s * co(a - 0.4)) + ' ' + (y2 - s * si(a - 0.4)) + 'L' + (x2 - s * co(a + 0.4)) + ' ' + (y2 - s * si(a + 0.4)) + 'Z', { fill: '#1f2a33', w: 0.6 });
  }
  function fzRows(s) { return String(s == null ? '' : s).split(/[;；\n]/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) { return t.split(/[,，、\s]+/).filter(function (x) { return x !== ''; }); }); }
  function fzGround(x1, x2, y) { var G = CHART.fig, s = G.L(x1, y, x2, y, { w: 1.6 }); for (var x = x1 + 5; x < x2; x += 7) s += G.L(x, y, x - 5, y + 7, { w: 0.6 }); return s; }
  function fzAdd(fig, extra) { return { title: fig.title, svg: fig.svg.replace(/<\/svg>$/, extra + '</svg>') }; }
  function fzMom(x, y, r) { var G = CHART.fig; return G.P('M' + (x + r) + ' ' + y + 'A ' + r + ' ' + r + ' 0 1 1 ' + x + ' ' + (y - r), { w: 1.3 }) + G.P('M' + (x + 6) + ' ' + (y - r) + 'L' + (x - 1) + ' ' + (y - r - 4) + 'L' + (x - 1) + ' ' + (y - r + 4) + 'Z', { fill: '#1f2a33', w: 0.5 }); }
  function fzFig(v) {
    var G = CHART.fig, Lp = +v.Lp, ls = +v.Ls || 0, lc = +v.Lc || 0, rest = Math.max(0, Lp - ls - lc), ly = [], tx = '', k = 180 / Lp, y = 30;
    function add(name, h, a, b) {
      if (!(h > 0)) return;
      ly.push({ name: name, h: h });
      tx += G.T(128, y + h * k / 2 - 1, a, { a: 'start', size: 10 }) + G.T(128, y + h * k / 2 + 11, b, { a: 'start', size: 10, c: '#5d6b77' });
      y += h * k;
    }
    add('砂質土', ls, 'Ns = ' + v.Ns, 'Ls = ' + ls + ' m');
    add('粘性土', lc, 'qu = ' + v.qu, 'Lc = ' + lc + ' m');
    add('支持層', rest, 'N = ' + v.N, rest + ' m（先端）');
    var fig = G.pile({ L: Lp, D: v.D, Db: v.type === 'cast' ? v.Db : 0, N: v.Nd > 0 ? 'N = ' + v.Nd + ' kN' : '軸力 N', layers: ly, title: '杭と地層（層の並びは概念）' });
    return [fzAdd(fig, tx)];
  }

/*FZ-END*/
  C.register({
    id: 'f_pile', group: '基礎', no: '3-11', title: '杭の許容支持力',
    ref: '平成13年国交告第1113号 第5／チャート8 マニュアル 3-11',
    figure: fzFig, /*FZ*/
    inputs: [
      { h: '杭' },
      { key: 'type', label: '杭の種類', type: 'sel', def: 'cast', options: Object.keys(TYPES).map(function (k) { return { v: k, l: TYPES[k].l }; }) },
      { key: 'D', label: '軸部径（外径）', sym: 'D', unit: 'mm', def: 1200 },
      { key: 'Db', label: '拡底径', sym: 'Db', unit: 'mm', def: 0, note: 'なしは 0', show: function (v) { return v.type === 'cast'; } },
      { key: 'eta', label: '先端閉塞効率（鋼管杭）', sym: 'η', def: 1, note: '鋼管杭以外は 1', show: function (v) { return v.type !== 'cast'; } },
      { key: 'Lp', label: '杭長', sym: 'L', unit: 'm', def: 30 },
      { key: 'gp', label: '地中の杭の単位重量', sym: 'γ', unit: 'kN/m3', def: 14, note: '水位以下は浮力を差し引く' },
      { h: '地盤' },
      { key: 'N', label: '先端の平均 N 値', sym: 'N', def: 50 },
      { key: 'Ns', label: '砂質部分の平均 N 値', sym: 'Ns', def: 15 },
      { key: 'Ls', label: '砂質部分の杭長', sym: 'Ls', unit: 'm', def: 10 },
      { key: 'qu', label: '粘性土部分の平均一軸圧縮強度', sym: 'qu', unit: 'kN/m2', def: 80 },
      { key: 'Lc', label: '粘性土部分の杭長', sym: 'Lc', unit: 'm', def: 15 },
      { h: '係数' },
      { key: 'ca', label: '先端支持力係数', sym: 'α', def: 0, note: '0 は告示値' },
      { key: 'cb', label: '砂質土の周面摩擦係数', sym: 'β', def: 0, note: '0 は告示値' },
      { key: 'cg', label: '粘性土の周面摩擦係数', sym: 'γ', def: 0, note: '0 は告示値' },
      { key: 'ag', label: '先端地盤による係数（行政指導）', sym: "α'", def: 1, note: '東京礫層 1.0・細砂層 0.85' },
      { key: 'bd', label: '先端径による係数（行政指導）', sym: "β'", def: 1, note: '先端径 1.5m 超の場所打ち杭' },
      { key: 'red', label: '隣地低減の有効率', def: 1 },
      { key: 'Rd', label: '設計耐力', unit: 'kN', def: 0, note: '0 は検定しない' },
      { key: 'Nd', label: '長期設計軸力', unit: 'kN', def: 0, note: '0 は検定しない' }
    ],
    calc: function (v, K) {
      var T = TYPES[v.type]; if (!T) K.stop('杭の種類が未対応');
      if (v.D <= 0 || v.Lp <= 0) K.stop('杭径・杭長を入力');
      if (v.Ls + v.Lc > v.Lp + 1e-9) K.stop('Ls + Lc が杭長を超える');
      if (v.type === 'cast' && v.Db > 0 && v.Db < v.D) K.stop('拡底径 < 軸部径');
      var a = v.ca || T.a, b = v.cb || T.b, g = v.cg || T.g;
      K.h('係数');
      K.txt('杭の種類', T.l);
      K.v('先端支持力係数', 'α', a, '', v.ca ? '入力値' : '告示 1113 第5');
      K.v('砂質土の周面摩擦係数', 'β', b, '', v.cb ? '入力値' : '告示 1113 第5');
      K.v('粘性土の周面摩擦係数', 'γ', g, '', v.cg ? '入力値' : '告示 1113 第5');
      K.h('先端支持力');
      var N = K.v('先端 N 値（上限 60）', 'N', Math.min(v.N, 60), '', 'min(N, 60)');
      var Dt = v.type === 'cast' && v.Db > 0 ? v.Db : v.D;
      var Ap0 = Math.PI * Dt * Dt / 4 / 1e6;
      var Ap = K.v('先端の断面積', 'Ap', Ap0 * (v.type === 'cast' ? 1 : v.eta), 'm2', 'π·D²/4' + (v.type !== 'cast' && v.eta !== 1 ? '·η' : ''), 'π×' + f(Dt / 1000) + '²/4' + (v.type !== 'cast' && v.eta !== 1 ? '×' + f(v.eta) : ''));
      if (v.type === 'cast' && Dt > 1500 && v.bd === 1) K.warn('先端径 1.5m 超：β\' を確認');
      var R1u = K.v('先端の極限支持力', 'Rpu', v.ag * v.bd * a * N * Ap, 'kN', "α'·β'·α·N·Ap", f(v.ag) + '×' + f(v.bd) + '×' + f(a) + '×' + f(N) + '×' + f(Ap));
      K.h('周面摩擦力');
      var Ns = K.v('砂質部分の N 値（上限 30）', 'Ns', Math.min(v.Ns, 30), '', 'min(Ns, 30)');
      var qu = K.v('粘性土部分の qu（上限 200）', 'qu', Math.min(v.qu, 200), 'kN/m2', 'min(qu, 200)');
      var phi = K.v('杭の周長', 'φ', Math.PI * v.D / 1000, 'm', 'π·D', 'π×' + f(v.D / 1000));
      var R2u = K.v('周面の極限摩擦力', 'Rfu', (b * Ns * v.Ls + g * qu * v.Lc) * phi, 'kN', '(β·Ns·Ls + γ·qu·Lc)·φ', '(' + f(b) + '×' + f(Ns) + '×' + f(v.Ls) + '+' + f(g) + '×' + f(qu) + '×' + f(v.Lc) + ')×' + f(phi));
      K.h('許容支持力（長期）');
      var R1 = K.v('先端支持による許容支持力', 'R1', R1u / 3, 'kN', 'Rpu/3', f(R1u) + '/3', 'R1');
      var R2 = K.v('周面摩擦による許容支持力', 'R2', R2u / 3, 'kN', 'Rfu/3', f(R2u) + '/3', 'R2');
      var W = 0;
      if (T.W) {
        var Ab = Math.PI * v.D * v.D / 4 / 1e6;
        W = K.v('杭の自重（軸部）', 'W', v.gp * Ab * v.Lp, 'kN', 'γ·(π·D²/4)·L', f(v.gp) + '×' + f(Ab) + '×' + f(v.Lp), 'W');
        if (Dt > v.D) K.warn('拡底部の自重の増分は含まない');
      } else K.note('既製杭は自重を差し引かない（マニュアル 3-11）');
      var Ra = K.v('許容支持力', 'Ra', R1 + R2 - W, 'kN', 'R1 + R2 − W', f(R1) + '+' + f(R2) + '−' + f(W), 'Ra');
      K.v('短期の許容支持力', 'Ras', 2 * (R1 + R2) - W, 'kN', '2(R1 + R2) − W', '', 'Ras');
      K.v('径長さ比', 'L/d', v.Lp * 1000 / v.D, '', 'L/D');
      var Ra1 = K.v('隣地低減後の許容支持力', 'Ra1', v.red * Ra, 'kN', '有効率·Ra', f(v.red) + '×' + f(Ra), 'Ra1');
      K.note('行政指導の最大耐力（Ra2）・L/d 低減・杭材の許容耐力は未対応');
      if (v.Rd > 0) K.check('設計耐力', v.Rd, Ra1, 'kN', { key: 'rRd', sym: 'Rd/Ra1' });
      if (v.Nd > 0) K.check('長期軸力', v.Nd, v.Rd > 0 ? v.Rd : Ra1, 'kN', { key: 'rN', sym: v.Rd > 0 ? 'N/Rd' : 'N/Ra1' });
    },
    excel: []
  });
})();
