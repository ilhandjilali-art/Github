// Ordinateur : grand écran, panneaux à gauche ; aperçu ordinateur sur téléphone
const {ouvre}=require('./outil');(async()=>{const o=await ouvre({w:1366,h:800,mob:false});const {g}=o;await o.s('g1');
await g.click('#b-modif');await o.p(300);await o.f().locator('[data-e="hero_titre"]').first().click({force:true});await o.p(600);await o.s('g2');await g.click('#fiche-x');await g.click('#b-menu');await o.p(300);await o.s('g3');await o.fin()})();
