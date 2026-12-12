// Regenera docs/captures/ amb Playwright: node tools/captures.js <ruta absoluta a Sinapsi-v2.html> <carpeta de sortida>
const {chromium}=require('playwright');
const html='file://'+process.argv[2], out=process.argv[3];
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:950}});
await p.goto(html+'#reset'); await p.waitForTimeout(800);
const ev=async(code)=>{await p.evaluate(code);await p.waitForTimeout(400)};
const shot=async(n)=>{await p.evaluate(()=>document.activeElement?.blur());await p.screenshot({path:out+'/'+n+'.png'})};
const setv=o=>`for(const [k,v] of Object.entries(${JSON.stringify(o)})) document.getElementById(k).value=v`;
await ev('resetNow();go(0)'); await p.waitForTimeout(5000); await shot('01-inici');
await ev('review()'); await shot('02-revisio');
await ev('approve()'); await shot('03-validada');
await ev('closeModal?.()').catch(()=>{});
await ev('go(2);'+setv({inckind:'block',inctarget:'RM01',incday:'2027-02-02',incs:'09:00',ince:'13:00',incnotice:'2027-02-01T12:00'})+';runIncident()'); await shot('04-impacte-avaria');
await ev('chooseRepair(0);review()'); await shot('05-revisio-canvi');
await ev('modal.close();go(0)'); await shot('06-agenda-abans-despres');
await ev('review();approve();go(4)'); await shot('07-historial');
await ev("person='P001';go(5)"); await shot('08-portal');
await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(300); await shot('09-portal-mobil');
await p.setViewportSize({width:1440,height:950});
await ev('go(2);simulate(5)'); await shot('10-E06');
await ev('discard();simulate(4)'); await shot('11-E05');
await ev('discard();compare()'); await shot('12-comparacio');
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
