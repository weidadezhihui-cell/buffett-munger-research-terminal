/* ================= Metric engine ================= */
const S = {                      // global, user-adjustable assumptions
  opCashPct:0.02,                // operating cash need as % of revenue
  mcMethod:"cons",               // cons | greenwald | da | pct
  mcPct:0.60,                    // maintenance share of capex when mcMethod="pct"
  sbcAddback:false,              // treat SBC as non-cash (Buffett says no)
  roiicWindow:3,                 // years for incremental ROIC
  inflation:0.03,                // annual inflation for the economic-depreciation view
  assetLife:7,                   // average depreciable life, years
  ltTax:0.13                     // deemed tax on investees' retained earnings
};

const n  = v => (typeof v==="number" && isFinite(v)) ? v : NaN;
const sum= (...a)=>a.reduce((x,y)=>x+(n(y)||0),0);
const safe=(a,b)=> (b && isFinite(a/b)) ? a/b : NaN;
const avg = a => { const f=a.filter(x=>isFinite(x)); return f.length? f.reduce((x,y)=>x+y,0)/f.length : NaN; };
const last= a => { for(let i=a.length-1;i>=0;i--) if(isFinite(a[i])) return a[i]; return NaN; };
const cagr=(a,b,y)=> (a>0&&b>0&&y>0)? Math.pow(b/a,1/y)-1 : NaN;

function compute(co){
  const N = co.p.length, is=co.is, bs=co.bs, cf=co.cf;
  const o = {N, p:co.p, co};
  const A = k => Array.from({length:N},(_,i)=>k(i));

  /* --- income-statement derived --- */
  o.revenue      = is.revenue.slice();
  o.grossMargin  = A(i=> safe(is.grossProfit[i], is.revenue[i]));
  o.ebitMargin   = A(i=> safe(is.ebit[i], is.revenue[i]));
  o.netMargin    = A(i=> safe(is.netIncome[i], is.revenue[i]));
  o.ebitda       = A(i=> is.ebit[i] + (is.daMemo[i]||0));
  o.effTax       = A(i=> safe(is.tax[i], is.pretax[i]));
  o.nopat        = A(i=> is.ebit[i] * (1 - co.taxNorm));
  o.revGrowth    = A(i=> i? safe(is.revenue[i]-is.revenue[i-1], Math.abs(is.revenue[i-1])) : NaN);
  o.epsGrowth    = A(i=> i? safe(is.epsDiluted[i]-is.epsDiluted[i-1], Math.abs(is.epsDiluted[i-1])) : NaN);

  /* --- balance-sheet derived --- */
  o.nwc          = A(i=> (bs.inventory[i]||0) + (bs.ar[i]||0) - (bs.ap[i]||0));
  o.nwcPct       = A(i=> safe(o.nwc[i], is.revenue[i]));
  o.totalDebt    = A(i=> (bs.stDebt[i]||0) + (bs.ltDebt[i]||0));
  o.liquid       = A(i=> (bs.cash[i]||0) + (bs.sti[i]||0));
  o.netCash      = A(i=> o.liquid[i] - o.totalDebt[i]);
  o.opCash       = A(i=> S.opCashPct * is.revenue[i]);
  o.excessCash   = A(i=> Math.max(0, o.liquid[i] - o.opCash[i]));
  o.ic           = A(i=> bs.equity[i] + o.totalDebt[i] - o.excessCash[i]);
  o.avgIC        = A(i=> i? (o.ic[i]+o.ic[i-1])/2 : o.ic[i]);
  o.avgEquity    = A(i=> i? (bs.equity[i]+bs.equity[i-1])/2 : bs.equity[i]);
  o.avgAssets    = A(i=> i? (bs.totalAssets[i]+bs.totalAssets[i-1])/2 : bs.totalAssets[i]);
  o.ppeSales     = A(i=> safe(bs.ppe[i], is.revenue[i]));
  o.bvps         = A(i=> safe(bs.equity[i], is.sharesDiluted[i]));

  /* --- returns --- */
  o.roic = A(i=> i? safe(o.nopat[i], o.avgIC[i]) : NaN);
  o.roe  = A(i=> i? safe(is.netIncome[i], o.avgEquity[i]) : NaN);
  o.roa  = A(i=> i? safe(is.netIncome[i], o.avgAssets[i]) : NaN);
  o.capTurn = A(i=> i? safe(is.revenue[i], o.avgIC[i]) : NaN);
  const w = S.roiicWindow;
  o.roiicFlag = A(i=> i<w ? "short" : (o.ic[i-1]-o.ic[i-1-w] > 0 ? "" : "nocap"));
  o.roiic = A(i=>{
    if(i<w) return NaN;
    const dN = o.nopat[i]-o.nopat[i-w], dI = o.ic[i-1]-o.ic[i-1-w];
    return (dI>0) ? dN/dI : NaN;
  });
  o.roiic1 = A(i=>{
    if(i<1) return NaN;
    const dN=o.nopat[i]-o.nopat[i-1], dI=o.ic[i]-o.ic[i-1];
    return (dI>0)? dN/dI : NaN;
  });

  /* --- cash flow derived --- */
  o.ocf   = cf.ocf.slice();
  o.capex = A(i=> Math.abs(cf.capex[i]||0));
  o.da    = A(i=> cf.cfDa[i]||0);
  o.sbc   = A(i=> cf.cfSbc[i]||0);
  o.acq   = A(i=> Math.abs(cf.acquisitions[i]||0));
  o.fcf   = A(i=> cf.ocf[i] - o.capex[i]);
  o.fcfAdj= A(i=> o.fcf[i] - (S.sbcAddback?0:o.sbc[i]));
  o.dNWC  = A(i=> i? o.nwc[i]-o.nwc[i-1] : 0);
  o.dRev  = A(i=> i? is.revenue[i]-is.revenue[i-1] : 0);
  o.cashConv = A(i=> safe(cf.ocf[i], is.netIncome[i]));
  o.accrual  = A(i=> i? safe(is.netIncome[i]-cf.ocf[i], o.avgAssets[i]) : NaN);

  /* --- maintenance vs growth capex --- */
  const psAvg = avg(o.ppeSales), nwcAvg = avg(o.nwcPct);
  const gw = i => Math.min(o.capex[i], Math.max(0, o.dRev[i]) * psAvg);   // Greenwald
  o.mcGreenwald = A(i=> Math.max(0, o.capex[i]-gw(i)));
  o.mcDA        = A(i=> Math.min(o.capex[i], o.da[i]));
  o.mcPctM      = A(i=> o.capex[i]*S.mcPct);
  o.mcCons      = A(i=> Math.min(o.capex[i], Math.max(o.mcGreenwald[i], o.mcDA[i])));
  o.maintCapex  = A(i=> ({cons:o.mcCons, greenwald:o.mcGreenwald, da:o.mcDA, pct:o.mcPctM}[S.mcMethod]||o.mcCons)[i]);
  o.growthCapex = A(i=> Math.max(0, o.capex[i]-o.maintCapex[i]));
  o.growthNWC  = A(i=> Math.max(0, o.dRev[i]) * nwcAvg);
  o.maintNWC   = A(i=> Math.max(0, o.dNWC[i] - o.growthNWC[i]));

  /* --- owner earnings --- */
  const oeWith = mc => A(i=>
    is.netIncome[i] + o.da[i] + (S.sbcAddback? o.sbc[i]:0) - mc[i] - o.maintNWC[i]);
  o.ownerEarnings = oeWith(o.maintCapex);
  o.oeGreenwald   = oeWith(o.mcGreenwald);
  o.oeDA          = oeWith(o.mcDA);
  o.oeCons        = oeWith(o.mcCons);
  o.oeSpread      = A(i=>{ const a=[o.oeGreenwald[i],o.oeDA[i],o.oeCons[i]].filter(isFinite);
     return a.length? safe(Math.max(...a)-Math.min(...a), Math.abs(o.ownerEarnings[i])) : NaN; });
  o.ownerEarningsSimple = A(i=> is.netIncome[i] + o.da[i] - o.capex[i]);
  o.oeMargin = A(i=> safe(o.ownerEarnings[i], is.revenue[i]));

  /* --- free cash flow variants --- */
  o.fcff = A(i=> o.nopat[i] + o.da[i] - o.capex[i] - o.dNWC[i]);
  o.netBorrow = A(i=> (cf.debtIssued[i]||0) + (cf.debtRepaid[i]||0));
  o.fcfe = A(i=> o.fcff[i] + (is.interestExp[i]||0)*(1-co.taxNorm) + o.netBorrow[i]);

  /* --- reinvestment & implied growth --- */
  o.reinvest   = A(i=> o.capex[i] - o.da[i] + Math.max(0,o.dNWC[i]) + o.acq[i]);
  o.reinvRate  = A(i=> safe(o.reinvest[i], o.nopat[i]));
  o.implGrowth = A(i=> o.reinvRate[i]*o.roiic[i]);

  /* --- risk --- */
  o.intCov  = A(i=> Math.abs(is.interestExp[i])>0 ? safe(is.ebit[i], Math.abs(is.interestExp[i])) : NaN);
  o.ndEbitda= A(i=> safe(o.totalDebt[i]-o.liquid[i], o.ebitda[i]));
  o.debtEq  = A(i=> safe(o.totalDebt[i], bs.equity[i]));
  o.dso     = A(i=> safe(bs.ar[i]*365, is.revenue[i]));
  o.dio     = A(i=> safe(bs.inventory[i]*365, is.cogs[i]));
  o.dpo     = A(i=> safe(bs.ap[i]*365, is.cogs[i]));
  o.ccc     = A(i=> o.dso[i]+o.dio[i]-o.dpo[i]);

  /* --- capital allocation --- */
  o.buyback   = A(i=> Math.abs(cf.buyback[i]||0));
  o.dividends = A(i=> Math.abs(cf.dividends[i]||0));
  o.shareholderReturn = A(i=> o.buyback[i]+o.dividends[i]);
  o.srPctOE   = A(i=> safe(o.shareholderReturn[i], o.ownerEarnings[i]));
  o.payoutNI  = A(i=> safe(o.dividends[i], is.netIncome[i]));
  o.shareChg  = A(i=> i? safe(is.sharesDiluted[i]-is.sharesDiluted[i-1], is.sharesDiluted[i-1]) : NaN);
  o.netSharesRetired = A(i=> i? is.sharesDiluted[i-1]-is.sharesDiluted[i] : NaN);
  o.avgBuybackPx = A(i=> (o.netSharesRetired[i]>0)? o.buyback[i]/o.netSharesRetired[i] : NaN);

  /* --- inflation drag (Buffett 1983 appendix) --- */
  const infFac = Math.pow(1+S.inflation, S.assetLife/2);
  o.econDep   = A(i=> o.da[i]*infFac);
  o.depGap    = A(i=> Math.max(0, o.econDep[i]-o.maintCapex[i]));
  o.wcErosion = A(i=> Math.max(0, o.nwc[i])*S.inflation);
  o.inflTax   = A(i=> o.depGap[i]+o.wcErosion[i]);
  o.oeReal    = A(i=> o.ownerEarnings[i]-o.inflTax[i]);
  o.inflDrag  = A(i=> safe(o.inflTax[i], Math.abs(o.ownerEarnings[i])));

  /* --- market --- */
  const px = co.price, sh = co.shares;
  o.mktCap = px*sh;
  o.ev     = o.mktCap + last(o.totalDebt) - last(o.liquid);
  o.pe     = safe(o.mktCap, last(is.netIncome));
  o.pb     = safe(o.mktCap, last(bs.equity));
  o.ps     = safe(o.mktCap, last(is.revenue));
  o.evEbit = safe(o.ev, last(is.ebit));
  o.fcfYield = safe(last(o.fcfAdj), o.mktCap);
  o.oeYield  = safe(last(o.ownerEarnings), o.mktCap);
  o.oeRealYield = safe(last(o.oeReal), o.mktCap);
  o.earnYield= safe(last(is.netIncome), o.mktCap);

  /* --- 5y aggregates --- */
  const yrs = N-1;
  o.revCagr = cagr(is.revenue[0], is.revenue[N-1], yrs);
  o.epsCagr = cagr(is.epsDiluted[0], is.epsDiluted[N-1], yrs);
  o.oeCagr  = cagr(o.ownerEarnings[1], o.ownerEarnings[N-1], yrs-1);
  o.bvCagr  = cagr(o.bvps[0], o.bvps[N-1], yrs);
  o.roicAvg = avg(o.roic.slice(1));
  o.roeAvg  = avg(o.roe.slice(1));
  o.gmAvg   = avg(o.grossMargin);
  o.reinvAvg= avg(o.reinvRate.slice(1));
  o.roiicAvg= avg(o.roiic.filter(isFinite));
  return o;
}

/* ================= DCF ================= */
function dcf(cf0, g1, g2, gT, r, yrs1=5, yrs2=5){
  if(!isFinite(cf0)||!isFinite(r)||r<=gT) return {pv:NaN, flows:[], tv:NaN};
  let v=0, c=cf0; const flows=[];
  for(let y=1;y<=yrs1;y++){ c*=(1+g1); const pv=c/Math.pow(1+r,y); v+=pv; flows.push({y,c,pv}); }
  for(let y=yrs1+1;y<=yrs1+yrs2;y++){ c*=(1+g2); const pv=c/Math.pow(1+r,y); v+=pv; flows.push({y,c,pv}); }
  const tv = c*(1+gT)/(r-gT), tvPv = tv/Math.pow(1+r, yrs1+yrs2);
  return {pv:v+tvPv, flows, tv, tvPv, opPv:v, tvShare:safe(tvPv, v+tvPv)};
}
/* solve for the 10-year growth rate the market price implies */
function reverseDcf(cf0, target, gT, r, yrs=10){
  let lo=-0.30, hi=0.80;
  const f = g => dcf(cf0, g, g, gT, r, yrs, 0).pv - target;
  if(!isFinite(f(lo))||!isFinite(f(hi))) return NaN;
  if(f(lo)>0) return lo; if(f(hi)<0) return hi;
  for(let i=0;i<80;i++){ const m=(lo+hi)/2; (f(m)<0? lo=m : hi=m); }
  return (lo+hi)/2;
}
