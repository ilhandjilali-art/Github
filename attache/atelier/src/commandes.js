/* Commandes : ce que le client a payé, ce qu'il faut commander, ce qui te reste.
   Lues en direct sur Shopify : rien n'est gardé dans cette page et le chat ne les voit pas. */
(() => {
  const E = AT.etat, B = window.BOUTIQUE, P = AT.panneaux, { bt, ligne, note, ADMIN } = P, FAIT = 'commande-fournisseur';

  /* n jours ouvrés après une date : ni samedi, ni dimanche */
  const ouvres = (d, n) => { const x = new Date(d); while (n > 0) { x.setDate(x.getDate() + 1); if (x.getDay() % 6) n--; } return x; };
  const jour = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ');
  const ETATS = {
    pret: ['À commander maintenant', 'À commander'],
    route: ['Argent en route', 'Argent en route'],
    attente: ['Paiement en attente', 'Pas encore payé'],
    commandee: ['Commandées au fournisseur', 'Commandé'],
    expediee: ['Envoyées au client', 'Envoyé'],
    annulee: ['Annulées ou remboursées', 'Annulé'],
  };
  /* Shopify vire l'argent 3 jours ouvrés après le paiement, puis la banque met 1 à 3 jours */
  const suite = (o) => {
    const p = o.payeLe || o.quand;
    o.tot = ouvres(p, 4); o.tard = ouvres(p, 6);
    o.avant = new Date(new Date(o.quand).getTime() + B.attente[1] * 864e5);
    o.etat = o.annulee || /^(REFUNDED|VOIDED|EXPIRED)$/.test(o.paye) ? 'annulee'
      : !/^(PAID|PARTIALLY_REFUNDED)$/.test(o.paye) ? 'attente'
      : o.envoi === 'FULFILLED' ? 'expediee'
      : o.etiquettes.includes(FAIT) ? 'commandee'
      : Date.now() < o.tot.getTime() ? 'route' : 'pret';
    return o;
  };

  /* un achat par annonce du fournisseur : articles, port et douane */
  const achats = (o) => {
    const l = new Map();
    for (const x of o.lignes) {
      const c = E.couts?.produits?.[x.produit];
      if (!l.has(x.produit)) l.set(x.produit, { produit: x.produit, titre: x.titre, c, lignes: [], cout: c ? (c.port + E.couts.taxe) * 100 : null });
      const a = l.get(x.produit), op = c?.options?.[x.variante];
      a.lignes.push({ ...x, op });
      if (a.cout !== null) a.cout += (op?.article ?? c.article) * 100 * x.q;
    }
    return [...l.values()];
  };
  const compte = (o) => {
    const l = achats(o), cout = l.some((a) => a.cout === null) ? null : Math.round(l.reduce((s, a) => s + a.cout, 0));
    const frais = Math.round(o.total - E.net(o.total));
    return { cout, frais, reste: cout === null ? null : o.total - frais - cout };
  };

  /* ---- ce qu'on copie ---- */
  const EN = { 'Prénom 1': 'Name 1', 'Prénom 2': 'Name 2', 'Prénom': 'Name', 'Prénom du haut': 'Top name', 'Prénom du bas': 'Bottom name', 'Prénom de gauche': 'Left name', 'Prénom de droite': 'Right name', 'Texte à graver': 'Text to engrave', 'Ta lettre': 'Letter', 'Mot sur la plaque': 'Text on the plate' };
  const photoSure = (v) => { try { const u = new URL(v); return u.protocol === 'https:' && /(^|\.)shopify(cdn)?\.com$/.test(u.hostname) ? u.href : null; } catch { return null; } };
  const visibles = (x) => x.perso.filter(([n, v]) => v && !n.startsWith('_'));
  const message = (a) => {
    const t = []; let mots = false; const fin = 'It is a gift: please put no invoice, no price and no advertising in the parcel. Thank you!';
    let photo = false;
    for (const x of a.lignes) {
      const s = [], v = Object.fromEntries(visibles(x));
      let p = false;
      if (x.op?.lettres) for (const [n, l, c] of [[1, v['Première lettre'], v['Première couleur']], [2, v['Deuxième lettre'], v['Deuxième couleur']]]) { const o = x.op.lettres[c]; s.push(`  Cord ${n}: ${o ? o[2] : c}, letter ${l}`); }
      else for (const [n, w] of Object.entries(v)) {
        if (n === 'Ta photo') { p = photo = true; continue; }
        const c = x.op?.choix?.[w];
        s.push('  ' + (c ? `Font: "${c.nom}"` : `${EN[n] || n}: ${w}`));
      }
      if (s.length) mots = true;
      if (s.length || p) t.push(`- ${x.op?.en || x.op?.nom || x.variante_t}, quantity ${x.q}`, ...s);
    }
    if (!t.length) return 'Hello! ' + fin;
    return [mots ? 'Hello! Here is what to engrave. Please copy it exactly, with the same letters and the same accents:' : 'Hello! Here is my order:', ...t, ...(photo ? ['I am sending you the photo in this chat. Please use this one.'] : []), ...(mots ? ['If a letter or an accent is not possible, please tell me before making it.'] : []), fin].join('\n');
  };
  /* une adresse par option à commander : le bon coloris s'ouvre déjà choisi quand AliExpress le permet */
  const plus = (base, l) => String(BigInt(base) + BigInt(Math.max(0, String(l || 'A').toUpperCase().charCodeAt(0) - 65)));
  const liens = (x) => {
    const m = new Map();
    for (const y of x.lignes) {
      const o = y.op || {}, v = Object.fromEntries(visibles(y)), ch = Object.entries(o.choix || {}).find(([n]) => Object.values(v).includes(n));
      if (o.lettres) for (const n of ['Première', 'Deuxième']) { const c = o.lettres[v[n + ' couleur']]; if (c) m.set(plus(c[1], v[n + ' lettre']), `${n.toLowerCase()} lettre`); }
      else if (o.lettre) m.set(plus(o.lettre, v['Ta lettre']), `lettre ${v['Ta lettre'] || ''}`);
      else m.set(ch ? ch[1].sku : o.sku || '', (y.variante_t || y.titre).toLowerCase());
    }
    return [...m].map(([s, n]) => [n, s]);
  };
  const copie = async (texte, dit) => {
    let ok = false;
    try { await navigator.clipboard.writeText(texte); ok = true; } catch {
      const t = h('textarea', { value: texte, readonly: true, style: 'position:fixed;top:0;left:0;opacity:0' });
      $('#fiche').append(t); t.select(); t.setSelectionRange(0, texte.length);
      try { ok = document.execCommand('copy'); } catch {}
      t.remove();
    }
    dis(ok ? dit : 'La copie ne marche pas ici. Appuie longtemps sur le texte pour le copier.');
  };

  /* ---- exemple, tant qu'il n'y a pas de commande ---- */
  const exemple = () => {
    const p = E.principal, prix = E.produit(p.id).prix, v = Object.keys(E.couts?.produits?.[p.id]?.options || {}), t = p.variantes;
    const quand = ouvres(new Date(Date.now() - 9 * 864e5), 1).toISOString(), perso = [['Prénom 1', 'LÉA'], ['Prénom 2', 'HUGO']];
    return suite({ exemple: true, nom: 'Exemple', quand, payeLe: quand, annulee: false, paye: 'PAID', envoi: 'UNFULFILLED', etiquettes: [], total: prix * 2 - p.remise,
      adresse: { name: 'Léa Martin', address1: '12 rue des Lilas', address2: 'Bâtiment B', zip: '69003', city: 'Lyon', country: 'France', phone: '06 00 00 00 00' },
      lignes: [0, 1].map((i) => ({ produit: p.id, variante: v[i], variante_t: t[i].t, titre: E.produit(p.id).titre, q: 1, perso })) });
  };
  const etapes = () => h('ol', { class: 'pas' }, [
    ['Le client paie sur ta boutique.', 'Il ne voit jamais AliExpress.'],
    ['L’argent arrive sur ton compte.', 'En général 4 à 8 jours après.'],
    ['Tu commandes ici, avec son argent.', 'L’adresse et le message au vendeur sont prêts à copier.'],
    ['Tu gardes le reste.', 'Mets-le de côté jusqu’à 14 jours après la livraison, au cas où il faut rembourser.'],
  ].map(([a, b]) => h('li', {}, h('b', {}, a), h('small', {}, b))));

  const photoDe = (id) => { const p = B.produits.find((x) => x.id === id); return p ? `photos/${p.photo}.webp` : null; };
  const resume = (o) => { const n = o.lignes.reduce((s, x) => s + x.q, 0), t = o.lignes[0]?.titre || 'Commande'; return n > 1 ? `${t} et ${n - 1} autre${n > 2 ? 's' : ''}` : t; };
  const rangee = (o) => {
    const c = compte(o), g = c.reste === null || o.etat === 'annulee' ? '' : ` · pour toi ≈ ${euro(c.reste)}`;
    const d = o.etat === 'route' ? `Argent attendu vers le ${jour(o.tot)}` : o.etat === 'pret' && !o.exemple && Date.now() > o.avant ? 'En retard, commande vite' : resume(o);
    return ligne({ img: photoDe(o.lignes[0]?.produit), icone: 'sac', titre: o.exemple ? 'Voir un exemple de commande' : `${o.nom} · ${o.adresse?.name || 'client'}`, sous: [d, h('br'), euro(o.total) + g], fin: 'droite', clic: () => P.commande(o) });
  };

  Object.assign(P, {
    async commandes(relire) {
      const z = h('div', {}, h('p', { class: 'vide' }, 'Lecture de ton Shopify…'));
      const frais = !relire && E.commandes && Date.now() - E.commandesLe < 9e4;
      Fiche.ouvre({ titre: 'Commandes', sous: 'En direct de ton Shopify', grande: true, retour: () => P.menu(), corps: z });
      const montre = () => {
        const l = E.commandes, g = Object.keys(ETATS).map((k) => [k, l.filter((o) => o.etat === k)]).filter(([, x]) => x.length);
        z.replaceChildren(...(l.length ? [
          g.map(([k, x]) => [h('h3', { class: 'jour' }, `${ETATS[k][0]} (${x.length})`), x.map(rangee)]),
          h('h3', { class: 'jour' }, 'Comment ça marche'), etapes(),
        ] : [note(`Aucune commande pour le moment${E.infos?.fermee === false ? '' : ' : ta boutique est encore fermée au public'}. Voilà comment ça se passera.`), etapes(), h('div', { style: 'margin-top:14px' }, rangee(exemple()))]).flat(9),
        h('div', { class: 'bts', style: 'margin-top:16px' }, bt('refaire', 'Relire', () => P.commandes(true)), h('a', { class: 'bt', href: ADMIN + '/orders', target: '_blank', rel: 'noopener' }, ico('dehors'), 'Dans Shopify')));
      };
      if (frais) return montre();
      try { E.commandes = (await AT.shopify.commandes()).map(suite); E.commandesLe = Date.now(); if (z.isConnected) montre(); }
      catch (x) { z.replaceChildren(note(x.message, true), h('div', { class: 'bts' }, bt('refaire', 'Réessayer', () => P.commandes(true))), etapes()); }
    },

    commande(o) {
      const c = compte(o), l = achats(o), a = o.adresse || {}, k = o.etat, agir = k === 'pret' || k === 'route';
      const r = (nom, v, cl) => h('div', { class: cl }, h('span', {}, nom), h('b', {}, v));
      const dit = {
        pret: o.exemple ? 'Ceci est un exemple, pas une vraie commande.' : `L’argent du client devrait être sur ton compte. Vérifie-le, puis commande${Date.now() < o.avant ? ` avant le ${jour(o.avant)} pour tenir le délai annoncé` : ' dès maintenant : le délai annoncé au client est serré'}.`,
        route: `L’argent arrive sur ton compte entre le ${jour(o.tot)} et le ${jour(o.tard)}. Attends-le, puis commande avec. Si tu as déjà de quoi payer, tu peux commander plus tôt.`,
        attente: 'Le client n’a pas encore payé. Ne commande rien.',
        commandee: 'Quand AliExpress te donne le numéro de suivi, ajoute-le dans Shopify : le client le reçoit par e-mail.',
        expediee: 'Le colis est parti. Garde ta part de côté jusqu’à 14 jours après la livraison.',
        annulee: 'Rien à commander. Si tu avais déjà commandé, demande l’annulation au vendeur.',
      }[k];
      const champs = [['Nom', a.name], ['Adresse', a.address1], ['Complément', a.address2], ['Code postal', a.zip], ['Ville', a.city], ['Téléphone', a.phone]].filter(([, v]) => v);
      const adresse = [a.name, a.address1, a.address2, [a.zip, a.city].filter(Boolean).join(' '), a.country, a.phone].filter(Boolean).join('\n');
      let pas = 0;
      const titre = (t) => h('h3', { class: 'etape' }, agir && h('i', {}, String(++pas)), t);
      const achat = (x) => h('div', { class: 'achat' }, x.lignes.map((y) => {
        const v = visibles(y);
        return h('div', { class: 'art' }, h('img', { src: photoDe(x.produit) || 'photos/favicon.webp', alt: '' }), h('div', {},
          h('b', {}, `${y.q > 1 ? y.q + ' × ' : ''}${y.titre}${y.variante_t && y.variante_t !== 'Default Title' ? ', ' + y.variante_t.toLowerCase() : ''}`),
          y.op?.nom && !y.op.lettres && h('small', {}, 'Chez le fournisseur, choisis : ', h('em', {}, y.op.nom.replaceAll(' | ', ' + '))),
          v.map(([n, w]) => { const p = n === 'Ta photo' && photoSure(w), ch = y.op?.choix?.[w] || (y.op?.lettres && y.op.lettres[w]); return h('p', {}, n + ' : ', p ? h('a', { href: p, target: '_blank', rel: 'noopener' }, 'ouvrir la photo') : h('strong', {}, w), ch ? ` (chez lui : ${ch.nom || ch[0]})` : ''); })));
      }), x.c?.lien?.startsWith('https://') ? liens(x).map(([n, s], i, t) => h('a', { class: 'bt bt--l', href: x.c.lien + (s ? '?sku_id=' + s : ''), target: '_blank', rel: 'noopener' }, ico('dehors'), t.length > 1 ? 'Ouvrir sur AliExpress : ' + n : 'Ouvrir sur AliExpress')) : note('Je n’ai pas le lien du fournisseur pour ce bijou. Demande-le à Claude.', true));

      const marque = bt('check', 'C’est commandé', async () => {
        if (o.exemple) return dis('C’est un exemple. Sur une vraie commande, ce bouton la note comme commandée.');
        marque.disabled = true; marque.lastChild.textContent = 'Je le note…';
        try {
          await AT.shopify.etiquette(o.id, FAIT, true);
          o.etiquettes = [...o.etiquettes, FAIT]; suite(o); P.commande(o);
          dis('Noté sur ton Shopify.', 'Annuler', async () => { try { await AT.shopify.etiquette(o.id, FAIT, false); o.etiquettes = o.etiquettes.filter((e) => e !== FAIT); suite(o); P.commande(o); } catch (x) { dis(x.message); } });
        } catch (x) { dis(x.message); marque.disabled = false; marque.lastChild.textContent = 'C’est commandé'; }
      }, { class: 'bt bt--p' });
      const ouvrir = h('a', { class: 'bt' + (agir ? '' : ' bt--p'), href: `${ADMIN}/orders/${o.id || ''}`, target: '_blank', rel: 'noopener' }, ico(k === 'commandee' ? 'camion' : 'dehors'), k === 'commandee' ? 'Ajouter le numéro de suivi' : 'Dans Shopify');

      Fiche.ouvre({ titre: o.exemple ? 'Exemple de commande' : 'Commande ' + o.nom, sous: `${ETATS[k][1]} · reçue le ${jour(o.quand)}`, grande: true, retour: () => P.commandes(), corps: [
        note(dit, k === 'annulee' || (k === 'pret' && !o.exemple && Date.now() > o.avant)),
        k !== 'annulee' && h('div', { class: 'compte' }, r('Le client a payé', euro(o.total)), r('AliExpress, port et douane compris', c.cout === null ? '?' : '≈ ' + euro(c.cout)), r('Carte et cotisations', '≈ ' + euro(c.frais)), r('Pour toi', c.reste === null ? '?' : '≈ ' + euro(c.reste), 'est-toi')),
        k !== 'annulee' && [
          titre(agir ? 'Ouvre le bijou chez le fournisseur' : 'Ce que le client a choisi'), l.map(achat),
          titre(agir ? 'Mets l’adresse du client' : 'Son adresse'),
          champs.length ? h('div', { class: 'adr' }, champs.map(([n, v]) => h('button', { type: 'button', 'aria-label': `Copier ${n.toLowerCase()} : ${v}`, onclick: () => copie(v, `${n} : copié`) }, h('small', {}, n), h('span', {}, v), ico('copie')))) : note('Pas d’adresse sur cette commande.', true),
          champs.length && !a.phone && note('Pas de téléphone donné : mets le tien sur AliExpress, le livreur en a besoin.'),
          champs.length ? h('div', { class: 'bts' }, bt('copie', 'Copier toute l’adresse', () => copie(adresse, 'Adresse copiée'))) : null,
          agir && [titre('Écris au vendeur'), l.map((x) => h('div', { class: 'vendeur' }, l.length > 1 && h('small', {}, x.titre), h('pre', {}, message(x)), bt('copie', 'Copier le message', () => copie(message(x), 'Message copié')))),
            titre('Paie AliExpress, puis note-le ici'), h('p', { class: 'aide' }, 'Paie avec l’argent de cette commande, puis touche « C’est commandé » : comme ça, tu ne la commandes pas deux fois.')],
        ]], pied: agir ? [marque, !o.exemple && ouvrir] : o.exemple ? null : ouvrir });
    },
  });
})();
