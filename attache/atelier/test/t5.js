// Publier, panne, historique, demandes, chat
const {ouvre}=require('./outil');(async()=>{const o=await ouvre();const {g}=o;
await g.evaluate(()=>{AT.etat.pose('c:hero_titre','Ton prénom *à son poignet*');AT.etat.note([{cle:'c:hero_titre',avant:null,apres:'Ton prénom *à son poignet*'}]);AT.etat.pose('p:17032105623897:prix',1990);AT.etat.note([{cle:'p:17032105623897:prix',avant:1890,apres:1990}]);AT.etat.pose('k:vert','#4a1420');AT.etat.note([{cle:'k:vert',avant:'#163925',apres:'#4a1420'}]);AT.etat.pose('s:date',true);AT.etat.note([{cle:'s:date',avant:false,apres:true}]);AT.etat.pose('p:17032105230681:promesse','Deux bracelets qui s’attirent.');});
await o.p(900);await g.click('#b-publier');await o.p(400);await o.s('e1');
await g.evaluate(()=>{__faux.panne='shopify'});await g.click('.bt--p');await o.p(900);await o.s('e2');
await g.evaluate(()=>{__faux.panne=null});await g.click('#fiche-p .bt--p');await o.p(3200);await o.s('e3');
console.log(await g.evaluate(()=>JSON.stringify({delta:AT.etat.delta,contenu:__faux.shopify.contenu,prix:__faux.shopify.produits.find(p=>p.title=='Collier prénom').variants.slice(0,2),fiche:__faux.shopify.produits.find(p=>p.title=='Bracelets aimantés cœur').fiche,publie:Object.keys(__faux.docs['boutique/publie']),infos:AT.etat.infos})));
await g.click('#b-menu');await g.click('.lg:has-text("Historique")');await o.p(500);await o.s('e4');
await g.click('#fiche-x');await o.p(200);await g.click('#b-etat');await o.p(400);await o.s('e5');
await g.click('#fiche-x');await g.click('#b-ecrire');await o.p(300);await o.s('e6');
await o.fin()})();
