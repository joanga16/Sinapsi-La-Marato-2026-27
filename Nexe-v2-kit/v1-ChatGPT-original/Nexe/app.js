const paths={
 cal:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 14h1m4 0h1m-6 3h1',
 people:'M15 21v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 4 0 7m0 4q5 1 4 6',
 history:'M3 11a9 9 0 1 1 2 7M3 4v7h6m3-4v6l4 2',
 file:'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6m-6 4h5',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',close:'M5 5l14 14M5 19L19 5',
 check:'M4 12l5 5L20 6',circle:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 6-6',
 bolt:'M14 2L4 14h7l-1 8 10-12h-7z',download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
 tune:'M3 7h6m4 0h8M3 17h11m4 0h3M9 5h4v4H9zM14 15h4v4h-4z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 heart:'M12 21L3 12C-2 4 7 0 12 6c5-6 14-2 9 6z',list:'M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1',
 alert:'M12 3L2 21h20zM12 9v5m0 3v.2',swap:'M3 7h17l-4-4M21 17H4l4 4'}
const icon=k=>k?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>':''
const btn=(label,fn,i='',cls='')=>'<button class="'+cls+'" onclick="'+fn+'" aria-label="'+label+'">'+icon(i)+label+'</button>',
 arrow=(i,fn,title)=>'<button class="square" onclick="'+fn+'" aria-label="'+title+'">'+icon(i)+'</button>',
 pill=(s,c='',i='')=>'<span class="pill '+c+'">'+icon(i)+s+'</span>',
 row=(a,b)=>'<div class="row">'+a+b+'</div>', box=s=>'<div class="box">'+s+'</div>',
 note=(s,c='')=>'<div class="note '+c+'">'+s+'</div>',
 esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),
 select=(items,value,fn,label)=>'<select aria-label="'+label+'" onchange="'+fn+'">'+items.map(([v,t])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+t+'</option>').join('')+'</select>',
 table=(headers,rows)=>'<div class="scroll"><table><thead><tr>'+headers.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<div class="empty">Sense registres</div>')+'</div>',
 months='gener febrer març abril maig juny juliol agost setembre octubre novembre desembre'.split(' '),
 weekdays='Dilluns Dimarts Dimecres Dijous Divendres Dissabte Diumenge'.split(' '),
 dt=d=>new Date(origin+d*86400000),num=d=>dt(d).getUTCDate(),month=d=>months[dt(d).getUTCMonth()],
 date=d=>num(d)+' '+month(d).slice(0,3)+'.',when=x=>date(x.d)+' · '+hm(x.s)+'–'+hm(x.e),
 short=['','Consentiment','Neurologia','Extracció','Neuropsicologia','RM cerebral','PET amiloide','PET tau','Validació','Administració','Tancament'],
 services=['Neurologia','Infermeria','Neuropsicologia','Imatge'],color=x=>'c'+services.indexOf(activities[x.a].servei),
 titles=['Agenda','Participants','Incidències','Protocol','Historial'],icons=['cal','people','bolt','file','history'],
 scenarios=['Base','Avaria de la RM','Cancel·lació del consentiment','PET fora de servei','Retard de l’informe de RM','Disponibilitat reduïda','Saturació del PET'],
 title=c=>c==='BASE'?'Base':c+' · '+scenarios[+c.slice(1)],
 modes={compact:'Concentrar visites',fast:'Avançar dates'},
 $=id=>document.getElementById(id), modal=$('modal'),root=$('root')
let page=0,week=0,list=false,who='',res='',person='P001',log=[],requests={},approved=null,preview=null,cache={},timer
try{let stored=JSON.parse(localStorage.getItem('nexe-v1'));if(stored)({approved,log,requests}=stored)}catch{}
function save(){try{localStorage.setItem('nexe-v1',JSON.stringify({approved,log,requests}))}catch{notify('Sense persistència. Mantén la pestanya oberta.')}}
function record(actor,action,detail){log.unshift({time:new Date().toLocaleString('ca-ES'),actor,action,detail});save()}
function get(code='BASE',mode='compact'){return cache[code+mode]=cache[code+mode]||plan(code,mode)}
const current=()=>preview||approved||get(), valid=q=>!q.issues.length&&!audit(q).length,
 confirmed=x=>!!x.id||current()===approved||approved?.xs.some(y=>sig(y)===sig(x))&&current().code===approved.code,
 complete=x=>x.id==='AP001'&&current().code==='E01',
 options=ids.map(p=>[p,p]),personSelect=()=>select(options,person,'person=this.value;render()','Participant de demostració')
function notify(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3500)}
function show(t,s){modal.innerHTML=row('<h2>'+t+'</h2>',arrow('close','modal.close()','Tanca'))+s;if(!modal.open)modal.showModal();modal.scrollTop=0}
function go(n){modal.close();page=n;render();scrollTo(0,0)}
function render(){
 let q=current()
 $('head').innerHTML='<div><div class="logo"><svg viewBox="0 0 38 38" fill="none" stroke-width="6" stroke-linecap="round"><path stroke="#64e3c9" d="M5 29V11Q5 1 13 9L25 29Q33 37 33 27V9"/><path stroke="white" d="M5 29L15 15M23 23L33 9"/></svg>Nexe</div><nav>'+titles.map((t,i)=>btn(t+(i===4&&log.length?' ('+log.length+')':''),'go('+i+')',icons[i],page===i?'active':'')).join('')+'</nav><button class="user" onclick="go('+(page===5?0:5)+')"><span class="avatar">'+icon(page===5?'cal':'heart')+'</span><span>'+(page===5?'Coordinació':'Portal participant')+'</span></button></div>'
 root.innerHTML=[agenda,participants,incidents,protocol,historyPage,portal][page](q)
}
function intro(t,b='',sub='NEURO-RUTA 02 &nbsp; / &nbsp; v2.1'){
 return '<div class="intro row"><div><div class="eyebrow">'+sub+'</div><div class="flex"><h1>'+t+'</h1></div></div><div class="flex">'+b+'</div></div>'
}
function tiles(data){return '<div class="grid">'+data.map(([i,n,t],j)=>'<div class="tile c'+j+'"><span class="badgeicon">'+icon(i)+'</span><div><small>'+t+'</small><b>'+n+'</b></div></div>').join('')+'</div>'}
function agenda(q){
 let m=metrics(q.xs),err=audit(q),state=q===approved?'Validada':q.issues.length?'Incompleta':'Proposta',rows=q.xs.filter(x=>(!who||x.p===who)&&(!res||x.r.includes(res))), visible=rows.filter(x=>x.d>=week&&x.d<week+7)
 let header=intro('Agenda de l’assaig',btn('Comparar plans','compare()','swap')+btn('Simular incidència','go(2)','bolt')+btn(q===approved?'Exportar agenda':q.issues.length?'Veure conflicte':'Revisar proposta',q===approved?'download()':q.issues.length?'impact()':'review()',q===approved?'download':q.issues.length?'alert':'circle','primary'),'NEURO-RUTA 02 &nbsp; / &nbsp; v2.1 &nbsp; '+pill(state,q===approved?'':'amber'))
 let info=q.code!=='BASE'||preview?note(row('<b>'+title(q.code)+' · '+modes[q.mode]+'</b>','<div class="flex">'+btn('Veure impacte','impact()','','plain')+(preview?btn('Descartar','discard()'):btn('Restablir base','resetDemo()'))+'</div>'),q.issues.length?'alert':''):''
 if(Object.keys(requests).length)info+=note(row('Sol·licituds de canvi pendents · '+Object.keys(requests).length,btn('Revisar','inbox()')),'warning')
 let stats=tiles([['people',Object.keys(q.anchors).length+'<span class="muted"> / 10</span>','Participants planificats'],['cal',q.xs.length,'Activitats a l’agenda'],['clock',m.days,'Dies presencials totals'],[err.length||q.issues.length?'alert':'circle',err.length+q.issues.length,'Conflictes pendents']])
 let range=num(week)+(month(week)!==month(week+4)?' '+month(week):'')+' – '+num(week+4)+' '+month(week+4)+' 2027'
 let controls='<div class="calhead row"><div class="flex"><div class="arrows">'+arrow('left','shiftWeek(-7)','Setmana anterior')+arrow('right','shiftWeek(7)','Setmana següent')+'</div><h2>'+range+'</h2><span class="count">'+visible.length+' cites</span></div><div class="flex">'+select([['','Tots els participants'],...options],who,'filterBy(this.value,res)','Filtre de participant')+select([['','Tots els recursos'],...D.recursos.map(r=>[r.resource_id,r.nom])],res,'filterBy(who,this.value)','Filtre de recurs')+'<div class="tabs">'+btn('Setmana','list=false;render()','cal',list?'':'chosen')+btn('Llista','list=true;render()','list',list?'chosen':'')+'</div></div></div>'
 let cal='<div class="week">'+weekdays.slice(0,5).map((w,i)=>{
  let dayrows=visible.filter(x=>x.d===week+i)
  return '<div class="day"><div class="daytitle row"><span><b>'+two(num(week+i))+'</b> '+w+'</span><span class="count">'+dayrows.length+'</span></div>'+(dayrows.map(x=>'<button class="event '+color(x)+'" onclick="detail('+q.xs.indexOf(x)+')">'+row('<span>'+hm(x.s)+' – '+hm(x.e)+'</span>','<span class="flex">'+(confirmed(x)?icon('circle'):'')+x.p+'</span>')+'<strong>'+short[x.a]+'</strong></button>').join('')||'<div class="emptyday">Sense cites</div>')+'</div>'
 }).join('')+'</div>'
 return header+info+stats+'<section class="card">'+controls+(list?table(['Dia','Hora','Participant','Visita','Activitat','Recursos','Estat'],visible.map(x=>[date(x.d),hm(x.s)+' – '+hm(x.e),x.p,x.v,btn(short[x.a],'detail('+q.xs.indexOf(x)+')','','plain'),x.r.join(' + '),statusOf(x)])):'<div class="scroll">'+cal+'</div>')+'<div class="legend">'+services.map((s,i)=>'<span><i class="dot c'+i+'"></i>'+s+'</span>').join('')+'<span class="flex">'+icon('circle')+'Reserva fixada</span></div></section><div class="row" style="margin-top:12px">'+btn('Veure protocol','go(3)','file','plain')+btn('Anar a una data','jump()','cal','plain')+btn('Descarregar CSV','download()','download','plain')+'</div>'
}
function filterBy(p,r){who=p;res=r;let x=current().xs.find(y=>(!p||y.p===p)&&(!r||y.r.includes(r)));week=x?x.d-x.d%7:0;render()}
function shiftWeek(n){week=Math.min(329,Math.max(0,week+n));render()}
function jump(){show('Anar a una data','<input id="jumpdate" type="date" min="2027-02-01" max="2027-12-31" value="'+iso(week)+'">'+btn('Obrir setmana','jumpTo()','','primary'))}
function jumpTo(){let d=day($('jumpdate').value);if(d>=0&&d<=333){week=d-d%7;go(0)}}
function statusOf(x){return complete(x)?pill('Completada'):confirmed(x)?pill('Confirmada'):pill('Proposta','amber')}
function detail(i){
 let q=current(),x=q.xs[i],v=D.visites.find(y=>y.visit_id===x.v),base=q.anchors[x.p]
 show(short[x.a],'<p>'+statusOf(x)+' &nbsp; '+x.p+' · '+v.nom+' · '+activities[x.a].activity_id+'</p><h3>'+weekdays[x.d%7]+' '+when(x)+'</h3>'+box(activities[x.a].nom+'<p>'+x.r.map(r=>resources[r].nom+' ('+r+')').join(' + ')+'</p><small>Edifici '+building(x)+' · Reserva fins a les '+hm(x.e+10)+' amb marge</small>')+(base!=null?'<p>Finestra de visita · '+date(base+ +v.dia_min)+' – '+date(base+ +v.dia_max)+'</p>':'')+note(activities[x.a].nota+(x.a===4&&people[x.p].acompanyant_nps==='YES'?' · Amb acompanyant':'')+(x.a===5&&q.code==='E04'&&x.p==='P001'&&x.v==='S'?' · Retard de 3 dies':''))
 +btn("Veure itinerari","itinerary(ids["+ids.indexOf(x.p)+"])","people","plain")+(!x.id&&!q.issues.length?btn("Cercar alternatives","moveOptions("+i+")","swap","primary"):""))
}
function participants(q){
 return intro('Participants')+'<section class="card"><div class="calhead"><h2>Seguiment individual</h2><small>Obre l’itinerari per consultar totes les visites.</small></div>'+table(['Participant','D0 previst','PET tau','Acompanyant NPS','Límit diari','Activitats','Dies',''],ids.map((p,i)=>{
 let xs=q.xs.filter(x=>x.p===p),a=people[p]
 return ['<b>'+p+'</b>',q.anchors[p]!=null?date(q.anchors[p]):pill('Pendent','bad'),needed(p,'S').includes(7)?'Sí':'No',a.acompanyant_nps==='YES'?'Sí':'No',a.max_min_actius_dia+' min',xs.length,metrics(xs).days,btn('Itinerari','itinerary(ids['+i+'])','right','plain')]
 }))+'</section>'
}
function itinerary(p){
 let q=current(),xs=q.xs.filter(x=>x.p===p)
 show('Itinerari · '+p,'<p>'+metrics(xs).days+' dies presencials · '+xs.length+' activitats · D0 preferit '+date(day(people[p].d0_preferit))+'</p>'+btn('Filtrar agenda','go(0);filterBy(ids['+ids.indexOf(p)+'],String())','cal')+D.visites.map(v=>box('<h3>'+v.nom+'</h3>'+(xs.filter(x=>x.v===v.visit_id).map(x=>'<div class="line">'+row(btn(short[x.a],'detail('+q.xs.indexOf(x)+')','','plain'),when(x))+'</div>').join('')||'Pendent'))).join(''))
}
function incidents(){
 return intro('Simular incidència',btn('Tornar a l’agenda','go(0)','left'))+'<section class="card pad"><h2>Què passa si canvia la disponibilitat?</h2><p class="muted">Cada prova parteix de les dues reserves originals. Pots revisar el resultat sense modificar l’agenda validada.</p>'+D.incidencies.map((e,i)=>'<button class="option" onclick="simulate('+i+')">'+pill(e.scenario_id,i>3?'bad':'amber')+'<span>'+scenarios[i+1]+'<small>'+e.accio+'</small></span>'+icon('right')+'</button>').join('')+'</section>'
}
function simulate(i){
 let code=D.incidencies[i].scenario_id
 preview=get(code);who=res='';week=0;go(0);impact()
}
function discard(){preview=null;who=res='';week=0;go(0)}
function impact(){
 let q=current(),c=q.code,e=D.incidencies.find(x=>x.scenario_id===c)
 let body=e?'<p>'+e.accio+'</p><small>Escenari independent · '+e.trigger_at.replace('T',' ')+' · Hora local</small>':'<p>Agenda inicial de l’assaig</p>'
 const find=(a,src=q)=>src.xs.find(x=>x.p==='P001'&&x.v==='S'&&x.a===a)
 if(c==='E06')body+=note('<h3>10 PET amiloide obligatoris · 0 franges</h3><p>El bloqueig de febrer i març cobreix totes les finestres de selecció. Sense A06 no es pot validar l’elegibilitat. Es conserven les dues reserves originals.</p>Escalar a coordinació per habilitar capacitat autoritzada.','alert')
 else if(c==='E05')body+=note('<h3>P003 · Basal inviable</h3><p>Del 20 al 25 de febrer només hi ha un D0 disponible, dimarts 23. La finestra basal del 21 al 25 només permet 240 minuts aquell dimarts. Les activitats basals sumen 310 minuts, fins i tot sense trasllats.</p>Cal revisar la disponibilitat amb el participant. No es pot validar el conjunt.','alert')
 else if(c==='E01'||c==='E02'){
 let a=c==='E01'?5:1,x=initial.find(y=>y.a===a),y=find(a)
 body+=box('<h3>'+x.id+' · '+short[a]+' · P001</h3><p><del>'+when(x)+'</del></p>'+note('<b>'+when(y)+'</b> · '+y.r.join(' + '))+(c==='E01'?'RM01 bloquejada de 09:00 a 13:00. El marge acaba a les '+hm(y.e+10)+'. AP001 es considera completada a l’hora de l’avaria.':'Es manté AP002. El nou consentiment precedeix totes les proves.'))
 }else if(c==='E04')body+=box('Informe de RM de P001 · 3 feb. → 6 feb. a les 08:00<p>Validació de selecció prevista · '+when(find(8))+'</p>')
 else if(c==='E03')body+=box('PET01 bloquejat el 3 de febrer. PET amiloide de P001 proposat per al '+when(find(6))+'.')
 if(!q.issues.length)body+=note('Comprovació del pla · '+audit(q).length+' errors · '+q.xs.length+' activitats · '+metrics(q.xs).days+' dies presencials')
 show(title(c),body+row(btn('Veure agenda','modal.close()','cal'),q.issues.length?btn('Descartar','discard()','','primary'):q===approved?'':btn('Revisar proposta','review()','check','primary')))
}
function compare(){
 let q=current()
 show('Comparar estratègies','<p>'+title(q.code)+' · Resultats de dues cerques heurístiques sobre la mateixa base. Escollir-ne una obre una proposta nova.</p>'+Object.entries(modes).map(([m,t],i)=>{
  let a=get(q.code,m),b=metrics(a.xs)
  return '<button class="option '+(q===a?'selected':'')+'" onclick="choose('+i+')"><span>'+t+'<small>'+b.days+' dies presencials · '+b.wait+' min entre cites · '+b.cross+' canvis d’edifici</small><small>'+Object.keys(a.anchors).length+' itineraris complets · '+a.xs.length+' activitats</small></span>'+icon('right')+'</button>'
 }).join('')+note('Cada dia es compta una vegada per participant. El temps entre cites inclou trasllats i descansos del mateix dia. No es garanteix l’òptim global.'))
}
function choose(i){preview=get(current().code,Object.keys(modes)[i]);go(0)}
function differences(q,base){
 let old=Object.fromEntries(base.map(x=>[key(x),x])),changes=[]
 for(let x of q.xs){
  let y=old[key(x)]
  if(!y||sig(y)!==sig(x))changes.push([key(x),y?when(y)+' '+y.r.join('+'):'—',when(x)+' '+x.r.join('+')])
  delete old[key(x)]
 }
 return changes.concat(Object.values(old).map(y=>[key(y),when(y)+' '+y.r.join('+'),'—']))
}
function review(){
 let q=current(),errors=audit(q)
 if(q.issues.length||errors.length)return show('Validació bloquejada',note(errors.join(', ')||'Queden itineraris pendents.','alert'))
 let diff=differences(q,approved?.xs||initial),edits=diff.filter(x=>x[1]!=='—')
 show('Revisar proposta','<p>'+title(q.code)+' · '+modes[q.mode]+'</p>'+note('<b>10 itineraris complets · 0 errors detectats</b><br>Finestres, ordre, informes, marges, recursos i disponibilitat comprovats.')+box('<b>'+diff.length+' canvis</b> · '+(diff.length-edits.length)+' altes · '+edits.length+' modificacions o baixes'+(edits.length?'<details><summary>Revisar modificacions</summary>'+table(['Cita','Abans','Després'],edits)+'</details>':''))+(approved&&q.code!==approved.code?note('Aquesta simulació substituirà tota l’agenda validada anterior.','warning'):'')+'<label>Responsable<input id="actor" value="Coordinació" maxlength="60"></label><p><label>Motiu<input id="reason" maxlength="180" value="'+(q.reason||title(q.code)+' · '+modes[q.mode])+'"></label></p>'+row(btn('Comparar plans','compare()','swap'),btn('Validar agenda','approve()','check','primary')))
}
function approve(){
 let q=current(),actor=$('actor').value.trim(),reason=$('reason').value.trim()
 if(!actor||!reason||!valid(q)){return show('Revisió necessària','<p>Cal indicar el responsable i el motiu i superar les comprovacions.</p>'+btn('Revisar','review()'))}
 let diff=differences(q,approved?.xs||initial)
 for(let [k] of diff)delete requests[k]
 approved=q;preview=null;record(actor,'Agenda validada · '+reason,diff);go(0);notify('Agenda actualitzada al portal de demostració')
}
let candidates=[]
function moveOptions(i){
 let q=current(),x=q.xs[i]
 candidates=alternatives(q,x)
 show('Reprogramar · '+x.p,'<p>'+short[x.a]+' · '+when(x)+'</p><small>Es mantenen totes les altres cites. Cada alternativa supera la comprovació del pla complet.</small>'+ (candidates.map((y,j)=>btn(when(y)+' · '+y.r.join(' + '),'moveOne('+i+','+j+')','right','option')).join('')||note('No s’ha trobat cap alternativa local. Cal revisar l’itinerari amb coordinació.','warning')))
}
function moveOne(i,j){
 let q=current(),x=q.xs[i],y=candidates[j]
 preview={...q,xs:q.xs.map(z=>z===x?y:z).sort(chrono),reason:'Canvi de cita · '+key(x)}
 week=y.d-y.d%7;go(0);review()
}
function resetDemo(){
 show('Restablir la demostració','<p>Es recuperaran AP001 i AP002 i es retiraran les altres confirmacions i sol·licituds. Es conservarà l’historial.</p>'+btn('Restablir base','resetNow()','','primary'))
}
function resetNow(){let diff=differences({xs:initial},approved?.xs||initial);approved=null;requests={};record('Coordinació','Base restablerta',diff);discard()}
function historyPage(){
 return intro('Historial de canvis',btn('Restablir base','resetDemo()','history'))+'<div class="card pad"><h2>Registre local</h2><small>Les simulacions descartades no modifiquen l’agenda. Identificadors de cita per participant, visita i número d’activitat.</small>'+log.map((x,i)=>box('<small>#'+(log.length-i)+' · '+esc(x.time)+' · '+esc(x.actor)+'</small><h3>'+esc(x.action)+'</h3>'+(x.detail.length?'<details><summary>'+x.detail.length+' canvis</summary>'+table(['Cita','Abans','Després'],x.detail.map(r=>r.map(esc)))+'</details>':''))).join('')+box('Inici · AP001 i AP002 confirmades · 31 gener 2027')+'</div>'
}
function protocol(){
 return intro('Protocol i regles')+'<div class="card"><div class="pad"><h2>Calendari d’activitats</h2><p>X obligatòria · O condicionada a acceptació i elegibilitat · D0 primera administració</p></div>'+table(['Activitat','Minuts','Grups',...visits],D.schedule_of_activities.map((x,i)=>[x.activity_id+' · '+short[i+1],activities[i+1].durada_min,activities[i+1].grups_simultanis.replace(';',' + '),...visits.map(v=>x[v])]).concat([['Finestra en dies','','',...D.visites.map(v=>v.dia_min+'…'+v.dia_max)]]))+'<div class="pad"><h2>Restriccions del protocol</h2>'+D.regles.map(x=>'<div class="line"><b>'+x.rule_id+'</b> &nbsp; '+x.descripcio+'</div>').join('')+'</div></div>'
}
const live=()=>approved?.xs||initial
function portal(){
 let xs=live().filter(x=>x.p===person&&!(approved?.code==='E01'&&x.id==='AP001'))
 return '<div class="patient">'+intro('Les meves cites',personSelect()+btn('Imprimir','window.print()','file'),'Portal de demostració · '+person)+note('Només es mostren cites confirmades. Si demanes un canvi, la cita es manté fins que coordinació la revisi.')+(xs.length?xs.map((x,i)=>(!i||xs[i-1].d!==x.d?'<h2>'+weekdays[x.d%7]+' '+num(x.d)+' '+month(x.d)+' 2027</h2>':'')+box(row('<b>'+hm(x.s)+' – '+hm(x.e)+' · '+short[x.a]+'</b>',pill('Confirmada'))+'<p>Edifici '+building(x)+' · '+resources[x.r[1]].nom+'</p>'+(x.a===4&&people[x.p].acompanyant_nps==='YES'?'<p>Vine amb acompanyant.</p>':'')+(requests[key(x)]?pill('Canvi demanat','amber'):btn('Demanar un canvi','requestChange('+live().indexOf(x)+')','swap')))).join(''):box('Encara no tens cites confirmades.'))+'</div>'
}
function requestChange(i){
 let x=live()[i];requests[key(x)]=true;record(x.p,'Canvi sol·licitat · '+key(x)+' · '+when(x),[]);render();notify('Sol·licitud registrada en aquesta demo')
}
function inbox(){
 let q=approved||get()
 show('Sol·licituds pendents',Object.keys(requests).map(k=>{
  let i=q.xs.findIndex(x=>key(x)===k),x=q.xs[i]
  return box('<h3>'+k+' · '+short[x.a]+'</h3><p>'+when(x)+'</p>'+(preview?note('Descarta la proposta per revisar la cita vigent.','warning'):x.id?note('Reserva inicial protegida. Cal revisar-la manualment amb coordinació.','warning'):btn('Veure alternatives','moveOptions('+i+')')))
 }).join(''))
}
function download(){
 let q=current(),lines=[['participant','visita','activitat','data','inici','fi','recursos','estat','escenari','D0'],...q.xs.filter(x=>(!who||x.p===who)&&(!res||x.r.includes(res))).map(x=>[x.p,x.v,activities[x.a].activity_id,iso(x.d),hm(x.s),hm(x.e),x.r.join('+'),complete(x)?'Completada':confirmed(x)?'Confirmada':'Proposta',q.code,q.anchors[x.p]!=null?iso(q.anchors[x.p]):''])]
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Nexe-'+q.code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
render()
