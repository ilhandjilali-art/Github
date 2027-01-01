// Bouton « Réessayer » : rien ne dépasse, même sur petit téléphone ; discussion ouverte en haut au départ
const {ouvre}=require('./outil');(async()=>{await Promise.all([[390,760],[360,640],[1200,657]].map(async([w,h])=>{const o=await ouvre({w,h,mob:w<700});const {g}=o;
await g.evaluate(()=>AT.onglet('chat'));await o.p(200);console.log(w,'haut du chat',await g.evaluate(()=>document.querySelector('#fil').scrollTop));
await g.evaluate(()=>{const b=document.querySelector('#b-publier');b.className='publier est-rate';b.innerHTML=b.innerHTML.replace(/Publié/,'Réessayer')+'<b>1</b>'});await o.p(150);
console.log(w,await g.evaluate(()=>['#b-publier','#b-ecrire'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return s+' '+Math.round(r.left)+'→'+Math.round(r.right)+' dépasse '+(e.scrollWidth>e.clientWidth+1)}).join(' ; ')));
await o.s('q'+w);await o.fin()}))})();
