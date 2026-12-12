verify()
for(let i=0;i<6;i++){go(i);verify()}
for(let i=0;i<6;i++){simulate(i);verify();review();verify();discard()}
compare();verify();choose(0);review();approve();assert(approved)
go(5);requestChange(2);go(0);inbox();verify()
detail(1);verify();itinerary('P001');verify();moveOptions(2);verify()
console.log('Alternatives',candidates.length)
if(candidates.length){moveOne(2,0);verify();approve();assert(!Object.keys(requests).length)}
go(4);verify();resetNow();simulate(0);review();approve();go(5);verify();assert(root.innerHTML.includes('08:00 – 08:50'))
console.log('Fluxos de demostració correctes')
clearTimeout(timer)
