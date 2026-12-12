// Dies naturals relatius a l'1 de febrer. Minuts de rellotge local.
const origin=Date.UTC(2027,1,1), day=s=>(Date.parse(s)-origin)/86400000,
 iso=d=>new Date(origin+d*86400000).toISOString().slice(0,10),
 min=s=>+s.slice(0,2)*60 + +s.slice(3,5), two=n=>String(n).padStart(2,'0'),
 hm=t=>two(Math.floor(t/60))+':'+two(t%60),
 index=(xs,k)=>Object.fromEntries(xs.map(x=>[x[k],x])),
 people=index(D.participants,'participant_id'), ids=Object.keys(people),
 resources=index(D.recursos,'resource_id'), activities=[null,...D.activitats],
 visits=D.visites.map(v=>v.visit_id),
 initial=D.cites_inicials.map(x=>({p:x.participant_id,v:x.visit_id,a:+x.activity_id.slice(1),d:day(x.data),s:min(x.inici),e:min(x.fi),r:x.resource_ids.split(';'),id:x.appointment_id})),
 chrono=(x,y)=>x.d-y.d||x.s-y.s, building=x=>resources[x.r[1]].edifici,
 gap=(x,y)=>x.a===4||building(x)!==building(y)?15:5,
 needed=(p,v)=>D.schedule_of_activities.filter(x=>x[v]==='X'||x[v]==='O'&&people[p].accepta_tau==='YES'&&people[p].elegible_tau==='YES').map(x=>+x.activity_id.slice(1)),
 pairs=activities.map(x=>{
 if(!x)return [];
 let [a,b]=x.grups_simultanis.split(';').map(g=>Object.keys(resources).filter(k=>resources[k].group_id===g))
 return a.flatMap(i=>b.map(j=>[i,j]))
})
function context(code){
 const event=D.incidencies.find(x=>x.scenario_id===code), free={}, hours={}, locks=initial.filter(x=>x.id!==event?.reference)
 for(const x of D.calendaris_2027){
  const d=day(x.data), r=x.resource_id
  if(d<0||x.status==='BUSY'||x.status==='RESERVED'&&event?.reference!==x.reference)continue
  let slots=[[min(x.inici),min(x.fi)]]
  if(event&&event.type.startsWith('BLOCK')&&[r,resources[r].group_id].includes(event.target_id)){
   let dates=event.data_o_periode.split('/')
   if(x.data>=dates[0]&&x.data<=dates[dates.length-1])slots=slots.flatMap(([l,h])=>[[l,Math.min(h,min(event.inici))],[Math.max(l,min(event.fi)),h]]).filter(([l,h])=>l<h)
  }
  free[d]=free[d]||{};free[d][r]=free[d][r]||[]
  free[d][r].push(...slots)
 }
 for(let x of D.disponibilitat_participants)(hours[x.participant_id]=hours[x.participant_id]||{})[x.dia_setmana_iso]=[min(x.inici),min(x.fi)]
 if(code==='E05')hours.P003={2:[480,720],5:[480,720]}
 return {free,hours,locks,code,start:event?day(event.trigger_at.slice(0,10))*1440+min(event.trigger_at.slice(11)):-1440}
}
// Intersecció de franges lliures. Cada reserva ocupa també els 10 min posteriors.
function book(c,x){
 for(let r of x.r)c.free[x.d][r]=c.free[x.d][r].flatMap(([l,h])=>[[l,Math.min(h,x.s)],[Math.max(l,x.e+10),h]]).filter(([l,h])=>h>l)
}
function slot(c,p,v,a,d,t){
 let h=c.hours[p][d%7+1],f=c.free[d],dur=+activities[a].durada_min,best
 if(!f||!h)return
 for(let r of pairs[a])for(let [l,u] of f[r[0]]||[])for(let [i,j] of f[r[1]]||[]){
  let s=Math.max(l,i,t,h[0],c.start-d*1440),e=s+dur
  if(c.code==='E02'&&p==='P001'&&d===0&&s<570&&e>540){s=570;e=s+dur}
  if(e<=h[1]&&e+10<=Math.min(u,j)&&(!best||s<best.s))best={p,v,a,d,s,e,r}
 }
 return best
}
function metrics(xs){
 let days=new Set(),wait=0,cross=0,last={}
 for(let x of [...xs].sort(chrono)){
  let k=x.p+'/'+x.d,y=last[k]
  days.add(k)
  if(y){wait+=x.s-y.e;if(building(x)!==building(y))cross++}
  last[k]=x
 }
 return {days:days.size,wait,cross}
}
// Plantilles topològiques. Provar diversos ordres i dies d'inici.
const orders={
 S:['13564278','13546278','15362478','15632478','13654278','13425678','13245678','15342678','13562748','15362487','16354278','13562487','15673248','15634287','13256487','13524687'],
 B:['32894','34289','32489','43289','32849'],
 W8:['53289','35289','32589'], W12:['32894','34289','32489','43289','32849'],
 W24:['53427','73542','34257','53247','75324','57324','32457','43257']
}
function solveVisit(c,p,v,d0,prev,mode){
 const visit=D.visites.find(x=>x.visit_id===v),lo=Math.max(0,d0+ +visit.dia_min,prev?.d??0), hi=d0+ +visit.dia_max,
 required=needed(p,v),fixed=c.locks.filter(x=>x.p===p&&x.v===v)
 let score=Infinity,best
 for(let pat of orders[v==='W16'?'W8':v]||['3289']){
  let seq=[...pat.split('').map(Number),10].filter(a=>required.includes(a))
  for(let first=lo;first<=(fixed.length&&fixed[0].a===1?lo:hi);first++){
   let xs=[],last=prev,active=0,report=0,days=0,wait=0,cross=0,pet=-1
   for(let a of seq){
    let lock=fixed.find(x=>x.a===a),x
    let low=Math.max(first,last?.d??0,a===8?report:0,a===7?pet+1:0,v==='B'&&a===9?d0:0)
    let high=Math.min(hi,v==='B'&&[3,2,8,9].includes(a)?d0:hi)
    for(let d=low;d<=high;d++){
     if(lock&&lock.d!==d)continue
     let same=last?.d===d
     if((same?active:0)+ +activities[a].durada_min>+people[p].max_min_actius_dia)continue
     let t=same?last.e+gap(last,{r:pairs[a][0]}):480
     x=lock?(lock.s>=t?lock:null):slot(c,p,v,a,d,t)
     if(!x)continue
     // Si es reutilitza el mateix recurs, respectar el marge encara no descomptat.
     if(same&&x.s<last.e+10&&x.r.some(r=>last.r.includes(r))){
      x=lock?null:slot(c,p,v,a,d,last.e+10)
      if(!x)continue
     }
     if(same){wait+=x.s-last.e;cross+=+(building(x)!==building(last))}
     else{days++;active=0}
     active+=x.e-x.s
     if(a===6)pet=d
     if(v==='S'&&[3,5,6].includes(a)||[ 'W8','W16'].includes(v)&&a===5)
      report=Math.max(report,d+(a===3?2:1)+(c.code==='E04'&&p==='P001'&&v==='S'&&a===5?3:0))
     xs.push(x);last=x;break
    }
    if(!x)break
   }
   if(xs.length!==required.length)continue
   let cost=mode==='fast'?last.d*2000+last.e+days*60+wait:days*2000+wait+cross*15+last.d
   if(cost<score){score=cost;best=xs}
  }
 }
 return best
}
function plan(code='BASE',mode='compact'){
 let c=context(code),xs=[],anchors={},issues=[]
 for(let p of ids){
  const person=people[p],pref=day(person.d0_preferit)
  let dates=Array.from({length:day(person.d0_max)-day(person.d0_min)+1},(_,i)=>day(person.d0_min)+i)
  if(mode!=='fast')dates.sort((a,b)=>Math.abs(a-pref)-Math.abs(b-pref))
  let failed='S'
  for(let d0 of dates){
   if(!c.hours[p][d0%7+1]||!c.free[d0])continue
   let path=[]
   for(let v of visits){
    let part=solveVisit(c,p,v,d0,path[path.length-1],mode)
    if(!part){if(visits.indexOf(v)>visits.indexOf(failed))failed=v;break}
    path.push(...part)
   }
   if(path[path.length-1]?.v==='W24'){
    anchors[p]=d0;xs.push(...path)
    for(let x of path)if(!x.id)book(c,x)
    break
   }
  }
  if(!(p in anchors)){issues.push({p,v:failed});xs.push(...c.locks.filter(x=>x.p===p))}
 }
 return {code,mode,xs:xs.sort(chrono),anchors,issues}
}
