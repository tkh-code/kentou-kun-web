/* S：柱梁耐力比（チャート8 マニュアル 4-16）
 * 冷間成形角形鋼管設計・施工マニュアル(2008) (2.2.1) 式：α = ΣMpc / ΣMpb
 * 軸力を考慮した角形鋼管柱の全塑性モーメント：N/Ny ≦ 0.2 で Mpc = Mp、N/Ny > 0.2 で Mpc = 1.25(1 − N/Ny)Mp
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var BM = ['SS400', 'SN400B', 'SM490', 'SN490B', 'SM520'];
  var CM = ['STKR400', 'SN400B', 'STKR490', 'SN490B', 'SM520', 'BCP235', 'BCP325', 'BCR295'];
  C.register({
    id: 's_ratio', group: 'S', no: '4-16', title: '柱梁耐力比',
    ref: '冷間成形角形鋼管設計・施工マニュアル(2008) (2.2.1)式',
    figure: function (v) {
      var G = CHART.fig, s = '', cx = 190;
      var b2 = v.b2on === '梁1と同断面' ? v.b1 : v.b2on === '別断面' ? v.b2 : null;
      var c2 = v.c2on === '柱1と同断面' ? v.c1 : v.c2on === '別断面' ? v.c2 : null;
      s += G.R(cx - 15, 130, 30, 40, { fill: '#e9edf1', w: 1.6 });
      s += G.R(cx - 15, 170, 30, 100) + G.T(cx + 22, 215, '柱1 ' + (v.c1 || ''), { a: 'start', size: 10.5 }) + G.T(cx + 22, 231, 'N = ' + (Math.abs((+v.NL1 || 0) + (+v.NE1 || 0))) + ' kN', { a: 'start', size: 10 });
      if (c2) s += G.R(cx - 15, 30, 30, 100) + G.T(cx + 22, 70, '柱2 ' + c2, { a: 'start', size: 10.5 }) + G.T(cx + 22, 86, 'N = ' + (Math.abs((+v.NL2 || 0) + (+v.NE2 || 0))) + ' kN', { a: 'start', size: 10 });
      s += G.R(30, 130, cx - 45, 40) + G.T(105, 122, '梁1 ' + (v.b1 || ''), { size: 10.5 });
      if (b2) s += G.R(cx + 15, 130, cx - 45, 40) + G.T(275, 122, '梁2 ' + b2, { size: 10.5 });
      s += G.T(cx, 290, 'ΣMpc / ΣMpb ≧ ' + (v.lim || 1.5), { size: 11 });
      return [{ title: '柱梁耐力比のモデル（立面）', svg: G.svg(380, 302, s) }, G.steelSec(v.c1, '柱1の断面')];
    },
    inputs: [
      { h: '梁（H形鋼）' },
      { key: 'b1', label: '梁1', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13' },
      { key: 'b1m', label: '梁1の鋼材', type: 'sel', options: BM, def: 'SN400B' },
      { key: 'b2on', label: '梁2', type: 'sel', options: ['梁1と同断面', '別断面', 'なし'], def: '梁1と同断面' },
      { key: 'b2', label: '梁2の断面', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13', show: function (v) { return v.b2on === '別断面'; } },
      { key: 'b2m', label: '梁2の鋼材', type: 'sel', options: BM, def: 'SN400B', show: function (v) { return v.b2on === '別断面'; } },
      { h: '柱（角形鋼管）' },
      { key: 'c1', label: '柱1', type: 'sec', kinds: ['BOX'], def: '□-300x300x12' },
      { key: 'c1m', label: '柱1の鋼材', type: 'sel', options: CM, def: 'BCR295' },
      { key: 'NL1', label: '柱1 長期軸力', unit: 'kN', def: 500 },
      { key: 'NE1', label: '柱1 地震時軸力', unit: 'kN', def: 200, note: 'N = |NL + NE|' },
      { key: 'c2on', label: '柱2', type: 'sel', options: ['柱1と同断面', '別断面', 'なし'], def: '柱1と同断面' },
      { key: 'c2', label: '柱2の断面', type: 'sec', kinds: ['BOX'], def: '□-300x300x12', show: function (v) { return v.c2on === '別断面'; } },
      { key: 'c2m', label: '柱2の鋼材', type: 'sel', options: CM, def: 'BCR295', show: function (v) { return v.c2on === '別断面'; } },
      { key: 'NL2', label: '柱2 長期軸力', unit: 'kN', def: 400, show: function (v) { return v.c2on !== 'なし'; } },
      { key: 'NE2', label: '柱2 地震時軸力', unit: 'kN', def: 150, show: function (v) { return v.c2on !== 'なし'; } },
      { key: 'lim', label: '耐力比の下限値', def: 1.5 }
    ],
    calc: function (v, K) {
      function mem(name, mat, kind, what) {
        var s = C.steel.get(name);
        if (!s) K.stop(what + 'の断面を読めない: ' + name);
        if (s.kind !== kind) K.stop(what + 'は ' + (kind === 'H' ? 'H 形鋼' : '角形鋼管') + 'のみ');
        var F = C.steel.F(mat, kind === 'H' ? s.tf : s.t);
        if (!isFinite(F)) K.stop(what + 'の鋼材の F 値なし: ' + mat);
        return { s: s, F: F, mat: mat };
      }
      var beams = [mem(v.b1, v.b1m, 'H', '梁1')];
      if (v.b2on === '梁1と同断面') beams.push(beams[0]); else if (v.b2on === '別断面') beams.push(mem(v.b2, v.b2m, 'H', '梁2'));
      var cols = [{ p: mem(v.c1, v.c1m, 'BOX', '柱1'), N: v.NL1 + v.NE1 }];
      if (v.c2on === '柱1と同断面') cols.push({ p: cols[0].p, N: v.NL2 + v.NE2 }); else if (v.c2on === '別断面') cols.push({ p: mem(v.c2, v.c2m, 'BOX', '柱2'), N: v.NL2 + v.NE2 });
      K.h('梁の全塑性モーメント');
      var sb = 0;
      beams.forEach(function (b, i) { sb += K.v('梁' + (i + 1) + '（' + b.s.name + '、' + b.mat + '）', 'Mpb', b.s.Zpx * b.F / 1e6, 'kN・m', 'Zp・F', f(b.s.Zpx / 1e3) + '×10³×' + f(b.F) + '×10⁻⁶'); });
      K.v('梁の合計', 'ΣMpb', sb, 'kN・m', '', '', 'sMpb');
      K.h('柱の全塑性モーメント（軸力考慮）');
      var sc = 0;
      cols.forEach(function (c, i) {
        var s = c.p.s, Ny = s.A * c.p.F / 1e3, n = Math.abs(c.N) / Ny, Mp = s.Zpx * c.p.F / 1e6;
        K.v('柱' + (i + 1) + '（' + s.name + '、' + c.p.mat + '）軸力比', 'N/Ny', n, '', '|NL+NE|/(A・F)', f(Math.abs(c.N)) + '/' + f(Ny));
        if (n >= 1) K.stop('柱' + (i + 1) + 'の軸力が降伏軸力以上');
        var Mpc = n <= 0.2 ? Mp : 1.25 * (1 - n) * Mp;
        sc += K.v('柱' + (i + 1) + ' Mpc', 'Mpc', Mpc, 'kN・m', n <= 0.2 ? 'Mp = Zp・F（N/Ny ≦ 0.2）' : '1.25(1 − N/Ny)・Mp', n <= 0.2 ? f(Mp) : '1.25×(1−' + f(n) + ')×' + f(Mp));
      });
      K.v('柱の合計', 'ΣMpc', sc, 'kN・m', '', '', 'sMpc');
      K.h('柱梁耐力比（2.2.1）');
      var a = K.v('耐力比', 'α', sc / sb, '', 'ΣMpc/ΣMpb', f(sc) + '/' + f(sb), 'alpha');
      K.check('柱梁耐力比（下限値/α）', v.lim, a, '', { key: 'r' });
    }
  });
})();
