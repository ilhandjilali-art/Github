// Solidité : fermeture trop rapide, retour au prix d'origine, photo posée par Claude, publication lue pendant que la page est ouverte
const {ouvre}=require('./outil');(async()=>{const o=await ouvre();const {g}=o;const d=()=>g.evaluate(()=>JSON.stringify(AT.etat.delta));
// 1. on ferme 60 ms après la frappe
await g.evaluate(()=>{AT.etat.pose('c:hero_titre','Fermé trop vite')});await o.p(60);await g.reload();await o.p(1500);
console.log('1 fermeture rapide  ',await d(),'| base',await g.evaluate(()=>JSON.stringify(__faux.docs['boutique/brouillon']?.modifs)));
// 2. Shopify a 19,90 ; on remet 18,90 (prix d'origine) ; on recharge : le changement doit rester
await g.evaluate(()=>{__faux.docs['boutique/publie']={contenu:{},produits:{'17032105623897':{prix:1990}},infos:{fermee:true,commandes:0,theme:'Attache',quand:'2027-01-01T20:00:00Z'},maj:'2027-01-01T20:00:00Z'};sessionStorage.setItem('faux',JSON.stringify(__faux.docs))});
await g.reload();await o.p(1300);console.log('2 prix lu en ligne   ',await g.evaluate(()=>AT.etat.valeur('p:17032105623897:prix')),'| pastille',await g.textContent('#b-etat span'));
await g.evaluate(()=>AT.etat.pose('p:17032105623897:prix',1890));await o.p(900);await g.reload();await o.p(1500);console.log('  retour a 18,90     ',await d());
// 3. Claude pose la photo : le brouillon perd le blob, publie gagne l'adresse, la photo reste visible
await g.evaluate(async()=>{const u='https://cdn.shopify.com/s/files/1/0000/files/perso-abc.jpg';const db=await claude.use('db');AT.etat.pose('c:lignes_photo','blob:photo123');await AT.attente?.();await new Promise(r=>setTimeout(r,900));
await db.doc('boutique/photos').set({liste:[{f:'perso-abc.jpg',id:'photo123',u}]});
const b=(await db.doc('boutique/brouillon').get()).data();await db.doc('boutique/brouillon').set({modifs:b.modifs.filter(m=>m.c!=='c:lignes_photo'),maj:new Date().toISOString()});
const p=(await db.doc('boutique/publie').get()).data();await db.doc('boutique/publie').set({...p,contenu:{...p.contenu,lignes_photo:u},maj:new Date(Date.now()+5000).toISOString()})});await o.p(400);
console.log('3 photo posée        ',await d(),'|',await g.evaluate(()=>JSON.stringify(AT.photo(AT.etat.texte('lignes_photo')))),'|',await o.f().evaluate(()=>document.querySelector('img[data-e="lignes_photo"]')?.getAttribute('src')));
await o.fin()})();
