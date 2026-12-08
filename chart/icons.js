/* 検討アイコン（48x48、白の線画。背景色は画面側で付ける）
   値は <svg viewBox="0 0 48 48"> の中身。線は白、アクセントだけ黄色 #fde68a。 */
(function () {
  'use strict';
  var Y = '#fde68a';
  function g(s) {
    return '<g fill="none" stroke="#fff" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round">' + s + '</g>';
  }
  function p(d, a) { return '<path d="' + d + '"' + (a ? ' ' + a : '') + '/>'; }
  function r(x, y, w, h, a) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (a ? ' ' + a : '') + '/>'; }
  function c(x, y, rr, a) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '"' + (a ? ' ' + a : '') + '/>'; }
  function dot(x, y, rr) { return c(x, y, rr || 2.3, 'fill="#fff" stroke="none"'); }
  var F = 'fill="#fff"', FY = 'fill="' + Y + '" stroke="none"', SY = 'stroke="' + Y + '"';
  var HALF = 'fill="#fff" fill-opacity=".45" stroke="none"';
  // 矢印（x1,y1 → x2,y2、矢じりは x2,y2）
  function ar(x1, y1, x2, y2, a, h) {
    h = h || 3.6;
    var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / L, uy = dy / L, bx = x2 - ux * h, by = y2 - uy * h, nx = -uy * h * 0.85, ny = ux * h * 0.85;
    function f(v) { return Math.round(v * 10) / 10; }
    return p('M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2) +
      'M' + f(bx + nx) + ' ' + f(by + ny) + 'L' + f(x2) + ' ' + f(y2) + 'L' + f(bx - nx) + ' ' + f(by - ny), a);
  }
  function tri(x, y) { return p('M' + x + ' ' + y + 'l-3.5 5h7z', F); } // 支点（ピン）
  // H形（I形）断面の塗り
  function hsec(x1, x2, y1, y2, tf, tw) {
    var m = (x1 + x2) / 2, w = tw / 2;
    return p('M' + x1 + ' ' + y1 + 'H' + x2 + 'V' + (y1 + tf) + 'H' + (m + w) + 'V' + (y2 - tf) + 'H' + x2 + 'V' + y2 +
      'H' + x1 + 'V' + (y2 - tf) + 'H' + (m - w) + 'V' + (y1 + tf) + 'H' + x1 + 'Z', 'fill="#fff" stroke-width="1.5"');
  }

  var I = {
    /* ---- 共通 ---- */
    c_eccen: r(8, 8, 32, 32, 'rx="2"') + p('M18 27L29 19', 'stroke-width="2" stroke-dasharray="2 3.5"') +
      dot(17, 28, 3.2) + c(30, 18, 4, SY),
    c_load: p('M11 8H37') + ar(13, 8, 13, 25) + ar(24, 8, 24, 25) + ar(35, 8, 35, 25) + r(8, 30, 32, 8, 'rx="1"'),
    c_roof: p('M6 32L24 17L42 32', 'stroke-width="3.5"') + p('M11 29V41M37 29V41') +
      ar(16, 20, 16, 7, SY) + ar(32, 20, 32, 7, SY),
    c_route: p('M24 6L32 14L24 22L16 14Z') + p('M16 14H11V28M32 14H37V28') + r(6, 28, 10, 10, 'rx="1.5"') + r(32, 28, 10, 10, 'rx="1.5"'),
    c_section: p('M8 9H40V17H28V41H20V17H8Z') + c(24, 20.5, 3.2, SY) + p('M24 14V27M17.5 20.5H30.5', SY + ' stroke-width="1.8"'),
    c_spectrum: p('M8 7V40H42') + p('M10 36L16 15H24C29 15 33 30 41 33', 'stroke-width="3"'),
    c_stair: p('M7 41V34H15V27H23V20H31V13H39V7') + p('M7 41H41V7', 'stroke-width="1.8" stroke-dasharray="2 3"'),
    c_wall593: r(8, 8, 32, 32, 'stroke-width="1.8"') + p('M8 12V36M40 12V36M12 8H20M28 40H36', 'stroke-width="5"') +
      r(5, 5, 6, 6, F) + r(37, 5, 6, 6, F) + r(5, 37, 6, 6, F) + r(37, 37, 6, 6, F) + r(21, 5, 6, 6, F) + r(21, 37, 6, 6, F),

    /* ---- 基礎 ---- */
    f_consol: r(18, 8, 12, 16, F) + p('M6 20H14Q24 30 34 20H42', 'stroke-width="3"') +
      p('M6 33H42M6 40H42', 'stroke-width="2" stroke-dasharray="3 3"') + ar(10, 24, 10, 31, SY, 3) + ar(38, 24, 38, 31, SY, 3),
    f_fence: r(10, 7, 28, 27) + p('M10 16H38M10 25H38M24 7V16M17 16V25M31 16V25M24 25V34', 'stroke-width="2"') + r(7, 34, 34, 6, F),
    f_footing: r(19, 6, 10, 18) + r(8, 24, 32, 11) + p('M6 41H42', 'stroke-width="2" stroke-dasharray="3 3"'),
    f_fsbeam: r(8, 8, 6, 14) + r(34, 8, 6, 14) + r(6, 22, 10, 13, F) + r(32, 22, 10, 13, F) + r(16, 22, 16, 7) +
      ar(20, 41, 20, 32, SY, 3) + ar(28, 41, 28, 32, SY, 3),
    f_mat: r(7, 11, 34, 9, F) + p('M9 39H39', 'stroke-width="2"') + ar(12, 39, 12, 24) + ar(20, 39, 20, 24) + ar(28, 39, 28, 24) + ar(36, 39, 36, 24),
    f_pile: p('M6 15H42', 'stroke-width="2"') + p('M8 19l3-4M36 19l3-4', 'stroke-width="1.8"') +
      '<ellipse cx="24" cy="10" rx="6" ry="2.6"/>' + p('M18 10V31A6 2.6 0 0 0 30 31V10') +
      ar(24, 42, 24, 36, SY, 3) + ar(13, 32, 13, 22, SY, 3) + ar(35, 32, 35, 22, SY, 3),
    f_pilehead: r(7, 7, 34, 17) + p('M18 24V42M30 24V42') + p('M21 37V12H16M27 37V12H32', SY + ' stroke-width="2.2"'),
    f_soldier: r(10, 6, 4, 36, F) + r(34, 6, 4, 36, F) + p('M14 11H34M14 17H34M14 23H34M14 29H34', 'stroke-width="2.4"') +
      p('M6 34H42', 'stroke-width="2" stroke-dasharray="3 3"'),
    f_sws: p('M15 9H33', 'stroke-width="3.5"') + p('M24 9V36') + r(18, 15, 12, 4, F) + r(18, 21, 12, 4, F) +
      p('M7 30H41', 'stroke-width="2" stroke-dasharray="3 3"') + p('M21 36L24 42L27 36Z', F),
    rc_retwall: p('M13 6H19V33H40V40H8V33H13Z') + ar(31, 13, 22, 13, SY, 3) + ar(36, 21, 22, 21, SY, 3) + ar(41, 28, 22, 28, SY, 3),

    /* ---- RC ---- */
    rc_basewall: p('M12 16V7H29V16', 'stroke-width="2"') + r(26, 16, 5, 25, F) + p('M7 41H26') +
      p('M31 16H42', 'stroke-width="2"') + p('M34 16l3-4M39 16l3-4', 'stroke-width="1.6"') +
      ar(41, 24, 33, 24, SY, 3) + ar(42, 33, 33, 33, SY, 3),
    rc_beam: r(13, 6, 22, 36, 'rx="1"') + r(16.5, 9.5, 15, 29, 'stroke-width="1.4" stroke-opacity=".7"') +
      dot(19, 13) + dot(24, 13) + dot(29, 13) + dot(19, 35) + dot(24, 35) + dot(29, 35),
    rc_ccol: c(24, 24, 16) + c(24, 24, 12.5, 'stroke-width="1.4" stroke-opacity=".7"') +
      dot(33.5, 24) + dot(30.7, 30.7) + dot(24, 33.5) + dot(17.3, 30.7) + dot(14.5, 24) + dot(17.3, 17.3) + dot(24, 14.5) + dot(30.7, 17.3),
    rc_col: r(8, 8, 32, 32, 'rx="1"') + r(11.5, 11.5, 25, 25, 'stroke-width="1.4" stroke-opacity=".7"') +
      dot(15, 15) + dot(24, 15) + dot(33, 15) + dot(15, 24) + dot(33, 24) + dot(15, 33) + dot(24, 33) + dot(33, 33),
    rc_joint: p('M18 6H30V18H42V30H30V42H18V30H6V18H18Z') +
      p('M6 22H42M6 26H42M22 6V42M26 6V42', 'stroke-width="1.4" stroke-opacity=".75"'),
    rc_opening: r(7, 7, 34, 34) + r(18, 18, 12, 12) + p('M11 19L19 11M29 11L37 19M11 29L19 37M29 37L37 29', SY + ' stroke-width="2.6"'),
    rc_pcslab: r(6, 13, 36, 5, 'stroke-width="2"') + r(6, 19, 11, 12, 'rx="1"') + r(18.5, 19, 11, 12, 'rx="1"') + r(31, 19, 11, 12, 'rx="1"') +
      c(11.5, 25, 3, 'stroke-width="2"') + c(24, 25, 3, 'stroke-width="2"') + c(36.5, 25, 3, 'stroke-width="2"') + tri(9, 31) + tri(39, 31),
    rc_sbeam: p('M12 6H36') + ar(13, 6, 13, 15, null, 3) + ar(24, 6, 24, 15, null, 3) + ar(35, 6, 35, 15, null, 3) +
      p('M6 18H42V24H30V40H18V24H6Z') + dot(21.5, 35.5, 2) + dot(26.5, 35.5, 2),
    rc_slab: p('M6 30L18 16H42L30 30Z') + p('M6 30V35H30L42 21V16M30 30V35') +
      p('M15 26L23 18M25 26L33 18', 'stroke-width="1.4" stroke-opacity=".7"'),
    rc_stiff: r(12, 11, 24, 7, HALF) + r(12, 29, 24, 11, HALF) + p('M10 41V8M38 41V8', 'stroke-width="4"') + p('M8 10H40', 'stroke-width="4"') +
      p('M6 41H42', 'stroke-width="2"'),
    rc_ult: p('M8 40H40', 'stroke-width="2"') + p('M12 40L17 17H38L33 40', 'stroke-width="3"') + ar(14, 9, 32, 9) +
      c(20, 17, 3, FY) + c(35, 17, 3, FY) + c(12.6, 37, 3, FY) + c(33.6, 37, 3, FY),
    rc_vib: p('M7 21Q12.5 10 18 21T29 21T40 21', SY + ' stroke-width="3"') + r(6, 29, 36, 6) + tri(9, 35) + tri(39, 35),
    rc_wall: r(6, 8, 36, 33) + r(6, 8, 6, 33, F) + r(36, 8, 6, 33, F) + r(6, 8, 36, 5, F) +
      p('M12 23L22 13M12 35L34 13M18 41L36 23M30 41L36 35', 'stroke-width="2"'),
    rc_wrc: p('M8 17H30V40H8Z') + p('M8 17L18 8H40L30 17M40 8V31L30 40') + r(15, 28, 8, 12, 'stroke-width="2"'),

    /* ---- S ---- */
    s_base: p('M19 6V28M29 6V28', 'stroke-width="3"') + p('M24 6V28', 'stroke-width="1.6"') + r(9, 28, 30, 5, F) +
      p('M14 23V42M34 23V42', SY + ' stroke-width="2.6"') + r(12, 24, 4, 4, FY) + r(32, 24, 4, 4, FY) +
      p('M6 37H42', 'stroke-width="1.8" stroke-dasharray="3 3"'),
    s_beam: hsec(10, 38, 7, 41, 5, 5),
    s_bolt: r(8, 20, 32, 5) + r(8, 25, 32, 5) + r(22, 13, 4, 26, F) + r(18.5, 13, 11, 7, F) + r(18.5, 30, 11, 6, F),
    s_brace: r(7, 6, 5, 36, F) + r(7, 37, 35, 5, F) + p('M12 37V21L28 37Z') + p('M17 32L39 9', 'stroke-width="4.5"') +
      dot(16.5, 31.5, 1.6) + dot(20, 28, 1.6),
    s_bracemem: r(8, 8, 32, 32, 'stroke-width="3.5"') + p('M8 8L40 40M40 8L8 40') +
      p('M8 15V8H15ZM33 8H40V15ZM8 33V40H15ZM40 33V40H33Z', F),
    s_col: p('M13 9H35A4 4 0 0 1 39 13V35A4 4 0 0 1 35 39H13A4 4 0 0 1 9 35V13A4 4 0 0 1 13 9ZM15 15V33H33V15Z',
      'fill="#fff" fill-rule="evenodd" stroke="none"'),
    s_hdiaph: p('M6 34L16 14H42L32 34Z') + p('M6 34L42 14M16 14L32 34', 'stroke-width="2.2"'),
    s_joint: p('M6 14H21M27 14H42M6 34H21M27 34H42', 'stroke-width="3.5"') + p('M6 24H21M27 24H42', 'stroke-width="1.4" stroke-opacity=".6"') +
      r(14, 18, 20, 12, 'stroke-width="2"') + dot(18, 21.5, 1.8) + dot(18, 26.5, 1.8) + dot(30, 21.5, 1.8) + dot(30, 26.5, 1.8),
    s_lateral: p('M6 24H42', 'stroke-width="4"') + p('M14 12V36M24 12V36M34 12V36', 'stroke-width="2.4"') +
      p('M6 24Q10 18 14 24T24 24T34 24T42 24', SY + ' stroke-width="2" stroke-dasharray="2 2.5"'),
    s_panel: r(18, 18, 12, 12, FY) + p('M18 6V42M30 6V42', 'stroke-width="3"') + p('M6 18H18M30 18H42M6 30H18M30 30H42', 'stroke-width="3"') +
      p('M18 30L30 18', 'stroke-width="2"'),
    s_post: p('M6 9H42M6 39H42', 'stroke-width="3"') + p('M8 9V39M40 9V39', 'stroke-width="1.6"') + p('M26 9V39', 'stroke-width="4.5"') +
      ar(10, 18, 21, 18, SY) + ar(10, 30, 21, 30, SY),
    s_purlin: p('M32 13V9H16V39H32V35', 'stroke-width="4"') + p('M38 6V42', 'stroke-width="1.8" stroke-dasharray="3 3"'),
    s_ratio: r(19, 6, 10, 36, F) + p('M6 24H19M29 24H42', 'stroke-width="4"') + c(13, 24, 3.6, FY) + c(35, 24, 3.6, FY),
    s_sbeam: p('M12 6H36') + ar(13, 6, 13, 15, null, 3) + ar(24, 6, 24, 15, null, 3) + ar(35, 6, 35, 15, null, 3) +
      p('M6 18H42M6 23H42', 'stroke-width="2"') + p('M10 18V23M18 18V23M30 18V23M38 18V23', 'stroke-width="1.4"') + hsec(16, 32, 23, 40, 3.5, 3.5),
    s_srccol:r(12, 22, 24, 20) + p('M20 6V22M28 6V22', 'stroke-width="3"') + p('M24 6V22', 'stroke-width="1.6"') +
      p('M20 22V37M28 22V37', 'stroke-width="2" stroke-dasharray="2 2.5"') + p('M20 27H16M20 32H16M28 27H32M28 32H32', SY + ' stroke-width="2"'),
    s_stiffen: r(6, 9, 36, 7, HALF) + r(6, 9, 36, 7, 'stroke-width="2"') + hsec(16, 32, 16, 40, 3.5, 3.5) +
      p('M6 20H42', SY + ' stroke-width="2" stroke-dasharray="3 3"'),
    c_rail: p('M6 12H42', 'stroke-width="3.5"') + p('M10 12V40M24 12V40M38 12V40') + p('M5 40H43') + ar(16, 5, 16, 11, SY) + ar(30, 5, 30, 11, SY),
    c_equip: r(12, 12, 24, 22, 'rx="2"') + p('M6 38H42') + p('M16 34V42M32 34V42', 'stroke-width="3"') + ar(4, 20, 11, 20, SY) + dot(24, 22, 2.6),
    w_overhang: r(4, 18, 40, 6, F) + p('M26 24L22 31H30Z') + p('M6 24L3 31H9Z') + ar(40, 8, 40, 16, SY) + p('M26 31Q36 32 43 37', 'stroke-width="1.8" stroke-dasharray="2.5 2.5"'),
    s_overhang: r(5, 18, 38, 5, F) + r(17, 23, 7, 14, 'stroke-width="2"') + p('M36 23V30', SY) + ar(36, 8, 36, 16, SY) + p('M5 30L10 26', 'stroke-width="2"') +
      p('M24 30Q34 31 42 36', 'stroke-width="1.8" stroke-dasharray="2.5 2.5"'),
    s_stud: r(6, 10, 36, 20, 'stroke-width="1.8" stroke-dasharray="3 3"') + r(6, 30, 36, 5, F) + p('M24 35V42', 'stroke-width="3"') +
      p('M14 30V20M24 30V20M34 30V20', 'stroke-width="3"') + p('M11 19H17M21 19H27M31 19H37', 'stroke-width="3.2"'),
    s_windbeam: r(6, 18, 6, 6, F) + r(36, 18, 6, 6, F) + p('M12 21H36', 'stroke-width="4"') +
      p('M17 41Q14 37.5 17 34T17 27M24 41Q21 37.5 24 34T24 27M31 41Q28 37.5 31 34T31 27', SY) +
      p('M14 30L17 26.5L20 30M21 30L24 26.5L27 30M28 30L31 26.5L34 30', SY),

    /* ---- 木造 ---- */
    w_beam: p('M10 8H38') + ar(12, 8, 12, 19) + ar(24, 8, 24, 19) + ar(36, 8, 36, 19) + r(6, 22, 36, 9, 'rx="1.5"') +
      p('M10 26.5Q16 24 22 26.5T34 26.5', 'stroke-width="1.4" stroke-opacity=".75"') + tri(10, 31) + tri(38, 31),
    w_brace: r(6, 12, 14, 24, HALF) + r(6, 12, 14, 24) + ar(22, 24, 28, 24, SY, 3) + r(30, 12, 12, 24) + p('M30 36L42 12', 'stroke-width="3.2"'),
    w_connector: r(8, 6, 10, 36) + r(18, 15, 24, 11) + r(14, 17, 10, 7, FY) + dot(30, 20.5, 1.8) + dot(36, 20.5, 1.8),
    w_diaph: p('M6 34L16 14H42L32 34Z') + p('M11 24H37M29 14L19 34', 'stroke-width="2"') +
      dot(12, 30, 1.3) + dot(20, 30, 1.3) + dot(28, 30, 1.3) + dot(20, 18, 1.3) + dot(28, 18, 1.3) + dot(36, 18, 1.3),
    w_joint: r(6, 26, 36, 10, 'rx="1"') + p('M17.2 7.2L33.2 31.2L24.8 36.8L8.8 12.8Z', HALF) + p('M17.2 7.2L33.2 31.2L24.8 36.8L8.8 12.8Z') +
      c(26.3, 30.6, 2.6, SY),
    w_layered: r(6, 14, 36, 9, 'rx="1"') + r(6, 23, 36, 9, 'rx="1"') + p('M14 11V35M24 11V35M34 11V35', SY + ' stroke-width="2.4"') +
      tri(9, 32) + tri(39, 32),
    w_member: r(18, 15, 12, 18, 'rx="1.5"') + p('M24 17Q22 20.5 24 24T24 31', 'stroke-width="1.4" stroke-opacity=".75"') +
      ar(24, 6, 24, 12, null, 3) + ar(24, 42, 24, 36, null, 3),
    w_rot: r(8, 6, 9, 36, 'rx="1"') + r(17, 12, 25, 9, 'rx="1"') + p('M28.3 25.1A12 12 0 0 1 19.1 32.8', SY + ' stroke-width="2.6"') +
      p('M23.5 35L19.1 32.8L22.5 29.2', SY + ' stroke-width="2.6"'),
    w_wall2025: p('M28 7L38 15.3', SY + ' stroke-width="3"') + p('M7 23L24 9L41 23', 'stroke-width="3.5"') + r(10, 23, 28, 17) +
      p('M24 23V40M10 40L24 23M24 40L38 23', 'stroke-width="2"'),
    w_wallqty: r(8, 8, 32, 32, 'stroke-width="1.8"') + p('M16 8V40M32 8V40M8 16H40M8 32H40', SY + ' stroke-width="1.6" stroke-dasharray="2 2.5"') +
      p('M8 11V22M26 40H37M40 26V37M11 8H22', 'stroke-width="5"')
  };
  for (var k in I) if (Object.prototype.hasOwnProperty.call(I, k)) I[k] = g(I[k]);
  window.CHART_ICONS = I;
})();
