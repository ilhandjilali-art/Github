/* État : ce qui est sur Shopify + tes changements pas encore publiés. Tout est enregistré au fur et à mesure. */
(() => {
  const B = window.BOUTIQUE;
  const enTexte = (html) => { const d = new DOMParser().parseFromString(html || '', 'text/html'); const p = [...d.querySelectorAll('p')]; return (p.length ? p.map((x) => x.textContent.trim()).join('\n\n') : d.body.textContent.trim()); };
  const base = Object.fromEntries(B.produits.map((p) => [p.id, { titre: p.titre, prix: p.prix, promesse: p.promesse, description: enTexte(p.description), points: p.points, matiere: p.matiere, visible: true }]));
  const pareil = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const E = (AT.etat = {
    delta: {}, live: { contenu: {}, produits: {} }, defauts: {}, db: null, pret: false, proprio: true, mode: 'attente',
    pile: [], suite: [], couts: null, demandes: [], mesPhotos: [], connu: false, enTexte, base,
    principal: B.produits.find((p) => p.principal),

    /* clés : c:<texte ou photo>  s:<bloc caché>  k:<couleur>  p:<produit>:<champ> */
    enLigne(cle) {
      const [g, a, b] = cle.split(':'), c = this.live.contenu;
      if (g === 'c') return c[a] ?? null;
      if (g === 's') return (c.cacher || []).includes(a);
      if (g === 'k') return c['couleur_' + a] ?? B.couleurs[a];
      return this.live.produits[a]?.[b] ?? base[a][b];
    },
    valeur(cle) { return cle in this.delta ? this.delta[cle] : this.enLigne(cle); },
    texte(cle, defaut) { return this.valeur('c:' + cle) ?? defaut ?? this.defauts[cle] ?? B.champs[cle]?.v ?? ''; },
    produit(id) { return Object.fromEntries(Object.keys(base[id]).map((k) => [k, this.valeur(`p:${id}:${k}`)])); },
    perso: (v) => String(v).startsWith('blob:'),
    enRoute() { return Object.keys(this.delta).filter((c) => this.perso(this.delta[c])); },
    aPublier() { return Object.keys(this.delta).filter((c) => !this.perso(this.delta[c])); },
    n() { return this.aPublier().length; },

    pose(cle, v, quiet) {
      if (!this.proprio) return;
      if (this.connu && pareil(v, this.enLigne(cle))) delete this.delta[cle]; else this.delta[cle] = v;
      this.touche[cle] = true;
      this.sauve();
      if (!quiet) this.change();
    },
    /* un changement terminé : historique + annuler */
    note(l) {
      l = l.filter((x) => !pareil(x.avant, x.apres));
      if (!l.length) return;
      this.pile.push(l); this.suite = [];
      const t = new Date().toISOString();
      for (const x of l) this.garde('historique', { quand: t, cle: x.cle, quoi: AT.nom(x.cle), avant: x.avant ?? null, apres: x.apres ?? null, page: AT.page?.id || '', par: x.par || 'toi' });
      this.change();
    },
    annule() { const l = this.pile.pop(); if (!l) return; l.forEach((x) => this.pose(x.cle, x.avant, true)); this.suite.push(l); this.change(); dis('Annulé'); },
    refait() { const l = this.suite.pop(); if (!l) return; l.forEach((x) => this.pose(x.cle, x.apres, true)); this.pile.push(l); this.change(); dis('Refait'); },
    ecoute: [], change() { this.ecoute.forEach((f) => f()); },

    /* ---- enregistrement ---- */
    touche: {}, file: Promise.resolve(), minuteur: 0, sale: false,
    sauve() {
      this.sale = true;
      this.copie();
      AT.indic?.('attente');
      clearTimeout(this.minuteur);
      this.minuteur = setTimeout(() => this.ecrit(), 600);
    },
    /* copie sur l'appareil : rien ne se perd si la page se ferme avant la fin de l'enregistrement */
    copie() { try { localStorage.setItem('attache-brouillon', JSON.stringify({ d: this.delta, t: this.touche })); } catch {} },
    ecrit() {
      if (!this.db || !this.frais) return; // la première lecture doit être arrivée avant d'écrire
      this.file = this.file.then(async () => {
        if (!this.sale) return;
        this.sale = false;
        const modifs = Object.entries(this.delta).map(([c, v]) => ({ c, v }));
        try { await this.db.doc('boutique/brouillon').set({ modifs, maj: new Date().toISOString() }); if (!this.sale) { this.touche = {}; this.copie(); AT.indic?.('fait'); } }
        catch (x) { this.sale = true; AT.indic?.('rate'); clearTimeout(this.minuteur); this.minuteur = setTimeout(() => this.ecrit(), 8000); }
      });
      return this.file;
    },
    async garde(coll, doc) { const l = await this.dbPret; if (l) return l.collection(coll).add(doc).catch(() => null); },
    async ouvre() {
      try {
        const l = JSON.parse(localStorage.getItem('attache-brouillon') || 'null'), bon = (o) => Object.fromEntries(Object.entries(o || {}).filter(([c]) => AT.connue(c)));
        if (l?.d) { this.delta = bon(l.d); this.touche = bon(l.t); this.sale = Object.keys(this.touche).length > 0; }
      } catch {}
      const claude = window.claude;
      if (!claude?.use) { this.mode = 'local'; this.pret = this.connu = true; this.dbResout(null); return this.change(); }
      claude.use('user').then(async (u) => { if (u && !((await u.isOwner()) ?? false)) { this.proprio = false; this.delta = {}; document.body.classList.add('lecture'); this.change(); } }).catch(() => {});
      const db = await claude.use('db').catch(() => null);
      this.db = db; this.dbResout(db); this.pret = true;
      if (!db) { this.mode = 'local'; this.connu = true; return this.change(); }
      this.mode = 'db';
      db.doc('boutique/publie').onSnapshot((s) => {
        if (!s.exists && s.metadata?.fromCache) return;
        const d = s.exists ? s.data() : {};
        if (this.relu && !(d.maj > (this.infos?.quand || ''))) return; // Shopify vient d'être lu, c'est plus frais
        this.live = { contenu: d.contenu || {}, produits: d.produits || {} };
        this.infos = d.infos || this.infos || null; this.connu = true;
        this.range(); this.change();
      }, () => { this.connu = true; });
      db.doc('boutique/brouillon').onSnapshot((s) => {
        if (!s.exists && s.metadata?.fromCache) return;
        const loin = Object.fromEntries((s.exists ? s.data().modifs || [] : []).map((m) => [m.c, m.v]).filter(([c]) => AT.connue(c)));
        if (this.sale || Object.keys(this.touche).length) {
          for (const c in loin) if (!(c in this.touche)) this.delta[c] = loin[c];
        } else this.delta = loin;
        const premier = !this.frais && !s.metadata?.fromCache;
        if (premier) this.frais = true;
        this.range(); this.change();
        if (premier && this.sale) this.ecrit();
      }, () => { this.mode = 'local'; this.change(); });
      db.collection('demandes').orderBy('quand', 'desc').limit(60).onSnapshot((q) => { this.demandes = q.docs.map((d) => ({ id: d.id, ...d.data() })); this.change(); }, () => {});
      /* photos de la personne déjà posées sur Shopify : { f: nom du fichier, id: copie gardée ici } */
      db.doc('boutique/photos').onSnapshot((s) => { if (s.exists) { this.mesPhotos = s.data().liste || []; this.change(); } }, () => {});
      db.doc('prive/couts').get().then((s) => { if (s.exists) { this.couts = s.data(); this.change(); } }).catch(() => {});
    },
    /* enlève du brouillon ce qui est déjà en ligne */
    range() { if (this.connu) for (const c in this.delta) if (pareil(this.delta[c], this.enLigne(c))) delete this.delta[c]; },
    /* ce que le client paie : sous le seuil, il ajoute la livraison */
    encaisse(prix) { return prix + (prix < B.port.offert ? B.port.prix : 0); },
    /* ce qu'il en reste après la carte (1,5 % + 0,25 €) et les cotisations (12,4 %) */
    net(total) { return total * 0.861 - 25; },
    gain(id, prix) { const c = this.couts?.produits?.[id]; return c ? Math.round(this.net(this.encaisse(prix)) - c.cout * 100) : null; },
    gainDuo(prix) { return this.couts?.duo ? Math.round(this.net(this.encaisse(prix * 2 - this.principal.remise)) - this.couts.duo * 100) : null; },
    /* stock du fournisseur, par coloris : [[nom, quantité ou null], …] */
    stock(id) { return this.infos?.stock?.[id] || []; },
  });
  E.dbPret = new Promise((r) => (E.dbResout = r));
  addEventListener('visibilitychange', () => { if (document.hidden && E.sale) { clearTimeout(E.minuteur); E.ecrit(); } });

  /* ---- noms et vérifications ---- */
  const coul = { fond: 'Fond de page', beige: 'Blocs clairs', vert: 'Bandeau et pied de page', bouton: 'Boutons', accent: 'Petits titres' };
  const champ = { titre: 'nom', prix: 'prix', promesse: 'phrase courte', description: 'description', points: 'points forts', matiere: 'matière et entretien', visible: 'visible dans la boutique' };
  AT.coul = coul;
  AT.nom = (cle) => {
    const [g, a, b] = cle.split(':');
    if (g === 'c') return `${B.blocs[B.champs[a].b].nom} : ${B.champs[a].l}`;
    if (g === 's') return `Bloc « ${B.blocs[a].nom} »`;
    if (g === 'k') return `Couleur : ${coul[a].toLowerCase()}`;
    return `${B.produits.find((p) => p.id === a).titre} : ${champ[b]}`;
  };
  AT.connue = (cle) => { const [g, a, b] = String(cle).split(':'); return g === 'c' ? a in B.champs : g === 's' ? a in B.blocs : g === 'k' ? a in B.couleurs : g === 'p' && a in base && b in base[a]; };
  /* valeur lisible par une personne */
  const jetons = () => { const p = E.produit(E.principal.id).prix, r = E.principal.remise; return { '{prix}': euro(p), '{barre}': euro(p * 2), '{duo}': euro(p * 2 - r), '{eco}': euro(r) }; };
  AT.clair = (t) => Object.entries(jetons()).reduce((s, [j, v]) => s.replaceAll(j, v), String(t ?? ''));
  /* remet les prix automatiques là où le texte d'origine en avait */
  AT.code = (t, origine) => Object.entries(jetons()).reduce((s, [j, v]) => (String(origine).includes(j) ? s.replaceAll(v, j).replaceAll(v.replace('\u00a0', ' '), j) : s), typo(t));
  const parUrl = Object.fromEntries(B.photos.map((p) => [p.u.split('/').pop(), p]));
  AT.photo = (v) => {
    if (!v) return null;
    if (E.perso(v)) return { perso: true, src: '/_blob/' + v.slice(5), a: 'Ta photo' };
    const f = String(v).split('?')[0].split('/').pop(), p = B.photos.find((x) => x.n === v) || parUrl[f], m = E.mesPhotos.find((x) => x.f === f);
    return p ? { ...p, src: 'photos/' + p.n + '.webp' } : m ? { perso: true, src: '/_blob/' + m.id, a: 'Ta photo' } : null;
  };
  AT.ditValeur = (cle, v) => {
    const [g, a, b] = cle.split(':');
    if (g === 's') return v ? 'caché' : 'visible';
    if (g === 'p' && b === 'prix') return euro(v);
    if (g === 'p' && b === 'visible') return v ? 'visible' : 'caché';
    if (Array.isArray(v)) return v.join(', ');
    if (g === 'c' && v === null) v = B.champs[a].v;
    return AT.clair(v).replace(/\*/g, '');
  };
})();
