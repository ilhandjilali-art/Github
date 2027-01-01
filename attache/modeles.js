module.exports=(img)=>{
const B='shopify://products/bracelet-de-couple-grave',TOUT='shopify://collections/cadeaux';
const CONTACT='shopify://pages/contact';
return {
noms:{'sections/entete.json':'En-tête','sections/pied.json':'Pied de page'},
mise:{'templates/password.json':'password'},
reglages:{marque:'Attache',logo:img('logo'),favicon:img('favicon'),couleur_fond:'#f9f6ef',couleur_beige:'#ede4d5',couleur_vert:'#163925',couleur_bouton:'#18211a',couleur_nuit:'#18211a',couleur_accent:'#7a5a1e',police_titre:'playfair_display_n5',police_texte:'jost_n4',attente_min:4,attente_max:7,stock_montre:true,stock_bas:20},
modeles:{
'sections/entete.json':[['entete','att-entete',{a1_lien:'',a2_lien:'',a3_lien:B,logo:img('logo'),menu:'main-menu',carte_photo:img('carte'),carte_lien:B}]],
'sections/pied.json':[['pied','att-pied',{logo:img('logo-fonce'),c1_menu:'attache-boutique',c2_menu:'attache-aide',c3_menu:'attache-marque'}]],
'templates/index.json':[
 ['hero','att-hero',{photo:img('hero-m'),photo_large:img('hero-d'),lien:B}],
 ['bloc','att-produit',{produit:'bracelet-de-couple-grave'}],
 ['lignes','att-lignes',{photo:img('anous'),alt:'Bracelet en corde verte et maillons dorés posé sur une pierre claire'}],
 ['quotidien','att-carrousel',{p1_photo:img('cafe2'),p2_photo:img('quotidien'),p3_photo:img('bureau2'),p4_photo:img('cafe-deux'),p5_photo:img('soir-terrasse'),lien:B}],
 ['gravure','att-verif',{photo:img('verif'),lien:B}],
 ['autres','att-grille',{collection:'cadeaux',nombre:8,fond:'beige'}],
 ['date','att-date',{photo:img('ATT'),lien:B}]],
'templates/product.json':[
 ['fiche','att-produit',{}],
 ['voisins','att-grille',{titre:'À offrir *avec*',texte:'Des bijoux du même esprit, à porter à deux ou à garder pour soi.',collection:'cadeaux',nombre:4,sauf:'',fond:'beige'}],
 ['aide','att-question',{photo:img('question'),lien:CONTACT}],
 ['faq2','att-faq',{titre:'Avant de commander',
  q1_question:'Quand est-ce que je le reçois ?',q1_reponse:'Les dates prévues pour ce bijou sont affichées sous le bouton d’achat. Un bijou gravé demande plus de temps, parce qu’il est fait après ta commande. Tu reçois un numéro de suivi dès qu’il part.',
  q2_question:'Je peux le renvoyer ?',q2_reponse:'Sans gravure ni prénom : oui, sous 14 jours après la réception. Un bijou fait à ton nom ne peut pas être repris, sauf défaut ou erreur de notre part : on le remplace ou on te rembourse.',
  q3_question:'Combien coûte la livraison ?',q3_reponse:'4,90 € en France, offerte dès 32,90 € de panier. Le colis est suivi jusqu’à ta boîte aux lettres.',
  q4_question:'Et si je me trompe dans le prénom ?',q4_reponse:'Écris-nous tout de suite avec ton numéro de commande. Tant que la gravure n’a pas commencé, on corrige sans frais.',
  q5_question:'Comment l’entretenir ?',q5_reponse:'Retire-le pour la douche, la mer et le sport, puis essuie-le avec un chiffon doux. Évite le parfum directement dessus.',q6_question:'',q6_reponse:''}]],
'templates/product.duo.json':[
 ['fiche','att-produit',{question:'Pour toi seul ou pour vous deux ?'}],
 ['matiere','att-lignes',{photo:img('grave-tient'),forme:'ovale',alt:'Bracelet en corde noire et maillons argentés gravés, posé sur du lin clair',titre:'Deux maillons, *une corde*, et c’est tout',texte:'Ce que tu lui offres, vu de près.',l1_mot:'La corde',l1_texte:'elle coulisse entre deux nœuds, jusqu’à 24 cm de tour',l2_mot:'Les maillons',l2_texte:'reliés l’un à l’autre, argentés ou dorés',l3_mot:'La gravure',l3_texte:'un prénom sur chaque maillon, en majuscules',l4_mot:'Le poids',l4_texte:'environ 5 g, on l’oublie vite',fin:'Deux prénoms, une corde qui se règle, rien de plus'}],
 ['matin','att-carte',{photo:img('lendemain'),alt:'Une main tient une tasse près d’une fenêtre, bracelet vert et doré au poignet'}],
 ['offrir','att-offrir',{}],
 ['paire','att-carte',{photo:img('duo-nuit'),alt:'Deux mains qui se tiennent, un bracelet doré et un bracelet argenté',format:'large',etiquette:'Duo assorti',titre:'Les deux bracelets, portés à deux'}],
 ['instants','att-moments',{photo:img('cafe-matin'),m1_photo:img('cafe-matin'),m2_photo:img('bureau'),m3_photo:img('main-main'),m4_photo:img('soir-rentre')}],
 ['aide','att-question',{photo:img('question'),lien:CONTACT}],
 ['faq','att-faq',{}],
 ['voisins','att-grille',{titre:'À offrir *avec*',texte:'Des bijoux du même esprit, à porter à deux ou à garder pour soi.',collection:'cadeaux',nombre:4,sauf:'',fond:'beige'}]],
'templates/collection.json':[['rayon','att-rayon',{menu:'attache-rayons'}]],
'templates/list-collections.json':[['rayons','att-rayons',{menu:'attache-rayons'}]],
'templates/page.json':[['texte','att-page',{}]],
'templates/page.contact.json':[['contact','att-contact',{}]],
'templates/cart.json':[['panier','att-panier',{}]],
'templates/search.json':[['recherche','att-recherche',{}]],
'templates/404.json':[['perdu','att-404',{}]],
'templates/blog.json':[['journal','att-journal',{}]],
'templates/article.json':[['article','att-article',{}]],
'templates/password.json':[['attente','att-attente',{logo:img('logo'),photo:img('hero-m')}]]
}}};
