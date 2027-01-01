// Construit l'interface : pages du vrai thème, données, photos
const fs = require('fs'), path = require('path');
const B = path.join(__dirname, '..'), O = path.join(__dirname, 'site'), SRC = path.join(__dirname, 'src');
const D = require(B + '/donnees.js');
const IDS = { 'bracelet-de-couple-grave': 17031891190105, 'bracelets-aimantes-coeur': 17032105230681, 'cordons-aimantes-coeur': 17032105263449, 'jonc-deux-prenoms': 17032105492825, 'bracelet-noeud-initiale': 17032105558361, 'porte-cles-photo-grave': 17032105591129, 'collier-prenom': 17032105623897, 'cordons-deux-initiales': 17032105656665, 'colliers-soleil-et-lune': 17032105689433, 'bracelet-photo-cachee': 17032105787737, 'collier-deux-prenoms': 17032105820505, 'bracelet-corde-grave': 17032106443097 };
D.produits.forEach((x) => (x.id = String(IDS[x.handle])));
for (const d of ['', '/vue', '/js', '/photos', '/polices']) fs.mkdirSync(O + d, { recursive: true });

const nom = (u) => {
  const [a, q] = u.split('?');
  const n = a === '/' ? 'index' : a.replace(/^\/(products|collections|pages)\//, (m, k) => ({ products: 'p-', collections: 'c-', pages: 't-' })[k]).replace(/^\//, '');
  return n + '.html' + (q ? '?' + q : '');
};
const img = (f) => '../photos/' + (f === 'carte' ? 'p01' : f) + '.webp';
const tete = `<style>@font-face{font-family:Jost;src:url(../polices/jost.woff2);font-weight:100 900;font-display:swap}@font-face{font-family:'Playfair Display';src:url(../polices/playfair.woff2);font-weight:400 900;font-display:swap}@font-face{font-family:'Playfair Display';src:url(../polices/playfair-i.woff2);font-weight:400 900;font-style:italic;font-display:swap}</style>`;
const r = require(B + '/rendu.js')({ img, lien: nom, actif: (n) => n, tete });

/* champs modifiables */
const M = JSON.parse(fs.readFileSync(B + '/manifeste.json'));
const pagesDe = { 'sections/entete.json': '*', 'sections/pied.json': '*' };
const court = (f) => { for (const k in D.P) if (D.P[k] === f) return k === 'carte' ? 'p01' : k; return f.replace(/\.(webp|png)$/, ''); };
const defautsDe = (tpl) => {
  const o = {};
  for (const s of M) if (pagesDe[s.page] || s.page === `templates/${tpl}.json`) for (const c of s.champs) if (c.t !== 'image_picker') o[s.id + '_' + c.id] = c.v ?? '';
  return o;
};
const vues = [];
const ecrit = (id, tpl, h, info) => {
  const cles = new Set([...h.matchAll(/data-e="([^"]+)"/g)].map((m) => m[1])), de = defautsDe(tpl);
  const defauts = Object.fromEntries(Object.entries(de).filter(([k]) => cles.has(k)));
  const blocs = [...new Set([...h.matchAll(/data-s="([^"]+)"/g)].map((m) => m[1]))];
  h = h.replace(/\s(?:srcset|sizes)="[^"]*"/g, '').replace(/(\.webp)[?&]width=\d+/g, '$1')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '').replace(/<meta (?:property|name)="(?:og|twitter):[^>]*>/g, '').replace(/<link rel="canonical"[^>]*>/g, '')
    .replace(h.includes('<script src="att.js"') ? '<script src="att.js"' : '</head>', (m) => `<link rel="stylesheet" href="pont.css"><script>window.PAGE=${JSON.stringify({ id, defauts }).replace(/</g, '\\u003c')}</script><script src="pont.js"></script>${m}`);
  if (!h.includes('pont.js')) throw new Error('pont absent ' + id);
  fs.writeFileSync(`${O}/vue/${id}.html`, h);
  vues.push({ id, ...info, blocs });
};
ecrit('index', 'index', r.page('index'), { type: 'accueil', nom: 'Accueil' });
for (const x of r.prods) { const t = x.suffixe ? 'product.' + x.suffixe : 'product'; ecrit('p-' + x.handle, t, r.page(t, { type: 'product', titre: x.title, ctx: { product: x } }), { type: 'produit', nom: x.title, produit: String(x.id) }); }
ecrit('list', 'list-collections', r.page('list-collections', { type: 'list-collections', titre: 'Rayons' }), { type: 'collection', nom: 'Tous les rayons' });
for (const k in r.coll) ecrit('c-' + k, 'collection', r.page('collection', { type: 'collection', titre: r.coll[k].title, ctx: { collection: r.coll[k] } }), { type: 'collection', nom: r.coll[k].title, n: r.coll[k].products_count });
for (const [pid, h, t, b] of D.pages) ecrit('t-' + h, h === 'contact' ? 'page.contact' : 'page', r.page(h === 'contact' ? 'page.contact' : 'page', { type: 'page', titre: t, ctx: { page: { title: t, handle: h, content: b || '<p>À compléter avec ton nom, ton adresse et ton numéro SIRET. Cette page n’est pas encore en ligne.</p>' } } }), { type: 'page', nom: t, pid: String(pid) });
ecrit('cart', 'cart', r.page('cart', { type: 'cart', titre: 'Panier' }), { type: 'page', nom: 'Panier' });
ecrit('search', 'search', r.page('search', { type: 'search', titre: 'Recherche', ctx: { search: { performed: true, terms: '', results: r.prods, results_count: r.prods.length } } }), { type: 'page', nom: 'Recherche' });
ecrit('404', '404', r.page('404', { type: '404', titre: 'Page introuvable' }), { type: 'page', nom: 'Page introuvable' });
ecrit('password', 'password', r.page('password', { type: 'password' }), { type: 'page', nom: 'Boutique fermée' });

/* noms lisibles */
const noms = { entete: 'Bandeau et menu', pied: 'Pied de page', hero: 'Grande photo d’accueil', bloc: 'Le bracelet en vente', lignes: 'Ce qu’on lit au poignet', quotidien: 'Photos au quotidien', gravure: 'Gravure vérifiée', autres: 'Autres bijoux', date: 'Pour une date', fiche: 'Achat', voisins: 'À offrir avec', aide: 'Une question ?', faq2: 'Questions et réponses', faq: 'Questions et réponses', matiere: 'Deux maillons, une corde', matin: 'Photo du matin', offrir: 'Texte cadeau', paire: 'Photo des deux bracelets', instants: 'Instants portés', rayon: 'Bijoux du rayon', rayons: 'Liste des rayons', contact: 'Contact', attente: 'Boutique fermée' };
const cachable = (t) => /cacher/.test(fs.readFileSync(`${B}/theme-source/sections/${t}.liquid`, 'utf8'));
const blocs = {}, champs = {};
const visibles = new Set(); for (const f of fs.readdirSync(O + '/vue')) if (f.endsWith('.html')) for (const m of fs.readFileSync(O + '/vue/' + f, 'utf8').matchAll(/data-e="([^"]+)"/g)) visibles.add(m[1]);
for (const s of M) {
  blocs[s.id] ??= { nom: noms[s.id] || s.nom, cache: cachable(s.type) };
  for (const c of s.champs) {
    const k = s.id + '_' + c.id;
    if (!visibles.has(k) || champs[k]) continue;
    champs[k] = { b: s.id, t: c.t === 'image_picker' ? 'photo' : c.t === 'textarea' ? 'long' : 'court', l: c.l, v: c.t === 'image_picker' ? court(String(c.v).replace('shopify://shop_images/', '')) : c.v ?? '' };
  }
}

/* photos */
const CDN = 'https://cdn.shopify.com/s/files/1/1105/3003/6057/files/';
const scale = { p01: 'e99ccb56-e652-431a-88f8-115a94cf1d0b-ova-link-S48b256e7030e4322a05082792795aaa1J-4f0cfc966878.webp', p02: '191771da-8186-4f84-9c00-22d3b06974c9-lifestyle_1798818064653_7c1017.png', p04: 'e0f581b4-73e3-42ad-be83-35f743fbfb5d-detail_1798818064653_a58bfe.png', p03: '58bbb42e-caec-4dce-b161-bb1a0c869bc8-ova-link-S80d8025b468845fb9060fe9cee5a032bs-9bbeff26a95b.webp', p05: 'cb980dd9-3980-4b8e-baba-171e85112a82-ova-link-S344d787cc6d34a6f8308733a25a37143b-23964fa8a029.webp', p06: '8f42fd84-2b6a-413a-8488-2a910074dbf9-ova-link-Ab756d2b8ee564dad884e086033965fcd8-88ac585f6cb3.webp', p10: 'd982bf69-9e36-477d-93b8-67afe0a4cd4e-ova-link-S2c3251adeede4c23bc711a5a56ba1ef65-bc7bb58471e0.webp', p09: 'ba5fe4ec-fbed-413f-b14d-2faccc5254e6-ova-link-S940c8d56b04c4dc285196cf443636dfaV-513f2b437c38.webp', p12: 'de423580-f344-4861-8db7-aea0c2d2d8e4-ova-link-S665c991e4497406d8a13a1dab028ca9dq-3b29899bfc91.webp', p13: '7e7784b2-dadc-40dd-b569-7fdeda692b16-ova-link-Seaaa17b600564a4a80ad4f9ef6aa9f40w-f70c177442b5.webp', p11: '92bdbdb0-2cc1-46d8-b2b1-b87428b95cb7-ova-link-Sc733bdf6a83d4b32aa2c495c7f3cc217M-e4ceae7cb92b.webp', p14: '4a1bc1eb-2653-43e4-871c-5a0273d1a68f-ova-link-Sdbc02a48d9744651b1674e5099876d66o-394ca6c21e74.webp' };
const ambiance = { 'hero-m': 'Poignet, bracelet gris et or (format haut)', 'hero-d': 'Poignet, bracelet gris et or (format large)', question: 'Main posée, bracelet au poignet', 'soir-rentre': 'Le soir, rentré à la maison', 'main-main': 'Main dans la main', bureau: 'Au bureau', 'cafe-matin': 'Café du matin', att1: 'Bracelet posé, format large 1', att2: 'Bracelet posé, format large 2', cafe2: 'Mains autour d’une tasse', bureau2: 'Au clavier', quotidien: 'Corde grise au poignet', 'cafe-deux': 'Café à deux', 'soir-terrasse': 'En terrasse le soir', 'duo-nuit': 'Deux mains, deux bracelets', lendemain: 'Le lendemain matin', 'grave-tient': 'Bracelet noir et argent sur du lin', ATT: 'Bracelet noir et or sur fond vert', verif: 'Maillons gravés vus de près', anous: 'Bracelet vert et or sur une pierre' };
const photos = [];
for (const k in ambiance) photos.push({ n: k, a: ambiance[k], g: 'porte', u: CDN + D.P[k] });
const deja = new Set(Object.keys(ambiance));
for (const x of D.produits) {
  for (const a of x.photos) if (!deja.has(a.f)) { deja.add(a.f); photos.push({ n: a.f, a: a.alt, g: 'bijou', u: CDN + (scale[a.f] || a.f + '.webp') }); }
  for (const o of x.options) if (o.photos) for (const v of o.valeurs) { const f = o.photos[v]; if (!deja.has(f)) { deja.add(f); photos.push({ n: f, a: `${x.titre}, ${v.toLowerCase()}`, g: 'bijou', u: CDN + (scale[f] || f + '.webp') }); } }
}
photos.push({ n: 'logo', a: 'Logo Attache', g: 'logo', u: CDN + D.P.logo }, { n: 'logo-fonce', a: 'Logo Attache clair', g: 'logo', u: CDN + D.P['logo-fonce'] });

const S = JSON.parse(fs.readFileSync(B + '/theme/config/settings_data.json')).current;
const donnees = {
  vues, blocs, champs, photos,
  port: { prix: 490, offert: 3290 }, attente: [S.attente_min, S.attente_max], stockBas: S.stock_bas,
  couleurs: { fond: S.couleur_fond, beige: S.couleur_beige, vert: S.couleur_vert, bouton: S.couleur_bouton, accent: S.couleur_accent },
  produits: r.prods.map((x, i) => ({ id: String(x.id), vue: 'p-' + x.handle, handle: x.handle, principal: !i, titre: x.title, prix: x.price, remise: D.produits[i].fiche.duo?.remise || 0, unite: D.produits[i].fiche.unite || '', promesse: D.produits[i].fiche.promesse, description: x.description, points: D.produits[i].fiche.points || [], matiere: D.produits[i].fiche.matiere || '', photo: court(x.featured_image.f) === 'carte' ? 'p01' : x.images[0].f, photos: D.produits[i].photos.map((a) => a.f), variantes: x.variants.map((v) => ({ id: v.id, t: x.has_only_default_variant ? '' : v.title, i: (v.image || x.featured_image).f })) })),
};
fs.writeFileSync(O + '/js/donnees.js', '// Données de la boutique, fabriquées avec le thème\nwindow.BOUTIQUE = ' + JSON.stringify(donnees, null, 1).replace(/</g, '\\u003c') + ';\n');

/* icônes du thème pour le panier de l'aperçu */
const ico = fs.readFileSync(B + '/theme/snippets/att-icone.liquid', 'utf8');
const { Liquid } = require('liquidjs');
const L = new Liquid(); const icones = Object.fromEntries(['sac', 'fleche', 'moins', 'plus', 'corbeille', 'x'].map((i) => [i, L.parseAndRenderSync(ico, { i }).trim()]));
fs.writeFileSync(O + '/vue/pont.js', fs.readFileSync(SRC + '/pont.js', 'utf8').replace('/*ICONES*/{}', () => JSON.stringify(icones).replace(/</g, '\\u003c')));
fs.copyFileSync(SRC + '/pont.css', O + '/vue/pont.css');
for (const f of ['att.css', 'att.js']) fs.copyFileSync(`${B}/theme/assets/${f}`, `${O}/vue/${f}`);
for (const f of ['jost', 'playfair', 'playfair-i']) fs.copyFileSync(`${__dirname}/polices/${f}.woff2`, `${O}/polices/${f}.woff2`);
fs.copyFileSync(__dirname + '/polices/dmsans.woff2', O + '/polices/dmsans.woff2');
for (const f of fs.readdirSync(SRC)) if (/^(index\.html|atelier\.css)$/.test(f)) fs.copyFileSync(SRC + '/' + f, O + '/' + f); else if (/\.js$/.test(f) && f !== 'pont.js') fs.copyFileSync(SRC + '/' + f, O + '/js/' + f);
const noms2 = new Set(photos.map((x) => x.n)); for (const f of fs.readdirSync(B + '/photos')) if (/^attache-(vide|corde)-.*\.webp$/.test(f)) noms2.add(f.slice(0, -5)); noms2.add('favicon');
fs.writeFileSync(__dirname + '/photos-utiles.json', JSON.stringify([...noms2]));
console.log(vues.length, 'pages,', Object.keys(champs).length, 'champs,', photos.length, 'photos', Math.round(fs.statSync(O + '/js/donnees.js').size / 1024) + ' Ko de données');
