/* 木造 壁量等の基準（令和7年施行）：必要壁量・存在壁量・柱の小径
 *   必要壁量（地震）：昭56建告1100 第三（令和7年改正） Lw = Ai·C0·Σwi /(0.0196·Afi)、Ai = 1 + (1/√αi − αi)·2T/(1+3T)、T = 0.03h
 *   荷重の求め方は（公財）日本住宅・木材技術センター「表計算ツール（多機能版）ver1.2.1」と同じ（長方形平面のモデルで壁・屋根を床面積当たりに換算）
 *   必要壁量（風）：令46条4項 表3（見付面積 × 50cm/m2、特定行政庁が指定する区域は 75）
 *   柱の小径：令43条1項・6項、平12建告1349 第一第2項（N ≦ 1.1/3·η·Fc·A、有効細長比 150 以下）
 *   住宅性能表示（耐震等級2・3）：Z と積雪（0.35倍）を加え、×1.25・×1.5
 * 未対応：3階建て、枠組壁工法、準耐力壁等の扱い（倍率は入力値をそのまま使う）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var YN = ['しない', 'する'];
  var ROOF = { '瓦屋根（ふき土無）': 990, 'スレート屋根': 740, '金属板ぶき': 500 };
  var WALL = { '土塗り壁等': 1000, 'モルタル等': 890, 'サイディング': 600, '金属板張': 500, '下見板張': 350 };
  var POS = ['外周', '内部', '下屋外周', '下屋内部'];
  function ru(x, d) { var p = Math.pow(10, d || 0); return Math.ceil(x * p - 1e-9) / p; }
  function rd(x, d) { var p = Math.pow(10, d || 0); return Math.floor(x * p + 1e-9) / p; }
  function two(v) { return v.st === '2階建て'; }
  function perf(v) { return v.perf === 'する'; }
  // 「1 行 1 件、カンマ区切り」（; でも区切れる）
  function lines(s) {
    return String(s || '').split(/[\n;]/).map(function (x) { return x.trim(); }).filter(function (x) { return x; })
      .map(function (x) { return x.split(/[,，、\t]/).map(function (y) { return y.trim(); }); });
  }
  function n(s) { var x = Number(String(s).replace(/[０-９．]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })); return x; }

  CHART.register({
    id: 'w_wall2025', group: '木造', no: '木-21', title: '壁量等の基準（令和7年施行）',
    ref: '令46条・昭56建告1100（令和7年改正）、令43条・平12建告1349、住木センター表計算ツール（多機能版）',
    figure: function (v) {
      var G = CHART.fig, T = G.T, L = G.L, R = G.R, P = G.P, ok = function (x, d) { x = +x; return x >= 0 && isFinite(x) ? x : d; };
      var two = v.st !== '平屋', h1 = ok(v.h1, 3), h2 = two ? ok(v.h2, 3) : 0, hr = ok(v.hr, 1.8), hb = ok(v.hb, 0.5), eave = ok(v.eave, 0.5), sl = ok(v.slope, 4);
      var Lx = Math.max(ok(v.Lx, 16.5), 1), Ly = Math.max(ok(v.Ly, 6), 1);
      var H = hb + h1 + h2 + hr, k = Math.min(170 / H, 22), x0 = 80, wB = 120, s = '';
      var yG = 30 + H * k, yF1 = yG - hb * k, yF2 = yF1 - h1 * k, yE = yF2 - h2 * k, yR = yE - hr * k;
      s += L(x0 - 30, yG, x0 + wB + 50, yG, { w: 0.8, dash: '6 3' }) + T(x0 + wB + 52, yG + 4, 'GL', { a: 'start', size: 10 });
      s += R(x0, yF1, wB, yG - yF1, { fill: '#e9edf1' });
      s += R(x0, yE, wB, yF1 - yE, { fill: '#f4f1ea', w: 1.2 });
      if (two) s += L(x0, yF2, x0 + wB, yF2, { w: 1 });
      var ex = Math.min(28, Math.max(6, eave * k * 1.5));
      s += P('M' + (x0 - ex) + ' ' + yE + 'L' + (x0 + wB / 2) + ' ' + yR + 'L' + (x0 + wB + ex) + ' ' + yE + 'Z', { fill: '#fff' });
      s += G.dimV(x0 - 38, yF2, yF1, '1階 h1 = ' + h1);
      if (two) s += G.dimV(x0 - 38, yE, yF2, '2階 h2 = ' + h2);
      s += G.dimV(x0 + wB + 30, yR, yE, hr + ' m');
      s += T(8, yG + 20, '土台＋基礎 ' + hb + ' m', { a: 'start', size: 10 }) + T(8, yG + 34, (v.roof || '') + '、' + sl + '寸勾配、軒の出 ' + eave + ' m', { a: 'start', size: 10 });
      var o1 = { title: '断面の概略（階高・屋根）', svg: G.svg(Math.max(x0 + wB + 80, 340), yG + 44, s) };
      var kp = Math.min(220 / Lx, 90 / Ly), w2 = Lx * kp, h2p = Ly * kp, p = R(50, 20, w2, h2p, { fill: '#f4f1ea', w: 1.4 });
      p += G.dimH(50, 50 + w2, 20 + h2p + 22, 'Lx = ' + Lx + ' m（荷重換算用）') + G.dimV(36, 20, 20 + h2p, 'Ly = ' + Ly);
      p += T(50 + w2 / 2, 20 + h2p / 2 + 4, '1階 ' + (v.A1 || '') + ' m2' + (two ? '、2階 ' + (v.A2 || '') + ' m2' : ''), { size: 10.5 });
      return [o1, { title: '平面の概略（荷重換算用の長方形）', svg: G.svg(50 + w2 + 40, h2p + 56, p) }];
    },
    inputs: [
      { h: '建物' },
      { key: 'st', label: '階数', type: 'sel', options: ['2階建て', '平屋'], def: '2階建て' },
      { key: 'use', label: '用途', type: 'sel', options: ['住宅', '事務所'], def: '住宅' },
      { key: 'perf', label: '住宅性能表示（耐震等級）', type: 'sel', options: YN, def: 'しない' },
      { key: 'Z', label: '地震地域係数', sym: 'Z', type: 'sel', options: ['1.0', '0.9', '0.8', '0.7'], def: '1.0', show: perf },
      { key: 'C0', label: '標準せん断力係数', sym: 'C0', def: 0.2 },
      { key: 'h2', label: '2階階高', sym: 'h2', unit: 'm', def: 3.0, show: two },
      { key: 'h1', label: '1階階高', sym: 'h1', unit: 'm', def: 3.0 },
      { key: 'hr', label: '最高高さ − 軒高', unit: 'm', def: 1.8 },
      { key: 'hb', label: '土台＋基礎の高さ', unit: 'm', def: 0.5 },
      { key: 'A2', label: '2階床面積', sym: 'Af2', unit: 'm2', def: 50, show: two },
      { key: 'A1', label: '1階床面積', sym: 'Af1', unit: 'm2', def: 66 },
      { key: 'eave', label: '軒の出', unit: 'm', def: 0.5 },
      { key: 'slope', label: '屋根勾配', unit: '寸', def: 4 },
      { key: 'Lx', label: '荷重換算用の平面 長辺', unit: 'm', def: 16.5 },
      { key: 'Ly', label: '荷重換算用の平面 短辺', unit: 'm', def: 6.0 },
      { key: 'op', label: '外壁の開口率', def: 0.09 },
      { h: '荷重' },
      { key: 'roof', label: '屋根', type: 'sel', options: ['瓦屋根（ふき土無）', 'スレート屋根', '金属板ぶき', '任意'], def: 'スレート屋根' },
      { key: 'wr', label: '屋根の重量（屋根面積当たり）', unit: 'N/m2', def: 740, show: function (v) { return v.roof === '任意'; } },
      { key: 'pv', label: '太陽光発電設備等', type: 'sel', options: ['なし', 'あり（200N/m2）', '任意'], def: 'なし' },
      { key: 'pvkg', label: '設備等の質量', unit: 'kg', def: 0, show: function (v) { return v.pv === '任意'; } },
      { key: 'qce', label: '天井（屋根）断熱材', unit: 'N/m2', def: 100 },
      { key: 'wall', label: '外壁', type: 'sel', options: ['土塗り壁等', 'モルタル等', 'サイディング', '金属板張', '下見板張', '任意'], def: 'サイディング' },
      { key: 'ww', label: '外壁の重量（壁面積当たり）', unit: 'N/m2', def: 600, show: function (v) { return v.wall === '任意'; } },
      { key: 'qwi', label: '外壁断熱材（壁面積当たり）', unit: 'N/m2', def: 70 },
      { key: 'qop', label: '開口部（開口面積当たり）', unit: 'N/m2', def: 400 },
      { key: 'qiw', label: '内壁（階高2.8m・床面積当たり）', unit: 'N/m2', def: 200 },
      { key: 'qf', label: '床', unit: 'N/m2', def: 610, show: two },
      { key: 'snow', label: '多雪区域', type: 'sel', options: YN, def: 'しない', show: perf },
      { key: 'ds', label: '垂直積雪量', unit: 'cm', def: 100, show: function (v) { return perf(v) && v.snow === 'する'; } },
      { key: 'ps', label: '積雪の単位荷重', unit: 'N/m2/cm', def: 30, show: function (v) { return perf(v) && v.snow === 'する'; } },
      { h: '存在壁量' },
      { key: 'grade', label: '比べる必要壁量', type: 'sel', options: ['基準法', '等級2', '等級3'], def: '基準法', show: perf },
      { key: 'walls', label: '耐力壁（階, 方向 X/Y, 倍率, 長さm）', type: 'text', def: '2,X,2.5,4.55; 2,X,2.5,3.64; 2,Y,2.5,5.46; 2,Y,2.5,3.64; 1,X,2.5,6.37; 1,X,4,3.64; 1,Y,2.5,7.28; 1,Y,4,2.73', note: '1 件ずつ ; か改行で区切る' },
      { key: 'Sx', label: '見付面積（X方向の壁が受ける風）', unit: 'm2', cols: ['2階', '1階'], def: [12, 28] },
      { key: 'Sy', label: '見付面積（Y方向の壁が受ける風）', unit: 'm2', cols: ['2階', '1階'], def: [18, 40] },
      { key: 'qw', label: '風の必要壁量（見付面積当たり）', unit: 'cm/m2', type: 'sel', options: ['50', '75'], def: '50' },
      { h: '柱の小径' },
      { key: 'dl2', label: '2階 階高から引く横架材せい', unit: 'mm', def: 105, show: two },
      { key: 'dl1', label: '1階 階高から引く横架材せい', unit: 'mm', def: 120 },
      { key: 'cols', label: '柱（階, 外周/内部/下屋外周/下屋内部, Fc, 短辺mm, 長辺mm, 負担面積m2）', type: 'text', def: '2,外周,20.4,105,105,5; 2,内部,20.4,105,105,5; 1,外周,20.4,105,105,5; 1,内部,20.4,105,105,5; 1,外周,20.4,120,120,9', note: 'Fc：すぎ無等級 17.7、すぎ甲種2級 20.4、E95-F315 26.0' }
    ],
    calc: function (v, K) {
      var tw = two(v), pf = perf(v);
      var A1 = v.A1, A2 = tw ? v.A2 : 0, h1 = v.h1, h2 = tw ? v.h2 : 0;
      if (!(A1 > 0) || (tw && !(A2 > 0))) K.stop('床面積が未入力');
      if (!(h1 > 0) || (tw && !(h2 > 0))) K.stop('階高が未入力');
      if (!(v.Lx > 0 && v.Ly > 0)) K.stop('荷重換算用の平面が未入力');
      if (!(v.op >= 0 && v.op < 1)) K.stop('開口率は 0〜1');
      var Lx = v.Lx, Ly = v.Ly, e = v.eave, g = v.slope;
      var P = v.use === '事務所' ? 800 : 600, Pc = v.use === '事務所' ? 1800 : 1300;
      var Z = pf ? Number(v.Z) : 1;

      K.h('屋根の荷重（床面積当たり）');
      var Fr = K.v('屋根面積の割増係数', 'Fr', (Lx + 2 * e) * (Ly + 2 * e) * Math.sqrt(g * g + 100) / 10 / (Lx * Ly), '',
        '(Lx+2e)(Ly+2e)·√(勾配²+10²)/10 /(Lx·Ly)', '(' + f(Lx) + '+2×' + f(e) + ')(' + f(Ly) + '+2×' + f(e) + ')×√(' + f(g) + '²+100)/10/(' + f(Lx) + '×' + f(Ly) + ')');
      var wr0 = v.roof === '任意' ? v.wr : ROOF[v.roof];
      var Gr = K.v('屋根（' + v.roof + '）', 'Gr', wr0 * Fr, 'N/m2', 'w·Fr', f(wr0) + '×' + f(Fr));
      var Ms = 0;
      if (v.pv === 'あり（200N/m2）') Ms = K.v('太陽光発電設備等', 'Ms', 200 * Fr, 'N/m2', '200·Fr', '200×' + f(Fr));
      else if (v.pv === '任意') Ms = K.v('太陽光発電設備等', 'Ms', v.pvkg * 9.8 / Math.max(A1, A2), 'N/m2', '質量×9.8/max(Af)', f(v.pvkg) + '×9.8/' + f(Math.max(A1, A2)));
      var D1 = K.v('天井（屋根）断熱材', 'D1', v.qce, 'N/m2', '入力');
      var Wr = K.v('屋根の合計', 'Wr', Gr + Ms + D1, 'N/m2', 'Gr+Ms+D1', f(Gr) + '+' + f(Ms) + '+' + f(D1));
      var Sn = 0;
      if (pf && v.snow === 'する') {
        var Fp = (Lx + 2 * e) * (Ly + 2 * e) / (Lx * Ly);
        Sn = K.v('積雪（地震力算定用）', 'S', v.ds * v.ps * 0.35 * Fp, 'N/m2', 'ds·ps·0.35·(Lx+2e)(Ly+2e)/(Lx·Ly)', f(v.ds) + '×' + f(v.ps) + '×0.35×' + f(Fp));
      }

      K.h('壁の荷重（床面積当たり、10N/m2 単位に切上げ）');
      var ww0 = v.wall === '任意' ? v.ww : WALL[v.wall];
      var per = 2 * (Lx + Ly) / (Lx * Ly);
      function wallLoad(i, h) {
        var go = K.v(i + '階 外壁（' + v.wall + '）', 'Gow' + i, ru(ww0 * per * h * (1 - v.op), -1), 'N/m2', 'w·2(Lx+Ly)·h·(1−開口率)/(Lx·Ly)', f(ww0) + '×' + f(per) + '×' + f(h) + '×' + f(1 - v.op));
        var gi = K.v(i + '階 外壁断熱材', 'D3', ru(v.qwi * per * h * (1 - v.op), -1), 'N/m2', 'w·2(Lx+Ly)·h·(1−開口率)/(Lx·Ly)', f(v.qwi) + '×' + f(per) + '×' + f(h) + '×' + f(1 - v.op));
        var gp = K.v(i + '階 開口部', 'D4', ru(v.qop * per * h * v.op, -1), 'N/m2', 'w·2(Lx+Ly)·h·開口率/(Lx·Ly)', f(v.qop) + '×' + f(per) + '×' + f(h) + '×' + f(v.op));
        var gw = K.v(i + '階 内壁', 'Giw' + i, v.qiw * h / 2.8, 'N/m2', 'w·h/2.8', f(v.qiw) + '×' + f(h) + '/2.8');
        var t = K.v(i + '階 壁の合計', 'Ww' + i, go + gi + gp + gw, 'N/m2', 'Gow+D3+D4+Giw', f(go) + '+' + f(gi) + '+' + f(gp) + '+' + f(gw));
        return { all: t, iw: gw };
      }
      var W2 = tw ? wallLoad(2, h2) : null, W1 = wallLoad(1, h1);

      K.h('地震力用の重量（1階床面積当たり）');
      var r = tw ? A2 / A1 : 1;
      if (tw) K.v('床面積比', 'r', r, '', 'Af2/Af1', f(A2) + '/' + f(A1));
      function weights(snow) {
        var o = {}, sfx = snow ? '（積雪含む）' : '';
        var roof = Wr + snow;
        if (tw) {
          var lower = r < 1 ? (1 - r) * roof : 0;
          o.w2 = K.v('2階が支える重量' + sfx, 'Σw2/Af1', (roof * r + 0.5 * W2.all * r) / 1000, 'kN/m2', '(Wr' + (snow ? '+S' : '') + ')·r + 0.5·Ww2·r', '(' + f(roof) + '+0.5×' + f(W2.all) + ')×' + f(r) + '/1000');
          o.w1 = K.v('1階が支える重量' + sfx, 'Σw1/Af1', (roof * r + W2.all * r + (v.qf + P) * r + 0.5 * W1.all + lower) / 1000, 'kN/m2',
            '(Wr+Ww2+床+積載)·r + 0.5·Ww1 + (1−r)·Wr（下屋）', '((' + f(roof) + '+' + f(W2.all) + '+' + f(v.qf) + '+' + P + ')×' + f(r) + '+0.5×' + f(W1.all) + '+' + f(lower) + ')/1000');
        } else {
          o.w1 = K.v('1階が支える重量' + sfx, 'Σw1/Af1', (roof + 0.5 * W1.all) / 1000, 'kN/m2', 'Wr + 0.5·Ww1', '(' + f(roof) + '+0.5×' + f(W1.all) + ')/1000');
        }
        return o;
      }
      var wt = weights(0);

      K.h('必要壁量（地震）');
      var hh = K.v('建築物の高さ', 'h', v.hr / 2 + h2 + h1 + v.hb, 'm', '(最高高さ−軒高)/2 + h2 + h1 + 土台・基礎', f(v.hr) + '/2+' + f(h2) + '+' + f(h1) + '+' + f(v.hb));
      var T = K.v('設計用一次固有周期', 'T', 0.03 * hh, 's', '0.03h', '0.03×' + f(hh));
      K.note('Rt = 1.0（T が小さいため）、Ai1 = 1.0');
      function AiOf(a, lab) {
        return K.v('Ai 分布（' + lab + '）', 'Ai', 1 + (1 / Math.sqrt(a) - a) * 2 * T / (1 + 3 * T), '', '1 + (1/√α − α)·2T/(1+3T)', '1+(1/√' + f(a) + '−' + f(a) + ')×2×' + f(T) + '/(1+3×' + f(T) + ')');
      }
      var Lw = {}, Ai2 = 1;
      if (tw) {
        var a2 = K.v('重量比（2階）', 'α2', wt.w2 / wt.w1, '', 'Σw2/Σw1', f(wt.w2) + '/' + f(wt.w1));
        Ai2 = AiOf(a2, '2階');
        Lw[2] = K.v('2階 必要壁量', 'Lw2', ru(Ai2 * v.C0 * wt.w2 / r / 0.0196), 'cm/m2', 'Ai·C0·Σw2/(0.0196·Af2)（切上げ）', f(Ai2) + '×' + f(v.C0) + '×' + f(wt.w2) + '/' + f(r) + '/0.0196', 'Lw2');
      }
      Lw[1] = K.v('1階 必要壁量', 'Lw1', ru(v.C0 * wt.w1 / 0.0196), 'cm/m2', 'Ai·C0·Σw1/(0.0196·Af1)（切上げ）', '1.0×' + f(v.C0) + '×' + f(wt.w1) + '/0.0196', 'Lw1');

      var LwG = { '基準法': Lw };
      if (pf) {
        K.h('必要壁量（住宅性能表示）');
        var ws = Sn > 0 ? weights(Sn) : wt, Ai2s = 1;
        if (tw) Ai2s = Sn > 0 ? AiOf(ws.w2 / ws.w1, '2階・積雪含む') : Ai2;
        LwG['等級2'] = {}; LwG['等級3'] = {};
        [2, 1].forEach(function (i) {
          if (i === 2 && !tw) return;
          var base = i === 2 ? Ai2s * v.C0 * Z * ws.w2 / r / 0.0196 : v.C0 * Z * ws.w1 / 0.0196;
          var bs = i === 2 ? f(Ai2s) + '×' + f(v.C0) + '×' + f(Z) + '×' + f(ws.w2) + '/' + f(r) + '/0.0196' : '1.0×' + f(v.C0) + '×' + f(Z) + '×' + f(ws.w1) + '/0.0196';
          LwG['等級2'][i] = K.v(i + '階 等級2', 'Lw' + i, ru(base * 1.25), 'cm/m2', '1.25·Ai·C0·Z·Σw/(0.0196·Af)（切上げ）', '1.25×' + bs, 'Lw' + i + 'g2');
          LwG['等級3'][i] = K.v(i + '階 等級3', 'Lw' + i, ru(base * 1.5), 'cm/m2', '1.5·Ai·C0·Z·Σw/(0.0196·Af)（切上げ）', '1.5×' + bs, 'Lw' + i + 'g3');
        });
      }

      // ---- 存在壁量
      var gsel = pf ? v.grade : '基準法', LwU = LwG[gsel];
      var rows = lines(v.walls), sum = {};
      rows.forEach(function (x, k) {
        if (x.length < 4) K.stop('耐力壁 ' + (k + 1) + ' 件目：階, 方向, 倍率, 長さ の 4 項目が必要');
        var fl = n(x[0]), d = x[1].toUpperCase().replace('Ｘ', 'X').replace('Ｙ', 'Y'), m = n(x[2]), L = n(x[3]);
        if (!(fl === 1 || (fl === 2 && tw))) K.stop('耐力壁 ' + (k + 1) + ' 件目：階が ' + x[0]);
        if (d !== 'X' && d !== 'Y') K.stop('耐力壁 ' + (k + 1) + ' 件目：方向は X か Y');
        if (!(m > 0) || !(L > 0)) K.stop('耐力壁 ' + (k + 1) + ' 件目：倍率・長さが数値でない');
        if (m > 7) K.stop('耐力壁 ' + (k + 1) + ' 件目：倍率 ' + m + ' は上限 7.0 を超える（令46条4項）');
        var kk = fl + d; (sum[kk] = sum[kk] || { s: 0, t: [] }).s += m * L; sum[kk].t.push(f(m) + '×' + f(L));
      });
      var qw = Number(v.qw);
      (tw ? [2, 1] : [1]).forEach(function (i) {
        K.h(i + '階 存在壁量（必要壁量は' + gsel + '）');
        var Af = i === 2 ? A2 : A1;
        var Ls = K.v('地震の必要壁量', 'Lw·Af', LwU[i] * Af / 100, 'm', 'Lw·Af', f(LwU[i]) + '×' + f(Af) + '/100', 'Lreq' + i);
        ['X', 'Y'].forEach(function (d) {
          var S = (d === 'X' ? v.Sx : v.Sy)[i === 2 ? 0 : 1];
          var Lwd = K.v(d + '方向 風の必要壁量', 'qw·S', qw * S / 100, 'm', qw + '·S', qw + '×' + f(S) + '/100', 'Lwind' + i + d);
          var o = sum[i + d] || { s: 0, t: ['0'] };
          var La = K.v(d + '方向 存在壁量', 'Σ倍率·L', o.s, 'm', 'Σ倍率×長さ', o.t.join('+'), 'La' + i + d);
          K.check(i + '階 ' + d + '方向 壁量', Math.max(Ls, Lwd), La, 'm', { key: 'rW' + i + d });
        });
      });

      // ---- 柱の小径
      K.h('柱の負担荷重（各階床面積当たり）');
      var Wc = Wr / 1000, Pf = (v.qf + Pc) / 1000;
      K.note('柱用の積載荷重 ' + Pc + ' N/m2');
      var wd = {};
      if (tw) {
        wd['2外周'] = K.v('2階 外周柱', 'wd', Wc + 0.5 * W2.all / 1000, 'kN/m2', 'Wr + 0.5·Ww2', f(Wr) + '/1000+0.5×' + f(W2.all) + '/1000', 'wd2o');
        wd['2内部'] = K.v('2階 内部柱', 'wd', Wc + 0.5 * W2.iw / 1000, 'kN/m2', 'Wr + 0.5·Giw2', f(Wr) + '/1000+0.5×' + f(W2.iw) + '/1000', 'wd2i');
        wd['1外周'] = K.v('1階 外周柱', 'wd', Wc + W2.all / 1000 + Pf + 0.5 * W1.all / 1000, 'kN/m2', 'Wr + Ww2 + 床 + 積載 + 0.5·Ww1', '(' + f(Wr) + '+' + f(W2.all) + '+' + f(v.qf) + '+' + Pc + '+0.5×' + f(W1.all) + ')/1000', 'wd1o');
        wd['1内部'] = K.v('1階 内部柱', 'wd', Wc + W2.iw / 1000 + Pf + 0.5 * W1.iw / 1000, 'kN/m2', 'Wr + Giw2 + 床 + 積載 + 0.5·Giw1', '(' + f(Wr) + '+' + f(W2.iw) + '+' + f(v.qf) + '+' + Pc + '+0.5×' + f(W1.iw) + ')/1000', 'wd1i');
        wd['1下屋外周'] = K.v('1階 下屋の外周柱', 'wd', Wc + 0.5 * W1.all / 1000, 'kN/m2', 'Wr + 0.5·Ww1', f(Wr) + '/1000+0.5×' + f(W1.all) + '/1000');
        wd['1下屋内部'] = K.v('1階 下屋の内部柱', 'wd', Wc + 0.5 * W1.iw / 1000, 'kN/m2', 'Wr + 0.5·Giw1', f(Wr) + '/1000+0.5×' + f(W1.iw) + '/1000');
      } else {
        wd['1外周'] = K.v('外周柱', 'wd', Wc + 0.5 * W1.all / 1000, 'kN/m2', 'Wr + 0.5·Ww1', f(Wr) + '/1000+0.5×' + f(W1.all) + '/1000', 'wd1o');
        wd['1内部'] = K.v('内部柱', 'wd', Wc + 0.5 * W1.iw / 1000, 'kN/m2', 'Wr + 0.5·Giw1', f(Wr) + '/1000+0.5×' + f(W1.iw) + '/1000', 'wd1i');
      }
      var lk = { 1: h1 * 1000 - v.dl1, 2: h2 * 1000 - (tw ? v.dl2 : 0) };
      var crow = lines(v.cols), first = {};
      crow.forEach(function (x, k) {
        var no = k + 1;
        if (x.length < 6) K.stop('柱 ' + no + ' 件目：階, 位置, Fc, 短辺, 長辺, 負担面積 の 6 項目が必要');
        var fl = n(x[0]), pos = x[1], Fc = n(x[2]), b = n(x[3]), D = n(x[4]), Ae = n(x[5]);
        if (!(fl === 1 || (fl === 2 && tw))) K.stop('柱 ' + no + ' 件目：階が ' + x[0]);
        if (POS.indexOf(pos) < 0) K.stop('柱 ' + no + ' 件目：位置は ' + POS.join('/'));
        if (wd[fl + pos] == null) K.stop('柱 ' + no + ' 件目：' + fl + '階に「' + pos + '」はない');
        if (!(Fc > 0 && b > 0 && D > 0 && Ae >= 0)) K.stop('柱 ' + no + ' 件目：数値でない項目がある');
        if (D < b) { var t = b; b = D; D = t; }
        var l = lk[fl], w = wd[fl + pos], tag = fl + pos;
        var kf = first[tag] ? null : tag; first[tag] = 1;
        K.h('柱 ' + no + '（' + fl + '階 ' + pos + '、' + f(b) + '×' + f(D) + '、Fc=' + f(Fc) + '）');
        K.v('横架材間距離', 'l', l, 'mm', 'h·1000 − 横架材せい', f(fl === 2 ? h2 : h1) + '×1000−' + f(fl === 2 ? v.dl2 : v.dl1));
        var lam = K.v('有効細長比', 'λ', Math.sqrt(12) * l / b, '', '√12·l/b', '√12×' + f(l) + '/' + f(b));
        K.judge('有効細長比 λ ≦ 150（令43条6項）', lam <= 150 + 1e-9, f(lam) + ' ≦ 150');
        var eta = lam <= 30 ? 1 : lam <= 100 ? 1.3 - 0.01 * lam : 3000 / (lam * lam);
        K.v('座屈低減係数', 'η', eta, '', lam <= 30 ? 'λ ≦ 30：1.0' : lam <= 100 ? '1.3 − 0.01λ' : '3000/λ²', lam <= 30 ? '' : lam <= 100 ? '1.3−0.01×' + f(lam) : '3000/' + f(lam) + '²');
        var Aa = K.v('負担可能面積', 'Aa', rd(1.1 / 3 * eta * Fc * b * D / (w * 1000), 1), 'm2', '1.1/3·η·Fc·b·D / wd（0.1 切捨て）',
          '1.1/3×' + f(eta) + '×' + f(Fc) + '×' + f(b) + '×' + f(D) + '/(' + f(w) + '×1000)', kf ? 'Aa' + kf : null);
        if (Ae > 0) {
          var a = Math.sqrt(w * Ae * 1000 / (1.1 / 3 * Fc));
          K.v('η=1 のときの必要小径', 'a', a, 'mm', '√(wd·Ae/(1.1/3·Fc))', '√(' + f(w) + '×' + f(Ae) + '×1000/(1.1/3×' + f(Fc) + '))');
          var de, ex;
          if (a < l / 52.7) { de = Math.pow(12 * l * l * a * a / 3000, 0.25); ex = '(12l²a²/3000)^(1/4)（λ>100）'; }
          else if (a >= Math.sqrt(12) * l / 30) { de = a; ex = 'a（λ≦30）'; }
          else { de = l / 75.05 + Math.sqrt(Math.pow(l / 75.05, 2) + a * a / 1.3); ex = 'l/75.05 + √((l/75.05)² + a²/1.3)（30<λ≦100）'; }
          de = K.v('必要小径（座屈）', 'de', de, 'mm', ex);
          var de150 = Math.sqrt(12) * l / 150;
          var deq = K.v('必要小径', 'de', ru(Math.max(de, de150)), 'mm', 'max(de, √12·l/150)（切上げ）', 'max(' + f(de) + ', ' + f(de150) + ')', kf ? 'de' + kf : null);
          K.v('', 'de/l', deq / l, '', '', '1/' + f(l / deq, 1));
          K.check('柱 ' + no + ' 負担面積', Ae, Aa, 'm2', { sym: 'Ae/Aa' });
        }
      });
    },
    excel: [{
      id: 'w6d6b09a3', label: '壁量等の基準 表計算ツール（多機能版 ver1.2.1）2階建て', sheet: '表計算ツール（2階建て）',
      set: function (v) {
        var pf = perf(v), off = v.use === '事務所';
        var cr = lines(v.cols), pick = function (fl, pos) { for (var i = 0; i < cr.length; i++) if (n(cr[i][0]) === fl && cr[i][1] === pos) return cr[i]; return null; };
        var o2 = pick(2, '外周') || ['', '', 0, 105, 105, 5], i2 = pick(2, '内部') || o2, o1 = pick(1, '外周') || o2, i1 = pick(1, '内部') || o2;
        var s = {
          W8: pf, W9: !pf && off, W10: !pf && !off,
          H15: v.h2, H16: v.h1, H17: v.hr, H18: pf ? v.Z : 'ー', H19: v.C0,
          H20: pf ? (v.snow === 'する' ? 'あり(多雪区域)' : 'なし(一般区域)') : 'ー', H21: pf && v.snow === 'する' ? v.ds : null, H22: pf && v.snow === 'する' ? v.ps : null,
          H23: v.A2, H24: v.A1, H25: v.eave, H26: v.slope,
          H27: v.roof === '任意' ? '瓦屋根（ふき土無）' : v.roof, H28: v.wall === '任意' ? '土塗り壁等' : v.wall,
          H29: v.pv === 'なし' ? 'なし(0)' : v.pv === '任意' ? 'あり(任意入力)' : 'あり(200)\n（部位面積あたり）', R31: v.pv === '任意' ? v.pvkg : null,
          H32: '100\n（初期値・天井）', Z11: v.qce, H37: '70（初期値）', Z24: v.qwi, Z26: v.qop, Z28: v.qiw, Z13: v.qf,
          W52: true, W62: true, W77: true, AF55: n(o2[5]),
          Q69: n(o2[2]), Q73: n(o1[2]), M86: n(o2[2]), M89: n(i2[2]), M92: n(o1[2]), M95: n(i1[2]),
          S85: Math.max(n(o2[3]), n(o2[4])), T85: Math.min(n(o2[3]), n(o2[4]))
        };
        if (v.roof === '任意') s.Z6 = '=' + v.wr + '*Z2';
        if (v.wall === '任意') s.Z19 = v.ww;
        return s;
      },
      get: [
        { key: 'Lw1', cell: 'H45', label: '1階 必要壁量 Lw1' },
        { key: 'Lw2', cell: 'J45', label: '2階 必要壁量 Lw2' },
        { key: 'wd2o', cell: 'Z55', label: '2階 外周柱 wd' },
        { key: 'wd1o', cell: 'Z56', label: '1階 外周柱 wd' },
        { key: 'wd1i', cell: 'AA56', label: '1階 内部柱 wd' },
        { key: 'de2外周', cell: 'T69', label: '2階 柱の必要小径（2-2）' },
        { key: 'de1外周', cell: 'T73', label: '1階 柱の必要小径（2-2）' },
        { key: 'Aa2外周', cell: 'S86', label: '2階外周 負担可能面積' },
        { key: 'Aa2内部', cell: 'S89', label: '2階内部 負担可能面積' },
        { key: 'Aa1外周', cell: 'S92', label: '1階外周 負担可能面積' },
        { key: 'Aa1内部', cell: 'S95', label: '1階内部 負担可能面積' }
      ],
      note: '2階建て・荷重換算用平面 16.5×6.0・開口率 0.09（エクセル固定）で比較。柱は各階・位置の最初の行、2-2 は外周柱の荷重と 2階外周の負担面積で計算する。負担可能面積の差はエクセルが λ に 3.46（√12=3.464）を使うため。'
    }, {
      id: 'w70e966c7', label: '壁量等の基準 表計算ツール（在来軸組工法用 ver1.2）2階建て', sheet: '表計算ツール（2階建て）',
      set: function (v) {
        var Fr = (v.Lx + 2 * v.eave) * (v.Ly + 2 * v.eave) * Math.sqrt(v.slope * v.slope + 100) / 10 / (v.Lx * v.Ly);
        var wr0 = v.roof === '任意' ? v.wr : ROOF[v.roof];
        return {
          F12: v.h2, F13: v.h1, F14: v.C0, F15: v.A2, F16: v.A1,
          F17: '瓦屋根（ふき土無）', T5: wr0 * Fr, F18: v.wall === '任意' ? '土塗り壁等' : v.wall, T14: v.wall === '任意' ? v.ww : WALL[v.wall],
          F19: 'なし(0)', T2: v.pv === 'なし' ? 0 : v.pv === '任意' ? v.pvkg * 9.8 / Math.max(v.A1, v.A2) : 200 * Fr,
          F22: '100（初期値）', T8: v.qce, F25: '70（初期値）', T19: v.qwi, T21: v.qop, T23: v.qiw, T10: v.qf
        };
      },
      get: [
        { key: 'Lw1', cell: 'F33', label: '1階 必要壁量 Lw1' },
        { key: 'Lw2', cell: 'H33', label: '2階 必要壁量 Lw2' }
      ],
      note: 'この版は屋根の重量が床面積当たりの固定値で、高さ h の屋根部分を 0.9m に固定。屋根の重量はチャートの Wr を入れて比較（最高高さ − 軒高 = 1.8m で h が一致）。'
    }]
  });
})();
