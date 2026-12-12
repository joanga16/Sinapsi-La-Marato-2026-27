const assert=require('node:assert/strict')
for(let code of ['BASE',...D.incidencies.map(x=>x.scenario_id)])for(let mode of ['compact','fast']){
 let q=plan(code,mode)
 assert.deepEqual(audit(q),[])
 assert.equal(q.issues.length,code==='E06'?10:code==='E05'?1:0)
 console.log(code,mode,q.xs.length,metrics(q.xs),q.issues.length)
 if(code==='E01')assert(q.xs.some(x=>x.id==='AP001')&&!q.xs.some(x=>x.id==='AP002'))
 if(code==='E02')assert(q.xs.some(x=>x.id==='AP002')&&!q.xs.some(x=>x.id==='AP001'))
}
let q=plan()
assert.equal(q.xs.length,478)
for(let change of [x=>x.xs.pop(),x=>x.xs[0].s++,x=>x.anchors.P002++,x=>x.xs.push(x.xs[5]),x=>x.xs[3].r=['RM01','RM_SALA']]){
 let z=structuredClone(q);change(z);assert(audit(z).length)
}
console.log("Proves superades")
