/* Interface : navigation, aperçu, mode modification, publication */
(() => {
  const B = window.BOUTIQUE, E = AT.etat, P = AT.panneaux;
  const vue = $('#vue'), cadre = $('#cadre'), scene = $('#z-boutique');
  let appareil = 'tel', modif = false, panier = [], attente = {}, envoi = false, rate = false;

  /* ---- ce que l'aperçu doit montrer ---- */
  const variantes = Object.fromEntries(B.produits.flatMap((p) => p.variantes.map((v) => [v.id, { p: p.id, vue: p.vue, t: v.t, i: v.i }])));
  const etatVue = () => {
    const contenu = {}, photos = {};
    for (const [k, c] of Object.entries(B.champs)) {
      const v = E.valeur('c:' + k);
      if (v === null || v === '') continue;
      if (c.t === 'photo') { const p = AT.photo(v); if (p) photos[k] = p.perso ? p.src : '../' + p.src; } else contenu[k] = v;
    }
    const pr = E.principal;
    return {
      principal: { id: pr.id, prix: E.valeur(`p:${pr.id}:prix`), remise: pr.remise }, contenu, photos, variantes,
      couleurs: Object.fromEntries(Object.keys(B.couleurs).map((k) => [k, E.valeur('k:' + k)])),
      cacher: Object.keys(B.blocs).filter((b) => B.blocs[b].cache && E.valeur('s:' + b)),
      produits: Object.fromEntries(B.produits.map((p) => [p.id, { ...E.produit(p.id), remise: p.remise }])),
    };
  };
  AT.vue = { dit: (o) => vue.contentWindow?.postMessage({ de: 'atelier', ...o }, '*') };
  let image = 0;
  const actualise = () => { cancelAnimationFrame(image); image = requestAnimationFrame(() => { AT.vue.dit({ t: 'etat', etat: etatVue() }); entete(); }); };

  /* ---- aller sur une page ---- */
  const va = (AT.va = (id, opt = {}) => {
    const v = B.vues.find((x) => x.id === id);
    if (!v) return dis('Cette page se verra sur ta vraie boutique.');
    AT.onglet('boutique');
    attente = opt;
    if (AT.page?.id === id && !opt.force) { if (opt.montre) montre(opt.montre); else if (opt.q === undefined && !opt.lot) AT.vue.dit({ t: 'haut' }); if (opt.q === undefined && !opt.lot) return; }
    AT.page = v;
    cadre.classList.add('charge');
    const u = `vue/${v.id}.html`;
    try { if (!vue.src) vue.src = u; else vue.contentWindow.location.replace(new URL(u, document.baseURI).href); } catch { vue.src = u; }
    entete();
  });
  const montre = (m) => setTimeout(() => AT.vue.dit({ t: 'montre', ...m }), 350);
  /* montre l'endroit d'un changement, sur la bonne page */
  AT.montreCle = (cle) => {
    const [g, a, b] = cle.split(':');
    Fiche.ferme();
    if (g === 'k') return AT.onglet('boutique');
    if (g === 'p') { const p = B.produits.find((x) => x.id === a), ici = AT.page?.produit === a || (/^(titre|prix)$/.test(b) && a === E.principal.id && AT.page?.id === 'index'); return ici ? AT.onglet('boutique') : va(p.vue); }
    const bloc = g === 's' ? a : B.champs[a].b, m = g === 's' ? { bloc } : { cle: a };
    const v = AT.page?.blocs.includes(bloc) ? AT.page : B.vues.find((x) => x.blocs.includes(bloc));
    va(v.id, { montre: m });
  };

  addEventListener('message', (e) => {
    const d = e.data;
    if (e.source !== vue.contentWindow || d?.de !== 'vue') return;
    if (d.t === 'pret') {
      AT.page = B.vues.find((x) => x.id === d.page) || AT.page;
      AT.vue.dit({ t: 'etat', etat: etatVue(), panier, q: attente.q, lot: attente.lot });
      if (modif) AT.vue.dit({ t: 'mode', modif });
      if (attente.montre) montre(attente.montre);
      attente = {};
      cadre.classList.remove('charge');
      entete();
    } else if (d.t === 'panier') panier = d.panier;
    else if (d.t === 'dit') dis(d.texte);
    else if (d.t === 'va') {
      const id = d.href.split(/[?#]/)[0].replace(/\.html$/, '');
      va(id, { q: d.q, lot: /[?&]lot=2/.test(d.href) ? 2 : undefined });
    } else if (d.t === 'touche') {
      if (d.cle && B.champs[d.cle]) return B.champs[d.cle].t === 'photo' ? P.photo(d.cle) : P.texte(d.cle, d.defaut);
      if (d.produit && E.base[d.produit]) return P.produit(d.produit, d.champ || (d.genre === 'galerie' ? 'galerie' : 'titre'));
      demande(d.texte);
    } else if (d.t === 'rien') demande(d.texte);
  });
  const demande = (t) => { Fiche.ferme(); dis('Ça, c’est Claude qui le change.', 'Lui écrire', () => AT.chat.prepare(t ? `Sur la page « ${AT.nomVue(AT.page)} », change « ${t.replace(/\s+/g, ' ').slice(0, 90)} » : ` : `Sur la page « ${AT.nomVue(AT.page)} », change `)); };

  /* ---- en-tête ---- */
  const types = Object.fromEntries(P.types.map(([t, n, i]) => [t, [n, i]]));
  const entete = () => {
    const v = AT.page, n = E.n(), bp = $('#b-publier');
    if (v) {
      const [nom, i] = types[v.type], p = v.produit && B.produits.find((x) => x.id === v.produit);
      $('#b-type').classList.toggle('seul', v.type !== 'accueil');
      $('#b-type').replaceChildren(ico(i), h('span', {}, nom), ico('bas', 'fl'));
      $('#b-page').hidden = v.type === 'accueil';
      if (v.type !== 'accueil') $('#b-page').replaceChildren(...(p ? [h('img', { src: `photos/${p.photo}.webp`, alt: '' })] : []), h('span', {}, AT.nomVue(v)), ico('bas', 'fl'));
    }
    bp.className = 'publier' + (rate && n ? ' est-rate' : n || envoi ? '' : ' est-publie');
    bp.replaceChildren(ico(envoi ? 'refaire' : n ? 'sac' : 'check', envoi ? 'tourne' : ''), h('span', {}, envoi ? 'Envoi…' : rate && n ? 'Réessayer' : n ? 'Publier' : 'Publié'), ...(n && !envoi ? [h('b', { 'aria-label': pluriel(n, 'changement') + ' à publier' }, String(n))] : []));
    $('#b-etat span').textContent = '« Attache » · ' + (E.infos ? (E.infos.fermee === false ? 'en ligne' : 'fermée') : 'aperçu');
    $('#b-annuler').disabled = !E.pile.length;
    $('#b-refaire').disabled = !E.suite.length;
  };

  /* ---- enregistrement visible ---- */
  let indicT, lenteur;
  AT.indic = (s) => {
    const t = { attente: 'Enregistrement…', fait: 'Enregistré', rate: 'Pas encore enregistré, je réessaie' }[s], p = $('#barre-m p');
    const txt = E.mode === 'local' ? 'Gardé sur cet appareil' : s === 'rate' ? 'Gardé ici, j’enregistre dès que possible' : t;
    $('#enr').textContent = txt;
    p.textContent = txt;
    clearTimeout(indicT); clearTimeout(lenteur);
    if (s === 'attente' && E.mode !== 'local') lenteur = setTimeout(() => AT.indic('rate'), 10000);
    if (s !== 'attente' || !E.db) indicT = setTimeout(() => { p.textContent = 'Touche ce que tu veux changer'; }, 2200);
  };

  /* ---- chat ou boutique, téléphone ou ordinateur ---- */
  AT.onglet = (o) => {
    document.body.classList.toggle('en-chat', o === 'chat');
    $('#z-chat').hidden = o !== 'chat'; scene.hidden = o === 'chat';
    $('#o-chat').setAttribute('aria-selected', o === 'chat'); $('#o-boutique').setAttribute('aria-selected', o !== 'chat');
    if (o === 'chat') { Fiche.ferme(); if (!$('#fil .debut')) $('#fil').scrollTop = 1e6; }
    taille();
  };
  const taille = () => {
    const ordi = appareil === 'ordi';
    scene.classList.toggle('ordi', ordi);
    $('#a-ordi').setAttribute('aria-pressed', ordi); $('#a-tel').setAttribute('aria-pressed', !ordi);
    const l = cadre.clientWidth, k = ordi ? Math.min(1, l / 1440) : 1;
    if (!l) return;
    vue.style.width = ordi ? Math.max(1440, l) + 'px' : '';
    vue.style.height = ordi ? cadre.clientHeight / k + 'px' : '';
    vue.style.transform = k < 1 ? `scale(${k})` : '';
  };
  const mode = (m) => {
    modif = m;
    document.body.classList.toggle('en-modif', m);
    $('#barre').hidden = m; $('#barre-m').hidden = !m;
    AT.vue.dit({ t: 'mode', modif });
    if (!m) Fiche.ferme();
    (m ? $('#b-fini') : $('#b-modif')).focus({ preventScroll: true });
  };

  /* ---- photo envoyée par la personne : réduite puis rangée dans la page ---- */
  AT.envoiePhoto = async (f) => {
    const assets = await window.claude?.use?.('assets').catch(() => null);
    if (!assets) throw new Error('L’envoi de photos n’est pas disponible ici. Envoie-la à Claude dans la conversation.');
    const im = new Image(), u = URL.createObjectURL(f);
    try { im.src = u; await im.decode(); } catch { throw new Error('Cette photo ne s’ouvre pas. Essaie avec une autre.'); }
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(u);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
    return (await assets.upload(b)).id;
  };

  AT.mesEnvois = async () => { const a = await window.claude?.use?.('assets').catch(() => null); if (!a) return []; return (await a.list().catch(() => ({ assets: [] }))).assets.filter((x) => String(x.contentType || 'image/').startsWith('image/')).map((x) => x.id); };

  /* ---- publier ---- */
  AT.publie = async (bouton) => {
    if (envoi) return;
    envoi = true; rate = false; entete();
    bouton.disabled = true;
    const dit = (t) => { bouton.lastChild.textContent = t; };
    let r = null, faute = null;
    try { r = await AT.shopify.publie(dit); faute = r.faute; } catch (x) { faute = x; }
    envoi = false; rate = !!faute; entete();
    if (!faute && !r.reste) {
      Fiche.ferme();
      dis(r.photos ? `Publié. ${r.photos > 1 ? 'Tes photos suivront' : 'Ta photo suivra'} dans les 4 heures.` : 'C’est publié sur ton Shopify.');
      return;
    }
    const refaire = h('button', { type: 'button', class: 'bt bt--p', onclick: () => AT.publie(refaire) }, ico('refaire'), 'Réessayer');
    const laisse = h('button', { type: 'button', class: 'bt bt--l', onclick: async () => {
      laisse.disabled = true;
      const ok = await E.garde('demandes', { quand: new Date().toISOString(), type: 'publication', texte: `Publier sur Shopify : ${E.aPublier().map(AT.nom).join(', ')}`.slice(0, 1500), page: '', etat: 'à faire' });
      if (!ok) { laisse.disabled = false; return dis('Ta demande n’est pas partie. Réessaie.'); }
      Fiche.ferme(); dis('C’est noté. Claude publie à son passage suivant.');
    } }, ico('temps'), 'Laisser Claude le faire');
    Fiche.ouvre({ titre: r?.faits ? 'Une partie est publiée' : 'Pas encore publié', sous: 'Tes changements sont gardés', grande: true, corps: [
      h('p', { class: 'note est-alerte' }, ico('alerte'), h('span', {}, faute?.message || 'Shopify n’a pas tout enregistré. Réessaie dans un instant.')),
      r?.faits ? h('p', { style: 'margin:14px 2px' }, `${pluriel(r.faits, 'changement')} en ligne, ${r.reste} en attente.`) : null,
      h('p', { class: 'note' }, ico('idee'), h('span', {}, 'Tu peux aussi laisser Claude s’en charger : il passe toutes les 4 heures.')), laisse], pied: refaire });
  };

  /* ---- boutons ---- */
  const clic = (id, f) => $(id).addEventListener('click', f);
  clic('#b-menu', () => P.menu());
  clic('#b-ecrire', () => { AT.onglet('chat'); $('#t-chat').focus(); });
  clic('#b-publier', () => P.publier());
  clic('#o-chat', () => AT.onglet('chat'));
  clic('#o-boutique', () => AT.onglet('boutique'));
  clic('#b-type', () => P.type());
  clic('#b-page', () => P.pages(AT.page.type));
  clic('#a-ordi', () => { appareil = 'ordi'; taille(); });
  clic('#a-tel', () => { appareil = 'tel'; taille(); });
  clic('#b-etat', () => P.etat());
  clic('#b-modif', () => mode(true));
  clic('#b-fini', () => mode(false));
  clic('#b-annuler', () => { Fiche.ferme(); E.annule(); });
  clic('#b-refaire', () => { Fiche.ferme(); E.refait(); });
  clic('#fiche-x', () => Fiche.ferme());
  clic('#voile', () => Fiche.ferme());
  addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    e.preventDefault(); Fiche.ferme(); e.shiftKey ? E.refait() : E.annule();
  });
  new ResizeObserver(taille).observe(cadre);
  E.ecoute.push(actualise);

  /* ---- clavier du téléphone ---- */
  const tactile = matchMedia('(pointer:coarse)').matches, vv = window.visualViewport;
  const clavier = () => { const k = innerHeight - vv.height - vv.offsetTop; document.documentElement.style.setProperty('--clavier', (k > 80 ? Math.round(k) : 0) + 'px'); };
  if (vv) for (const e of ['resize', 'scroll']) vv.addEventListener(e, clavier);
  const ecrit = (oui) => { if (document.body.classList.toggle('ecrit', oui) === oui && Fiche.ouverte) setTimeout(() => AT.vue.dit({ t: 'recale', haut: oui }), 60); };
  if (tactile) {
    $('#fiche').addEventListener('focusin', (e) => { if (e.target.matches('textarea,input:not([type=color]):not([type=file])')) ecrit(true); });
    $('#fiche').addEventListener('focusout', () => setTimeout(() => { if (!$('#fiche').contains(document.activeElement) || !document.activeElement.matches('textarea,input')) ecrit(false); }, 50));
  }

  /* ---- départ ---- */
  const depart = (s = {}) => {
    panier = s.panier || [];
    appareil = s.appareil || (innerWidth >= 1000 ? 'ordi' : 'tel');
    AT.chat.ouvre();
    if (s.chat) { $('#t-chat').value = s.chat; hauteur($('#t-chat')); }
    E.ouvre().then(() => { if (AT.shopify.dejaOk() && E.proprio) AT.shopify.actualise().catch(() => {}); });
    va(B.vues.some((v) => v.id === s.page) ? s.page : 'index');
    AT.onglet(s.onglet === 'chat' ? 'chat' : 'boutique');
    if (s.modif) mode(true);
  };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ page: AT.page?.id, panier, appareil, modif, onglet: scene.hidden ? 'chat' : 'boutique', chat: $('#t-chat').value }));
  hot?.ready ? hot.ready(depart) : depart(hot?.data || {});
})();
