// Construit le thème : sections + schémas, modèles de page, et la liste des textes modifiables
const fs=require('fs'),p=require('path');const S=p.join(__dirname,'theme-source'),T=p.join(__dirname,'theme');
const F=JSON.parse(fs.readFileSync(p.join(__dirname,'photos.json')));           // nom court -> fichier Shopify
const img=n=>{if(!F[n])throw new Error('photo inconnue '+n);return 'shopify://shop_images/'+F[n]};
fs.rmSync(T,{recursive:true,force:true});
for(const d of['assets','config','layout','locales','sections','snippets','templates'])fs.mkdirSync(p.join(T,d),{recursive:true});
for(const d of['assets','config','layout','locales','snippets','templates'])for(const f of fs.readdirSync(p.join(S,d)))fs.copyFileSync(p.join(S,d,f),p.join(T,d,f));
const SCH={};
for(const f of fs.readdirSync(S+'/sections')){
  const [corps,bloc]=fs.readFileSync(S+'/sections/'+f,'utf8').split(/^===champs /m);if(!bloc)throw new Error('champs absents '+f);
  const l=bloc.trim().split('\n'),nom=l.shift().trim();const settings=[];
  for(const x of l){if(!x.trim())continue;if(x[0]=='#'){settings.push({type:'header',content:x.slice(1).trim()});continue}
    const [id,ty,label,...d]=x.split('|').map(s=>s.trim());const def=d.join('|').trim();const o={type:ty,id,label};
    if(ty.startsWith('select:')){o.type='select';o.options=ty.slice(7).split(',').map(z=>{const[a,b]=z.split('=');return{value:a,label:b}});o.default=def}
    else if(ty.startsWith('range:')){const[a,b,c]=ty.slice(6).split(':').map(Number);Object.assign(o,{type:'range',min:a,max:b,step:c,default:+def})}
    else if(def)o.default=def.replace(/ ([?!:;»€])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
    settings.push(o)}
  const sch={name:nom.slice(0,25),tag:'div',settings};
  if(!/entete|pied|tiroir|panier|rayon|page|contact|recherche|404|journal|article|attente/.test(f))sch.presets=[{name:sch.name}];
  SCH[f.replace('.liquid','')]=sch;
  fs.writeFileSync(T+'/sections/'+f,corps.trimEnd()+'\n\n{% schema %}\n'+JSON.stringify(sch,null,2)+'\n{% endschema %}\n');
}
const nb=s=>typeof s=='string'&&!s.startsWith('shopify://')?s.replace(/ ([?!:;»€])/g,'\u00a0$1').replace(/« /g,'«\u00a0'):s;
const M=require('./modeles.js')(img);
const ecrit=(f,o)=>fs.writeFileSync(T+'/'+f,JSON.stringify(o,null,2)+'\n');
const man=[];
for(const[f,defs]of Object.entries(M.modeles)){
  const sections={},order=[];
  for(const[id,type,st]of defs){if(!SCH[type])throw new Error('section inconnue '+type);const s={};for(const[a,b]of Object.entries(st||{})){if(!SCH[type].settings.some(x=>x.id==a))throw new Error(type+' : réglage inconnu '+a);s[a]=nb(b)}
    sections[id]={type,settings:s};order.push(id);
    man.push({page:f,id,type,nom:SCH[type].name,champs:SCH[type].settings.filter(x=>['text','textarea','image_picker'].includes(x.type)).map(x=>({id:x.id,t:x.type,l:x.label,v:s[x.id]??x.default??''}))})}
  ecrit(f,f.startsWith('sections/')?{name:M.noms[f],type:f.includes('entete')?'header':'footer',sections,order}:{...(M.mise&&M.mise[f]?{layout:M.mise[f]}:{}),sections,order});
}
ecrit('config/settings_data.json',{current:{...M.reglages},presets:{Attache:{}}});
fs.writeFileSync(__dirname+'/manifeste.json',JSON.stringify(man));
console.log('ok',Object.keys(SCH).length,'sections',man.length,'instances');
