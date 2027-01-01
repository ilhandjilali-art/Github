/* Lien avec Shopify : lire ce qui est en ligne, publier tes changements, vérifier */
(() => {
  const E = AT.etat, B = window.BOUTIQUE;
  const LIT = `query Boutique { shop { id plan { publicDisplayName } metafield(namespace: "attache", key: "contenu") { value compareDigest } } onlineStore { passwordProtection { enabled } } ordersCount { count } aFaire: ordersCount(query: "financial_status:paid AND fulfillment_status:unfulfilled AND -tag:'commande-fournisseur'") { count } themes(first: 10, roles: [MAIN]) { nodes { name } } products(first: 60, query: "tag:attache") { nodes { id title status descriptionHtml metafield(namespace: "attache", key: "fiche") { value compareDigest } variants(first: 60) { nodes { id title price inventoryQuantity inventoryPolicy } } } } }`;
  const COMMANDES = `query Commandes { shop { id } orders(first: 50, sortKey: CREATED_AT, reverse: true) { nodes { id name createdAt cancelledAt tags displayFinancialStatus displayFulfillmentStatus currentTotalPriceSet { shopMoney { amount } } shippingAddress { name address1 address2 zip city country phone } lineItems(first: 20) { nodes { title variantTitle quantity customAttributes { key value } product { id } variant { id } } } transactions(first: 10) { kind status processedAt } } } }`;
  /* les sortes d'écriture : appel, types des variables, champs d'erreur à lire */
  const FORMES = {
    champs: ['metafieldsSet(metafields: $A)', { A: '[MetafieldsSetInput!]!' }, 'field message code'],
    prix: ['productVariantsBulkUpdate(productId: $A, variants: $B)', { A: 'ID!', B: '[ProductVariantsBulkInput!]!' }, 'field message'],
    fiche: ['productUpdate(product: $A)', { A: 'ProductUpdateInput!' }, 'field message'],
    etiquette: ['tagsAdd(id: $A, tags: $B)', { A: 'ID!', B: '[String!]!' }, 'field message'],
    retire: ['tagsRemove(id: $A, tags: $B)', { A: 'ID!', B: '[String!]!' }, 'field message'],
  };

  const pasIci = 'La connexion à Shopify n’est pas disponible ici.';
  const messages = {
    needs_reauth: 'Shopify est déconnecté de Claude. Reconnecte-le dans les réglages de Claude, rubrique Connecteurs, puis réessaie.',
    server_not_connected: 'Shopify n’est pas connecté à ton compte Claude. Ajoute-le dans les réglages, rubrique Connecteurs.',
    server_not_found: 'Shopify n’est pas connecté à ton compte Claude. Ajoute-le dans les réglages, rubrique Connecteurs.',
    selection_required: 'Choisis d’abord quelle connexion Shopify utiliser dans les réglages de Claude.',
    consent_required: 'Il faut autoriser cette page à utiliser Shopify. Réessaie et accepte.',
    not_in_manifest: 'Cette page n’a pas ton accord pour utiliser Shopify. Ferme-la, rouvre-la, réessaie et accepte.',
    not_granted: 'Tu n’as pas autorisé cette page à utiliser Shopify.',
    approval_required: 'Shopify attend ton accord. Réessaie et accepte.',
    blocked_by_policy: 'Ce changement n’est pas permis depuis cette page.',
    rate_limited: 'Shopify est très demandé. Attends une minute, puis réessaie.',
    server_unavailable: 'Shopify ne répond pas en ce moment.',
    upstream_error: 'Shopify ne répond pas en ce moment.',
    cancelled: 'L’envoi a été annulé.',
    response_too_large: 'La réponse de Shopify est trop longue pour cette page.',
    capability_disabled: pasIci, capability_removed: pasIci, held_export: pasIci, absent: pasIci,
  };
  const erreur = (x) => Object.assign(new Error(messages[x?.code] || x?.message || 'Shopify n’a pas accepté.'), { code: x?.code, retryable: x?.retryable, retryAfterMs: x?.retryAfterMs });
  const essaie = (t) => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) return null; try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; } };
  const lit = (r) => {
    for (const o of [r?.payload, r?.structuredContent, ...(r?.content || []).filter((c) => c.type === 'text').map((c) => essaie(c.text))]) {
      const d = typeof o === 'string' ? essaie(o) : o;
      if (d?.data) return d.data;
      if (d?.errors?.length) throw erreur({ message: d.errors[0].message });
      if (d?.shop || d?.x0) return d;
    }
    throw Object.assign(erreur({ message: 'Réponse de Shopify illisible.' }), { illisible: true });
  };
  /* première phrase utile d'un refus (« - Le prix doit… (variants → 0) ») */
  const phrase = (t) => {
    const l = String(t || '').split('\n').map((x) => x.trim());
    const u = l.find((x) => x.startsWith('- ')) || l.find((x) => x && !'<{'.includes(x[0])) || '';
    return u.replace(/^- /, '').replace(/ \([^()]*\)$/, '').slice(0, 240) || 'Shopify n’a pas accepté.';
  };
  let mcp;
  const appelle = async (outil, query, variables) => {
    mcp ??= (await window.claude?.use?.('mcp').catch(() => null)) || null;
    if (!mcp) { mcp = undefined; throw erreur({ code: 'absent' }); }
    const va = () => mcp.callTool('Shopify', outil, { query, ...(variables ? { variables } : {}) });
    try { return lit(await va()); }
    catch (x) {
      if (x?.code === 'tool_error') { // Shopify a répondu en refusant une partie : sa réponse complète est jointe
        if (x.result) try { return lit(x.result); } catch (y) { if (!y.illisible) throw y; }
        throw erreur({ code: 'tool_error', message: phrase(x.message) });
      }
      if (outil === 'graphql_query' && x?.retryable) { await attends(Math.min(x.retryAfterMs || 1500, 5000)); return lit(await va().catch((y) => { throw erreur(y); })); }
      throw x instanceof Error && !x.code ? x : erreur(x);
    }
  };
  const json = (t) => { try { return JSON.parse(t || '{}') || {}; } catch { return {}; } };

  const lis = async () => {
    const d = await appelle('graphql_query', LIT), produits = {}, brut = {}, stock = {};
    for (const p of d.products.nodes) {
      const id = p.id.split('/').pop(), f = json(p.metafield?.value);
      if (!E.base[id]) continue;
      stock[id] = p.variants.nodes.map((v) => [v.title === 'Default Title' ? '' : v.title || '', v.inventoryPolicy === 'DENY' ? v.inventoryQuantity : null]);
      brut[id] = { fiche: f, digest: p.metafield?.compareDigest ?? null, variantes: p.variants.nodes };
      produits[id] = { titre: p.title, prix: Math.round(+p.variants.nodes[0].price * 100), promesse: f.promesse || '', description: E.enTexte(p.descriptionHtml), points: f.points || [], matiere: f.matiere || '', visible: p.status === 'ACTIVE' };
    }
    return {
      live: { contenu: json(d.shop.metafield?.value), produits }, brut, boutique: d.shop.id, digest: d.shop.metafield?.compareDigest ?? null,
      infos: { fermee: d.onlineStore?.passwordProtection?.enabled !== false, commandes: d.ordersCount?.count ?? 0, aFaire: d.aFaire?.count ?? 0, forfait: d.shop.plan?.publicDisplayName || '', stock, theme: d.themes?.nodes?.[0]?.name || '', quand: new Date().toISOString() },
    };
  };
  const adopte = (x) => { E.live = x.live; E.infos = x.infos; E.relu = E.connu = true; E.range(); E.change(); try { localStorage.setItem('attache-shopify', '1'); } catch {} };

  const enHtml = (t) => String(t).split(/\n{2,}/).filter((x) => x.trim()).map((x) => '<p>' + x.trim().replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/\n/g, '<br>') + '</p>').join('');

  /* tout part en une seule demande, donc un seul accord à donner ; chaque partie garde son résultat (null = accepté) */
  const envoie = async (parts) => {
    const res = [];
    for (let k = 0; k < parts.length; k += 25) {
      const lot = parts.slice(k, k + 25), types = [], corps = [], vars = {};
      lot.forEach((p, i) => {
        const [appel, args, lu] = FORMES[p.genre], v = p.v();
        for (const l in args) { types.push('$' + l + i + ': ' + args[l]); vars[l + i] = v[l]; }
        corps.push('x' + i + ': ' + appel.replace(/\$[AB]/g, (t) => t + i) + ' { userErrors { ' + lu + ' } }');
      });
      const r = await appelle('graphql_mutation', 'mutation Publier(' + types.join(', ') + ') { ' + corps.join(' ') + ' }', vars);
      lot.forEach((p, i) => { const y = r['x' + i]; res.push(y ? y.userErrors?.[0] || null : { message: 'Shopify n’a pas confirmé ce changement.' }); });
    }
    return res;
  };

  AT.shopify = {
    async actualise() { const x = await lis(); adopte(x); return x; },
    /* les 50 dernières commandes, telles quelles : elles restent dans la mémoire de la page, jamais enregistrées */
    async commandes() {
      const d = await appelle('graphql_query', COMMANDES), court = (g) => (g ? g.split('/').pop() : '');
      try { localStorage.setItem('attache-shopify', '1'); } catch {}
      return d.orders.nodes.map((o) => ({
        id: court(o.id), nom: o.name, quand: o.createdAt, annulee: !!o.cancelledAt, paye: o.displayFinancialStatus, envoi: o.displayFulfillmentStatus, etiquettes: o.tags || [],
        payeLe: (o.transactions || []).filter((t) => t.status === 'SUCCESS' && /^(SALE|CAPTURE)$/.test(t.kind)).map((t) => t.processedAt).sort().pop() || null,
        total: Math.round(+o.currentTotalPriceSet.shopMoney.amount * 100), adresse: o.shippingAddress,
        lignes: o.lineItems.nodes.map((l) => ({ produit: court(l.product?.id), variante: court(l.variant?.id), variante_t: l.variantTitle || '', titre: l.title, q: l.quantity, perso: (l.customAttributes || []).map((a) => [a.key, a.value]) })),
      }));
    },
    async etiquette(id, nom, met) {
      const [r] = await envoie([{ genre: met ? 'etiquette' : 'retire', v: () => ({ A: 'gid://shopify/Order/' + id, B: [nom] }) }]);
      if (r) throw erreur({ message: r.message });
    },
    dejaOk() { try { return localStorage.getItem('attache-shopify') === '1'; } catch { return false; } },

    /* envoie le brouillon, relit, et ne garde en attente que ce qui n'est pas passé */
    async publie(suit = () => {}) {
      suit('Lecture de ta boutique…');
      let x = await lis();
      E.live = x.live; E.connu = true; E.range();
      const d = { ...E.delta }, photos = E.enRoute(), aFaire = Object.keys(d).filter((c) => !photos.includes(c)), fautes = [];
      const compose = (c0) => {
        const c = { ...c0 }, cacher = new Set(c.cacher || []);
        for (const k of aFaire) {
          const [g, a] = k.split(':');
          if (g === 'c') { if (d[k] === null || d[k] === '') delete c[a]; else c[a] = d[k]; }
          if (g === 's') d[k] ? cacher.add(a) : cacher.delete(a);
          if (g === 'k') { if (d[k] === B.couleurs[a]) delete c['couleur_' + a]; else c['couleur_' + a] = d[k]; }
        }
        if (cacher.size) c.cacher = [...cacher]; else delete c.cacher;
        return c;
      };
      const champ = (ownerId, key, v, compareDigest) => ({ A: [{ ownerId, namespace: 'attache', key, type: 'json', value: JSON.stringify(v), compareDigest }] });
      const parProduit = {};
      for (const c of aFaire) { const [g, id, k] = c.split(':'); if (g === 'p') (parProduit[id] ??= {})[k] = d[c]; }

      /* chaque partie se recompose à partir de ce qui est en ligne au moment de l'envoi */
      const parts = [];
      if (aFaire.some((c) => /^[csk]:/.test(c))) parts.push({ genre: 'champs', v: () => champ(x.boutique, 'contenu', compose(x.live.contenu), x.digest) });
      for (const [id, m] of Object.entries(parProduit)) {
        const gid = 'gid://shopify/Product/' + id, nom = B.produits.find((p) => p.id === id).titre;
        if (!x.brut[id]) { fautes.push(new Error(`« ${nom} » est introuvable sur Shopify.`)); continue; }
        if ('prix' in m) parts.push({ nom, genre: 'prix', v: () => ({ A: gid, B: x.brut[id].variantes.map((v) => ({ id: v.id, price: (m.prix / 100).toFixed(2) })) }) });
        const p = { id: gid };
        if ('titre' in m) p.title = m.titre;
        if ('description' in m) p.descriptionHtml = enHtml(m.description);
        if ('visible' in m) p.status = m.visible ? 'ACTIVE' : 'DRAFT';
        if (Object.keys(p).length > 1) parts.push({ nom, genre: 'fiche', v: () => ({ A: p }) });
        const f = Object.fromEntries(['promesse', 'points', 'matiere'].filter((k) => k in m).map((k) => [k, m[k]]));
        if (Object.keys(f).length) parts.push({ nom, genre: 'champs', v: () => champ(gid, 'fiche', { ...x.brut[id].fiche, ...f }, x.brut[id].digest) });
      }

      suit('Envoi à Shopify…');
      const note = (p, r) => fautes.push(new Error((p.nom ? p.nom + ' : ' : '') + r.message));
      try {
        const rep = await envoie(parts), perimes = parts.filter((p, i) => rep[i]?.code === 'STALE_OBJECT');
        parts.forEach((p, i) => { if (rep[i] && !perimes.includes(p)) note(p, rep[i]); });
        if (perimes.length) { // changé ailleurs entre-temps : on relit, puis ta modification repart par-dessus
          x = await lis();
          (await envoie(perimes)).forEach((r, i) => { if (r) note(perimes[i], r); });
        }
      } catch (e) { fautes.push(e); }

      suit('Vérification…');
      await attends(700);
      const y = await lis();
      adopte(y);
      const reste = aFaire.filter((c) => c in E.delta).length, faits = aFaire.length - reste;
      E.sauve();
      if (E.db) await E.db.doc('boutique/publie').set({ contenu: E.live.contenu, produits: E.live.produits, infos: E.infos, maj: new Date().toISOString() }).catch(() => {});
      if (faits) E.garde('historique', { quand: new Date().toISOString(), cle: '', quoi: `Publié sur Shopify : ${pluriel(faits, 'changement')}`, avant: null, apres: null, page: '', par: 'toi' });
      return { faits, reste, photos: photos.length, faute: reste ? fautes[0] || null : null };
    },
  };
})();
