/* S：保有耐力仕口部・継手部（チャート8 マニュアル 4-13・4-14）
 * 技術基準解説書 付録1-2.4(3)、付表1.2-2（割増率）
 * 継手の各耐力式は「建築耐震設計における保有耐力と変形性能(1980)」「鋼構造限界状態設計指針(2002)」（マニュアル 4-14 の式）
 */
(function () {
  'use strict';
  var C = window.CHART, f = C.f;
  var STEELS = ['SS400', 'SN400B', 'SM490', 'SN490B', 'SM520'];
  var SU = { SS400: 400, SN400A: 400, SN400B: 400, SN400C: 400, SM400: 400, SM490: 490, SN490B: 490, SN490C: 490, SM520: 520 };
  var SB = { F8T: 800, F10T: 1000, F11T: 1100 };
  function sec(name, mat, K, what) {
    var s = C.steel.get(name);
    if (!s) K.stop(what + 'の断面を読めない: ' + name);
    if (s.kind !== 'H') K.stop(what + 'は H 形鋼のみ対応');
    var F = C.steel.F(mat, s.tf), su = SU[mat];
    if (!isFinite(F) || !su) K.stop(what + 'の鋼材の F・σu なし: ' + mat);
    return { s: s, F: F, su: su, hi: F >= 300 };
  }
  var isJ = function (v) { return v.mode === '継手（4-14）'; }, isS = function (v) { return !isJ(v); };

  C.register({
    id: 's_joint', group: 'S', no: '4-13', title: '保有耐力仕口部・継手部',
    ref: '技術基準解説書 付録1-2.4(3)・付表1.2-2、保有耐力と変形性能(1980)、鋼構造限界状態設計指針(2002)',
    inputs: [
      { key: 'mode', label: '検討', type: 'sel', options: ['仕口（4-13）', '継手（4-14）'], def: '仕口（4-13）' },
      { h: '仕口部' },
      { key: 'sec', label: '梁の部材', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13', show: isS },
      { key: 'mat', label: '使用鋼材', type: 'sel', options: STEELS, def: 'SN400B', show: isS },
      { key: 'fw', label: 'フランジの溶接', type: 'sel', options: ['突合せ溶接', '隅肉溶接'], def: '突合せ溶接', show: isS },
      { key: 'fS', label: 'フランジ隅肉サイズ', sym: 'S', unit: 'mm', def: 0, show: function (v) { return isS(v) && v.fw === '隅肉溶接'; } },
      { key: 'ww', label: 'ウェブの溶接', type: 'sel', options: ['突合せ溶接', '隅肉溶接'], def: '隅肉溶接', show: isS },
      { key: 'wS', label: 'ウェブ隅肉サイズ', sym: 'S', unit: 'mm', def: 6, show: function (v) { return isS(v) && v.ww === '隅肉溶接'; } },
      { key: 'sc', label: 'スカラップ', unit: 'mm', def: 35, show: isS },
      { key: 'mdes', label: '設計モーメント', type: 'sel', options: ['全塑性モーメント', '下の入力値'], def: '全塑性モーメント', show: isS },
      { key: 'Min', label: '材端モーメント', sym: 'M', unit: 'kN・m', def: 0, show: function (v) { return isS(v) && v.mdes === '下の入力値'; } },
      { key: 'alpha', label: '割増率（0 で 400N級1.3・490N級1.2）', sym: 'α', def: 0, show: isS },
      { key: 'noal', label: '割増率を考慮しない（鋼管柱に接続する梁）', type: 'sel', options: ['しない', 'する'], def: 'しない', show: isS },
      { h: '継手部：梁' },
      { key: 'L', label: 'スパン', sym: 'L', unit: 'm', def: 8.0, show: isJ },
      { key: 'Lj', label: '継手長（左右端から）', unit: 'm', def: 1.0, show: isJ },
      { key: 'secE', label: '部材（端部）', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13', show: isJ },
      { key: 'matE', label: '鋼材（端部）', type: 'sel', options: STEELS, def: 'SN400B', show: isJ },
      { key: 'secC', label: '部材（中央）', type: 'sec', kinds: ['H'], def: 'H-400x200x8x13', show: isJ },
      { key: 'matC', label: '鋼材（中央）', type: 'sel', options: STEELS, def: 'SN400B', show: isJ },
      { key: 'hinge', label: '塑性ヒンジ', type: 'sel', options: ['両端', '左端', '右端', 'なし'], def: '両端', show: isJ },
      { key: 'Mend', label: '材端曲げ（ヒンジ端以外）', unit: 'kN・m', def: 0, show: function (v) { return isJ(v) && v.hinge !== '両端'; } },
      { key: 'pz', label: '塑性化領域', type: 'sel', options: ['L/10 と 2H の大きい方', 'L/10 と 2H の小さい方', 'つねに領域内', 'つねに領域外'], def: 'L/10 と 2H の大きい方', show: isJ },
      { key: 'aM', label: '曲げの割増率（0 で 1.3/1.2）', def: 0, show: isJ },
      { key: 'aQ', label: 'せん断の割増率（0 で 1.3/1.2）', def: 0, show: isJ },
      { key: 'aP', label: '塑性化領域内の Mp 係数（0 で 1.2/1.1）', def: 0, show: isJ },
      { h: '継手部：ボルト・添板' },
      { key: 'bmat', label: '高力ボルト', type: 'sel', options: ['F8T', 'F10T', 'F11T'], def: 'F10T', show: isJ },
      { key: 'thr', label: 'ねじ部がせん断面にかかる', type: 'sel', options: ['しない', 'する'], def: 'しない', show: isJ },
      { key: 'nf', label: 'フランジボルト本数（片側フランジ・継手片側）', unit: '本', def: 8, show: isJ },
      { key: 'df', label: 'フランジボルト径', unit: 'mm', def: 20, show: isJ },
      { key: 'rf', label: 'フランジボルトの列数（片側フランジ）', type: 'sel', options: ['一列', '二列'], def: '二列', show: isJ, note: '一列は断面の穴 2 個、二列は 4 個' },
      { key: 'e1', label: 'フランジのはしあき', sym: 'e1', unit: 'mm', def: 40, show: isJ },
      { key: 'B1', label: '外添板の幅（0 で梁幅）', unit: 'mm', def: 0, show: isJ },
      { key: 't1', label: '外添板の厚さ', unit: 'mm', def: 9, show: isJ },
      { key: 'b2', label: '内添板の幅（2 枚の合計、0 で一面せん断）', unit: 'mm', def: 160, show: isJ },
      { key: 't2', label: '内添板の厚さ', unit: 'mm', def: 12, show: isJ },
      { key: 'nw', label: 'ウェブボルト本数（継手片側）', unit: '本', def: 3, show: isJ },
      { key: 'dw', label: 'ウェブボルト径', unit: 'mm', def: 20, show: isJ },
      { key: 'rw', label: 'ウェブボルトの列数', type: 'sel', options: ['一列', '二列'], def: '一列', show: isJ },
      { key: 'p', label: 'ウェブボルトのピッチ', sym: 'p', unit: 'mm', def: 60, show: isJ },
      { key: 'e2', label: 'ウェブのはしあき', sym: 'e2', unit: 'mm', def: 40, show: isJ },
      { key: 'tw2', label: 'ウェブ添板の厚さ（1 枚、両面）', unit: 'mm', def: 6, show: isJ }
    ],
    calc: function (v, K) {
      if (isS(v)) return shiguchi(v, K);
      return tsugite(v, K);
    },
    excel: [
      { id: 'w79d7f3da', label: '柱梁仕口部の検討(簡略).xlsx', sheet: '仕口',
        set: function (v) {
          var s = C.steel.get(v.sec) || {};
          return { C31: s.H, D31: s.B, E31: s.tw, F31: s.tf, G31: v.sc, H31: v.wS, I31: C.steel.F(v.mat, s.tf), J31: SU[v.mat], N31: v.alpha || (C.steel.F(v.mat, s.tf) >= 300 ? 1.2 : 1.3), O31: s.Zpx / 1e3 };
        },
        get: [{ key: 'fMu', cell: 'K31', label: 'フランジ Mu', unit: 'kN・m' }, { key: 'wMu', cell: 'L31', label: 'ウェブ Mu', unit: 'kN・m' },
          { key: 'Mu', cell: 'M31', label: '仕口 Mu', unit: 'kN・m' }, { key: 'aMp', cell: 'P31', label: 'α・Mp', unit: 'kN・m' }],
        note: '仕口（フランジ突合せ・ウェブ隅肉）のとき比較可。' },
      { id: 'w0389397a', label: '柱梁仕口部の設計.xls（フランジ接合部）', sheet: '接合部検定(1)',
        set: function (v) {
          var s = C.steel.get(v.sec) || {};
          return { "'接合部の設計'!H15": s.H, "'接合部の設計'!I15": s.B, "'接合部の設計'!J15": s.tw, "'接合部の設計'!K15": s.tf, "'接合部の設計'!F15": C.steel.F(v.mat, s.tf), "'接合部の設計'!G15": SU[v.mat] };
        },
        get: [{ key: 'fMu', cell: 'E22', label: 'フランジ接合部の曲げ耐力', unit: 'kN・m' }],
        note: 'エクセルは接合部設計指針の式のためウェブは比較不可。Zfp・Zwp の固定値の誤りは照合メモ 1。' }
    ]
  });

  function shiguchi(v, K) {
    var p = sec(v.sec, v.mat, K, '梁'), s = p.s, su = p.su;
    var le = s.H - 2 * s.tf - 2 * v.sc;
    if (le <= 0) K.stop('ウェブの有効長さが 0 以下（スカラップを確認）');
    K.h('仕口部の最大曲げ耐力（技術基準解説書 付録1-2.4(3)）');
    K.txt('梁', s.name + '（' + v.mat + '、F=' + p.F + '、σu=' + su + '）');
    var FPu;
    if (v.fw === '突合せ溶接') FPu = K.v('フランジ部分の強度', 'FPu', s.tf * s.B * su / 1e3, 'kN', 'tf・B・σu', f(s.tf) + '×' + f(s.B) + '×' + su + '×10⁻³');
    else { if (!(v.fS > 0)) K.stop('フランジ隅肉サイズが未入力'); FPu = K.v('フランジ部分の強度', 'FPu', 0.7 * v.fS * 2 * s.B * su / Math.sqrt(3) / 1e3, 'kN', '0.7S・2B・σu/√3', '0.7×' + f(v.fS) + '×2×' + f(s.B) + '×' + su + '/√3×10⁻³'); }
    K.v('ウェブの溶接部の有効長', 'le', le, 'mm', 'H − 2tf − 2×スカラップ', f(s.H) + '−2×' + f(s.tf) + '−2×' + f(v.sc));
    var WPu;
    if (v.ww === '突合せ溶接') WPu = K.v('ウェブ部分の強度', 'WPu', s.tw * le * su / 1e3, 'kN', 'tw・le・σu', f(s.tw) + '×' + f(le) + '×' + su + '×10⁻³');
    else { if (!(v.wS > 0)) K.stop('ウェブ隅肉サイズが未入力'); WPu = K.v('ウェブ部分の強度', 'WPu', 0.7 * v.wS * 2 * le * su / Math.sqrt(3) / 1e3, 'kN', '0.7S・2le・σu/√3', '0.7×' + f(v.wS) + '×2×' + f(le) + '×' + su + '/√3×10⁻³'); }
    var fMu = K.v('フランジの Mu', 'fMu', FPu * (s.H - s.tf) / 1e3, 'kN・m', 'FPu・(H − tf)', f(FPu) + '×' + f(s.H - s.tf) + '×10⁻³', 'fMu');
    var wMu = K.v('ウェブの Mu', 'wMu', WPu * le / 4 / 1e3, 'kN・m', 'WPu・le/4', f(WPu) + '×' + f(le) + '/4×10⁻³', 'wMu');
    var Mu = K.v('仕口部の最大曲げ耐力', 'Mu', fMu + wMu, 'kN・m', 'fMu + wMu', f(fMu) + '+' + f(wMu), 'Mu');
    var Mp = K.v('全塑性モーメント', 'Mp', s.Zpx * p.F / 1e6, 'kN・m', 'Zp・F', f(s.Zpx / 1e3) + '×10³×' + f(p.F) + '×10⁻⁶', 'Mp');
    var al = v.noal === 'する' ? 1.0 : (v.alpha > 0 ? v.alpha : (p.hi ? 1.2 : 1.3));
    var Md = v.mdes === '全塑性モーメント' ? Mp : Math.abs(v.Min);
    var aMp = K.v('必要耐力', 'α・M', al * Md, 'kN・m', v.mdes === '全塑性モーメント' ? 'α・Mp' : 'α・M（入力）', f(al) + '×' + f(Md), 'aMp');
    K.check('仕口 α・Mp/Mu', aMp, Mu, 'kN・m', { key: 'rMu' });
  }

  function tsugite(v, K) {
    var pE = sec(v.secE, v.matE, K, '端部'), pC = sec(v.secC, v.matC, K, '中央'), s = pC.s, su = Math.min(pE.su, pC.su);
    if (pE.s.H !== pC.s.H) K.stop('端部と中央でせいが違う継手は未対応');
    var L = v.L * 1000, Lj = v.Lj * 1000, H = s.H, tf = s.tf, tw = s.tw;
    if (!(L > 0) || !(Lj > 0) || 2 * Lj >= L) K.stop('スパン・継手長が不適');
    var hi = pE.hi;
    var aM = v.aM > 0 ? v.aM : (hi ? 1.2 : 1.3), aQ = v.aQ > 0 ? v.aQ : (hi ? 1.2 : 1.3), aP = v.aP > 0 ? v.aP : (hi ? 1.1 : 1.2);
    K.h('① 継手位置の設計応力');
    var Mp = K.v('端部の全塑性モーメント', 'Mp', pE.s.Zpx * pE.F / 1e6, 'kN・m', 'Zp・F', f(pE.s.Zpx / 1e3) + '×10³×' + f(pE.F) + '×10⁻⁶', 'Mp');
    var ML = (v.hinge === '両端' || v.hinge === '左端') ? Mp : Math.abs(v.Mend), MR = (v.hinge === '両端' || v.hinge === '右端') ? Mp : Math.abs(v.Mend);
    var lp = v.pz === 'L/10 と 2H の大きい方' ? Math.max(L / 10, 2 * H) : v.pz === 'L/10 と 2H の小さい方' ? Math.min(L / 10, 2 * H) : null;
    var inPZ = v.pz === 'つねに領域内' ? true : v.pz === 'つねに領域外' ? false : Lj <= lp;
    if (lp != null) K.v('塑性化領域長', 'lp', lp, 'mm', v.pz, '', 'lp');
    var Mj = Math.max(Math.abs(ML * (1 - Lj / L) - MR * Lj / L), Math.abs(ML * (Lj / L) - MR * (1 - Lj / L)));
    var Md;
    if (inPZ) Md = K.v('継手の設計曲げ（塑性化領域内）', 'Md', aP * Mp, 'kN・m', '係数×Mp', f(aP) + '×' + f(Mp), 'Md');
    else Md = K.v('継手の設計曲げ', 'Md', aM * Mj, 'kN・m', '割増率×Mj（左 +ML・右 −MR の直線分布の継手位置）', f(aM) + '×' + f(Mj), 'Md');
    var Qd = K.v('設計せん断力', 'Qd', aQ * (ML + MR) / (L / 1000), 'kN', '割増率×(ML + MR)/L', f(aQ) + '×(' + f(ML) + '+' + f(MR) + ')/' + f(L / 1000), 'Qd');

    K.h('② 最大曲げ耐力');
    var dF = v.df + 2, dW = v.dw + 2;
    if (v.rf !== '一列' && v.rf !== '二列') K.stop('フランジボルトのチドリ配置は未対応');
    var nhf = v.rf === '一列' ? 2 : 4;
    var B1 = v.B1 > 0 ? v.B1 : s.B, one = !(v.b2 > 0 && v.t2 > 0);
    var sB = SB[v.bmat], thr = v.thr === 'する' ? 0.75 : 1.0;
    var ABf = Math.PI * v.df * v.df / 4 * thr, ABw = Math.PI * v.dw * v.dw / 4 * thr;
    var cw = v.rw === '一列' ? 1 : 2, nv = v.nw / cw;
    if (nv !== Math.floor(nv) || nv < 1) K.stop('ウェブボルト本数が列数で割り切れない');
    var ys = []; for (var i = 0; i < nv; i++) ys.push(Math.abs((i - (nv - 1) / 2) * v.p));
    var sle1 = ys.reduce(function (a, b) { return a + b; }, 0); // 1 列の Σle
    var hpl = (nv - 1) * v.p + 2 * v.e2, tpl = 2 * v.tw2;
    if (hpl > H - 2 * tf) K.stop('ウェブ添板のせいがウェブ内法を超える');
    var b = s.B - nhf * dF;
    K.v('フランジの有効幅', 'b', b, 'mm', 'B − 穴数×(d+2)', f(s.B) + '−' + nhf + '×' + f(dF));
    K.v('中立軸からボルト穴までの距離の和（1 列分）', 'Σle', sle1, 'mm');
    var M1 = K.v('母材 M1', 'M1', (tf * b * su * (H - tf) + tw * Math.pow(H - 2 * tf, 2) * su / 4 - tw * dW * su * sle1) / 1e6, 'kN・m', 'tf・b・σu(H−tf) + tw(H−2tf)²σu/4 − tw・d・σu・Σle', '', 'M1');
    var b1 = B1 - nhf * dF, b2 = one ? 0 : v.b2 - nhf * dF;
    var mf = one ? 1 : 2;
    var Mf = [
      ['添板', (v.t1 * b1 * su * (H + v.t1) + (one ? 0 : v.t2 * b2 * su * (H - 2 * tf - v.t2))) / 1e6, 't1・b1・σu(H+t1) + t2・b2・σu(H−2tf−t2)'],
      ['ボルト', 0.75 * v.nf * mf * ABf * sB * (one ? H : H - tf) / 1e6, '0.75・n・m・AB・σB・' + (one ? 'H（一面）' : '(H−tf)')],
      ['母材縁端', v.nf * v.e1 * tf * su * (H - tf) / 1e6, 'n・e1・tf・σu(H−tf)'],
      ['添板縁端', (v.nf * v.e1 * v.t1 * su * (H + v.t1) + (one ? 0 : v.nf * v.e1 * v.t2 * su * (H - 2 * tf - v.t2))) / 1e6, 'n・e1・t1・σu(H+t1) + n・e1・t2・σu(H−2tf−t2)']];
    var sleAll = sle1 * cw;
    var Mw = [
      ['添板', (tpl * hpl * hpl * su / 4 - tpl * dW * su * sle1) / 1e6, 't・h²・σu/4 − t・d・σu・Σle（1 列）'],
      ['ボルト', 0.75 * ABw * sB * 2 * sleAll / 1e6, '0.75・AB・σB・m・Σle（全ボルト、m=2）'],
      ['母材縁端', v.e2 * tw * su * sleAll / 1e6, 'e・tw・σu・Σle（全ボルト）'],
      ['添板縁端', v.e2 * tpl * su * sleAll / 1e6, 'e・t・σu・Σle（全ボルト）']];
    Mf.forEach(function (x) { K.v('フランジ ' + x[0] + ' Mf', 'Mf', x[1], 'kN・m', x[2]); });
    Mw.forEach(function (x) { K.v('ウェブ ' + x[0] + ' Mw', 'Mw', x[1], 'kN・m', x[2]); });
    var mf0 = Math.min.apply(null, Mf.map(function (x) { return x[1]; })), mw0 = Math.min.apply(null, Mw.map(function (x) { return x[1]; }));
    var M2 = K.v('M2', 'M2', mf0 + mw0, 'kN・m', 'minMf + minMw', f(mf0) + '+' + f(mw0), 'M2');
    var Mu = K.v('最大曲げ耐力', 'Mu', Math.min(M1, M2), 'kN・m', 'min(M1, M2)', '', 'Mu');
    K.check('継手 Md/Mu', Md, Mu, 'kN・m', { key: 'rM' });
    K.note('ウェブのボルト Mw はせん断面数 m = 2 を乗じる');

    K.h('③ 最大せん断耐力');
    var Qb = (H - 2 * tf - nv * dW) * tw * su / Math.sqrt(3) / 1e3;
    var Qp = (hpl - nv * dW) * tpl * su / Math.sqrt(3) / 1e3;
    var Qbt = 0.75 * v.nw * 2 * ABw * sB / 1e3;
    K.v('母材', 'Qu', Qb, 'kN', 'Aw・σu/√3（穴欠損考慮）', '(' + f(H - 2 * tf) + '−' + nv + '×' + f(dW) + ')×' + f(tw) + '×' + su + '/√3×10⁻³');
    K.v('添板', 'Qu', Qp, 'kN', 'A・σu/√3', '(' + f(hpl) + '−' + nv + '×' + f(dW) + ')×' + f(tpl) + '×' + su + '/√3×10⁻³');
    K.v('ボルト', 'Qu', Qbt, 'kN', '0.75・n・m・AB・σB', '0.75×' + v.nw + '×2×' + f(ABw) + '×' + sB + '×10⁻³');
    var Qu = K.v('最大せん断耐力', 'Qu', Math.min(Qb, Qp, Qbt), 'kN', 'min', '', 'Qu');
    K.check('継手 Qd/Qu', Qd, Qu, 'kN', { key: 'rQ' });
  }
})();
