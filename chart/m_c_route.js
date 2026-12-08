/* 共通 計算ルートの判定
 * 法20条1項（一号 時刻歴、二号 令36条の2・平19国交告593号、三号 許容応力度計算、四号 仕様規定）、2025年4月施行の改正後の規模。
 * 二号のうち高さ 31m 以下は令82条の6（ルート2：剛性率 0.6 以上・偏心率 0.15 以下・昭55建告1791号）を満たせばルート2、満たさなければルート3。
 * 三号の S造は 593号 第一号 イ（ルート1-1）・ロ（ルート1-2）、RC・SRC造は 第二号 イ（壁量・柱量）、壁式RC造は平13国交告1026号。
 * 未対応：混構造（併用）、組積造・補強CB造、限界耐力計算。
 */
(function () {
  'use strict';
  var f = CHART.f;
  var KIND = ['木造', 'S造', 'RC造', 'SRC造', '壁式RC造'];
  var YN = ['満たす', '満たさない'];
  var isS = function (v) { return v.kind === 'S造'; };
  var isRC = function (v) { return v.kind === 'RC造' || v.kind === 'SRC造'; };

  CHART.register({
    id: 'c_route', group: '共通', no: '共通-5', title: '計算ルートの判定',
    ref: '法6条・20条（2025年4月改正後）、令36条の2・82条の6、平19国交告593号、昭55建告1791号、平13国交告1026号',
    inputs: [
      { h: '建物' },
      { key: 'kind', label: '構造種別', type: 'sel', options: KIND, def: 'S造' },
      { key: 'n', label: '地上階数', unit: '', def: 2 },
      { key: 'nb', label: '地階の階数', unit: '', def: 0 },
      { key: 'H', label: '高さ', sym: 'H', unit: 'm', def: 9.5 },
      { key: 'He', label: '軒の高さ', unit: 'm', def: 8.8 },
      { key: 'A', label: '延べ面積', unit: 'm2', def: 450 },
      { key: 'span', label: '架構の最大スパン', unit: 'm', def: 10, show: isS },
      { key: 'hf', label: '最大の階高', unit: 'm', def: 3.0, show: function (v) { return v.kind === '壁式RC造'; } },
      { key: 'wq', label: '593号 第二号イ（各階 Σ2.5αAw + Σ0.7αAc ≧ ZWAiβ）', type: 'sel', options: YN, def: '満たす', show: isRC },
      { h: 'ルート2 の条件（二号のとき）' },
      { key: 'rs', label: '剛性率の最小値（0 で未確認）', sym: 'Rs', def: 0 },
      { key: 'Re', label: '偏心率の最大値（0 で未確認）', sym: 'Re', def: 0 },
      { key: 'c1791', label: '昭55建告1791号の規定（S 第2・RC 第3・木 第1）', type: 'sel', options: YN, def: '満たす' }
    ],
    figure: function (v, K) {
      var G = CHART.fig, outs = (K && K.outs) || {}, nf = function (x) { return String(+(+x).toPrecision(5)); }, s = '';
      var n = Math.max(1, Math.round(v.n) || 1), nb = Math.max(0, Math.round(v.nb) || 0), H = v.H > 0 ? v.H : 1, He = v.He > 0 ? Math.min(v.He, H) : H;
      var hp = 170, k = hp / H, gy = 40 + hp, bx = 130, bw = 120, eaveY = gy - He * k, ridgeY = gy - H * k;
      var fl = Math.min(n, 15), hb = He * k / fl;
      s += G.R(bx, eaveY, bw, gy - eaveY, { fill: '#f4f1ea' });
      for (var i = 1; i < fl; i++) s += G.L(bx, gy - hb * i, bx + bw, gy - hb * i, { w: 0.7 });
      if (H > He + 1e-9) s += G.P('M' + (bx - 8) + ' ' + eaveY + 'L' + (bx + bw / 2) + ' ' + ridgeY + 'L' + (bx + bw + 8) + ' ' + eaveY, { w: 1.6 });
      else s += G.L(bx - 8, eaveY, bx + bw + 8, eaveY, { w: 1.6 });
      s += G.L(bx - 40, gy, bx + bw + 40, gy, { w: 2 }) + G.T(bx - 44, gy + 4, 'GL', { a: 'end', size: 10 });
      if (nb > 0) { var db = Math.min(3, nb) * 26; for (var j = 0; j < Math.min(nb, 3); j++) s += G.R(bx, gy + j * 26, bw, 26, { fill: '#e2e6ea' }); s += G.T(bx + bw / 2, gy + db + 14, '地下 ' + nb + ' 階', { size: 10 }); }
      s += G.T(bx + bw / 2, eaveY + 15, '地上 ' + n + ' 階', { size: 11 });
      s += G.dimV(bx + bw + 30, ridgeY, gy, 'H = ' + nf(v.H) + ' m');
      if (He < H - 1e-9) s += G.dimV(bx - 34, eaveY, gy, '軒高 ' + nf(v.He) + ' m');
      var by = gy + (nb > 0 ? Math.min(3, nb) * 26 + 34 : 24);
      if (v.kind === 'S造' && v.span > 0) { s += G.dimH(bx, bx + bw, by + 10, '最大スパン ' + nf(v.span) + ' m'); by += 24; }
      s += G.T(bx + bw / 2, 22, v.kind + '　延べ ' + nf(v.A) + ' m2', { size: 11 });
      var res = '';
      if (outs.route) {
        var r = outs.route.value, g = outs.go ? outs.go.value : 0;
        res = (g ? '法20条1項 ' + ['', '一号', '二号', '三号', '四号'][g] + '　' : '') + (['構造計算不要（仕様規定）', 'ルート1', 'ルート2', 'ルート3', '時刻歴応答解析'][r] || '');
      }
      if (res) s += G.T(bx + bw / 2, by + 20, '判定：' + res, { size: 11 });
      return [{ title: '建物の規模（模式図、階高は等分）', svg: G.svg(bx + bw + 160, by + 34, s) }];
    },
    calc: function (v, K) {
      var n = Math.round(v.n), H = v.H, He = v.He, A = v.A, kind = v.kind;
      if (!(n >= 1 && H > 0 && He > 0 && A > 0)) K.stop('階数・高さ・軒高・延べ面積を入力');
      if (He > H) K.stop('軒の高さが高さを超えています');
      K.h('建物の規模');
      K.txt('構造種別', kind);
      K.txt('規模', '地上 ' + n + ' 階' + (v.nb > 0 ? '・地下 ' + Math.round(v.nb) + ' 階' : '') + '、高さ ' + f(H) + ' m、軒高 ' + f(He) + ' m、延べ ' + f(A) + ' m2');
      var nAll = n + Math.max(0, Math.round(v.nb));

      K.h('確認の区分（法6条1項）');
      var cat = (nAll >= 2 || A > 200) ? '2号' : '3号';
      K.txt('区分', '法6条1項' + cat + (cat === '2号' ? '（階数 2 以上または延べ 200 m2 超）' : '（平屋かつ延べ 200 m2 以下）'));

      K.h('法20条1項の区分');
      var go = 0, why = '';
      if (H > 60) { go = 1; why = '高さ 60 m 超'; }
      else {
        if (kind === '木造' && (n >= 4 || H > 16)) { go = 2; why = '令36条の2 第一号（木造 地上 4 階以上または高さ 16 m 超）'; }
        if (kind === 'S造' && (n >= 4 || H > 13 || He > 9)) { go = 2; why = '令36条の2 第二号（S造 地上 4 階以上、高さ 13 m 超または軒高 9 m 超）'; }
        if ((kind === 'RC造' || kind === 'SRC造') && H > 20) { go = 2; why = '令36条の2 第三号（RC・SRC造 高さ 20 m 超）'; }
        if (kind === '壁式RC造' && H > 20) { go = 2; why = '令36条の2 第三号（高さ 20 m 超）'; }
      }
      // 593号で二号扱いになるもの（三号の規模でも 593号の条件を外れる）
      var r1 = '';
      if (!go) {
        if (kind === '木造') {
          if (n >= 3 || A > 300) { go = 3; why = '木造 階数 3 以上または延べ 300 m2 超'; r1 = 'ルート1（許容応力度計算）'; }
          else { go = 4; why = '木造 階数 2 以下かつ延べ 300 m2 以下'; }
        } else if (cat === '3号') { go = 4; why = '平屋かつ延べ 200 m2 以下'; }
        else if (kind === 'S造') {
          var sp = v.span;
          if (!(sp > 0)) K.stop('最大スパンを入力');
          if (n <= 3 && H <= 13 && He <= 9 && sp <= 6 && A <= 500) { go = 3; r1 = 'ルート1-1（593号 第一号イ：標準せん断力係数 Co ≧ 0.3、筋かい端部の保有耐力接合など）'; }
          else if (n <= 2 && H <= 13 && He <= 9 && sp <= 12 && A <= (n === 1 ? 3000 : 500)) { go = 3; r1 = 'ルート1-2（593号 第一号ロ：Co ≧ 0.3、偏心率 0.15 以下、柱梁仕口・柱脚の規定など）'; }
          else { go = 2; why = '593号 第一号イ・ロの規模（スパン・面積・階数）を超える'; }
          if (go === 3) why = '593号 第一号の規模以内';
        } else if (kind === 'RC造' || kind === 'SRC造') {
          if (v.wq === '満たす') { go = 3; why = '高さ 20 m 以下で 593号 第二号イを満たす'; r1 = 'ルート1（許容応力度計算＋壁量・柱量）'; }
          else { go = 2; why = '593号 第二号イ（壁量・柱量）を満たさない'; }
        } else if (kind === '壁式RC造') {
          if (n <= 5 && He <= 20) { go = 3; why = '平13国交告1026号（地上 5 階以下・軒高 20 m 以下）'; r1 = '1026号の構造方法＋許容応力度計算'; if (v.hf > 3.5) r1 += '（階高 3.5 m 超は保有水平耐力の確認が要る）'; }
          else { go = 2; why = '1026号の規模を超える'; }
        }
      }
      var GO = { 1: '一号（時刻歴応答解析・大臣認定）', 2: '二号', 3: '三号', 4: '四号（構造計算は不要、仕様規定）' };
      K.txt('区分', '法20条1項' + GO[go] + '：' + why);
      K.out('go', '法20条1項の号', go);

      K.h('計算ルート');
      var route;
      if (go === 1) { route = 4; K.txt('ルート', '時刻歴応答解析（大臣認定）'); }
      else if (go === 4) {
        route = 0; K.txt('ルート', '構造計算不要' + (kind === '木造' ? '（令46条の壁量・令3章3節の仕様規定）' : '（令3章の仕様規定）'));
      } else if (go === 3) { route = 1; K.txt('ルート', r1); K.txt('構造計算適合性判定', '不要'); }
      else {
        if (H > 31) { route = 3; K.txt('ルート', 'ルート3（保有水平耐力計算、令82条の3）：高さ 31 m 超'); }
        else {
          var ok = true, un = false;
          if (v.rs > 0) ok = K.judge('剛性率（令82条の6 第二号イ）', v.rs >= 0.6, 'Rs = ' + f(v.rs) + ' ≧ 0.6') && ok; else un = true;
          if (v.Re > 0) ok = K.judge('偏心率（令82条の6 第二号ロ）', v.Re <= 0.15, 'Re = ' + f(v.Re) + ' ≦ 0.15') && ok; else un = true;
          ok = K.judge('昭55建告1791号（令82条の6 第三号）', v.c1791 === '満たす', v.c1791) && ok;
          if (ok) { route = 2; K.txt('ルート', 'ルート2（許容応力度等計算）' + (un ? '：剛性率・偏心率は未確認' : '')); }
          else { route = 3; K.txt('ルート', 'ルート3（保有水平耐力計算）：ルート2 の条件を満たさない'); }
        }
        K.txt('構造計算適合性判定', route === 2 ? '要（ルート2 主事・特定建築基準適合判定資格者による審査なら不要、法6条の3）' : '要');
      }
      K.out('route', '計算ルート（0 仕様規定・1・2・3・4 時刻歴）', route);
      if (kind === 'S造' && route >= 2 && route <= 3) K.note('S造のルート2 は高さ 31 m 以下、1791号 第2（筋かいの β 割増、冷間成形角形鋼管柱の耐力比など）');
    }
  });
})();
