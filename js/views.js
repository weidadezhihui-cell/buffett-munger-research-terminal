/* ================= formatting ================= */
const ZH = () => LANG===0;
function fmtC(v, co, dec){            /* compact money */
  if(!isFinite(v)) return "—";
  const s = co? co.sym : "", a=Math.abs(v), sg=v<0?"-":"";
  const U = ZH()? {t:"万亿",b:"十亿",m:"百万"} : {t:"T",b:"B",m:"M"};
  if(a>=1e6) return sg+s+(a/1e6).toFixed(dec??2)+U.t;
  if(a>=1e3) return sg+s+(a/1e3).toFixed(dec??1)+U.b;
  return sg+s+a.toFixed(dec??0)+U.m;
}
function fmtN(v,d=0){ return isFinite(v)? v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}) : "—"; }
function fmtS(v){                      /* statement cell */
  if(v===null||v===undefined||!isFinite(v)) return "—";
  if(v===0) return "—";
  const a=Math.abs(v).toLocaleString("en-US",{maximumFractionDigits:0});
  return v<0? `(${a})` : a;
}
function pct(v,d=1){ return isFinite(v)? (v*100).toFixed(d)+"%" : "—"; }
function pctS(v,d=1){ if(!isFinite(v)) return "—"; const s=v>0?"+":""; return s+(v*100).toFixed(d)+"%"; }
function mult(v,d=1){ return isFinite(v)? v.toFixed(d)+"×" : "—"; }
const cls = v => isFinite(v)? (v>0?"tx-pos":v<0?"tx-neg":"") : "tx-mut";
function rowZh(r){ return ZH()? r.zh : r.en; }
function gq(k,f){ return LINKS[k] ? (ZH()? LINKS[k][f] : LINKS[k][f+"e"] ?? LINKS[k][f]) : ""; }

function roiicCell(m,i,withChip){
  if(isFinite(m.roiic[i])){
    const g=grade(m.roiic[i],.15,.08);
    return pct(m.roiic[i])+(withChip?`  <span class="chip ${g.c}" style="margin-left:5px">${g.l}</span>`:"");
  }
  const f=m.roiicFlag[i];
  return `<span class="tx-mut" style="font-size:10.5px;font-weight:400">${f==="nocap"? t("roiicNoCap") : t("roiicShort")}</span>`;
}
/* grade helper */
function grade(v, good, ok){
  if(!isFinite(v)) return {c:"nt", l:t("na")};
  if(v>=good) return {c:"ok", l:t("strong")};
  if(v>=ok)   return {c:"wn", l:t("fair")};
  return {c:"bad", l:t("weak")};
}

/* ================= 1. Five Questions ================= */
function viewOverview(co,m){
  const i=m.N-1, ins = co.sector!=="operating";
  const card=(n,q,e,body,foot)=>`<div class="qcard"><div class="qh">
      <div class="qn">${n}</div><div><div class="qt">${q}</div><div class="qe">${e}</div></div></div>
      <div class="qb">${body}</div>${foot?`<div class="qf">${foot}</div>`:""}</div>`;
  const kv=(k,v,c="")=>`<div class="kv"><span class="k">${k}</span><span class="v ${c}">${v}</span></div>`;

  /* Q1 earning power */
  const q1 = kv(t("revenue"), fmtC(m.revenue[i],co))
    + kv(t("cagr5"), pctS(m.revCagr), cls(m.revCagr))
    + (ins? "" : kv(t("grossMargin"), pct(m.grossMargin[i])))
    + kv(t("ebitMargin"), pct(m.ebitMargin[i]))
    + kv(t("nopat"), fmtC(m.nopat[i],co))
    + kv(t("netIncome"), fmtC(co.is.netIncome[i],co))
    + (ins? kv(ZH()?"营业利润（公司口径）":"Operating earnings (company basis)", fmtC(co.opEarnings[i],co),"tx-gold"):"")
    + `<div style="margin-top:9px">${chart({labels:co.p,h:96,series:[
        {name:t("ebitMargin"),color:CC.blue,data:m.ebitMargin}].concat(ins?[]:[
        {name:t("grossMargin"),color:CC.gold,data:m.grossMargin,dash:1}]),pct:true})}</div>`;

  /* Q2 capital intensity */
  const q2 = ins
    ? `<div class="note w" style="margin-bottom:9px">${t("insNote")}</div>`
      + kv(t("equity"), fmtC(co.bs.equity[i],co))
      + kv(t("bvps"), co.sym+fmtN(m.bvps[i],2))
      + kv(ZH()?"每股账面价值 5 年复合增速":"BVPS 5-yr CAGR", pctS(m.bvCagr), cls(m.bvCagr))
      + kv(ZH()?"保险浮存金（估）":"Insurance float (est.)", fmtC(co.float[i],co))
    : kv(t("ic"), fmtC(m.ic[i],co))
      + kv(t("nwc"), fmtC(m.nwc[i],co), m.nwc[i]<0?"tx-pos":"")
      + kv(ZH()?"营运资本占收入":"NWC as % of revenue", pct(m.nwcPct[i]))
      + kv(ZH()?"固定资产占收入":"PP&E as % of revenue", pct(m.ppeSales[i]))
      + kv(t("capTurn"), mult(m.capTurn[i],2))
      + kv(ZH()?"现金循环周期":"Cash conversion cycle", isFinite(m.ccc[i])? m.ccc[i].toFixed(0)+(ZH()?" 天":" days"):"—", m.ccc[i]<0?"tx-pos":"")
      + `<div style="margin-top:9px">${chart({labels:co.p,h:96,series:[
          {name:t("ic"),color:CC.violet,kind:"bar",data:m.ic},
          {name:t("revenue"),color:CC.blue,data:m.revenue}],fmt:v=>fmtC(v,null,0)})}</div>`;

  /* Q3 owner earnings */
  const oe=m.ownerEarnings[i], fcf=m.fcfAdj[i], ni=co.is.netIncome[i];
  const q3 = ins
    ? `<div class="note w" style="margin-bottom:9px">${ZH()?"保险公司的「所有者收益」更接近：承保利润 + 投资净收益 − 维持性资本支出。这里用公司口径的营业利润作为近似。":"For an insurer, owner earnings are closer to underwriting profit plus net investment income less maintenance capex. Company-basis operating earnings is used here as the proxy."}</div>`
      + kv(ZH()?"营业利润":"Operating earnings", fmtC(co.opEarnings[i],co),"tx-gold")
      + kv(t("ocf"), fmtC(m.ocf[i],co)) + kv(t("capex"), fmtC(-m.capex[i],co))
      + kv(t("fcf"), fmtC(m.fcf[i],co))
    : kv(t("netIncome"), fmtC(ni,co))
      + kv("+ "+t("da"), fmtC(m.da[i],co),"tx-pos")
      + kv("− "+t("maintCapex"), fmtC(-m.maintCapex[i],co),"tx-neg")
      + kv("− "+(ZH()?"维持性营运资本":"Maintenance ΔNWC"), fmtC(-m.maintNWC[i],co), m.maintNWC[i]>0?"tx-neg":"tx-pos")
      + kv("= "+t("ownerEarnings"), fmtC(oe,co),"tx-gold")
      + kv(ZH()?"占收入":"as % of revenue", pct(m.oeMargin[i]))
      + kv(ZH()?"对照：FCF（已扣股权激励）":"Compare: FCF (after SBC)", fmtC(fcf,co))
      + kv(t("cashConv"), mult(m.cashConv[i],2), m.cashConv[i]>=1?"tx-pos":"tx-neg");

  /* Q4 incremental returns */
  const roicG = grade(m.roic[i], .15, .08);
  const q4 = ins
    ? kv(t("roe"), pct(m.roe[i]))
      + kv(ZH()?"5 年平均 ROE":"5-yr avg ROE", pct(m.roeAvg))
      + `<div class="note i" style="margin-top:9px">${ZH()?"对伯克希尔，巴菲特自己看的是每股账面价值的长期增长，以及留存收益是否创造了超过一美元的市值。":"For Berkshire, Buffett judges long-run growth in book value per share and whether retained dollars created more than a dollar of value."}</div>`
    : kv(t("roic"), pct(m.roic[i])+`  <span class="chip ${roicG.c}" style="margin-left:5px">${roicG.l}</span>`)
      + kv(ZH()?"5 年平均 ROIC":"5-yr avg ROIC", pct(m.roicAvg))
      + kv(t("roiic")+` (${S.roiicWindow}y)`, roiicCell(m,i,true))
      + kv(t("reinvRate"), pct(m.reinvRate[i]))
      + kv(t("impliedGrowth")+" = RR×ROIIC", pct(m.implGrowth[i]),"tx-gold")
      + kv(t("roe"), pct(m.roe[i]))
      + `<div style="margin-top:9px">${chart({labels:co.p,h:96,series:[
          {name:"ROIC",color:CC.green,data:m.roic},
          {name:"ROIIC",color:CC.gold,data:m.roiic,dash:1}],pct:true,zero:true})}</div>`;

  /* Q5 price vs value */
  const q5 = kv(t("price"), co.sym+fmtN(co.price,2)+(co.adr?`  <span class="tx-mut">(ADR ≈ $${(co.price/co.adr.fx*co.adr.ratio).toFixed(0)})</span>`:"")
      + ` <button class="btn sm" style="margin-left:6px;padding:1px 7px" onclick="editPrice()">✎</button>`)
    + kv(t("mktCap"), fmtC(m.mktCap,co))
    + kv(t("pe"), mult(m.pe,1))
    + kv(t("pb"), mult(m.pb,2))
    + (ins? "" : kv(t("evEbit"), mult(m.evEbit,1)))
    + kv(t("oeYield"), pct(m.oeYield), m.oeYield>0.05?"tx-pos":"")
    + kv(t("fcfYield"), pct(m.fcfYield))
    + `<div class="note ${m.oeYield>0.06?"g":"w"}" style="margin-top:9px">${ZH()
        ? `所有者收益率 ${pct(m.oeYield)} 对比长期无风险利率，就是最快的「贵不贵」粗筛。低于无风险利率太多，意味着你在为未来的增长预付很多钱。`
        : `Owner earnings yield of ${pct(m.oeYield)} against the long bond is the fastest rough screen. Far below the risk-free rate means you are paying a lot up front for growth.`}</div>`;

  return `<div class="sect-title"><span class="kicker">The Five Questions</span><h2>${ZH()?"看任何一家企业的财报，都归结为五个问题":"Reading any company's filings comes down to five questions"}</h2></div>
  <p class="sect-desc">${ZH()
    ?"这五个问题就是巴菲特财务分析框架的骨架。每一问的答案都能在三张报表里找到出处——把鼠标停在「三表联动」页的任一科目上，就能看到它是怎么被算出来的。"
    :"These five questions are the skeleton of the framework. Every answer traces back to a line in the three statements — hover any item on the Linked Statements page to see how it is built."}</p>
  <div class="grid g3">
    ${card(1,t("q1"),t("q1e"),q1, ZH()?"看毛利率的稳定性，而不是绝对值。能在成本上涨时守住毛利率的，才有定价权。":"Watch the stability of gross margin, not its level. Holding it through cost inflation is what pricing power looks like.")}
    ${card(2,t("q2"),t("q2e"),q2, ZH()?"同样赚一块钱，占用资本越少的生意越好。营运资本为负，等于客户和供应商在为你垫资。":"The less capital tied up per dollar earned, the better. Negative working capital means customers and suppliers fund you.")}
    ${card(3,t("q3"),t("q3e"),q3, ZH()?"经营现金流长期应高于净利润；若净利润增长而现金流不跟，几乎总是盈利质量出了问题。":"Operating cash flow should run above net income. Profit rising while cash doesn't is almost always an earnings-quality problem.")}
  </div>
  <div class="grid g2" style="margin-top:12px">
    ${card(4,t("q4"),t("q4e"),q4, ZH()?"ROIC 告诉你过去，ROIIC 告诉你未来。增长只有建立在高增量回报之上，才真正创造价值。":"ROIC tells you about the past, ROIIC about the future. Growth only creates value when incremental returns are high.")}
    ${card(5,t("q5"),t("q5e"),q5, ZH()?"前四问决定「值不值得拥有」，第五问决定「现在该不该买」。好公司买贵了，照样是差投资。":"The first four decide whether it's worth owning; the fifth decides whether to buy today. A great business at the wrong price is still a bad investment.")}
  </div>`;
}

/* ================= 2. Linked statements ================= */
function stmtTable(co, which, idx){
  const rows = ROWS[which], d = co[which];
  let h="";
  rows.forEach(r=>{
    if(r.t==="s"){ h+=`<tr class="row sub"><td class="c1" colspan="2">${rowZh(r)}</td></tr>`; return; }
    let v = d[r.k] ? d[r.k][idx] : NaN;
    if(r.neg && isFinite(v) && v>0) v=-v;
    const c = ["row"]; if(r.t==="n") c.push("ind"); if(r.t==="T") c.push("tot"); if(r.t==="m") c.push("ind");
    if(r.lk) c.push("lk");
    const vf = r.f==="eps" ? (isFinite(v)? co.sym+v.toFixed(2):"—")
             : r.f==="sh"  ? (isFinite(v)? fmtN(v,0):"—")
             : fmtS(v);
    h+=`<tr class="${c.join(" ")}" data-lk="${r.lk||""}" data-id="${which}.${r.k}">
         <td class="c1" style="${r.t==="m"?"font-style:italic;opacity:.8":""}">${rowZh(r)}</td>
         <td class="cv ${v<0?"mut":""}">${vf}</td></tr>`;
  });
  return `<table class="ft"><tbody>${h}</tbody></table>`;
}
function viewStatements(co,m){
  const i = STATE.pIdx;
  const hd=(k,zh,en,cls2)=>`<div class="stmt-col ${cls2}"><div class="hd"><span class="tag"></span>
     <div><h4>${ZH()?zh:en}</h4><div class="en">${ZH()?en:zh}</div></div></div>${stmtTable(co,k,i)}</div>`;
  return `<div class="sect-title"><span class="kicker">Linked Statements</span><h2>${ZH()?"三张报表是同一件事的三个切面":"Three statements, one business"}</h2>
    <span class="spacer"></span>
    <span class="chip nt">${co.p[i]}</span>
    <span class="chip ac">${Object.keys(LINKS).filter(k=>!k.startsWith("m_")).length} ${t("linkCount")}</span></div>
  <p class="sect-desc">${t("hoverHint")} ${ZH()?"点击可以把连线固定住，方便对照阅读。":"Click to pin a set of lines while you read."}</p>
  <div class="stmt-wrap" id="stmtWrap">
    <svg class="stmt-svg" id="stmtSvg"></svg>
    <div class="stmt-cols">
      ${hd("is","利润表","Income Statement","is")}
      ${hd("bs","资产负债表","Balance Sheet","bs")}
      ${hd("cf","现金流量表","Cash Flow Statement","cf")}
    </div>
  </div>
  <div class="panel" style="margin-top:14px"><div class="panel-hd"><h3>${ZH()?"三表勾稽自检":"Tie-out check"}</h3>
    <span class="sub">${ZH()?"这些恒等式必须成立，否则数据有问题":"These identities must hold or the data is wrong"}</span></div>
    <div class="panel-bd">${tieOut(co,i)}</div></div>`;
}
function tieOut(co,i){
  const b=co.bs, c=co.cf, is=co.is, eps=1;
  const tests=[
   {zh:"资产 = 负债 + 股东权益", en:"Assets = Liabilities + Equity",
    a:b.totalAssets[i], b:b.totalLiab[i]+b.equity[i]},
   {zh:"流动资产合计 = 各项之和", en:"Total current assets = sum of parts",
    a:b.totalCA[i], b:b.cash[i]+b.sti[i]+b.ar[i]+b.inventory[i]+b.otherCA[i]},
   {zh:"毛利润 = 收入 − 营业成本", en:"Gross profit = Revenue − COGS",
    a:is.grossProfit[i], b:is.revenue[i]-is.cogs[i], skip:co.sector!=="operating"},
   {zh:"净利润 = 税前利润 − 所得税 − 少数股东损益", en:"Net income = Pre-tax − Tax − Minority interests",
    a:is.netIncome[i], b:is.pretax[i]-is.tax[i]-((is.minority&&is.minority[i])||0)},
   {zh:"现金净变动 = 经营 + 投资 + 筹资 + 汇兑", en:"Δ Cash = CFO + CFI + CFF + FX",
    a:c.netChange[i], b:c.ocf[i]+c.icf[i]+c.fincf[i]+(c.fxEffect[i]||0), skip:co.sector==="insurance"},
   {zh:"期末现金 ≈ 资产负债表现金科目", en:"Ending cash ≈ balance sheet cash",
    a:c.cashEnd[i], b:b.cash[i], tol:0.02, soft:1}
  ];
  return tests.filter(x=>!x.skip).map(x=>{
    const diff=Math.abs(x.a-x.b), tol=x.tol? Math.abs(x.a)*x.tol : Math.max(eps, Math.abs(x.a)*0.0005);
    const ok=diff<=tol;
    return `<div class="kv"><span class="k">${ZH()?x.zh:x.en}</span>
      <span class="v"><span class="tx-mut" style="margin-right:9px">${fmtS(x.a)} vs ${fmtS(x.b)}</span>
      <span class="chip ${ok?"ok":(x.soft?"nt":"wn")}">${ok?"✓":"Δ "+fmtS(x.a-x.b)}</span></span></div>`;
  }).join("")
  + `<div class="note i" style="margin-top:11px;font-size:10.5px">${ZH()
      ?"最后一条常有小额差异，原因通常是现金流量表的「期末现金」包含受限现金，而资产负债表的「现金及等价物」不含。差异的大小本身就值得看一眼。"
      :"The last line often shows a small gap: the cash flow statement's ending balance usually includes restricted cash while the balance sheet line does not. The size of that gap is worth a glance."}</div>`;
}

function oeCompare(co,m,i){
  const rows=[["cons",t("mcCons"),m.mcCons[i],m.oeCons[i]],
              ["greenwald",t("mcGreenwald"),m.mcGreenwald[i],m.oeGreenwald[i]],
              ["da",t("mcDA"),m.mcDA[i],m.oeDA[i]]];
  const wide = m.oeSpread[i] > 0.20;
  return `<table class="ft" style="margin-top:4px"><thead><tr>
      <th style="min-width:150px">${t("method")}</th><th>${t("maintCapex")}</th><th>${t("ownerEarnings")}</th><th>${t("oeYield")}</th></tr></thead><tbody>
    ${rows.map(r=>`<tr class="row" style="${S.mcMethod===r[0]?"background:rgba(217,164,65,.09)":""}">
      <td class="c1">${S.mcMethod===r[0]?'<span style="color:var(--gold)">● </span>':'<span style="opacity:.3">○ </span>'}${r[1]}</td>
      <td class="cv">${fmtC(-r[2],co)}</td><td class="cv ${S.mcMethod===r[0]?"tx-gold":""}">${fmtC(r[3],co)}</td>
      <td class="cv">${pct(safe(r[3],m.mktCap))}</td></tr>`).join("")}</tbody></table>
    <div class="note ${wide?"w":"i"}" style="margin-top:9px;font-size:10.5px">
      ${wide? (ZH()?`三种口径的所有者收益相差 ${pct(m.oeSpread[i],0)} — 对这家公司，维持性资本支出的判断会显著改变结论，建议结合管理层对产能与折旧政策的说明来取舍。`
                   :`The three estimates differ by ${pct(m.oeSpread[i],0)} — for this company the maintenance-capex judgement materially changes the conclusion. Read what management says about capacity and depreciation policy before choosing.`)
             : t("mcNote")}</div>
    <div class="note i" style="margin-top:7px;font-size:10.5px">${ZH()
      ?"维持性营运资本只在「实际占用增加超过增长所需」时才扣减；某一年营运资本效率改善带来的释放不计入所有者收益，否则一次性的改善会被当成可持续的现金。"
      :"Maintenance working capital is charged only where the actual increase exceeds what growth required; a one-year efficiency release is not credited, or a one-off improvement would be read as sustainable cash."}</div>`;
}

/* ================= 3. Buffett framework ================= */
function viewFramework(co,m){
  const i=m.N-1, ins=co.sector!=="operating";
  const fm=(k,v,c="")=>`<div class="fmetric"><span class="fk">${k}</span><span class="fv ${c}">${v}</span></div>`;
  const box=(step,title,sub,inner,lk)=>`<div class="fbox" ${lk?`data-mlk="${lk}"`:""}>
      ${step?`<span class="step">${step}</span>`:""}<h4>${title}</h4>${sub?`<div class="fsub">${sub}</div>`:""}${inner||""}</div>`;
  const ar=`<div class="farrow"></div>`;

  const moat = `<div class="fsub" style="margin-top:7px;color:var(--tx2);line-height:1.6">${ZH()?co.moatZh:co.moatEn}</div>
    <div class="grid g3" style="margin-top:10px;gap:8px">
      <div>${fm(t("grossMargin"), pct(m.grossMargin[i]))}${fm(ZH()?"5年均值":"5-yr avg", pct(m.gmAvg))}</div>
      <div>${fm(t("ebitMargin"), pct(m.ebitMargin[i]))}${fm(ZH()?"收入5年复合":"Rev 5-yr CAGR", pctS(m.revCagr))}</div>
      <div>${fm(ZH()?"毛利率波动":"Margin volatility", (()=>{const a=m.grossMargin.filter(isFinite);const mu=avg(a);const sd=Math.sqrt(avg(a.map(x=>(x-mu)**2)));return isFinite(sd)?(sd*100).toFixed(1)+"pp":"—";})())}${fm(t("capTurn"), mult(m.capTurn[i],2))}</div>
    </div>`;

  const isBox = `<div class="feq">Revenue → EBIT / NOPAT → Net Income</div>
    ${fm(t("revenue"), fmtC(co.is.revenue[i],co))}${fm("EBIT", fmtC(co.is.ebit[i],co))}
    ${fm("NOPAT", fmtC(m.nopat[i],co),"tx-gold")}${fm(t("netIncome"), fmtC(co.is.netIncome[i],co))}`;
  const bsBox = `<div class="feq">Assets → PP&E / NWC → Invested Capital</div>
    ${fm(t("ppe"), fmtC(co.bs.ppe[i],co))}${fm("NWC", fmtC(m.nwc[i],co), m.nwc[i]<0?"tx-pos":"")}
    ${fm(ZH()?"超额现金":"Excess cash", fmtC(m.excessCash[i],co))}${fm("Invested Capital", fmtC(m.ic[i],co),"tx-gold")}`;

  const roicBox=`<div class="feq">ROIC = NOPAT ÷ ${ZH()?"平均投入资本":"Average Invested Capital"}</div>
    <div style="text-align:center;font-family:var(--mono);font-size:27px;font-weight:600;color:${m.roic[i]>=.15?"var(--pos)":m.roic[i]>=.08?"var(--warn)":"var(--neg)"};margin:5px 0">${pct(m.roic[i])}</div>
    <div class="grid g3" style="gap:8px">${fm(ZH()?"5年平均":"5-yr avg",pct(m.roicAvg))}${fm("ROE",pct(m.roe[i]))}${fm(ZH()?"资本周转":"Cap turnover",mult(m.capTurn[i],2))}</div>`;

  const oeBox=`<div class="feq">Net Income + D&A − Maintenance CapEx − Maintenance ΔNWC</div>
    ${bridge([
      {lbl:ZH()?"净利润":"Net income",lbl_b:"",v:co.is.netIncome[i],lbl2:fmtC(co.is.netIncome[i],co,1),total:true},
      {lbl:"+ D&A",v:m.da[i],lbl2:"+"+fmtC(m.da[i],co,1)},
      {lbl:ZH()?"− 维持性":"− Maint.",lbl_b:"CapEx",v:-m.maintCapex[i],lbl2:fmtC(-m.maintCapex[i],co,1)},
      {lbl:ZH()?"− 维持性":"− Maint.",lbl_b:"ΔNWC",v:-m.maintNWC[i],lbl2:fmtC(-m.maintNWC[i],co,1)},
      {lbl:ZH()?"所有者收益":"Owner",lbl_b:ZH()?"":"earnings",v:m.ownerEarnings[i],lbl2:fmtC(m.ownerEarnings[i],co,1),total:true}
    ],170)}
    <div class="grid g3" style="gap:8px;margin-top:4px">
      ${fm(ZH()?"占收入":"% of revenue", pct(m.oeMargin[i]))}
      ${fm("FCF = OCF − CapEx", fmtC(m.fcf[i],co))}
      ${fm(ZH()?"现金转化率":"Cash conv.", mult(m.cashConv[i],2))}</div>
    <div style="margin-top:11px;border-top:1px solid var(--line);padding-top:9px">
      <div style="font-size:10px;letter-spacing:.8px;text-transform:uppercase;color:var(--tx4);font-weight:650">${t("mcCompare")}</div>
      ${oeCompare(co,m,i)}</div>`;

  const growthBox=`${fm("Growth CapEx", fmtC(m.growthCapex[i],co))}${fm("Growth NWC", fmtC(m.growthNWC[i],co))}
    ${fm("ROIIC", roiicCell(m,i,false),"tx-gold")}
    <div class="fsub" style="margin-top:6px">${t("fwCreates")}</div>`;
  const surplusBox=`${fm("Free Cash Flow", fmtC(m.fcf[i],co))}${fm(t("dividends"), fmtC(m.dividends[i],co))}
    ${fm(t("buybacks"), fmtC(m.buyback[i],co))}
    <div class="fsub" style="margin-top:6px">${t("fwAlloc")}</div>`;

  const projBox=`<div class="feq">Growth ≈ Reinvestment Rate × ROIIC</div>
    <div style="display:flex;justify-content:center;gap:20px;align-items:baseline;margin:7px 0">
      <span style="font-family:var(--mono);font-size:17px">${pct(m.reinvRate[i])}</span>
      <span class="tx-mut">×</span>
      <span style="font-family:var(--mono);font-size:17px">${isFinite(m.roiic[i])?pct(m.roiic[i]):"n/m"}</span>
      <span class="tx-mut">=</span>
      <span style="font-family:var(--mono);font-size:23px;color:var(--gold);font-weight:600">${isFinite(m.implGrowth[i])?pct(m.implGrowth[i]):"n/m"}</span>
    </div>
    <div class="fsub">${isFinite(m.implGrowth[i])
      ? (ZH()?"这是企业靠内生再投资「挣得出来」的增长上限":"This is the growth the business can actually fund from reinvestment")
      : (ZH()?"投入资本没有净增加，增长并非来自再投资——这类公司（如大额回购的苹果）要改看每股指标的增长":"Invested capital did not grow, so growth isn't coming from reinvestment — for companies like this, watch per-share growth instead")}</div>
    ${isFinite(m.implGrowth[i])&&m.implGrowth[i]>0.40?`<div class="note w" style="margin-top:8px;font-size:10.5px">${ZH()
      ?"增量回报处在极端水平，通常由周期性爆发驱动，不可简单外推为长期增长假设。":"Incremental returns are at an extreme level, usually driven by a cyclical surge — do not extrapolate this as a long-run growth assumption."}</div>`:""}`;

  const V = STATE.val || defaultVal(co,m);
  const res = runVal(co,m,V);
  const dcfBox=`<div class="feq">PV = Σ CF<sub>t</sub> / (1+r)<sup>t</sup></div>
    <div class="grid g3" style="gap:8px">
      ${fm(t("intrinsicPS"), co.sym+fmtN(res.ivps,2),"tx-gold")}
      ${fm(t("price"), co.sym+fmtN(co.price,2))}
      ${fm(t("mos"), pctS(res.mos), res.mos>0?"tx-pos":"tx-neg")}</div>
    <div class="fsub" style="margin-top:6px">${t("fwXcheck")}: <b style="color:var(--acc2)">${pct(m.oeYield)}</b></div>`;

  const decision = res.mos>0.30? {c:"ok", zh:"价格显著低于内在价值估计", en:"Price well below the intrinsic estimate"}
                 : res.mos>0  ? {c:"wn", zh:"安全边际偏薄", en:"Thin margin of safety"}
                 : {c:"bad", zh:"价格高于内在价值估计", en:"Price above the intrinsic estimate"};

  return `<div class="sect-title"><span class="kicker">Buffett Framework</span><h2>${ZH()?"从商业模式到最终决策的五步":"Five steps from business model to decision"}</h2>
    <span class="spacer"></span><span class="chip nt">${co.p[i]}</span></div>
  <p class="sect-desc">${ZH()
    ?"把鼠标停在任一方框上，三张报表里对应的科目会被标亮——这是同一套数字在不同视角下的样子。"
    :"Hover any box and the corresponding lines light up in the three statements — the same numbers seen from a different angle."}</p>
  <div class="flow">
    ${box(ZH()?"第一步":"Step 1", t("fw1"), "Moat · Pricing Power · Industry Cycle", moat,"grossProfit")}
    ${ar}
    <div class="frow">
      <div class="fbox" data-mlk="ebit"><h4>${t("incomeStatement")}</h4>${isBox}</div>
      <div class="fbox" data-mlk="m_ic"><h4>${t("balanceSheet")}</h4>${bsBox}</div>
    </div>
    ${ar}
    ${ins? box(ZH()?"第二步":"Step 2", ZH()?"保险/控股：改看 ROE 与每股账面价值":"Insurer/holding: use ROE and book value per share",
        "", `<div class="note w" style="margin-top:8px">${t("insNote")}</div>
             <div class="grid g3" style="gap:8px;margin-top:9px">${fm("ROE",pct(m.roe[i]))}${fm(t("bvps"),co.sym+fmtN(m.bvps[i],2))}${fm(ZH()?"BVPS 5年复合":"BVPS 5-yr CAGR",pctS(m.bvCagr))}</div>`,"equity")
      : box(ZH()?"第二步":"Step 2", t("fw2"), "", roicBox,"m_roic")}
    ${ar}
    ${box(ZH()?"第三步":"Step 3", t("fw3"), "Cash Flow Statement", oeBox,"m_oe")}
    ${ar}
    <div class="frow">
      <div class="fbox" data-mlk="capex"><h4>${t("fwGrowthRe")}</h4>${growthBox}</div>
      <div class="fbox" data-mlk="dividends"><h4>${t("fwSurplus")}</h4>${surplusBox}</div>
    </div>
    ${ar}
    ${box(ZH()?"第四步":"Step 4", t("fw4"), "", projBox,"m_roic")}
    ${ar}
    ${box(ZH()?"第五步":"Step 5", t("fw5"), "DCF", dcfBox,"m_oe")}
    ${ar}
    <div class="fbox" style="border-color:var(--gold);background:var(--goldDim)">
      <h4 style="color:var(--gold)">Market Price vs Intrinsic Value</h4>
      <div class="fsub">${t("fwDecision")}</div>
      <div style="display:flex;justify-content:center;gap:11px;margin-top:9px;flex-wrap:wrap">
        <span class="chip nt">${t("price")} ${co.sym}${fmtN(co.price,2)}</span>
        <span class="chip ac">${t("intrinsicPS")} ${co.sym}${fmtN(res.ivps,2)}</span>
        <span class="chip ${decision.c}"><span class="dot"></span>${t("mos")} ${pctS(res.mos)} · ${ZH()?decision.zh:decision.en}</span>
      </div>
    </div>
  </div>`;
}

/* ================= 4. Core metrics table ================= */
function viewMetrics(co,m){
  const ins = co.sector!=="operating";
  const G = [
   {zh:"盈利能力", en:"Earning power", rows:[
     ["revenue",     t("revenue"),        m.revenue,          "m"],
     ["revG",        t("yoy"),            m.revGrowth,        "p"],
     ["gp",          t("grossProfit"),    co.is.grossProfit,  "m", ins],
     ["gm",          t("grossMargin"),    m.grossMargin,      "p", ins],
     ["ebit",        t("ebit"),           co.is.ebit,         "m"],
     ["ebitm",       t("ebitMargin"),     m.ebitMargin,       "p"],
     ["ebitda",      t("ebitda"),         m.ebitda,           "m"],
     ["nopat",       t("nopat"),          m.nopat,            "m"],
     ["ni",          t("netIncome"),      co.is.netIncome,    "m"],
     ["nm",          t("netMargin"),      m.netMargin,        "p"],
     ["eps",         t("eps"),            co.is.epsDiluted,   "e"],
   ]},
   {zh:"资本占用", en:"Capital employed", rows:[
     ["cash",        t("cash"),           co.bs.cash,         "m"],
     ["liq",         ZH()?"现金及可变现投资":"Cash & liquid investments", m.liquid,"m"],
     ["debt",        t("debt"),           m.totalDebt,        "m"],
     ["nc",          t("netCash"),        m.netCash,          "m"],
     ["ppe",         t("ppe"),            co.bs.ppe,          "m"],
     ["nwc",         t("nwc"),            m.nwc,              "m", ins],
     ["eq",          t("equity"),         co.bs.equity,       "m"],
     ["re",          t("retained"),       co.bs.retained,     "m"],
     ["ic",          t("ic"),             m.ic,               "m", ins],
     ["bvps",        t("bvps"),           m.bvps,             "e"],
   ]},
   {zh:"现金流", en:"Cash flow", rows:[
     ["da",          t("da"),             m.da,               "m"],
     ["ocf",         t("ocf"),            m.ocf,              "m"],
     ["capex",       t("capex"),          m.capex.map(v=>-v), "m"],
     ["mcapex",      t("maintCapex"),     m.maintCapex.map(v=>-v),"m", ins],
     ["gcapex",      t("growthCapex"),    m.growthCapex.map(v=>-v),"m", ins],
     ["oe",          t("ownerEarnings"),  m.ownerEarnings,    "m", ins],
     ["fcf",         t("fcf"),            m.fcf,              "m"],
     ["fcff",        t("fcff"),           m.fcff,             "m", ins],
     ["fcfe",        t("fcfe"),           m.fcfe,             "m", ins],
     ["sbc",         t("sbc"),            m.sbc,              "m"],
     ["cc",          t("cashConv"),       m.cashConv,         "x"],
   ]},
   {zh:"回报率", en:"Returns", rows:[
     ["roe",         t("roe"),            m.roe,              "p"],
     ["roic",        t("roic"),           m.roic,             "p", ins],
     ["roiic",       t("roiic"),          m.roiic,            "p", ins],
     ["ct",          t("capTurn"),        m.capTurn,          "x", ins],
     ["rr",          t("reinvRate"),      m.reinvRate,        "p", ins],
     ["ig",          t("impliedGrowth"),  m.implGrowth,       "p", ins],
     ["roa",         "ROA",               m.roa,              "p"],
   ]},
   {zh:"风险与效率", en:"Risk & efficiency", rows:[
     ["ic2",         t("intCov"),         m.intCov,           "x"],
     ["nde",         ZH()?"净债务 / EBITDA":"Net debt / EBITDA", m.ndEbitda,"x"],
     ["de",          ZH()?"债务 / 权益":"Debt / Equity", m.debtEq,"x"],
     ["dso",         ZH()?"应收周转天数":"Days sales outstanding", m.dso,"d", ins],
     ["dio",         ZH()?"存货周转天数":"Days inventory", m.dio,"d", ins],
     ["dpo",         ZH()?"应付周转天数":"Days payable", m.dpo,"d", ins],
     ["ccc",         ZH()?"现金循环周期":"Cash conversion cycle", m.ccc,"d", ins],
     ["acc",         t("accrualRatio"),   m.accrual,          "p"],
   ]},
   {zh:"资本配置", en:"Capital allocation", rows:[
     ["bb",          t("buybacks"),       m.buyback.map(v=>-v),"m"],
     ["dv",          t("dividends"),      m.dividends.map(v=>-v),"m"],
     ["sr",          ZH()?"股东回报合计":"Total returned to shareholders", m.shareholderReturn,"m"],
     ["srp",         t("payoutOE"),       m.srPctOE,          "p", ins],
     ["sh",          t("sharesOut"),      co.is.sharesDiluted,"n"],
     ["shc",         t("dilution"),       m.shareChg,         "p"],
   ]}
  ];
  const f=(v,k)=> k==="m"? fmtC(v,co) : k==="p"? pct(v) : k==="x"? mult(v,2)
                : k==="e"? (isFinite(v)? co.sym+fmtN(v,2):"—")
                : k==="d"? (isFinite(v)? v.toFixed(0):"—") : fmtN(v,0);
  const head = `<tr><th style="min-width:210px">${ZH()?"指标":"Metric"}</th>${co.p.map(p=>`<th>${p}</th>`).join("")}<th>${t("trend")}</th></tr>`;
  const body = G.map(g=>{
    const rs = g.rows.filter(r=>!r[4]).map(r=>{
      const col = r[3]==="p"? CC.green : r[3]==="m"? CC.blue : CC.gold;
      return `<tr class="row" data-mlk="${METRIC_LINK[r[0]]||""}"><td class="c1">${r[1]}</td>
        ${r[2].map(v=>`<td class="cv">${f(v,r[3])}</td>`).join("")}
        <td class="cv" style="width:80px">${spark(r[2],col,66,22)}</td></tr>`;
    }).join("");
    return `<tr class="row sub"><td class="c1" colspan="${co.p.length+2}">${ZH()?g.zh:g.en}</td></tr>${rs}`;
  }).join("");

  const charts = [
    {zh:"利润率趋势",en:"Margin trend", s:[{name:t("grossMargin"),color:CC.gold,data:m.grossMargin},{name:t("ebitMargin"),color:CC.blue,data:m.ebitMargin},{name:t("netMargin"),color:CC.green,data:m.netMargin}],pct:1},
    {zh:"资本回报率",en:"Returns on capital", s:[{name:"ROIC",color:CC.green,data:m.roic},{name:"ROE",color:CC.blue,data:m.roe},{name:"ROIIC",color:CC.gold,data:m.roiic,dash:1}],pct:1,zero:1},
    {zh:"现金流三条线",en:"Three cash lines", s:[{name:t("netIncome"),color:CC.blue,kind:"bar",data:co.is.netIncome},{name:t("ocf"),color:CC.green,data:m.ocf},{name:ins?t("fcf"):t("ownerEarnings"),color:CC.gold,data:ins?m.fcf:m.ownerEarnings}]},
    {zh:"资本支出 vs 折旧摊销",en:"CapEx vs D&A", s:[{name:t("capex"),color:CC.violet,kind:"bar",data:m.capex},{name:t("da"),color:CC.teal,data:m.da}]},
    {zh:"投入资本与收入",en:"Invested capital vs revenue", s:[{name:t("ic"),color:CC.violet,kind:"bar",data:m.ic},{name:t("revenue"),color:CC.blue,data:m.revenue}],hide:ins},
    {zh:"股数变化（稀释/回购）",en:"Share count", s:[{name:t("sharesOut"),color:CC.red,data:co.is.sharesDiluted,area:1}]}
  ].filter(c=>!c.hide);

  return `<div class="sect-title"><span class="kicker">Core Metrics</span><h2>${ZH()?"巴菲特关注的核心指标全表":"The full table of metrics Buffett watches"}</h2>
    <span class="spacer"></span><span class="chip nt">${co.p[0]} – ${co.p[m.N-1]}</span></div>
  <p class="sect-desc">${ZH()?"鼠标停在任一指标行上，可在「三表联动」中看到它的来源科目。灰色「—」表示该行业不适用。":"Hover a row to see its source lines on the Linked Statements page. A grey dash means the metric is not meaningful for this industry."}</p>
  <div class="panel"><div class="panel-bd scroll-x" style="padding:0 6px 6px">
    <table class="ft"><thead>${head}</thead><tbody>${body}</tbody></table></div></div>
  <div class="grid g2" style="margin-top:14px">
    ${charts.map(c=>`<div class="chart-box"><div class="ch"><h4>${ZH()?c.zh:c.en}</h4></div>
      ${chart({labels:co.p,series:c.s,pct:!!c.pct,zero:!!c.zero,h:184,fmt:v=>fmtC(v,null,0)})}</div>`).join("")}
  </div>`;
}
const METRIC_LINK={revenue:"revenue",gp:"grossProfit",gm:"grossProfit",ebit:"ebit",ebitm:"ebit",nopat:"m_nopat",
 ni:"netIncome",eps:"buyback",cash:"cashRoll",debt:"debt",nc:"debt",ppe:"ppe",nwc:"m_nwc",eq:"equity",re:"netIncome",
 ic:"m_ic",da:"da",ocf:"ocf",capex:"capex",mcapex:"capex",gcapex:"capex",oe:"m_oe",fcf:"m_fcf",sbc:"opexSbc",
 roic:"m_roic",roiic:"m_roic",bb:"buyback",dv:"dividends",sh:"buyback",shc:"buyback",dso:"ar",dio:"inventory",dpo:"ap",cc:"ocf"};

/* ================= 5. Valuation ================= */
function defaultVal(co,m){
  const i=m.N-1;
  let g = m.implGrowth[i];
  if(!isFinite(g)) g = isFinite(m.revCagr)? m.revCagr : 0.06;
  g = Math.max(0, Math.min(0.20, g));
  return {base:co.sector==="operating"?"oe":"fcf", g1:+(g).toFixed(3), g2:+(g/2).toFixed(3),
          gT:0.025, r:co.wacc, y1:5, y2:5, scen:"base"};
}
function baseCF(co,m,key){
  const i=m.N-1;
  if(key==="oe")  return m.ownerEarnings[i];
  if(key==="fcf") return m.fcfAdj[i];
  if(key==="fcfe")return m.fcfe[i];
  if(key==="ni")  return co.is.netIncome[i];
  if(key==="op")  return co.opEarnings? co.opEarnings[i] : m.ownerEarnings[i];
  return m.ownerEarnings[i];
}
function runVal(co,m,V){
  const i=m.N-1, cf0=baseCF(co,m,V.base);
  const adj = V.scen==="bear"? {g1:V.g1-0.04,g2:V.g2-0.03,r:V.r+0.01}
            : V.scen==="bull"? {g1:V.g1+0.04,g2:V.g2+0.03,r:V.r-0.005} : {g1:V.g1,g2:V.g2,r:V.r};
  const d = dcf(cf0, adj.g1, adj.g2, V.gT, adj.r, V.y1, V.y2);
  const netCash = m.netCash[i];
  const equityVal = (V.base==="fcf"||V.base==="oe"||V.base==="ni"||V.base==="op") ? d.pv + Math.max(0,netCash) : d.pv;
  const ivps = equityVal / co.shares;
  const mos  = (ivps-co.price)/ivps;
  const implied = reverseDcf(cf0, co.price*co.shares - Math.max(0,netCash), V.gT, adj.r, 10);
  return {cf0, d, equityVal, ivps, mos, implied, adj, netCash};
}
function viewValuation(co,m){
  const V = STATE.val || (STATE.val = defaultVal(co,m));
  const R = runVal(co,m,V), i=m.N-1;
  const sl=(id,label,val,min,max,step,disp)=>`<div class="ctrl">
    <div class="cl"><span>${label}</span><b>${disp}</b></div>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" oninput="valChange('${id}',this.value)">
  </div>`;
  const opts=[["oe",t("ownerEarnings")],["fcf",t("fcf")+" ("+(ZH()?"已扣股权激励":"after SBC")+")"],["fcfe",t("fcfe")],["ni",t("netIncome")]];
  if(co.opEarnings) opts.unshift(["op",ZH()?"营业利润（公司口径）":"Operating earnings (company basis)"]);

  const sens=[];
  const gs=[V.g1-0.04,V.g1-0.02,V.g1,V.g1+0.02,V.g1+0.04];
  const rs=[V.r-0.01,V.r-0.005,V.r,V.r+0.005,V.r+0.01];
  rs.forEach(r=>{ const row=gs.map(g=>{
      const dd=dcf(R.cf0,g,g/2,V.gT,r,V.y1,V.y2);
      const v=(dd.pv+Math.max(0,R.netCash))/co.shares;
      return {v, m:(v-co.price)/v};
    }); sens.push({r,row}); });

  const dcfRows = R.d.flows.map(f=>`<tr class="row"><td class="c1">Y${f.y}</td>
     <td class="cv">${fmtC(f.c,co)}</td><td class="cv mut">${fmtC(f.pv,co)}</td></tr>`).join("");

  return `<div class="sect-title"><span class="kicker">Valuation</span><h2>${ZH()?"内在价值与安全边际":"Intrinsic value & margin of safety"}</h2>
    <span class="spacer"></span>
    <div class="seg gold">${["bear","base","bull"].map(s=>`<button class="${V.scen===s?"on":""}" onclick="valChange('scen','${s}')">${t(s)}</button>`).join("")}</div></div>
  <p class="sect-desc">${t("valNote")}</p>

  <div class="grid" style="grid-template-columns:300px 1fr;gap:12px;align-items:start">
    <div class="panel"><div class="panel-hd"><h3>${t("valAssump")}</h3></div><div class="panel-bd">
      <div class="ctrl"><div class="cl"><span>${t("baseMetric")}</span><b>${fmtC(R.cf0,co)}</b></div>
        <select class="inp" onchange="valChange('base',this.value)">${opts.map(o=>`<option value="${o[0]}" ${V.base===o[0]?"selected":""}>${o[1]}</option>`).join("")}</select></div>
      ${sl("g1",t("growth1"),V.g1,-0.1,0.45,0.005,pct(R.adj.g1))}
      ${sl("g2",t("growth2"),V.g2,-0.1,0.35,0.005,pct(R.adj.g2))}
      ${sl("gT",t("termGrowth"),V.gT,0,0.045,0.0025,pct(V.gT))}
      ${sl("r",t("discRate"),V.r,0.05,0.16,0.0025,pct(R.adj.r))}
      <div class="hr" style="margin:12px 0"></div>
      <div class="ctrl"><div class="cl"><span>${t("method")} · ${t("maintCapex")}</span></div>
        <select class="inp" onchange="setAssump('mcMethod',this.value)">
          <option value="cons" ${S.mcMethod==="cons"?"selected":""}>${t("mcCons")}</option>
          <option value="greenwald" ${S.mcMethod==="greenwald"?"selected":""}>${t("mcGreenwald")}</option>
          <option value="da" ${S.mcMethod==="da"?"selected":""}>${t("mcDA")}</option>
          <option value="pct" ${S.mcMethod==="pct"?"selected":""}>${t("mcPct")}</option></select></div>
      ${S.mcMethod==="pct"? sl("mcPct",t("mcPct"),S.mcPct,0.2,1,0.05,pct(S.mcPct,0)) : ""}
      <div class="note i" style="margin-top:8px;font-size:10.5px">${t("mcConsNote")}</div>
      <label style="display:flex;gap:8px;align-items:flex-start;font-size:11px;color:var(--tx3);cursor:pointer;margin-top:9px">
        <input type="checkbox" ${S.sbcAddback?"checked":""} onchange="setAssump('sbcAddback',this.checked)" style="margin-top:2px">
        <span>${t("sbcAddback")}</span></label>
      <div class="note w" style="margin-top:9px;font-size:10.5px">${t("sbcNote")}</div>
    </div></div>

    <div>
      <div class="grid g4">
        <div class="stat"><div class="k">${t("intrinsicPS")}</div><div class="v gold">${co.sym}${fmtN(R.ivps,2)}</div>
          <div class="d">${ZH()?"股权价值":"Equity value"} ${fmtC(R.equityVal,co)}</div></div>
        <div class="stat"><div class="k">${t("price")}</div><div class="v">${co.sym}${fmtN(co.price,2)}
          <button class="btn sm" style="margin-left:6px;padding:1px 7px;vertical-align:middle" onclick="editPrice()">✎</button></div>
          <div class="d">${t("mktCap")} ${fmtC(m.mktCap,co)}</div></div>
        <div class="stat"><div class="k">${t("mos")}</div><div class="v ${R.mos>0?"pos":"neg"}">${pctS(R.mos,0)}</div>
          <div class="d">${R.mos>0.3?(ZH()?"折价充足":"Comfortable discount"):R.mos>0?(ZH()?"边际偏薄":"Thin"):(ZH()?"高于估值":"Above value")}</div></div>
        <div class="stat"><div class="k">${ZH()?"终值占比":"Terminal value share"}</div><div class="v ${R.d.tvShare>0.75?"neg":""}">${pct(R.d.tvShare,0)}</div>
          <div class="d">${ZH()?"超过 75% 说明结论几乎完全依赖永续假设":"Above 75% means the answer rests almost entirely on the terminal assumption"}</div></div>
      </div>

      <div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${t("reverseDcf")}</h3></div><div class="panel-bd">
        <p style="font-size:11.5px;color:var(--tx3);line-height:1.65;margin-bottom:11px">${t("reverseDcfDesc")}</p>
        <div class="grid g3">
          <div class="stat" style="background:var(--bg2)"><div class="k">${ZH()?"市价隐含的 10 年增长":"Growth the price implies"}</div>
            <div class="v acc">${pct(R.implied)}</div></div>
          <div class="stat" style="background:var(--bg2)"><div class="k">${ZH()?"历史收入 5 年复合":"Historical 5-yr revenue CAGR"}</div>
            <div class="v">${pct(m.revCagr)}</div></div>
          <div class="stat" style="background:var(--bg2)"><div class="k">${ZH()?"再投资率 × ROIIC 可支撑":"Supported by RR × ROIIC"}</div>
            <div class="v ${isFinite(m.implGrowth[i])&&m.implGrowth[i]>=R.implied?"pos":"neg"}">${pct(m.implGrowth[i])}</div></div>
        </div>
        <div class="note ${isFinite(m.implGrowth[i])&&m.implGrowth[i]>=R.implied?"g":"w"}" style="margin-top:11px">${
          isFinite(R.implied)&&isFinite(m.implGrowth[i])&&m.implGrowth[i]>=R.implied
          ? (ZH()?"企业自身的再投资能力足以支撑市价隐含的增长——这是相对安全的位置。":"The company's own reinvestment capacity can support the growth the price implies — a relatively safe place to stand.")
          : (ZH()?"市价隐含的增长高于「再投资率 × 增量回报」能支撑的水平。要么企业需要提高资本效率，要么价格已经透支了未来。":"The price implies more growth than reinvestment rate × incremental return can fund. Either capital efficiency must improve, or the price is already borrowing from the future.")}</div>
      </div></div>

      <div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${t("mcCompare")}</h3>
        <span class="sub">${ZH()?"维持性资本支出的口径如何改变所有者收益":"How the maintenance-capex choice moves owner earnings"}</span></div>
        <div class="panel-bd" style="padding:6px 12px 12px">${oeCompare(co,m,i)}</div></div>

      <div class="grid g2" style="margin-top:12px">
        <div class="panel"><div class="panel-hd"><h3>${ZH()?"敏感性：每股内在价值":"Sensitivity: intrinsic value per share"}</h3>
          <span class="sub">${ZH()?"行=折现率，列=前段增长率":"rows = discount rate, cols = stage-1 growth"}</span></div>
          <div class="panel-bd scroll-x" style="padding:6px">
          <table class="ft"><thead><tr><th>r \\ g</th>${gs.map(g=>`<th>${pct(g,1)}</th>`).join("")}</tr></thead><tbody>
          ${sens.map(s=>`<tr class="row"><td class="c1 num">${pct(s.r,2)}</td>${s.row.map(c=>
            `<td class="cv" style="color:${c.m>0.3?"var(--pos)":c.m>0?"var(--warn)":"var(--neg)"}">${co.sym}${fmtN(c.v,0)}</td>`).join("")}</tr>`).join("")}
          </tbody></table></div></div>
        <div class="panel"><div class="panel-hd"><h3>${ZH()?"现金流折现明细":"Discounted cash flows"}</h3></div>
          <div class="panel-bd scroll-x" style="padding:6px">
          <table class="ft"><thead><tr><th>${ZH()?"年":"Year"}</th><th>${ZH()?"现金流":"Cash flow"}</th><th>${ZH()?"现值":"PV"}</th></tr></thead>
          <tbody>${dcfRows}
            <tr class="row tot"><td class="c1">${ZH()?"终值现值":"PV of terminal value"}</td><td class="cv">${fmtC(R.d.tv,co)}</td><td class="cv">${fmtC(R.d.tvPv,co)}</td></tr>
            <tr class="row tot"><td class="c1">${ZH()?"企业/股权价值":"Value"}</td><td class="cv"></td><td class="cv tx-gold">${fmtC(R.d.pv,co)}</td></tr>
            <tr class="row"><td class="c1">+ ${t("netCash")}</td><td class="cv"></td><td class="cv">${fmtC(Math.max(0,R.netCash),co)}</td></tr>
          </tbody></table></div></div>
      </div>
    </div>
  </div>`;
}

/* ================= 6. Capital allocation ================= */
function viewCapital(co,m){
  const i=m.N-1;
  const V = STATE.val || defaultVal(co,m); const R = runVal(co,m,V);
  const bbRows = co.p.map((p,k)=>{
    const px=m.avgBuybackPx[k], ret=m.netSharesRetired[k];
    return `<tr class="row"><td class="c1">${p}</td>
      <td class="cv">${fmtC(-m.buyback[k],co)}</td>
      <td class="cv">${isFinite(ret)&&ret>0? fmtN(ret,0):"—"}</td>
      <td class="cv">${isFinite(px)? co.sym+fmtN(px,2):"—"}</td>
      <td class="cv">${fmtC(-m.dividends[k],co)}</td>
      <td class="cv">${pct(m.srPctOE[k])}</td>
      <td class="cv ${m.shareChg[k]<0?"":"tx-neg"}">${pctS(m.shareChg[k])}</td></tr>`;
  }).join("");
  const lastPx=m.avgBuybackPx[i];
  const bbVerdict = !isFinite(lastPx) ? {c:"nt",zh:"本期无净回购",en:"No net repurchase this period"}
    : lastPx < R.ivps ? {c:"ok",zh:`回购均价 ${co.sym}${fmtN(lastPx,0)} 低于内在价值估计 ${co.sym}${fmtN(R.ivps,0)} — 为留下的股东创造价值`,en:`Average price ${co.sym}${fmtN(lastPx,0)} below the intrinsic estimate ${co.sym}${fmtN(R.ivps,0)} — value created for the shareholders who stayed`}
    : {c:"bad",zh:`回购均价 ${co.sym}${fmtN(lastPx,0)} 高于内在价值估计 ${co.sym}${fmtN(R.ivps,0)} — 等于把留下股东的钱送给卖出者`,en:`Average price ${co.sym}${fmtN(lastPx,0)} above the intrinsic estimate ${co.sym}${fmtN(R.ivps,0)} — the stayers' money handed to the sellers`};

  const totalRet = m.shareholderReturn.reduce((a,b)=>a+b,0);
  const totalOE  = m.ownerEarnings.slice(1).reduce((a,b)=>a+(isFinite(b)?b:0),0);
  const retainedTot = totalOE - totalRet;
  const mvAdd = ZH()?"每留存一美元创造的市值":"Market value per dollar retained";

  return `<div class="sect-title"><span class="kicker">Capital Allocation</span><h2>${ZH()?"管理层把赚来的钱用去了哪里":"Where management put the money"}</h2></div>
  <p class="sect-desc">${t("capAllocNote")}</p>
  <div class="grid g4">
    <div class="stat"><div class="k">${ZH()?"5 年股东回报合计":"5-yr total returned"}</div><div class="v">${fmtC(totalRet,co)}</div>
      <div class="d">${t("buybacks")} ${fmtC(m.buyback.reduce((a,b)=>a+b,0),co)} · ${t("dividends")} ${fmtC(m.dividends.reduce((a,b)=>a+b,0),co)}</div></div>
    <div class="stat"><div class="k">${ZH()?"5 年所有者收益合计":"5-yr owner earnings"}</div><div class="v">${fmtC(totalOE,co)}</div>
      <div class="d">${ZH()?"留存":"Retained"} ${fmtC(retainedTot,co)}</div></div>
    <div class="stat"><div class="k">${t("dilution")} (${ZH()?"5年":"5-yr"})</div>
      <div class="v ${co.is.sharesDiluted[i]<co.is.sharesDiluted[0]?"pos":"neg"}">${pctS((co.is.sharesDiluted[i]-co.is.sharesDiluted[0])/co.is.sharesDiluted[0])}</div>
      <div class="d">${fmtN(co.is.sharesDiluted[0],0)} → ${fmtN(co.is.sharesDiluted[i],0)}</div></div>
    <div class="stat"><div class="k">${t("payoutOE")}</div><div class="v">${pct(m.srPctOE[i],0)}</div>
      <div class="d">${ZH()?"超过 100% 意味着动用了现金储备或借款":"Above 100% means dipping into cash or debt"}</div></div>
  </div>

  <div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${ZH()?"回购的价格检验":"The buyback price test"}</h3>
    <span class="spacer"></span><span class="chip ${bbVerdict.c}"><span class="dot"></span>${ZH()?bbVerdict.zh:bbVerdict.en}</span></div>
    <div class="panel-bd scroll-x" style="padding:0 6px 6px">
    <table class="ft"><thead><tr><th>${ZH()?"期间":"Period"}</th><th>${t("buybacks")}</th>
      <th>${ZH()?"净减少股数":"Net shares retired"}</th><th>${t("avgBuybackPx")}</th><th>${t("dividends")}</th>
      <th>${t("payoutOE")}</th><th>${t("dilution")}</th></tr></thead><tbody>${bbRows}</tbody></table></div></div>

  <div class="grid g2" style="margin-top:12px">
    <div class="chart-box"><div class="ch"><h4>${ZH()?"现金去向":"Where the cash went"}</h4></div>
      ${chart({labels:co.p,h:190,series:[
        {name:t("capex"),color:CC.violet,kind:"bar",data:m.capex},
        {name:t("buybacks"),color:CC.gold,kind:"bar",data:m.buyback},
        {name:t("dividends"),color:CC.teal,kind:"bar",data:m.dividends},
        {name:t("ocf"),color:CC.green,data:m.ocf}],fmt:v=>fmtC(v,null,0)})}</div>
    <div class="chart-box"><div class="ch"><h4>${ZH()?"每股指标的长期轨迹":"Per-share trajectory"}</h4>
      <span class="sub">${ZH()?"巴菲特看的是每股，不是总额":"Buffett watches per share, not totals"}</span></div>
      ${chart({labels:co.p,h:190,series:[
        {name:t("eps"),color:CC.blue,data:co.is.epsDiluted},
        {name:t("bvps"),color:CC.gold,data:m.bvps}],fmt:v=>v.toFixed(0)})}</div>
  </div>`;
}

/* ================= 7. Quality & risk ================= */
function viewQuality(co,m){
  const i=m.N-1, ins=co.sector!=="operating";
  const sig=(ok,zh,en,detail)=>`<div class="kv"><span class="k">${ZH()?zh:en}</span>
    <span class="v"><span class="tx-mut" style="margin-right:9px;font-weight:400">${detail}</span><span class="chip ${ok?"ok":"wn"}">${ok?"✓":"!"}</span></span></div>`;
  const gmSd=(()=>{const a=m.grossMargin.filter(isFinite);const mu=avg(a);return Math.sqrt(avg(a.map(x=>(x-mu)**2)));})();
  const moat = [
    !ins && sig(m.gmAvg>0.40, "毛利率长期高于 40%","Gross margin sustained above 40%", pct(m.gmAvg)),
    !ins && sig(gmSd<0.04, "毛利率波动小（定价权）","Margin stability (pricing power)", (gmSd*100).toFixed(1)+"pp"),
    !ins && sig(m.roicAvg>0.15, "5 年平均 ROIC 高于 15%","5-yr average ROIC above 15%", pct(m.roicAvg)),
    sig(m.roeAvg>0.15, "5 年平均 ROE 高于 15%","5-yr average ROE above 15%", pct(m.roeAvg)),
    !ins && sig(m.nwcPct[i]<0.10, "营运资本占用低","Light working capital", pct(m.nwcPct[i])),
    sig(avg(m.cashConv.filter(isFinite))>1, "经营现金流长期高于净利润","Operating cash flow above net income", mult(avg(m.cashConv.filter(isFinite)),2)),
    sig(m.revCagr>0.05, "收入持续增长","Revenue growing", pctS(m.revCagr))
  ].filter(Boolean).join("");
  const risks = [
    sig(!(isFinite(m.ndEbitda[i])&&m.ndEbitda[i]>2.5), "净债务 / EBITDA 低于 2.5×","Net debt / EBITDA under 2.5×", mult(m.ndEbitda[i],2)),
    sig(!(isFinite(m.intCov[i])&&m.intCov[i]<8), "利息覆盖倍数充裕","Comfortable interest coverage", isFinite(m.intCov[i])?mult(m.intCov[i],1):(ZH()?"利息并入其他项":"interest folded into other")),
    sig(co.is.sharesDiluted[i]<=co.is.sharesDiluted[0], "股数没有被稀释","Share count not diluted", pctS((co.is.sharesDiluted[i]-co.is.sharesDiluted[0])/co.is.sharesDiluted[0])),
    !ins && sig(safe(m.sbc[i],m.ocf[i])<0.12, "股权激励占经营现金流比例可控","Stock comp a modest share of cash flow", pct(safe(m.sbc[i],m.ocf[i]))),
    sig(!(isFinite(m.accrual[i])&&m.accrual[i]>0.05), "应计比率不高（盈利质量）","Accruals not elevated", pct(m.accrual[i])),
    !ins && sig(!(m.dio[i]>m.dio[0]*1.5), "存货天数未显著恶化","Inventory days not deteriorating", isFinite(m.dio[i])?m.dio[i].toFixed(0)+(ZH()?"天":"d"):"—"),
    !ins && sig(m.growthCapex[i]<=m.capex[i]*0.7, "资本支出未过度依赖扩张","CapEx not overly expansion-driven", pct(safe(m.growthCapex[i],m.capex[i])))
  ].filter(Boolean).join("");

  return `<div class="sect-title"><span class="kicker">Quality & Risk</span><h2>${ZH()?"护城河信号与风险信号":"Moat signals and risk flags"}</h2></div>
  <p class="sect-desc">${ZH()
    ?"这些是经验性的筛子，不是硬性规则。重要的不是某一项是否通过，而是整体画像是否和你对这门生意的理解一致。"
    :"These are heuristics, not rules. What matters is not any single line but whether the overall picture matches how you understand the business."}</p>
  <div class="grid g2">
    <div class="panel"><div class="panel-hd"><h3>${t("moatSignals")}</h3></div><div class="panel-bd">${moat}</div></div>
    <div class="panel"><div class="panel-hd"><h3>${t("riskFlags")}</h3></div><div class="panel-bd">${risks}</div></div>
  </div>
  <div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${ZH()?"商业模式与护城河描述":"Business model & moat"}</h3></div>
    <div class="panel-bd"><p style="font-size:12.5px;line-height:1.8;color:var(--tx2)">${ZH()?co.moatZh:co.moatEn}</p>
    <div class="note i" style="margin-top:12px">${ZH()
      ?"巴菲特的顺序永远是：先看懂生意，再看报表。报表只能告诉你护城河<b>过去</b>存在过；它是否还会存在，要靠你对行业、客户和竞争对手的判断。"
      :"Buffett's order is always: understand the business first, then read the statements. The numbers can only tell you the moat <b>existed</b>; whether it persists is a judgement about the industry, its customers and its competitors."}</div></div></div>
  <div class="grid g2" style="margin-top:12px">
    <div class="chart-box"><div class="ch"><h4>${ZH()?"盈利质量：净利润 vs 经营现金流":"Earnings quality"}</h4></div>
      ${chart({labels:co.p,h:180,series:[{name:t("cashConv"),color:CC.green,data:m.cashConv,area:1}],zero:1,fmt:v=>v.toFixed(1)+"×"})}</div>
    <div class="chart-box"><div class="ch"><h4>${ZH()?"营运资本效率":"Working capital efficiency"}</h4></div>
      ${chart({labels:co.p,h:180,series:[
        {name:ZH()?"现金循环周期（天）":"Cash conversion cycle (days)",color:CC.gold,data:m.ccc},
        {name:ZH()?"应收天数":"DSO",color:CC.blue,data:m.dso,dash:1}],zero:1,fmt:v=>v.toFixed(0)})}</div>
  </div>`;
}

/* ================= 8. Data source ================= */
function viewData(co,m){

  const custom = Object.keys(loadCustom());
  return `<div class="sect-title"><span class="kicker">Data Source</span><h2>${ZH()?"数据来源与更新":"Where the numbers come from"}</h2></div>
  <div class="note w" style="margin-bottom:14px">${t("dataWarn")}</div>

  <div class="grid g2">
    <div class="panel"><div class="panel-hd"><h3>${bi('自动数据接入','Automated data integration')}</h3></div><div class="panel-bd"><p>${bi('暂未启用。旧版浏览器API密钥及抓取入口已禁用，待服务器端抓取、来源追踪和验证完成后启用。','Not enabled. Legacy browser API keys and fetch are disabled until server-side ingestion, provenance and validation are implemented.')}</p></div></div>
    <div class="panel"><div class="panel-hd"><h3>${ZH()?"当前标的的数据状态":"Status of the selected company"}</h3></div>
      <div class="panel-bd">
        <div class="kv"><span class="k">${t("company")}</span><span class="v">${co.ticker} · ${ZH()?co.zh:co.en}</span></div>
        <div class="kv"><span class="k">${ZH()?"数据质量":"Data quality"}</span><span class="v">
          <span class="chip ${"wn"}">${bi("未独立核验","Not independently verified")}</span></span></div>
        <div class="kv"><span class="k">${t("fyEnd")}</span><span class="v">${ZH()?co.fyEnd.zh:co.fyEnd.en}</span></div>
        <div class="kv"><span class="k">${ZH()?"报告货币":"Reporting currency"}</span><span class="v">${co.cur}</span></div>
        <div class="kv"><span class="k">${t("period")}</span><span class="v">${co.p.join(" · ")}</span></div>
        <div class="kv"><span class="k">${ZH()?"快照日期":"Snapshot date"}</span><span class="v">${SNAPSHOT_DATE}</span></div>
        <div style="margin-top:11px;font-size:11px;color:var(--tx3);line-height:1.7"><b style="color:var(--tx2)">${t("sources")}：</b>${ZH()?co.srcZh:co.srcEn}</div>
        <div class="note ${co.quality==="verified"?"i":"w"}" style="margin-top:11px">${ZH()?co.noteZh:co.noteEn}</div>
      </div></div>
  </div>

  <div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${t("manualEdit")}</h3>
    <span class="spacer"></span>
    <button class="btn sm" onclick="exportJson()">${t("exportData")}</button>
    <button class="btn sm" onclick="resetCo()">${t("resetData")}</button>
    <button class="btn sm pri" onclick="saveJson()">${t("saveData")}</button></div>
    <div class="panel-bd">
      <p style="font-size:11.5px;color:var(--tx3);line-height:1.7;margin-bottom:9px">${ZH()
        ?"直接编辑下面的 JSON 即可更新本标的的全部数据。数组的顺序对应 p（期间）数组。要新增公司，把 ticker 改成新代码再保存，它会出现在下拉单里。"
        :"Edit the JSON below to update everything for this company. Array order follows the p (periods) array. To add a company, change the ticker and save — it will appear in the picker."}</p>
      <textarea class="inp" id="jsonEdit" spellcheck="false" style="min-height:360px">${esc(JSON.stringify(co,null,1))}</textarea>
      <div id="jsonMsg" style="margin-top:8px;font-size:11px"></div>
    </div></div>

  ${custom.length?`<div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${ZH()?"你保存的标的":"Your saved companies"}</h3></div>
    <div class="panel-bd"><div style="display:flex;gap:8px;flex-wrap:wrap">${custom.map(k=>
      `<span class="chip ac">${k} <button onclick="delCustom('${k}')" style="color:var(--neg);margin-left:4px">×</button></span>`).join("")}</div></div></div>`:""}`;
}

/* ================= 9. Glossary ================= */
const GLOSS = [
 ["NOPAT", "税后经营利润","After-tax operating profit","NOPAT = EBIT × (1 − 正常化税率)",
  "剥离资本结构影响后，这门生意本身赚到的税后利润。它是 ROIC 的分子，也是跨公司比较效率的共同语言。",
  "The after-tax profit the business itself earns, independent of financing. The numerator of ROIC and the common language for comparing efficiency."],
 ["NWC", "经营性净营运资本","Net working capital","NWC = 存货 + 应收账款 − 应付账款",
  "日常经营被占用的资金。为负时，等于客户与供应商在为你垫资——增长反而释放现金。",
  "Cash tied up by day-to-day operations. When negative, customers and suppliers fund you and growth releases cash."],
 ["OCF", "经营现金流","Operating cash flow","OCF ≈ 净利润 + D&A − ΔNWC",
  "利润的现金检验。长期应稳定高于净利润；若不然，几乎总是盈利质量问题。",
  "The cash test of profit. It should sit above net income over time; when it doesn't, earnings quality is usually the reason."],
 ["FCF", "自由现金流","Free cash flow","FCF = OCF − CapEx",
  "最常用的口径，但它不区分维持性与增长性资本支出，会低估高速扩张期的企业。",
  "The common definition — but it doesn't separate maintenance from growth capex, so it understates fast-expanding companies."],
 ["Owner Earnings","所有者收益","Owner earnings","OE ≈ 净利润 + D&A − 维持性CapEx − 维持性ΔNWC",
  "巴菲特 1986 年致股东信中提出的口径：在不损害长期竞争地位的前提下，真正可以拿走的钱。维持性资本支出无法从报表直接读出，只能估算——这是它比 FCF 更接近经济真相、也更依赖判断的地方。",
  "Buffett's 1986 definition: what can actually be taken out without damaging the long-run competitive position. Maintenance capex is never disclosed, so it must be estimated — which is why owner earnings is closer to economic truth and more dependent on judgement than FCF."],
 ["IC","投入资本","Invested capital","IC = 股东权益 + 有息债务 − 超额现金",
  "这门生意实际占用了多少资本。超额现金要剔除，否则会把一家坐拥现金的平庸生意算成资本效率低下。",
  "The capital the business actually ties up. Excess cash must come out, or a cash-rich but mediocre business looks capital-inefficient."],
 ["ROIC","投入资本回报率","Return on invested capital","ROIC = NOPAT / 平均投入资本",
  "存量资本的效率。长期高于资本成本，公司才在创造价值；长期低于，增长反而毁灭价值。",
  "Efficiency of existing capital. Above the cost of capital it creates value; below it, growth destroys value."],
 ["ROIIC","增量资本回报率","Incremental ROIC","ROIIC = ΔNOPAT / ΔIC",
  "新投入的每一块钱赚到多少。ROIC 告诉你过去，ROIIC 告诉你未来。单年数字噪音极大，应取 3–5 年平滑。",
  "What each newly invested dollar earns. ROIC describes the past, ROIIC the future. Single-year figures are noisy; smooth over 3–5 years."],
 ["Growth","可持续增长","Sustainable growth","Growth ≈ 再投资率 × ROIIC",
  "企业靠内生再投资能「挣得出来」的增长上限。市价隐含的增长若长期高于它，差额就是风险。",
  "The growth a company can fund from its own reinvestment. When the price implies more than this, the gap is the risk."],
 ["WACC","加权平均资本成本","Weighted average cost of capital","WACC = E/V × Re + D/V × Rd × (1−t)",
  "折现率的参考。巴菲特本人很少用 CAPM 算 β，他更倾向用长期国债利率加一个主观的安全边际。",
  "A reference for the discount rate. Buffett rarely uses CAPM betas; he leans on the long bond plus a subjective margin of safety."],
 ["DCF","折现现金流","Discounted cash flow","PV = Σ CF_t / (1+r)^t",
  "理论上唯一正确的估值方法，实践中对假设极度敏感。它的价值在于强迫你把假设写下来，而不是给出一个精确答案。",
  "Theoretically the only correct method, practically hypersensitive to its inputs. Its value is forcing you to write the assumptions down, not producing a precise answer."],
 ["Owner Earnings Yield","所有者收益率","Owner earnings yield","OE / 市值",
  "把股票当债券看：这是你今天买入所获得的「票息率」。和长期国债收益率对比，是最快的粗筛。",
  "Treat the stock as a bond: this is the coupon you buy today. Compared with the long bond, it is the fastest rough screen."],
 ["Reinvestment Rate","再投资率","Reinvestment rate","RR = (CapEx − D&A + ΔNWC + 收购) / NOPAT",
  "利润中被重新投回生意里的比例。高再投资率 + 高 ROIIC = 复利机器；高再投资率 + 低 ROIIC = 价值毁灭。",
  "The share of profit ploughed back. High reinvestment with high ROIIC is a compounding machine; high reinvestment with low ROIIC destroys value."],
 ["Capital Turnover","资本周转率","Capital turnover","Revenue / 平均投入资本",
  "ROIC = 利润率 × 资本周转率。两条截然不同的赚钱路径：高毛利低周转（奢侈品），低毛利高周转（零售）。",
  "ROIC = margin × turnover. Two very different routes to the same return: high margin and slow turns (luxury), or thin margin and fast turns (retail)."],
 ["Accrual Ratio","应计比率","Accrual ratio","(净利润 − 经营现金流) / 平均总资产",
  "衡量利润中有多少还没变成现金。持续为正且上升，是盈利质量下滑的经典信号。",
  "How much of profit has yet to become cash. Persistently positive and rising is a classic earnings-quality warning."]
];
function viewGlossary(){
  return `<div class="sect-title"><span class="kicker">Glossary</span><h2>${ZH()?"指标词典：公式、含义与陷阱":"Glossary: formulas, meaning and traps"}</h2></div>
  <p class="sect-desc">${ZH()?"每个指标都附上它最容易被误用的地方——这往往比公式本身更重要。":"Each entry notes how the metric is most often misused — usually more important than the formula itself."}</p>
  <div class="grid g2">${GLOSS.map(g=>`
    <div class="panel"><div class="panel-hd"><h3>${ZH()?g[1]:g[2]}</h3><span class="sub mono">${g[0]}</span></div>
      <div class="panel-bd">
        <div style="font-family:var(--mono);font-size:11.5px;color:var(--acc2);background:var(--bg2);padding:8px 10px;border-radius:7px;border:1px solid var(--line2)">${g[3]}</div>
        <p style="font-size:11.5px;line-height:1.75;color:var(--tx2);margin-top:10px">${ZH()?g[4]:g[5]}</p>
      </div></div>`).join("")}</div>
  <div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${ZH()?"五个问题，一张图":"The five questions, in one picture"}</h3></div>
    <div class="panel-bd"><ol style="padding-left:20px;font-size:12.5px;line-height:2.1;color:var(--tx2)">
      <li>${t("q1")}　<span class="tx-mut">→ Revenue · EBIT · NOPAT · ${ZH()?"毛利率":"Gross margin"}</span></li>
      <li>${t("q2")}　<span class="tx-mut">→ Invested Capital · NWC · PP&E · ${ZH()?"资本周转率":"Capital turnover"}</span></li>
      <li>${t("q3")}　<span class="tx-mut">→ Owner Earnings · FCF · ${ZH()?"现金转化率":"Cash conversion"}</span></li>
      <li>${t("q4")}　<span class="tx-mut">→ ROIC · ROIIC · ${ZH()?"再投资率":"Reinvestment rate"}</span></li>
      <li>${t("q5")}　<span class="tx-mut">→ DCF · Owner Earnings Yield · ${ZH()?"安全边际":"Margin of safety"}</span></li>
    </ol></div></div>`;
}

/* ================= 10. Peer comparison ================= */
function alignLabels(cos,k){           /* k periods counted back from the latest */
  return Array.from({length:k},(_,x)=> x===k-1? "T" : "T-"+(k-1-x));
}
function viewPeers(co,m){
  const all = allCos();
  let sel = (STATE.peers||[]).filter(k=>all[k]);
  if(!sel.length) sel = Object.keys(all).slice(0,5);
  const K = 5;
  const P = sel.map(k=>{ const c=activeCoFor(k); return {k, co:c, m:compute(c)}; });
  const tail = (a,len=K)=> a.slice(Math.max(0,a.length-len));

  const R = [
   ["rev",  ZH()?"收入 5 年复合增速":"Revenue 5-yr CAGR",  p=>p.m.revCagr,            "p", 1],
   ["gm",   t("grossMargin"),                              p=>last(p.m.grossMargin),  "p", 1],
   ["om",   t("ebitMargin"),                               p=>last(p.m.ebitMargin),   "p", 1],
   ["nm",   t("netMargin"),                                p=>last(p.m.netMargin),    "p", 1],
   ["roic", t("roic"),                                     p=>last(p.m.roic),         "p", 1],
   ["roica",ZH()?"ROIC 5 年均值":"ROIC 5-yr average",      p=>p.m.roicAvg,            "p", 1],
   ["roe",  t("roe"),                                      p=>last(p.m.roe),          "p", 1],
   ["roiic",t("roiic"),                                    p=>last(p.m.roiic),        "p", 1],
   ["rr",   t("reinvRate"),                                p=>last(p.m.reinvRate),    "p", 0],
   ["ig",   t("impliedGrowth"),                            p=>last(p.m.implGrowth),   "p", 1],
   ["ct",   t("capTurn"),                                  p=>last(p.m.capTurn),      "x", 1],
   ["cc",   t("cashConv"),                                 p=>last(p.m.cashConv),     "x", 1],
   ["nwc",  ZH()?"营运资本 / 收入":"NWC / revenue",        p=>last(p.m.nwcPct),       "p",-1],
   ["ppe",  ZH()?"固定资产 / 收入":"PP&E / revenue",       p=>last(p.m.ppeSales),     "p",-1],
   ["inf",  ZH()?"通胀税 / 所有者收益":"Inflation tax / OE",p=>last(p.m.inflDrag),    "p",-1],
   ["nde",  ZH()?"净债务 / EBITDA":"Net debt / EBITDA",    p=>last(p.m.ndEbitda),     "x",-1],
   ["sh",   ZH()?"股数 5 年变化":"Share count, 5-yr",      p=>(last(p.co.is.sharesDiluted)-p.co.is.sharesDiluted[0])/p.co.is.sharesDiluted[0],"p",-1],
   ["pe",   t("pe"),                                       p=>p.m.pe,                 "x",-1],
   ["pb",   t("pb"),                                       p=>p.m.pb,                 "x",-1],
   ["oey",  t("oeYield"),                                  p=>p.m.oeYield,            "p", 1],
   ["fcy",  t("fcfYield"),                                 p=>p.m.fcfYield,           "p", 1]
  ];
  const f=(v,k)=> k==="p"? pct(v) : mult(v,2);
  const body = R.map(r=>{
    const vals = P.map(p=>{ try{ return r[2](p); }catch(e){ return NaN; } });
    const fin  = vals.filter(isFinite);
    const best = r[4]===0 || !fin.length ? null : (r[4]>0? Math.max(...fin) : Math.min(...fin));
    return `<tr class="row"><td class="c1">${r[1]}</td>${vals.map(v=>
      `<td class="cv" style="${isFinite(v)&&v===best?"color:var(--gold);font-weight:650":""}">${f(v,r[3])}</td>`).join("")}</tr>`;
  }).join("");

  const lbl = alignLabels(P,K);
  const colors=[CC.blue,CC.gold,CC.green,CC.violet,CC.teal];
  const mkSeries = pick => P.map((p,i)=>({name:p.co.ticker, color:colors[i%5], data:tail(pick(p))}));

  return `<div class="sect-title"><span class="kicker">Peer Comparison</span><h2>${ZH()?"把生意放在一起比，差别才看得出来":"Businesses only reveal themselves side by side"}</h2></div>
  <p class="sect-desc">${t("peersDesc")}</p>
  <div class="panel" style="margin-bottom:12px"><div class="panel-hd"><h3>${t("pickPeers")}</h3>
    <span class="spacer"></span><span class="sub">${t("bestInRow")}</span></div>
    <div class="panel-bd"><div style="display:flex;gap:7px;flex-wrap:wrap">${Object.keys(all).map(k=>
      `<button class="chip ${sel.includes(k)?"ac":"nt"}" onclick="togglePeer('${k}')" style="cursor:pointer;padding:5px 11px">
        ${sel.includes(k)?"●":"○"} ${all[k].ticker}</button>`).join("")}</div></div></div>

  <div class="panel"><div class="panel-bd scroll-x" style="padding:0 6px 6px">
    <table class="ft"><thead><tr><th style="min-width:190px">${ZH()?"指标（最近一期）":"Metric (latest period)"}</th>
      ${P.map(p=>`<th><div style="color:var(--tx2);font-weight:700">${p.co.ticker}</div>
        <div style="font-weight:400;text-transform:none;letter-spacing:0;color:var(--tx4)">${p.co.p[p.co.p.length-1]} · ${p.co.cur}</div></th>`).join("")}
    </tr></thead><tbody>${body}</tbody></table></div></div>

  <div class="grid g2" style="margin-top:12px">
    <div class="chart-box"><div class="ch"><h4>ROIC</h4><span class="sub">${t("alignNote")}</span></div>
      ${chart({labels:lbl,series:mkSeries(p=>p.m.roic),pct:true,h:190,zero:true})}</div>
    <div class="chart-box"><div class="ch"><h4>${t("grossMargin")}</h4><span class="sub">${t("alignNote")}</span></div>
      ${chart({labels:lbl,series:mkSeries(p=>p.m.grossMargin),pct:true,h:190})}</div>
    <div class="chart-box"><div class="ch"><h4>${ZH()?"收入同比增速":"Revenue growth"}</h4></div>
      ${chart({labels:lbl,series:mkSeries(p=>p.m.revGrowth),pct:true,h:190,zero:true})}</div>
    <div class="chart-box"><div class="ch"><h4>${t("oeYield")} vs ${t("impliedGrowth")}</h4>
      <span class="sub">${ZH()?"便宜 + 能增长 = 右上角":"Cheap and growing is top-right"}</span></div>
      ${chart({labels:P.map(p=>p.co.ticker),h:190,pct:true,zero:true,series:[
        {name:t("oeYield"),color:CC.gold,kind:"bar",data:P.map(p=>p.m.oeYield)},
        {name:t("impliedGrowth"),color:CC.green,kind:"bar",data:P.map(p=>last(p.m.implGrowth))}]})}</div>
  </div>`;
}

/* ================= 11. Inflation drag ================= */
function viewInflation(co,m){
  const i=m.N-1, all=allCos();
  const sl=(id,label,val,min,max,step,disp)=>`<div class="ctrl">
    <div class="cl"><span>${label}</span><b>${disp}</b></div>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${val}" oninput="setAssump('${id}',this.value)"></div>`;
  const drag = m.inflDrag[i];
  const verdict = drag<0.12? {c:"ok",k:"inflVerdictLow"} : drag<0.30? {c:"wn",k:"inflVerdictMid"} : {c:"bad",k:"inflVerdictHigh"};
  const peers = Object.keys(all).map(k=>{ const c=activeCoFor(k); const mm=compute(c); return {k, t:c.ticker, v:last(mm.inflDrag)}; });

  const rows = co.p.map((p,k)=>`<tr class="row">
    <td class="c1">${p}</td>
    <td class="cv">${fmtC(m.da[k],co)}</td>
    <td class="cv">${fmtC(m.maintCapex[k],co)}</td>
    <td class="cv">${fmtC(m.econDep[k],co)}</td>
    <td class="cv tx-neg">${fmtC(-m.depGap[k],co)}</td>
    <td class="cv tx-neg">${fmtC(-m.wcErosion[k],co)}</td>
    <td class="cv">${fmtC(m.ownerEarnings[k],co)}</td>
    <td class="cv tx-gold">${fmtC(m.oeReal[k],co)}</td>
    <td class="cv">${pct(m.inflDrag[k],0)}</td></tr>`).join("");

  return `<div class="sect-title"><span class="kicker">Inflation Drag</span><h2>${t("inflTitle")}</h2>
    <span class="spacer"></span><span class="chip nt">${co.p[i]}</span></div>
  <p class="sect-desc">${t("inflIntro")}</p>

  <div class="grid" style="grid-template-columns:286px 1fr;gap:12px;align-items:start">
    <div class="panel"><div class="panel-hd"><h3>${t("assumption")}</h3></div><div class="panel-bd">
      ${sl("inflation",t("inflRate"),S.inflation,0,0.10,0.0025,pct(S.inflation,2))}
      ${sl("assetLife",t("assetLife"),S.assetLife,2,20,1,S.assetLife+(ZH()?" 年":" yrs"))}
      <div class="note i" style="margin-top:10px;font-size:10.5px">${t("inflMethod")}</div>
    </div></div>

    <div>
      <div class="grid g4">
        <div class="stat"><div class="k">${t("accDep")}</div><div class="v">${fmtC(m.da[i],co)}</div></div>
        <div class="stat"><div class="k">${t("econDep")}</div><div class="v acc">${fmtC(m.econDep[i],co)}</div>
          <div class="d">×${Math.pow(1+S.inflation,S.assetLife/2).toFixed(2)} · ${t("vsMaintCapex")} ${fmtC(m.maintCapex[i],co)}</div></div>
        <div class="stat"><div class="k">${t("inflTax")}</div><div class="v neg">${fmtC(m.inflTax[i],co)}</div>
          <div class="d">${t("depGap")} ${fmtC(m.depGap[i],co)} · ${t("wcErosion")} ${fmtC(m.wcErosion[i],co)}</div></div>
        <div class="stat"><div class="k">${t("inflDragPct")}</div><div class="v ${drag<0.12?"pos":drag<0.30?"":"neg"}">${pct(drag,0)}</div>
          <div class="d"><span class="chip ${verdict.c}"><span class="dot"></span>${ZH()?"资本":"Capital"} ${drag<0.12?(ZH()?"轻":"light"):drag<0.30?(ZH()?"中":"medium"):(ZH()?"重":"heavy")}</span></div></div>
      </div>

      <div class="panel" style="margin-top:12px"><div class="panel-hd">
        <h3>${t("oeNominal")} → ${t("oeReal")}</h3></div><div class="panel-bd">
        ${bridge([
          {lbl:t("oeNominal"),v:m.ownerEarnings[i],lbl2:fmtC(m.ownerEarnings[i],co,1),total:true},
          {lbl:ZH()?"− 折旧缺口":"− Dep. shortfall",v:-m.depGap[i],lbl2:fmtC(-m.depGap[i],co,1)},
          {lbl:ZH()?"− 营运资本侵蚀":"− WC erosion",v:-m.wcErosion[i],lbl2:fmtC(-m.wcErosion[i],co,1)},
          {lbl:t("oeReal"),v:m.oeReal[i],lbl2:fmtC(m.oeReal[i],co,1),total:true}
        ],180)}
        <div class="grid g3" style="margin-top:9px">
          <div class="kv"><span class="k">${t("oeYield")}</span><span class="v">${pct(m.oeYield)}</span></div>
          <div class="kv"><span class="k">${ZH()?"调整后收益率":"Adjusted yield"}</span><span class="v tx-gold">${pct(m.oeRealYield)}</span></div>
          <div class="kv"><span class="k">${ZH()?"实际差额":"Difference"}</span><span class="v tx-neg">${pct(m.oeYield-m.oeRealYield)}</span></div>
        </div>
        <div class="note ${verdict.c==="ok"?"g":"w"}" style="margin-top:11px">${t(verdict.k)}</div>
      </div></div>
    </div>
  </div>

  <div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${ZH()?"逐年明细":"Year by year"}</h3></div>
    <div class="panel-bd scroll-x" style="padding:0 6px 6px">
    <table class="ft"><thead><tr><th>${ZH()?"期间":"Period"}</th><th>${t("accDep")}</th><th>${t("maintCapex")}</th><th>${t("econDep")}</th>
      <th>${t("depGap")}</th><th>${t("wcErosion")}</th><th>${t("oeNominal")}</th><th>${t("oeReal")}</th>
      <th>${t("inflDragPct")}</th></tr></thead><tbody>${rows}</tbody></table></div></div>

  <div class="grid g2" style="margin-top:12px">
    <div class="chart-box"><div class="ch"><h4>${t("inflCompare")}</h4>
      <span class="sub">${ZH()?"越矮越好":"Shorter is better"}</span></div>
      ${chart({labels:peers.map(p=>p.t),h:190,pct:true,zero:true,series:[
        {name:t("inflDragPct"),color:CC.red,kind:"bar",data:peers.map(p=>p.v)}]})}</div>
    <div class="chart-box"><div class="ch"><h4>${ZH()?"名义 vs 通胀调整后的所有者收益":"Nominal vs inflation-adjusted owner earnings"}</h4></div>
      ${chart({labels:co.p,h:190,fmt:v=>fmtC(v,null,0),series:[
        {name:t("oeNominal"),color:CC.gold,kind:"bar",data:m.ownerEarnings},
        {name:t("oeReal"),color:CC.green,data:m.oeReal}]})}</div>
  </div>`;
}

/* ================= 12. Business mix + look-through ================= */
function viewSegments(co,m){
  const i=m.N-1;
  const groups = co.seg||[];
  const gHtml = groups.map((g,gi)=>{
    const lastIdx=g.p.length-1;
    const tot = g.rows.reduce((a,r)=>a+(r.v[lastIdx]||0),0);
    const pctUnit = g.unit==="pct";
    const colors=[CC.blue,CC.gold,CC.green,CC.violet,CC.teal,CC.red];
    const rows = g.rows.map((r,ri)=>{
      const v=r.v[lastIdx], share=pctUnit? v : safe(v,tot);
      const prev=g.p.length>1? r.v[lastIdx-1] : NaN;
      const gr = isFinite(prev)&&prev? (v-prev)/Math.abs(prev) : NaN;
      const estMark = (r.est&&r.est[lastIdx])? '<span class="tx-mut" title="estimate">°</span>' : "";
      return `<tr class="row"><td class="c1"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${colors[ri%6]};margin-right:7px"></span>${ZH()?r.zh:r.en}${estMark}</td>
        ${g.p.map((_,k)=>`<td class="cv">${pctUnit? pct(r.v[k],0) : fmtC(r.v[k],co)}</td>`).join("")}
        <td class="cv">${pct(share,1)}</td>
        <td class="cv ${cls(gr)}">${isFinite(gr)?pctS(gr):"—"}</td>
        <td style="width:120px;padding-right:9px"><div class="bar-track"><div class="bar-fill" style="width:${(share*100).toFixed(1)}%;background:${colors[ri%6]}"></div></div></td></tr>`;
    }).join("");
    return `<div class="panel" style="margin-top:12px"><div class="panel-hd"><h3>${ZH()?g.zh:g.en}</h3>
      ${pctUnit?`<span class="sub">${ZH()?"占比口径":"share basis"}</span>`:""}</div>
      <div class="panel-bd scroll-x" style="padding:0 6px 6px">
      <table class="ft"><thead><tr><th style="min-width:180px">${ZH()?"分部":"Segment"}</th>
        ${g.p.map(p=>`<th>${p}</th>`).join("")}<th>${t("segMix")}</th><th>${t("yoy")}</th><th></th></tr></thead>
      <tbody>${rows}</tbody></table></div></div>`;
  }).join("");

  const lt = co.sector==="insurance" ? lookThrough(co,m) : "";

  return `<div class="sect-title"><span class="kicker">Business Mix</span><h2>${ZH()?"收入与利润的来源结构":"Where the revenue and profit come from"}</h2></div>
  <p class="sect-desc">${t("segNote")}</p>
  ${groups.length? gHtml : `<div class="note w">${t("segNone")}</div>`}
  ${(co.segNoteZh||co.segNoteEn)?`<div class="note g" style="margin-top:12px;line-height:1.8">${ZH()?co.segNoteZh:co.segNoteEn}</div>`:""}
  ${lt}`;
}

function lookThrough(co,m){
  const i=m.N-1;
  const H = (HOLD[STATE.co] || co.holdings || []).map(h=>Object.assign({},h));
  const base = co.opEarnings? co.opEarnings[i] : co.is.netIncome[i];
  let addl=0, anyFilled=false;
  const rows = H.map((h,k)=>{
    const share = (isFinite(h.own)&&isFinite(h.ni))? h.own*h.ni : NaN;
    const div   = isFinite(h.div)? h.div : NaN;
    const ret   = isFinite(share)? share-(isFinite(div)?div:0) : NaN;
    const net   = isFinite(ret)? ret*(1-S.ltTax) : NaN;
    if(isFinite(net)){ addl+=net; anyFilled=true; }
    const inp=(f,v,ph)=>`<input class="inp" style="padding:4px 7px;font-size:11px;text-align:right;min-width:92px"
       value="${v===null||v===undefined||!isFinite(v)?"":v}" placeholder="${ph}"
       onchange="setHold(${k},'${f}',this.value)">`;
    return `<tr class="row"><td class="c1">${ZH()?h.zh:h.en}
        ${h.src?`<div style="font-size:9.5px;color:var(--tx4)">${h.src}</div>`:""}</td>
      <td class="cv">${inp("own",h.own,"0.00")}</td>
      <td class="cv">${inp("ni",h.ni,"—")}</td>
      <td class="cv">${isFinite(share)?fmtC(share,co):"—"}</td>
      <td class="cv">${inp("div",h.div,"—")}</td>
      <td class="cv ${isFinite(ret)?"tx-gold":""}">${isFinite(ret)?fmtC(ret,co):"—"}</td></tr>`;
  }).join("");

  return `<div class="panel" style="margin-top:16px"><div class="panel-hd"><h3>${t("lookThrough")}</h3>
      <span class="spacer"></span><button class="btn sm" onclick="addHold()">+ ${t("ltAdd")}</button></div>
    <div class="panel-bd">
      <p style="font-size:11.5px;color:var(--tx2);line-height:1.8;margin-bottom:12px">${t("ltIntro")}</p>
      <div class="note w" style="margin-bottom:12px;font-size:10.5px">${t("ltEditNote")}</div>
      <div class="scroll-x"><table class="ft"><thead><tr>
        <th style="min-width:160px">${t("ltHolding")}</th><th>${t("ltOwn")}</th><th>${t("ltNI")} (${co.sym}M)</th>
        <th>${t("ltShare")}</th><th>${t("ltDiv")} (${co.sym}M)</th><th>${t("ltRetained")}</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <div class="ctrl" style="margin-top:14px;max-width:300px">
        <div class="cl"><span>${t("ltTaxRate")}</span><b>${pct(S.ltTax,0)}</b></div>
        <input type="range" min="0" max="0.3" step="0.01" value="${S.ltTax}" oninput="setAssump('ltTax',this.value)"></div>
      <div class="grid g3" style="margin-top:12px">
        <div class="stat" style="background:var(--bg2)"><div class="k">${ZH()?"报表营业利润":"Reported operating earnings"}</div>
          <div class="v">${fmtC(base,co)}</div></div>
        <div class="stat" style="background:var(--bg2)"><div class="k">${ZH()?"+ 被投公司留存部分（税后）":"+ Retained share of investees, after tax"}</div>
          <div class="v ${anyFilled?"acc":""}">${anyFilled?fmtC(addl,co):"—"}</div></div>
        <div class="stat" style="background:var(--bg2)"><div class="k">${t("ltTotal")}</div>
          <div class="v gold">${anyFilled?fmtC(base+addl,co):"—"}</div>
          <div class="d">${anyFilled?`${t("ltVsReported")} ${pctS(addl/Math.abs(base))}`:""}</div></div>
      </div>
    </div></div>`;
}
