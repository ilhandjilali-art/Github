// Chat : réponse avec changements, puis "Voir"
const {ouvre}=require('./outil');(async()=>{const o=await ouvre();const {g}=o;
await g.click('#b-etat');await o.p(350);await o.s('e5');
await g.click('#fiche-x');await g.click('#b-ecrire');await o.p(300);await o.s('e6');
await g.click('.bts .bt >> nth=0');await o.p(1300);await o.s('e7');
await g.click('.ms .bt');await o.p(900);await o.s('e8');
console.log(await g.evaluate(()=>__faux.question.length+' caracteres envoyes '+JSON.stringify(AT.etat.delta)));
await o.fin()})();
