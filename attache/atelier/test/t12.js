// Clavier, annuler/refaire, retour après fermeture, photo envoyée, demandes, texte non modifiable
const {ouvre}=require('./outil');const fs=require('fs');(async()=>{const o=await ouvre();const {g}=o;
await g.click('#b-modif');await o.p(300);const f=()=>o.f();
await f().locator('[data-e="bloc_titre"],[data-e="lignes_titre"]').first().click();await o.p(600);
await g.evaluate(()=>{Object.defineProperty(visualViewport,'height',{get:()=>innerHeight-330,configurable:true});visualViewport.dispatchEvent(new Event('resize'))});
await g.focus('#ch-texte');await o.p(600);await o.s('j1');
await g.fill('#ch-texte','Deux maillons, *deux prénoms*');await o.p(200);
await g.evaluate(()=>{Object.defineProperty(visualViewport,'height',{get:()=>innerHeight,configurable:true});visualViewport.dispatchEvent(new Event('resize'))});
await g.click('#fiche-x');await o.p(500);console.log('classes',await g.evaluate(()=>document.body.className));
const d=()=>g.evaluate(()=>JSON.stringify(AT.etat.delta));
console.log('après',await d());await g.click('#b-annuler');await o.p(300);console.log('annulé',await d());await g.click('#b-refaire');await o.p(900);console.log('refait',await d());
// photo à soi
await f().evaluate(()=>document.querySelector('img[data-e="lignes_photo"]').scrollIntoView({block:'center'}));await o.p(500);
await f().locator('img[data-e="lignes_photo"]').click({force:true});await o.p(600);
await g.setInputFiles('#fiche input[type=file]','../site/photos/bureau.webp');await o.p(1200);await o.s('j2');
await g.click('#fiche-x');await o.p(300);
await g.evaluate(()=>{});await g.reload();await o.p(1300);console.log('après rechargement',await d(),await g.evaluate(()=>AT.etat.demandes.length+' demande'));
await g.click('#b-menu');await g.click('.lg:has-text("Demandes")');await o.p(400);await o.s('j3');
await g.click('#fiche-x');await g.evaluate(()=>AT.va('t-livraison'));await o.p(900);await g.click('#b-modif');await o.p(300);await f().locator('p:visible').nth(3).click();await o.p(500);await o.s('j4');
await g.click('#dit button');await o.p(300);console.log('message',await g.inputValue('#t-chat'));
await o.fin()})();
