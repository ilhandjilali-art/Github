const {ouvre}=require('./outil');(async()=>{const o=await ouvre();const {g}=o;await g.click('#a-ordi');await o.p(500);await o.s('h1');
await g.click('#a-tel');await g.evaluate(()=>AT.onglet('chat'));await o.p(200);await o.s('h2');await o.fin();
const q=await ouvre({w:360,h:640});await q.g.click('#b-type');await q.g.click('.lg:has-text("Produit")');await q.g.click('.lg:has-text("Collier deux")');await q.p(900);await q.s('h3');await q.g.click('#b-modif');await q.p(300);await q.f().locator('[data-p="titre"]').first().click();await q.p(600);
console.log('largeur',await q.g.evaluate(()=>document.documentElement.scrollWidth+' '+innerWidth));await q.s('h4');await q.fin()})();
