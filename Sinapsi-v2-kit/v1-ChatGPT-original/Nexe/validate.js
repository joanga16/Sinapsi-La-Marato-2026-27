// Comprovació posterior sense utilitzar el generador de candidats.
const key=x=>[x.p,x.v,x.a].join('-'), sig=x=>[key(x),x.d,x.s,x.e,...x.r].join('|')
function audit(plan,baseline=context(plan.code)){
 const {xs,anchors,code}=plan,c=baseline,errors=[],busy={},load={}
 const check=(ok,k)=>{if(!ok)errors.push(k)}
 for(let x of c.locks)check(xs.some(y=>y.id===x.id&&sig(y)===sig(x)),x.id)
 for(let x of [...xs].sort(chrono)){
  const {p,d,s,e,r,a}=x,k=key(x),h=c.hours[p][d%7+1]
  check(h&&s>=h[0]&&e<=h[1]&&e-s===+activities[a].durada_min,k+' durada o disponibilitat')
  check(pairs[a].some(t=>t.join()===r.join()),k+' grups')
  check(!D.tancaments.some(t=>t.data===iso(d)),k+' tancament')
  check(x.id?c.locks.some(y=>sig(y)===sig(x)&&y.id===x.id):d*1440+s>=c.start,k+' reserva o passat')
  check(!(code==='E02'&&p==='P001'&&!d&&s<570&&e>540),k+' cancel·lació')
  for(let id of r){
   if(!x.id)check(c.free[d]?.[id]?.some(([l,u])=>l<=s&&u>=e+10),k+' FREE '+id)
   check((busy[id+d]??0)<=s,k+' solapament '+id)
   busy[id+d]=e+10
  }
  load[p+d]=(load[p+d]||0)+e-s
  check(load[p+d]<=+people[p].max_min_actius_dia,k+' màxim diari')
 }
 for(let p of ids){
  const all=xs.filter(x=>x.p===p).sort(chrono),d0=anchors[p]
  if(d0==null){check(all.every(x=>x.id)&&plan.issues.some(i=>i.p===p),p+' incomplet');continue}
  check(d0>=day(people[p].d0_min)&&d0<=day(people[p].d0_max),p+' D0')
  for(let i=1;i<all.length;i++){
   let x=all[i-1],y=all[i]
   check(x.d!==y.d||y.s>=x.e+gap(x,y),key(y)+' trasllat')
   check(visits.indexOf(x.v)<=visits.indexOf(y.v),p+' ordre')
  }
  check(all[0]?.a===1,p+' consentiment')
  for(let v of D.visites){
   let id=v.visit_id,parts=all.filter(x=>x.v===id),a=index(parts,'a'),label=p+' '+id
   if(parts.map(x=>x.a).sort().join()!==needed(p,id).sort().join()){errors.push(label+' SoA');continue}
   check(parts.every(x=>x.d>=d0+ +v.dia_min&&x.d<=d0+ +v.dia_max),label+' finestra')
   check(parts[parts.length-1].a===10&&chrono(a[3],a[2])<0,label+' seqüència')
   if(a[8])check(chrono(a[2],a[8])<0,label+' autorització')
   if(a[9])check(chrono(a[8],a[9])<0&&(id!=='B'||a[9].d===d0),label+' administració')
   if(a[5]&&a[8]){
    const ready=id==='S'?Math.max(a[3].d+2,a[5].d+1+(code==='E04'&&p==='P001'?3:0),a[6].d+1):a[5].d+1
    check(a[8].d*1440+a[8].s>=ready*1440+480,label+' informes')
   }
   if(a[6]&&a[7])check(a[6].d!==a[7].d,label+' PET')
  }
 }
 return errors
}
// Cerca local per canviar una única cita sense moure la resta.
function alternatives(plan,x){
 const baseline=context(plan.code),c=context(plan.code), others=plan.xs.filter(y=>key(y)!==key(x)), options=[]
 if(x.id||plan.issues.length)return []
 for(let y of others)if(!y.id)book(c,y)
 let v=D.visites.find(y=>y.visit_id===x.v),base=plan.anchors[x.p]
 for(let d=Math.max(0,base+ +v.dia_min);d<=base+ +v.dia_max;d++){
  for(let t=480;t<900;t+=5){
   let y=slot(c,x.p,x.v,x.a,d,t)
   if(!y)break
   t=y.s
   if(d===x.d&&x.s===t||others.some(z=>z.p===x.p&&z.d===d&&z.s<y.e+gap(y,z)&&y.s<z.e+gap(z,y)))continue
   if(!audit({...plan,xs:[...others,y]},baseline).length){options.push(y);if(options.length===3)return options;t+=25}
  }
 }
 return options
}
