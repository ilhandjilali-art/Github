// Petit pilote d'essai : o=await ouvre({w,h}) ; o.g page, o.f() cadre de la boutique, o.s(nom) capture
const {chromium}=require('playwright');
exports.ouvre=async({w=390,h=760,url='/faux.html',ech=1,mob=true,avant=null,arg=null}={})=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:ech,hasTouch:mob,isMobile:mob,locale:'fr-FR',timezoneId:'Europe/Paris'});if(avant)await c.addInitScript(avant,arg);const g=await c.newPage();const err=[];
g.on('pageerror',e=>err.push('ERR '+e.message+' '+((e.stack||'').split('\n')[1]||'')));g.on('console',m=>{if(['error','warning'].includes(m.type()))err.push(m.type()+' '+m.text())});g.on('response',r=>{if(r.status()>=400)err.push(r.status()+' '+r.url())});
await g.goto('http://localhost:4173'+url);g.setDefaultTimeout(5000);await g.waitForTimeout(1000);
return{b,g,err,f:()=>g.frames().find(x=>x.url().includes('/vue/')),s:(n)=>g.screenshot({path:__dirname+'/'+n+'.png'}),p:(ms)=>g.waitForTimeout(ms),fin:async()=>{console.log(err.join('\n')||'aucune erreur');await b.close()}}};
