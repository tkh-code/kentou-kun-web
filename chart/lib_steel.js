/* S 共通：鋼材断面（寸法から断面性能を計算）と材料の F 値
 * 断面名の書式：
 *   H-300x150x6.5x9（r は JIS の標準値を自動、H-300x150x6.5x9x13 で r 指定）
 *   □-200x200x9（角形鋼管 STKR 相当 外角 r=2t（JIS の表と一致）、BCR は □-…x…x…-BCR で r=3.5t）
 *   ○-216.3x8.2（円形鋼管）
 *   [-75x40x5x7（溝形鋼、r1 は JIS の値）、C-100x50x20x2.3（リップ溝形鋼、角部は中心半径 1.5t）
 * 許容応力度：fc(F,λ)・fbNew（2005年版 5.7〜5.9）・fbOld（旧規準）・C(M1,M2)・boltQa（S規準 表5.2）
 * CHART.steel.get(name) → {kind, name, H,B,tw,tf,r | D,t, A, Ix, Iy, Zx, Zy, Zpx, Zpy, ix, iy, iT, Af, J, Iw, w(kg/m)} 単位 mm 系
 * 断面性能は JIS の表と有効数字 3 桁程度で一致する（フィレットを考慮）。
 */
(function () {
  'use strict';
  var PI = Math.PI;
  // JIS G 3192 H形鋼の主なサイズ [H, B, tw, tf, r]
  var HLIST = [
    [100, 50, 5, 7, 8], [100, 100, 6, 8, 8], [125, 60, 6, 8, 8], [125, 125, 6.5, 9, 8], [150, 75, 5, 7, 8], [148, 100, 6, 9, 8], [150, 150, 7, 10, 8],
    [175, 90, 5, 8, 8], [175, 175, 7.5, 11, 13], [198, 99, 4.5, 7, 8], [200, 100, 5.5, 8, 8], [194, 150, 6, 9, 8], [200, 200, 8, 12, 13],
    [248, 124, 5, 8, 8], [250, 125, 6, 9, 8], [244, 175, 7, 11, 13], [250, 250, 9, 14, 13],
    [298, 149, 5.5, 8, 13], [300, 150, 6.5, 9, 13], [294, 200, 8, 12, 13], [300, 300, 10, 15, 13],
    [346, 174, 6, 9, 13], [350, 175, 7, 11, 13], [340, 250, 9, 14, 13], [350, 350, 12, 19, 13],
    [396, 199, 7, 11, 13], [400, 200, 8, 13, 13], [390, 300, 10, 16, 13], [400, 400, 13, 21, 22],
    [446, 199, 8, 12, 13], [450, 200, 9, 14, 13], [440, 300, 11, 18, 13],
    [496, 199, 9, 14, 13], [500, 200, 10, 16, 13], [488, 300, 11, 18, 13],
    [596, 199, 10, 15, 13], [600, 200, 11, 17, 13], [588, 300, 12, 20, 13],
    [692, 300, 13, 20, 18], [700, 300, 13, 24, 18], [792, 300, 14, 22, 18], [800, 300, 14, 26, 18],
    [890, 299, 15, 23, 18], [900, 300, 16, 28, 18]
  ];
  // 角形鋼管 [D, t]
  var BLIST = [];
  [[50, [2.3, 3.2]], [60, [2.3, 3.2]], [75, [2.3, 3.2, 4.5]], [100, [2.3, 3.2, 4.5, 6, 9]], [125, [3.2, 4.5, 6, 9]], [150, [3.2, 4.5, 6, 9, 12]],
   [175, [4.5, 6, 9, 12]], [200, [4.5, 6, 9, 12]], [250, [6, 9, 12, 16]], [300, [6, 9, 12, 16, 19]], [350, [9, 12, 16, 19, 22]],
   [400, [9, 12, 16, 19, 22]], [450, [9, 12, 16, 19, 22]], [500, [12, 16, 19, 22]], [550, [16, 19, 22, 25]]].forEach(function (x) { x[1].forEach(function (t) { BLIST.push([x[0], t]); }); });
  // 円形鋼管 [D, t]
  var PLIST = [[60.5, 3.2], [76.3, 3.2], [89.1, 3.2], [101.6, 4.2], [114.3, 4.5], [139.8, 4.5], [165.2, 5.0], [190.7, 5.3], [216.3, 5.8], [216.3, 8.2],
    [267.4, 6.6], [267.4, 9.3], [318.5, 6.9], [318.5, 10.3], [355.6, 7.9], [355.6, 12.7], [406.4, 9.5], [406.4, 12.7], [457.2, 9.5], [457.2, 12.7], [508.0, 9.5], [508.0, 12.7]];

  var CF = (10 - 3 * PI) / (12 - 3 * PI); // フィレット小片の図心位置（隅から r に対する比）

  function hProps(H, B, tw, tf, r) {
    var a = (1 - PI / 4) * r * r, c = CF * r, If = 0.0075 * Math.pow(r, 4);
    var A = 2 * B * tf + (H - 2 * tf) * tw + 4 * a;
    var Ix = (B * Math.pow(H, 3) - (B - tw) * Math.pow(H - 2 * tf, 3)) / 12 + 4 * (If + a * Math.pow(H / 2 - tf - c, 2));
    var Iy = (2 * tf * Math.pow(B, 3) + (H - 2 * tf) * Math.pow(tw, 3)) / 12 + 4 * (If + a * Math.pow(tw / 2 + c, 2));
    var Zpx = B * tf * (H - tf) + tw * Math.pow(H - 2 * tf, 2) / 4 + 4 * a * (H / 2 - tf - c);
    var Zpy = tf * B * B / 2 + (H - 2 * tf) * tw * tw / 4 + 4 * a * (tw / 2 + c);
    // 圧縮フランジ＋はりせいの 1/6 の T 形断面（S規準の横座屈用）
    var hw6 = H / 6 - tf, AT = B * tf + tw * hw6, IT = tf * Math.pow(B, 3) / 12 + hw6 * Math.pow(tw, 3) / 12;
    var J = (2 * B * Math.pow(tf, 3) + (H - 2 * tf) * Math.pow(tw, 3)) / 3;
    var Iw = (tf * Math.pow(B, 3) / 12) * Math.pow(H - tf, 2) / 2;
    return { A: A, Ix: Ix, Iy: Iy, Zx: 2 * Ix / H, Zy: 2 * Iy / B, Zpx: Zpx, Zpy: Zpy, ix: Math.sqrt(Ix / A), iy: Math.sqrt(Iy / A),
      iT: Math.sqrt(IT / AT), Af: B * tf, Aw: (H - 2 * tf) * tw, J: J, Iw: Iw };
  }
  function boxProps(D, B, t, R) {
    // 外角 R、内角 R-t の角形鋼管
    var ri = Math.max(R - t, 0);
    function rect(b, h, rr) { // 角丸長方形の A と I（h 方向曲げ）
      var a = (4 - PI) * rr * rr, c = (10 - 3 * PI) / (12 - 3 * PI) * rr;
      var A = b * h - a;
      var I = b * Math.pow(h, 3) / 12 - 4 * ((1 - PI / 4) * rr * rr * Math.pow(h / 2 - c, 2) + 0.0075 * Math.pow(rr, 4));
      var Zp = b * h * h / 4 - 4 * (1 - PI / 4) * rr * rr * (h / 2 - c);
      return { A: A, I: I, Zp: Zp };
    }
    var o = rect(B, D, R), i = rect(B - 2 * t, D - 2 * t, ri), o2 = rect(D, B, R), i2 = rect(D - 2 * t, B - 2 * t, ri);
    var A = o.A - i.A, Ix = o.I - i.I, Iy = o2.I - i2.I;
    var Am = (B - t) * (D - t) - (4 - PI) * Math.pow(R - t / 2, 2), Lm = 2 * (B - t + D - t) - (8 - 2 * PI) * (R - t / 2);
    return { A: A, Ix: Ix, Iy: Iy, Zx: 2 * Ix / D, Zy: 2 * Iy / B, Zpx: o.Zp - i.Zp, Zpy: o2.Zp - i2.Zp, ix: Math.sqrt(Ix / A), iy: Math.sqrt(Iy / A),
      J: 4 * Am * Am * t / Lm };
  }
  function pipeProps(D, t) {
    var d = D - 2 * t, A = PI / 4 * (D * D - d * d), I = PI / 64 * (Math.pow(D, 4) - Math.pow(d, 4));
    return { A: A, Ix: I, Iy: I, Zx: 2 * I / D, Zy: 2 * I / D, Zpx: (Math.pow(D, 3) - Math.pow(d, 3)) / 6, Zpy: (Math.pow(D, 3) - Math.pow(d, 3)) / 6,
      ix: Math.sqrt(I / A), iy: Math.sqrt(I / A), J: 2 * I };
  }


  // JIS G 3192 溝形鋼 [H, B, tw, tf, r1]（つま先の r2 は無視）
  var CLIST = [[75, 40, 5, 7, 8], [100, 50, 5, 7.5, 8], [125, 65, 6, 8, 8], [150, 75, 6.5, 10, 10], [150, 75, 9, 12.5, 15],
    [180, 75, 7, 10.5, 11], [200, 70, 7, 10, 11], [200, 80, 7.5, 11, 12], [200, 90, 8, 13.5, 14], [250, 90, 9, 13, 14], [250, 90, 11, 14.5, 17],
    [300, 90, 9, 13, 14], [300, 90, 10, 15.5, 19], [300, 90, 12, 16, 19]];
  // リップ溝形鋼 JIS G 3350 [H, B, C, t]
  var LLIST = [[60, 30, 10, 2.3], [75, 45, 15, 2.3], [100, 50, 20, 2.3], [100, 50, 20, 3.2], [120, 60, 20, 3.2], [125, 50, 20, 2.3], [125, 50, 20, 3.2],
    [150, 50, 20, 2.3], [150, 50, 20, 3.2], [150, 65, 20, 2.3], [150, 65, 20, 3.2], [150, 75, 20, 3.2], [150, 75, 20, 4.5], [200, 75, 20, 3.2], [200, 75, 25, 4.5]];

  // 溝形鋼（ウェブ外面を x=0、強軸 x 軸は H/2）。フィレット r1 は H と同じ扱い
  function chProps(H, B, tw, tf, r) {
    var a = (1 - PI / 4) * r * r, c = CF * r, If = 0.0075 * Math.pow(r, 4);
    var A = 2 * B * tf + (H - 2 * tf) * tw + 2 * a;
    var Ix = (B * Math.pow(H, 3) - (B - tw) * Math.pow(H - 2 * tf, 3)) / 12 + 2 * (If + a * Math.pow(H / 2 - tf - c, 2));
    var Sx = 2 * B * tf * B / 2 + (H - 2 * tf) * tw * tw / 2 + 2 * a * (tw + c);
    var xc = Sx / A;
    var Iy0 = 2 * tf * Math.pow(B, 3) / 3 + (H - 2 * tf) * Math.pow(tw, 3) / 3 + 2 * (If + a * Math.pow(tw + c, 2));
    var Iy = Iy0 - A * xc * xc;
    var Zpx = B * tf * (H - tf) + tw * Math.pow(H - 2 * tf, 2) / 4 + 2 * a * (H / 2 - tf - c);
    var hw6 = Math.max(H / 6 - tf, 0), AT = B * tf + tw * hw6, IT = tf * Math.pow(B, 3) / 12 + hw6 * Math.pow(tw, 3) / 12;
    var J = (2 * B * Math.pow(tf, 3) + (H - 2 * tf) * Math.pow(tw, 3)) / 3;
    var b = B - tw / 2, h = H - tf; // 板厚中心
    var Iw = tf * Math.pow(b, 3) * h * h / 12 * (3 * b * tf + 2 * h * tw) / (6 * b * tf + h * tw);
    return { A: A, Ix: Ix, Iy: Iy, Zx: 2 * Ix / H, Zy: Iy / Math.max(xc, B - xc), Zpx: Zpx, ix: Math.sqrt(Ix / A), iy: Math.sqrt(Iy / A),
      iT: Math.sqrt(IT / AT), Af: B * tf, Aw: (H - 2 * tf) * tw, J: J, Iw: Iw, xc: xc };
  }
  // リップ溝形鋼：板厚中心線（角部は中心半径 1.5t の円弧）を細かく分けて積分（JIS の断面積と合う）
  function lipProps(H, B, C, t) {
    var rm = 1.5 * t, h = H - t, b = B - t, c = C - t / 2, pts = [];
    function line(x1, y1, x2, y2) { var n = 40; for (var i = 0; i < n; i++) pts.push([x1 + (x2 - x1) * (i + .5) / n, y1 + (y2 - y1) * (i + .5) / n, Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2)) / n, x1 === x2]); }
    function arc(cx, cy, a0, a1) { var n = 20; for (var i = 0; i < n; i++) { var q = a0 + (a1 - a0) * (i + .5) / n; pts.push([cx + rm * Math.cos(q), cy + rm * Math.sin(q), rm * Math.abs(a1 - a0) / n, null]); } }
    var yt = h / 2;
    line(b, yt - c, b, yt - rm); arc(b - rm, yt - rm, 0, PI / 2); line(b - rm, yt, rm, yt); arc(rm, yt - rm, PI / 2, PI);
    line(0, yt - rm, 0, -yt + rm); arc(rm, -yt + rm, PI, 1.5 * PI); line(rm, -yt, b - rm, -yt); arc(b - rm, -yt + rm, 1.5 * PI, 2 * PI); line(b, -yt + rm, b, -yt + c);
    var A = 0, Sx = 0, Ix = 0, Iy0 = 0, L = 0, t3 = Math.pow(t, 3) / 12;
    pts.forEach(function (p) {
      var da = p[2] * t; A += da; Sx += da * p[0]; Ix += da * p[1] * p[1]; Iy0 += da * p[0] * p[0]; L += p[2];
      // 板厚方向の自身の I：鉛直板は Iy に、水平板は Ix に、円弧は半分ずつ
      if (p[3] === true) Iy0 += p[2] * t3; else if (p[3] === false) Ix += p[2] * t3; else { Ix += p[2] * t3 / 2; Iy0 += p[2] * t3 / 2; }
    });
    var xc = Sx / A, Iy = Iy0 - A * xc * xc;
    var J = L * Math.pow(t, 3) / 3;
    var Iw = t * Math.pow(b, 3) * h * h / 12 * (3 * b + 2 * h) / (6 * b + h); // 溝形の式（リップは無視）
    var hw6 = Math.max(H / 6 - t, 0), AT = B * t + C * t + t * hw6, IT = t * Math.pow(B, 3) / 12;
    return { A: A, Ix: Ix, Iy: Iy, Zx: 2 * Ix / H, Zy: Iy / Math.max(xc + t / 2, B - t / 2 - xc), ix: Math.sqrt(Ix / A), iy: Math.sqrt(Iy / A),
      iT: Math.sqrt(IT / AT), Af: B * t, Aw: (H - 2 * t) * t, J: J, Iw: Iw, xc: xc + t / 2 };
  }
  function cName(x) { return '[-' + x[0] + 'x' + x[1] + 'x' + x[2] + 'x' + x[3]; }
  function lName(x) { return 'C-' + x[0] + 'x' + x[1] + 'x' + x[2] + 'x' + x[3]; }

  // ------------------------------------------------------------ 許容応力度（S規準 2005）。単位 N/mm2、長期
  var E0 = 205000, G0 = 79000;
  function LamC(F) { return PI * Math.sqrt(E0 / (0.6 * F)); }   // 限界細長比 Λ（S規準 (5.5)）
  function fcOf(F, lam) {   // (5.3)(5.4)
    var L = LamC(F), r = lam / L;
    if (lam <= L) { var nu = 1.5 + 2 / 3 * r * r; return { fc: (1 - 0.4 * r * r) * F / nu, nu: nu, Lam: L, eq: '(5.3)' }; }
    return { fc: 0.277 * F / (r * r), nu: null, Lam: L, eq: '(5.4)' };
  }
  // C 係数。M1：検定位置の曲げ、M2：補剛区間のもう一端の曲げ（同じ符号＝単曲率で入力）。
  // 規準の M2/M1 は複曲率で正、単曲率で負。区間内に M1 より大きい曲げがあれば C=1
  function Cof(M1, M2, midMax) {
    if (midMax || !M1) return { C: 1, r: null };
    var r = -M2 / M1;
    var C = Math.min(1.75 + 1.05 * r + 0.3 * r * r, 2.3);
    return { C: C, r: r };
  }
  // 2005 年版 (5.7)〜(5.9)。sec は H・溝形（強軸）。lb mm。r は規準の M2/M1（C=1 のときは null → pλb=0.3）
  function fbNew(sec, F, lb, C, r) {
    var E = E0, G = G0;
    var Me = C * Math.sqrt(Math.pow(PI, 4) * E * sec.Iy * E * sec.Iw / Math.pow(lb, 4) + PI * PI * E * sec.Iy * G * sec.J / (lb * lb));
    var My = F * sec.Zx, lamb = Math.sqrt(My / Me), elb = 1 / Math.sqrt(0.6), plb = (r == null) ? 0.3 : 0.6 + 0.3 * r;
    var nu = 1.5 + 2 / 3 * Math.pow(lamb / elb, 2), fb, eq;
    if (lamb <= plb) { fb = F / nu; eq = '(5.7)'; }
    else if (lamb <= elb) { fb = (1 - 0.4 * (lamb - plb) / (elb - plb)) * F / nu; eq = '(5.8)'; }
    else { fb = F / (2.17 * lamb * lamb); eq = '(5.9)'; }
    return { fb: Math.min(fb, F / 1.5), Me: Me, My: My, lamb: lamb, elb: elb, plb: plb, nu: nu, eq: eq };
  }
  // 旧規準（2005 年版より前）：fb1 = {1-0.4(lb/i)^2/(CΛ^2)}ft、fb2 = 89000/(lb·h/Af)、大きい方（≦ft）
  function fbOld(sec, F, lb, C) {
    var L = LamC(F), ft = F / 1.5, l = lb / sec.iT;
    var fb1 = (1 - 0.4 * l * l / (C * L * L)) * ft, fb2 = 89000 / (lb * sec.H / sec.Af);
    return { fb: Math.min(Math.max(fb1, fb2), ft), fb1: fb1, fb2: fb2, lamT: l, Lam: L };
  }
  // ボルト 1 本の長期許容せん断力（kN）。高力ボルトは S規準 表5.2 の摩擦面 1 面あたり（軸断面積）、中ボルトは 4.6（F=240）で F/(1.5√3)
  var BOLT = { '中ボルト': { fs: 240 / (1.5 * Math.sqrt(3)) }, 'F8T': { fs: 120 }, 'F10T': { fs: 150 }, 'F11T': { fs: 165 } };
  function boltQa(type, d, planes, mu04) {
    var b = BOLT[type]; if (!b) return null;
    var a = PI * d * d / 4, fs = b.fs * (mu04 && type !== '中ボルト' ? 0.4 / 0.45 : 1);
    return { qa: fs * a * (planes || 1) / 1000, fs: fs, a: a };
  }

  function hName(x) { return 'H-' + x[0] + 'x' + x[1] + 'x' + x[2] + 'x' + x[3]; }
  function bName(x) { return '□-' + x[0] + 'x' + x[0] + 'x' + x[1]; }
  function pName(x) { return '○-' + x[0] + 'x' + x[1]; }

  function parse(name) {
    var s = String(name || '').replace(/[×*Ｘ]/g, 'x').replace(/\s/g, '').replace(/^ＢＨ|^BH/i, 'H');
    var m;
    if ((m = /^H-?([\d.]+)x([\d.]+)x([\d.]+)x([\d.]+)(?:x([\d.]+))?$/i.exec(s))) {
      var H = +m[1], B = +m[2], tw = +m[3], tf = +m[4], r = m[5] != null ? +m[5] : null, std = false;
      if (r == null) {
        HLIST.forEach(function (x) { if (x[0] === H && x[1] === B && x[2] === tw && x[3] === tf) { r = x[4]; std = true; } });
        if (r == null) r = 0; // ビルトH：フィレットなし
      }
      var p = hProps(H, B, tw, tf, r);
      p.kind = 'H'; p.H = H; p.B = B; p.tw = tw; p.tf = tf; p.r = r; p.rolled = std;
      return fin(p, name);
    }
    if ((m = /^(?:□|BOX|口)-?([\d.]+)x([\d.]+)x([\d.]+)(?:-?(BCR|BCP|STKR))?$/i.exec(s))) {
      var D = +m[1], B2 = +m[2], t = +m[3], typ = (m[4] || 'STKR').toUpperCase();
      var R = typ === 'STKR' ? 2 * t : 3.5 * t; // JIS G 3466 の表は外角 2t・内角 t で計算されている
      var q = boxProps(D, B2, t, R); q.kind = 'BOX'; q.H = D; q.D = D; q.B = B2; q.t = t; q.R = R; q.type = typ;
      return fin(q, name);
    }
    if ((m = /^(?:○|〇|P|φ|Φ)-?([\d.]+)x([\d.]+)$/i.exec(s))) {
      var Dp = +m[1], tp = +m[2], z = pipeProps(Dp, tp); z.kind = 'PIPE'; z.D = Dp; z.H = Dp; z.t = tp;
      return fin(z, name);
    }

    if ((m = /^\[-?([\d.]+)x([\d.]+)x([\d.]+)x([\d.]+)(?:x([\d.]+))?$/i.exec(s))) {
      var Hc = +m[1], Bc = +m[2], twc = +m[3], tfc = +m[4], rc = m[5] != null ? +m[5] : null, stdc = false;
      if (rc == null) { CLIST.forEach(function (x) { if (x[0] === Hc && x[1] === Bc && x[2] === twc && x[3] === tfc) { rc = x[4]; stdc = true; } }); }
      if (rc == null) rc = 0;
      var pc = chProps(Hc, Bc, twc, tfc, rc); pc.kind = 'CH'; pc.H = Hc; pc.B = Bc; pc.tw = twc; pc.tf = tfc; pc.r = rc; pc.rolled = stdc;
      return fin(pc, name);
    }
    if ((m = /^C-?([\d.]+)x([\d.]+)x([\d.]+)x([\d.]+)$/i.exec(s))) {
      var Hl = +m[1], Bl = +m[2], Cl = +m[3], tl = +m[4];
      var pl = lipProps(Hl, Bl, Cl, tl); pl.kind = 'LC'; pl.H = Hl; pl.B = Bl; pl.C = Cl; pl.t = tl; pl.tw = tl; pl.tf = tl;
      return fin(pl, name);
    }
    return null;
  }
  function fin(p, name) { p.name = String(name).trim(); p.w = p.A * 7.85e-3; return p; }

  // 材料の F 値（N/mm2）。厚さ t(mm) で 40 超は低減
  var MAT = {
    SS400: [235, 215], SN400A: [235, 215], SN400B: [235, 215], SN400C: [235, 215], STK400: [235, 215], STKR400: [235, 215], SM400: [235, 215],
    SN490B: [325, 295], SN490C: [325, 295], SM490: [325, 295], STK490: [325, 295], STKR490: [325, 295], BCR295: [295, 295], BCP235: [235, 215], BCP325: [325, 295],
    SM520: [355, 335], SN490: [325, 295], SN400: [235, 215], SSC400: [235, 215], SM490A: [325, 295], STKN400: [235, 215], STKN490: [325, 295]
  };

  // ------------------------------------------------------------ 部品から使う計算過程の書き出し（K は CHART.Calc）
  function f(v) { return window.CHART && CHART.f ? CHART.f(v) : String(v); }
  var KIND_NAME = { H: 'H形鋼', BOX: '角形鋼管', PIPE: '円形鋼管', CH: '溝形鋼', LC: 'リップ溝形鋼' };

  // ------------------------------------------------------------ 梁の応力・たわみ（小梁・間柱・耐風梁・胴縁で共通）
  // 梁の曲げ分布（kN, m）。M 正＝下端引張。x は単純・二連梁は外端から、片持梁は基端から
  function beam(type, L, w, P, ML, MR) {
    if (type === '単純梁') {
      return {
        M: function (x) { return w * x * (L - x) / 2 + P * Math.min(x, L - x) / 2 - ML * (1 - x / L) - MR * x / L; },
        Q1: w * L / 2 + P / 2 + Math.abs(ML - MR) / L, Q2: w * L / 2 + P / 2 - Math.abs(ML - MR) / L,
        dcoef: function (EI) { var Lm = L * 1000; return 5 * w * Math.pow(Lm, 4) / (384 * EI) + P * 1000 * Math.pow(Lm, 3) / (48 * EI) - (ML + MR) * 1e6 * Lm * Lm / (16 * EI); },
        dexpr: '5wL⁴/384EI + PL³/48EI' + (ML || MR ? ' - (ML+MR)L²/16EI' : '')
      };
    }
    if (type === '二連梁') {
      var Ms = -(w * L * L / 8 + 3 * P * L / 16);
      return {
        Ms: Ms,
        M: function (x) { return w * x * (L - x) / 2 + P * Math.min(x, L - x) / 2 + Ms * x / L; },
        Q1: 5 * w * L / 8 + 11 * P / 16, Q2: 3 * w * L / 8 + 5 * P / 16,
        dcoef: function (EI) { var Lm = L * 1000; return w * Math.pow(Lm, 4) / (192 * EI) + 7 * P * 1000 * Math.pow(Lm, 3) / (768 * EI); },
        dexpr: 'wL⁴/192EI + 7PL³/768EI（各スパン中央）'
      };
    }
    return {
      M: function (x) { return -(w * Math.pow(L - x, 2) / 2 + P * (L - x)); },
      Q1: w * L + P, Q2: w * L + P,
      dcoef: function (EI) { var Lm = L * 1000; return w * Math.pow(Lm, 4) / (8 * EI) + P * 1000 * Math.pow(Lm, 3) / (3 * EI); },
      dexpr: 'wL⁴/8EI + PL³/3EI（先端）'
    };
  }

  // 弱軸方向（中間支点 ns か所、等分布 w）の設計曲げ・せん断・たわみ係数
  function weak(ns, L, w) {
    if (ns === 0) return { M: w * L * L / 8, Q: w * L / 2, dc: 5 / 384, Ls: L, mexpr: 'wy·L²/8', dexpr: '5wy·L⁴/384EIy', qexpr: 'wy·L/2' };
    if (ns === 1) { var l = L / 2; return { M: w * l * l / 8, Q: 5 * w * l / 8, dc: 1 / 192, Ls: l, mexpr: 'wy·l²/8（2 連梁の中間支点、l=L/2）', dexpr: 'wy·l⁴/192EIy（スパン中央）', qexpr: '5wy·l/8' }; }
    var m = L / 3; return { M: 0.1 * w * m * m, Q: 0.6 * w * m, dc: 5 / 384 - 0.1 / 16, Ls: m, mexpr: '0.1wy·l²（3 連梁の中間支点、l=L/3）', dexpr: '(5/384 - 0.1/16)wy·l⁴/EIy（端スパン中央）', qexpr: '0.6wy·l' };
  }

  function MATF(mat, t) { var x = MAT[mat]; if (!x) return NaN; return t > 40 ? x[1] : x[0]; }
  var calc = {
    // 断面と F 値を取り出して断面性能を表示。kinds で使える種類を絞る（それ以外は止める）
    section: function (K, name, mat, kinds) {
      var sec = parse(name);
      if (!sec) K.stop('断面「' + name + '」を読めない（書式 H-…、□-…、○-…、[-…、C-…）');
      if (kinds && kinds.indexOf(sec.kind) < 0) K.stop(KIND_NAME[sec.kind] + ' は未対応（対象：' + kinds.map(function (k) { return KIND_NAME[k]; }).join('・') + '）');
      var tmax = sec.kind === 'H' || sec.kind === 'CH' ? Math.max(sec.tf, sec.tw) : sec.t;
      var F = MATF(mat, tmax);
      if (!isFinite(F)) K.stop('鋼材「' + mat + '」の F 値なし');
      K.txt('断面', sec.name + '（' + KIND_NAME[sec.kind] + (sec.kind === 'H' && !sec.rolled ? '・ビルトH フィレットなし' : '') + '）　' + mat);
      if (sec.kind === 'CH') K.warn('溝形鋼は平行フランジとして断面性能を計算（JIS 表より Iy・Zy が 1 割程度大きい）');
      if (sec.kind === 'LC') K.note('断面性能は板厚中心線で計算（角部 中心半径 1.5t）');
      K.v('基準強度', 'F', F, 'N/mm2', mat + (tmax > 40 ? '（t>40）' : ''));
      K.v('断面積', 'A', sec.A / 100, 'cm2', '', '', 'A');
      K.v('断面二次モーメント（強軸）', 'Ix', sec.Ix / 1e4, 'cm4', '', '', 'Ix');
      K.v('断面係数（強軸）', 'Zx', sec.Zx / 1e3, 'cm3', '', '', 'Zx');
      K.v('断面二次モーメント（弱軸）', 'Iy', sec.Iy / 1e4, 'cm4', '', '', 'Iy');
      K.v('断面係数（弱軸）', 'Zy', sec.Zy / 1e3, 'cm3', '', '', 'Zy');
      K.v('断面二次半径（強軸）', 'ix', sec.ix / 10, 'cm'); K.v('断面二次半径（弱軸）', 'iy', sec.iy / 10, 'cm');
      K.v('単位重量', 'w', sec.w, 'kg/m');
      return { sec: sec, F: F };
    },
    // 長期許容応力度の倍率（長期 1.0、短期 1.5）
    k: function (term) { return term === '短期' ? 1.5 : 1.0; },
    ft: function (K, F, kk) {
      return K.v('許容引張応力度', 'ft', F / 1.5 * kk, 'N/mm2', (kk > 1 ? '1.5×' : '') + 'F/1.5', (kk > 1 ? '1.5×' : '') + f(F) + '/1.5', 'ft');
    },
    fs: function (K, F, kk) {
      return K.v('許容せん断応力度', 'fs', F / (1.5 * Math.sqrt(3)) * kk, 'N/mm2', (kk > 1 ? '1.5×' : '') + 'F/(1.5√3)', (kk > 1 ? '1.5×' : '') + f(F) + '/(1.5√3)', 'fs');
    },
    // 圧縮：λ = lk/i、S規準 (5.3)(5.4)
    fc: function (K, F, lam, kk, lamLim) {
      var Lm = LamC(F);
      K.v('限界細長比', 'Λ', Lm, '', 'π√(E/(0.6F))', 'π√(205000/(0.6×' + f(F) + '))');
      if (lamLim) K.judge('細長比の制限', lam <= lamLim, 'λ = ' + f(lam) + ' ≦ ' + lamLim);
      var r = fcOf(F, lam), x = lam / Lm;
      if (r.eq === '(5.3)') {
        K.v('', 'ν', r.nu, '', '3/2 + 2/3(λ/Λ)²', '1.5 + 2/3×' + f(x) + '²');
        return K.v('許容圧縮応力度 S規準(5.3)', 'fc', r.fc * kk, 'N/mm2', (kk > 1 ? '1.5×' : '') + '{1-0.4(λ/Λ)²}F/ν', '(1-0.4×' + f(x) + '²)×' + f(F) + '/' + f(r.nu), 'fc');
      }
      return K.v('許容圧縮応力度 S規準(5.4)', 'fc', r.fc * kk, 'N/mm2', (kk > 1 ? '1.5×' : '') + '0.277F/(λ/Λ)²', '0.277×' + f(F) + '/' + f(x) + '²', 'fc');
    },
    // 強軸曲げの許容曲げ応力度。o = {sec, F, kk, lt(横座屈を考慮), lb(mm), C, r(規準の M2/M1、C=1 なら null), old(旧規準)}
    fb: function (K, o) {
      var sec = o.sec, F = o.F, kk = o.kk, ft = F / 1.5;
      if (sec.kind === 'BOX' || sec.kind === 'PIPE') {
        K.note('鋼管のため fb = ft');
        return K.v('許容曲げ応力度', 'fb', ft * kk, 'N/mm2', 'ft', '', 'fb');
      }
      if (!o.lt) {
        K.note('横座屈を考慮しない（fb = ft）');
        return K.v('許容曲げ応力度', 'fb', ft * kk, 'N/mm2', 'ft', '', 'fb');
      }
      if (!(o.lb > 0)) K.stop('横座屈を考慮する場合は lb が必要');
      K.v('横座屈補剛間隔', 'lb', o.lb, 'mm');
      K.v('曲げモーメント修正係数', 'C', o.C, '', o.r == null ? '1.0（補剛区間内で曲げ最大）' : '1.75 + 1.05(M2/M1) + 0.3(M2/M1)² ≦ 2.3', o.r == null ? '' : 'M2/M1 = ' + f(o.r));
      if (sec.kind === 'LC') K.warn('リップ溝形鋼の横座屈は S規準 (5.7)〜(5.9) を準用（Iw はリップを無視）');
      if (o.old) {
        if (sec.kind !== 'H') K.stop('旧規準の fb は H 形鋼のみ');
        var q = fbOld(sec, F, o.lb, o.C);
        K.v('圧縮フランジ＋梁せいの1/6 の断面二次半径', 'i', sec.iT / 10, 'cm');
        K.v('', 'fb1', q.fb1, 'N/mm2', '{1 - 0.4(lb/i)²/(CΛ²)}ft', '{1-0.4×(' + f(o.lb) + '/' + f(sec.iT) + ')²/(' + f(o.C) + '×' + f(q.Lam) + '²)}×' + f(ft));
        K.v('', 'fb2', q.fb2, 'N/mm2', '89000/(lb·h/Af)', '89000/(' + f(o.lb) + '×' + f(sec.H) + '/' + f(sec.Af) + ')');
        return K.v('許容曲げ応力度（旧規準）', 'fb', q.fb * kk, 'N/mm2', (kk > 1 ? '1.5×' : '') + 'max(fb1, fb2) ≦ ft', '', 'fb');
      }
      var b = fbNew(sec, F, o.lb, o.C, o.r);
      K.v('弾性横座屈モーメント', 'Me', b.Me / 1e6, 'kN·m', 'C√(π⁴EIy·EIw/lb⁴ + π²EIy·GJ/lb²)',
        'Iy=' + f(sec.Iy / 1e4) + 'cm4, Iw=' + f(sec.Iw / 1e12) + '×10⁶cm6, J=' + f(sec.J / 1e4) + 'cm4');
      K.v('降伏モーメント', 'My', b.My / 1e6, 'kN·m', 'F·Zx', f(F) + '×' + f(sec.Zx / 1e3) + '×10³×10⁻⁶');
      K.v('曲げ材の細長比', 'λb', b.lamb, '', '√(My/Me)', '√(' + f(b.My / 1e6) + '/' + f(b.Me / 1e6) + ')');
      K.v('弾性限界細長比', 'eλb', b.elb, '', '1/√0.6');
      K.v('塑性限界細長比', 'pλb', b.plb, '', o.r == null ? '0.3' : '0.6 + 0.3(M2/M1)', o.r == null ? '' : '0.6 + 0.3×' + f(o.r));
      K.v('', 'ν', b.nu, '', '3/2 + 2/3(λb/eλb)²', '1.5 + 2/3×(' + f(b.lamb) + '/' + f(b.elb) + ')²');
      var ex = b.eq === '(5.7)' ? 'F/ν' : b.eq === '(5.8)' ? '{1 - 0.4(λb-pλb)/(eλb-pλb)}F/ν' : 'F/(2.17λb²)';
      return K.v('許容曲げ応力度 S規準' + b.eq, 'fb', b.fb * kk, 'N/mm2', (kk > 1 ? '1.5×' : '') + ex + ' ≦ ft', '', 'fb');
    },
    // 軸力と曲げの組合せ。N 圧縮正(kN)、M(kN·m)。S規準 (6.1)(6.2)
    combo: function (K, o) {
      var A = o.A, sb = o.sb, rr = [];
      if (o.N > 0) {
        var sc = o.N * 1000 / A;
        K.v('圧縮応力度', 'σc', sc, 'N/mm2', 'N/A', f(o.N) + '×10³/' + f(A));
        var r1 = sc / o.fc + sb / o.fb, r2 = (sb - sc) / o.ft;
        K.v('組合せ（圧縮＋曲げ）', 'σc/fc + σb/fb', r1, '', '', f(sc / o.fc) + ' + ' + f(sb / o.fb), o.key && o.key + '_1');
        if (r2 > 0) K.v('', '(σb - σc)/ft', r2, '', '', '(' + f(sb) + ' - ' + f(sc) + ')/' + f(o.ft));
        return K.check(o.label || '軸力＋曲げ', Math.max(r1, r2), 1, '', { key: o.key });
      }
      if (o.N < 0) {
        var st = -o.N * 1000 / A;
        K.v('引張応力度', 'σt', st, 'N/mm2', 'N/A', f(-o.N) + '×10³/' + f(A));
        var q1 = (st + sb) / o.ft, q2 = (sb - st) / o.fb;
        K.v('組合せ（引張＋曲げ）', '(σt + σb)/ft', q1, '', '', '(' + f(st) + ' + ' + f(sb) + ')/' + f(o.ft));
        return K.check(o.label || '軸力＋曲げ', Math.max(q1, q2), 1, '', { key: o.key });
      }
      return K.check(o.label || '曲げ', sb / o.fb, 1, '', { key: o.key });
    },
    // 端部ボルト。Q, N (kN)。n=0 なら必要本数を求めて検定
    bolt: function (K, o) {
      var b = boltQa(o.type, o.d, o.planes, o.mu04);
      if (!b) K.stop('ボルト「' + o.type + '」は未対応');
      if (!(o.d > 0)) K.stop('ボルト径が未入力');
      var qa = K.v('ボルト1本の許容せん断力（' + (o.kk > 1 ? '短期' : '長期') + '）', 'qa', b.qa * o.kk, 'kN',
        (o.kk > 1 ? '1.5×' : '') + 'fs·a·m', 'fs=' + f(b.fs) + (o.mu04 ? '×0.4/0.45' : '') + ', a=' + f(b.a) + 'mm², m=' + (o.planes || 1), 'qa');
      var R = K.v('設計せん断力（合力）', 'R', Math.sqrt(o.Q * o.Q + o.N * o.N), 'kN', '√(Q² + N²)', '√(' + f(o.Q) + '² + ' + f(o.N) + '²)');
      var n = o.n;
      if (!(n > 0)) { n = Math.max(Math.ceil(R / qa - 1e-9), 1); K.v('必要本数', 'n', n, '本', 'R/qa（切上げ）', f(R) + '/' + f(qa), 'bolt_n'); }
      var qd = K.v('ボルト1本あたり', 'Qd', R / n, 'kN', 'R/n', f(R) + '/' + n);
      return K.check('端部ボルト（' + o.type + ' M' + o.d + '×' + n + '本）', qd, qa, 'kN', { key: 'rQ' });
    }
  };

  var steel = {
    parse: parse,
    get: parse,
    names: function (kinds) {
      kinds = kinds || ['H', 'BOX', 'PIPE'];
      var a = [];
      if (kinds.indexOf('H') >= 0) a = a.concat(HLIST.map(hName));
      if (kinds.indexOf('BOX') >= 0) a = a.concat(BLIST.map(bName));
      if (kinds.indexOf('PIPE') >= 0) a = a.concat(PLIST.map(pName));
      if (kinds.indexOf('CH') >= 0) a = a.concat(CLIST.map(cName));
      if (kinds.indexOf('LC') >= 0) a = a.concat(LLIST.map(lName));
      return a;
    },
    matNames: function () { return Object.keys(MAT); },
    F: function (mat, t) { var x = MAT[mat]; if (!x) return NaN; return t > 40 ? x[1] : x[0]; },
    E: 205000, G: 79000,
    Lam: LamC, fc: fcOf, C: Cof, fbNew: fbNew, fbOld: fbOld, BOLT: BOLT, boltQa: boltQa,
    boltNames: function () { return Object.keys(BOLT); },
    calc: calc, beam: beam, weakBeam: weak
  };
  (window.CHART || (window.CHART = {})).steel = steel;
})();
