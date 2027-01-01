/* Panneaux : pages, texte, photo, bijou, couleurs, blocs, historique, demandes, publication */
(() => {
  const E = AT.etat, B = window.BOUTIQUE, ADMIN = 'https://admin.shopify.com/store/TA-BOUTIQUE';
  const types = [['accueil', 'Accueil', 'accueil'], ['produit', 'Produit', 'produit'], ['collection', 'Collection', 'collection'], ['page', 'Page', 'page']];
  const bt = (icone, texte, onclick, a = {}) => h('button', { type: 'button', class: 'bt', onclick, ...a }, icone && ico(icone), texte);
  const ligne = ({ img, icone, titre, sous, fin, actif, clic, href, points }) => h(href ? 'a' : 'button', { class: 'lg', ...(href ? { href, target: '_blank', rel: 'noopener' } : { type: 'button', onclick: clic }), ...(actif !== undefined ? { 'aria-current': String(!!actif) } : {}) },
    img ? h('img', { src: img, alt: '', loading: 'lazy' }) : h('i', { class: 'tu' }, ico(icone)), h('span', {}, h('b', {}, titre), sous && h('small', {}, sous)), points ? h('span', { class: 'pt' }, String(points)) : null, fin && ico(fin));
  const note = (t, alerte) => h('p', { class: 'note' + (alerte ? ' est-alerte' : '') }, ico(alerte ? 'alerte' : 'idee'), h('span', {}, t));
  /* valeur d'un changement : photo, pastille de couleur ou texte */
  const montreV = (cle, v) => {
    if (cle.startsWith('c:') && B.champs[cle.slice(2)].t === 'photo') return h('img', { src: (AT.photo(v ?? B.champs[cle.slice(2)].v) || {}).src || '', alt: 'photo' });
    if (cle.startsWith('k:')) return h('i', { class: 'goutte', style: 'background:' + v, role: 'img', 'aria-label': 'couleur ' + v });
    return AT.ditValeur(cle, v);
  };
  /* stock du fournisseur, coloris par coloris */
  const nombre = (n) => n.toLocaleString('fr-FR');
  const stockDe = (id) => {
    const l = E.stock(id), le = E.couts?.produits?.[id]?.vu || E.couts?.stock_le;
    if (!l.length) return null;
    return h('div', { class: 'ch', style: 'margin-top:18px' }, h('span', {}, 'Ce qu’il reste chez le fournisseur'),
      h('div', { class: 'stk' }, l.map(([n, q]) => h('p', { class: q !== null && q <= B.stockBas ? 'est-bas' : '' }, h('span', {}, n || 'En stock'), h('b', {}, q === null ? '?' : q > 0 ? nombre(q) : 'Épuisé')))),
      h('small', {}, `${le ? `Vérifié chez lui le ${new Date(le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ')}.` : 'Mis à jour tout seul.'} À ${B.stockBas} ou moins, la boutique affiche le nombre exact.`));
  };
  const finStock = (id) => { const l = E.stock(id).filter(([, q]) => q !== null), bas = l.filter(([, q]) => q <= B.stockBas); return !bas.length ? '' : bas.every(([, q]) => q < 1) && bas.length === l.length ? ' · épuisé' : ` · ${pluriel(bas.length, 'coloris')} presque fini${bas.length > 1 ? 's' : ''}`.replace('coloriss', 'coloris'); };
  const portee = { entete: 'Visible en haut de toutes les pages.', pied: 'Visible en bas de toutes les pages.', fiche: 'Le même texte sert sur toutes les pages de bijoux.', voisins: 'Le même texte sert sur toutes les pages de bijoux.', aide: 'Le même texte sert sur toutes les pages de bijoux.', faq2: 'Le même texte sert sur toutes les pages de bijoux.' };

  const P = (AT.panneaux = {
    types, ligne, bt, note, ADMIN,
    type() {
      Fiche.ouvre({ titre: 'Que veux-tu voir ?', grande: true, corps: types.map(([t, n, i]) => { const l = B.vues.filter((v) => v.type === t); return ligne({ icone: i, titre: n, sous: t === 'accueil' ? 'La première page de ta boutique' : t === 'produit' ? `${l.length} bijoux` : t === 'collection' ? `${l.length - 1} rayons et leur liste` : `${l.length} pages : contact, livraison, panier…`, actif: AT.page?.type === t, fin: t === 'accueil' ? (AT.page?.type === t ? 'check' : null) : 'droite', clic: () => (t === 'accueil' ? (Fiche.ferme(), AT.va('index')) : P.pages(t)) }); }) });
    },
    pages(type) {
      const l = B.vues.filter((v) => v.type === type), liste = h('div'), compte = h('b');
      const q = h('input', { id: 'q-page', type: 'search', placeholder: { produit: 'Chercher un bijou…', collection: 'Chercher un rayon…', page: 'Chercher une page…' }[type], 'aria-label': 'Chercher', autocomplete: 'off', oninput: () => dessine() });
      const dessine = () => {
        const m = sansAccent(q.value), r = l.filter((v) => sansAccent(nomVue(v)).includes(m));
        compte.textContent = `${r.length} / ${l.length}`;
        liste.replaceChildren(...(r.length ? r.map((v) => { const p = v.produit && B.produits.find((x) => x.id === v.produit), a = v.id === AT.page?.id; return ligne({ img: p && `photos/${p.photo}.webp`, icone: type, titre: nomVue(v), sous: p ? euro(E.produit(p.id).prix) + (p.unite ? ' ' + p.unite : '') : v.n ? `${v.n} bijoux` : { 't-mentions-legales': 'Pas encore en ligne : il manque tes infos', password: 'Ce que voient les visiteurs en ce moment' }[v.id], actif: a, fin: a ? 'check' : null, clic: () => { Fiche.ferme(); AT.va(v.id); } }); }) : [h('p', { class: 'vide' }, 'Rien trouvé.')]));
      };
      dessine();
      Fiche.ouvre({ titre: { produit: 'Bijoux', collection: 'Rayons', page: 'Pages' }[type], grande: true, retour: () => P.type(), corps: [h('div', { class: 'cherche' }, ico('loupe'), q, compte), liste] });
    },

    /* ---- texte ---- */
    texte(cle, defaut) {
      if (defaut !== undefined) E.defauts[cle] = defaut;
      const c = B.champs[cle], k = 'c:' + cle, origine = E.defauts[cle] ?? c.v, debut = E.valeur(k);
      const t = h('textarea', { id: 'ch-texte', rows: c.t === 'long' ? 3 : 1, value: AT.clair(E.texte(cle)), oninput: () => ecrit(t.value) });
      const remet = bt('annuler', 'Texte d’origine', () => { t.value = AT.clair(origine); hauteur(t); ecrit(t.value); });
      const ecrit = (v) => { const b = AT.code(v.trim(), (E.texte(cle) || '') + origine); E.pose(k, !b || b === typo(origine) || b === origine ? null : b); remet.disabled = E.valeur(k) === null; };
      remet.disabled = debut === null;
      const idees = h('div', { class: 'idees' });
      const demande = bt('idee', '3 idées de Claude', async () => {
        demande.disabled = true; demande.lastChild.textContent = 'Claude cherche…';
        try { const l = await AT.chat.idees(E.texte(cle), `${B.blocs[c.b].nom}, ${c.l}`); idees.replaceChildren(...l.map((x) => h('button', { type: 'button', onclick: () => { t.value = AT.clair(x); hauteur(t); ecrit(t.value); } }, AT.clair(x)))); }
        catch { dis('Claude ne répond pas ici. Réessaie dans un instant.'); }
        demande.disabled = false; demande.lastChild.textContent = '3 autres idées';
      });
      const gras = bt(null, 'Italique', () => { const [a, b] = [t.selectionStart, t.selectionEnd]; if (a === b) return dis('Sélectionne d’abord un ou deux mots.'); t.setRangeText('*' + t.value.slice(a, b) + '*', a, b, 'select'); ecrit(t.value); });
      gras.style.fontStyle = 'italic';
      const jeton = /\{(prix|duo|barre|eco)\}/.test(E.texte(cle));
      Fiche.ouvre({ titre: c.l, sous: B.blocs[c.b].nom, bouton: 'OK', corps: [h('label', { class: 'ch' }, h('span', {}, 'Ton texte'), t), h('div', { class: 'bts' }, window.claude?.use && demande, gras, remet), idees, jeton && note('Les prix de ce texte suivent tout seuls le prix du bracelet.'), portee[c.b] && note(portee[c.b])],
        ferme: () => E.note([{ cle: k, avant: debut, apres: E.valeur(k) }]) });
      Fiche.cle = k;
      if (matchMedia('(hover:hover) and (min-width:1000px)').matches) { t.focus(); t.select(); }
    },

    /* ---- photo ---- */
    photo(cle) {
      const c = B.champs[cle], k = 'c:' + cle, debut = E.valeur(k), logo = /^logo/i.test(c.l);
      let g = logo ? 'logo' : 'porte';
      const grille = h('div', { class: 'grille' }), filtres = h('div', { class: 'bts' });
      const actuel = () => AT.photo(E.texte(cle));
      let miennes = [];
      AT.mesEnvois().then((l) => { miennes = [...new Set([...miennes, ...l])]; if (l.length) dessine(); });
      const dessine = () => {
        const a = actuel();
        filtres.replaceChildren(...(logo ? [] : [['porte', 'Portées'], ['bijou', 'Bijoux seuls'], ...(miennes.length ? [['mes', 'Mes photos']] : [])]).map(([x, n]) => h('button', { type: 'button', class: 'bt' + (x === g ? ' est-actif' : ''), 'aria-pressed': String(x === g), onclick: () => { g = x; dessine(); } }, n)),
          bt('photo', 'Envoyer ma photo', () => fichier.click()), ...(E.valeur(k) !== null ? [bt('annuler', 'Photo d’origine', () => { E.pose(k, null); dessine(); })] : []));
        const choix = (actif, classe, nom, src, clic) => h('button', { type: 'button', class: classe, 'aria-pressed': String(actif), 'aria-label': nom, title: nom, onclick: clic }, h('img', { src, alt: '', loading: 'lazy' }));
        grille.replaceChildren(...(g === 'mes'
          ? miennes.map((id) => { const m = E.mesPhotos.find((x) => x.id === id), v = m ? m.u : 'blob:' + id; return choix(a?.src === '/_blob/' + id, null, 'Ta photo', '/_blob/' + id, () => { E.pose(k, v); dessine(); }); })
          : B.photos.filter((p) => p.g === g).map((p) => choix(a?.n === p.n, logo ? 'logo' + (p.n === 'logo-fonce' ? ' sombre' : '') : null, p.a, `photos/${p.n}.webp`, () => { E.pose(k, p.n === c.v ? null : p.u); dessine(); }))));
      };
      const fichier = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
        const f = fichier.files[0]; fichier.value = '';
        if (!f) return;
        dis('Envoi de ta photo…');
        try {
          const id = await AT.envoiePhoto(f);
          E.pose(k, 'blob:' + id);
          g = 'mes'; miennes.unshift(id);
          dessine(); dis('Photo en place dans l’aperçu.');
        } catch (x) { dis(x.message || 'Cette photo n’est pas passée. Essaie avec une autre.'); }
      } });
      dessine();
      Fiche.ouvre({ titre: c.l, sous: B.blocs[c.b].nom, bouton: 'OK', corps: [filtres, fichier, grille, h('p', { class: 'note', style: 'margin-top:14px' }, ico('idee'), h('span', {}, (/téléphone/i.test(c.l) ? 'L’ordinateur a sa propre photo : passe l’aperçu en ordinateur pour la changer aussi. ' : /ordinateur/i.test(c.l) ? 'Le téléphone a sa propre photo : passe l’aperçu en téléphone pour la changer aussi. ' : '') + 'Une photo à toi se voit tout de suite ici. Claude la met sur Shopify à son passage suivant, dans les 4 heures.'))], ferme: () => E.note([{ cle: k, avant: debut, apres: E.valeur(k) }]) });
      Fiche.cle = k;
    },

    /* ---- bijou ---- */
    produit(id, champ, retour) {
      const b = B.produits.find((p) => p.id === id), v = E.produit(id), debut = { ...v }, K = (c) => `p:${id}:${c}`;
      const lienF = E.couts?.produits?.[id]?.lien;
      const zone = (c, nom, aide, lignes = 2) => { const t = h('textarea', { id: 'ch-' + c, rows: lignes, value: c === 'points' ? v.points.join('\n') : v[c], oninput: () => { const x = t.value.trim(); E.pose(K(c), !x ? E.enLigne(K(c)) : c === 'points' ? x.split('\n').map((y) => typo(y.trim())).filter(Boolean) : typo(x)); } }); return h('label', { class: 'ch' }, h('span', {}, nom), t, aide && h('small', {}, aide)); };
      const gain = h('small'), alerte = h('p', { class: 'note est-alerte', hidden: true });
      const px = h('input', { id: 'ch-prix', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Prix en euros', value: (v.prix / 100).toFixed(2).replace('.', ','), oninput: () => prix(centimes(px.value)), onblur: () => { px.value = (E.valeur(K('prix')) / 100).toFixed(2).replace('.', ','); prix(E.valeur(K('prix'))); } });
      const prix = (n) => {
        const min = b.principal ? 1890 : 100, ok = n !== null && n >= min && n <= 50000;
        const reste = E.gain(id, n);
        alerte.hidden = ok && !(reste !== null && reste < 100);
        alerte.replaceChildren(ico('alerte'), h('span', {}, n === null ? 'Écris un prix comme 19,90.' : !ok && b.principal ? 'Sous 18,90 €, le duo passerait sous 32,90 € et sa livraison ne serait plus offerte, alors que tes textes le disent. Demande à Claude si tu veux changer toute l’offre.' : !ok ? 'Ce prix n’est pas possible.' : 'À ce prix tu ne gagnes presque rien, ou tu perds de l’argent.'));
        if (!ok) return;
        E.pose(K('prix'), n);
        gain.textContent = reste === null ? '' : `Tu gardes environ ${euro(reste)} par vente, avant la pub${n < B.port.offert ? ' (les ' + euro(B.port.prix) + ' de livraison payés par le client sont comptés)' : ''}.` + (b.principal ? ` Avec le duo à ${euro(n * 2 - b.remise)} : environ ${euro(E.gainDuo(n))}.` : '');
      };
      const pas = (d) => { const n = Math.max(b.principal ? 1890 : 100, E.valeur(K('prix')) + d); px.value = (n / 100).toFixed(2).replace('.', ','); prix(n); };
      prix(v.prix);
      const vis = h('button', { type: 'button', class: 'coche', role: 'switch', 'aria-checked': String(v.visible), disabled: b.principal, onclick: () => { const n = !E.valeur(K('visible')); E.pose(K('visible'), n); vis.setAttribute('aria-checked', n); } }, h('span', {}, 'Visible dans la boutique', h('small', {}, b.principal ? 'C’est ton produit principal, il reste visible.' : 'Éteins pour le retirer de la vente sans l’effacer.')), h('i'));
      const champs = { titre: zone('titre', 'Nom', null, 1), prix: h('div', { class: 'ch' }, h('span', {}, 'Prix' + (b.unite ? ' (' + b.unite + ')' : '')), h('div', { class: 'prix' }, h('button', { type: 'button', 'aria-label': 'Un euro de moins', onclick: () => pas(-100) }, ico('moins')), h('span', {}, px), h('button', { type: 'button', 'aria-label': 'Un euro de plus', onclick: () => pas(100) }, ico('plus'))), gain), promesse: zone('promesse', 'Phrase sous le nom'), description: zone('description', 'Description', 'Saute une ligne pour un nouveau paragraphe.', 3), points: zone('points', 'Points forts', 'Un par ligne.', 3), matiere: zone('matiere', 'Matière et entretien', null, 3) };
      const ordre = ['prix', 'titre', 'promesse', 'description', 'points', 'matiere'];
      if (champ && champ !== 'galerie' && champs[champ]) { ordre.splice(ordre.indexOf(champ), 1); ordre.unshift(champ); }
      Fiche.ouvre({ titre: v.titre, sous: 'Bijou', bouton: 'OK', retour, grande: !!retour, corps: [champ === 'galerie' && h('div', { class: 'bts' }, bt('photo', 'Changer ses photos avec Claude', () => AT.chat.prepare(`Pour « ${v.titre} », je voudrais changer les photos : `), { class: 'bt bt--l' })), ordre[0] === 'prix' ? [champs.prix, alerte] : champs[ordre[0]], ordre.slice(1).map((c) => (c === 'prix' ? [champs.prix, alerte] : champs[c])), vis, stockDe(id),
        h('div', { class: 'bts', style: 'margin-top:16px' }, retour && bt('oeil', 'Voir la page', () => { Fiche.ferme(); AT.va(b.vue); }), champ !== 'galerie' && bt('photo', 'Changer ses photos', () => AT.chat.prepare(`Pour « ${v.titre} », je voudrais changer les photos : `)), h('a', { class: 'bt', href: `${ADMIN}/products/${id}`, target: '_blank', rel: 'noopener' }, ico('dehors'), 'Dans Shopify'), lienF?.startsWith('https://') && h('a', { class: 'bt', href: lienF, target: '_blank', rel: 'noopener' }, ico('dehors'), 'Chez le fournisseur'))],
        ferme: () => E.note(Object.keys(debut).map((c) => ({ cle: K(c), avant: debut[c], apres: E.valeur(K(c)) }))) });
    },
    bijoux() {
      Fiche.ouvre({ titre: 'Bijoux et prix', grande: true, retour: () => P.menu(), corps: [E.couts && note('« Tu gardes » : ce qu’il reste par vente une fois payés le fournisseur, le port, la douane, la carte et tes cotisations. C’est une estimation, avant la pub.'),
        B.produits.map((b) => { const v = E.produit(b.id), g = E.gain(b.id, v.prix); return ligne({ img: `photos/${b.photo}.webp`, titre: v.titre, sous: euro(v.prix) + (b.unite ? ' ' + b.unite : '') + (v.visible ? '' : ' · caché') + (g === null ? '' : ` · tu gardes ≈ ${euro(g)}`) + finStock(b.id), fin: 'droite', clic: () => P.produit(b.id, 'prix', () => P.bijoux()) }); }),
        h('div', { class: 'bts', style: 'margin-top:14px' }, bt('plus', 'Ajouter un bijou', () => P.demande('Ajoute ce bijou à la boutique : '), { class: 'bt bt--l' }))] });
    },

    /* ---- couleurs ---- */
    couleurs() {
      const debut = Object.fromEntries(Object.keys(B.couleurs).map((k) => [k, E.valeur('k:' + k)]));
      const pals = [['Forêt', B.couleurs], ['Bordeaux', { fond: '#fbf6f2', beige: '#f1e3da', vert: '#4a1420', bouton: '#2a1116', accent: '#8c3f2a' }], ['Nuit', { fond: '#f7f8fb', beige: '#e5e9f1', vert: '#14233f', bouton: '#121a2b', accent: '#7a5214' }], ['Terre', { fond: '#fcf6ef', beige: '#f3e2d0', vert: '#642c18', bouton: '#3a1c10', accent: '#8f421a' }], ['Prune', { fond: '#fbf7fa', beige: '#efe3ec', vert: '#3b1d3f', bouton: '#23122a', accent: '#7d3f6d' }], ['Noir et blanc', { fond: '#ffffff', beige: '#f1efeb', vert: '#1b1b1b', bouton: '#111111', accent: '#77561b' }]];
      const aide = { fond: 'derrière presque toutes les pages', beige: 'accueil, photos, grilles', vert: 'et les blocs foncés', bouton: 'acheter, voir, envoyer', accent: 'et les mots en italique' };
      const zp = h('div', { class: 'pals' }), zc = h('div');
      const juge = (k, v) => { const c = (x) => E.valeur('k:' + x); return k === 'fond' || k === 'beige' ? Math.min(contraste(v, '#2b2f29'), contraste(v, c('accent'))) : k === 'accent' ? Math.min(contraste(v, c('fond')), contraste(v, c('beige'))) : contraste(v, '#f9f6ef'); };
      const dessine = (tout = true) => {
        zp.replaceChildren(...pals.map(([n, c]) => h('button', { type: 'button', class: 'pal', 'aria-pressed': String(Object.keys(c).every((k) => E.valeur('k:' + k) === c[k])), onclick: () => { for (const k in c) E.pose('k:' + k, c[k], true); E.change(); dessine(); } }, h('span', {}, ['vert', 'beige', 'fond', 'accent', 'bouton'].map((k) => h('i', { style: 'background:' + c[k] }))), n)));
        if (tout) zc.replaceChildren(...Object.keys(B.couleurs).map((k) => { const ok = juge(k, E.valeur('k:' + k)) >= 4.5; const i = h('input', { type: 'color', id: 'k-' + k, value: E.valeur('k:' + k), 'aria-label': AT.coul[k], oninput: () => { E.pose('k:' + k, i.value.toLowerCase()); dessine(false); }, onchange: () => dessine() }); return h('label', { class: 'coul' }, h('span', {}, AT.coul[k], h('small', { class: ok ? '' : 'est-alerte' }, ok ? aide[k] : 'On lit mal le texte avec cette couleur')), i); }));
      };
      dessine();
      Fiche.ouvre({ titre: 'Couleurs', sous: 'Vois-les en direct', bouton: 'OK', corps: [zp, zc], ferme: () => E.note(Object.keys(debut).map((k) => ({ cle: 'k:' + k, avant: debut[k], apres: E.valeur('k:' + k) }))) });
    },

    /* ---- blocs de la page ---- */
    blocs() {
      const l = (AT.page?.blocs || []).filter((b) => B.blocs[b]?.cache);
      const touches = new Map();
      Fiche.ouvre({ titre: 'Blocs de la page', sous: AT.page?.nom, bouton: 'OK', corps: l.length ? [l.map((b) => { const k = 's:' + b; touches.set(k, E.valeur(k)); const c = h('button', { type: 'button', class: 'coche', role: 'switch', 'aria-checked': String(!E.valeur(k)), onclick: () => { E.pose(k, !E.valeur(k)); c.setAttribute('aria-checked', String(!E.valeur(k))); if (!E.valeur(k)) AT.vue.dit({ t: 'montre', bloc: b }); } }, h('span', {}, B.blocs[b].nom, portee[b] && h('small', {}, 'Sur toutes les pages de bijoux')), h('i')); return c; }), h('p', { class: 'note', style: 'margin-top:14px' }, ico('idee'), h('span', {}, 'Le menu, le bloc d’achat et le pied de page restent toujours visibles.'))] : h('p', { class: 'vide' }, 'Cette page n’a pas de bloc à cacher. Va sur l’accueil ou sur un bijou.'),
        ferme: () => E.note([...touches].map(([cle, avant]) => ({ cle, avant, apres: E.valeur(cle) }))) });
    },

    /* ---- historique ---- */
    async historique() {
      const z = h('div', {}, h('p', { class: 'vide' }, 'Chargement…'));
      Fiche.ouvre({ titre: 'Historique', sous: 'Chaque changement est gardé', grande: true, retour: () => P.menu(), corps: z });
      const db = await E.dbPret;
      try {
        const q = db && (await db.collection('historique').orderBy('quand', 'desc').limit(80).get()), l = q ? q.docs.map((d) => d.data()) : [];
        let jour = '';
        z.replaceChildren(...(l.length ? l.flatMap((x) => {
          const d = quand(x.quand), t = d.jour !== jour ? [h('h3', { class: 'jour' }, d.jour)] : []; jour = d.jour;
          const ok = x.cle && AT.connue(x.cle), vois = (v) => montreV(x.cle, v);
          return [...t, h('div', { class: 'evt' }, h('div', {}, h('b', {}, x.quoi), ok && h('p', {}, h('s', {}, vois(x.avant)), ' → ', vois(x.apres)), h('small', {}, d.heure + (x.par === 'Claude' ? ' · par Claude' : ''))), ok && bt(null, 'Remettre', () => { const a = E.valeur(x.cle); E.pose(x.cle, x.avant); E.note([{ cle: x.cle, avant: a, apres: E.valeur(x.cle) }]); dis('Remis comme avant, dans l’aperçu'); }))];
        }) : [h('p', { class: 'vide' }, db ? 'Rien pour le moment. Tes changements apparaîtront ici, et tu pourras revenir en arrière.' : 'L’historique n’est pas disponible ici.')]));
      } catch { z.replaceChildren(h('p', { class: 'vide' }, 'L’historique ne répond pas. Réessaie dans un instant.')); }
    },

    /* ---- demandes ---- */
    demandes() {
      const l = E.demandes, ph = E.enRoute();
      Fiche.ouvre({ titre: 'Demandes', sous: 'Claude passe toutes les 4 heures', grande: true, retour: () => P.menu(), corps: [ph.map((c) => h('div', { class: 'evt' }, h('div', {}, h('span', { class: 'tag' }, 'À faire'), h('p', {}, 'Mettre ta photo sur Shopify'), h('small', {}, AT.nom(c))), h('img', { src: AT.photo(E.delta[c]).src, alt: 'Ta photo' }))), l.length ? l.map((x) => { const d = quand(x.quand), fait = x.etat !== 'à faire'; return h('div', { class: 'evt' }, h('div', {}, h('span', { class: 'tag' + (fait ? ' est-fait' : '') }, fait ? (x.etat === 'fait' ? 'Fait' : 'Réponse') : 'À faire'), h('p', {}, x.texte), x.reponse && h('p', { style: 'color:#cfe3df' }, x.reponse), h('small', {}, `${d.jour}, ${d.heure}`))); }) : ph.length ? null : h('p', { class: 'vide' }, 'Ce que tu demandes et que l’interface ne sait pas faire seule arrive ici : nouveau bijou, photos, pubs…')], pied: bt('plus', 'Nouvelle demande', () => P.demande(''), { class: 'bt bt--p' }) });
    },
    demande(debut) {
      const t = h('textarea', { id: 'ch-demande', rows: 4, value: debut, placeholder: 'Par exemple : ajoute ce bijou, voici le lien AliExpress…' });
      const e = bt('envoie', 'Envoyer', async () => {
        const x = t.value.trim(); if (x.length < 4) return dis('Écris ta demande.');
        e.disabled = true;
        const ok = await E.garde('demandes', { quand: new Date().toISOString(), type: 'texte', texte: x.slice(0, 3000), page: AT.page?.id || '', etat: 'à faire' });
        if (!ok) { e.disabled = false; return dis('Ta demande n’est pas partie. Réessaie.'); }
        dis('C’est noté. Claude s’en occupe à son passage suivant.'); P.demandes();
      }, { class: 'bt bt--p' });
      Fiche.ouvre({ titre: 'Ta demande', grande: true, retour: () => P.demandes(), corps: [h('label', { class: 'ch' }, h('span', {}, 'Explique avec tes mots. Tu peux coller un lien.'), t)], pied: e });
    },

    /* ---- menu ---- */
    menu() {
      const n = E.demandes.filter((x) => x.etat === 'à faire').length + E.enRoute().length;
      Fiche.ouvre({ titre: 'Ta boutique', sous: '« Attache », bijoux à deux prénoms', grande: true, corps: [
        ligne({ icone: 'sac', titre: 'Commandes', sous: 'Ce qu’il faut commander, ce que tu gardes', points: E.infos?.aFaire, fin: 'droite', clic: () => P.commandes() }),
        ligne({ icone: 'produit', titre: 'Bijoux et prix', sous: `${B.produits.length} bijoux, ce que tu gagnes sur chacun`, fin: 'droite', clic: () => P.bijoux() }),
        ligne({ icone: 'palette', titre: 'Couleurs', sous: 'Six ensembles prêts, ou les tiennes', fin: 'droite', clic: () => P.couleurs() }),
        ligne({ icone: 'blocs', titre: 'Blocs de la page', sous: 'Cacher ou remettre une partie', fin: 'droite', clic: () => P.blocs() }),
        ligne({ icone: 'temps', titre: 'Historique', sous: 'Revenir sur un changement', fin: 'droite', clic: () => P.historique() }),
        ligne({ icone: 'boite', titre: 'Demandes à Claude', sous: 'Nouveau bijou, photos, pubs…', points: n, fin: 'droite', clic: () => P.demandes() }),
        ligne({ icone: 'cadenas', titre: 'État de la boutique', sous: 'Ouverte ou fermée, avant d’ouvrir', fin: 'droite', clic: () => P.etat() }),
        ligne({ icone: 'dehors', titre: 'Ouvrir mon Shopify', sous: 'Paiements, réglages, suivi des colis', fin: 'dehors', href: ADMIN }),
        h('p', { class: 'vide' }, 'Tout s’enregistre tout seul. Seul ton compte peut modifier.')] });
    },

    /* ---- état ---- */
    etat(grande = true) {
      const i = E.infos, d = i?.quand && quand(i.quand), v = bt('refaire', 'Vérifier maintenant', async () => { v.disabled = true; v.lastChild.textContent = 'Lecture de ton Shopify…'; try { await AT.shopify.actualise(); P.etat(); dis('C’est à jour.'); } catch (x) { dis(x.message); v.disabled = false; v.lastChild.textContent = 'Vérifier maintenant'; } });
      Fiche.ouvre({ titre: !i ? 'État de ta boutique' : i.fermee === false ? 'Ta boutique est ouverte' : 'Ta boutique est fermée au public', sous: d ? `Vérifié ${d.jour.toLowerCase()} à ${d.heure}` : '', grande, corps: [
        note(!i ? 'Touche « Vérifier maintenant » : l’interface lit ton Shopify et te dit où tu en es.' : i.fermee === false ? 'Tout le monde peut la voir et acheter.' : 'Elle est installée sur ton Shopify, protégée par un mot de passe. Personne ne peut acheter pour le moment.'),
        i && ligne({ icone: 'sac', titre: pluriel(i.commandes, 'commande'), sous: i.aFaire ? `${i.aFaire} à envoyer` : 'Ce qu’il faut commander, ce que tu gardes', points: i.aFaire, fin: 'droite', clic: () => P.commandes() }),
        ligne({ icone: 'crayon', titre: E.n() ? pluriel(E.n(), 'changement') + ' à publier' : 'Aucun changement en attente', sous: E.n() ? 'Visibles ici, pas encore sur Shopify' : 'L’aperçu et Shopify sont pareils', fin: E.n() ? 'droite' : null, clic: () => E.n() && P.publier() }),
        i?.fermee !== false && h('div', {}, h('h3', { class: 'jour' }, 'Avant d’ouvrir'), h('ul', { class: 'liste' }, ['Ton numéro SIRET, puis tes mentions légales', 'Shopify Payments vérifié : ton identité et ton compte en banque', `Le forfait Basic (36 € par mois) dans Paramètres, Forfait${i?.forfait && !/basic/i.test(i.forfait) ? ` : Shopify affiche « ${i.forfait} », plus cher` : ''}`, 'Une commande d’essai, à payer avec ton premier bénéfice'].map((t) => h('li', {}, t)))),
        h('div', { class: 'bts', style: 'margin-top:16px' }, v)] });
    },

    /* ---- publier ---- */
    publier() {
      if (!E.proprio) return dis('Seul le compte propriétaire peut publier.');
      if (!E.n()) return P.etat();
      const cles = E.aPublier(), ph = E.enRoute().length;
      const z = h('div', {}, cles.map((c) => { const a = E.enLigne(c), b = E.delta[c]; return h('div', { class: 'evt' }, h('div', {}, h('b', {}, AT.nom(c)), h('p', {}, h('s', {}, montreV(c, a)), ' → ', montreV(c, b))), h('button', { type: 'button', class: 'rnd', 'aria-label': 'Ne pas garder ce changement', onclick: () => { E.pose(c, a); E.note([{ cle: c, avant: b, apres: a }]); E.n() ? P.publier() : Fiche.ferme(); } }, ico('x'))); }));
      const b = bt('sac', 'Publier sur Shopify', () => AT.publie(b), { class: 'bt bt--p' });
      Fiche.ouvre({ titre: pluriel(cles.length, 'changement') + ' à publier', sous: E.infos?.fermee === false ? 'Visibles tout de suite par tes clients' : 'Ta boutique reste fermée au public', grande: true, corps: [z, ph ? h('p', { class: 'note', style: 'margin-top:14px' }, ico('photo'), h('span', {}, ph > 1 ? 'Tes photos à toi suivront : Claude les met sur Shopify dans les 4 heures.' : 'Ta photo à toi suivra : Claude la met sur Shopify dans les 4 heures.')) : null], pied: b });
    },
  });
  const nomVue = (v) => (v.produit ? E.valeur(`p:${v.produit}:titre`) : v.nom);
  AT.nomVue = nomVue;
})();
