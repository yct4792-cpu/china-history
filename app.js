{
const NOW = new Date().getFullYear();
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc = encodeURIComponent;
const G = Object.fromEntries(GROUPS.map(g => [g.id, g]));
const D = Object.fromEntries(DYN.map(d => [d.id, d]));
const col = d => G[d.g].c;
const PRESENT = new Set(['roctw','prc']);

const fy = (y, ap) => y == null ? '—' : (ap ? '约' : '') + (y < 0 ? '前' + (-y) : String(y));
const span = (s, e, ap, present) => {
  if (s == null && e == null) return '年代不详';
  if (e == null && !present) return fy(s, ap) + '起';
  const a = fy(s, ap), b = e == null ? '今' : fy(e, ap && e < 0);
  return s === e ? a : a + '—' + b.replace(/^约/, '');
};
const yrs = (s, e) => { if (s == null) return null; const t = e ?? NOW; return t - s - (s < 0 && t > 0 ? 1 : 0); };
const dYears = d => yrs(d.s, d.e);

// 展开君主
const RL = [];
for (const d of DYN) (RUL[d.id] || []).forEach((r, k) => {
  RL.push({i: RL.length, k, dy: d.id, t: r[0], n: r[1], s: r[2], e: r[3], era: r[4], note: r[5], ap: !!r[6], q: r[7] || r[0]});
});
const byDyn = id => RL.filter(r => r.dy === id);
const short = t => { const m = t.match(/（(.{1,5}?)）/); return m && /(帝|汗)$/.test(m[1]) ? m[1] : t.replace(/（.*?）/, ''); };
const reign = r => {
  if (r.s == null || (r.e == null && !PRESENT.has(r.dy))) return null;
  return yrs(r.s, r.e);
};
const reignTxt = r => { const n = reign(r); return n == null ? '' : n === 0 ? '不足1年' : n + '年'; };

// 事件
const EV = EVT.map((e, i) => ({i, s: e[0], e: e[1], t: e[2], dy: e[3], c: e[4], d: e[5], q: e[6] || e[2]})).sort((a, b) => a.s - b.s || a.i - b.i);
const evYear = e => e.e ? span(e.s, e.e) : fy(e.s, e.dy === 'legend' || (e.s < -1000));

// 名人
const PP = [];
for (const d of DYN) (EX[d.id]?.ppl || []).forEach(p => PP.push({i: PP.length, dy: d.id, n: p[0], c: p[1], r: p[2], d: p[3]}));
const CATC = {'名臣':'#b8281f','将领':'#44403c','思想':'#2f6f6a','文学':'#2b5d9c','科艺':'#b7791f','其他':'#6b4c9a'};
const CATN = {'名臣':'名臣宰相','将领':'将领','思想':'思想家','文学':'文学家诗人','科艺':'科学艺术','其他':'其他人物'};

// 链接
const wiki = q => 'https://zh.wikipedia.org/zh-cn/Special:Search?search=' + enc(q) + '&go=Go';
const baike = q => 'https://baike.baidu.com/item/' + enc(q.replace(/\s*[（(].*?[)）]\s*/g, '').trim());
const bing = q => 'https://www.bing.com/search?q=' + enc(q + ' 中国历史');
const media = q => `<div class="links"><a class="alt" href="https://image.baidu.com/search/index?tn=baiduimage&word=${enc(q)}" target="_blank" rel="noopener">百度图片</a><a class="alt" href="https://commons.wikimedia.org/w/index.php?search=${enc(q.replace(/\s*[（(].*?[)）]\s*/g, ''))}" target="_blank" rel="noopener">维基共享图片</a><a class="alt" href="https://search.bilibili.com/all?keyword=${enc(q + ' 纪录片')}" target="_blank" rel="noopener">哔哩哔哩视频</a><a class="alt" href="https://www.youtube.com/results?search_query=${enc(q + ' 纪录片')}" target="_blank" rel="noopener">YouTube 视频</a></div>`;
const links = q => `<div class="links"><a href="${wiki(q)}" target="_blank" rel="noopener">维基百科</a><a href="${baike(q)}" target="_blank" rel="noopener">百度百科</a><a class="alt" href="${bing(q)}" target="_blank" rel="noopener">网上搜索</a></div><p class="small">链接在新窗口打开，检索词：${esc(q)}</p>`;

// ===== 主题 =====
const setTheme = dark => {
  document.documentElement.classList.toggle('dark', dark);
  $('themeBtn').textContent = dark ? '浅色' : '深色';
  $('themeBtn').setAttribute('aria-pressed', dark);
  try { localStorage.setItem('ch-theme', dark ? 'dark' : 'light'); } catch (e) {}
};
let dark0 = false; try { dark0 = localStorage.getItem('ch-theme') === 'dark'; } catch (e) {}
setTheme(dark0);
$('themeBtn').onclick = () => setTheme(!document.documentElement.classList.contains('dark'));

// ===== 标签 =====
const VIEWS = ['overview','timeline','map','dynasties','rulers','people','events','world','charts','sources'];
const show = v => {
  if (!VIEWS.includes(v)) v = 'overview';
  for (const x of VIEWS) $('v-' + x).classList.toggle('on', x === v);
  for (const b of $('tabs').children) b.setAttribute('aria-selected', b.dataset.v === v);
  if (v === 'timeline') drawGantt();
  if (v === 'map') drawMapTab();
};
$('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; location.hash = b.dataset.v; window.scrollTo({top: 0}); };
addEventListener('hashchange', () => show(location.hash.slice(1)));

// ===== 总览 =====
const LINE = ['legend','xia','shang','wzhou','dzhou','qin','xhan','xin','dhan','wei','xjin','djin','song_s','qi_s','liang','chen','sui','tang','hliang','htang','hjin','hhan','hzhou','bsong','nsong','yuan','ming','qing','roc','prc'];
$('ribbon').innerHTML = LINE.map(id => { const d = D[id]; const n = dYears(d);
  return `<button type="button" data-d="${id}" style="background:${col(d)};flex:${Math.sqrt(n).toFixed(2)} 1 0" aria-label="${esc(d.full)}"><b>${esc(d.n)}</b><i>${esc(fy(d.s, d.approx))}</i></button>`; }).join('');
$('legend').innerHTML = GROUPS.map(g => `<span style="--c:${g.c}">${esc(g.n)}</span>`).join('');
$('stats').innerHTML = [[DYN.length, '朝代与时期'], [RL.length, '位君主与领导人'], [EV.length, '件历史大事'], [PP.length, '位历史名人']]
  .map(([a, b]) => `<div class="stat"><b>${a}</b><span>${b}</span></div>`).join('');
$('groups').innerHTML = GROUPS.map(g => { const ds = DYN.filter(d => d.g === g.id);
  const s = Math.min(...ds.map(d => d.s)), e = ds.some(d => d.e == null) ? null : Math.max(...ds.map(d => d.e));
  const nr = RL.filter(r => D[r.dy].g === g.id).length, ne = EV.filter(x => D[x.dy].g === g.id).length;
  return `<div class="gcard" style="--c:${g.c}"><h4>${esc(g.n)}</h4><div class="small">${esc(span(s, e, g.id === 'xianqin', true))} · ${ds.length}个朝代/时期 · ${nr}位君主 · ${ne}件大事</div><div class="chips">${ds.map(d => `<button type="button" class="chip" data-d="${d.id}">${esc(d.n)}</button>`).join('')}</div></div>`; }).join('');

// ===== 时间轴 =====
const SEG = [[-2700, -1046, .12], [-1046, -221, .35], [-221, 1912, 1], [1912, NOW + 1, 2.5]];
const Y = y => { let p = 0; for (const [a, b, k] of SEG) { if (y <= b) return p + (Math.max(y, a) - a) * k; p += (b - a) * k; } return p; };
const items = DYN.slice().sort((a, b) => a.s - b.s);
const laneEnd = [], lane = {};
for (const d of items) { const e = d.e ?? NOW; let L = laneEnd.findIndex(x => x <= d.s); if (L < 0) { L = laneEnd.length; laneEnd.push(e); } else laneEnd[L] = e; lane[d.id] = L; }
const NL = laneEnd.length;
const TICKS = [-2500, -2000, -1500, -1046, -771, -476, -221, 1, 200, 400, 600, 800, 1000, 1200, 1400, 1600, 1800, 1912, 1949, 2000];
let gw = 0;
const drawGantt = () => {
  const g = $('gantt'); const W = g.clientWidth; if (!W || W === gw) return; gw = W;
  const ax = 56, lw = (W - ax) / NL, H = Y(NOW + 1) + 10;
  g.style.height = H + 'px';
  let h = TICKS.map(t => `<div class="tick" style="top:${Y(t).toFixed(1)}px"><span>${esc(fy(t))}</span></div>`).join('');
  for (const d of items) {
    const top = Y(d.s), ht = Math.max(16, Y(d.e ?? NOW) - top), tiny = ht < 34;
    h += `<button type="button" class="bar${d.period ? ' period' : ''}${tiny ? ' tiny' : ''}" data-d="${d.id}" style="top:${top.toFixed(1)}px;height:${ht.toFixed(1)}px;left:${(ax + lane[d.id] * lw).toFixed(1)}px;width:${(lw - 3).toFixed(1)}px;background-color:${col(d)}" aria-label="${esc(d.full + ' ' + span(d.s, d.e, d.approx, PRESENT.has(d.id)))}"><b>${esc(d.n)}</b>${tiny ? '' : esc(span(d.s, d.e, d.approx, PRESENT.has(d.id)))}</button>`;
  }
  g.innerHTML = h;
};
const ganttRO = new ResizeObserver(() => { if ($('v-timeline').classList.contains('on')) { gw = 0; drawGantt(); } });
ganttRO.observe($('gantt'));

// ===== 朝代 =====
$('dynList').innerHTML = GROUPS.map(g => `<div class="ghead" style="--c:${g.c}">${esc(g.n)}</div><div class="dgrid">${DYN.filter(d => d.g === g.id).map(d => {
  const n = dYears(d), nr = byDyn(d.id).length;
  return `<button type="button" class="dcard" style="--c:${col(d)}" data-d="${d.id}"><h4>${esc(d.full)}</h4><div class="yr">${esc(span(d.s, d.e, d.approx, PRESENT.has(d.id)))} · ${d.approx ? '约' : ''}${n}年</div><div class="meta">都城：${esc(d.cap)}<br>开国：${esc(d.f)} · 收录君主${nr}位</div></button>`; }).join('')}</div>`).join('');

// ===== 帝王 =====
$('rd').innerHTML = '<option value="">全部朝代</option>' + GROUPS.map(g => `<optgroup label="${esc(g.n)}">${DYN.filter(d => d.g === g.id).map(d => `<option value="${d.id}">${esc(d.full)}</option>`).join('')}</optgroup>`).join('');
const rRow = r => { const d = D[r.dy];
  return `<button type="button" class="row" style="--c:${col(d)}" data-r="${r.i}"><span><span class="t">${esc(r.t)}</span><span class="s">${esc(r.n)}${r.era && !/^（|民国|公元/.test(r.era) ? ' · ' + esc(r.era.split('、').slice(0, 4).join('、')) + (r.era.split('、').length > 4 ? '…' : '') : ''}</span></span><span class="y"><b>${esc(span(r.s, r.e, r.ap, PRESENT.has(r.dy)))}</b>${esc(reignTxt(r))}</span></button>`; };
const drawRulers = () => {
  const q = $('rq').value.trim(), dy = $('rd').value, so = $('rs').value;
  let list = RL.filter(r => (!dy || r.dy === dy) && (!q || [r.t, r.n, r.era, r.note, D[r.dy].n].join(' ').includes(q)));
  $('rcount').textContent = `共 ${list.length} 位`;
  if (so === 'l') {
    list = list.filter(r => reign(r) != null).sort((a, b) => reign(b) - reign(a));
    $('rulerList').innerHTML = `<div class="rlist">${list.map(rRow).join('')}</div>`; return;
  }
  let h = '', cur = '';
  for (const r of list) { if (r.dy !== cur) { if (cur) h += '</div>'; cur = r.dy; const d = D[cur]; h += `<div class="ghead" style="--c:${col(d)}">${esc(d.full)}<span class="small">${esc(span(d.s, d.e, d.approx, PRESENT.has(d.id)))}</span></div><div class="rlist">`; } h += rRow(r); }
  if (cur) h += '</div>';
  $('rulerList').innerHTML = h || '<p class="small">没有找到匹配的君主。</p>';
};
for (const id of ['rq', 'rd', 'rs']) $(id).addEventListener('input', drawRulers);
drawRulers();

// ===== 大事 =====
let ecat = '';
$('eg').innerHTML = '<option value="">全部阶段</option>' + GROUPS.map(g => `<option value="${g.id}">${esc(g.n)}</option>`).join('');
const drawCats = () => { $('ecats').innerHTML = ['', ...CATS].map(c => `<button type="button" class="chip${c === ecat ? ' sel' : ''}" data-c="${c}" aria-pressed="${c === ecat}">${c || '全部类别'}</button>`).join(''); };
const evCard = e => { const d = D[e.dy];
  return `<button type="button" class="ev" style="--c:${col(d)}" data-e="${e.i}"><div class="yr">${esc(evYear(e))}<span class="tag">${esc(d.n)}</span><span class="tag">${esc(e.c)}</span></div><div class="tt">${esc(e.t)}</div><div class="ds">${esc(e.d)}</div></button>`; };
const drawEvents = () => {
  const q = $('eq').value.trim(), g = $('eg').value;
  const list = EV.filter(e => (!ecat || e.c === ecat) && (!g || D[e.dy].g === g) && (!q || (e.t + e.d + D[e.dy].n).includes(q)));
  $('ecount').textContent = `共 ${list.length} 件`;
  $('evList').innerHTML = list.map(evCard).join('') || '<p class="small">没有找到匹配的事件。</p>';
};
$('ecats').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; ecat = b.dataset.c; drawCats(); drawEvents(); };
$('eq').addEventListener('input', drawEvents); $('eg').addEventListener('input', drawEvents);
drawCats(); drawEvents();

// ===== 图表 =====
const bars = (el, rows, max) => { max = max || Math.max(...rows.map(r => r.v));
  $(el).innerHTML = rows.map(r => `<button type="button" class="brow" style="--c:${r.c}" ${r.a || ''}><span class="lb">${esc(r.l)}</span><span class="tr"><span class="fl" style="display:block;width:${Math.max(1.5, r.v / max * 100).toFixed(1)}%"></span></span><span class="v">${esc(r.t ?? r.v)}</span></button>`).join(''); };
const main = DYN.filter(d => !d.period);
bars('c1', main.map(d => ({l: d.n, v: dYears(d), t: (d.approx ? '约' : '') + dYears(d), c: col(d), a: `data-d="${d.id}"`})));
const top = RL.filter(r => reign(r) != null && r.dy !== 'legend' && !r.ap).sort((a, b) => reign(b) - reign(a)).slice(0, 20);
bars('c2', top.map(r => ({l: short(r.t), v: reign(r), t: reign(r), c: col(D[r.dy]), a: `data-r="${r.i}"`})));
bars('c3', DYN.filter(d => byDyn(d.id).length).map(d => ({l: d.n, v: byDyn(d.id).length, c: col(d), a: `data-d="${d.id}"`})));
const avgD = main.filter(d => d.s >= -221 && !['sl', 'sg', 'xliao', 'roctw', 'prc', 'roc'].includes(d.id));
bars('c4', avgD.map(d => { const v = dYears(d) / byDyn(d.id).filter(r => r.s != null && r.s >= d.s - 1).length; return {l: d.n, v, t: v.toFixed(1), c: col(d), a: `data-d="${d.id}"`}; }));
bars('c5', GROUPS.map(g => ({l: g.n, v: EV.filter(e => D[e.dy].g === g.id).length, c: g.c})));
bars('c6', CATS.map((c, i) => ({l: c, v: EV.filter(e => e.c === c).length, c: ['#b8281f', '#44403c', '#2f6f6a', '#2b5d9c', '#b7791f', '#6b4c9a'][i]})));
$('dtable').tBodies[0].innerHTML = DYN.map(d => `<tr><td class="name"><button type="button" data-d="${d.id}">${esc(d.full)}</button></td><td>${esc(span(d.s, d.e, d.approx, PRESENT.has(d.id)))}</td><td>${d.approx ? '约' : ''}${dYears(d)}年</td><td>${byDyn(d.id).length}</td><td>${esc(d.cap)}</td><td>${esc(d.f)}</td><td>${esc(d.l)}</td></tr>`).join('');

// ===== 资料 =====
const SRC = [
  ['维基百科：中国君主列表', wiki('中国君主列表')],
  ['维基百科：中国年号列表', wiki('中国年号列表')],
  ['维基百科：中国朝代', wiki('中国朝代')],
  ['维基百科：夏商周断代工程', wiki('夏商周断代工程')],
  ['百度百科：中国朝代顺序', baike('中国朝代顺序')],
  ['英文维基百科：List of rulers of China（本页用于抽查核对）', 'https://en.wikipedia.org/wiki/List_of_rulers_of_China'],
  ['中国哲学书电子化计划（先秦两汉、二十四史原文）', 'https://ctext.org/zhs'],
  ['故宫博物院', 'https://www.dpm.org.cn'],
  ['中国国家博物馆', 'https://www.chnmuseum.cn'],
  ['地图底图：Apache ECharts 4.9.0 中国地图', 'https://echarts.apache.org']
];
const SHI = ['史記','漢書','後漢書','三國志','晉書','宋書','南齊書','梁書','陳書','魏書','北齊書','周書','隋書','南史','北史','舊唐書','新唐書','舊五代史','新五代史','宋史','遼史','金史','元史','明史','清史稿'];
$('srcBody').innerHTML = `
<h3>本页收录范围</h3>
<div class="scroll"><table><thead><tr><th>内容</th><th>数量</th><th>说明</th></tr></thead><tbody>
<tr><td>朝代与时期</td><td>${DYN.length}</td><td>含传说时代、春秋、战国、十六国、十国，以及1949年后两岸政府</td></tr>
<tr><td>君主与领导人</td><td>${RL.length}</td><td>夏商周历代王、秦至清全部皇帝（含南明、辽、西夏、金）、民国与中华人民共和国主要领导人</td></tr>
<tr><td>历史大事</td><td>${EV.length}</td><td>政治、战争、文化、科技、经济、外交六类</td></tr>
<tr><td>历史名人</td><td>${PP.length}</td><td>名臣宰相、将领、思想家、文学家诗人、科学艺术、其他人物</td></tr>
<tr><td>法律、制度与新措施</td><td>${DYN.reduce((a, d) => a + (EX[d.id]?.law.length || 0) + (EX[d.id]?.neo.filter(t => t !== '—').length || 0), 0)}</td><td>各朝代的法典、官制与改革</td></tr>
<tr><td>同时期世界大事</td><td>${DYN.reduce((a, d) => a + (EX[d.id]?.world.length || 0), 0)}</td><td>用于“中外对照”</td></tr>
<tr><td>古今地名</td><td>${Object.keys(PL).length}</td><td>历代都城与重要城市的古称和今地</td></tr>
</tbody></table></div>
<div class="note">较简略的部分：春秋战国各诸侯国、十六国、十国、西辽只收录代表性君主（每国创立者或最重要的君主），未逐一列出全部国君；夏朝和商朝大部分君主的在位年份没有可靠记载，标为“年代不详”。</div>
<h3>年代说明</h3>
<ul>
<li>夏、商、西周年代采用“夏商周断代工程”（2000年）的结论：夏约前2070—前1600，商约前1600—前1046，西周前1046—前771。学术界对此仍有争论。</li>
<li>公元前841年（共和元年）是中国历史上有确切纪年的开始。</li>
<li>本页以公历年份记录。古代以农历纪年，岁末发生的事件换算成公历可能跨到下一年（如澶渊之盟订于1004年农历十二月，即公历1005年1月），不同资料的写法因此可能相差一年。</li>
<li>两度在位的君主（如唐中宗、唐睿宗、明英宗）在本页列为一条，起止年取首尾，具体分段写在简介里。</li>
<li>“地图”标签里的疆域是以今日省区为单位的示意图，帮助理解大致范围；精确的历代疆域请参考谭其骧主编的《中国历史地图集》。</li>
<li>“影像”链接会打开百度图片、维基共享资源、哔哩哔哩和 YouTube 的搜索结果，图片和视频来自这些网站，不在本页内。</li>
<li>1949年以后两岸分治，本页分别按时间记录两边的历任领导人，不涉及政治立场。</li>
</ul>
<h3>资料链接（点开阅读原文）</h3>
<ul class="srcs">${SRC.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>
<h3>二十四史与《清史稿》原文（维基文库）</h3>
<div class="chips">${SHI.map(s => `<a class="chip" style="text-decoration:none;color:var(--ink)" href="https://zh.wikisource.org/w/index.php?search=${enc(s)}&go=Go" target="_blank" rel="noopener">${esc(s)}</a>`).join('')}</div>
<h3>使用方法</h3>
<ul><li>每个弹窗底部都有“维基百科”“百度百科”“网上搜索”按钮，可直接跳转到该朝代、君主或事件的详细条目。</li><li>弹窗里点朝代名、君主名或事件，可继续深入阅读；“返回”回到上一项。</li><li>右上角可切换深色模式，默认为浅色。</li></ul>`;

// ===== 弹窗 =====
const hist = [];
const modal = $('modal'), body = $('mbody');
const setHead = (title, c) => { $('mttl').textContent = title; $('shead').style.borderTopColor = c; $('mBack').disabled = hist.length < 2; $('mBack').style.visibility = hist.length < 2 ? 'hidden' : 'visible'; };
const rChip = r => `<button type="button" class="chip" data-r="${r.i}">${esc(short(r.t))}<span class="small"> ${esc(span(r.s, r.e, r.ap, PRESENT.has(r.dy)))}</span></button>`;
const eChip = e => `<button type="button" class="chip" data-e="${e.i}">${esc(evYear(e))} ${esc(e.t)}</button>`;
const render = ([type, id]) => {
  if (type === 'd') {
    const d = D[id], rs = byDyn(id), es = EV.filter(e => e.dy === id), idx = DYN.indexOf(d);
    setHead(d.full, col(d));
    body.innerHTML = `<h2>${esc(d.full)}</h2><div class="sub">${esc(G[d.g].n)} · ${esc(span(d.s, d.e, d.approx, PRESENT.has(d.id)))}（${d.approx ? '约' : ''}${dYears(d)}年）</div>
<div class="facts"><div class="w"><span>都城</span>${esc(d.cap)}</div><div><span>${PRESENT.has(d.id) ? '首任领导人' : '开国君主'}</span>${esc(d.f)}</div><div><span>${PRESENT.has(d.id) ? '现任领导人' : '末代君主'}</span>${esc(d.l)}</div><div><span>国祚</span>${d.approx ? '约' : ''}${dYears(d)}年</div><div><span>本页收录君主</span>${rs.length}位</div></div>
<p>${esc(d.d)}</p><h3>要点</h3><ul>${d.h.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${dynExtra(d)}
${rs.length ? `<h3>君主（${rs.length}位）</h3><div class="chips">${rs.map(rChip).join('')}</div>` : ''}
${es.length ? `<h3>相关大事（${es.length}件）</h3><div class="chips">${es.map(eChip).join('')}</div>` : ''}
${links(d.q)}<div class="nav2"><button type="button" data-d="${DYN[idx - 1]?.id || ''}" ${idx ? '' : 'disabled'}>‹ ${esc(DYN[idx - 1]?.n || '')}</button><button type="button" data-d="${DYN[idx + 1]?.id || ''}" ${idx < DYN.length - 1 ? '' : 'disabled'}>${esc(DYN[idx + 1]?.n || '')} ›</button></div>`;
  } else if (type === 'r') {
    const r = RL[id], d = D[r.dy], sib = byDyn(r.dy), k = sib.indexOf(r), pv = sib[k - 1], nx = sib[k + 1];
    const eras = r.era ? r.era.split('、') : [];
    const rEnd = r.e ?? (PRESENT.has(r.dy) ? NOW : r.s);
    const same = r.s != null ? EV.filter(e => e.s >= r.s && e.s <= rEnd && (e.dy === r.dy || D[e.dy].g === d.g)) : EV.filter(e => e.dy === r.dy);
    setHead(r.t, col(d));
    body.innerHTML = `<h2>${esc(r.t)}</h2><div class="sub">${esc(r.n)} · <button type="button" class="chip" data-d="${d.id}">${esc(d.full)}</button></div>
<div class="facts"><div><span>${PRESENT.has(r.dy) || ['roc'].includes(r.dy) ? '任期' : '在位'}</span>${esc(span(r.s, r.e, r.ap, PRESENT.has(r.dy)))}</div><div><span>时长</span>${esc(reignTxt(r) || '不详')}</div>
<div class="w"><span>${['roc','roctw','prc'].includes(r.dy) ? '纪年' : '年号'}</span>${eras.length ? esc(r.era) : '无年号或不详'}</div><div><span>本朝第几位</span>第${k + 1}位（共${sib.length}位）</div><div><span>姓名</span>${esc(r.n)}</div></div>
<p>${esc(r.note)}</p>
${same.length ? `<h3>在位期间的大事</h3><div class="chips">${same.slice(0, 16).map(eChip).join('')}</div>` : ''}
${links(r.q)}<div class="nav2"><button type="button" data-r="${pv ? pv.i : ''}" ${pv ? '' : 'disabled'}>‹ 前任${pv ? '：' + esc(short(pv.t)) : ''}</button><button type="button" data-r="${nx ? nx.i : ''}" ${nx ? '' : 'disabled'}>继任${nx ? '：' + esc(short(nx.t)) : ''} ›</button></div>`;
  } else if (type === 'p') {
    const p = PP[id], d = D[p.dy], sib = PP.filter(x => x.dy === p.dy);
    setHead(p.n, CATC[p.c]);
    body.innerHTML = `<h2>${esc(p.n)}</h2><div class="sub">${esc(CATN[p.c])} · ${esc(p.r)} · <button type="button" class="chip" data-d="${d.id}">${esc(d.full)}</button></div>
<p>${esc(p.d)}</p>
<h3>同朝代名人</h3><div class="chips">${sib.filter(x => x !== p).map(x => `<button type="button" class="chip" data-p="${x.i}">${esc(x.n)}</button>`).join('')}</div>
<h3>资料</h3>${links(p.n.split(/[、，]/)[0])}<h3>影像（图片与纪录片）</h3>${media(p.n.split(/[、，]/)[0])}`;
  } else {
    const e = EV.find(x => x.i == id), d = D[e.dy], k = EV.indexOf(e), pv = EV[k - 1], nx = EV[k + 1];
    const ys = e.s, ye = e.e ?? e.s;
    const who = RL.filter(r => r.s != null && (r.e != null || PRESENT.has(r.dy)) && r.s <= ye && (r.e ?? NOW) >= ys && r.dy !== 'legend' && !(r.dy === 'wzhou' && r.s == null));
    setHead(e.t, col(d));
    body.innerHTML = `<h2>${esc(e.t)}</h2><div class="sub">${esc(evYear(e))} · ${esc(e.c)} · <button type="button" class="chip" data-d="${d.id}">${esc(d.full)}</button></div>
<p>${esc(e.d)}</p>
${who.length ? `<h3>当时在位的君主</h3><div class="chips">${who.slice(0, 14).map(rChip).join('')}</div>` : ''}
${links(e.q)}<h3>影像（图片与纪录片）</h3>${media(e.q)}<div class="nav2"><button type="button" data-e="${pv ? pv.i : ''}" ${pv ? '' : 'disabled'}>‹ 上一件</button><button type="button" data-e="${nx ? nx.i : ''}" ${nx ? '' : 'disabled'}>下一件 ›</button></div>`;
  }
  body.scrollTop = 0;
  if (miniChart) { miniChart.dispose(); miniChart = null; }
  const mm = $('miniMap');
  if (mm) loadEC().then(() => { if (!document.body.contains(mm)) return; miniChart = echarts.init(mm); miniChart.setOption(mapOpt(mm.dataset.id, true)); $('miniLoad')?.classList.add('off'); }).catch(() => { const l = $('miniLoad'); if (l) l.textContent = '地图加载失败'; });
};
const open = (type, id) => {
  if (id === '' || id == null) return;
  hist.push([type, id]); render(hist[hist.length - 1]);
  if (!modal.classList.contains('on')) { modal.classList.add('on'); document.body.style.overflow = 'hidden'; $('mClose').focus({preventScroll: true}); }
};
const close = () => { if (miniChart) { miniChart.dispose(); miniChart = null; } modal.classList.remove('on'); hist.length = 0; document.body.style.overflow = ''; };
$('mClose').onclick = close;
$('mBack').onclick = () => { if (hist.length > 1) { hist.pop(); render(hist[hist.length - 1]); } };
modal.addEventListener('click', e => { if (e.target === modal) close(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('on')) close(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-d],[data-r],[data-e],[data-p]'); if (!b || b.disabled) return;
  if (b.dataset.p !== undefined) open('p', +b.dataset.p);
  else if (b.dataset.d !== undefined) open('d', b.dataset.d);
  else if (b.dataset.r !== undefined) open('r', b.dataset.r === '' ? '' : +b.dataset.r);
  else open('e', b.dataset.e === '' ? '' : +b.dataset.e);
});

// ===== 地图 =====
const PROVS = ['北京','天津','河北','山西','内蒙古','辽宁','吉林','黑龙江','上海','江苏','浙江','安徽','福建','江西','山东','河南','湖北','湖南','广东','广西','海南','重庆','四川','贵州','云南','西藏','陕西','甘肃','青海','宁夏','新疆','台湾','香港','澳门'];
const PAL = ['#f4a3a3','#f7c58b','#f3e38b','#b9e3a1','#9fd8d0','#a6c8f0','#c8b5ec','#f2b3d6','#e8c9a0','#b7d7f5'];
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
let ecP = null, mapChart = null, miniChart = null, mapSel = '';
const loadScript = src => new Promise((res, rej) => { const t = document.createElement('script'); t.src = src; t.onload = res; t.onerror = rej; document.head.appendChild(t); });
const loadEC = () => ecP || (ecP = (window.echarts ? Promise.resolve() : loadScript('lib/echarts.min.js')).then(() => loadScript('lib/china.js')));
const provSet = list => { const s = new Set(list || []); if (s.has('广东')) { s.add('香港'); s.add('澳门'); } return s; };
const mapOpt = (id, mini) => {
  const dark = document.documentElement.classList.contains('dark');
  const base = dark ? '#2b2f33' : '#ebe7e0', txt = dark ? '#f1ece3' : '#1c1a17';
  let regions, pts = [];
  if (!id) {
    regions = PROVS.map((p, i) => ({name: p, itemStyle: {areaColor: PAL[i % PAL.length]}}));
    pts = [{name: '北京', value: [116.40, 39.90], jin: '首都'}];
  } else {
    const d = D[id], x = EX[id] || {}, c = col(d), core = provSet(x.prov), loose = provSet(x.loose);
    regions = PROVS.map(p => ({name: p, itemStyle: {areaColor: core.has(p) ? rgba(c, .85) : loose.has(p) ? rgba(c, .32) : base}}));
    pts = (x.cap || []).filter(k => PL[k]).map(k => ({name: k, value: [PL[k][1], PL[k][2]], jin: PL[k][0]}));
  }
  return {
    animation: false,
    tooltip: {trigger: 'item', confine: true, formatter: p => p.componentType === 'series' ? `${esc(p.name)}<br>今：${esc(p.data.jin)}` : esc(p.name)},
    geo: {map: 'china', roam: false, top: mini ? 6 : 10, bottom: mini ? 6 : 10, left: 4, right: 4,
      label: {show: !id && !mini, fontSize: 10, color: '#333'},
      itemStyle: {areaColor: base, borderColor: dark ? '#555' : '#ffffff', borderWidth: 0.8},
      emphasis: {label: {show: true, color: '#000'}, itemStyle: {areaColor: '#ffd666'}},
      regions},
    series: [{type: 'effectScatter', coordinateSystem: 'geo', data: pts, symbolSize: mini ? 8 : 11, rippleEffect: {scale: 3, brushType: 'stroke'},
      itemStyle: {color: '#b8281f'}, zlevel: 2,
      label: {show: true, position: 'right', fontSize: mini ? 10 : 12, color: txt, backgroundColor: dark ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.85)', padding: [2, 4], borderRadius: 4,
        formatter: p => p.data.name.replace(/（.*?）/, '') + (id ? '\n今' + p.data.jin.replace(/（.*?）/, '') : '')}}]
  };
};
const provDyn = name => DYN.filter(d => provSet(EX[d.id]?.prov).has(name) || provSet(EX[d.id]?.loose).has(name));
const mapInfo = () => {
  const el = $('mapInfo');
  if (!mapSel) { el.innerHTML = `<div class="minfo" style="--c:#b8281f"><h4>今日中国</h4><div class="small">34个省级行政区：23个省、5个自治区、4个直辖市、2个特别行政区（各省颜色仅为区分）</div><p class="small">点地图上的省份，查看哪些朝代曾统治这里。</p><div id="provPick"></div></div>`; return; }
  const d = D[mapSel], x = EX[mapSel] || {};
  el.innerHTML = `<div class="minfo" style="--c:${col(d)}"><h4>${esc(d.full)}</h4><div class="small">${esc(span(d.s, d.e, d.approx, PRESENT.has(d.id)))} · 都城：${esc(d.cap)}</div><p>${esc(x.ext || '')}</p>
${(x.cap || []).length ? `<div class="pl">${x.cap.map(k => `<span><b>${esc(k)}</b> → 今${esc(PL[k][0])}</span>`).join('')}</div>` : ''}
<div class="small">核心区（今）：${esc([...provSet(x.prov)].join('、') || '—')}${(x.loose || []).length ? '；羁缠或控制较松：' + esc(x.loose.join('、')) : ''}</div>
<div class="nav2"><button type="button" data-d="${d.id}">阅读${esc(d.n)}详情</button></div><div id="provPick"></div></div>`.replace('羁缠', '羁縻');
};
const drawMapTab = () => {
  if (!$('mapChips').dataset.ok) {
    $('mapChips').dataset.ok = 1;
    $('mapChips').innerHTML = `<button type="button" class="chip sel" data-m="">今日中国</button>` + DYN.map(d => `<button type="button" class="chip" data-m="${d.id}">${esc(d.n)}</button>`).join('');
    $('mapChips').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; e.stopPropagation(); selMap(b.dataset.m); });
  }
  mapInfo();
  loadEC().then(() => {
    $('mapLoading').classList.add('off');
    if (!mapChart) {
      mapChart = echarts.init($('map'));
      const pick = name => { if (!name || !PROVS.includes(name)) return; const ds = provDyn(name);
        const pp = $('provPick'); if (pp) pp.innerHTML = `<h3>${esc(name)}：曾属于这些朝代（${ds.length}个）</h3><div class="chips">${ds.map(d => `<button type="button" class="chip" data-d="${d.id}">${esc(d.n)}</button>`).join('')}</div>`; };
      mapChart.on('click', p => { if (p.componentType === 'geo' || p.componentType === 'series') pick(p.name); });
      addEventListener('resize', () => mapChart && mapChart.resize());
    }
    mapChart.setOption(mapOpt(mapSel), true);
    mapChart.resize();
  }).catch(() => { $('mapLoading').textContent = '地图加载失败，请稍后刷新页面'; });
};
const selMap = id => { mapSel = id; for (const b of $('mapChips').children) b.classList.toggle('sel', b.dataset.m === id); drawMapTab(); };
const plUse = {};
for (const d of DYN) for (const k of EX[d.id]?.cap || []) (plUse[k] = plUse[k] || []).push(d);
$('plTable').tBodies[0].innerHTML = Object.keys(PL).map(k => `<tr><td class="name"><b>${esc(k)}</b></td><td>${esc(PL[k][0])}</td><td>${(plUse[k] || []).map(d => `<button type="button" class="chip" data-d="${d.id}">${esc(d.n)}</button>`).join(' ')}</td></tr>`).join('');
// 朝代弹窗扩展
const dynExtra = d => {
  const x = EX[d.id] || {}, ps = PP.filter(p => p.dy === d.id);
  return `<div class="sec"><h3>疆域地图</h3><div class="mapbox"><div id="miniMap" class="mapel mini" data-id="${d.id}"></div><div class="maploading" id="miniLoad">地图加载中…</div></div><p class="small">${esc(x.ext || '')}</p>
${(x.cap || []).length ? `<div class="pl">${x.cap.map(k => `<span><b>${esc(k)}</b> → 今${esc(PL[k][0])}</span>`).join('')}</div>` : ''}</div>
${ps.length ? `<div class="sec"><h3>名人堂（${ps.length}位）</h3>${PCATS.filter(c => ps.some(p => p.c === c)).map(c => `<div class="small" style="margin-top:6px">${esc(CATN[c])}</div><div class="chips">${ps.filter(p => p.c === c).map(p => `<button type="button" class="chip" data-p="${p.i}">${esc(p.n)}</button>`).join('')}</div>`).join('')}</div>` : ''}
${(x.law || []).length ? `<div class="sec"><h3>法律与制度</h3><ul>${x.law.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
${(x.neo || []).filter(t => t !== '—').length ? `<div class="sec"><h3>新措施与改革</h3><ul>${x.neo.filter(t => t !== '—').map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
${(x.world || []).length ? `<div class="sec"><h3>同时期的世界</h3><ul>${x.world.map(([y, t]) => `<li><b>${esc(fy(y))}</b> ${esc(t)}</li>`).join('')}</ul></div>` : ''}
<div class="sec"><h3>影像（图片与纪录片）</h3>${media(d.q)}</div>`;
};

// ===== 名人堂 =====
let pcat = '';
$('pd').innerHTML = '<option value="">全部朝代</option>' + DYN.filter(d => PP.some(p => p.dy === d.id)).map(d => `<option value="${d.id}">${esc(d.full)}</option>`).join('');
const drawPcats = () => { $('pcats').innerHTML = ['', ...PCATS].map(c => `<button type="button" class="chip${c === pcat ? ' sel' : ''}" data-pc="${c}" aria-pressed="${c === pcat}">${c ? esc(CATN[c]) : '全部类别'}</button>`).join(''); };
const drawPeople = () => {
  const q = $('pq').value.trim(), dy = $('pd').value;
  const list = PP.filter(p => (!pcat || p.c === pcat) && (!dy || p.dy === dy) && (!q || (p.n + p.r + p.d + D[p.dy].n).includes(q)));
  $('pcount').textContent = `共 ${list.length} 位`;
  let h = '', cur = '';
  for (const p of list) { if (p.dy !== cur) { if (cur) h += '</div>'; cur = p.dy; const d = D[cur]; h += `<div class="ghead" style="--c:${col(d)}">${esc(d.full)}</div><div class="pgrid">`; }
    h += `<button type="button" class="pcard" style="--c:${CATC[p.c]}" data-p="${p.i}"><div class="pn">${esc(p.n)}<span class="tag">${esc(CATN[p.c])}</span></div><div class="pr">${esc(p.r)}</div><div class="pd">${esc(p.d)}</div></button>`; }
  if (cur) h += '</div>';
  $('pList').innerHTML = h || '<p class="small">没有找到匹配的人物。</p>';
};
$('pcats').addEventListener('click', e => { const b = e.target.closest('[data-pc]'); if (!b) return; pcat = b.dataset.pc; drawPcats(); drawPeople(); });
$('pq').addEventListener('input', drawPeople); $('pd').addEventListener('input', drawPeople);
drawPcats(); drawPeople();

// ===== 中外对照 =====
$('worldList').innerHTML = DYN.filter(d => (EX[d.id]?.world || []).length).map(d => `<div class="wrow"><button type="button" class="cn" style="--c:${col(d)}" data-d="${d.id}"><b>${esc(d.n)}</b><span>${esc(span(d.s, d.e, d.approx, PRESENT.has(d.id)))}</span></button><ul>${EX[d.id].world.map(([y, t]) => `<li><i>${esc(fy(y))}</i>${esc(t)}</li>`).join('')}</ul></div>`).join('');

show(location.hash.slice(1));
}
