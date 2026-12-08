/* 構造検討システム 画面本体 */
(function () {
  'use strict';
  var CAT = window.CATALOG || { items: [], cats: [] };
  var VER = window.VERIFY || {};
  var HF = window.HyperFormula;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var PT = 96 / 72;
  var BIG = 150000;      // これより大きいシートは明示的に開いたときだけ描画する

  var S = { mode: 'form', formOn: false, wb: null, item: null, eng: null, si: 0, ov: {}, tds: {}, cellAt: {}, inputs: [], dvAt: {}, sel: null, view: load('kentou.view', { hdr: false, pa: false, hi: true, zoom: 100 }) };

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2600); }
  function colName(n) { var s = ''; while (n) { var r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = (n - 1 - r) / 26; } return s; }

  // ---------------------------------------------------------------- 一覧
  function verChip(it) {
    var v = VER[it.id];
    if (!v || !v.n) return it.formulas ? '' : '<span class="chip">資料</span>';
    if (v.bad === 0 && !it.frozen) return '<span class="chip good">Excel と一致</span>';
    var parts = [];
    if (v.bad > 0) parts.push('差異 ' + v.bad);
    if (v.bad < 0) parts.push('計算不可');
    if (it.frozen) parts.push('固定 ' + it.frozen);
    return '<span class="chip warn" title="差異＝Excel の結果と合わない式の数／固定＝サイトでは再計算されない式の数">' + parts.join('・') + '</span>';
  }
  function match(it, q) {
    if (!q) return true;
    var hay = (it.title + ' ' + it.cat + ' ' + it.sheets.join(' ')).toLowerCase();
    return q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
  }
  // チャートに組み込んだエクセルは照合用なので一覧に出さない。残りだけ「エクセル（未移行）」に畳んで出す
  // チャートと同じ検討で照合に使っていないもの（RC小梁・耐震壁(簡易)・土圧壁・H形鋼梁継手・木造基礎梁(チャート出力)）
  var DUP = { wc4841dc7: 'rc_sbeam', wdfc10a19: 'rc_wall', wec9f7a38: 'rc_basewall', wa88eb2ce: 's_joint', w2fe38527: '' };
  function linked(it) { return !!(DUP[it.id] !== undefined || (window.CHART && CHART.excelLinks && CHART.excelLinks[it.id])); }
  function restItems(q) { return CAT.items.filter(function (it) { return !linked(it) && match(it, q); }); }
  function renderNav() {
    var q = $('q').value.trim(), h = '';
    var rest = q ? restItems(q) : [];  // 未移行のエクセルは検索したときだけ出す
    if (rest.length) {
      var open = q || (S.item && rest.some(function (it) { return it.id === S.item.id; }));
      h = '<details class="nav-rest"' + (open ? ' open' : '') + '><summary class="nav-cat nav-xlhead"><span>エクセル（未移行）</span><span>' + rest.length + '</span></summary>';
      rest.forEach(function (it) {
        h += '<a class="nav-item' + (S.item && S.item.id === it.id ? ' on' : '') + '" href="#/w/' + it.id + '">' + esc(it.title) + '</a>';
      });
      h += '</details>';
    }
    var ch = window.CHART && CHART.navHtml ? CHART.navHtml(q, S.chartId) : '';
    $('nav').innerHTML = (ch + h) || '<div class="nav-cat">該当なし</div>';
  }
  function renderHome() {
    var q = $('q').value.trim();
    var nM = window.CHART ? CHART.modules.length : 0;
    var nX = CAT.items.filter(function (it) { return window.CHART && CHART.excelLinks[it.id]; }).length;
    var h = '<div class="home-head"><h1>けんとうくん</h1></div>';
    var chh = window.CHART && CHART.homeHtml ? CHART.homeHtml(q) : '';
    h += chh;
    var rest = q ? restItems(q) : [];
    if (rest.length) {
      h += '<details class="skipped"' + (q ? ' open' : '') + '><summary>エクセル（未移行）' + rest.length + ' 件</summary><div class="cards">';
      rest.forEach(function (it) {
        h += '<a class="card" href="#/w/' + it.id + '"><h3>' + esc(it.title) + '</h3><div class="meta"><span>' + esc(it.cat) + '</span><span>更新 ' + it.date + '</span></div></a>';
      });
      h += '</div></details>';
    }
    if (!chh && !rest.length) h += '<div class="empty">「' + esc(q) + '」に一致する検討はありません。</div>';
    $('home').innerHTML = h;
  }

  // ---------------------------------------------------------------- 表示用の整形
  var JP_COLOR = { '黒': 'Black', '青': 'Blue', '水': 'Cyan', '緑': 'Green', '紫': 'Magenta', '赤': 'Red', '白': 'White', '黄': 'Yellow' };
  function general(v, px) {
    if (Number.isInteger(v) && Math.abs(v) < 1e11) return String(v);
    var maxc = Math.max(5, Math.floor((px - 5) / 7));
    var s = String(+v.toPrecision(10));
    if (s.length <= maxc) return s;
    if (s.indexOf('e') >= 0) return v.toExponential(Math.max(0, Math.min(5, maxc - 7)));
    var p = s.indexOf('.');
    if (p < 0) return s;
    return String(+v.toFixed(Math.max(0, maxc - p - 1)));
  }
  function display(v, nf, px) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'object') return v.value || '#ERROR!';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number') {
      if (!nf) return general(v, px);
      try {
        return window.SSF.format(nf.replace(/\[([黒青水緑紫赤白黄])\]/g, function (m, c) { return '[' + JP_COLOR[c] + ']'; }), v);
      } catch (e) { return general(v, px); }
    }
    if (nf && nf.indexOf('@') >= 0 && nf !== '@') { try { return window.SSF.format(nf, v); } catch (e) { } }
    return String(v);
  }
  var RE_NG = /(^|[^A-Za-z])(NG|N\.G\.?|ＮＧ|OUT)([^A-Za-z]|$)/;
  var RE_OK = /(^|[^A-Za-z])(OK|O\.K\.?|ＯＫ)([^A-Za-z]|$)/;
  function judge(text) {
    if (!text || text.length > 60) return 0;
    if (RE_NG.test(text)) return -1;
    if (RE_OK.test(text)) return 1;
    return 0;
  }

  // ---------------------------------------------------------------- ブックを開く
  function loadData(id, cb) {
    window.WBDATA = window.WBDATA || {};
    if (window.WBDATA[id]) return cb(window.WBDATA[id]);
    var s = document.createElement('script');
    s.src = 'data/' + id + '.js';
    s.onload = function () { cb(window.WBDATA[id]); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  function ovKey() { return 'kentou.ov.' + S.item.id; }
  function buildEngine() {
    if (S.eng) { try { S.eng.hf.destroy(); } catch (e) { } }
    S.eng = window.Engine.build(HF, S.wb);
    var hf = S.eng.hf;
    var keys = Object.keys(S.ov);
    if (keys.length) {
      hf.batch(function () {
        keys.forEach(function (k) {
          var m = /^(\d+):(\d+),(\d+)$/.exec(k); if (!m) return;
          var sh = S.wb.sheets[+m[1]]; if (!sh) return;
          hf.setCellContents({ sheet: S.eng.ids[sh.name], row: +m[2] - 1, col: +m[3] - 1 }, [[window.Engine.parseInput(S.ov[k])]]);
        });
      });
    }
  }
  function openBook(id, si) {
    var item = CAT.items.filter(function (x) { return x.id === id; })[0];
    if (!item) { location.hash = '#/'; return; }
    $('home').hidden = true; $('work').hidden = false;
    document.body.classList.remove('menu');
    if (S.item && S.item.id === id && S.wb) { showSheet(si == null ? S.si : si); return; }
    S.item = item; S.wb = null;
    $('wbTitle').textContent = item.title;
    $('crumb').textContent = item.cat + ' ／ 元ファイル: ' + item.rel;
    var lk = (window.CHART && CHART.excelLinks[id]) || [];
    $('xlWarn').innerHTML = '⚠ 式は未検証' +
      (lk.length ? '　チャート：' + lk.map(function (cid) { return '<a href="#/c/' + cid + '">' + esc(CHART.byId[cid].title) + '</a>'; }).join('、') : '');
    $('tabs').innerHTML = ''; $('verdict').innerHTML = '';
    $('paper').innerHTML = '<div class="notice">読み込み中…</div>';
    renderNav();
    document.title = item.title + ' - けんとうくん';
    loadData(id, function (wb) {
      if (!wb) { $('paper').innerHTML = '<div class="notice">データを読み込めませんでした（data/' + id + '.js）。</div>'; return; }
      if (!S.item || S.item.id !== id) return;
      S.wb = wb;
      var st = load(ovKey(), null);
      S.ov = st && st.ov ? st.ov : {};
      setTimeout(function () {
        try { buildEngine(); } catch (e) { $('paper').innerHTML = '<div class="notice">計算エンジンの準備に失敗しました: ' + esc(e.message) + '</div>'; return; }
        if (st && st.date && st.date !== item.date && Object.keys(S.ov).length) toast('元エクセルが更新されています。保存済みの入力位置がずれていないか確認してください。');
        // 最初に開くシート：参照表（保護・STAN など）を除いた、式のある最初のシート
        var first = -1, aux = /^(保護|STAN|使用法|追加柱|断面リスト|計算用|鉄骨ﾃﾞｰﾀ|共通事項|入力例)/;
        for (var i = 0; i < wb.sheets.length && first < 0; i++) {
          var s0 = wb.sheets[i];
          if (!s0.hidden && !aux.test(s0.name) && s0.cells.some(function (c) { return c[4] === 1; })) first = i;
        }
        for (i = 0; i < wb.sheets.length && first < 0; i++) if (!wb.sheets[i].hidden) first = i;
        if (first < 0) first = 0;
        showSheet(si == null ? first : Math.min(si, wb.sheets.length - 1));
      }, 10);
    });
  }
  function persist() { save(ovKey(), { date: S.item.date, ov: S.ov }); }

  // ---------------------------------------------------------------- タブ・判定
  function countJudge() {
    var hf = S.eng.hf, res = [];
    S.wb.sheets.forEach(function (sh, i) {
      var ok = 0, ng = 0, first = null, sid = S.eng.ids[sh.name];
      if (!sh._fc) sh._fc = sh.cells.filter(function (c) { return c[4] === 1; });
      for (var k = 0; k < sh._fc.length; k++) {
        var c = sh._fc[k], v = hf.getCellValue({ sheet: sid, row: c[0] - 1, col: c[1] - 1 });
        if (typeof v !== 'string') continue;
        var j = judge(v);
        if (j > 0) ok++; else if (j < 0) { ng++; if (!first) first = c[0] + ',' + c[1]; }
      }
      res[i] = { ok: ok, ng: ng, first: first };
    });
    return res;
  }
  function renderTabs() {
    var J = countJudge(), h = '';
    S.wb.sheets.forEach(function (sh, i) {
      h += '<button class="tab' + (i === S.si ? ' on' : '') + (sh.hidden ? ' hid' : '') + '" data-i="' + i + '" title="' + (sh.hidden ? 'エクセルでは非表示のシート' : '') + '">' + esc(sh.name) +
        (J[i].ng ? '<span class="n">NG ' + J[i].ng + '</span>' : '') + '</button>';
    });
    $('tabs').innerHTML = h;
    var cur = J[S.si], v = '';
    if (cur.ok || cur.ng) {
      v = '<span>このシートの判定</span><span class="vb ok">OK ' + cur.ok + '</span>' + (cur.ng ? '<span class="vb ng" data-go="' + cur.first + '" title="最初の NG へ移動">NG ' + cur.ng + '</span>' : '');
    }
    $('verdict').innerHTML = v;
  }
  var tabTimer;
  function renderTabsSoon() { clearTimeout(tabTimer); tabTimer = setTimeout(function () { renderTabs(); if (S.formOn) renderCards(); }, 120); }

  // ---------------------------------------------------------------- シート描画
  function showSheet(i, force) {
    closeEditor(false);
    S.si = i; S.sel = null;
    var sh = S.wb.sheets[i], wb = S.wb, hf = S.eng.hf, sid = S.eng.ids[sh.name];
    renderTabs();
    history.replaceState(null, '', '#/w/' + S.item.id + '/' + i);
    var paper = $('paper');
    paper.style.zoom = S.view.zoom / 100;
    document.body.classList.toggle('noin', !S.view.hi);
    if (sh.nr * sh.nc > BIG && !force) {
      paper.innerHTML = '<div class="notice">このシートは大きなデータ表です（' + sh.nr.toLocaleString() + ' 行 × ' + sh.nc + ' 列）。計算には使われていますが、表示には時間がかかります。<br><br><button id="btnBig">表示する</button></div>';
      $('btnBig').onclick = function () { showSheet(i, true); };
      return;
    }
    // 表示する行・列
    var r1 = 1, c1 = 1, r2 = sh.nr, c2 = sh.nc;
    if (S.view.pa && sh.pa) { r1 = sh.pa[0]; c1 = sh.pa[1]; r2 = Math.min(sh.pa[2], sh.nr); c2 = Math.min(sh.pa[3], sh.nc); }
    var hr = {}, hc = {};
    sh.hr.forEach(function (r) { hr[r] = 1; }); sh.hc.forEach(function (c) { hc[c] = 1; });
    var colX = [], x = 0, c, r;
    // セルの索引
    if (!sh._at) {
      sh._at = {};
      sh.cells.forEach(function (cell) { sh._at[cell[0] + ',' + cell[1]] = cell; });
      sh._mg = {}; sh._cov = {};
      sh.merges.forEach(function (m) {
        sh._mg[m[0] + ',' + m[1]] = m;
        sh._par = sh._par || {};
        for (var rr = m[0]; rr <= m[2]; rr++) for (var cc = m[1]; cc <= m[3]; cc++) if (rr !== m[0] || cc !== m[1]) { sh._cov[rr + ',' + cc] = 1; sh._par[rr + ',' + cc] = m; }
      });
      sh._dv = {};
      (sh.dv || []).forEach(function (dv, di) {
        dv.rng.forEach(function (g) {
          if ((g[2] - g[0] + 1) * (g[3] - g[1] + 1) > 5000) return;
          for (var rr = g[0]; rr <= g[2]; rr++) for (var cc = g[1]; cc <= g[3]; cc++) sh._dv[rr + ',' + cc] = di;
        });
      });
    }
    var vals = hf.getSheetValues(sid);
    var val = function (rr, cc) { var row = vals[rr - 1]; return row ? row[cc - 1] : null; };
    // 「入力と判定」表示：入力のある行と見出しだけを残し、判定は右のカードにまとめる
    var fm = formOf(sh, vals), form = fm.ok && S.mode === 'form' && !force;
    S.formOn = form;
    $('seg').hidden = !fm.ok;
    $('segForm').classList.toggle('on', form); $('segSheet').classList.toggle('on', !form);
    if (form) {
      r1 = 1; c1 = 1; r2 = sh.nr; c2 = sh.nc;
      for (r = 1; r <= sh.nr; r++) if (!fm.rows[r]) hr[r] = 1;
      for (c = 1; c <= sh.nc; c++) if (!fm.cols[c]) hc[c] = 1;
    }
    var cwv = form ? sh.cw.map(function (w) { return Math.round(w * 1.22); }) : sh.cw;
    for (c = 1; c <= sh.nc; c++) { colX[c] = x; if (c >= c1 && c <= c2 && !hc[c] && cwv[c - 1] > 0) x += cwv[c - 1]; else if (c >= c1 && c <= c2) hc[c] = 1; }
    var totalW = x, ncolShown = 0;
    for (c = c1; c <= c2; c++) if (!hc[c]) ncolShown++;
    var h = [], hdr = S.view.hdr && !form, prevR = 0;
    h.push('<table class="sh' + (form ? ' clean' : wb.serif ? ' serif' : '') + '" style="width:' + (totalW + (hdr ? 34 : 0)) + 'px;font-size:' + (wb.fs || 11) + 'pt"><colgroup>');
    if (hdr) h.push('<col style="width:34px">');
    for (c = c1; c <= c2; c++) if (!hc[c]) h.push('<col style="width:' + cwv[c - 1] + 'px">');
    h.push('</colgroup>');
    if (hdr) { h.push('<tr><th></th>'); for (c = c1; c <= c2; c++) if (!hc[c]) h.push('<th>' + colName(c) + '</th>'); h.push('</tr>'); }
    S.inputs = [];
    for (r = r1; r <= r2; r++) {
      if (hr[r]) continue;
      var rhpx = sh.rh[r] != null ? sh.rh[r] : sh.dh;
      if (rhpx <= 0) continue;
      if (form) {
        rhpx = 28;
        if (prevR && r > prevR + 1) h.push('<tr class="sp"><td colspan="' + ncolShown + '"></td></tr>');
        prevR = r;
      }
      h.push('<tr data-r="' + r + '" style="height:' + rhpx + 'px">');
      if (hdr) h.push('<th>' + r + '</th>');
      for (c = c1; c <= c2; c++) {
        if (hc[c]) continue;
        var key = r + ',' + c;
        if (sh._cov[key]) continue;
        var cell = sh._at[key], m = sh._mg[key], span = '', px = cwv[c - 1];
        if (m) {
          var cs = 0, rs = 0, cc, rr; px = 0;
          for (cc = m[1]; cc <= Math.min(m[3], c2); cc++) if (!hc[cc]) { cs++; px += cwv[cc - 1]; }
          for (rr = m[0]; rr <= Math.min(m[2], r2); rr++) if (!hr[rr]) rs++;
          if (cs > 1) span += ' colspan="' + cs + '"';
          if (rs > 1) span += ' rowspan="' + rs + '"';
        }
        if (!cell) { h.push('<td' + span + '></td>'); continue; }
        var st = wb.styles[cell[3]] || ['', '', '', 0, 0];
        var v = val(r, c), text = display(v, st[1], px), cls = '';
        if (st[2]) cls = st[2].charAt(0); else if (typeof v === 'number') cls = 'n'; else if (typeof v === 'boolean' || (v && typeof v === 'object')) cls = 'c';
        if (v && typeof v === 'object') cls += ' e';
        if (st[3]) cls += ' w';
        else if (typeof v === 'string' && text && cls !== 'r') {
          // 右隣が空なら、エクセルと同じく文字をはみ出して表示する
          var nx = (m ? m[3] : c) + 1, nv = val(r, nx);
          if ((nv === null || nv === undefined || nv === '') && !(sh._at[r + ',' + nx] && sh._at[r + ',' + nx][4] === 3)) cls += ' ov';
        }
        var f = cell[4];
        if (f === 3) { cls += ' inp' + (st[4] ? ' fill' : '') + (sh._dv[key] != null ? ' dv' : '') + (S.ov[i + ':' + key] != null ? ' mod' : ''); S.inputs.push(key); }
        else if (f === 2) cls += ' frz';
        else if (f === 1 && typeof v === 'string') { var j = judge(v); if (j) cls += j < 0 ? ' j-ng' : ' j-ok'; }
        h.push('<td data-a="' + key + '"' + span + (cls ? ' class="' + cls.trim() + '"' : '') + (st[0] ? ' style="' + st[0] + '"' : '') + '>' + esc(text) + '</td>');
      }
      h.push('</tr>');
    }
    h.push('</table>');
    paper.className = form ? 'formmode' : '';
    paper.innerHTML = form
      ? '<div class="formgrid"><section class="panel"><h2 class="ph">入力</h2><div class="pscroll"><div class="wrap">' + h.join('') + '<div class="imgs"></div></div></div></section><aside id="cards"></aside></div>'
      : '<div class="wrap">' + h.join('') + '<div class="imgs"></div></div>';
    S.tds = {};
    var list = paper.querySelectorAll('td[data-a]');
    for (var k = 0; k < list.length; k++) S.tds[list[k].getAttribute('data-a')] = list[k];
    S.rowEl = {};
    list = paper.querySelectorAll('tr[data-r]');
    for (k = 0; k < list.length; k++) S.rowEl[list[k].getAttribute('data-r')] = list[k];
    S.geo = { colX: colX, hdr: hdr ? 34 : 0, hr: hr, hc: hc };
    if (form) renderCards(); else placeOverlays();
    $('scroller').scrollTop = 0; $('scroller').scrollLeft = 0;
    setFx(null);
  }
  function isBlank(v) { return v === null || v === undefined || v === ''; }
  // 「入力と判定」表示に残す行・列を決める
  function formOf(sh, vals) {
    if (sh._form) return sh._form;
    var rows = {}, cols = {}, n = 0, hid = {}, hasJudge = false, r, c, k;
    sh.hr.forEach(function (x) { hid[x] = 1; });
    if (sh.controls && sh.controls.length) return (sh._form = { ok: false });
    sh.cells.forEach(function (cell) {
      if (cell[4] === 3 && !hid[cell[0]]) { rows[cell[0]] = 1; n++; }
      else if (cell[4] === 1 && !hasJudge) { var v = (vals[cell[0] - 1] || [])[cell[1] - 1]; if (typeof v === 'string' && judge(v)) hasJudge = true; }
    });
    var list = Object.keys(rows).map(Number).sort(function (a, b) { return a - b; });
    if (!n || !hasJudge || list.length > 400) return (sh._form = { ok: false });
    // 入力行のすぐ上にある見出し行（文字だけの行）も残す
    list.forEach(function (r0) {
      if (rows[r0 - 1]) return;
      for (k = 1; k <= 5; k++) {
        var rr = r0 - k; if (rr < 1 || rows[rr] || hid[rr]) break;
        var row = vals[rr - 1] || [], any = false, textOnly = true;
        for (c = 0; c < row.length; c++) if (!isBlank(row[c])) { if (typeof row[c] !== 'string') textOnly = false; else if (!judge(row[c]) && tidy(row[c])) any = true; }
        if (!any && textOnly && sh._par) {
          // 上の見出しセルが縦に結合されていて、この行が空に見えるだけの場合は続ける
          for (c = 1; c <= sh.nc; c++) if (sh._par[rr + ',' + c]) { any = true; break; }
        }
        if (!any || !textOnly) break;
        rows[rr] = 2;
      }
    });
    for (r = 1; r <= sh.nr; r++) {
      if (!rows[r]) continue;
      var rowv = vals[r - 1] || [];
      for (c = 1; c <= sh.nc; c++) {
        var cell = sh._at[r + ',' + c];
        if (!isBlank(rowv[c - 1]) || (cell && cell[4] === 3)) {
          cols[c] = 1;
          var m = sh._mg[r + ',' + c];
          if (m) for (k = m[1]; k <= m[3]; k++) cols[k] = 1;
        }
      }
    }
    return (sh._form = { ok: true, rows: rows, cols: cols });
  }

  // ---------------------------------------------------------------- 判定カード
  var RE_UNIT = /^[\(（\[].*[\)）\]]$/, RE_NOISE = /^(検定|検定値|判定|結果|：|:|・+|→|＝|=|<|>|≦|≧|＜|＞|─|-)$/;
  function tidy(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function isLabel(v) { if (typeof v !== 'string') return false; var t = tidy(v); return !!t && !RE_UNIT.test(t) && !RE_NOISE.test(t) && !judge(t); }
  function fmtN(v) {
    if (typeof v !== 'number' || !isFinite(v)) return '';
    var a = Math.abs(v);
    if (a >= 1000) return Math.round(v).toLocaleString();
    if (a >= 100) return v.toFixed(0);
    if (a >= 10) return v.toFixed(1);
    return String(+v.toFixed(a >= 1 ? 2 : 3));
  }
  // 判定式（IF(a<b,"OK","NG") など）から、比べている 2 つの値と検定比を取り出す
  function ratioOf(f, sid) {
    if (!f) return null;
    var mask = '', q = false, i, ch;
    for (i = 0; i < f.length; i++) { ch = f.charAt(i); if (ch === '"') { q = !q; mask += '_'; } else mask += q ? '_' : ch; }
    var lit = /"([^"]*)"/g, lm, litPos = -1, okTrue = true;
    while ((lm = lit.exec(f))) { var jj = judge(lm[1]); if (jj) { litPos = lm.index; okTrue = jj > 0; break; } }
    if (litPos < 0) return null;
    var re = /<=|>=|<|>/g, m, best = null;
    while ((m = re.exec(mask)) && m.index < litPos) {
      var p = m.index, op = m[0];
      if (op === '<' && mask.charAt(p + 1) === '>') { re.lastIndex = p + 2; continue; }
      var d = 0, a = p - 1, b = p + op.length;
      for (; a >= 0; a--) { ch = mask.charAt(a); if (ch === ')') d++; else if (ch === '(') { if (!d) break; d--; } else if ((ch === ',' || ch === '=') && !d) break; }
      for (d = 0; b < mask.length; b++) { ch = mask.charAt(b); if (ch === '(') d++; else if (ch === ')') { if (!d) break; d--; } else if (ch === ',' && !d) break; }
      var L = calc(f.slice(a + 1, p), sid), R = calc(f.slice(p + op.length, b), sid);
      if (typeof L !== 'number' || typeof R !== 'number') continue;
      var less = op.charAt(0) === '<'; if (!okTrue) less = !less;       // less: 「左 ≦ 右」なら OK
      var dem = Math.abs(less ? L : R), cap = Math.abs(less ? R : L);
      if (!cap) continue;
      var one = { ratio: dem / cap, dem: dem, cap: cap };
      if (!best || one.ratio > best.ratio) best = one;
    }
    return best;
  }
  function calc(expr, sid) {
    expr = expr.trim();
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    try { var v = S.eng.hf.calculateFormula('=' + expr, sid); return typeof v === 'number' ? v : null; } catch (e) { return null; }
  }
  function buildCards() {
    var sh = S.wb.sheets[S.si], hf = S.eng.hf, sid = S.eng.ids[sh.name], vals = hf.getSheetValues(sid), out = [];
    var V = function (r, c) { var row = vals[r - 1]; return row ? row[c - 1] : null; };
    var rowBlank = function (r) { var row = vals[r - 1] || []; for (var i = 0; i < row.length; i++) if (!isBlank(row[i])) return false; return true; };
    if (!sh._fc) sh._fc = sh.cells.filter(function (c) { return c[4] === 1; });
    for (var k = 0; k < sh._fc.length && out.length < 300; k++) {
      var r = sh._fc[k][0], c = sh._fc[k][1], v = V(r, c);
      if (typeof v !== 'string') continue;
      var j = judge(v); if (!j) continue;
      var cc, rr, left = [], horiz = false;
      for (cc = 1; cc < c; cc++) { var lv = V(r, cc); if (typeof lv === 'number') horiz = true; else if (isLabel(lv)) left.push(tidy(lv)); }
      var title, group;
      if (horiz) {
        // 横並びの表：1 行が 1 部材。部材名＝行の先頭、項目名＝列見出し
        var up = [], hc0 = c, fm0 = hf.getCellFormula({ sheet: sid, row: r - 1, col: c - 1 }) || '', rm, rre = /\$?([A-Z]{1,3})\$?(\d+)/g;
        while ((rm = rre.exec(fm0))) {
          if (+rm[2] !== r) continue;
          var cn = 0; for (var ci = 0; ci < rm[1].length; ci++) cn = cn * 26 + rm[1].charCodeAt(ci) - 64;
          if (cn !== c) { hc0 = cn; break; }
        }
        for (rr = r - 1; rr >= 1 && r - rr < 60; rr--) {
          var uv = V(rr, hc0);
          if (typeof uv === 'string' && !judge(uv) && tidy(uv)) { if (!RE_UNIT.test(tidy(uv))) up.unshift(tidy(uv)); if (up.length >= 2) break; }
          else if (up.length || rowBlank(rr)) break;
        }
        group = left.slice(0, 2).join('　'); title = up.join(' ') || '判定';
      } else {
        // 縦並びの表：1 列が 1 部材。項目名＝行の見出し（空なら上の行から引き継ぐ）、部材名＝表の先頭の値
        if (!left.length) {
          for (cc = 1; cc < c; cc++) for (rr = r - 1; rr >= 1 && r - rr <= 8; rr--) {
            var cv = V(rr, cc);
            if (typeof cv === 'number') break;
            if (isLabel(cv)) { left.push(tidy(cv)); break; }
          }
        }
        title = left.filter(function (t) { return !/[\/／=＝]/.test(t); }).slice(-2).join(' ').replace(/\s*[\(（][^\)）]*[\)）]\s*$/, '') || left[0] || '判定';
        var top = r; while (top > 1 && !rowBlank(top - 1)) top--;
        var ids = [], lastId = 0;
        for (rr = top; rr < r && ids.length < 3; rr++) {
          var pm = sh._par && sh._par[rr + ',' + c], tv = pm ? V(pm[0], pm[1]) : V(rr, c);
          if (isBlank(tv) || (typeof tv === 'string' && (judge(tv) || /^(表|図)[\s.．　0-9０-９]/.test(tidy(tv)) || tidy(tv).length > 24))) { if (ids.length >= 2) break; continue; }
          if (ids.length === 2 && (rr !== lastId + 1 || typeof tv !== 'string' || tidy(tv).length > 6)) break;
          ids.push(typeof tv === 'number' ? fmtN(tv) : tidy(tv)); lastId = rr;
        }
        group = ids.slice(0, 2).join('　');
        if (ids[2]) title += '（' + ids[2] + '）';
      }
      if (title === '判定') {
        find: for (rr = r; rr >= 1 && r - rr <= 3; rr--) for (cc = c - 1; cc >= 1; cc--) {
          var nv = V(rr, cc);
          if (isLabel(nv) && !/[=＝]/.test(nv) && tidy(nv).length <= 30) { title = tidy(nv); break find; }
        }
      }
      out.push({ key: r + ',' + c, ok: j > 0, text: tidy(v), title: title, group: group || '', rt: ratioOf(hf.getCellFormula({ sheet: sid, row: r - 1, col: c - 1 }), sid) });
    }
    return out;
  }
  function renderCards() {
    var box = $('cards'); if (!box) return;
    var cards = buildCards(), ng = 0, mx = null, groups = [], gi = {}, h = '';
    cards.forEach(function (cd) {
      if (!cd.ok) ng++;
      if (cd.rt && (mx === null || cd.rt.ratio > mx)) mx = cd.rt.ratio;
      if (gi[cd.group] === undefined) { gi[cd.group] = groups.length; groups.push({ name: cd.group, list: [] }); }
      groups[gi[cd.group]].list.push(cd);
    });
    h += '<div class="vd ' + (ng ? 'ng' : 'ok') + '"><div class="vd-j">' + (cards.length ? (ng ? 'NG' : 'OK') : '―') + '</div><div class="vd-s">' +
      (mx !== null ? '<div>最大検定比 <b>' + mx.toFixed(2) + '</b></div>' : '') +
      '<div>判定 ' + cards.length + ' 項目' + (ng ? '（NG ' + ng + '）' : '') + '</div></div></div>';
    groups.forEach(function (g) {
      h += '<div class="grp">' + (g.name ? '<h4>' + esc(g.name) + '</h4>' : '') + '<div class="cdl' + (g.list.length > 4 ? ' rows' : '') + '">';
      g.list.forEach(function (cd) {
        var rt = cd.rt, w = rt ? Math.min(100, rt.ratio * 100) : 0;
        h += '<button class="cd ' + (cd.ok ? 'ok' : 'ng') + '" data-go="' + cd.key + '" title="クリックで計算書の該当箇所を表示"><span class="cd-t">' + esc(cd.title) + '</span>' +
          '<span class="cd-r"><b>' + (rt ? rt.ratio.toFixed(2) : '') + '</b><i class="cd-j">' + (cd.ok ? 'OK' : 'NG') + '</i></span>' +
          (rt ? '<span class="bar"><i style="width:' + w.toFixed(0) + '%"></i></span>' + (rt.cap !== 1 ? '<span class="cd-d">' + fmtN(rt.dem) + ' / ' + fmtN(rt.cap) + '</span>' : '') : '<span class="cd-d">' + esc(cd.text.slice(0, 24)) + '</span>') + '</button>';
      });
      h += '</div></div>';
    });
    h += '<div class="cd-foot"><button id="btnBasis">▸ 計算根拠（計算書）を表示</button><button id="btnPrint2">▸ 計算書として印刷</button></div>';
    box.innerHTML = h;
  }
  function goSheetCell(key) {
    S.mode = 'sheet'; showSheet(S.si);
    if (key && S.tds[key]) { S.tds[key].scrollIntoView({ block: 'center', inline: 'center' }); select(key); }
  }
  function printSheet() {
    closeEditor(true);
    if (S.formOn) { S.mode = 'sheet'; showSheet(S.si); }
    var w = $('paper').querySelector('table'); if (!w) return;
    // A4 縦（余白 12mm）の幅 約 700px に収まるよう縮小
    $('paper').style.setProperty('--print-zoom', Math.min(1, 700 / w.offsetWidth).toFixed(3));
    setTimeout(function () { window.print(); }, 50);
  }

  function placeOverlays() {
    var sh = S.wb.sheets[S.si], box = $('paper').querySelector('.imgs'), h = '';
    var pos = function (o) {
      var tr = S.rowEl[o.r]; if (!tr || S.geo.hc[o.c]) return null;
      return { x: S.geo.colX[o.c] + S.geo.hdr + o.dx * PT, y: tr.offsetTop + o.dy * PT };
    };
    (sh.shapes || []).forEach(function (o) {
      var p = pos(o); if (!p) return;
      h += '<img src="data/img/' + o.f + '" loading="lazy" style="left:' + p.x.toFixed(1) + 'px;top:' + p.y.toFixed(1) + 'px;width:' + (o.w * PT).toFixed(1) + 'px;height:' + (o.h * PT).toFixed(1) + 'px">';
    });
    box.innerHTML = h;
    (sh.controls || []).forEach(function (o, idx) { var p = pos(o); if (p) addControl(box, o, p, idx); });
  }
  // フォームコントロール（ドロップダウン・チェックボックス）
  function parseRef(ref, defSheet) {
    if (!ref) return null;
    var m = /^(?:'((?:[^']|'')+)'|([^'!]+))!(.+)$/.exec(ref), sheet = defSheet, a = ref;
    if (m) { sheet = (m[1] || m[2]).replace(/''/g, "'"); a = m[3]; }
    var g = /^\$?([A-Z]{1,3})\$?(\d+)(?::\$?([A-Z]{1,3})\$?(\d+))?$/.exec(a.replace(/^\(|\)$/g, ''));
    if (!g || S.eng.ids[sheet] === undefined) return null;
    var cn = function (s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n; };
    return { sheet: sheet, r1: +g[2], c1: cn(g[1]), r2: +(g[4] || g[2]), c2: cn(g[3] || g[1]) };
  }
  function rangeTexts(ref, defSheet) {
    var p = parseRef(ref, defSheet); if (!p) return [];
    var out = [], sid = S.eng.ids[p.sheet];
    for (var r = p.r1; r <= p.r2; r++) for (var c = p.c1; c <= p.c2; c++) {
      var v = S.eng.hf.getCellValue({ sheet: sid, row: r - 1, col: c - 1 });
      out.push(v === null || v === undefined || typeof v === 'object' ? '' : String(v));
    }
    return out;
  }
  function addControl(box, o, p, idx) {
    var sh = S.wb.sheets[S.si], link = parseRef(o.link, sh.name);
    if (!link) return;
    var sid = S.eng.ids[link.sheet], addr = { sheet: sid, row: link.r1 - 1, col: link.c1 - 1 };
    var si = S.wb.sheets.map(function (s) { return s.name; }).indexOf(link.sheet);
    var cur = S.eng.hf.getCellValue(addr);
    var el = document.createElement('div');
    el.className = 'ctl';
    el.style.cssText = 'left:' + p.x + 'px;top:' + p.y + 'px;width:' + Math.max(o.w * PT, 40) + 'px;height:' + Math.max(o.h * PT, 18) + 'px';
    if (o.ft === 2 || o.ft === 6) {
      var opts = rangeTexts(o.list, sh.name), sel = document.createElement('select');
      opts.forEach(function (t, n) { var op = document.createElement('option'); op.value = n + 1; op.textContent = t; sel.appendChild(op); });
      sel.value = cur;
      sel.onchange = function () { commit(si, link.r1, link.c1, sel.value); };
      el.appendChild(sel);
    } else if (o.ft === 1) {
      var lb = document.createElement('label'), cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = cur === true;
      cb.onchange = function () { commit(si, link.r1, link.c1, cb.checked ? 'TRUE' : 'FALSE'); };
      lb.appendChild(cb); lb.appendChild(document.createTextNode(' ' + (o.text || '')));
      el.appendChild(lb);
    } else return;
    box.appendChild(el);
  }

  // ---------------------------------------------------------------- 入力と再計算
  function applyChanges(changes) {
    var sh = S.wb.sheets[S.si], sid = S.eng.ids[sh.name], wb = S.wb;
    for (var k = 0; k < changes.length; k++) {
      var ch = changes[k];
      if (!ch.address || ch.address.sheet !== sid) continue;
      var key = (ch.address.row + 1) + ',' + (ch.address.col + 1), td = S.tds[key];
      if (!td) continue;
      var cell = sh._at[key]; if (!cell) continue;
      var st = wb.styles[cell[3]] || ['', '', '', 0, 0], v = ch.newValue;
      var text = display(v, st[1], td.offsetWidth);
      td.textContent = text;
      if (!st[2]) { td.classList.toggle('n', typeof v === 'number'); }
      td.classList.toggle('e', !!v && typeof v === 'object');
      if (cell[4] === 1) { var j = typeof v === 'string' ? judge(v) : 0; td.classList.toggle('j-ng', j < 0); td.classList.toggle('j-ok', j > 0); }
    }
  }
  function commit(si, r, c, text) {
    var sh = S.wb.sheets[si], key = si + ':' + r + ',' + c;
    var cell = sh._at ? sh._at[r + ',' + c] : sh.cells.filter(function (x) { return x[0] === r && x[1] === c; })[0];
    var orig = cell ? cell[2] : null, val = window.Engine.parseInput(text);
    var origVal = typeof orig === 'string' ? "'" + orig : orig;
    if (val === origVal || (val === null && (orig === null || orig === ''))) delete S.ov[key]; else S.ov[key] = text == null ? '' : String(text);
    var changes;
    try { changes = S.eng.hf.setCellContents({ sheet: S.eng.ids[sh.name], row: r - 1, col: c - 1 }, [[val]]); }
    catch (e) { toast('入力できませんでした: ' + e.message); return; }
    persist();
    applyChanges(changes);
    if (si === S.si) { var td = S.tds[r + ',' + c]; if (td) td.classList.toggle('mod', S.ov[key] != null); }
    renderTabsSoon();
  }
  function rawText(si, r, c) {
    var k = si + ':' + r + ',' + c;
    if (S.ov[k] != null) return S.ov[k];
    var cell = S.wb.sheets[si]._at[r + ',' + c];
    return !cell || cell[2] == null ? '' : String(cell[2]);
  }

  var ED = null;
  function openEditor(key, selectAll) {
    closeEditor(true);
    var td = S.tds[key]; if (!td) return;
    var p = key.split(','), r = +p[0], c = +p[1], sh = S.wb.sheets[S.si];
    select(key);
    var inp = document.createElement('input');
    inp.className = 'ed'; inp.type = 'text'; inp.value = rawText(S.si, r, c);
    var cs = getComputedStyle(td);
    inp.style.cssText = 'left:' + td.offsetLeft + 'px;top:' + td.offsetTop + 'px;width:' + Math.max(td.offsetWidth, 70) + 'px;height:' + Math.max(td.offsetHeight, 20) + 'px;font-size:' + cs.fontSize + ';text-align:' + cs.textAlign;
    $('paper').querySelector('.wrap').appendChild(inp);
    ED = { el: inp, key: key, r: r, c: c };
    inp.focus(); if (selectAll !== false) inp.select();
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); closeEditor(true); move(key, e.shiftKey ? 'up' : 'down'); }
      else if (e.key === 'Tab') { e.preventDefault(); closeEditor(true); move(key, e.shiftKey ? 'prev' : 'next'); }
      else if (e.key === 'Escape') { e.preventDefault(); closeEditor(false); }
      else if (e.key === 'ArrowDown' && !popOpen()) { e.preventDefault(); closeEditor(true); move(key, 'down'); }
      else if (e.key === 'ArrowUp' && !popOpen()) { e.preventDefault(); closeEditor(true); move(key, 'up'); }
    });
    inp.addEventListener('blur', function () { setTimeout(function () { if (ED && ED.el === inp && !popHover) closeEditor(true); }, 120); });
    var di = sh._dv[key];
    if (di != null) {
      var dv = sh.dv[di], opts = dv.list || rangeTexts(dv.ref, sh.name);
      opts = opts.filter(function (t, n) { return t !== '' && opts.indexOf(t) === n; });
      if (opts.length) {
        var rect = inp.getBoundingClientRect();
        showPop(opts.map(function (t) { return { label: t, cur: t === inp.value, act: function () { inp.value = t; closeEditor(true); } }; }), rect.left, rect.bottom + 2);
      }
    }
  }
  function closeEditor(doCommit) {
    if (!ED) return;
    var e = ED; ED = null; hidePop();
    var text = e.el.value;
    if (e.el.parentNode) e.el.parentNode.removeChild(e.el);
    if (doCommit && text !== rawText(S.si, e.r, e.c)) commit(S.si, e.r, e.c, text);
  }
  function move(key, dir) {
    var idx = S.inputs.indexOf(key), p = key.split(','), r = +p[0], c = +p[1], next = null, k;
    if (dir === 'next') next = S.inputs[idx + 1];
    else if (dir === 'prev') next = S.inputs[idx - 1];
    else {
      var best = null;
      for (k = 0; k < S.inputs.length; k++) {
        var q = S.inputs[k].split(','), rr = +q[0], cc = +q[1];
        if (cc !== c) continue;
        if (dir === 'down' && rr > r && (best === null || rr < best)) best = rr;
        if (dir === 'up' && rr < r && (best === null || rr > best)) best = rr;
      }
      if (best !== null) next = best + ',' + c;
    }
    if (next && S.tds[next]) { S.tds[next].scrollIntoView({ block: 'nearest', inline: 'nearest' }); openEditor(next); }
  }
  function select(key) {
    if (S.sel && S.tds[S.sel]) S.tds[S.sel].classList.remove('sel');
    S.sel = key;
    if (key && S.tds[key]) S.tds[key].classList.add('sel');
    setFx(key);
  }
  function setFx(key) {
    if (!key) { $('fxAddr').textContent = ''; $('fxF').textContent = ''; return; }
    var p = key.split(','), r = +p[0], c = +p[1], sh = S.wb.sheets[S.si], cell = sh._at[key];
    var addr = { sheet: S.eng.ids[sh.name], row: r - 1, col: c - 1 };
    $('fxAddr').textContent = colName(c) + r;
    var f = S.eng.hf.getCellFormula(addr), v = S.eng.hf.getCellValue(addr), t;
    if (v && typeof v === 'object') v = v.value + (v.message ? '（' + v.message + '）' : '');
    if (f) t = f + '　→　' + (v === null ? '' : v);
    else if (cell && cell[4] === 2) t = (v === null ? '' : v) + '　（固定値）';
    else if (cell && cell[4] === 3) t = (v === null ? '（空欄）' : v) + '　［入力欄］' + (S.ov[S.si + ':' + key] != null ? '　初期値: ' + (cell[2] == null ? '（空欄）' : cell[2]) : '');
    else t = v === null ? '' : String(v);
    $('fxF').textContent = t;
  }

  // ---------------------------------------------------------------- ポップアップ
  var popHover = false;
  function popOpen() { return !$('pop').hidden; }
  function hidePop() { $('pop').hidden = true; popHover = false; }
  function showPop(items, x, y) {
    var pop = $('pop'); pop.innerHTML = '';
    items.forEach(function (it) {
      var d;
      if (it.sep) { d = document.createElement('div'); d.className = 'sep'; }
      else if (it.head) { d = document.createElement('div'); d.className = 'hd'; d.textContent = it.head; }
      else {
        d = document.createElement('div'); d.className = 'it' + (it.cur ? ' cur' : '');
        var s = document.createElement('span'); s.textContent = it.label; d.appendChild(s);
        if (it.check !== undefined) { s.textContent = (it.check ? '☑ ' : '☐ ') + it.label; }
        if (it.del) { var xb = document.createElement('span'); xb.className = 'x'; xb.textContent = '×'; xb.title = '削除'; xb.onmousedown = function (e) { e.stopPropagation(); e.preventDefault(); it.del(); }; d.appendChild(xb); }
        d.onmousedown = function (e) { e.preventDefault(); if (!it.keep) hidePop(); it.act(); };
      }
      pop.appendChild(d);
    });
    pop.hidden = false;
    var w = pop.offsetWidth, hgt = pop.offsetHeight;
    pop.style.left = Math.max(4, Math.min(x, window.innerWidth - w - 8)) + 'px';
    pop.style.top = Math.max(4, Math.min(y, window.innerHeight - hgt - 8)) + 'px';
    var cur = pop.querySelector('.cur'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  $('pop').addEventListener('mouseenter', function () { popHover = true; });
  $('pop').addEventListener('mouseleave', function () { popHover = false; });
  document.addEventListener('mousedown', function (e) { if (popOpen() && !$('pop').contains(e.target) && !(ED && e.target === ED.el)) hidePop(); });

  // ---------------------------------------------------------------- 保存データ
  function savesKey() { return 'kentou.saves.' + S.item.id; }
  function resetAll() { S.ov = {}; persist(); buildEngine(); showSheet(S.si); }
  function loadOv(ov) { S.ov = JSON.parse(JSON.stringify(ov || {})); persist(); buildEngine(); showSheet(S.si); }
  function saveMenu(btn) {
    var saves = load(savesKey(), {}), names = Object.keys(saves).sort(), items = [];
    items.push({ label: '名前を付けて保存…', act: function () {
      var nm = prompt('保存名', ''); if (!nm) return;
      saves[nm] = { at: new Date().toISOString().slice(0, 16).replace('T', ' '), date: S.item.date, ov: S.ov };
      save(savesKey(), saves); toast('「' + nm + '」として保存しました');
    } });
    if (names.length) {
      items.push({ sep: 1 }, { head: '保存済み' });
      names.forEach(function (nm) {
        items.push({ label: nm + '　' + (saves[nm].at || ''), act: function () { loadOv(saves[nm].ov); toast('「' + nm + '」を呼び出しました'); },
          del: function () { if (confirm('「' + nm + '」を削除しますか？')) { delete saves[nm]; save(savesKey(), saves); hidePop(); } } });
      });
    }
    items.push({ sep: 1 });
    items.push({ label: 'ファイルに書き出す（.json）', act: function () {
      var blob = new Blob([JSON.stringify({ app: 'kentou', id: S.item.id, title: S.item.title, date: S.item.date, ov: S.ov }, null, 1)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = S.item.title + '_入力.json'; a.click();
    } });
    items.push({ label: 'ファイルから読み込む…', act: function () {
      var fi = document.createElement('input'); fi.type = 'file'; fi.accept = '.json,application/json';
      fi.onchange = function () {
        var fr = new FileReader();
        fr.onload = function () {
          try {
            var d = JSON.parse(fr.result);
            if (d.app !== 'kentou' || d.id !== S.item.id) { toast('この検討の入力ファイルではありません'); return; }
            loadOv(d.ov); toast('入力を読み込みました');
          } catch (e) { toast('読み込めませんでした'); }
        };
        fr.readAsText(fi.files[0]);
      };
      fi.click();
    } });
    var rc = btn.getBoundingClientRect(); showPop(items, rc.left, rc.bottom + 4);
  }
  function viewMenu(btn) {
    var sh = S.wb.sheets[S.si], items = [];
    var tog = function (k, label) { items.push({ label: label, check: !!S.view[k], act: function () { S.view[k] = !S.view[k]; save('kentou.view', S.view); showSheet(S.si); } }); };
    tog('hi', '入力欄を色で強調する');
    tog('hdr', '行・列の番号を表示する');
    if (sh.pa) tog('pa', '印刷範囲だけを表示する');
    items.push({ sep: 1 }, { head: '表示倍率' });
    [70, 85, 100, 115, 130, 150].forEach(function (z) {
      items.push({ label: z + '%', cur: S.view.zoom === z, act: function () { S.view.zoom = z; save('kentou.view', S.view); $('paper').style.zoom = z / 100; } });
    });
    var rc = btn.getBoundingClientRect(); showPop(items, rc.right - 200, rc.bottom + 4);
  }

  // ---------------------------------------------------------------- イベント
  $('paper').addEventListener('click', function (e) {
    var td = e.target.closest ? e.target.closest('td[data-a]') : null;
    if (!td) return;
    var key = td.getAttribute('data-a');
    if (td.classList.contains('inp')) openEditor(key); else { closeEditor(true); select(key); }
  });
  $('paper').addEventListener('dblclick', function (e) {
    var td = e.target.closest ? e.target.closest('td[data-a]') : null; if (!td) return;
    var key = td.getAttribute('data-a'), cell = S.wb.sheets[S.si]._at[key];
    if (cell && cell[4] === 0) openEditor(key);   // 入力欄と判定されていない定数セルもダブルクリックで書き換え可
  });
  $('tabs').addEventListener('click', function (e) { var b = e.target.closest('.tab'); if (b) showSheet(+b.getAttribute('data-i')); });
  $('verdict').addEventListener('click', function (e) {
    var g = e.target.getAttribute('data-go'); if (!g) return;
    if (S.formOn) { goSheetCell(g); return; }
    if (!S.tds[g]) return;
    S.tds[g].scrollIntoView({ block: 'center', inline: 'center' }); select(g);
  });
  $('btnSave').onclick = function () { closeEditor(true); saveMenu(this); };
  $('btnView').onclick = function () { closeEditor(true); viewMenu(this); };
  $('btnReset').onclick = function () {
    closeEditor(false);
    var n = Object.keys(S.ov).length;
    if (!n) { toast('変更された入力はありません'); return; }
    if (confirm('変更した ' + n + ' か所の入力を、元のエクセルの値に戻しますか？')) { resetAll(); toast('初期値に戻しました'); }
  };
  $('btnPrint').onclick = printSheet;
  $('seg').addEventListener('click', function (e) {
    var m = e.target.getAttribute('data-m'); if (!m || !S.wb) return;
    closeEditor(true); S.mode = m; showSheet(S.si);
  });
  $('paper').addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('#cards [data-go], #btnBasis, #btnPrint2') : null; if (!t) return;
    if (t.id === 'btnBasis') goSheetCell(null);
    else if (t.id === 'btnPrint2') printSheet();
    else goSheetCell(t.getAttribute('data-go'));
  });
  $('btnMenu').onclick = function () { document.body.classList.toggle('menu'); };
  $('q').addEventListener('input', function () { renderNav(); if (!$('home').hidden) renderHome(); });
  $('q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = $('nav').querySelector('.nav-item'); if (a) location.hash = a.getAttribute('href'); } });

  function route() {
    var m = /^#\/w\/([^/]+)(?:\/(\d+))?/.exec(location.hash);
    var mc = /^#\/c\/([^/]+)/.exec(location.hash);
    $('chartView').hidden = !mc;
    if (mc) {
      closeEditor(true);
      S.item = null; S.chartId = mc[1];
      $('work').hidden = true; $('home').hidden = true;
      document.body.classList.remove('menu');
      renderNav(); CHART.open(mc[1]); $('main').scrollTop = 0;
      return;
    }
    S.chartId = null;
    if (m) { openBook(m[1], m[2] == null ? null : +m[2]); }
    else {
      closeEditor(true);
      S.item = null; document.title = 'けんとうくん';
      $('work').hidden = true; $('home').hidden = false;
      renderNav(); renderHome();
    }
  }
  window.addEventListener('hashchange', route);
  $('sideFoot').textContent = '';  // 取込日・件数は開発用なので出さない
  var V = window.APP_VERSION; if (V) $('appVer').textContent = 'v' + V.v + '　' + V.at;
  route();
})();
