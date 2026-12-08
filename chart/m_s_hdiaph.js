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

  // ---- 部材図用の作図部品（このファイル内だけで使う）
  function figKit() {
    var G = CHART.fig, T = G.T, L = G.L, R = G.R, P = G.P, INK = '#1f2a33', MUTE = '#5d6b77', FILL = '#e9edf1', k = {};
    k.r = function (x) { return Math.round(x * 10) / 10; };
    k.g = function (x) { return String(Math.round(x * 100) / 100); };
    k.ar = function (x1, y1, x2, y2, w) {
      var a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), s = Math.sin(a), h = 8, b = 3.5;
      return L(x1, y1, x2, y2, { w: w || 1.6 }) + P('M' + k.r(x2) + ' ' + k.r(y2) + 'L' + k.r(x2 - h * c + b * s) + ' ' + k.r(y2 - h * s - b * c) + 'L' + k.r(x2 - h * c - b * s) + ' ' + k.r(y2 - h * s + b * c) + 'Z', { fill: INK, w: 0.5 });
    };
    k.pin = function (x, y) { return P('M' + x + ' ' + y + 'L' + (x - 8) + ' ' + (y + 13) + 'H' + (x + 8) + 'Z', { fill: '#fff' }) + L(x - 12, y + 13, x + 12, y + 13); };
    k.roller = function (x, y) { return P('M' + x + ' ' + y + 'L' + (x - 8) + ' ' + (y + 11) + 'H' + (x + 8) + 'Z', { fill: '#fff' }) + G.C(x - 4, y + 14, 2.5) + G.C(x + 4, y + 14, 2.5) + L(x - 12, y + 17, x + 12, y + 17); };
    k.wallL = function (x, y, h) { var s = L(x, y - h, x, y + h, { w: 2 }); for (var i = -h; i < h; i += 6) s += L(x, y + i, x - 6, y + i + 6, { w: 0.8 }); return s; };
    k.hatchB = function (x1, x2, y) { var s = L(x1, y, x2, y, { w: 2 }); for (var i = x1; i < x2; i += 6) s += L(i, y, i - 5, y + 6, { w: 0.8 }); return s; };
    // H 形断面（左上 x0,y0・寸法は描画単位）
    k.hsec = function (x0, y0, H, B, tw, tf) {
      var cx = x0 + B / 2, r = k.r;
      return P('M' + r(x0) + ' ' + r(y0) + 'h' + r(B) + 'v' + r(tf) + 'H' + r(cx + tw / 2) + 'V' + r(y0 + H - tf) + 'H' + r(x0 + B) + 'v' + r(tf) + 'H' + r(x0) + 'v' + r(-tf) + 'H' + r(cx - tw / 2) + 'V' + r(y0 + tf) + 'H' + r(x0) + 'Z', { fill: FILL });
    };
    // 梁の線モデル（連続スパン／片持ち）o: { n, labels, w, P, cant, title }
    k.beam = function (o) {
      var n = o.n || 1, x1 = 40, x2 = o.cant ? 320 : 340, y = 66, s = '', i, xs = [];
      for (i = 0; i <= n; i++) xs.push(x1 + (x2 - x1) * i / n);
      if (o.w) { for (i = 0; i <= 10; i++) { var xa = x1 + (x2 - x1) * i / 10; s += k.ar(xa, y - 30, xa, y - 3, 1); } s += L(x1, y - 30, x2, y - 30, { w: 1 }) + T((x1 + x2) / 2, y - 36, o.w); }
      if (o.P) { for (i = 0; i < n; i++) { var xp = o.cant ? x2 : (xs[i] + xs[i + 1]) / 2; s += k.ar(xp, y - 52, xp, y - 3, 2) + T(xp + 6, y - 46, o.P, { a: 'start' }); } }
      s += R(x1, y - 3, x2 - x1, 6, { fill: FILL });
      if (o.cant) s += k.wallL(x1, y, 22);
      else xs.forEach(function (x, j) { s += j === 0 ? k.pin(x, y + 3) : k.roller(x, y + 3); });
      for (i = 0; i < n; i++) s += G.dimH(xs[i], xs[i + 1], y + 48, (o.labels && o.labels[i]) || '');
      return { title: o.title || '梁のモデル', svg: G.svg(380, y + 62, s) };
    };
    // 断面図に荷重方向の矢印を足す（dir: 'v' 鉛直 / 'h' 水平）
    k.addArrow = function (fig, dir, label) {
      var m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(fig.svg); if (!m) return fig;
      var W = +m[1], H = +m[2], cx = W - 52, cy = H / 2 + 6, b;
      b = dir === 'v' ? k.ar(cx, cy - 26, cx, cy + 22) + T(cx, cy + 38, label, { size: 10.5 }) : k.ar(cx - 26, cy, cx + 24, cy) + T(cx, cy + 18, label, { size: 10.5 });
      return { title: fig.title, svg: fig.svg.replace('</svg>', b + '</svg>') };
    };
    // 合成梁の断面（H 形鋼＋スラブ＋スタッド）o: { name, aL, aR, t, hd, st: { rows, g, d } }
    k.comp = function (o) {
      var p = CHART.steel && CHART.steel.get ? CHART.steel.get(o.name) : null, s = '', r = k.r;
      if (!p || p.kind !== 'H') return null;
      var kk = Math.min(150 / p.H, 0.6), cx = 190, ys = 36, t = (o.t || 100) * kk, hd = (o.hd || 0) * kk, yb = ys + t + hd, bw = p.B * kk, hh = p.H * kk;
      var x1 = 40, x2 = 340;
      s += P('M' + x1 + ' ' + ys + 'H' + x2 + 'V' + r(ys + t) + 'H' + x1 + 'Z', { fill: '#f4f1ea', w: 1.2 });
      [x1, x2].forEach(function (x, i) { var d = i ? 1 : -1; s += L(x + d * 4, ys - 3, x - d * 4, ys + t / 2, { w: 0.8 }) + L(x - d * 4, ys + t / 2, x + d * 4, ys + t + 3, { w: 0.8 }); });
      s += k.hsec(cx - bw / 2, yb, hh, bw, Math.max(2, p.tw * kk), Math.max(2, p.tf * kk));
      if (o.st) {
        var rows = Math.max(1, +o.st.rows || 1), gg = (+o.st.g || 100) * kk, dd = Math.max(2.5, (+o.st.d || 19) * kk), sh = hd + t * 0.75 + 0;
        for (var i = 0; i < rows; i++) {
          var xs = rows === 1 ? cx : cx - gg * (rows - 1) / 2 + gg * i;
          s += R(xs - dd / 2, yb - sh, dd, sh, { fill: '#fff', w: 0.9 }) + R(xs - dd * 0.9, yb - sh - 2.5, dd * 1.8, 2.5, { fill: INK });
        }
        if (rows >= 2) s += G.dimH(cx - gg * (rows - 1) / 2, cx + gg * (rows - 1) / 2, yb + hh + 16, 'g = ' + o.st.g);
      }
      s += G.dimV(x2 + 12, ys, ys + t, 't = ' + o.t);
      if (o.hd > 0) s += G.dimV(x2 + 12, ys + t, yb, "t' = " + o.hd);
      s += G.dimV(cx + bw / 2 + 24, yb, yb + hh, 'H = ' + p.H) + T(x1 + 4, yb + 14, p.name, { a: 'start', size: 10.5 });
      s += T(x1 + 2, ys - 8, o.aL > 0 ? '左 a1 = ' + o.aL + ' m' : '左：スラブなし', { a: 'start', size: 10.5 }) + T(x2 - 2, ys - 8, o.aR > 0 ? '右 a2 = ' + o.aR + ' m' : '右：スラブなし', { a: 'end', size: 10.5 }) + T(cx, ys - 22, 'a1・a2：隣の梁との内法', { size: 10, c: MUTE });
      return { title: o.title || '合成梁の断面', svg: G.svg(380, yb + hh + 30, s) };
    };
    return k;
  }

  CHART.register({
    id: 's_hdiaph', group: 'S', no: 'S-4', title: '水平構面の設計（ブレース・焼抜き栓溶接・スタッド）',
    ref: 'S規準 2005、デッキプレート床構造設計・施工規準（焼抜き栓溶接）、SRC 耐震診断基準・各種合成構造設計指針（スタッド）',
    figure: function (v) {
      var G = CHART.fig, kt = figKit(), T = G.T, L = G.L, out = [], s = '', i, r = kt.r;
      var direct = v.qin === '直接入力', Q = direct ? v.Qd : v.A * v.w * v.k * v.al;
      // 1) 水平構面の平面
      var x0 = 110, y0 = 34, w = 240, h = 110;
      s += G.R(x0, y0, w, h, { fill: '#f4f1ea', w: 1.4 });
      if (v.type === '水平ブレース') { for (i = 0; i < 4; i++) { var xa = x0 + w * i / 4, xb = x0 + w * (i + 1) / 4; s += L(xa, y0, xb, y0 + h, { w: 1.2 }) + L(xa, y0 + h, xb, y0, { w: 1.2 }); } }
      else { for (i = 1; i < 4; i++) s += L(x0 + w * i / 4, y0, x0 + w * i / 4, y0 + h, { w: 1, c: '#5d6b77' }); }
      s += kt.ar(x0 - 54, y0 + h / 2, x0 - 2, y0 + h / 2, 2.2) + T(x0 - 4, y0 + h / 2 - 8, 'Q = ' + kt.g(Q) + ' kN', { a: 'end' });
      s += T(x0 + w / 2, y0 + h + 18, direct ? '水平力 Q を直接入力' : '負担面積 A = ' + v.A + ' m2、床重量 w = ' + v.w + ' kN/m2、k = ' + v.k + (v.al !== 1 ? '、α = ' + v.al : ''), { size: 10.5 });
      s += T(x0 + w / 2, y0 + h + 34, v.type === '水平ブレース' ? '構面内の水平ブレース（模式。実際は ' + v.nb + ' 本）' : v.type === '焼抜き栓溶接' ? '鉄骨梁に焼抜き栓溶接で床デッキを止め、Q を伝える（模式）' : '鉄骨梁に頭付きスタッドで床スラブを止め、Q を伝える（模式）', { size: 10, c: '#5d6b77' });
      out.push({ title: '水平構面と水平力', svg: G.svg(420, y0 + h + 46, s) });
      // 2) 伝達要素
      var s2 = '';
      if (v.type === '水平ブレース') {
        var bx = 70, by = 30, bw = 150, bh = 90, th = +v.th || 30, ba = th * Math.PI / 180;
        var bw2 = bh / Math.tan(ba); bw2 = Math.min(bw2, 230); var bh2 = bw2 * Math.tan(ba);
        s2 += G.R(bx, by, bw2, bh2, { fill: '#f4f1ea', w: 1.4 }) + L(bx, by + bh2, bx + bw2, by, { w: 2 });
        s2 += kt.ar(bx - 44, by + bh2 / 2, bx - 2, by + bh2 / 2, 2) + T(bx - 44, by + bh2 / 2 - 8, 'Q', { a: 'start' });
        s2 += P0(bx, by + bh2, bw2, ba) + T(bx + 52, by + bh2 - 4, 'θ = ' + th + '°', { a: 'start', size: 10.5 });
        s2 += T(bx + bw2 + 10, by + 14, 'ブレース ' + v.rod + '（' + v.mat + '）', { a: 'start', size: 10.5 }) + T(bx + bw2 + 10, by + 30, '本数 n = ' + v.nb + ' 本', { a: 'start', size: 10.5 }) + T(bx + bw2 + 10, by + 46, 'N = Q /(n·cosθ)', { a: 'start', size: 10.5 });
        out.push({ title: '水平ブレース（力の向きと角度）', svg: G.svg(Math.max(380, bx + bw2 + 130), by + bh2 + 30, s2) });
      } else {
        var lm = v.type === '焼抜き栓溶接' ? +v.Lw : +v.Ls * 1000, pt = v.type === '焼抜き栓溶接' ? +v.pw : +v.ps, xa0 = 40, xa1 = 340, cnt = Math.max(1, v.type === '焼抜き栓溶接' ? Math.floor(lm / pt) : Math.floor(lm / pt) + 1), yb = 60;
        s2 += G.R(xa0, yb, xa1 - xa0, 12, { fill: '#e9edf1', w: 1.2 }) + G.R(xa0, yb - 8, xa1 - xa0, 8, { fill: '#f4f1ea', w: 1 });
        var step = Math.max(1, Math.ceil(cnt / 50));
        for (i = 0; i < cnt; i += step) {
          var xs = xa0 + (cnt === 1 ? (xa1 - xa0) / 2 : (xa1 - xa0) * (v.type === '焼抜き栓溶接' ? (i + 0.5) / cnt : i / (cnt - 1)));
          if (v.type === '焼抜き栓溶接') s2 += G.C(xs, yb - 4, 3, { fill: '#1f2a33' }); else s2 += L(xs, yb - 8, xs, yb - 20, { w: 1.2 }) + G.R(xs - 3, yb - 22, 6, 2.5, { fill: '#1f2a33' });
        }
        s2 += G.dimH(xa0, xa1, yb + 34, (v.type === '焼抜き栓溶接' ? '溶接する梁の長さ L = ' + lm + ' mm' : 'スタッドを打つ梁の長さ L = ' + v.Ls + ' m'));
        s2 += T(xa0, yb - 34, v.type === '焼抜き栓溶接' ? 'デッキ t = ' + v.tdk + ' mm、焼抜き栓溶接 @' + pt + '（約 ' + cnt + ' か所）' : 'スタッド φ' + v.sd + ' @' + pt + ' × ' + v.rs + ' 列（約 ' + cnt * v.rs + ' 本）', { a: 'start', size: 10.5 });
        s2 += T(xa0, yb + 24, '鉄骨梁（側面）', { a: 'start', size: 10, c: '#5d6b77' });
        out.push({ title: v.type === '焼抜き栓溶接' ? '焼抜き栓溶接の配置（梁の側面）' : '頭付きスタッドの配置（梁の側面）', svg: G.svg(380, yb + 52, s2) });
      }
      function P0(x, y, w, a) { return G.P('M' + r(x + 46) + ' ' + r(y) + 'A 46 46 0 0 0 ' + r(x + 46 * Math.cos(a)) + ' ' + r(y - 46 * Math.sin(a)), { w: 0.9 }); }
      return out;
    },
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
