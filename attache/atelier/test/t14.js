// Plusieurs largeurs : pas de débordement, pas d'erreur
const {ouvre}=require('./outil');const l=+process.argv[2],h=+process.argv[3];(async()=>{const o=await ouvre({w:l,h,mob:l<1000});const {g}=o;await o.s('l'+l+'a');
await g.click('#b-menu');await o.p(250);await g.click('.lg:has-text("Bijoux et prix")');await o.p(500);await o.s('l'+l+'b');await g.click('.lg:has-text("Jonc")');await o.p(500);await o.s('l'+l+'c');
console.log(l,'largeur',await g.evaluate(()=>document.documentElement.scrollWidth),'petits boutons',await g.evaluate(()=>[...document.querySelectorAll('button,a.bt,input')].filter(b=>b.offsetParent&&(b.getBoundingClientRect().height<43)).map(b=>(b.id||b.textContent).slice(0,20)+' '+Math.round(b.getBoundingClientRect().height)).join(', ')||'aucun'));await o.fin()})();
