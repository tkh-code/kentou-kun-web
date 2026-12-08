/* 共通-10 設備機器のアンカーボルト（建築設備耐震設計・施工指針 2014 の局部震度法）
 *   FH = KH·W、FV = KV·W（KV = KH/2）、KH = Ks（設計用標準震度）
 *   引抜力 Rb = {FH·hG − (W − FV)·lG} / (l·nt)、せん断力 Q = FH / n
 *   ボルト（鋼材）の検定：τ = Q/Ae ≦ fs、σt = Rb/Ae ≦ fts（Ae = 0.75×軸断面積） = min(1.4ft − 1.6τ, ft)（S規準の組合せ）
 *   コンクリート側（任意）：Rb ≦ Ta（アンカーの許容引抜力、製品・指針の値を入力）
 * 設計用標準震度の表（参考値。採用値は設計者が確認）：
 *   上層階・屋上・塔屋 S 2.0 / A 1.5 / B 1.0、中間階 S 1.5 / A 1.0 / B 0.6、地階・1階 S 1.0 / A 0.6 / B 0.4
 * 未対応：防振支持（ストッパー）、頂部支持材、転倒以外の破壊形式（架台の検討）。
 */
(function () {
  'use strict';
  var f = CHART.f;
  var KS = { '上層階・屋上・塔屋': { S: 2.0, A: 1.5, B: 1.0 }, '中間階': { S: 1.5, A: 1.0, B: 0.6 }, '地階・1階': { S: 1.0, A: 0.6, B: 0.4 } };
  var BOLTF = { SS400: 235, ABR400: 235, ABR490: 325, SNR400B: 235, SNR490B: 325 };
  CHART.register({
    id: 'c_equip', group: '共通', no: '共通-10', title: '設備機器のアンカーボルト',
    ref: '建築設備耐震設計・施工指針 2014（局部震度法）、S規準 2005（ボルトの組合せ応力）',
    figure: function (v) {
      var F = CHART.fig, s = '', x0 = 90, yb = 170, w = 150, hh = 110, xg = x0 + w / 2;
      s += F.L(x0 - 40, yb, x0 + w + 60, yb, { w: 1.4 });
      for (var i = -40; i < w + 60; i += 8) s += F.L(x0 + i, yb, x0 + i - 6, yb + 6, { w: 0.6 });
      s += F.R(x0, yb - hh, w, hh, { fill: '#e9edf1' }) + F.T(xg, yb - hh + 18, 'W = ' + v.W + ' kN');
      var yG = yb - Math.min(hh - 10, Math.max(12, v.hG / Math.max(v.hG, 1) * hh * 0.55));
      s += F.C(xg, yG, 4, { fill: '#1f2a33' }) + F.T(xg + 8, yG - 6, 'G', { a: 'start' });
      s += F.L(xg - 60, yG, xg - 6, yG, { w: 2 }) + F.P('M' + (xg - 14) + ' ' + (yG - 5) + 'L' + (xg - 5) + ' ' + yG + 'L' + (xg - 14) + ' ' + (yG + 5) + 'Z', { fill: '#1f2a33' }) + F.T(xg - 62, yG - 6, 'FH', { a: 'start' });
      s += F.L(x0 + 8, yb - 8, x0 + 8, yb + 14, { w: 2.4 }) + F.L(x0 + w - 8, yb - 8, x0 + w - 8, yb + 14, { w: 2.4 });
      s += F.dimH(x0 + 8, x0 + w - 8, yb + 30, 'l = ' + v.l) + F.dimV(x0 + w + 30, yG, yb, 'hG = ' + v.hG);
      s += F.T(x0 + w + 40, yb - hh + 10, v.floor + '・クラス ' + v.cls, { a: 'start', size: 10.5 }) + F.T(x0 + w + 40, yb - hh + 26, 'ボルト ' + v.n + '-M' + v.d, { a: 'start', size: 10.5 });
      return [{ title: '機器の立面（転倒の方向）', svg: F.svg(x0 + w + 220, yb + 44, s) }];
    },
    inputs: [
      { h: '機器' },
      { key: 'W', label: '機器の運転時重量', sym: 'W', unit: 'kN', def: 30 },
      { key: 'hG', label: '重心の高さ（据付面から）', sym: 'hG', unit: 'mm', def: 900 },
      { key: 'l', label: 'ボルトのスパン（検討方向）', sym: 'l', unit: 'mm', def: 1200 },
      { key: 'lG', label: '引張側ボルトから重心までの水平距離', sym: 'lG', unit: 'mm', def: 600, note: '中央なら l/2' },
      { h: '設計用震度' },
      { key: 'floor', label: '設置場所', type: 'sel', options: Object.keys(KS), def: '上層階・屋上・塔屋' },
      { key: 'cls', label: '耐震クラス', type: 'sel', options: ['S', 'A', 'B'], def: 'A' },
      { key: 'Ksin', label: '設計用標準震度を直接入力（0 で表の値）', sym: 'Ks', def: 0 },
      { h: 'アンカーボルト' },
      { key: 'n', label: 'ボルトの総本数', unit: '本', def: 4 },
      { key: 'nt', label: '引張側の本数（片側）', unit: '本', def: 2 },
      { key: 'd', label: 'ボルトの呼び径', sym: 'd', unit: 'mm', def: 16 },
      { key: 'bm', label: 'ボルトの材質', type: 'sel', options: Object.keys(BOLTF), def: 'SS400' },
      { key: 'Ta', label: 'アンカーの許容引抜力（コンクリート側、0 で省略）', sym: 'Ta', unit: 'kN', def: 0, note: '短期。製品や指針の表の値' }
    ],
    calc: function (v, K) {
      if (!(v.W > 0 && v.l > 0 && v.n > 0 && v.nt > 0)) K.stop('重量・ボルトのスパン・本数を入れる');
      K.h('設計用地震力');
      var Ks = v.Ksin > 0 ? v.Ksin : KS[v.floor][v.cls];
      var KH = K.v('設計用水平震度', 'KH', Ks, '', v.Ksin > 0 ? '直接入力' : '設計用標準震度（' + v.floor + '・' + v.cls + '）', '', 'KH');
      K.note('設計用標準震度は指針の表の参考値。採用値は設計者が確認する');
      var KV = K.v('設計用鉛直震度', 'KV', KH / 2, '', 'KH/2');
      var FH = K.v('設計用水平地震力', 'FH', KH * v.W, 'kN', 'KH·W', f(KH) + '×' + f(v.W), 'FH');
      var FV = K.v('設計用鉛直地震力', 'FV', KV * v.W, 'kN', 'KV·W', f(KV) + '×' + f(v.W));
      K.h('ボルトの応力');
      var Rb = K.v('ボルト 1 本の引抜力', 'Rb', (FH * v.hG - (v.W - FV) * v.lG) / (v.l * v.nt), 'kN', '{FH·hG − (W − FV)·lG}/(l·nt)', '(' + f(FH) + '×' + f(v.hG) + ' − (' + f(v.W) + ' − ' + f(FV) + ')×' + f(v.lG) + ')/(' + f(v.l) + '×' + f(v.nt) + ')', 'Rb');
      if (Rb <= 0) K.note('引抜力は生じない（Rb ≦ 0）');
      var Q = K.v('ボルト 1 本のせん断力', 'Q', FH / v.n, 'kN', 'FH/n', f(FH) + '/' + f(v.n), 'Qb');
      K.h('ボルトの検定（短期）');
      var A = K.v('ボルトの有効断面積（ねじ部）', 'Ae', 0.75 * Math.PI * v.d * v.d / 4, 'mm2', '0.75·π·d²/4');
      K.note('ねじ部の有効断面積を軸断面積の 0.75 倍とする');
      var Fb = BOLTF[v.bm];
      var ft = K.v('短期許容引張応力度', 'ft', Fb / 1.5 * 1.5, 'N/mm2', '1.5×F/1.5', 'F=' + Fb);
      var fs = K.v('短期許容せん断応力度', 'fs', Fb / 1.5 / Math.sqrt(3) * 1.5, 'N/mm2', '1.5×F/(1.5√3)');
      var tau = K.v('せん断応力度', 'τ', Q * 1000 / A, 'N/mm2', 'Q/Ae', f(Q) + '×10³/' + f(A));
      K.check('ボルト せん断', tau, fs, 'N/mm2', { key: 'rQ', sym: 'τ/fs' });
      var fts = K.v('せん断と同時の許容引張応力度', 'fts', Math.min(1.4 * ft - 1.6 * tau, ft), 'N/mm2', 'min(1.4ft − 1.6τ, ft)');
      var st = K.v('引張応力度', 'σt', Math.max(Rb, 0) * 1000 / A, 'N/mm2', 'Rb/Ae', '');
      K.check('ボルト 引張', st, fts, 'N/mm2', { key: 'rT', sym: 'σt/fts' });
      if (v.Ta > 0) K.check('アンカーの引抜（コンクリート側）', Math.max(Rb, 0), v.Ta, 'kN', { key: 'rA', sym: 'Rb/Ta' });
    }
  });
})();
