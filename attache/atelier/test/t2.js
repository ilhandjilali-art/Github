const {ouvre}=require('./outil');(async()=>{const o=await ouvre();const {g}=o;
await g.click('#b-modif');await o.p(300);
const f=o.f();await f.evaluate(()=>scrollTo(0,500));await o.p(300);
await f.locator('[data-e="hero_titre"]').first().click();await o.p(700);await o.s('b1');
await g.fill('#ch-texte','Ton prénom *à son poignet*');await o.p(900);await o.s('b2');
await g.click('#fiche-x');await o.p(400);await o.s('b3');
await f.locator('img[data-e="hero_photo"]').first().click({position:{x:180,y:300},force:true}).catch(e=>console.log('photo',e.message.split('\n')[0]));await o.p(700);await o.s('b4');
console.log(await g.evaluate(()=>JSON.stringify({delta:AT.etat.delta,docs:Object.keys(__faux.docs),page:AT.page.id})));
await o.fin()})();
