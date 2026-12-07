/* 計算エンジンの組み立て（ブラウザと build/verify.js の両方から使う） */
(function (root) {
  'use strict';

  var CONFIG = {
    licenseKey: 'gpl-v3',
    evaluateNullToZero: true,
    leapYear1900: true,
    nullDate: { year: 1899, month: 12, day: 30 },
    ignoreWhiteSpace: 'any',
    precisionRounding: 14,
    useColumnIndex: true,
    useStats: false
  };

  // ---- Excel と同じ手順の近似一致検索（VLOOKUP / HLOOKUP の検索方法 省略・TRUE のとき） ----
  // Excel は表が昇順でなくても、空白を含んでいても二分探索の手順どおりに答えを返す。
  // その結果まで一致させるため、取込時に近似一致の VLOOKUP / HLOOKUP を下の関数へ置き換えている。
  var registered = false;
  var version = 0;   // 再計算のたびに増やす（検索表の使い回しを無効にするため）
  function scalar(v) {
    if (v !== null && typeof v === 'object' && 'val' in v) return v.val;   // 日付・％などの書式付き数値
    return v;
  }
  function rank(v) { return typeof v === 'number' ? 1 : typeof v === 'string' ? 2 : typeof v === 'boolean' ? 3 : 0; }
  function cmp(a, b) {
    if (typeof a === 'string') { a = a.toUpperCase(); b = b.toUpperCase(); }
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function approxIndex(keys, key) {
    var t = rank(key);
    if (!t) return -1;
    var lo = 0, hi = keys.length - 1, best = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1, m = mid;
      while (m <= hi && rank(keys[m]) !== t) m++;
      if (m > hi) { hi = mid - 1; continue; }
      var c = cmp(keys[m], key);
      if (c === 0) {
        // 一致する値に当たったら、そこから続く同じ値の最後を返す（Excel と同じ）
        while (m + 1 < keys.length && rank(keys[m + 1]) === t && cmp(keys[m + 1], key) === 0) m++;
        return m;
      }
      if (c < 0) { best = m; lo = m + 1; } else hi = mid - 1;
    }
    return best;
  }
  function register(H) {
    if (registered) return;
    registered = true;
    var T = H.FunctionArgumentType;
    var na = function () { return new H.CellError(H.ErrorType.NA); };
    // 検索する表（範囲）の見出し列・行を読む。同じ表を何千もの式が引くので、再計算 1 回の間は使い回す。
    function table(plugin, range, vertical) {
      var rg = range.range, dg = plugin.dependencyGraph;
      if (!rg || !isFinite(rg.end.row) || !isFinite(rg.end.col)) {
        var d = range.data;
        return {
          keys: (vertical ? d.map(function (row) { return row[0]; }) : (d[0] || [])).map(scalar),
          rows: d.length, cols: d.length ? d[0].length : 0,
          at: function (i, j) { return d[i][j]; }
        };
      }
      var sheet = rg.start.sheet, r0 = rg.start.row, c0 = rg.start.col;
      var rows = rg.end.row - r0 + 1, cols = rg.end.col - c0 + 1;
      var id = sheet + ':' + r0 + ':' + c0 + ':' + rows + ':' + cols + (vertical ? 'v' : 'h');
      var store = dg.__lookupCache || (dg.__lookupCache = {});
      var t = store[id];
      if (!t || t.ver !== version) {
        var keys = new Array(vertical ? rows : cols);
        for (var i = 0; i < keys.length; i++) {
          keys[i] = scalar(dg.getScalarValue(vertical ? { sheet: sheet, row: r0 + i, col: c0 } : { sheet: sheet, row: r0, col: c0 + i }));
        }
        t = store[id] = { ver: version, keys: keys, rows: rows, cols: cols,
          at: function (i, j) { return dg.getScalarValue({ sheet: sheet, row: r0 + i, col: c0 + j }); } };
      }
      return t;
    }
    class LookupA extends H.FunctionPlugin {
      vlookupa(ast, state) {
        var self = this;
        return this.runFunction(ast.args, state, this.metadata('VLOOKUPA'), function (key, range, index) {
          var t = table(self, range, true), col = Math.trunc(index) - 1;
          if (col < 0 || !t.rows || col >= t.cols) return new H.CellError(H.ErrorType.REF);
          var i = approxIndex(t.keys, scalar(key));
          return i < 0 ? na() : t.at(i, col);
        });
      }
      hlookupa(ast, state) {
        var self = this;
        return this.runFunction(ast.args, state, this.metadata('HLOOKUPA'), function (key, range, index) {
          var t = table(self, range, false), row = Math.trunc(index) - 1;
          if (row < 0 || row >= t.rows) return new H.CellError(H.ErrorType.REF);
          var i = approxIndex(t.keys, scalar(key));
          return i < 0 ? na() : t.at(row, i);
        });
      }
      // LOOKUP(検査値, 検査範囲 [, 対応範囲])
      lookup(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('LOOKUP'), function (key, range, result) {
          var d = range.data, flat, res;
          if (!d.length) return na();
          var byCol = d.length >= d[0].length;          // 縦長なら先頭列、横長なら先頭行を検索
          if (result === undefined) {
            flat = byCol ? d.map(function (row) { return row[0]; }) : d[0];
            res = byCol ? d.map(function (row) { return row[row.length - 1]; }) : d[d.length - 1];
          } else {
            flat = d.length === 1 ? d[0] : d.map(function (row) { return row[0]; });
            var rd = result.data;
            res = rd.length === 1 ? rd[0] : rd.map(function (row) { return row[0]; });
          }
          var i = approxIndex(flat.map(scalar), scalar(key));
          return i < 0 || i >= res.length ? na() : res[i];
        });
      }
      type(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('TYPE'), function (v) {
          v = scalar(v);
          if (v instanceof H.CellError) return 16;
          return typeof v === 'string' ? 2 : typeof v === 'boolean' ? 4 : 1;
        });
      }
    }
    var params = [{ argumentType: T.NOERROR }, { argumentType: T.RANGE }, { argumentType: T.NUMBER }];
    LookupA.implementedFunctions = {
      VLOOKUPA: { method: 'vlookupa', parameters: params },
      HLOOKUPA: { method: 'hlookupa', parameters: params },
      LOOKUP: { method: 'lookup', parameters: [{ argumentType: T.NOERROR }, { argumentType: T.RANGE }, { argumentType: T.RANGE, optionalArg: true }] },
      TYPE: { method: 'type', parameters: [{ argumentType: T.SCALAR }] }
    };
    H.HyperFormula.registerFunctionPlugin(LookupA, { enGB: { VLOOKUPA: 'VLOOKUPA', HLOOKUPA: 'HLOOKUPA', LOOKUP: 'LOOKUP', TYPE: 'TYPE' } });
  }

  // セルの生値 → HyperFormula に渡す内容
  function raw(cell) {
    var v = cell[2];
    if (cell[4] === 1) return '=' + v;
    // 固定値のうちエラー（#REF! など）は、エラーとして計算に流す
    if (cell[4] === 2 && typeof v === 'string' && /^#(REF!|VALUE!|DIV\/0!|N\/A|NAME\?|NUM!)$/.test(v)) return '=' + v;
    if (typeof v === 'string') return v === '' ? null : "'" + v;
    return v;
  }

  // 入力欄に打ち込まれた文字列 → HyperFormula に渡す内容（数値に読めれば数値、それ以外は文字列）
  function parseInput(text) {
    if (text == null) return null;
    var s = String(text).trim();
    if (s === '') return null;
    var z = s.replace(/[０-９．－，]/g, function (ch) {
      return { '．': '.', '－': '-', '，': ',' }[ch] || String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    });
    if (/^[+-]?(\d{1,3}(,\d{3})+|\d+)?(\.\d*)?([eE][+-]?\d+)?$/.test(z) && /\d/.test(z)) return Number(z.replace(/,/g, ''));
    if (/^[+-]?\d+(\.\d+)?%$/.test(z)) return Number(z.slice(0, -1)) / 100;
    if (/^(true|false)$/i.test(z)) return z.toLowerCase() === 'true';
    return "'" + String(text);
  }

  function build(H, wb) {
    register(H);
    var HF = H.HyperFormula;
    var data = {};
    wb.sheets.forEach(function (sh) {
      var rows = new Array(sh.nr);
      for (var r = 0; r < sh.nr; r++) rows[r] = [];
      sh.cells.forEach(function (c) {
        var v = raw(c);
        if (v !== null && v !== undefined) rows[c[0] - 1][c[1] - 1] = v;
      });
      for (r = 0; r < sh.nr; r++) {
        var row = rows[r];
        for (var i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = null;
      }
      data[sh.name] = rows;
    });
    // Excel の TRUE / FALSE 定数
    version++;
    var hf = HF.buildFromSheets(data, CONFIG, [
      { name: 'TRUE', expression: '=TRUE()' },
      { name: 'FALSE', expression: '=FALSE()' }
    ]);
    ['setCellContents', 'batch', 'setSheetContent', 'undo', 'redo'].forEach(function (m) {
      var orig = hf[m];
      hf[m] = function () { version++; return orig.apply(hf, arguments); };
    });
    var ids = {};
    wb.sheets.forEach(function (sh) { ids[sh.name] = hf.getSheetId(sh.name); });
    return { hf: hf, ids: ids };
  }

  var api = { CONFIG: CONFIG, build: build, raw: raw, parseInput: parseInput };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== 'undefined' ? window : this);
