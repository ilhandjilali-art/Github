// Visite : ajout au panier avec gravure, liens, recherche, lot=2, bureau
const {ouvre}=require('./outil');(async()=>{const o=await ouvre();const {g}=o;
await o.f().locator('a[href^="p-bracelet-de-couple"]').first().click({force:true}).catch(e=>console.log(e.message.split('\n')[0]));await o.p(900);
console.log('page',await g.evaluate(()=>AT.page.id),o.f().url());
await g.evaluate(()=>AT.va('p-bracelet-de-couple-grave',{lot:2,force:true}));await o.p(1000);await o.s('f1');
const f=o.f();console.log('lot',await f.evaluate(()=>document.querySelector('input[name^="lot-"]:checked')?.value));
const ch=await f.locator('input[type=text]:visible').all();for(let i=0;i<ch.length;i++)await ch[i].fill(['LÉA','TOM','LÉA','TOM'][i]||'X');
await f.evaluate(()=>{const c=[...document.querySelectorAll('input[type=checkbox]')].filter(x=>x.offsetParent||x.closest('label'));c.forEach(x=>{if(!x.checked)x.click()})});
await f.locator('button[type=submit]:visible').first().click();await o.p(1200);await o.s('f2');
await g.evaluate(()=>AT.va('cart'));await o.p(900);await o.s('f3');
await g.evaluate(()=>AT.va('search',{q:'coeur'}));await o.p(900);await o.s('f4');
await o.fin()})();
