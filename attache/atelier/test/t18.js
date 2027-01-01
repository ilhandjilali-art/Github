// Publier : une seule demande pour tout, changement fait ailleurs, prix refusé, accord refusé, réponse sans détail
const { ouvre } = require('./outil');
const C = 'p:17032105623897:prix', T = 'p:17032105230681:promesse';
const essai = async (nom, prepare, apres) => {
  const o = await ouvre(), { g } = o;
  await g.evaluate(([C, T]) => {
    for (const [c, v] of [['c:hero_titre', 'Ton prénom *à son poignet*'], [C, 1990], ['k:vert', '#4a1420'], ['s:date', true], [T, 'Deux bracelets qui s’attirent.'], ['p:17032105230681:titre', 'Bracelets aimantés « cœur »']]) AT.etat.pose(c, v);
  }, [C, T]);
  await g.evaluate(prepare); await o.p(900);
  await g.click('#b-publier'); await o.p(300); await g.click('#fiche .bt--p'); await o.p(2600);
  const r = await g.evaluate(() => ({
    ecritures: __faux.appels.filter((a) => a.outil === 'graphql_mutation').length, lectures: __faux.appels.filter((a) => a.outil === 'graphql_query').length,
    reste: Object.keys(AT.etat.delta), contenu: __faux.shopify?.contenu, prix: __faux.shopify?.produits.find((p) => p.id.endsWith('17032105623897')).variants[0].price,
    fiche: __faux.shopify?.produits.find((p) => p.id.endsWith('17032105230681')).fiche, titre: __faux.shopify?.produits.find((p) => p.id.endsWith('17032105230681')).title,
    ecran: document.querySelector('#fiche').innerText.replace(/\n+/g, ' / ').slice(0, 260), bouton: document.querySelector('#b-publier').innerText.replace(/\n/g, ' '),
  }));
  console.log('== ' + nom + '\n' + JSON.stringify(r)); await o.s(apres); await o.fin();
};
(async () => {
  await Promise.all([
    essai('tout passe', () => {}, 'r1'),
    essai('changé ailleurs entre-temps', () => { __faux.avant = (s) => { s.contenu = { hero_bouton: 'Ajouté ailleurs' }; s.v++; }; }, 'r2'),
    essai('prix refusé', () => { __faux.prixRefuse = 'gid://shopify/Product/17032105623897'; }, 'r3'),
    essai('refus sans détail', () => { __faux.prixRefuse = 'gid://shopify/Product/17032105623897'; __faux.sansReponse = true; }, 'r4'),
  ]);
})();
