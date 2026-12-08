/* ヘルプ・Q&A・サポート
 *   全体ヘルプ（使い方／よくある質問／記号／ショートカット／不具合・要望）… 左下の「？ ヘルプ」、F1 か ? キー
 *   部品ごとの「この検討について」… CHART.addHelp({ id: { what, use, method, scope, unsupported, faq, ng, inputs } })（help_*.js）
 *   NG のときの見直しの目安 … 部品の ng → 汎用の語で探す
 *   入力欄の ⓘ … note → 部品の inputs → 記号の辞書
 * 外部へは何も送らない（報告文はクリップボードへコピーするだけ）。
 */
(function () {
  'use strict';
  var CH = window.CHART; if (!CH) return;
  CH.HELP = CH.HELP || {};
  CH.addHelp = function (o) { Object.keys(o).forEach(function (k) { CH.HELP[k] = o[k]; }); };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- 内容 ---------- */
  var STEPS = [
    ['検討を選ぶ', '左の一覧から選ぶ。検索欄に「柱脚」「小梁」「壁量」などと入れると絞り込める（/ キーで検索欄へ）。'],
    ['入力する', '左のカードに入力すると、右に判定（OK/NG）・検定の表・算定値・計算過程がすぐ出る。黄色の欄が入力欄。欄の ⓘ を押すと説明が出る。'],
    ['か所を増やす', '同じ検討の別のか所は、上の「＋ 追加」か「複製」。右の「検定比一覧」に全件の最大検定比が並び、行を押すとそのデータに移る。'],
    ['計算書にする', '下の「計算書」に章番号・表題・検討箇所を入れる。「出力」で簡潔（結果の表）か詳細（式あり）を選び、「印刷 / PDF」は今のデータ、「全件印刷」は全件。部材図は画面の確認用で、PDF には入らない。'],
    ['保存・受け渡し', '入力はこのブラウザに自動で残る。別の PC や人に渡すときは「書き出し」で JSON ファイルにし、相手が「読み込み」で開く。'],
    ['わからないとき', '部品の画面の「この検討について」に、方法・適用範囲・未対応・よくある質問がある。NG のときは判定結果の下に見直しの目安が出る。']
  ];
  var FAQ = [
    ['基本', '入力したデータはどこに保存される？', 'このブラウザの中（localStorage）。サーバーには送らない。ブラウザの閲覧データを消すと消える。start.bat で開いた画面と公開ページでは保存場所が別。残したいものは「書き出し」で JSON にしておく。'],
    ['基本', '別の PC や他の人に入力を渡したい', '部品の画面の「書き出し」で、その検討の全データを JSON ファイルにする。受け取った人は同じ部品を開いて「読み込み」。今のデータに足すか、置き換えるかを選べる。'],
    ['基本', '案件のデータを入れても大丈夫？', '計算はすべてブラウザの中で行い、入力は外へ送られない。ただし公開ページの URL は誰でも開けるので、ページ自体に案件名を書き足すようなことはしない。'],
    ['基本', '「初期値に戻す」で何が消える？', '今表示しているデータの入力だけが初期値になる。同じ検討のほかのデータと計算書の章番号・検討箇所は残る。'],
    ['基本', '版（バージョン）を確かめたい', '左上のロゴの下に「v1.n　更新日時」が出る。古いと思ったら Ctrl＋F5 で読み直す。'],
    ['入力', '単位は？', '各入力欄の右に出る。力は kN、モーメントは kN·m、応力度は N/mm²、長さは欄ごとに m か mm。'],
    ['入力', '鋼材の書き方は？', 'H-300x150x6.5x9、□-200x200x9、○-216.3x8.2 の形。入力しはじめると候補が出る。寸法から断面性能を計算する。'],
    ['入力', '複数行の欄（壁・地層など）の書き方は？', '1 行に 1 件、項目はカンマ区切り。書き方は欄の ⓘ と「この検討について」の入力欄の説明にある。'],
    ['入力', '長期と短期はどこで切り替える？', '多くの部品は「荷重種別」で選ぶ。許容応力度が切り替わる。長期・短期を 1 回で両方見る部品もある。'],
    ['結果', '検定比と判定の見方', '検定比 ＝ 設計値 ／ 許容値。1.00 以下で OK。NG の項目は赤字で、判定結果の下に見直しの目安が出る。'],
    ['結果', '「計算できません：…」と出た', '規準の適用範囲外か、まだ対応していない入力。近似値は出さずに止めている。理由の文を見て入力を直す。未対応の条件は「この検討について」の「未対応」にある。'],
    ['結果', 'チャート8 の結果と合わない', 'チャート8 と同じ入力・方法に合わせて規準の式から組み直しているが、チャート8 で実際に計算した出力とはまだ照合していない。差が出たときは計算過程の式と代入値で確かめる。'],
    ['結果', 'エクセルとの照合はどう使う？', '右下の「照合する」で、同じ入力をドライブのエクセルに入れた結果と並べる。差が 1% を超える項目は赤。どちらが規準に沿うかは計算書の式で確かめる。'],
    ['印刷', 'PDF にしたい', '「印刷 / PDF」を押し、印刷画面の送信先で「PDF に保存」を選ぶ。計算書の部分だけが A4 で出る。'],
    ['印刷', '部材図が PDF に出ない', '部材図（断面・M 図など）は入力の確認用で、PDF には入れていない。計算書には表と式だけが出る。'],
    ['印刷', '簡潔と詳細の違い', '簡潔は結果の表（位置ごとの設計値と検定比、共通の条件）。詳細はドライブの計算書と同じ体裁で、式と代入値が入る。計算書の見出しの「出力」で切り替える。'],
    ['印刷', '複数か所をまとめて出したい', '「全件印刷」。簡潔では共通の条件を最初に 1 回出し、か所ごとの表が続く。'],
    ['その他', 'エクセル（未移行）とは？', 'まだ部品にしていないドライブのエクセル。式をそのままブラウザで再計算する。マクロは動かない。'],
    ['その他', '欲しい検討がない・おかしい結果が出た', '「ヘルプ」の「不具合・要望」タブで内容を書き、報告文をコピーして担当（ツール開発）へ送る。入力値と版が自動で付く。']
  ];
  var SYM = {
    L: 'スパン（部材長さ）', lb: '横座屈補剛間隔（圧縮フランジの支点間距離）', lk: '座屈長さ', C: '横座屈の補正係数（モーメント勾配による）',
    M: '曲げモーメント', Q: 'せん断力', N: '軸力', P: '集中荷重', w: '等分布荷重', T: '引張力・ねじりモーメント',
    fb: '許容曲げ応力度', ft: '許容引張応力度', fc: '許容圧縮応力度', fs: '許容せん断応力度', F: '鋼材の基準強度',
    Fc: 'コンクリートの設計基準強度', Z: '断面係数', Zp: '塑性断面係数', I: '断面二次モーメント', A: '断面積', i: '断面二次半径',
    'λ': '細長比', 'Λ': '限界細長比', E: 'ヤング係数', G: 'せん断弾性係数', 'δ': 'たわみ・変形', at: '引張鉄筋の断面積',
    d: '有効せい', j: '応力中心間距離（7/8·d）', pw: 'せん断補強筋比', pt: '引張鉄筋比', B: '幅', D: 'せい（高さ）', t: '厚さ'
  };
  var NG_GEN = [
    [/曲げ/, '断面を上げる（せい・フランジ・主筋）か、スパン・荷重・支持条件を見直す。'],
    [/横座屈|座屈/, '補剛間隔（lb・lk）を詰めるか、断面二次半径の大きい断面にする。'],
    [/せん断/, 'ウェブ厚・帯筋・あばら筋を増やすか、断面を上げる。'],
    [/たわみ|変形|δ/, '剛性（I）を上げる、スパンを短くする、中間に支点を入れる。'],
    [/付着/, '鉄筋を細径で本数を増やすか、定着・かぶりを見直す。'],
    [/支持力|接地圧|地耐力/, '底面積を広げるか、杭の径・長さ・本数を見直す。'],
    [/ボルト|アンカー|ピン/, '本数・径・強度区分を上げるか、ゲージ・ピッチ・縁端距離を見直す。'],
    [/溶接/, '脚長・有効長さを増やすか、完全溶込み溶接にする。'],
    [/引抜|浮き上が/, '引抜を受ける金物・アンカーを強くするか、引き込みや自重を増やす。'],
    [/圧縮|軸/, '断面積を増やすか、座屈長さを短くする。'],
    [/引張/, '有効断面積を増やす（断面・ボルト孔の欠損を減らす）。'],
    [/振動|固有/, '剛性を上げるか、スパンを短くする。質量が増えると振動数は下がる。'],
    [/壁量|耐力壁/, '耐力壁を足すか、壁倍率の高い仕様にする。偏りがあれば少ない側に足す。'],
    [/偏心/, '剛心を重心に近づける（壁・ブレースの配置を見直す）。'],
    [/安全率|転倒|滑動/, '底版を広げる、根入れを深くする、突起を付ける。']
  ];

  /* ---------- 部品ごとの補助 ---------- */
  CH.inputTip = function (m, p) {
    var hp = m && CH.HELP[m.id], t = p.note || (hp && hp.inputs && hp.inputs[p.key]) || (p.sym && SYM[String(p.sym).replace(/[₀-₉0-9]+$/, '')] ? '記号 ' + p.sym + '：' + SYM[String(p.sym).replace(/[₀-₉0-9]+$/, '')] : '');
    return t ? ' <span class="ch-tip" tabindex="0" data-tip="' + esc(t) + '">ⓘ</span>' : '';
  };
  CH.ngHints = function (m, K) {
    if (!K || K.error || !K.checks) return '';
    var ng = K.checks.filter(function (c) { return !c.ok; }); if (!ng.length) return '';
    var hp = m && CH.HELP[m.id], seen = {}, out = [];
    ng.forEach(function (c) {
      var lab = String(c.label || ''), hit = null;
      var best = 0; (hp && hp.ng || []).forEach(function (x) { if (x[0] && lab.indexOf(x[0]) >= 0 && x[0].length > best) { best = x[0].length; hit = x[1]; } });  // いちばん長く一致した語
      if (!hit) NG_GEN.some(function (x) { if (x[0].test(lab)) { hit = x[1]; return true; } });
      if (hit && !seen[lab]) { seen[lab] = 1; out.push('<li><b>' + esc(lab) + '</b>：' + esc(hit) + '</li>'); }
    });
    return out.length ? '<div class="ch-nghint"><span>見直しの目安</span><ul>' + out.slice(0, 5).join('') + '</ul></div>' : '';
  };

  /* ---------- 画面 ---------- */
  var ov = null;
  function overlay(title, body, wide) {
    close();
    ov = document.createElement('div'); ov.id = 'helpOv';
    ov.innerHTML = '<div class="hp-box' + (wide ? ' wide' : '') + '" role="dialog" aria-label="' + esc(title) + '"><div class="hp-head"><h2>' + esc(title) + '</h2><button class="ghost hp-x" title="閉じる（Esc）">✕</button></div><div class="hp-body">' + body + '</div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.hp-x')) close(); });
    document.body.appendChild(ov);
    return ov;
  }
  function close() { if (ov) { ov.remove(); ov = null; } }
  function list(a) { return a && a.length ? '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ''; }
  function faqHtml(rows) {
    return rows.map(function (r) { return '<details class="hp-q" data-s="' + esc((r[0] + ' ' + r[1] + ' ' + r[2]).toLowerCase()) + '"><summary>' + esc(r[1]) + '</summary><p>' + esc(r[2]) + '</p></details>'; }).join('');
  }

  CH.showHelp = function (tab) {
    var m = CH.curModule ? CH.curModule() : null;
    var tabs = [['use', '使い方'], ['faq', 'よくある質問'], ['sym', '記号'], ['key', 'ショートカット'], ['report', '不具合・要望']];
    var cats = []; FAQ.forEach(function (r) { if (cats.indexOf(r[0]) < 0) cats.push(r[0]); });
    var body = '<div class="hp-tabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<section data-p="use"><ol class="hp-steps">' + STEPS.map(function (s) { return '<li><b>' + esc(s[0]) + '</b><p>' + esc(s[1]) + '</p></li>'; }).join('') + '</ol>' +
      (m ? '<p class="hp-mute">いま開いている検討の説明は <button class="hp-link" data-go="about">「' + esc(m.title) + '」について</button></p>' : '') + '</section>' +
      '<section data-p="faq"><input class="hp-search" type="search" placeholder="質問を探す（例：PDF、保存、計算できません）">' +
      cats.map(function (c) { return '<h3>' + esc(c) + '</h3>' + faqHtml(FAQ.filter(function (r) { return r[0] === c; })); }).join('') +
      '<p class="hp-none" hidden>一致する質問がありません。「不具合・要望」から聞いてください。</p></section>' +
      '<section data-p="sym"><table class="hp-sym">' + Object.keys(SYM).map(function (k) { return '<tr><td><i>' + esc(k) + '</i></td><td>' + esc(SYM[k]) + '</td></tr>'; }).join('') + '</table><p class="hp-mute">部品によって意味が違う記号は、入力欄の ⓘ と計算過程の式を優先する。</p></section>' +
      '<section data-p="key"><table class="hp-sym">' +
      [['F1 ／ ?', 'ヘルプを開く'], ['Esc', 'ヘルプ・説明を閉じる'], ['/', '左の検索欄へ'], ['Enter（検索欄）', '一番上の検討を開く'], ['Tab', '次の入力欄へ']].map(function (r) { return '<tr><td><kbd>' + esc(r[0]) + '</kbd></td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></section>' +
      '<section data-p="report"><p>内容を書いて「報告文をコピー」を押し、社内のチャットやメールで担当（ツール開発）へ貼り付けて送る。ここから自動では送らない。</p>' +
      '<div class="hp-kind"><label><input type="radio" name="hpKind" value="不具合" checked> 不具合・結果がおかしい</label><label><input type="radio" name="hpKind" value="要望"> 機能・検討の要望</label><label><input type="radio" name="hpKind" value="質問"> 質問</label></div>' +
      '<textarea id="hpText" rows="5" placeholder="例：露出柱脚で、アンカーボルトの本数を 8 本にすると計算できませんと出る"></textarea>' +
      '<label class="hp-chk"><input type="checkbox" id="hpWithInput"' + (m ? ' checked' : ' disabled') + '> いま開いている検討の入力値を付ける' + (m ? '（' + esc(m.title) + '）' : '（検討を開いていません）') + '</label>' +
      '<div class="hp-row"><button class="primary" id="hpCopy">報告文をコピー</button><span id="hpMsg" class="hp-mute"></span></div>' +
      '<details><summary>付く内容を見る</summary><pre id="hpPre"></pre></details></section>';
    var o = overlay('ヘルプ', body, true);
    function show(t) {
      o.querySelectorAll('.hp-tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
      o.querySelectorAll('section[data-p]').forEach(function (s) { s.hidden = s.getAttribute('data-p') !== t; });
      if (t === 'faq') o.querySelector('.hp-search').focus();
      if (t === 'report') $('hpPre').textContent = report();
    }
    o.querySelector('.hp-tabs').onclick = function (e) { var b = e.target.closest('button'); if (b) show(b.getAttribute('data-t')); };
    var lk = o.querySelector('[data-go="about"]'); if (lk) lk.onclick = function () { CH.showAbout(); };
    o.querySelector('.hp-search').addEventListener('input', function () {
      var q = this.value.trim().toLowerCase(), n = 0;
      o.querySelectorAll('section[data-p="faq"] .hp-q').forEach(function (d) { var hit = !q || d.getAttribute('data-s').indexOf(q) >= 0; d.hidden = !hit; if (hit) n++; d.open = !!q && hit; });
      o.querySelectorAll('section[data-p="faq"] h3').forEach(function (h) { var x = h.nextElementSibling, any = false; while (x && x.tagName !== 'H3') { if (x.classList.contains('hp-q') && !x.hidden) any = true; x = x.nextElementSibling; } h.hidden = !any; });
      o.querySelector('.hp-none').hidden = n > 0;
    });
    function report() {
      var V = window.APP_VERSION, kind = (o.querySelector('input[name="hpKind"]:checked') || {}).value;
      var s = '【けんとうくん ' + (kind || '') + '】\n' + ($('hpText').value.trim() || '（内容を書いてください）') + '\n\n';
      s += '版：' + (V ? 'v' + V.v + ' ' + V.at : '不明') + '\n画面：' + location.href.replace(/^file:\/\/\/.*?\/([^/]+\/index\.html)/, 'file:///…/$1') + '\nブラウザ：' + navigator.userAgent + '\n';
      if (m && $('hpWithInput').checked && CH.curState) {
        var st = CH.curState();
        s += '検討：' + m.title + '（' + m.id + '）\n判定：' + st.summary + '\n入力：' + JSON.stringify(st.v) + '\n';
      }
      return s;
    }
    ['hpText', 'hpWithInput'].forEach(function (k) { $(k).addEventListener('input', function () { $('hpPre').textContent = report(); }); $(k).addEventListener('change', function () { $('hpPre').textContent = report(); }); });
    o.querySelectorAll('input[name="hpKind"]').forEach(function (r) { r.onchange = function () { $('hpPre').textContent = report(); }; });
    $('hpCopy').onclick = function () {
      var s = report();
      copy(s, function (ok) { $('hpMsg').textContent = ok ? 'コピーしました。チャットやメールに貼り付けて送ってください。' : 'コピーできませんでした。下の「付く内容を見る」から選んでコピーしてください。'; });
    };
    show(tab || 'use');
  };

  CH.showAbout = function () {
    var m = CH.curModule ? CH.curModule() : null; if (!m) { CH.showHelp(); return; }
    var hp = CH.HELP[m.id] || {}, b = '';
    if (hp.what) b += '<p class="hp-what">' + esc(hp.what) + '</p>';
    if (hp.use && hp.use.length) b += '<h3>使う場面</h3>' + list(hp.use);
    if (hp.method && hp.method.length) b += '<h3>計算の方法</h3>' + list(hp.method);
    if (m.ref) b += '<h3>参照した規準・資料</h3><p>' + esc(m.ref) + '</p>';
    if (hp.scope && hp.scope.length) b += '<h3>適用範囲・前提</h3>' + list(hp.scope);
    if (hp.unsupported && hp.unsupported.length) b += '<h3>未対応（入力すると「計算できません」で止まるもの）</h3>' + list(hp.unsupported);
    if (hp.faq && hp.faq.length) b += '<h3>よくある質問</h3>' + faqHtml(hp.faq.map(function (r) { return ['', r[0], r[1]]; }));
    if (hp.ng && hp.ng.length) b += '<h3>NG のときの見直し</h3><table class="hp-sym">' + hp.ng.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>';
    var ins = (m.inputs || []).filter(function (p) { return p.key && (p.note || (hp.inputs && hp.inputs[p.key])); });
    if (ins.length) b += '<h3>入力欄の説明</h3><table class="hp-sym">' + ins.map(function (p) { return '<tr><td>' + esc(p.label) + (p.sym ? ' <i>' + esc(p.sym) + '</i>' : '') + '</td><td>' + esc(p.note || hp.inputs[p.key]) + '</td></tr>'; }).join('') + '</table>';
    if (!hp.what) b += '<p class="hp-mute">この検討の説明はまだ書いていない。計算過程の式と、上の参照規準を見てください。</p>';
    b += '<div class="hp-row hp-foot"><button data-go="faq">よくある質問（全体）</button><button data-go="report">不具合・要望を送る</button></div>';
    var o = overlay('「' + m.title + '」について', b, true);
    o.querySelectorAll('[data-go]').forEach(function (x) { x.onclick = function () { CH.showHelp(x.getAttribute('data-go')); }; });
  };

  function copy(s, cb) {
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(s).then(function () { cb(true); }, function () { cb(fallback(s)); }); }
    else cb(fallback(s));
  }
  function fallback(s) {
    var t = document.createElement('textarea'); t.value = s; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); return ok;
  }

  if (typeof document === 'undefined' || !document) return;  // node のテストでは画面なし
  /* ---------- 入力欄の ⓘ ---------- */
  var bub = null;
  function hideTip() { if (bub) { bub.remove(); bub = null; } }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.ch-tip');
    if (!t) { hideTip(); return; }
    e.preventDefault(); e.stopPropagation();
    if (bub && bub._for === t) { hideTip(); return; }
    hideTip();
    bub = document.createElement('div'); bub.className = 'ch-bubble'; bub._for = t; bub.textContent = t.getAttribute('data-tip');
    document.body.appendChild(bub);
    var r = t.getBoundingClientRect(), w = bub.offsetWidth;
    bub.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left - 10)) + 'px';
    bub.style.top = (r.bottom + 6 + window.scrollY) + 'px';
  }, true);
  window.addEventListener('scroll', hideTip, true);

  /* ---------- キー・入口 ---------- */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (e.key === 'Escape') { if (bub) hideTip(); else close(); return; }
    if (e.key === 'F1') { e.preventDefault(); CH.showHelp(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '?') { e.preventDefault(); CH.showHelp(); }
    else if (e.key === '/') { var q = $('q'); if (q) { e.preventDefault(); q.focus(); q.select(); } }
  });
  function addEntry() {
    var f = $('sideFoot'); if (!f || f.querySelector('.hp-entry')) return;
    var b = document.createElement('button'); b.className = 'hp-entry'; b.type = 'button'; b.innerHTML = '？ ヘルプ・よくある質問<small>F1</small>';
    b.onclick = function () { CH.showHelp(); }; f.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addEntry); else setTimeout(addEntry, 0);
  window.addEventListener('load', addEntry);
})();
