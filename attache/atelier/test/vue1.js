const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:390,height:760},deviceScaleFactor:1,hasTouch:true,isMobile:true,locale:'fr-FR',timezoneId:'Europe/Paris'});const g=await c.newPage();
const err=[];g.on('pageerror',e=>err.push('ERR '+e.message+' '+(e.stack||'').split('\n')[1]));g.on('console',m=>{if(['error','warning'].includes(m.type()))err.push(m.type()+' '+m.text())});g.on('response',r=>{if(r.status()>=400)err.push(r.status()+' '+r.url())});
await g.goto('http://localhost:4173/faux.html');await g.waitForTimeout(1500);await g.screenshot({path:'a1.png'});
await g.click('#b-modif');await g.waitForTimeout(400);await g.screenshot({path:'a2.png'});
await g.click('#b-fini');await g.click('#b-menu');await g.waitForTimeout(500);await g.screenshot({path:'a3.png'});
console.log(err.join('\n')||'aucune erreur');await b.close()})();
