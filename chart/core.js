/* 構造チャート 共通部（部品の登録・入力フォーム・計算過程・判定・エクセル照合）
 *
 * 部品（chart/m_*.js）は CHART.register({...}) で登録する。
 *   id      : 'rc_beam' など（URL #/c/<id>）
 *   group   : 'RC' | 'S' | '基礎' | '共通'
 *   no      : 並び順の番号（チャート8の章番号 '3-3' など）
 *   title   : '大梁の設計'
 *   ref     : 準拠規準の短い説明（画面と印刷に出す）
 *   inputs  : [{h:'見出し'} | {key,label,sym?,unit?,def,type?:'num'|'sel'|'text'|'sec'|'bar', options?, cols?, note?, show?:fn(v)}]
 *             cols:['左端','中央','右端'] を付けると列ごとの入力（値は配列）
 *             type:'sec' は鋼材断面（kinds:['H','BOX','PIPE',...] で絞り込み、手入力も可）
 *   calc    : function (v, K) { ... }   v=入力値, K=計算記録（下の Calc）
 *   excel   : [{id:'w37ab205e', label:'鉄骨小梁の設計.xls', sheet:'シート名',
 *               set:function(v){ return {'C5':値, ...}; },          // チャートの入力 → エクセルの入力セル
 *               get:[{key:'M', cell:'F20', label:'..', unit:'..', scale?:1}], // 照合する結果
 *               note:'既知の違い' }]
 *
 * 未対応の入力は K.stop('理由') で止める（黙って値を出さない）。
 */
(function () {
  'use strict';
  var CHART = window.CHART = { modules: [], byId: {}, excelLinks: {} };

  CHART.register = function (m) {
    if (CHART.byId[m.id]) throw new Error('部品 id の重複: ' + m.id);
    CHART.modules.push(m); CHART.byId[m.id] = m;
    (m.excel || []).forEach(function (x) { (CHART.excelLinks[x.id] = CHART.excelLinks[x.id] || []).push(m.id); });
  };

  // ------------------------------------------------------------ 計算記録
  function StopError(msg) { this.message = msg; this.stop = true; }
  StopError.prototype = Object.create(Error.prototype);
  CHART.StopError = StopError;

  function Calc() { this.rows = []; this.checks = []; this.outs = {}; this.warns = []; }
  Calc.prototype = {
    h: function (t) { this.rows.push({ t: 'h', text: t }); },
    // 値の記録。expr は式（記号）、sub は数値を代入した式。戻り値は value。
    v: function (label, sym, value, unit, expr, sub, key) {
      if (typeof value !== 'number' || !isFinite(value)) throw new StopError(label + ' が計算できません');
      this.rows.push({ t: 'v', label: label, sym: sym || '', value: value, unit: unit || '', expr: expr || '', sub: sub || '' });
      if (key) this.outs[key] = { label: label, value: value, unit: unit || '' };
      return value;
    },
    txt: function (label, text) { this.rows.push({ t: 'x', label: label, text: text }); },
    note: function (text) { this.rows.push({ t: 'n', text: text }); },
    fig: function (svg) { this.rows.push({ t: 'g', svg: svg }); },
    warn: function (text) { this.warns.push(text); this.rows.push({ t: 'w', text: text }); },
    out: function (key, label, value, unit) { this.outs[key] = { label: label, value: value, unit: unit || '' }; return value; },
    // 検定：demand ≦ cap で OK。ratio = demand / cap
    check: function (label, demand, cap, unit, opt) {
      opt = opt || {};
      var ratio = cap > 0 ? Math.abs(demand) / cap : Infinity;
      var lim = opt.lim || 1.0;
      var c = { label: label, demand: demand, cap: cap, unit: unit || '', ratio: ratio, ok: ratio <= lim + 1e-9, lim: lim, key: opt.key, sym: opt.sym || '' };
      this.checks.push(c); this.rows.push({ t: 'c', c: c });
      if (opt.key) this.outs[opt.key] = { label: label + ' 検定比', value: ratio, unit: '' };
      return ratio;
    },
    // 判定だけ（比で表せない規定：幅厚比、最小鉄筋比など）
    judge: function (label, ok, text, key) {
      var c = { label: label, ok: !!ok, text: text || '', ratio: null };
      this.checks.push(c); this.rows.push({ t: 'c', c: c });
      if (key) this.outs[key] = { label: label, value: ok ? 1 : 0, unit: '' };
      return ok;
    },
    stop: function (msg) { throw new StopError(msg); }
  };
  CHART.Calc = Calc;

  // ------------------------------------------------------------ 数値の整形
  function sig(v, n) {
    if (v === 0) return '0';
    var a = Math.abs(v);
    var d = a >= 1e5 ? 0 : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 2 : a >= 1 ? 2 : a >= 0.01 ? 3 : 4;
    if (n != null) d = n;
    var s = v.toFixed(d);
    if (a >= 1e7 || (a < 1e-4 && a > 0)) s = v.toExponential(3);
    return s;
  }
  CHART.fmt = function (v, d) { return typeof v === 'number' ? sig(v, d) : String(v); };
  CHART.r = function (v, d) { var p = Math.pow(10, d || 0); return Math.round(v * p) / p; };
  // 代入式を書くための短い数値
  CHART.f = function (v) { return sig(v); };

  // ------------------------------------------------------------ 画面
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  CHART.GROUPS = ['RC', 'S', '基礎', '木造', '共通'];
  CHART.GROUP_NAME = { RC: 'RC', S: '鉄骨', '基礎': '基礎・杭', '木造': '木造', '共通': '荷重・共通' };
  CHART.GROUP_COLOR = { RC: '#2f45d0', S: '#9b30d9', '基礎': '#0f8a4a', '木造': '#f08c00', '共通': '#0f766e' };
  // アイコンの見た目：'kao'＝顔が上（既定）／'peek'＝けんとうくんが顔を出す／'soft'＝丸く・ほっぺ／'logo'＝ロゴと同じ作り／'logo2'＝ロゴの色で統一＋分類色の点／'sheet'＝方眼紙／'ring'＝丸／'stripe'＝左帯／'fill'＝色塗り（旧）
  CHART.ICON_STYLE = 'kao';
  function mix(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), r = '#';
    [16, 8, 0].forEach(function (k) { var v = Math.round(((x >> k) & 255) * (1 - t) + ((y >> k) & 255) * t); r += (v < 16 ? '0' : '') + v.toString(16); });
    return r;
  }
  CHART.icon = function (m, px, style) {
    style = style || CHART.ICON_STYLE;
    var I = window.CHART_ICONS || {}, body = I[m.id], col = CHART.GROUP_COLOR[m.group] || '#555';
    if (!body) body = '<text x="24" y="31" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">' + esc(String(m.title).charAt(0)) + '</text>';
    var sz = 'width:' + px + 'px;height:' + px + 'px';
    if (style === 'kao' || style === 'peek' || style === 'soft') {
      // かわいい版：ロゴのキャラ（けんとうくん）の顔を入れる
      var big = px >= 32, gd = 'kgc' + style;
      var c1 = style === 'soft' ? '#2dd4bf' : '#14b8a6', c2 = style === 'soft' ? '#0e7490' : '#0f5f73';
      var b2 = body, ex = '', pk = '#fda4af';
      var cdot = '<circle cx="41" cy="7" r="4" fill="' + col + '" stroke="#fff" stroke-width="1.5"/>';
      var kfill = style === 'kao' ? col : 'url(#' + gd + ')';  // kao は最初のアイコンと同じ分類色の塗り
      if (style === 'kao') {
        b2 = '<g transform="translate(24 31.5) scale(.62) translate(-24 -24)">' + body + '</g>';
        ex = '<circle cx="17.5" cy="9.5" r="2.7" fill="#fff"/><circle cx="30.5" cy="9.5" r="2.7" fill="#fff"/>' +
          (big ? '<path d="M21 12q3 2.8 6 0" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="11.5" cy="12.8" r="2.6" fill="' + pk + '" opacity=".85"/><circle cx="36.5" cy="12.8" r="2.6" fill="' + pk + '" opacity=".85"/>' : '');
      } else if (style === 'peek') {
        b2 = '<g transform="translate(19 19) scale(.64) translate(-24 -24)">' + body + '</g>';
        ex = big ? '<g transform="translate(24 25) scale(.66) translate(-14 -18)"><path d="M14 52V22a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v30h-8V30H22v22z" fill="#fff"/>' +
          '<circle cx="26" cy="24" r="2.6" fill="#0f5f73"/><circle cx="38" cy="24" r="2.6" fill="#0f5f73"/><path d="M29 26.8q3 2.6 6 0" stroke="#0f5f73" stroke-width="2" stroke-linecap="round"/>' +
          '<circle cx="21.5" cy="26.8" r="2" fill="' + pk + '"/><circle cx="42.5" cy="26.8" r="2" fill="' + pk + '"/></g>' + cdot : cdot;
      } else {
        b2 = '<g transform="translate(24 24.5) scale(.84) translate(-24 -24)">' + body.replace(/stroke-width="2.75"/g, 'stroke-width="3.4"') + '</g>';
        ex = (big ? '<circle cx="8.5" cy="39.5" r="2.6" fill="' + pk + '" opacity=".75"/><circle cx="39.5" cy="39.5" r="2.6" fill="' + pk + '" opacity=".75"/>' : '') + cdot;
      }
      return '<span class="ch-ico ch-ico-logo ch-ico-' + style + '" style="' + sz + '"><svg viewBox="0 0 48 48" width="100%" height="100%" fill="none"><defs><linearGradient id="' + gd + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
        '<rect width="48" height="48" rx="' + (style === 'soft' ? 15 : 12) + '" fill="' + kfill + '"/>' + b2 + ex + '</svg></span>';
    }
    if (style === 'logo' || style === 'logo2') {
      // ロゴと同じ作り：角の丸い四角に斜めのグラデーション、白い線、黄色の差し色
      var c1 = style === 'logo' ? mix(col, '#ffffff', .28) : '#14b8a6', c2 = style === 'logo' ? mix(col, '#000000', .3) : '#0f5f73', gid = 'kg' + c1.slice(1) + c2.slice(1);
      var dot = style === 'logo2' ? '<circle cx="40" cy="8" r="5" fill="' + col + '" stroke="#fff" stroke-width="1.6"/>' : '';
      var inner = style === 'logo2' ? '<g transform="translate(24 25) scale(.86) translate(-24 -24)">' + body + '</g>' : body;
      return '<span class="ch-ico ch-ico-logo" style="' + sz + '"><svg viewBox="0 0 48 48" width="100%" height="100%" fill="none"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
        '<rect width="48" height="48" rx="10.5" fill="url(#' + gid + ')"/><path d="M7 41.5H41" stroke="#fff" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>' + inner + dot + '</svg></span>';
    }
    if (style === 'fill') return '<span class="ch-ico" style="background:' + col + ';' + sz + '"><svg viewBox="0 0 48 48" width="100%" height="100%" fill="none">' + body + '</svg></span>';
    body = body.replace(/#fff(?=[^0-9a-f])/gi, col).replace(/#fde68a/g, m.group === '木造' ? '#7c2d12' : '#e8890c');
    var bg = '', fg = body, small = px < 32;
    if (style === 'sheet') {
      if (!small) { bg = '<g stroke="' + col + '" stroke-opacity=".13" stroke-width=".8">'; for (var i = 6; i < 48; i += 6) bg += '<path d="M' + i + ' 0V48M0 ' + i + 'H48"/>'; bg += '</g>'; }
      bg += '<path d="M38 0H48V10Z" fill="' + col + '"/>';
    } else if (style === 'ring') {
      fg = '<g transform="translate(24 24) scale(.74) translate(-24 -24)">' + body + '</g>';
    } else if (style === 'stripe') {
      bg = '<rect x="0" y="0" width="' + (small ? 6 : 5) + '" height="48" fill="' + col + '"/>';
      fg = '<g transform="translate(26.5 24) scale(.86) translate(-24 -24)">' + body + '</g>';
    }
    return '<span class="ch-ico ch-ico-' + style + '" style="--gc:' + col + ';' + sz + '"><svg viewBox="0 0 48 48" width="100%" height="100%" fill="none">' + bg + fg + '</svg></span>';
  };


  function defaults(m) {
    var v = {};
    m.inputs.forEach(function (p) { if (p.key) v[p.key] = Array.isArray(p.def) ? p.def.slice() : p.def; });
    return v;
  }
  function merged(m, st) {
    var v = defaults(m);
    if (st) Object.keys(v).forEach(function (k) { if (st[k] !== undefined) v[k] = st[k]; });
    return v;
  }
  function current(m) { return merged(m, load('chart.in.' + m.id, null)); }
  // 複数データ：chart.recs.<id> = { i: 表示中, list: [{ v: 入力, meta: {no,title,name} }] }
  // 初回は、それまでの入力と「保存データ」を 1 件ずつ取り込む
  function loadRecs(m) {
    var r = load('chart.recs.' + m.id, null);
    if (!r || !r.list || !r.list.length) {
      r = { i: 0, list: [{ v: current(m), meta: load('chart.meta.' + m.id, {}) }] };
      var sv = load('chart.saves.' + m.id, {}), meta0 = r.list[0].meta || {};
      Object.keys(sv).forEach(function (n) { r.list.push({ v: sv[n], meta: { no: meta0.no, title: meta0.title, name: n } }); });
      save('chart.recs.' + m.id, r);
    }
    if (!(r.i >= 0 && r.i < r.list.length)) r.i = 0;
    r.list.forEach(function (x) { x.v = merged(m, x.v); x.meta = x.meta || {}; });
    return r;
  }
  CHART.defaults = defaults;

  function num(s) {
    if (typeof s === 'number') return s;
    var z = String(s).replace(/[０-９．－＋]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); }).replace(/,/g, '').trim();
    if (z === '') return NaN;
    return Number(z);
  }
  // 入力値の型をそろえる（num 型は数値に）
  function typed(m, raw) {
    var v = {};
    m.inputs.forEach(function (p) {
      if (!p.key) return;
      var x = raw[p.key];
      var isNum = !p.type || p.type === 'num';
      if (p.cols) v[p.key] = (x || []).map(function (y) { return isNum ? (y === '' || y == null ? 0 : num(y)) : y; });
      else v[p.key] = isNum ? (x === '' || x == null ? 0 : num(x)) : x;
    });
    return v;
  }
  CHART.run = function (m, raw) {
    var K = new Calc(), v = typed(m, raw);
    try {
      m.inputs.forEach(function (p) {
        if (!p.key || (p.type && p.type !== 'num')) return;
        if (p.show && !p.show(v)) return;
        var arr = p.cols ? v[p.key] : [v[p.key]];
        arr.forEach(function (x) { if (!isFinite(x)) throw new StopError('「' + p.label + '」に数値でない値があります'); });
      });
      m.calc(v, K);
      K.error = null;
    } catch (e) {
      K.error = e.stop ? e.message : ('計算中にエラー: ' + e.message);
      if (!e.stop && window.console) console.error(e);
    }
    K.figs = [];
    if (m.figure && CHART.fig) { try { K.figs = (m.figure(v, K) || []).filter(Boolean); } catch (e2) { if (window.console) console.error(e2); } }
    return K;
  };

  var CUR = { m: null, v: null };

  function inputHtml(m, v) {
    var h = '<div class="ch-box"><table class="ch-in">';
    var cols = null, nc = 1;
    m.inputs.forEach(function (p) { if (p.cols) nc = Math.max(nc, p.cols.length); });
    m.inputs.forEach(function (p, i) {
      if (p.h) { if (p.show && !p.show(typed(m, v))) return; cols = null; h += '</table></div><div class="ch-box"><h3>' + esc(p.h) + '</h3><table class="ch-in">'; return; }
      if (p.show && !p.show(typed(m, v))) return;
      if (p.cols && (!cols || cols.join() !== p.cols.join())) {
        cols = p.cols;
        h += '<tr class="ch-colh"><td></td>' + cols.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '<td colspan="' + (nc - cols.length + 1) + '"></td></tr>';
      } else if (!p.cols) cols = null;
      var lab = esc(p.label) + (p.sym ? ' <i>' + esc(p.sym) + '</i>' : '') + (CHART.inputTip ? CHART.inputTip(m, p) : '');
      h += '<tr' + (p.note ? ' title="' + esc(p.note) + '"' : '') + '><td class="ch-lab">' + lab + '</td>';
      var vals = p.cols ? v[p.key] : [v[p.key]];
      var span = p.cols ? 1 : nc;
      vals.forEach(function (x, j) { h += '<td' + (span > 1 ? ' colspan="' + span + '"' : '') + '>' + ctl(p, x, j) + '</td>'; });
      if (p.cols && p.cols.length < nc) h += '<td colspan="' + (nc - p.cols.length) + '"></td>';
      h += '<td class="ch-unit">' + esc(p.unit || '') + '</td></tr>';
    });
    return (h + '</table></div>').replace(/<div class="ch-box"><table class="ch-in"><\/table><\/div>/g, '');
  }
  function ctl(p, x, j) {
    var name = ' data-k="' + p.key + '" data-j="' + (p.cols ? j : -1) + '"';
    if (p.type === 'sel') {
      var opts = typeof p.options === 'function' ? p.options() : p.options;
      return '<select' + name + '>' + opts.map(function (o) {
        var val = typeof o === 'object' ? o.v : o, lab = typeof o === 'object' ? o.l : o;
        return '<option value="' + esc(val) + '"' + (String(val) === String(x) ? ' selected' : '') + '>' + esc(lab) + '</option>';
      }).join('') + '</select>';
    }
    if (p.type === 'sec' || p.type === 'bar') {
      var lid = 'dl_' + p.key;
      return '<input class="ch-wide" list="' + lid + '"' + name + ' value="' + esc(x == null ? '' : x) + '" autocomplete="off">' + datalist(p, lid);
    }
    if (p.type === 'wave') { var w = x && x.data ? x : null; return '<label class="ch-file"><input type="file" accept=".csv,.txt,.dat"' + name + '>ファイルを選ぶ</label> <span class="ch-fname">' + (w ? esc(w.name) + '（' + w.data.split(/\r?\n/).length + ' 行）' : '未選択') + '</span>'; }
    if (p.type === 'text') { var tl = String(x == null ? '' : x).split(/\s*;\s*/); return '<textarea class="ch-wide ch-ta" rows="' + Math.min(8, Math.max(2, tl.length)) + '"' + name + '>' + esc(tl.join('\n')) + '</textarea>'; }
    return '<input inputmode="decimal"' + name + ' value="' + esc(x == null ? '' : x) + '">';
  }
  function datalist(p, lid) {
    var names = [];
    if (p.type === 'sec' && CHART.steel) names = CHART.steel.names(p.kinds);
    if (p.type === 'bar' && CHART.rc) names = CHART.rc.barNames();
    return '<datalist id="' + lid + '">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
  }

  function rowsHtml(K) {
    var h = '<table class="ch-calc">';
    K.rows.forEach(function (r) {
      if (r.t === 'h') h += '<tr class="ch-h"><th colspan="4">' + esc(r.text) + '</th></tr>';
      else if (r.t === 'v') h += '<tr><td class="ch-lab">' + esc(r.label) + '</td><td class="ch-sym">' + esc(r.sym) + '</td>' +
        '<td class="ch-expr">' + (r.expr ? esc(r.expr) : '') + (r.sub ? '<div class="ch-sub">= ' + esc(r.sub) + '</div>' : '') + '</td>' +
        '<td class="ch-val">' + esc(CHART.fmt(r.value)) + ' <span>' + esc(r.unit) + '</span></td></tr>';
      else if (r.t === 'x') h += '<tr><td class="ch-lab">' + esc(r.label) + '</td><td colspan="3">' + esc(r.text) + '</td></tr>';
      else if (r.t === 'n') h += '<tr class="ch-note"><td colspan="4">' + esc(r.text) + '</td></tr>';
      else if (r.t === 'g') h += '<tr><td colspan="4" class="ch-fig">' + r.svg + '</td></tr>';
      else if (r.t === 'w') h += '<tr class="ch-warn"><td colspan="4">⚠ ' + esc(r.text) + '</td></tr>';
      else if (r.t === 'c') {
        var c = r.c;
        h += '<tr class="ch-chk ' + (c.ok ? 'ok' : 'ng') + '"><td class="ch-lab">' + esc(c.label) + '</td>' +
          (c.ratio == null ? '<td colspan="2">' + esc(c.text) + '</td>' :
            '<td colspan="2">' + esc(CHART.fmt(c.demand)) + ' / ' + esc(CHART.fmt(c.cap)) + ' ' + esc(c.unit) + '</td>') +
          '<td class="ch-val">' + (c.ratio == null ? '' : esc(c.ratio.toFixed(3)) + ' ') + '<b>' + (c.ok ? 'OK' : 'NG') + '</b></td></tr>';
      }
    });
    return h + '</table>';
  }
  // 右側：判定結果のスタンプ＋一文、検定の表、図、算定値、計算過程（折りたたみ）
  function secOfChecks(K) {
    var cur = '', out = [];
    K.rows.forEach(function (r) { if (r.t === 'h') cur = r.text; else if (r.t === 'c') out.push({ h: cur, c: r.c }); });
    return out;
  }
  function chkTable(K) {
    var h = '<table class="ch-res"><tr><th>項目</th><th>設計値</th><th>許容値</th><th>検定比</th><th>判定</th></tr>', last = null;
    secOfChecks(K).forEach(function (x) {
      var c = x.c;
      if (x.h !== last) { last = x.h; if (x.h) h += '<tr class="sec"><td colspan="5">' + esc(x.h) + '</td></tr>'; }
      h += '<tr' + (c.ok ? '' : ' class="ng"') + '><td class="lab">' + esc(c.label) + (c.sym ? '<small>' + esc(c.sym) + '</small>' : '') + '</td>' +
        (c.ratio == null ? '<td colspan="3" class="txt">' + esc(c.text) + '</td>' :
          '<td class="n">' + esc(CHART.fmt(c.demand)) + '</td><td class="n">' + esc(CHART.fmt(c.cap)) + (c.unit ? '<small>' + esc(c.unit) + '</small>' : '') + '</td><td class="n r">' + c.ratio.toFixed(3) + '</td>') +
        '<td><span class="bdg ' + (c.ok ? 'ok' : 'ng') + '">' + (c.ok ? 'OK' : 'NG') + '</span></td></tr>';
    });
    return h + '</table>';
  }
  function outTiles(K) {
    var ks = Object.keys(K.outs).filter(function (k) { return !/検定比$/.test(K.outs[k].label) && typeof K.outs[k].value === 'number'; });
    if (!ks.length) return '';
    return '<div class="ch-tiles">' + ks.slice(0, 12).map(function (k) {
      var o = K.outs[k]; return '<div><span>' + esc(o.label) + '</span><b>' + esc(CHART.fmt(o.value)) + '<small>' + esc(o.unit) + '</small></b></div>';
    }).join('') + '</div>';
  }
  function figRow(K) {
    if (!K.figs || !K.figs.length) return '';
    return '<div class="ch-figrow">' + K.figs.map(function (f) { return '<figure><figcaption>' + esc(f.title || '') + '</figcaption>' + f.svg + '</figure>'; }).join('') + '</div>';
  }
  function whatList(K) { return CHART.fig ? CHART.fig.flow(K).filter(function (x) { return x.n > 0; }) : []; }
  function whatHtml(K) {
    var w = whatList(K); if (!w.length) return '';
    return '<div class="ch-what"><span>確かめていること</span>' + w.map(function (x) { return '<i class="' + (x.ng ? 'ng' : 'ok') + '">' + esc(x.t) + '</i>'; }).join('') + '</div>';
  }
  function cardsHtml(K) {
    if (K.error) return '<div class="ch-box"><h3>判定結果</h3><div class="ch-err">計算できません：' + esc(K.error) + '</div></div>';
    var warns = K.warns.length ? '<div class="ch-warns">' + K.warns.map(function (w) { return '⚠ ' + esc(w); }).join('<br>') + '</div>' : '';
    var figs = K.rows.filter(function (r) { return r.t === 'g'; }).map(function (r) { return '<div class="ch-fig2">' + r.svg + '</div>'; }).join('');
    var mfig = figRow(K), what = whatHtml(K);
    var h = '';
    if (K.checks.length) {
      var ng = K.checks.filter(function (c) { return !c.ok; }), w = worstOf(K), wc = null;
      K.checks.forEach(function (c) { if (c.ratio != null && (!wc || c.ratio / c.lim > wc.ratio / wc.lim)) wc = c; });
      var msg = ng.length ? '<b class="ng">' + esc(ng[0].label) + '</b>' + (ng.length > 1 ? ' ほか ' + (ng.length - 1) + ' 項目' : '') + ' が検定を満たしません。'
        : 'すべての検定を満たします。';
      if (wc) msg += '<br>最大検定比は「' + esc(wc.label) + '」の <b>' + w.r.toFixed(2) + '</b> です。';
      h += '<div class="ch-box"><h3>判定結果</h3><div class="ch-verdict"><div class="ch-stamp ' + (ng.length ? 'ng' : 'ok') + '">' + (ng.length ? 'NG' : 'OK') + '<span>総合判定</span></div><p>' + msg + '</p></div>' + (CHART.ngHints ? CHART.ngHints(CUR.m, K) : '') + what + warns + '</div>';
      if (mfig) h += '<div class="ch-box ch-figbox"><h3>部材と検討の内容</h3>' + mfig + '</div>';
      h += '<div class="ch-box"><h3>検定<span>検定比 = 設計値 / 許容値　≦ 1.00 で OK</span></h3>' + chkTable(K) + '</div>';
    } else {
      if (mfig) h += '<div class="ch-box ch-figbox"><h3>部材と検討の内容</h3>' + mfig + '</div>';
      h += '<div class="ch-box"><h3>結果</h3>' + (outTiles(K) || '<p class="ch-mute">結果は計算過程を見てください。</p>') + what + warns + '</div>';
    }
    if (figs) h += '<div class="ch-box"><h3>図</h3>' + figs + '</div>';
    if (K.checks.length) { var t = outTiles(K); if (t) h += '<div class="ch-box"><h3>算定値</h3>' + t + '</div>'; }
    h += '<details class="ch-box ch-proc"><summary>計算過程（式と代入値）</summary>' + rowsHtml(K) + '</details>';
    return h;
  }

  CHART.open = function (id) {
    var m = CHART.byId[id];
    var box = $('chartView');
    if (!m) { box.innerHTML = '<div class="notice">部品がありません: ' + esc(id) + '</div>'; return; }
    CUR.m = m; CUR.recs = loadRecs(m); CUR.v = CUR.recs.list[CUR.recs.i].v;
    document.title = m.title + ' - けんとうくん';
    var links = (m.excel || []).map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.label) + '</option>'; }).join('');
    box.innerHTML =
      '<header class="ch-bar">' + CHART.icon(m, 46) + '<div class="ch-bartext"><div class="crumb">' + esc(CHART.GROUP_NAME[m.group] || m.group) + (m.no ? ' ／ ' + esc(m.no) : '') + '</div><h1>' + esc(m.title) + '</h1>' +
      '<div class="ch-ref">' + esc(m.ref || '') + '</div></div>' +
      '<div class="tools"><button id="chAbout" title="方法・適用範囲・未対応・よくある質問">？ この検討について</button><button id="chReset">初期値に戻す</button><button id="chPrintAll">全件印刷</button><button id="chPrint" class="primary">印刷 / PDF</button></div></header>' +
      '<div class="ch-recbar"><span class="lab">このデータ</span><select id="chRecSel"></select><span id="chRecPos" class="pos"></span>' +
      '<button id="chRecPrev" title="前">◀</button><button id="chRecNext" title="次">▶</button><button id="chRecAdd">＋ 追加</button><button id="chRecDup">複製</button><button id="chRecDel">削除</button><span class="ch-recsp"></span><button id="chExport" title="この検討の全データを JSON ファイルに保存">書き出し</button><label class="ch-import" title="書き出した JSON を読み込む"><input type="file" id="chImport" accept=".json,application/json" hidden>読み込み</label></div>' +
      '<div class="ch-body"><section class="ch-left"><div id="chIn"></div></section>' +
      '<section class="ch-right"><div id="chCards"></div><div id="chRecList" class="ch-box"></div>' +
      (links ? '<div class="ch-xl"><h2>エクセルと照合</h2>' +
        '<select id="chXlSel">' + links + '</select> <button id="chXlRun">照合する</button><div id="chXlOut"></div></div>' : '') +
      '</section></div>' +
      '<section class="ch-sheet"><div class="ch-sheethead"><h2>計算書</h2><label>章番号 <input id="chMetaNo" size="6"></label><label>表題 <input id="chMetaTitle" size="16"></label><label>検討箇所 <input id="chMetaName" size="18" placeholder="例：2FL G1"></label><label>出力 <select id="chMode"><option value="short">簡潔（結果の表）</option><option value="full">詳細（計算式あり）</option></select></label>' +
      '</div><div id="chCalc"></div></section>';
    $('chIn').innerHTML = inputHtml(m, CUR.v);
    $('chIn').addEventListener('change', onInput);
    $('chIn').addEventListener('input', function (e) { if (e.target.type !== 'file' && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) { clearTimeout(CUR.t); CUR.t = setTimeout(function () { onInput(e, true); }, 350); } });
    $('chReset').onclick = function () { CUR.v = defaults(m); CUR.recs.list[CUR.recs.i].v = CUR.v; persist(); $('chIn').innerHTML = inputHtml(m, CUR.v); recalc(); };
    $('chPrint').onclick = function () { doPrint(false); };
    $('chPrintAll').onclick = function () { doPrint(true); };
    $('chAbout').onclick = function () { if (CHART.showAbout) CHART.showAbout(); };
    $('chExport').onclick = exportRecs;
    $('chImport').onchange = function () { var f = this.files && this.files[0]; this.value = ''; if (f) importRecs(f); };
    ['chMetaNo', 'chMetaTitle', 'chMetaName'].forEach(function (k) { $(k).addEventListener('input', function () { persist(); recalc(); }); });
    $('chRecSel').onchange = function () { goRec(+this.value); };
    $('chRecPrev').onclick = function () { goRec(CUR.recs.i - 1); };
    $('chRecNext').onclick = function () { goRec(CUR.recs.i + 1); };
    $('chRecAdd').onclick = function () { var mt = metaNow(); CUR.recs.list.push({ v: defaults(m), meta: { no: mt.no, title: mt.title, name: '' } }); goRec(CUR.recs.list.length - 1); $('chMetaName').focus(); };
    $('chRecDup').onclick = function () { var mt = metaNow(); CUR.recs.list.splice(CUR.recs.i + 1, 0, { v: JSON.parse(JSON.stringify(CUR.v)), meta: { no: mt.no, title: mt.title, name: (mt.name || '無題') + ' のコピー' } }); goRec(CUR.recs.i + 1); };
    $('chRecDel').onclick = function () {
      var L = CUR.recs.list;
      if (L.length <= 1) { if (!window.confirm('入力を初期値に戻します')) return; CUR.v = defaults(m); L[0] = { v: CUR.v, meta: { no: m.no || '', title: m.title, name: '' } }; goRec(0); return; }
      if (!window.confirm('「' + recName(L[CUR.recs.i], CUR.recs.i) + '」を削除します')) return;
      L.splice(CUR.recs.i, 1); goRec(Math.min(CUR.recs.i, L.length - 1));
    };
    $('chRecList').addEventListener('click', function (e) { var tr = e.target.closest('tr[data-i]'); if (tr) goRec(+tr.getAttribute('data-i')); });
    $('chMode').value = PRINT_MODE; $('chMode').onchange = function () { PRINT_MODE = this.value; save('chart.printMode', PRINT_MODE); recalc(); };
    showMeta();
    if (links) $('chXlRun').onclick = function () { compareExcel(m, $('chXlSel').value); };
    recalc();
  };
  CHART.curModule = function () { return $('chartView') && !$('chartView').hidden && CUR.m ? CUR.m : null; };
  CHART.curState = function () {
    var K = CUR.K, w = K ? worstOf(K) : null;
    return { v: CUR.v, summary: !K ? '' : K.error ? '計算できません：' + K.error : (w.n ? (w.ok ? 'OK' : 'NG') + (w.r != null ? '　最大検定比 ' + w.r.toFixed(3) + '（' + w.lab + '）' : '') : '判定なし') };
  };
  function exportRecs() {
    persist();
    var d = { app: 'kentou-kun', module: CUR.m.id, title: CUR.m.title, version: window.APP_VERSION ? window.APP_VERSION.v : null, saved: new Date().toISOString(), recs: CUR.recs };
    var a = document.createElement('a'), mt = metaNow();
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }));
    a.download = CUR.m.title + (mt.name ? '_' + mt.name : '') + '_' + CUR.recs.list.length + '件.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function importRecs(f) {
    var rd = new FileReader();
    rd.onload = function () {
      var d; try { d = JSON.parse(rd.result); } catch (e) { window.alert('JSON として読めません：' + f.name); return; }
      if (!d || d.app !== 'kentou-kun' || !d.recs || !d.recs.list) { window.alert('けんとうくんで書き出したファイルではありません：' + f.name); return; }
      if (d.module !== CUR.m.id) { window.alert('別の検討（' + (d.title || d.module) + '）のファイルです。その検討を開いてから読み込んでください。'); return; }
      var add = CUR.recs.list.length && window.confirm(d.recs.list.length + ' 件を読み込みます。\nOK＝今のデータの後ろに足す　キャンセル＝今のデータを置き換える');
      var def = defaults(CUR.m);
      var L = d.recs.list.map(function (r) { var v = {}; Object.keys(def).forEach(function (k) { v[k] = r.v && r.v[k] !== undefined ? r.v[k] : def[k]; }); return { v: v, meta: r.meta || {} }; });
      if (add) { var n0 = CUR.recs.list.length; CUR.recs.list = CUR.recs.list.concat(L); goRec(n0); }
      else { CUR.recs.list = L; goRec(0); }
      persist();
    };
    rd.readAsText(f, 'utf-8');
  }
  function metaNow() { return { no: $('chMetaNo').value, title: $('chMetaTitle').value, name: $('chMetaName').value }; }
  function showMeta() {
    var m = CUR.m, meta = CUR.recs.list[CUR.recs.i].meta || {};
    $('chMetaNo').value = meta.no != null ? meta.no : (m.no || ''); $('chMetaName').value = meta.name || ''; $('chMetaTitle').value = meta.title != null ? meta.title : m.title;
  }
  function recName(r, i) { return (r.meta && r.meta.name) || ('データ ' + (i + 1)); }
  function persist() {
    var r = CUR.recs; r.list[r.i].v = CUR.v; r.list[r.i].meta = metaNow();
    save('chart.recs.' + CUR.m.id, r); save('chart.in.' + CUR.m.id, CUR.v);
  }
  function goRec(i) {
    var r = CUR.recs; if (i < 0 || i >= r.list.length) return;
    r.i = i; CUR.v = r.list[i].v; save('chart.recs.' + CUR.m.id, r);
    $('chIn').innerHTML = inputHtml(CUR.m, CUR.v); showMeta(); recalc();
  }
  function worstOf(K) {
    if (K.error) return { r: null, lab: '計算できません', ok: false, n: 1 };
    var w = null; K.checks.forEach(function (c) { if (c.ratio != null && (!w || c.ratio / c.lim > w.ratio / w.lim)) w = c; });
    var ng = K.checks.some(function (c) { return !c.ok; });
    return { r: w ? w.ratio / w.lim : null, lab: w ? w.label : (K.checks.length ? '' : '判定なし'), ok: !ng, n: K.checks.length };
  }
  function recBar() {
    var r = CUR.recs;
    $('chRecSel').innerHTML = r.list.map(function (x, i) { return '<option value="' + i + '"' + (i === r.i ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(recName(x, i)) + '</option>'; }).join('');
    $('chRecPos').textContent = (r.i + 1) + ' / ' + r.list.length;
    $('chRecPrev').disabled = r.i === 0; $('chRecNext').disabled = r.i === r.list.length - 1;
    var h = '<h3>検定比一覧<span>' + r.list.length + ' 件</span></h3><table class="ch-reclist"><tr><th></th><th>検討箇所</th><th>最大検定比</th><th>項目</th><th></th></tr>';
    r.list.forEach(function (x, i) {
      var K = i === r.i ? CUR.K : CHART.run(CUR.m, x.v), w = worstOf(K), nm = i === r.i ? ($('chMetaName').value || ('データ ' + (i + 1))) : recName(x, i);
      h += '<tr data-i="' + i + '"' + (i === r.i ? ' class="on"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(nm) + '</td><td class="n">' + (w.r == null ? '－' : w.r.toFixed(3)) + '</td><td class="lab">' + esc(w.lab) + '</td>' +
        '<td class="j ' + (w.n ? (w.ok ? 'ok' : 'ng') : '') + '">' + (w.n ? (w.ok ? 'OK' : 'NG') : '') + '</td></tr>';
    });
    $('chRecList').innerHTML = h + '</table>';
  }
  function doPrint(all) {
    var keep = null;
    if (all) {
      var r = CUR.recs; keep = $('chCalc').innerHTML;
      var items = r.list.map(function (x, i) {
        var cur = i === r.i;
        return { v: cur ? CUR.v : x.v, K: cur ? CUR.K : CHART.run(CUR.m, x.v), meta: cur ? metaNow() : x.meta, name: cur ? ($('chMetaName').value || ('データ ' + (i + 1))) : recName(x, i) };
      });
      $('chCalc').innerHTML = items.length < 2 ? sheetFor(CUR.m, items[0].v, items[0].K, items[0].meta) : allFor(CUR.m, items);
    }
    document.body.classList.add('print-chart'); window.print();
    setTimeout(function () { document.body.classList.remove('print-chart'); if (keep != null) $('chCalc').innerHTML = keep; }, 500);
  }
  function onInput(e, soft) {
    var t = e.target, k = t.getAttribute('data-k'); if (!k) return;
    if (t.type === 'file') {
      var fl = t.files && t.files[0]; if (!fl) return;
      var rd = new FileReader();
      rd.onload = function () { CUR.v[k] = { name: fl.name, data: String(rd.result) }; persist(); $('chIn').innerHTML = inputHtml(CUR.m, CUR.v); recalc(); };
      rd.readAsText(fl);
      return;
    }
    var j = +t.getAttribute('data-j'), tv = t.tagName === 'TEXTAREA' ? t.value.replace(/\s*\r?\n\s*/g, '; ').replace(/(;\s*)+$/, '') : t.value;
    if (j >= 0) { CUR.v[k] = (CUR.v[k] || []).slice(); CUR.v[k][j] = tv; } else CUR.v[k] = tv;
    persist();
    var hasShow = CUR.m.inputs.some(function (p) { return p.show; });
    if (hasShow && !soft && (t.tagName === 'SELECT')) { $('chIn').innerHTML = inputHtml(CUR.m, CUR.v); }
    recalc();
  }
  function recalc() {
    var K = CHART.run(CUR.m, CUR.v);
    CUR.K = K;
    $('chCards').innerHTML = cardsHtml(K);
    $('chCalc').innerHTML = sheetFor(CUR.m, CUR.v, K, metaNow());
    recBar();
  }
  // ---- 計算書（ドライブの計算書の様式：A4 縦・明朝・「4-9. 表題」・(1)(2) の見出し・「表. 」の表）
  function valText(p, x) {
    if (p.type === 'wave') return x && x.name ? x.name : '－';
    if (p.type === 'sel') {
      var opts = typeof p.options === 'function' ? p.options() : p.options;
      var o = (opts || []).filter(function (o) { return String(typeof o === 'object' ? o.v : o) === String(x); })[0];
      if (o && typeof o === 'object') return o.l;
    }
    return x == null || x === '' ? '－' : String(x);
  }
  function condTable(m, v, skip) {
    var tv = typed(m, v), cells = [], crow = [], grp = null, out = [];
    function flush() { if (cells.length || crow.length) out.push({ g: grp, c: cells, r: crow }); cells = []; crow = []; }
    m.inputs.forEach(function (p) {
      if (p.h) { flush(); grp = (p.show && !p.show(tv)) ? null : p.h; return; }
      if (!p.key || (p.show && !p.show(tv)) || (skip && skip[p.key])) return;
      if (p.cols && p.cols.length === 3) { crow.push(p); return; }
      var x = p.cols ? p.cols.map(function (c, j) { return c + ' ' + valText(p, v[p.key][j]); }).join('，') : valText(p, v[p.key]);
      cells.push('<td class="pl">' + esc(p.label) + (p.sym ? ' <i>' + esc(p.sym) + '</i>' : '') + '</td><td class="pv">' + esc(x) + (p.unit && x !== '－' ? ' ' + esc(p.unit) : '') + '</td>');
    });
    flush();
    if (!out.length) return '';
    var h = '<table class="pp-tbl pp-cond">';
    out.forEach(function (b) {
      if (b.g) h += '<tr><th colspan="4">' + esc(b.g) + '</th></tr>';
      for (var i = 0; i < b.c.length; i += 2) h += '<tr>' + b.c[i] + (b.c[i + 1] || '<td class="pl"></td><td class="pv"></td>') + '</tr>';
      var hd = null;
      b.r.forEach(function (p) {
        if (hd !== p.cols.join()) { hd = p.cols.join(); h += '<tr class="pp-colh"><td></td>' + p.cols.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }
        h += '<tr><td class="pl">' + esc(p.label) + (p.sym ? ' <i>' + esc(p.sym) + '</i>' : '') + (p.unit ? '（' + esc(p.unit) + '）' : '') + '</td>' +
          p.cols.map(function (c, j) { return '<td class="pc">' + esc(valText(p, v[p.key][j])) + '</td>'; }).join('') + '</tr>';
      });
    });
    return h + '</table>';
  }
  function eqHtml(r) {
    var f = (r.sym ? '<i>' + esc(r.sym) + '</i> = ' : '') + (r.expr ? esc(r.expr) + ' = ' : '') + (r.sub ? esc(r.sub) + ' = ' : '') +
      '<b>' + esc(CHART.fmt(r.value)) + '</b>' + (r.unit ? ' ' + esc(r.unit) : '');
    return '<div class="pp-eq"><span class="pp-lab">' + esc(r.label) + '</span><span class="pp-f">' + f + '</span></div>';
  }
  function chkHtml(c) {
    var j = '<b class="' + (c.ok ? 'ok' : 'ng') + '">' + (c.ok ? 'OK' : 'NG') + '</b>';
    if (c.ratio == null) return '<div class="pp-eq pp-chk"><span class="pp-lab">' + esc(c.label) + '</span><span class="pp-f">' + esc(c.text) + '　→ ' + j + '</span></div>';
    return '<div class="pp-eq pp-chk"><span class="pp-lab">' + esc(c.label) + '</span><span class="pp-f">' + (c.sym ? '<i>' + esc(c.sym) + '</i> = ' : '') +
      esc(CHART.fmt(c.demand)) + ' / ' + esc(CHART.fmt(c.cap)) + (c.unit ? ' (' + esc(c.unit) + ')' : '') + ' = <b>' + c.ratio.toFixed(3) + '</b> ' + (c.ok ? '≦' : '＞') + ' ' + c.lim.toFixed(2) + '　→ ' + j + '</span></div>';
  }
  function sheetHtml(m, v, K, meta, opt) {
    opt = opt || {};
    var no = (meta.no || '').trim(), name = (meta.name || '').trim(), title = (meta.title || '').trim() || m.title;
    var h = '<div class="pp"><div class="pp-title">' + (no ? esc(no) + '. ' : '') + esc(title) + (name ? '<span>（' + esc(name) + '）</span>' : '') + '</div>';
    h += '<p class="pp-lead">・ ' + (name ? esc(name) + ' について、' : '') + '以下の条件で断面算定を行う。</p>';
    if (m.ref) h += '<p class="pp-lead">・ 準拠：' + esc(m.ref) + '</p>';
    var n = 1;
    h += '<h3>(' + (n++) + ') 設計条件</h3><div class="pp-cap">表. 設計条件</div>' + condTable(m, v);
    if (K.error) return h + '<div class="pp-err">計算できません：' + esc(K.error) + '</div></div>';
    var open = false;
    K.rows.forEach(function (r) {
      if (r.t === 'h') { h += (open ? '</div>' : '') + '<div class="pp-sec"><h3>(' + (n++) + ') ' + esc(r.text) + '</h3>'; open = true; }
      else if (r.t === 'v') h += eqHtml(r);
      else if (r.t === 'x') h += '<div class="pp-eq"><span class="pp-lab">' + esc(r.label) + '</span><span class="pp-f">' + esc(r.text) + '</span></div>';
      else if (r.t === 'n') h += '<div class="pp-note">※ ' + esc(r.text) + '</div>';
      else if (r.t === 'g') h += '<div class="pp-fig">' + r.svg + '</div>';
      else if (r.t === 'w') h += '<div class="pp-note pp-w">※ ' + esc(r.text) + '</div>';
      else if (r.t === 'c') h += chkHtml(r.c);
    });
    if (open) h += '</div>';
    var ng = K.checks.filter(function (c) { return !c.ok; }).length;
    h += '<div class="pp-sec"><h3>(' + n + ') 検討結果</h3><div class="pp-cap">表. 検定結果一覧</div><table class="pp-tbl pp-res"><tr><th>検討項目</th><th>設計値 / 許容値</th><th>検定比</th><th>判定</th></tr>';
    K.checks.forEach(function (c) {
      h += '<tr><td class="pl">' + esc(c.label) + '</td><td>' + (c.ratio == null ? esc(c.text) : esc(CHART.fmt(c.demand)) + ' / ' + esc(CHART.fmt(c.cap)) + (c.unit ? ' ' + esc(c.unit) : '')) +
        '</td><td class="pn">' + (c.ratio == null ? '－' : c.ratio.toFixed(3)) + '</td><td class="pj ' + (c.ok ? 'ok' : 'ng') + '">' + (c.ok ? 'OK' : 'NG') + '</td></tr>';
    });
    h += '</table><p class="pp-lead">・ ' + (ng ? '検定を満たさない項目が ' + ng + ' 項目ある。' : '以上より、すべての検定を満足する。') + '</p></div>';
    return h + '</div>';
  }
  CHART.sheetHtml = sheetHtml;

  // 全件印刷（2 件以上）：結果の表を先に、計算根拠は式だけ（数値は代入しない）
  function diffKeys(m, items) {
    var d = {};
    m.inputs.forEach(function (p) {
      if (!p.key || p.type === 'wave') return;
      var t = items.map(function (it) { return inText(m, p, it.v); });
      if (t.some(function (x) { return x !== t[0]; })) d[p.key] = 1;
    });
    return d;
  }
  function basisHtml(K, n) {
    // 位置（左端・中央・右端など）だけ違う同じ式は 1 回にまとめる
    var POS = /^(左端|中央|右端|上端|下端|端部)[ 　：:]*/;
    function strip(t) { return String(t).replace(POS, '').replace(/ (左端|右端|中央|上端|下端)$/, ''); }
    var h = '', seen = {}, heads = {}, cur = null;
    K.rows.forEach(function (r) {
      if (r.t === 'h') { var t = strip(r.text); cur = heads[t] ? null : t; heads[t] = 1; if (cur) h += '<div class="pp-sub">・ ' + esc(cur) + '</div>'; return; }
      var line = '', k;
      if (r.t === 'v' && r.expr) {
        k = 'v:' + r.sym + '=' + r.expr;
        line = '<div class="pp-eq"><span class="pp-lab">' + esc(strip(r.label)) + '</span><span class="pp-f">' + (r.sym ? '<i>' + esc(r.sym) + '</i> = ' : '') + esc(r.expr) + (r.unit ? '　(' + esc(r.unit) + ')' : '') + '</span></div>';
      } else if (r.t === 'c' && r.c.ratio != null) {
        k = 'c:' + strip(r.c.label);
        line = '<div class="pp-eq pp-chk"><span class="pp-lab">' + esc(strip(r.c.label)) + '</span><span class="pp-f">' + (r.c.sym ? '<i>' + esc(r.c.sym) + '</i> = ' : '') + '設計値 / 許容値 ≦ ' + r.c.lim.toFixed(2) + '</span></div>';
      } else if (r.t === 'n') { k = 'n:' + r.text; line = '<div class="pp-note">※ ' + esc(r.text) + '</div>'; }
      if (!line || seen[k]) return;
      seen[k] = 1; h += line;
    });
    h = h.replace(/<div class="pp-sub">[^<]*<\/div>(?=<div class="pp-sub">|$)/g, '');
    return h ? '<div class="pp-sec"><h3>(' + n + ') 計算根拠</h3>' + h + '</div>' : '';
  }
  function allHtml(m, items) {
    var ex = items[0], meta = ex.meta || {};
    var no = (meta.no || '').trim(), title = (meta.title || '').trim() || m.title;
    var h = '<div class="pp"><div class="pp-title">' + (no ? esc(no) + '. ' : '') + esc(title) + '</div>';
    h += '<p class="pp-lead">・ ' + items.length + ' か所について断面算定を行い、結果を下表にまとめる。</p>';
    if (m.ref) h += '<p class="pp-lead">・ 準拠：' + esc(m.ref) + '</p>';
    var n = 1;
    h += summaryHtml(m, items, n++);
    var ct = condTable(m, ex.v, diffKeys(m, items));
    if (ct) h += '<div class="pp-sec"><h3>(' + (n++) + ') 設計条件</h3><div class="pp-cap">表. 共通の設計条件（か所ごとの値は表(1)による）</div>' + ct + '</div>';
    var ok = items.filter(function (it) { return !it.K.error; })[0];
    if (ok) h += basisHtml(ok.K, n++);
    return h + '</div>';
  }
  function inText(m, p, v) {
    var tv = typed(m, v);
    if (p.show && !p.show(tv)) return '－';
    var x = p.cols ? p.cols.map(function (c, j) { return valText(p, (v[p.key] || [])[j]); }).join(' / ') : valText(p, v[p.key]);
    return x;
  }
  function summaryHtml(m, items, n) {
    var cols = [];
    m.inputs.forEach(function (p) {
      if (!p.key || p.type === 'wave') return;
      var t = items.map(function (it) { return inText(m, p, it.v); });
      if (t.some(function (x) { return x !== t[0]; })) cols.push({ p: p, t: t });
    });
    var anyChk = items.some(function (it) { return !it.K.error && it.K.checks.length; }), outs = [];
    if (!anyChk) items.forEach(function (it) { if (!it.K.error) Object.keys(it.K.outs).forEach(function (k) { if (outs.indexOf(k) < 0) outs.push(k); }); });
    var h = '<div class="pp-sec pp-sum"><h3>(' + n + ') 検討結果一覧</h3>';
    h += '<div class="pp-cap">表. ' + (anyChk ? '条件・最大検定比' : '条件・結果') + '一覧</div><table class="pp-tbl pp-res pp-sumtbl"><tr><th>No.</th><th>検討箇所</th>' +
      cols.map(function (c) { return '<th>' + esc(c.p.label) + (c.p.sym ? ' <i>' + esc(c.p.sym) + '</i>' : '') + (c.p.unit ? '<br>(' + esc(c.p.unit) + ')' : '') + '</th>'; }).join('') +
      outs.map(function (k) { var o = items.filter(function (it) { return !it.K.error && it.K.outs[k]; })[0].K.outs[k]; return '<th>' + esc(o.label) + (o.unit ? '<br>(' + esc(o.unit) + ')' : '') + '</th>'; }).join('') +
      (anyChk ? '<th>最大検定比</th><th>判定</th>' : '') + '</tr>';
    var nng = 0;
    items.forEach(function (it, i) {
      var K = it.K;
      h += '<tr><td>' + (i + 1) + '</td><td class="pl">' + esc(it.name) + '</td>' + cols.map(function (c) { return '<td>' + esc(c.t[i]) + '</td>'; }).join('');
      if (K.error) { h += '<td class="pl ng" colspan="' + (outs.length + (anyChk ? 2 : 0)) + '">計算できません：' + esc(K.error) + '</td></tr>'; nng++; return; }
      h += outs.map(function (k) { return '<td class="pn">' + (K.outs[k] ? esc(CHART.fmt(K.outs[k].value)) : '－') + '</td>'; }).join('');
      if (anyChk) {
        var w = worstOf(K); if (!w.ok) nng++;
        h += '<td class="pn">' + (w.r == null ? '－' : w.r.toFixed(3)) + '</td><td class="pj ' + (w.ok ? 'ok' : 'ng') + '">' + (w.n ? (w.ok ? 'OK' : 'NG') : '－') + '</td>';
      }
      h += '</tr>';
    });
    h += '</table>';
    if (anyChk) {
      // 検定比の一覧：行＝検討項目、列＝検討箇所（6 か所ずつ）
      var labs = [];
      items.forEach(function (it) { if (!it.K.error) it.K.checks.forEach(function (c) { if (labs.indexOf(c.label) < 0) labs.push(c.label); }); });
      for (var s0 = 0; s0 < items.length; s0 += 6) {
        var part = items.slice(s0, s0 + 6);
        h += '<div class="pp-cap">表. 検定比一覧' + (items.length > 6 ? '（' + (s0 + 1) + '〜' + (s0 + part.length) + '）' : '') + '</div><table class="pp-tbl pp-res pp-mat"><tr><th>検討項目</th>' +
          part.map(function (it, j) { return '<th>' + (s0 + j + 1) + '. ' + esc(it.name) + '</th>'; }).join('') + '</tr>';
        labs.forEach(function (lb) {
          h += '<tr><td class="pl">' + esc(lb) + '</td>' + part.map(function (it) {
            var c = it.K.error ? null : it.K.checks.filter(function (x) { return x.label === lb; })[0];
            if (!c) return '<td>－</td>';
            return '<td class="pn' + (c.ok ? '' : ' ng') + '">' + (c.ratio == null ? (c.ok ? 'OK' : 'NG') : c.ratio.toFixed(3) + (c.ok ? '' : ' NG')) + '</td>';
          }).join('') + '</tr>';
        });
        h += '<tr class="pp-matj"><td class="pl">判定</td>' + part.map(function (it) { var w = worstOf(it.K); return '<td class="pj ' + (w.ok ? 'ok' : 'ng') + '">' + (it.K.error ? '計算不可' : w.ok ? 'OK' : 'NG') + '</td>'; }).join('') + '</tr>';
        h += '</table>';
      }
      h += '<p class="pp-lead">・ ' + (nng ? '検定を満たさないか所が ' + nng + ' か所ある。' : '以上より、全か所ですべての検定を満足する。') + '</p>';
    }
    return h + '</div>';
  }
  CHART.allHtml = allHtml;
  // ---- 簡潔な計算書：位置（左端・中央・右端など）を列にした結果の表＋共通条件。式は出さない。
  var PRINT_MODE = load('chart.printMode', 'short');
  var POSW = ['左端', '中央', '右端', '外端', '端部', '上端', '下端', '柱頭', '柱脚', 'I端', 'J端', 'X方向', 'Y方向'];
  function posSplit(m, K) {
    var cand = [];
    m.inputs.forEach(function (p) { (p.cols || []).forEach(function (c) { if (cand.indexOf(c) < 0) cand.push(c); }); });
    POSW.forEach(function (c) { if (cand.indexOf(c) < 0) cand.push(c); });
    cand.sort(function (a, b) { return b.length - a.length; });
    var found = [];
    function at(label) {
      var s = String(label);
      for (var i = 0; i < cand.length; i++) {
        var c = cand[i];
        if (s.indexOf(c) === 0 && /^[ 　：:]/.test(s.slice(c.length))) return { pos: c, rest: s.slice(c.length).replace(/^[ 　：:]+/, '') };
      }
      var tk = s.split(/[ 　]+/);
      for (var j = 1; j < tk.length; j++) if (cand.indexOf(tk[j]) >= 0) return { pos: tk[j], rest: tk.slice(0, j).concat(tk.slice(j + 1)).join(' ') };
      return null;
    }
    K.checks.forEach(function (c) { var a = at(c.label); if (a && found.indexOf(a.pos) < 0) found.push(a.pos); });
    var order = [];
    m.inputs.forEach(function (p) { (p.cols || []).forEach(function (c) { if (found.indexOf(c) >= 0 && order.indexOf(c) < 0) order.push(c); }); });
    found.forEach(function (c) { if (order.indexOf(c) < 0) order.push(c); });
    return { pos: order, at: at };
  }
  function okSpan(ok) { return '<span class="' + (ok ? 'ok' : 'ng') + '">' + (ok ? 'OK' : 'NG') + '</span>'; }
  function cellOf(c) {
    if (c.ratio == null) return okSpan(c.ok);
    return '<span class="' + (c.ok ? '' : 'ng') + '">' + esc(CHART.fmt(c.demand)) + ' (' + c.ratio.toFixed(2) + ')</span>';
  }
  function shortLab(t) { var u = String(t).replace(/\s*[（(][^（()）]*[)）]\s*$/, ''); return u || t; }
  function colInput(p, pos) { return pos.length && p.cols && pos.every(function (q) { return p.cols.indexOf(q) >= 0; }); }
  function shortBlock(m, v, K, sub, opt) {
    opt = opt || {};
    var tv = typed(m, v), PS = K.error ? { pos: [] } : posSplit(m, K), pos = PS.pos.length >= 2 ? PS.pos : [];
    var L = '<table class="ps-mat">', rest = [], side = [], SH = m.short || {}, hide = {};
    (SH.hide || []).forEach(function (k) { hide[k] = 1; });
    if (pos.length) {
      L += '<tr><th></th>' + pos.map(function (q) { return '<th>' + esc(q) + '</th>'; }).join('') + '</tr>';
      if (SH.rows) SH.rows(tv, pos).forEach(function (r) { L += '<tr><td class="pl">' + esc(r[0]) + '</td>' + r[1].map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; });
      m.inputs.forEach(function (p) {
        if (!p.key || hide[p.key] || p.type === 'wave' || (p.show && !p.show(tv)) || !colInput(p, pos)) return;
        L += '<tr><td class="pl">' + esc(shortLab(p.label)) + (p.unit ? ' <small>' + esc(p.unit) + '</small>' : '') + '</td>' +
          pos.map(function (q) { return '<td>' + esc(valText(p, (v[p.key] || [])[p.cols.indexOf(q)])) + '</td>'; }).join('') + '</tr>';
      });
    }
    if (K.error) L += '<tr><td class="ng lt">計算できません：' + esc(K.error) + '</td></tr>';
    else if (pos.length) {
      var keys = [], cell = {};
      K.checks.forEach(function (c) {
        var a = PS.at(c.label);
        if (!a || pos.indexOf(a.pos) < 0) { rest.push(c); return; }
        var k = a.rest + (c.unit ? '\u0001' + c.unit : '');
        if (keys.indexOf(k) < 0) keys.push(k);
        cell[k + '@' + a.pos] = c;
      });
      keys.forEach(function (k, i) {
        var lab = k.split('\u0001');
        L += '<tr' + (i === 0 ? ' class="sep"' : '') + '><td class="pl">' + esc(lab[0]) + (lab[1] ? ' <small>' + esc(lab[1]) + '</small>' : '') + '</td>' +
          pos.map(function (q) { var c = cell[k + '@' + q]; return '<td>' + (c ? cellOf(c) : '') + '</td>'; }).join('') + '</tr>';
      });
    } else if (K.checks.length) {
      L += '<tr><th>検討項目</th><th>設計値</th><th>許容値</th><th>検定比</th><th>判定</th></tr>';
      K.checks.forEach(function (c) {
        L += '<tr><td class="pl">' + esc(c.label) + '</td>' + (c.ratio == null ? '<td colspan="3" class="lt">' + esc(c.text) + '</td>' :
          '<td>' + esc(CHART.fmt(c.demand)) + '</td><td>' + esc(CHART.fmt(c.cap)) + (c.unit ? ' ' + esc(c.unit) : '') + '</td><td>' + c.ratio.toFixed(2) + '</td>') +
          '<td>' + okSpan(c.ok) + '</td></tr>';
      });
    } else {
      L += '<tr><th>結果</th><th>値</th></tr>' + Object.keys(K.outs).map(function (k) {
        var o = K.outs[k]; return '<tr><td class="pl">' + esc(o.label) + '</td><td>' + esc(CHART.fmt(o.value)) + (o.unit ? ' ' + esc(o.unit) : '') + '</td></tr>';
      }).join('');
    }
    rest.forEach(function (c) {
      L += '<tr><td class="pl">' + esc(c.label) + '</td><td colspan="' + pos.length + '" class="lt">' +
        (c.ratio == null ? esc(c.text) : esc(CHART.fmt(c.demand)) + ' / ' + esc(CHART.fmt(c.cap)) + (c.unit ? ' ' + esc(c.unit) : '') + ' = ' + c.ratio.toFixed(2)) + '　' + okSpan(c.ok) + '</td></tr>';
    });
    L += '</table>';
    m.inputs.forEach(function (p) {
      if (!p.key || (pos.length && hide[p.key]) || p.type === 'wave' || (p.show && !p.show(tv)) || colInput(p, pos)) return;
      if (opt.filter && !opt.filter(p.key)) return;
      var x = p.cols ? p.cols.map(function (c, j) { return c + ' ' + valText(p, (v[p.key] || [])[j]); }).join('，') : valText(p, v[p.key]);
      if (/0 ?で/.test(p.label) && String(v[p.key]) === '0') return;
      side.push('<td>' + esc(shortLab(p.label)) + '</td><td>' + esc(x) + (p.unit ? ' ' + esc(p.unit) : '') + '</td>');
    });
    var foot = '';
    if (!K.error && K.checks.length) {
      var w = worstOf(K);
      foot = '<div class="ps-foot">' + (w.r != null ? '最大検定比 ' + w.r.toFixed(2) + '（' + esc(w.lab) + '）　' : '') + '判定 ' + okSpan(w.ok) + '</div>';
    }
    var head = sub ? '<div class="ps-name">' + esc(sub) + '</div>' : '';
    var wl = K.error ? [] : whatList(K);
    if (wl.length && !opt.sideOnly) head += '<div class="ps-what">検討項目：' + wl.map(function (x) { return esc(x.t); }).join('、') + '</div>';
    // 部材図は画面での確認用。PDF（印刷）には入れない
    if (opt.sideOnly) {
      var g2 = '';
      for (var i2 = 0; i2 < side.length; i2 += 2) g2 += '<tr>' + side[i2] + (side[i2 + 1] || '<td></td><td></td>') + '</tr>';
      return g2 ? '<div class="ps-item"><div class="ps-name">共通の条件</div><div class="ps-box ps-col"><div class="ps-r ps-grid"><table>' + g2 + '</table></div></div></div>' : '';
    }
    if (pos.length && !side.length) return head + '<div class="ps-box ps-col"><div class="ps-l">' + L + foot + '</div></div>';
    if (!pos.length) {
      var g = '';
      for (var i = 0; i < side.length; i += 2) g += '<tr>' + side[i] + (side[i + 1] || '<td></td><td></td>') + '</tr>';
      return head + '<div class="ps-box ps-col">' + (g ? '<div class="ps-r ps-grid"><table>' + g + '</table></div>' : '') + '<div class="ps-l">' + L + foot + '</div></div>';
    }
    return head + '<div class="ps-box"><div class="ps-l">' + L + foot + '</div><div class="ps-r"><table>' + side.map(function (x) { return '<tr>' + x + '</tr>'; }).join('') + '</table></div></div>';
  }
  function psHead(m, meta) {
    var no = (meta.no || '').trim(), title = (meta.title || '').trim() || m.title;
    return '<div class="pp ps"><div class="pp-title">' + (no ? esc(no) + '. ' : '') + esc(title) + '</div>';
  }
  function psTail(m) { return (m.ref ? '<p class="ps-ref">準拠：' + esc(m.ref) + '</p>' : '') + '</div>'; }
  function shortHtml(m, v, K, meta) {
    return psHead(m, meta) + '<div class="ps-item">' + shortBlock(m, v, K, (meta.name || '').trim() || null) + '</div>' + psTail(m);
  }
  function allShortHtml(m, items) {
    var h = psHead(m, items[0].meta || {});
    var D = diffKeys(m, items), ok = items.filter(function (it) { return !it.K.error; })[0] || items[0];
    h += shortBlock(m, ok.v, ok.K, null, { sideOnly: true, filter: function (k) { return !D[k]; } });
    items.forEach(function (it, i) { h += '<div class="ps-item">' + shortBlock(m, it.v, it.K, (i + 1) + '. ' + it.name, { filter: function (k) { return !!D[k]; } }) + '</div>'; });
    return h + psTail(m);
  }
  function sheetFor(m, v, K, meta) { return PRINT_MODE === 'full' ? sheetHtml(m, v, K, meta) : shortHtml(m, v, K, meta); }
  function allFor(m, items) { return PRINT_MODE === 'full' ? allHtml(m, items) : allShortHtml(m, items); }
  CHART.shortHtml = shortHtml;

  function printInputs(m, v) {
    var tv = typed(m, v), h = '<table class="ch-calc ch-pin"><tr class="ch-h"><th colspan="4">入力</th></tr>';
    m.inputs.forEach(function (p) {
      if (!p.key) return;
      if (p.show && !p.show(tv)) return;
      var x = p.cols ? p.cols.map(function (c, j) { return c + ' ' + v[p.key][j]; }).join('　') : v[p.key];
      h += '<tr><td class="ch-lab">' + esc(p.label) + '</td><td class="ch-sym">' + esc(p.sym || '') + '</td><td colspan="2">' + esc(x) + ' ' + esc(p.unit || '') + '</td></tr>';
    });
    return h + '</table>';
  }
  // ------------------------------------------------------------ エクセル照合
  function a1(ref) {
    var m = /^(?:'?([^'!]+)'?!)?\$?([A-Z]+)\$?(\d+)$/.exec(ref);
    if (!m) throw new Error('セル番地が不正: ' + ref);
    var c = 0; for (var i = 0; i < m[2].length; i++) c = c * 26 + m[2].charCodeAt(i) - 64;
    return { sheet: m[1], row: +m[3] - 1, col: c - 1 };
  }
  function loadWb(id, cb) {
    window.WBDATA = window.WBDATA || {};
    if (window.WBDATA[id]) return cb(window.WBDATA[id]);
    var s = document.createElement('script'); s.src = 'data/' + id + '.js';
    s.onload = function () { cb(window.WBDATA[id]); }; s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  // 照合本体（画面なしでも使う：build/chart_verify.js から呼ぶ）
  CHART.excelCompare = function (m, link, raw, wb, HF) {
    var eng = window.Engine.build(HF, wb), hf = eng.hf;
    var v = typed(m, raw);
    var cells = link.set(v);
    function addr(ref) {
      var p = a1(ref), sh = p.sheet || link.sheet;
      if (eng.ids[sh] == null) throw new Error('シートがありません: ' + sh);
      return { sheet: eng.ids[sh], row: p.row, col: p.col };
    }
    hf.batch(function () {
      Object.keys(cells).forEach(function (ref) { hf.setCellContents(addr(ref), [[cells[ref]]]); });
    });
    var K = CHART.run(m, raw);
    var res = link.get.map(function (g) {
      var x = hf.getCellValue(addr(g.cell));
      var xv = typeof x === 'number' ? x * (g.scale || 1) : x;
      var o = K.outs[g.key], cv = o ? o.value : null;
      var d = (typeof xv === 'number' && typeof cv === 'number') ? (cv === 0 ? (xv === 0 ? 0 : Infinity) : (xv - cv) / Math.abs(cv)) : null;
      return { key: g.key, label: g.label || (o && o.label) || g.key, unit: g.unit || (o && o.unit) || '', chart: cv, excel: xv, diff: d, tol: g.tol || 0.01 };
    });
    try { hf.destroy(); } catch (e) { }
    return { K: K, res: res };
  };
  function compareExcel(m, xid) {
    var link = (m.excel || []).filter(function (x) { return x.id === xid; })[0];
    var out = $('chXlOut'); out.innerHTML = '照合中…';
    loadWb(xid, function (wb) {
      if (!wb) { out.innerHTML = '<div class="ch-err">エクセルのデータを読めません（data/' + esc(xid) + '.js）</div>'; return; }
      var r;
      try { r = CHART.excelCompare(m, link, CUR.v, wb, window.HyperFormula); }
      catch (e) { out.innerHTML = '<div class="ch-err">照合できません：' + esc(e.message) + '</div>'; return; }
      if (r.K.error) { out.innerHTML = '<div class="ch-err">チャート側が計算できません：' + esc(r.K.error) + '</div>'; return; }
      var bad = 0;
      var h = '<table class="ch-cmp"><tr><th>項目</th><th>チャート</th><th>エクセル</th><th>差</th></tr>';
      r.res.forEach(function (x) {
        var ng = x.diff == null || !isFinite(x.diff) || Math.abs(x.diff) > x.tol; if (ng) bad++;
        h += '<tr class="' + (ng ? 'ng' : 'ok') + '"><td>' + esc(x.label) + (x.unit ? ' (' + esc(x.unit) + ')' : '') + '</td><td>' + esc(x.chart == null ? '-' : CHART.fmt(x.chart)) + '</td><td>' + esc(x.excel == null ? '-' : CHART.fmt(x.excel)) + '</td><td>' +
          (x.diff == null ? '比較不可' : isFinite(x.diff) ? (x.diff * 100).toFixed(1) + '%' : '-') + '</td></tr>';
      });
      h += '</table><p class="' + (bad ? 'ch-bad' : 'ch-good') + '">' + (bad ? '差のある項目 ' + bad + ' 件' : '全項目 1% 以内') + '</p>';
      if (link.note) h += '<p class="ch-xnote">既知の違い：' + esc(link.note) + '</p>';
      h += '<p><a href="#/w/' + esc(xid) + '">エクセル版を開く</a></p>';
      out.innerHTML = h;
    });
  }

  // ------------------------------------------------------------ 一覧（app.js から呼ぶ）
  CHART.navHtml = function (q, curId) {
    var h = '';
    CHART.GROUPS.forEach(function (g) {
      var ms = CHART.modules.filter(function (m) { return m.group === g && (!q || (m.title + ' ' + g + ' ' + CHART.GROUP_NAME[g] + ' ' + (m.ref || '')).toLowerCase().indexOf(q.toLowerCase()) >= 0); });
      if (!ms.length) return;
      ms.sort(function (a, b) { return String(a.no || '').localeCompare(String(b.no || ''), 'ja', { numeric: true }); });
      h += '<div class="nav-cat ch-navcat"><span>' + esc(CHART.GROUP_NAME[g]) + '</span><span>' + ms.length + '</span></div>';
      ms.forEach(function (m) { h += '<a class="nav-item ch-nav' + (curId === m.id ? ' on' : '') + '" href="#/c/' + m.id + '">' + CHART.icon(m, 20) + '<span>' + esc(m.title) + '</span></a>'; });
    });
    return h;
  };
  CHART.homeHtml = function (q) {
    var tab = load('chart.tab', 'RC'), any = false, tabs = '', grids = '';
    if (CHART.GROUPS.indexOf(tab) < 0) tab = CHART.GROUPS[0];
    CHART.GROUPS.forEach(function (g) {
      var ms = CHART.modules.filter(function (m) { return m.group === g && (!q || (m.title + ' ' + (m.ref || '')).toLowerCase().indexOf(q.toLowerCase()) >= 0); });
      if (!ms.length) return; any = true;
      ms.sort(function (a, b) { return String(a.no || '').localeCompare(String(b.no || ''), 'ja', { numeric: true }); });
      tabs += '<button class="ch-tab' + (g === tab ? ' on' : '') + '" data-g="' + esc(g) + '" style="--gc:' + CHART.GROUP_COLOR[g] + '" onclick="CHART.setTab(this)">' + esc(CHART.GROUP_NAME[g]) + '<small>' + ms.length + '</small></button>';
      grids += '<section class="ch-grid-sec' + (q || g === tab ? ' on' : '') + '" data-g="' + esc(g) + '">' + (q ? '<h2 class="cat-h">' + esc(CHART.GROUP_NAME[g]) + '</h2>' : '') + '<div class="ch-grid">';
      ms.forEach(function (m) {
        var nrec = (load('chart.recs.' + m.id, null) || { list: [] }).list.length;
        grids += '<a class="ch-tile" href="#/c/' + m.id + '" title="' + esc(m.ref || '') + '">' + CHART.icon(m, 56) + '<span class="t">' + esc(m.title) + '</span>' + (nrec > 1 ? '<span class="nrec">' + nrec + '</span>' : '') + '</a>';
      });
      grids += '</div></section>';
    });
    if (!any) return '';
    return (q ? '' : '<div class="ch-tabs">' + tabs + '</div>') + grids;
  };
  CHART.setTab = function (b) {
    var g = b.getAttribute('data-g'); save('chart.tab', g);
    document.querySelectorAll('.ch-tab').forEach(function (x) { x.classList.toggle('on', x === b); });
    document.querySelectorAll('.ch-grid-sec').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-g') === g); });
  };
})();
