// Commandes : exemple, états, argent, messages à copier, « C'est commandé », rien de gardé ni montré au chat ; stock dans les fiches
const { ouvre } = require('./outil');
let ko = 0;
const dit = (ok, t) => { console.log((ok ? 'ok  ' : 'KO  ') + t); if (!ok) ko++; };
/* coûts et options inventés pour l'essai */
const COUTS = { stock_le: '2027-01-01T20:00:00Z', taxe: 6, duo: 15.5, produits: {
  '17031891190105': { lien: 'https://fr.aliexpress.com/item/1.html', vu: '2027-01-05T08:00:00Z', port: 3.5, article: 3, cout: 12.5, options: { 11: { nom: 'Green / gold | Engraved', en: 'Green / gold', sku: '901', article: 3 }, 12: { nom: 'Black / gold | Engraved', en: 'Black / gold', sku: '902', article: 3 } } },
  '17032105623897': { lien: 'https://fr.aliexpress.com/item/2.html', port: 2.5, article: 4.5, cout: 13, options: { 21: { nom: 'Gold | 40cm', article: 4.5, choix: { Ronde: { nom: '7', sku: '921' }, Fine: { nom: '9', sku: '922' } } } } },
  '17032105558361': { lien: 'https://fr.aliexpress.com/item/3.html', port: 3, article: 2, cout: 11, options: { 31: { nom: 'Or', en: 'Gold', article: 2, lettre: '90000000000000001' } } },
  '17032105656665': { lien: 'https://fr.aliexpress.com/item/4.html', port: 3, article: 2.5, cout: 11.5, options: { 41: { nom: '2 cordons', en: '2 cords', article: 2.5, lettres: { 'Rouge, lettre dorée': ['Or', '90000000000000101', 'red cord, gold letter'], 'Noir, lettre argentée': ['Acier', '90000000000000201', 'black cord, steel letter'] } } } },
  '17032105787737': { lien: 'https://fr.aliexpress.com/item/5.html', port: 3.5, article: 3.5, cout: 13, options: { 51: { nom: 'Black | Custom', en: 'Black', sku: '951', article: 3.5 } } },
} };
const jours = (n) => new Date(Date.now() - n * 864e5).toISOString();
const g = (t, i) => `gid://shopify/${t}/${i}`;
const L = (p, v, titre, vt, q, perso) => ({ title: titre, variantTitle: vt, quantity: q, customAttributes: Object.entries(perso).map(([key, value]) => ({ key, value })), product: { id: g('Product', p) }, variant: { id: g('ProductVariant', v) } });
const O = (n, quand, total, lignes, x = {}) => ({ id: g('Order', 5000 + n), name: '#' + (1000 + n), createdAt: quand, cancelledAt: null, tags: [], displayFinancialStatus: 'PAID', displayFulfillmentStatus: 'UNFULFILLED', currentTotalPriceSet: { shopMoney: { amount: String(total) } },
  shippingAddress: { name: 'Camille Dupont', address1: '3 rue Neuve', address2: null, zip: '31000', city: 'Toulouse', country: 'France', phone: null }, lineItems: { nodes: lignes }, transactions: [{ kind: 'SALE', status: 'SUCCESS', processedAt: quand }], ...x });
const D = '17031891190105', P = { 'Prénom 1': 'LÉA', 'Prénom 2': 'HUGO' };
const duo = [L(D, 11, 'Bracelet de couple gravé', 'Vert · Or', 1, P), L(D, 12, 'Bracelet de couple gravé', 'Noir · Or', 1, P)];
const COMMANDES = [
  O(1, jours(0), 32.9, duo, { shippingAddress: { name: 'Zoé Secret', address1: '9 quai Caché', address2: 'Apt 4', zip: '69003', city: 'Lyon', country: 'France', phone: '+33600000001' } }),
  O(2, jours(12), 84.5, [
    L('17032105623897', 21, 'Collier prénom', 'Doré / 40 cm', 1, { 'Prénom': 'Chloé', 'Écriture': 'Fine' }),
    L('17032105558361', 31, 'Bracelet nœud et initiale', 'Doré', 1, { 'Ta lettre': 'C' }),
    L('17032105656665', 41, 'Cordons à deux initiales', null, 1, { 'Première lettre': 'L', 'Première couleur': 'Rouge, lettre dorée', 'Deuxième lettre': 'H', 'Deuxième couleur': 'Noir, lettre argentée' }),
    L('17032105787737', 51, 'Bracelet photo cachée', 'Noir', 1, { 'Ta photo': 'https://cdn.shopify.com/s/files/1/uploads/x.jpg', _cache: 'non' }),
  ]),
  O(3, jours(1), 18.9, [duo[0]], { displayFinancialStatus: 'PENDING', transactions: [] }),
  O(4, jours(9), 23.8, [duo[1]], { tags: ['commande-fournisseur'] }),
  O(5, jours(30), 23.8, [duo[1]], { displayFulfillmentStatus: 'FULFILLED' }),
  O(6, jours(30), 23.8, [duo[1]], { cancelledAt: jours(29) }),
  O(7, jours(13), 23.8, [L('17032105787737', 51, '<img src=x onerror="window.__xss=1">', 'Noir', 1, { 'Ta photo': 'https://mechant.example/x.jpg', 'Prénom': '<b onclick=x>A</b>' })], { shippingAddress: null }),
];
const debut = ([couts, commandes, stock]) => {
  if (!sessionStorage.getItem('faux')) sessionStorage.setItem('faux', JSON.stringify({ 'prive/couts': couts }));
  const t = setInterval(() => { if (window.__faux) { clearInterval(t); __faux.commandes = commandes; __faux.stock = stock; } }, 1);
};
const texte = (o, s = '#fiche') => o.g.evaluate((s) => document.querySelector(s).innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\n+/g, ' / '), s);
const menu = async (o, t) => { await o.g.click('#b-menu'); await o.p(250); await o.g.click(`#fiche .lg:has-text("${t}")`); await o.p(500); };

(async () => {
  await Promise.all([
    (async () => { // rien encore : explication et exemple
      const o = await ouvre({ avant: debut, arg: [COUTS, [], {}] });
      await menu(o, 'Commandes'); let t = await texte(o);
      dit(/Aucune commande pour le moment : ta boutique est encore fermée/.test(t) && /Il ne voit jamais AliExpress/.test(t) && /exemple de commande/.test(t), 'vide : explication et exemple');
      await o.s('c1');
      await o.g.click('#fiche .lg:has-text("exemple")'); await o.p(300); t = await texte(o);
      dit(/Le client a payé \/ 32,90 €/.test(t) && /≈ 15,50 €/.test(t) && /Pour toi \/ ≈ 12,58 €/.test(t), 'exemple : 32,90 → 15,50 → 12,58 €');
      dit(/Green \/ gold \+ Engraved/.test(t) && /Black \/ gold \+ Engraved/.test(t) && /LÉA/.test(t), 'exemple : options du fournisseur et prénoms');
      await o.s('c2');
      await o.g.click('#fiche-p .bt--p'); await o.p(300);
      dit(/C’est un exemple/.test(await texte(o, '#dit')) && await o.g.evaluate(() => !__faux.appels.some((a) => a.outil === 'graphql_mutation')), 'exemple : aucune écriture');
      await o.g.click('#fiche-r'); await o.p(200); await o.g.click('#fiche-r'); await o.p(200); await o.g.click('#fiche .lg:has-text("État de la boutique")'); await o.p(200);
      await o.g.click('#fiche .bt:has-text("Vérifier")'); await o.p(700); t = await texte(o);
      dit(/Shopify affiche « Advanced », plus cher/.test(t) && /SIRET/.test(t), 'avant d’ouvrir : forfait signalé');
      await o.fin();
    })(),
    (async () => { // vraies commandes
      const o = await ouvre({ avant: debut, arg: [COUTS, COMMANDES, {}] });
      await menu(o, 'Commandes'); let t = await texte(o);
      const n = ['À commander maintenant (2)', 'Argent en route (1)', 'Paiement en attente (1)', 'Commandées au fournisseur (1)', 'Envoyées au client (1)', 'Annulées ou remboursées (1)'];
      dit(n.every((x) => t.includes(x)), 'états : ' + n.filter((x) => !t.includes(x)).join(', ') + ' (rien ne manque)');
      dit(/#1001 · Zoé Secret \/ Argent attendu vers le/.test(t) && /32,90 € · pour toi ≈ 12,58 €/.test(t), 'argent en route : date et part');
      await o.s('c3');
      await o.g.click('#fiche .lg:has-text("#1002")'); await o.p(300); t = await texte(o);
      // 84,50 : carte et cotisations 12,00 ; articles 4,50+2+2,50+3,50 ; ports 2,50+3+3+3,50 ; 4 colis × 6
      dit(/Carte et cotisations \/ ≈ 12,00 €/.test(t) && /AliExpress, port et douane compris \/ ≈ 48,50 €/.test(t) && /Pour toi \/ ≈ 24,00 €/.test(t), 'plusieurs bijoux : ' + (t.match(/Le client a payé.*?Pour toi \/ [^/]*/) || [''])[0]);
      const m = await o.g.evaluate(() => [...document.querySelectorAll('.vendeur pre')].map((x) => x.textContent));
      dit(m.length === 4 && /- Gold \| 40cm, quantity 1\n {2}Name: Chloé\n {2}Font: "9"/.test(m[0]) && /- Gold, quantity 1\n {2}Letter: C/.test(m[1]) && /Cord 1: red cord, gold letter, letter L\n {2}Cord 2: black cord, steel letter, letter H/.test(m[2]) && /^Hello! Here is my order:\n- Black, quantity 1\nI am sending you the photo in this chat\. Please use this one\.\nIt is a gift/.test(m[3]) && m.every((x) => /no invoice, no price and no advertising/.test(x)), 'messages au vendeur');
      if (m.length) console.log(m[0] + '\n--\n' + m[2] + '\n--\n' + m[3]);
      const l = await o.g.evaluate(() => [...document.querySelectorAll('.achat a')].map((a) => a.getAttribute('href')));
      dit(JSON.stringify(l) === JSON.stringify(['https://fr.aliexpress.com/item/2.html?sku_id=922', 'https://fr.aliexpress.com/item/3.html?sku_id=90000000000000003', 'https://fr.aliexpress.com/item/4.html?sku_id=90000000000000112', 'https://fr.aliexpress.com/item/4.html?sku_id=90000000000000208', 'https://cdn.shopify.com/s/files/1/uploads/x.jpg', 'https://fr.aliexpress.com/item/5.html?sku_id=951']), 'liens vers la bonne option : ' + l.length);
      dit(/Pas de téléphone donné/.test(t) && !/_cache/.test(t) && /le délai annoncé au client est serré/.test(t), 'téléphone absent, champ caché ignoré, retard signalé');
      await o.g.evaluate(() => { window.__copie = []; const e = document.execCommand.bind(document); document.execCommand = (c) => { __copie.push(document.activeElement.value); return e(c) || true; }; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x) => { if (window.__non) throw 1; __copie.push('P:' + x); } } }); } catch {} });
      await o.g.click('.adr button >> nth=2'); await o.p(150);
      dit((await o.g.evaluate(() => __copie.at(-1))) === 'P:31000' && /Code postal : copié/.test(await texte(o, '#dit')), 'copie d’une ligne d’adresse');
      await o.g.evaluate(() => { window.__non = 1; }); await o.g.click('.bt:has-text("Copier toute l’adresse")'); await o.p(150);
      dit((await o.g.evaluate(() => __copie.at(-1))) === 'Camille Dupont\n3 rue Neuve\n31000 Toulouse\nFrance', 'copie de secours si le téléphone refuse');
      await o.s('c4');
      await o.g.click('#fiche-p .bt--p'); await o.p(500); t = await texte(o);
      const e = await o.g.evaluate(() => __faux.appels.filter((a) => a.outil === 'graphql_mutation').map((a) => [a.query.match(/tags\w+/)[0], a.variables]));
      dit(JSON.stringify(e) === '[["tagsAdd",{"A0":"gid://shopify/Order/5002","B0":["commande-fournisseur"]}]]' && /Commandé · reçue/.test(t) && /Ajouter le numéro de suivi/.test(t), 'C’est commandé : noté sur Shopify');
      await o.g.click('#dit button'); await o.p(500); t = await texte(o);
      dit(/À commander · reçue/.test(t) && (await o.g.evaluate(() => __faux.commandes[1].tags.length)) === 0, 'annuler enlève la note');
      await o.g.evaluate(() => { __faux.etiquetteRefuse = true; }); await o.g.click('#fiche-p .bt--p'); await o.p(500);
      dit(/La commande est introuvable/.test(await texte(o, '#dit')) && !(await o.g.evaluate(() => document.querySelector('#fiche-p .bt--p').disabled)), 'refus : message et bouton de nouveau actif');
      await o.g.click('#fiche-r'); await o.p(250); await o.g.click('#fiche .lg:has-text("#1007")'); await o.p(300); t = await texte(o);
      dit(!(await o.g.evaluate(() => window.__xss)) && /<img src=x/.test(t) && (await o.g.evaluate(() => ![...document.querySelectorAll('#fiche a')].some((a) => /mechant/.test(a.href)))) && /Pas d’adresse/.test(t), 'texte piégé inoffensif, lien inconnu refusé');
      await o.g.click('#fiche-r'); await o.p(250); await o.g.click('#fiche .lg:has-text("#1006")'); await o.p(300); t = await texte(o);
      dit(/Rien à commander/.test(t) && !/C’est commandé/.test(t), 'annulée : rien à faire');
      // rien de personnel gardé ni montré au chat
      await o.g.evaluate(() => { Fiche.ferme(); AT.onglet('chat'); }); await o.g.fill('#t-chat', 'Change le titre'); await o.g.click('#f-chat button'); await o.p(900);
      const fuite = await o.g.evaluate(() => [JSON.stringify(__faux.docs), String(__faux.question), JSON.stringify({ ...localStorage })].map((x) => /Zoé|Secret|quai Caché|Camille|Dupont/.test(x)));
      dit(JSON.stringify(fuite) === '[false,false,false]', 'aucune donnée client dans la base, le chat ou le téléphone ' + fuite);
      await o.fin();
    })(),
    (async () => { // stock, et Shopify déconnecté
      const o = await ouvre({ avant: debut, arg: [COUTS, COMMANDES.slice(0, 2), { '17032105230681': [8, 0], '17032105591129': [0], '17032105263449': [5, 900, 900, 900, 900, 900] }] });
      await o.g.evaluate(() => AT.shopify.actualise()); await o.p(300);
      await o.g.click('#b-menu'); await o.p(250); let t = await texte(o);
      dit(/Commandes \/ Ce qu’il faut commander, ce que tu gardes \/ 2/.test(t), 'menu : 2 commandes à envoyer');
      await o.g.click('#fiche .lg:has-text("Bijoux et prix")'); await o.p(300); t = await texte(o);
      dit(/Bracelets aimantés cœur \/ 19,90 € la paire · tu gardes ≈ [\d,]+ € · 2 coloris presque finis|Bracelets aimantés cœur \/ 19,90 € la paire · 2 coloris presque finis/.test(t) && /Porte-clés[^/]*\/ 18,90 €[^/]*· épuisé/.test(t) && /· 1 coloris presque fini/.test(t), 'liste : bijoux presque finis signalés');
      dit(/Bracelet de couple gravé \/ 18,90 € · tu gardes ≈ 7,74 €/.test(t), 'part sur un bracelet : 7,74 €');
      await o.g.click('#fiche .lg:has-text("Bracelets aimantés")'); await o.p(300); t = await texte(o);
      dit(/Ce qu’il reste chez le fournisseur \/ Argenté \/ 8 \/ Doré \/ Épuisé \/ Vérifié chez lui le 1er janvier\. À 20 ou moins/.test(t), 'fiche : 8 restants et un coloris épuisé');
      await o.g.evaluate(() => document.querySelector('.stk').scrollIntoView({ block: 'center' })); await o.p(150); await o.s('c5');
      await o.g.evaluate(() => AT.panneaux.bijoux()); await o.p(200); await o.g.click('#fiche .lg:has-text("Bracelet de couple gravé")'); await o.p(300); t = await texte(o);
      dit(/Vérifié chez lui le 5 janvier\./.test(t), 'chaque bijou a sa date de vérification');
      dit(!(await o.g.evaluate(() => Object.keys(AT.etat.delta).length)), 'ouvrir une fiche ne change rien');
      await o.g.evaluate(() => { Fiche.ferme(); __faux.panne = 'shopify'; }); await menu(o, 'Commandes'); t = await texte(o);
      dit(/Shopify n’est pas connecté à ton compte Claude/.test(t) && /Réessayer/.test(t), 'Shopify déconnecté : message clair');
      await o.g.evaluate(() => { __faux.panne = null; }); await o.g.click('#fiche .bt:has-text("Réessayer")'); await o.p(500);
      dit(/#1001/.test(await texte(o)), 'puis ça repart');
      await o.fin();
    })(),
  ]);
  console.log(ko ? ko + ' ÉCHEC(S)' : 'TOUT BON'); process.exit(ko ? 1 : 0);
})();
