/* ================= state ================= */
const STATE = { co:"AAPL", view:"overview", pIdx:4, val:null, pinned:null, peers:null };
let HOLD = {};
let THEME = "ivory";
const THEMES = ["ivory","slate","green","dark"];
function setTheme(v){ if(THEMES.includes(v)){THEME=v;render();} }
const VIEWS = [
 ["overview","navOverview","◎"],["daily","navDaily","↻"],["universe","navUniverse","⌕"],["business","navBusiness","◇"],["munger","navMunger","✳"],["adaptive","navAdaptive","◈"],["stmts","navStmts","⇌"],["framework","navFramework","◆"],
 ["metrics","navMetrics","▦"],["segments","navSegments","◧"],["valuation","navValuation","∑"],
 ["inflation","navInflation","↯"],["capital","navCapital","⇄"],["quality","navQuality","⚑"],
 ["peers","navPeers","⊞"],["data","navData","⬚"],["glossary","navGlossary","𝑓"]
];

/* ================= persistence (storage may be unavailable in a sandboxed frame) ====== */
const MEM = {};
const LS = {
  get(k){ try{ return localStorage.getItem(k); }catch(e){ return MEM[k]??null; } },
  set(k,v){ try{ localStorage.setItem(k,v); }catch(e){ MEM[k]=v; } }
};
function loadCustom(){ try{ return JSON.parse(LS.get("bfwCos")||"{}"); }catch(e){ return {}; } }
function saveCustom(o){ LS.set("bfwCos", JSON.stringify(o)); }
function allCos(){ return Object.assign({}, DB, loadCustom()); }
function getCo(k){ const a=allCos(); return a[k] || a[Object.keys(a)[0]]; }
function loadPrefs(){ try{
   const p=JSON.parse(LS.get("bfwPrefs")||"{}");
   if(p.lang!==undefined) LANG=p.lang;
   if(THEMES.includes(p.theme)) THEME=p.theme;
   if(p.co) STATE.co=p.co;
   Object.assign(S, p.S||{});
   if(p.prices) PRICES = p.prices;
   if(p.hold) HOLD = p.hold;
   if(p.peers) STATE.peers = p.peers;
 }catch(e){} }
let PRICES = {};
function savePrefs(){ LS.set("bfwPrefs", JSON.stringify({lang:LANG, theme:THEME, co:STATE.co, S, prices:PRICES, hold:HOLD, peers:STATE.peers})); }

/* ================= render ================= */
function activeCo(){
  const co = JSON.parse(JSON.stringify(getCo(STATE.co)));
  if(PRICES[STATE.co]!==undefined){ co.price = PRICES[STATE.co]; co.priceNote=0; }
  return co;
}
function activeCoFor(k){
  const co = JSON.parse(JSON.stringify(getCo(k)));
  if(PRICES[k]!==undefined){ co.price = PRICES[k]; co.priceNote=0; }
  return co;
}
function render(){
  document.documentElement.dataset.theme=THEME;
  document.documentElement.lang=ZH()?"zh-CN":"en";
  const co = activeCo();
  if(STATE.pIdx >= co.p.length) STATE.pIdx = co.p.length-1;
  const m  = compute(co);
  STATE.val = STATE.val && STATE.valCo===STATE.co ? STATE.val : (STATE.valCo=STATE.co, defaultVal(co,m));
  document.getElementById("sidebar").innerHTML = sidebarHtml(co);
  document.getElementById("topbar").innerHTML  = topbarHtml(co,m);
  const body = {
    overview:viewOverview, daily:viewDaily, universe:viewUniverse, business:viewBusiness, munger:viewMunger, adaptive:viewAdaptive, stmts:viewStatements, framework:viewFramework, metrics:viewMetrics,
    valuation:viewValuation, capital:viewCapital, quality:viewQuality, data:viewData,
    segments:viewSegments, inflation:viewInflation, peers:viewPeers,
    glossary:()=>viewGlossary()
  }[STATE.view] || viewOverview;
  const banner = `<div class="sbanner"><span>${bi("开发预览 · 原始快照及手动数据尚未独立核验；股价可能为示例。每日数据请查看每日官方数据页面。","Development preview · Original snapshots and manual data are not independently verified; prices may be samples. See Daily official-source data for update status.")}</span><span class="spacer"></span><button class="btn sm" onclick="go('data')">${bi("数据状态","Data status")}</button></div>`;
  document.getElementById("content").innerHTML = `<div class="page fadein">${banner}${body(co,m)}</div>`;
  wireLinks();
  document.getElementById("content").scrollTop = 0;
  savePrefs();
}
function go(v){ STATE.view=v; closeNav(); render(); }
function toggleNav(){ const sb=document.getElementById("sidebar"), bd=backdrop();
  const open=!sb.classList.contains("open");
  sb.classList.toggle("open",open); bd.classList.toggle("on",open); }
function closeNav(){ const sb=document.getElementById("sidebar"); if(sb) sb.classList.remove("open");
  const bd=document.getElementById("bfwBackdrop"); if(bd) bd.classList.remove("on"); }
function backdrop(){ let b=document.getElementById("bfwBackdrop");
  if(!b){ b=document.createElement("div"); b.className="backdrop"; b.id="bfwBackdrop";
    b.onclick=closeNav; document.body.appendChild(b); } return b; }

function topbarHtml(co,m){
  const pxLbl = co.priceNote? (ZH()?"示例价格":"sample price") : (ZH()?"你设定的价格":"your price");
  return `<button class="btn sm" id="menuBtn" onclick="toggleNav()" style="padding:5px 9px;font-size:14px;line-height:1">☰</button>
    <div class="brand"><div class="bmark">B</div>
      <div><div class="btxt">${t("appTitle")}</div><div class="bsub">${t("appSub")}</div></div></div>
    <span class="spacer"></span>
    <div style="display:flex;align-items:center;gap:7px;font-size:11px;color:var(--tx3)">
      <span>${t("price")}</span>
      <button class="btn sm" onclick="editPrice()" style="font-family:var(--mono);${co.priceNote?"border-color:var(--warn);color:var(--warn)":""}">
        ${co.sym}${fmtN(co.price,2)} <span style="opacity:.6">${pxLbl}</span> ✎</button>
    </div>
    <select class="theme-select" aria-label="${bi('界面主题','Theme')}" onchange="setTheme(this.value)">${THEMES.map((v,i)=>`<option value="${v}" ${THEME===v?'selected':''}>${bi(['象牙白','商务蓝','森林绿','深色'][i],['Ivory','Slate','Forest','Dark'][i])}</option>`).join('')}</select>
    <div class="seg"><button class="${LANG===0?"on":""}" onclick="setLang(0)">中文</button>
      <button class="${LANG===1?"on":""}" onclick="setLang(1)">EN</button></div>`;
}
function sidebarHtml(co){
  const cos = allCos();
  return `<div class="sb-sec"><div class="sb-lbl">${t("company")}</div>
    <div class="cpick">
      <button class="cpick-btn" onclick="togglePick(event)">
        <div class="cv"><span class="tk">${co.ticker}</span><span class="nm">${ZH()?co.zh:co.en}</span></div>
        <span class="ar">▼</span></button>
      <div class="cpick-pop" id="cpop">
        <input class="cpick-search" id="cpsearch" placeholder="${t("searchCo")}" oninput="filterCos(this.value)" onkeydown="pickKey(event)">
        <div class="cpick-list" id="cplist">${coOpts(cos,"")}</div>
        <div class="cpick-add">${t("addCo")}</div>
      </div>
    </div>
    <div style="margin-top:9px;display:flex;gap:5px;flex-wrap:wrap">
      <span class="chip ${"wn"}" style="font-size:9.5px">${ZH()?"待独立核验":"Not audited"}</span>
      <span class="chip nt" style="font-size:9.5px">${co.cur}</span>
      <span class="chip nt" style="font-size:9.5px">${ZH()?"财年":"FY"} ${ZH()?co.fyEnd.zh:co.fyEnd.en}</span>
    </div>
  </div>
  <div class="sb-sec"><div class="sb-lbl">${t("period")}</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px">${co.p.map((p,i)=>
      `<button class="btn sm ${i===STATE.pIdx?"pri":""}" onclick="setP(${i})" style="padding:3px 8px;font-size:10.5px">${p}</button>`).join("")}</div>
  </div>
  <nav class="nav">${VIEWS.map(v=>
    `<button class="nav-item ${STATE.view===v[0]?"on":""}" onclick="go('${v[0]}')"><span class="ic">${v[2]}</span>${t(v[1])}</button>`).join("")}</nav>
  <div style="padding:11px 13px;border-top:1px solid var(--line);font-size:9.5px;color:var(--tx4);line-height:1.6">
    ${t("snapshot")} · ${SNAPSHOT_DATE}<br>${ZH()?"非投资建议":"Not investment advice"}</div>`;
}
function coOpts(cos,q){
  const ks=Object.keys(cos).filter(k=>{
    if(!q) return true; const c=cos[k]; const s=(k+" "+c.zh+" "+c.en).toLowerCase();
    return s.includes(q.toLowerCase());
  });
  if(!ks.length) return `<div style="padding:13px;font-size:11.5px;color:var(--tx3);text-align:center">${ZH()?"按 Enter 从数据源拉取":"Press Enter to fetch"}</div>`;
  return ks.map((k,i)=>{ const c=cos[k];
    return `<button class="cpick-opt ${k===STATE.co?"hl":""}" onclick="setCo('${k}')">
      <span class="tk">${c.ticker}</span><span class="nm">${ZH()?c.zh:c.en}</span>
      <span class="bd">${c.sector==="operating"?(ZH()?"经营":"Op"):(ZH()?"保险":"Ins")}</span></button>`;}).join("");
}
function togglePick(e){ e.stopPropagation(); const p=document.getElementById("cpop");
  p.classList.toggle("open"); if(p.classList.contains("open")) document.getElementById("cpsearch").focus(); }
function filterCos(q){ document.getElementById("cplist").innerHTML = coOpts(allCos(), q); }
function pickKey(e){ if(e.key==="Enter"){ const v=e.target.value.trim().toUpperCase(); if(!v) return;
  if(allCos()[v]){ setCo(v); } else { STATE.view="universe"; render(); const f=document.getElementById("universeQ"); if(f){ f.value=v;renderUniverse(v); } } } }
function setCo(k){ STATE.co=k; STATE.val=null; const c=getCo(k); STATE.pIdx=c.p.length-1; closeNav(); render(); }
function setP(i){ STATE.pIdx=i; render(); }
function setLang(l){ LANG=l; render(); }
const NUM_ASSUMP = ["mcPct","inflation","assetLife","ltTax","opCashPct","roiicWindow"];
function setAssump(k,v){ S[k] = NUM_ASSUMP.includes(k)? parseFloat(v) : v; render(); }
function togglePeer(k){
  const all=allCos();
  let sel=(STATE.peers&&STATE.peers.length)? STATE.peers.slice() : Object.keys(all).slice(0,5);
  sel = sel.includes(k)? sel.filter(x=>x!==k) : sel.concat([k]);
  if(!sel.length) sel=[k];
  if(sel.length>6) sel=sel.slice(-6);
  STATE.peers=sel; render();
}
function holdList(){
  const co=getCo(STATE.co);
  if(!HOLD[STATE.co]) HOLD[STATE.co] = JSON.parse(JSON.stringify(co.holdings||[]));
  return HOLD[STATE.co];
}
function setHold(k,f,v){
  const h=holdList(); if(!h[k]) return;
  const num = parseFloat(String(v).replace(/[,%\s]/g,""));
  h[k][f] = isFinite(num)? (f==="own" && num>1 ? num/100 : num) : null;
  render();
}
function addHold(){
  const h=holdList();
  h.push({zh:"新持仓", en:"New holding", own:null, ni:null, div:null, src:""});
  render();
}
function valChange(k,v){ const V=STATE.val;
  if(k==="scen"||k==="base") V[k]=v;
  else if(k==="mcPct") S.mcPct=parseFloat(v);
  else V[k]=parseFloat(v);
  render(); }
function modal(title, bodyHtml, onOk, okLabel){
  let box=document.getElementById("bfwModal");
  if(!box){ box=document.createElement("div"); box.className="modal"; box.id="bfwModal"; document.body.appendChild(box); }
  box.innerHTML=`<div class="modal-box" style="max-width:460px"><div class="modal-hd"><h3>${title}</h3>
      <button class="btn sm" onclick="closeModal()">✕</button></div>
    <div class="modal-bd">${bodyHtml}</div>
    <div class="modal-ft"><button class="btn" onclick="closeModal()">${t("close")}</button>
      <button class="btn pri" id="bfwModalOk">${okLabel||t("saveData")}</button></div></div>`;
  box.classList.add("on");
  box.onclick = e => { if(e.target===box) closeModal(); };
  document.getElementById("bfwModalOk").onclick = ()=>{ if(onOk()!==false) closeModal(); };
  const f=box.querySelector("input"); if(f){ f.focus(); f.select();
    f.onkeydown = e => { if(e.key==="Enter") document.getElementById("bfwModalOk").click(); }; }
}
function closeModal(){ const b=document.getElementById("bfwModal"); if(b) b.classList.remove("on"); }
function editPrice(){
  const co=activeCo();
  const hint = co.adr
    ? (ZH()?`以台股普通股（2330）价格输入，单位 NT$。当前换算的 ADR 价格约 $${(co.price/co.adr.fx*co.adr.ratio).toFixed(0)}。`
           :`Enter the local ordinary-share price (TWSE 2330) in NT$. That currently implies an ADR around $${(co.price/co.adr.fx*co.adr.ratio).toFixed(0)}.`)
    : (ZH()?"估值页、所有者收益率与安全边际都会随之更新。":"The valuation page, owner-earnings yield and margin of safety all update with it.");
  modal(`${co.ticker} · ${t("price")} (${co.cur})`,
    `<input class="inp" id="pxIn" type="number" step="any" value="${co.price}" style="font-size:19px;padding:11px">
     <p style="font-size:11px;color:var(--tx3);margin-top:9px;line-height:1.65">${hint}</p>`,
    ()=>{ const v=parseFloat(document.getElementById("pxIn").value);
          if(!isFinite(v)||v<=0) return false;
          PRICES[STATE.co]=v; render(); });
}

/* ================= cross-statement linkage ================= */
let TIP=null, LIT=[];
function tipEl(){ if(!TIP){ TIP=document.createElement("div"); TIP.className="lnk-tip"; document.body.appendChild(TIP);} return TIP; }
function clearLinks(force){
  if(STATE.pinned && !force) return;
  const w=document.getElementById("stmtWrap");
  if(w){ w.classList.remove("active"); const s=document.getElementById("stmtSvg"); if(s) s.innerHTML=""; }
  LIT.forEach(e=>e.classList.remove("lit","src")); LIT=[];
  if(TIP) TIP.classList.remove("on");
}
function showLinks(gid, hubEl, evt){
  const G=LINKS[gid]; if(!G) return;
  clearLinks(true);
  const w=document.getElementById("stmtWrap");
  const nodes=[];
  if(w){
    w.classList.add("active");
    G.m.forEach(([st,k,role])=>{
      const el=w.querySelector(`tr[data-id="${st}.${k}"]`);
      if(el){ el.classList.add("lit"); if(role) el.classList.add("src"); LIT.push(el); nodes.push({el,st,k}); }
    });
    drawLines(w, nodes, hubEl && hubEl.closest && hubEl.closest("tr") ? hubEl.closest("tr") : (nodes[0]&&nodes[0].el));
  }
  /* tooltip */
  const tp=tipEl();
  const stName={is:t("incomeStatement"),bs:t("balanceSheet"),cf:t("cashFlow")};
  const chips=G.m.map(([st,k])=>{
    const r=ROWS[st].find(x=>x.k===k); if(!r) return "";
    return `<span class="pz ${st}">${rowZh(r)}</span>`;
  }).join("");
  const note = ZH()? G.nz : (G.ne||G.nz);
  tp.innerHTML = `<div class="tt"><span style="width:7px;height:7px;border-radius:50%;background:var(--gold);display:inline-block"></span>${ZH()?G.zh:G.en}</div>
    <div class="te">${G.m.map(x=>x[0]).filter((v,i,a)=>a.indexOf(v)===i).map(s=>stName[s]).join(" ⇄ ")}</div>
    <div class="tb">${ZH()?G.bz:G.be}</div>
    ${G.eq?`<div class="teq">${ZH()?G.eq:(G.eqe||G.eq)}</div>`:""}
    <div class="tpath">${chips}</div>
    ${note?`<div class="tn">⚑ ${note}</div>`:""}
    ${!w?`<div class="tn" style="color:var(--acc2)">→ ${ZH()?"点击在「三表联动」中查看连线":"Click to see the lines on Linked Statements"}</div>`:""}`;
  tp.classList.add("on");
  posTip(evt);
}
function posTip(evt){
  if(!TIP||!evt) return;
  const r=TIP.getBoundingClientRect(), pad=14;
  let x=evt.clientX+18, y=evt.clientY+16;
  if(x+r.width>innerWidth-pad) x=evt.clientX-r.width-18;
  if(y+r.height>innerHeight-pad) y=Math.max(pad, innerHeight-r.height-pad);
  TIP.style.left=x+"px"; TIP.style.top=y+"px";
}
function drawLines(wrap, nodes, hub){
  const svg=document.getElementById("stmtSvg"); if(!svg||nodes.length<2) return;
  const wr=wrap.getBoundingClientRect();
  svg.setAttribute("viewBox",`0 0 ${wr.width} ${wr.height}`);
  svg.setAttribute("width", wr.width); svg.setAttribute("height", wr.height);
  const box = el => { const r=el.getBoundingClientRect();
    return {l:r.left-wr.left, r:r.right-wr.left, t:r.top-wr.top, b:r.bottom-wr.top,
            cx:(r.left+r.right)/2-wr.left, cy:(r.top+r.bottom)/2-wr.top}; };
  const hb = box(hub);
  let d="";
  let i=0;
  nodes.forEach(nd=>{
    if(nd.el===hub) return;
    const b=box(nd.el);
    const horiz = Math.abs(b.cx-hb.cx) > 60;
    let p;
    if(horiz){
      const x1 = hb.cx<b.cx? hb.r : hb.l, x2 = hb.cx<b.cx? b.l : b.r;
      const dx = Math.abs(x2-x1)*0.45;
      const c1 = hb.cx<b.cx? x1+dx : x1-dx, c2 = hb.cx<b.cx? x2-dx : x2+dx;
      p=`M${x1},${hb.cy} C${c1},${hb.cy} ${c2},${b.cy} ${x2},${b.cy}`;
    } else {
      const down = b.cy>hb.cy;
      const off = Math.min(34, Math.max(10, hb.l*0.5));
      const dy  = Math.max(22, Math.abs(b.cy-hb.cy)*0.28);
      p=`M${hb.l},${hb.cy} C${hb.l-off},${hb.cy+(down?dy:-dy)} ${b.l-off},${b.cy+(down?-dy:dy)} ${b.l},${b.cy}`;
    }
    const len = 1400;
    d+=`<path d="${p}" fill="none" stroke="#D9A441" stroke-width="1.5" opacity=".85"
        stroke-dasharray="${len}" stroke-dashoffset="${len}" stroke-linecap="round">
        <animate attributeName="stroke-dashoffset" from="${len}" to="0" dur="0.5s" begin="${i*0.05}s" fill="freeze"/></path>
        <circle r="3" fill="#FFD98A" opacity="0"><animate attributeName="opacity" from="0" to=".9" dur=".2s" begin="${0.3+i*0.05}s" fill="freeze"/>
        <animateMotion dur="1.6s" begin="${0.3+i*0.05}s" repeatCount="indefinite" path="${p}"/></circle>`;
    i++;
  });
  svg.innerHTML = `<g filter="url(#gl)">${d}</g>
    <defs><filter id="gl" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
}
function wireLinks(){
  document.querySelectorAll("tr[data-lk], [data-mlk]").forEach(el=>{
    const gid = el.dataset.lk || el.dataset.mlk; if(!gid||!LINKS[gid]) return;
    el.addEventListener("mouseenter", e=>{ if(STATE.pinned) return; showLinks(gid, el, e); });
    el.addEventListener("mousemove",  e=>{ if(STATE.pinned) return; posTip(e); });
    el.addEventListener("mouseleave", ()=>{ if(!STATE.pinned) clearLinks(); });
    el.addEventListener("click", e=>{
      if(!document.getElementById("stmtWrap")){ STATE.pinned=gid; STATE.view="stmts"; render();
        setTimeout(()=>{ const tgt=document.querySelector(`tr[data-lk="${gid}"]`);
          if(tgt) showLinks(gid,tgt,{clientX:innerWidth/2,clientY:160}); },80);
        return; }
      STATE.pinned = (STATE.pinned===gid)? null : gid;
      if(!STATE.pinned) clearLinks(true); else showLinks(gid, el, e);
    });
  });
  if(STATE.pinned && document.getElementById("stmtWrap")){
    const tgt=document.querySelector(`tr[data-lk="${STATE.pinned}"]`);
    if(tgt) showLinks(STATE.pinned,tgt,{clientX:innerWidth/2,clientY:160});
  }
}
addEventListener("resize", ()=>{ if(STATE.pinned){ const tgt=document.querySelector(`tr[data-lk="${STATE.pinned}"]`); if(tgt) showLinks(STATE.pinned,tgt,null); } else clearLinks(true); });
document.addEventListener("click", e=>{ const p=document.getElementById("cpop");
  if(p && !e.target.closest(".cpick")) p.classList.remove("open"); });
addEventListener("keydown", e=>{ if(e.key==="Escape"){ STATE.pinned=null; clearLinks(true); closeNav(); closeModal();
  const p=document.getElementById("cpop"); if(p) p.classList.remove("open"); } });

/* ================= data source actions ================= */
function saveKey(){ return; /* Legacy browser credential storage disabled. */ LS.set("fmpKey", document.getElementById("fmpKey").value.trim());
  msg("fetchMsg", ZH()?"已保存到本机浏览器":"Saved in this browser","var(--pos)"); }
function msg(id,txt,c){ const e=document.getElementById(id); if(e){ e.textContent=txt; e.style.color=c||"var(--tx3)"; } }
function saveJson(){
  try{
    const o=JSON.parse(document.getElementById("jsonEdit").value);
    if(!o.ticker) throw new Error("missing ticker");
    const c=loadCustom(); c[o.ticker]=o; saveCustom(c);
    STATE.co=o.ticker; STATE.val=null; render();
  }catch(err){ msg("jsonMsg","✕ "+err.message,"var(--neg)"); }
}
async function exportJson(){
  const txt=JSON.stringify(activeCo(),null,2);
  try{ await navigator.clipboard.writeText(txt); msg("jsonMsg","✓ "+t("copied"),"var(--pos)"); }
  catch(e){ const ta=document.getElementById("jsonEdit"); if(ta){ ta.value=txt; ta.select();
    msg("jsonMsg", ZH()?"已填入下方文本框，请手动复制":"Placed in the box below — copy it manually","var(--warn)"); } }
}
function resetCo(){ const c=loadCustom(); delete c[STATE.co]; saveCustom(c); delete PRICES[STATE.co];
  if(!allCos()[STATE.co]) STATE.co="AAPL"; STATE.val=null; render(); }
function delCustom(k){ const c=loadCustom(); delete c[k]; saveCustom(c); if(STATE.co===k) STATE.co="AAPL"; render(); }

const FMP="https://financialmodelingprep.com/api/v3/";
async function fetchTicker(){
  return; // Legacy API intentionally disabled until a validated server-side pipeline exists.
  const key=(LS.get("fmpKey")||"").trim();
  const tk=(document.getElementById("fetchTicker").value||"").trim().toUpperCase();
  if(!key) return msg("fetchMsg", ZH()?"请先填写并保存 API Key":"Save an API key first","var(--warn)");
  if(!tk)  return;
  msg("fetchMsg", ZH()?"拉取中…":"Fetching…");
  try{
    const g=async(p)=>{ const r=await fetch(FMP+p+(p.includes("?")?"&":"?")+"apikey="+key);
      if(!r.ok) throw new Error("HTTP "+r.status); const j=await r.json();
      if(j["Error Message"]) throw new Error(j["Error Message"]); return j; };
    const [inc,bal,cfs,q,incQ,balQ,cfsQ,prof] = await Promise.all([
      g(`income-statement/${tk}?period=annual&limit=5`),
      g(`balance-sheet-statement/${tk}?period=annual&limit=5`),
      g(`cash-flow-statement/${tk}?period=annual&limit=5`),
      g(`quote/${tk}`),
      g(`income-statement/${tk}?period=quarter&limit=8`),
      g(`balance-sheet-statement/${tk}?period=quarter&limit=8`),
      g(`cash-flow-statement/${tk}?period=quarter&limit=8`),
      g(`profile/${tk}`)
    ]);
    if(!inc.length) throw new Error(ZH()?"未返回数据（代码是否正确？免费版可能不含该市场）":"No data returned (check the ticker; free tier may exclude this market)");
    const co = buildFromFmp(tk, inc, bal, cfs, q, incQ, balQ, cfsQ, prof);
    const c=loadCustom(); c[co.ticker]=co; saveCustom(c);
    STATE.co=co.ticker; STATE.val=null; STATE.pIdx=co.p.length-1; STATE.view="overview"; render();
  }catch(err){ msg("fetchMsg","✕ "+err.message, "var(--neg)"); }
}
function buildFromFmp(tk, inc, bal, cfs, q, incQ, balQ, cfsQ, prof){
  inc=inc.slice().reverse(); bal=bal.slice().reverse(); cfs=cfs.slice().reverse();
  const P = prof&&prof[0]||{}, Q=q&&q[0]||{};
  const ttmSum=(arr,f,a,b)=>arr.slice(a,b).reduce((s,x)=>s+(+x[f]||0),0);
  const hasQ = incQ.length>=8 && cfsQ.length>=8;
  const labels = inc.map(r=>"FY"+(r.calendarYear||String(r.date).slice(0,4)));
  if(hasQ){ labels.push("TTM-1Y","TTM"); }
  const col=(src,f,sign=1)=>{
    const a=src.map(r=>sign*(+r[f]||0));
    if(hasQ){
      const Qs = src===inc? incQ : src===cfs? cfsQ : balQ;
      if(src===bal){ a.push(sign*(+balQ[4]?.[f]||0), sign*(+balQ[0]?.[f]||0)); }
      else { a.push(sign*ttmSum(Qs,f,4,8), sign*ttmSum(Qs,f,0,4)); }
    }
    return a;
  };
  const A=(f,s)=>col(inc,f,s), B=(f,s)=>col(bal,f,s), C=(f,s)=>col(cfs,f,s);
  const zeros = labels.map(()=>0);
  const add=(x,y)=>x.map((v,i)=>v+(y[i]||0));
  const sub=(x,y)=>x.map((v,i)=>v-(y[i]||0));
  const co = {
    ticker:tk, ex:P.exchangeShortName||"", zh:P.companyName||tk, en:P.companyName||tk,
    cur:P.currency||"USD", sym:(P.currency==="TWD"?"NT$":P.currency==="EUR"?"€":P.currency==="JPY"?"¥":"$"),
    unit:1e6, sector:/insurance|bank/i.test(P.industry||"")? "insurance":"operating",
    fyEnd:{zh:(inc.at(-1).date||"").slice(5,7)+"月", en:(inc.at(-1).date||"").slice(0,10)},
    quality:"unverified", taxNorm:0.21, wacc:0.09,
    shares:(+Q.sharesOutstanding||+inc.at(-1).weightedAverageShsOutDil||0)/1e6,
    price:+Q.price||0, priceNote:0,
    srcZh:"Financial Modeling Prep API（"+new Date().toISOString().slice(0,10)+" 拉取）",
    srcEn:"Financial Modeling Prep API (fetched "+new Date().toISOString().slice(0,10)+")",
    noteZh:"数据由 API 自动映射，科目口径可能与原始年报略有差异。TTM 为最近 4 个季度之和，TTM-1Y 为其前 4 个季度之和。",
    noteEn:"Mapped automatically from the API; line-item definitions may differ slightly from the original filing. TTM sums the last four quarters; TTM-1Y the four before that.",
    moatZh:P.description? P.description.slice(0,220)+"…" : "—",
    moatEn:P.description? P.description.slice(0,220)+"…" : "—",
    p:labels
  };
  const sc = x => x.map(v=>v/1e6);
  co.is={ revenue:sc(A("revenue")), cogs:sc(A("costOfRevenue")), grossProfit:sc(A("grossProfit")),
    rd:sc(A("researchAndDevelopmentExpenses")), sga:sc(A("sellingGeneralAndAdministrativeExpenses")),
    otherOpex:sc(A("otherExpenses")), ebit:sc(A("operatingIncome")), daMemo:sc(A("depreciationAndAmortization")),
    interestInc:sc(A("interestIncome")), interestExp:sc(A("interestExpense",-1)),
    otherInc:sc(A("totalOtherIncomeExpensesNet")), pretax:sc(A("incomeBeforeTax")), tax:sc(A("incomeTaxExpense")),
    netIncome:sc(A("netIncome")), epsDiluted:A("epsdiluted"), sharesDiluted:sc(A("weightedAverageShsOutDil")) };
  co.bs={ cash:sc(B("cashAndCashEquivalents")), sti:sc(B("shortTermInvestments")), ar:sc(B("netReceivables")),
    inventory:sc(B("inventory")), otherCA:sc(B("otherCurrentAssets")), totalCA:sc(B("totalCurrentAssets")),
    ppe:sc(B("propertyPlantEquipmentNet")), lti:sc(B("longTermInvestments")),
    goodwill:sc(B("goodwillAndIntangibleAssets")), otherNCA:sc(B("otherNonCurrentAssets")),
    totalAssets:sc(B("totalAssets")), ap:sc(B("accountPayables")), stDebt:sc(B("shortTermDebt")),
    otherCL:sc(B("otherCurrentLiabilities")), totalCL:sc(B("totalCurrentLiabilities")),
    ltDebt:sc(B("longTermDebt")), otherNCL:sc(B("otherNonCurrentLiabilities")),
    totalLiab:sc(B("totalLiabilities")), paidIn:sc(B("commonStock")), retained:sc(B("retainedEarnings")),
    aoci:sc(B("accumulatedOtherComprehensiveIncomeLoss")), equity:sc(B("totalStockholdersEquity")) };
  co.cf={ cfNetIncome:sc(C("netIncome")), cfDa:sc(C("depreciationAndAmortization")),
    cfSbc:sc(C("stockBasedCompensation")), cfDeferredTax:sc(C("deferredIncomeTax")),
    cfOtherNonCash:sc(C("otherNonCashItems")), cfChgAr:sc(C("accountsReceivables")),
    cfChgInv:sc(C("inventory")), cfChgAp:sc(C("accountsPayables")), cfChgOtherWc:sc(C("otherWorkingCapital")),
    ocf:sc(C("netCashProvidedByOperatingActivities")), capex:sc(C("investmentsInPropertyPlantAndEquipment")),
    acquisitions:sc(C("acquisitionsNet")), investOther:sc(C("otherInvestingActivites")),
    icf:sc(C("netCashUsedForInvestingActivites")), debtIssued:zeros.slice(),
    debtRepaid:sc(C("debtRepayment")), buyback:sc(C("commonStockRepurchased")),
    dividends:sc(C("dividendsPaid")), finOther:sc(C("otherFinancingActivites")),
    fincf:sc(C("netCashUsedProvidedByFinancingActivities")), fxEffect:sc(C("effectOfForexChangesOnCash")),
    netChange:sc(C("netChangeInCash")), cashEnd:sc(C("cashAtEndOfPeriod")) };
  /* investOther: back-solve so investing ties */
  co.cf.investOther = co.cf.icf.map((v,i)=> v - co.cf.capex[i] - co.cf.acquisitions[i]);
  return co;
}

/* ================= boot ================= */
loadPrefs();
render();
