// Les liens visibles de l'aperçu changent bien de page, et l'entête suit
const {ouvre}=require('./outil');(async()=>{const o=await ouvre();const {g}=o;const ici=()=>g.evaluate(()=>AT.page.id+' | '+document.querySelector('#b-page').textContent+' | '+document.querySelector('#b-type').textContent);
await o.f().locator('.at-hero a:visible').first().click();await o.p(900);console.log('bouton accueil ->',await ici());
await g.evaluate(()=>AT.va('index'));await o.p(900);await o.f().locator('[data-bijou] a:visible').first().click();await o.p(900);console.log('carte bijou    ->',await ici());
await o.f().locator('[data-ouvre="menu"]:visible').first().click();await o.p(500);await o.f().locator('#menu a:visible').nth(2).click();await o.p(900);console.log('menu           ->',await ici());
await o.f().locator('footer a:visible, .at-pied a:visible').nth(3).click();await o.p(900);console.log('pied de page   ->',await ici());await o.fin()})();
