// Produit, prix, couleurs, blocs, annuler
const {ouvre}=require('./outil');(async()=>{const o=await ouvre();const {g}=o;
await g.click('#b-type');await o.p(350);await o.s('d1');
await g.click('.lg:has-text("Produit")');await o.p(350);await o.s('d2');
await g.click('.lg:has-text("Collier prénom")');await o.p(1200);await o.s('d3');
await g.click('#b-modif');await o.p(300);
await o.f().locator('[data-p="prix"]').first().click();await o.p(700);await o.s('d4');
await g.click('[aria-label="Un euro de plus"]');await g.click('[aria-label="Un euro de plus"]');await o.p(900);await o.s('d5');
await g.click('#fiche-x');await o.p(300);
console.log(await o.f().evaluate(()=>document.querySelector('[data-p="prix"]').textContent),await g.evaluate(()=>JSON.stringify(AT.etat.delta)));
await g.click('#b-fini');await g.click('#b-menu');await o.p(300);await g.click('.lg:has-text("Couleurs")');await o.p(400);await o.s('d6');
await g.click('.pal:has-text("Bordeaux")');await o.p(500);await o.s('d7');
await g.click('#fiche-x');await o.p(200);await g.click('#b-menu');await g.click('.lg:has-text("Blocs de la page")');await o.p(400);await o.s('d8');
await o.fin()})();
