// Rend le vrai thème en local (tests + pages de l'interface)
const fs=require('fs'),p=require('path');const {Liquid}=require('liquidjs');
const T=p.join(__dirname,'theme'),D=require('./donnees.js'),PH=D.P;
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
module.exports=function(o){ // o.img(nom)->url, o.lien(url)->url, o.contenu, o.produits
  const C=o.contenu||{};const img=f=>({src:o.img(f),f});
  const court=f=>{for(const k in PH)if(PH[k]===f)return k;return f.replace(/\.(webp|png)$/,'')};
  let nid=1000;
  const prods=D.produits.map((x,pi)=>{const f={...x.fiche};const opts=x.options.length?x.options:null;
    const url=o.lien('/products/'+x.handle);const pid=x.id?+x.id:9000+pi;
    const photos=[...x.photos.map(a=>({...img(a.f),alt:a.alt,id:++nid}))];const phv={};
    for(const op of x.options)for(const v of op.valeurs)if(op.photos)photos.push(phv[op.photos[v]]={...img(op.photos[v]),alt:`${x.titre}, ${v.toLowerCase()}`,id:++nid});
    const comb=opts?opts.reduce((a,op)=>a.flatMap(c=>op.valeurs.map(v=>[...c,v])),[[]]):[['Default Title']];
    const variants=comb.map((c,i)=>{const op=opts&&opts.findIndex(z=>z.photos);const im=op>-1&&opts?phv[opts[op].photos[c[op]]]:null;return{id:pid*100+i,title:c.join(' / '),options:c,price:x.prix,available:!(o.stock&&o.stock(x.cle,c.join(' / '))===0),inventory_management:'shopify',inventory_policy:'deny',inventory_quantity:o.stock?o.stock(x.cle,c.join(' / ')):500,image:im,featured_image:im,url:url+(url.includes('?')?'&':'?')+'variant='+(pid*100+i)}});
    const v0=variants.find(v=>v.available)||variants[0];
    return{id:pid,handle:x.handle,title:x.titre,url,price:x.prix,type:x.type,description:x.desc,images:photos,featured_image:photos[0],variants,options:opts?opts.map(z=>z.nom):['Title'],has_only_default_variant:!opts,selected_or_first_available_variant:v0,available:variants.some(v=>v.available),object_type:'product',
      options_with_values:opts?opts.map((z,i)=>({name:z.nom,position:i+1,values:z.valeurs,selected_value:v0.options[i]})):[],metafields:{attache:{fiche:{value:f}}},suffixe:x.suffixe,rayons:x.rayons}});
  const all=Object.fromEntries(prods.map(x=>[x.handle,x]));
  const coll=Object.fromEntries(D.rayons.map(r=>{const l=prods.filter(x=>x.rayons.includes(r.handle));return[r.handle,{handle:r.handle,title:r.titre,description:'<p>'+r.desc+'</p>',url:o.lien('/collections/'+r.handle),products:l,products_count:l.length,default_sort_by:'manual',sort_options:[['manual','En vedette'],['price-ascending','Prix croissant'],['price-descending','Prix décroissant'],['created-descending','Nouveautés']].map(([value,name])=>({value,name}))}]}));
  const links=Object.fromEntries(Object.entries(D.menus).map(([k,v])=>[k,{links:v.map(([title,u])=>({title,url:o.lien(u),active:false}))}]));
  // Shopify garde /collections/<nom> dans l'adresse ; ici les liens sont réécrits, donc on range aussi chaque rayon sous son adresse réécrite
  const parLien=Object.fromEntries(Object.entries(coll).map(([k,v])=>[o.lien('/collections/'+k).split('/collections/').pop().split('?')[0],v]));
  const url=i=>{if(!i)return'';const s=typeof i=='string'?i:(i.src||'');return s.startsWith('shopify://shop_images/')?o.img(court(s.slice(22))):s};
  const e=new Liquid({root:[T+'/snippets'],extname:'.liquid',jsTruthy:false});
  const F={json:v=>JSON.stringify(v===undefined?null:v).replace(/</g,'\\u003c'),image_url:url,file_url:n=>o.img(court(n)),asset_url:n=>o.actif?o.actif(n):n,stylesheet_tag:u=>`<link rel="stylesheet" href="${u}">`,money_without_currency:c=>(c/100).toFixed(2).replace('.',','),money:c=>(c/100).toFixed(2).replace('.',',')+'€',handleize:slug,handle:slug,payment_type_svg_tag:t=>`<svg viewBox="0 0 38 24" role="img" aria-label="${t}"><rect width="38" height="24" rx="3" fill="#fff"/><text x="19" y="15" font-size="8" font-family="Arial" font-weight="700" text-anchor="middle" fill="#1a2b4a">${t}</text></svg>`,structured_data:()=>'{}',font_face:()=>'',font_modify:x=>x,font_url:()=>o.police||'',format_code:x=>x};
  for(const k in F)e.registerFilter(k,F[k]);
  const bloc=(nom,av,ap)=>e.registerTag(nom,{parse(tk,r){this.a=tk.args;this.t=[];const s=this.liquid.parser.parseStream(r);s.on('tag:end'+nom,()=>s.stop()).on('template',x=>this.t.push(x)).on('end',()=>{throw new Error(nom+' pas fermé')});s.start()},*render(c,em){em.write(av?yield av(this.a,c,this.liquid):'');yield this.liquid.renderer.renderTemplates(this.t,c,em);em.write(ap||'')}});
  bloc('form',function*(a,c,l){const[,,...at]=a.split(',').map(s=>s.trim());const g=a.split(',').map(s=>s.trim()).filter(x=>/^[\w-]+\s*:/.test(x));let h='';for(const x of g){const i=x.indexOf(':');const v=l.evalValueSync(x.slice(i+1).trim(),c);h+=` ${x.slice(0,i)}="${esc(v??'')}"`}return`<form method="post" action="#"${h}>`},'</form>');
  bloc('style',()=>'<style>','</style>');
  e.registerTag('paginate',{parse(tk,r){this.t=[];const s=this.liquid.parser.parseStream(r);s.on('tag:endpaginate',()=>s.stop()).on('template',x=>this.t.push(x));s.start()},*render(c,em){c.push({paginate:{pages:1,parts:[]}});yield this.liquid.renderer.renderTemplates(this.t,c,em);c.pop()}});
  e.registerTag('schema',{parse(t,r){let n;while((n=r.shift())&&n.name!=='endschema');},render(){return''}});
  e.registerTag('layout',{parse(){},render(){return''}});
  const S=JSON.parse(fs.readFileSync(T+'/config/settings_data.json')).current;
  const glob=(x={})=>({settings:{...S,logo:S.logo,favicon:S.favicon,police_titre:{family:"'Playfair Display'",fallback_families:'Georgia,serif','system?':true},police_texte:{family:'Jost',fallback_families:'sans-serif','system?':true}},shop:{name:'Attache',url:'#',customer_accounts_enabled:true,enabled_payment_types:['visa','mastercard','cb','apple','paypal'],metafields:{attache:{contenu:{value:C}}}},all_products:all,collections:Object.assign(Object.values(coll),coll,parLien),linklists:links,routes:{root_url:o.lien('/'),cart_url:o.lien('/cart'),cart_add_url:'#add',cart_change_url:'#change',search_url:o.lien('/search'),account_url:o.lien('/account'),all_products_collection_url:o.lien('/collections/cadeaux')},cart:x.cart||{item_count:0,items:[],total_price:0,original_total_price:0},request:{page_type:x.type||'index',locale:{iso_code:'fr'}},...x.ctx});
  const fix=(st,sch)=>{const r={};for(const f of sch.settings)if(f.id&&f.default!==undefined)r[f.id]=f.default;Object.assign(r,st);for(const f of sch.settings){const v=r[f.id];if(f.type=='product')r[f.id]=v?all[v]:undefined;else if(f.type=='collection')r[f.id]=v?coll[v]:undefined;else if(f.type=='url'&&v)r[f.id]=o.lien(v.replace('shopify:/',''))}return r};
  const sec=(type,id,st,g)=>{const src=fs.readFileSync(T+`/sections/${type}.liquid`,'utf8');const sch=JSON.parse(src.split('{% schema %}')[1].split('{% endschema %}')[0]);return`<div id="shopify-section-${id}" class="shopify-section">`+e.parseAndRenderSync(src,{section:{id,settings:fix(st,sch)}},{globals:g})+'</div>'};
  const grp=(n,g)=>{const t=JSON.parse(fs.readFileSync(T+`/sections/${n}.json`));return t.order.map(i=>sec(t.sections[i].type,'sections--1__'+i,t.sections[i].settings,g)).join('')};
  const page=(tpl,x={})=>{const g=glob(x);const t=JSON.parse(fs.readFileSync(T+`/templates/${tpl}.json`));const corps=t.order.map(i=>sec(t.sections[i].type,'template--1__'+i,t.sections[i].settings,g)).join('');
    const l=t.layout||'theme';e.tags.section&&0;e.registerTag('sections',{parse(tk){this.n=tk.args.replace(/['"\s]/g,'')},render(){return grp(this.n,g)}});e.registerTag('section',{parse(tk){this.n=tk.args.replace(/['"\s]/g,'')},render(){return sec(this.n,this.n,{},g)}});
    return e.parseAndRenderSync(fs.readFileSync(T+`/layout/${l}.liquid`,'utf8'),{content_for_layout:corps,content_for_header:o.tete||'',page_title:x.titre||'Attache',page_description:x.desc||'',canonical_url:'#',current_page:1},{globals:g})};
  return{page,all,coll,prods,D};
};
