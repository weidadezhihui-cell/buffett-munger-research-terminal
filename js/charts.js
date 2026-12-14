/* ================= Lightweight SVG charts ================= */
const CC = {blue:"#4DA3FF",gold:"#D9A441",green:"#2FBF86",red:"#F0604D",violet:"#9A7BFF",teal:"#36C3C3",grey:"#6F7F94"};

function niceScale(min,max,ticks=4){
  if(!isFinite(min)||!isFinite(max)) return {lo:0,hi:1,step:1};
  if(min===max){ min-=Math.abs(min||1)*.5; max+=Math.abs(max||1)*.5; }
  const span=max-min, raw=span/ticks, mag=Math.pow(10,Math.floor(Math.log10(raw)));
  const norm=raw/mag, step=(norm<=1?1:norm<=2?2:norm<=2.5?2.5:norm<=5?5:10)*mag;
  return {lo:Math.floor(min/step)*step, hi:Math.ceil(max/step)*step, step};
}
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

/* type: "line" | "bar" | "combo"  (combo: series[].kind = 'bar'|'line') */
function chart(opt){
  const {labels=[], series=[], h=168, fmt=(v=>v.toFixed(1)), zero=false, pct=false, stackHint=""} = opt;
  const W=560, H=h, mL=46, mR=10, mT=10, mB=22;
  const iw=W-mL-mR, ih=H-mT-mB;
  const all=[]; series.forEach(s=>s.data.forEach(v=>{ if(isFinite(v)) all.push(v); }));
  if(!all.length) return `<div style="height:${h}px;display:grid;place-items:center;color:var(--tx4);font-size:11px">—</div>`;
  let mn=Math.min(...all), mx=Math.max(...all);
  if(zero||series.some(s=>s.kind==="bar")) { mn=Math.min(0,mn); mx=Math.max(0,mx); }
  const sc=niceScale(mn,mx,4);
  const X = i => mL + (labels.length>1 ? i*iw/(labels.length-1) : iw/2);
  const Xb= i => mL + (i+0.5)*iw/labels.length;
  const Y = v => mT + ih - (v-sc.lo)/(sc.hi-sc.lo)*ih;
  let g="";
  for(let v=sc.lo; v<=sc.hi+1e-9; v+=sc.step){
    const y=Y(v);
    g+=`<line class="${Math.abs(v)<1e-9?'zl':'gl'}" x1="${mL}" y1="${y.toFixed(1)}" x2="${W-mR}" y2="${y.toFixed(1)}"/>`;
    g+=`<text x="${mL-6}" y="${(y+3).toFixed(1)}" text-anchor="end">${pct?(v*100).toFixed(0)+"%":fmt(v)}</text>`;
  }
  labels.forEach((l,i)=>{ const x=series.some(s=>s.kind==="bar")?Xb(i):X(i);
    g+=`<text x="${x.toFixed(1)}" y="${H-6}" text-anchor="middle">${esc(l)}</text>`; });

  const bars = series.filter(s=>s.kind==="bar"), lines = series.filter(s=>s.kind!=="bar");
  const bw = Math.max(3,(iw/labels.length)*0.62/Math.max(1,bars.length));
  bars.forEach((s,si)=> s.data.forEach((v,i)=>{
    if(!isFinite(v)) return;
    const y0=Y(0), y1=Y(v), x=Xb(i)-(bars.length*bw)/2+si*bw;
    g+=`<rect x="${x.toFixed(1)}" y="${Math.min(y0,y1).toFixed(1)}" width="${(bw-1.5).toFixed(1)}" height="${Math.max(1,Math.abs(y1-y0)).toFixed(1)}" fill="${s.color}" opacity="${s.op||.82}" rx="1.5"/>`;
  }));
  lines.forEach(s=>{
    const useBarX = bars.length>0;
    const pts=s.data.map((v,i)=> isFinite(v)? `${(useBarX?Xb(i):X(i)).toFixed(1)},${Y(v).toFixed(1)}`:null).filter(Boolean);
    if(!pts.length) return;
    if(s.area){
      const x0=pts[0].split(",")[0], x1=pts[pts.length-1].split(",")[0];
      g+=`<polygon points="${x0},${Y(sc.lo).toFixed(1)} ${pts.join(" ")} ${x1},${Y(sc.lo).toFixed(1)}" fill="${s.color}" opacity=".1"/>`;
    }
    g+=`<polyline points="${pts.join(" ")}" fill="none" stroke="${s.color}" stroke-width="${s.w||2}" stroke-linejoin="round" stroke-linecap="round" ${s.dash?'stroke-dasharray="4 3"':''}/>`;
    s.data.forEach((v,i)=>{ if(isFinite(v)) g+=`<circle cx="${(useBarX?Xb(i):X(i)).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.6" fill="var(--panel)" stroke="${s.color}" stroke-width="1.6"/>`; });
  });
  const lgd = series.length>1 ? `<div class="lgd">${series.map(s=>`<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join("")}</div>` : "";
  return `<svg class="cv" viewBox="0 0 ${W} ${H}" style="width:100%;height:${h}px;display:block">${g}</svg>${lgd}`;
}

function spark(data,color="#4DA3FF",w=72,hh=30){
  const d=data.filter(isFinite); if(d.length<2) return "";
  const mn=Math.min(...d), mx=Math.max(...d), r=(mx-mn)||1;
  const pts=data.map((v,i)=> isFinite(v)? `${(i*w/(data.length-1)).toFixed(1)},${(hh-2-((v-mn)/r)*(hh-6)).toFixed(1)}`:null).filter(Boolean);
  return `<svg class="spark" viewBox="0 0 ${w} ${hh}"><polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}

/* horizontal waterfall-ish bridge for owner earnings */
function bridge(items,h=190){
  const W=560,H=h,mL=8,mR=8,mT=12,mB=34, iw=W-mL-mR, ih=H-mT-mB;
  let run=0; const pts=[];
  items.forEach(it=>{ if(it.total){ pts.push({...it,from:0,to:it.v}); run=it.v; } else { pts.push({...it,from:run,to:run+it.v}); run+=it.v; } });
  const vals=pts.flatMap(p=>[p.from,p.to]).filter(isFinite);
  let mn=Math.min(0,...vals), mx=Math.max(0,...vals); const sc=niceScale(mn,mx,3);
  const Y=v=> mT+ih-(v-sc.lo)/(sc.hi-sc.lo)*ih;
  const bw=iw/pts.length*0.6;
  let g=`<line class="zl" x1="${mL}" y1="${Y(0).toFixed(1)}" x2="${W-mR}" y2="${Y(0).toFixed(1)}"/>`;
  pts.forEach((p,i)=>{
    const x=mL+(i+0.5)*iw/pts.length-bw/2, y0=Y(p.from), y1=Y(p.to);
    const col=p.total?CC.gold:(p.v>=0?CC.green:CC.red);
    g+=`<rect x="${x.toFixed(1)}" y="${Math.min(y0,y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2,Math.abs(y1-y0)).toFixed(1)}" fill="${col}" opacity="${p.total?.95:.8}" rx="2"/>`;
    g+=`<text x="${(x+bw/2).toFixed(1)}" y="${(Math.min(y0,y1)-4).toFixed(1)}" text-anchor="middle" style="fill:${col};font-size:9px">${p.lbl2||""}</text>`;
    g+=`<text x="${(x+bw/2).toFixed(1)}" y="${H-18}" text-anchor="middle" style="font-size:8.5px">${esc(p.lbl)}</text>`;
    if(p.lbl_b) g+=`<text x="${(x+bw/2).toFixed(1)}" y="${H-7}" text-anchor="middle" style="font-size:8.5px">${esc(p.lbl_b)}</text>`;
  });
  return `<svg class="cv" viewBox="0 0 ${W} ${H}" style="width:100%;height:${h}px;display:block">${g}</svg>`;
}

/* horizontal gauge: value vs reference band */
function gauge(v, lo, hi, marks=[], color=CC.blue){
  if(!isFinite(v)) return `<div style="color:var(--tx4);font-size:11px">—</div>`;
  const p = Math.max(0,Math.min(1,(v-lo)/(hi-lo)))*100;
  const mk = marks.map(m=>{
    const mp=Math.max(0,Math.min(1,(m.v-lo)/(hi-lo)))*100;
    return `<div style="position:absolute;left:${mp}%;top:-3px;bottom:-3px;width:1px;background:var(--tx4)"></div>
            <div style="position:absolute;left:${mp}%;top:9px;transform:translateX(-50%);font-size:8.5px;color:var(--tx4);white-space:nowrap">${esc(m.l)}</div>`;
  }).join("");
  return `<div style="position:relative;margin:4px 0 16px"><div class="bar-track" style="height:6px">
    <div class="bar-fill" style="width:${p}%;background:${color}"></div></div>${mk}</div>`;
}
