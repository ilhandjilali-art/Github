// Faux « window.claude » pour les essais : base, Shopify, réponses, photos (garde tout en mémoire + sessionStorage)
(() => {
  const M = (window.__faux = { docs: JSON.parse(sessionStorage.getItem('faux') || '{}'), appels: [], ecrits: 0, panne: null, sample: null });
  const garde = () => sessionStorage.setItem('faux', JSON.stringify(M.docs));
  const ec = [];
  const pret = () => ec.forEach((f) => f());
  const copie = (x) => JSON.parse(JSON.stringify(x));
  const snap = (p, cache) => ({ id: p.split('/').pop(), exists: p in M.docs, data: () => Object.freeze(copie(M.docs[p])), metadata: { fromCache: !!cache } });
  const doc = (p) => ({
    get: async () => snap(p),
    set: async (d) => { if (M.panne === 'db') throw Object.assign(new Error('non'), { code: 'unavailable' }); M.ecrits++; M.docs[p] = copie(d); garde(); pret(); },
    onSnapshot: (f) => { setTimeout(() => f(snap(p, true)), 30); setTimeout(() => f(snap(p)), 250); ec.push(() => f(snap(p))); return () => {}; },
  });
  const liste = (c, t, n) => { let l = Object.keys(M.docs).filter((p) => p.startsWith(c + '/')); if (t) l.sort((a, b) => (M.docs[a][t[0]] < M.docs[b][t[0]] ? 1 : -1) * (t[1] === 'desc' ? 1 : -1)); return { docs: l.slice(0, n || 999).map((p) => snap(p)), metadata: { fromCache: false } }; };
  const coll = (c, t, n) => ({
    add: async (d) => { const p = c + '/' + Math.random().toString(36).slice(2, 10); M.docs[p] = copie(d); M.ecrits++; garde(); pret(); return { id: p.split('/')[1] }; },
    orderBy: (k, s) => coll(c, [k, s], n), limit: (x) => coll(c, t, x),
    get: async () => liste(c, t, n),
    onSnapshot: (f) => { setTimeout(() => f(liste(c, t, n)), 260); ec.push(() => f(liste(c, t, n))); return () => {}; },
  });
  /* faux Shopify */
  const S = (M.shopify = JSON.parse(sessionStorage.getItem('fauxs') || 'null'));
  const shop = () => {
    if (M.shopify) return M.shopify;
    const B = window.BOUTIQUE;
    return (M.shopify = { contenu: null, v: 1, produits: B.produits.map((p) => ({ id: 'gid://shopify/Product/' + p.id, title: p.titre, status: 'ACTIVE', descriptionHtml: p.description, fiche: { promesse: p.promesse, points: p.points, matiere: p.matiere, duo: { remise: p.remise }, garde: 'moi' }, v: 1, variants: p.variantes.map((v, i) => ({ id: 'gid://shopify/ProductVariant/' + v.id, title: v.t || 'Default Title', price: (p.prix / 100).toFixed(2), inventoryPolicy: 'DENY', inventoryQuantity: M.stock?.[p.id]?.[i] ?? 1234 })) })) });
  };
  const gs = () => sessionStorage.setItem('fauxs', JSON.stringify(M.shopify));
  const mcp = {
    callTool: async (serveur, outil, { query, variables }) => {
      M.appels.push({ outil, query, variables });
      await new Promise((r) => setTimeout(r, 120));
      if (M.panne === 'shopify') throw { code: 'server_not_connected', message: 'x' };
      if (M.panne === 'refus' && outil === 'graphql_mutation') throw { code: 'blocked_by_policy', message: 'x' };
      const s = shop(); let data;
      if (query.startsWith('query Commandes')) data = { shop: { id: 'gid://shopify/Shop/1' }, orders: { nodes: copie(M.commandes || []) } };
      else if (query.startsWith('query')) data = { shop: { id: 'gid://shopify/Shop/1', plan: { publicDisplayName: M.forfait || 'Advanced' }, metafield: s.contenu ? { value: JSON.stringify(s.contenu), compareDigest: 'd' + s.v } : null }, onlineStore: { passwordProtection: { enabled: true } }, ordersCount: { count: (M.commandes || []).length }, aFaire: { count: (M.commandes || []).filter((o) => o.displayFinancialStatus === 'PAID' && o.displayFulfillmentStatus !== 'FULFILLED' && !o.tags.includes('commande-fournisseur')).length }, themes: { nodes: [{ name: 'Attache' }] }, products: { nodes: s.produits.map((p) => ({ id: p.id, title: p.title, status: p.status, descriptionHtml: p.descriptionHtml, metafield: { value: JSON.stringify(p.fiche), compareDigest: 'p' + p.v }, variants: { nodes: p.variants } })) } };
      else {
        if (M.avant) { const f = M.avant; M.avant = null; f(s); }
        data = {}; const refus = [];
        for (const [, x, op, n] of query.matchAll(/(x\d+): (\w+)\([^)]*?\$A(\d+)/g)) {
          const a = variables['A' + n], b = variables['B' + n], non = (message, code) => { refus.push(message); data[x] = { userErrors: [{ field: ['x', '0'], message, ...(code ? { code } : {}) }] }; };
          data[x] = { userErrors: [] };
          if (op === 'metafieldsSet') for (const m of a) {
            const q = s.produits.find((y) => y.id === m.ownerId), ici = q ? 'p' + q.v : s.contenu ? 'd' + s.v : null;
            if (m.compareDigest !== ici) { non('La ressource a été mise à jour depuis son chargement. Réessayez avec une valeur `compareDigest` mise à jour.', 'STALE_OBJECT'); continue; }
            if (q) { q.fiche = JSON.parse(m.value); q.v++; } else { s.contenu = JSON.parse(m.value); s.v++; }
          } else if (op === 'productVariantsBulkUpdate') {
            if (M.prixRefuse === a) { non('Le prix doit être supérieur ou égal à 0'); continue; }
            const q = s.produits.find((y) => y.id === a); for (const v of b) q.variants.find((y) => y.id === v.id).price = v.price;
          } else if (op === 'tagsAdd' || op === 'tagsRemove') {
            const o = (M.commandes || []).find((y) => y.id === a);
            if (!o || M.etiquetteRefuse) { non('La commande est introuvable'); continue; }
            o.tags = op === 'tagsAdd' ? [...new Set([...o.tags, ...b])] : o.tags.filter((e) => !b.includes(e));
          } else if (op === 'productUpdate') Object.assign(s.produits.find((y) => y.id === a.id), a);
          else throw new Error('écriture inconnue ' + op);
        }
        gs();
        if (refus.length) {
          const text = 'Mutation failed with ' + refus.length + ' error(s):\n<DATA-X>\n' + refus.map((m) => '- ' + m + ' (x → 0)').join('\n') + '\n</DATA-X>\n<DATA-X>\n' + JSON.stringify({ data }) + '\n</DATA-X>';
          throw { code: 'tool_error', server: 'Shopify', message: text, ...(M.sansReponse ? {} : { result: { isError: true, content: [{ type: 'text', text }] } }) };
        }
      }
      return { content: [{ type: 'text', text: JSON.stringify({ data }) }] };
    },
  };
  const sample = Object.assign(async () => ({ text: '' }), {
    json: async (e) => {
      const q = Array.isArray(e) ? e.at(-1).content : e; M.question = q;
      await new Promise((r) => setTimeout(r, 400));
      if (M.sample) return typeof M.sample === 'function' ? M.sample(q) : M.sample;
      if (q.includes('3 autres versions')) return ['Ton prénom *à son poignet*', 'Son nom sur toi, *le tien sur elle*', 'Deux prénoms, *un seul lien*'];
      return { reponse: 'J’ai changé le grand titre de l’accueil et passé le collier prénom à 19,90 €.', changements: [{ cle: 'c:hero_titre', valeur: 'Ton prénom *à son poignet*' }, { cle: 'p:17032105623897:prix', valeur: 19.9 }, { cle: 'k:inconnu', valeur: '#000000' }], pour_claude: null };
    },
  });
  const assets = { list: async () => ({ assets: M.photo ? [{ id: 'photo123', contentType: 'image/jpeg' }] : [] }), upload: async (b) => { const r = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); M.photo = r; return { id: 'photo123', url: '/_blob/photo123', sizeBytes: b.size, contentType: b.type }; } };
  window.claude = {
    use: (n) => new Promise((r) => setTimeout(() => r({ db: { doc, collection: (c) => coll(c) }, mcp, sample, assets, user: { isOwner: async () => true } }[n] || null), 80)),
  };
})();
