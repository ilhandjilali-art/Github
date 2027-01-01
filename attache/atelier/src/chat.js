/* Chat : Claude change les textes, prix, photos et couleurs ; le reste est noté pour la conversation */
(() => {
  const E = AT.etat, B = window.BOUTIQUE;
  let fil = [], sample = null, essaye = false, enCours = null, ecrit = null;
  const zone = $('#fil'), champ = $('#t-chat');
  const exemples = ['Propose un autre grand titre pour l’accueil', 'Mets des couleurs plus chaudes', 'Passe le collier prénom à 19,90 €', 'Ajoute un nouveau bijou'];

  const montre = () => {
    zone.replaceChildren(...(fil.length ? fil.map(bulle) : [h('div', { class: 'debut' }, h('span', { class: 'rond' }, ico('chat')), h('h2', {}, 'Dis-moi ce que tu veux changer'), h('p', {}, 'Textes, prix, photos, couleurs : je le fais tout de suite dans l’aperçu. Tu publies quand ça te plaît.'),
      h('div', { class: 'bts' }, exemples.map((t) => h('button', { type: 'button', class: 'bt', onclick: () => envoie(t) }, t))))]));
    if (ecrit) zone.append(h('div', { class: 'ms ms--c ms--a', id: 'ecrit' }, ecrit));
    zone.scrollTop = fil.length || ecrit ? zone.scrollHeight : 0;
  };
  const bulle = (m) => h('div', { class: 'ms ms--' + (m.de === 'toi' ? 't' : 'c') }, m.t,
    m.fait?.length ? h('div', { class: 'bts' }, h('button', { type: 'button', class: 'bt', onclick: () => AT.montreCle(m.fait[0]) }, ico('oeil'), 'Voir')) : null);
  const garde = async () => { const db = await E.dbPret; if (db) db.doc('chat/fil').set({ messages: fil.slice(-60) }).catch(() => {}); };

  const contexte = () => {
    const p = AT.page;
    const textes = Object.entries(B.champs).filter(([, c]) => c.t !== 'photo').map(([k, c]) => `c:${k} | ${B.blocs[c.b].nom}, ${c.l} | ${JSON.stringify(E.texte(k))}`);
    const photos = Object.entries(B.champs).filter(([, c]) => c.t === 'photo').map(([k, c]) => `c:${k} | ${B.blocs[c.b].nom}, ${c.l} | ${AT.photo(E.texte(k))?.n || 'photo perso'}`);
    return `Tu es Claude, dans l'interface où une personne gère sa boutique de bijoux « Attache » (dropshipping, France). Elle parle de façon simple. Réponds en français, tutoie-la, 1 à 3 phrases courtes, sans jargon, sans emoji.
Tu peux changer tout de suite (dans un brouillon, elle publie ensuite) les éléments listés ci-dessous. Renvoie SEULEMENT un objet JSON :
{"reponse":"ce que tu lui dis","changements":[{"cle":"…","valeur":…}],"pour_claude":null}
Règles pour les valeurs :
- c:… texte : une chaîne. *mot* met en italique. Garde {prix} {duo} {barre} {eco} quand le texte en contient (prix calculés tout seuls). Longueur proche de l'actuelle. Une photo : le nom exact d'une photo de la liste.
- p:<id>:prix : nombre en euros (ex. 19.9). Le bracelet de couple gravé ne descend pas sous 18,90 (sinon la livraison offerte du duo devient fausse). p:<id>:titre, promesse, description, matiere : chaîne. points : tableau de chaînes courtes. visible : true ou false.
- k:<couleur> : code #rrggbb, lisible (texte sombre sur fond et beige ; texte clair sur vert et bouton).
- s:<bloc> : true pour cacher le bloc, false pour le remettre.
- Jamais de faux avis, faux chiffres, fausse urgence, faux prix barré, ni délai ou matière inventés. Si elle le demande, explique en une phrase pourquoi non et propose mieux.
- Ce que tu ne peux pas faire ici (ajouter ou retirer un bijou, photos à créer, mise en page, pubs, pages légales, réglages Shopify) : mets une consigne claire dans "pour_claude" et dis-lui que c'est noté pour le prochain passage, dans les 4 heures. N'affirme jamais que c'est déjà fait.
- Commandes des clients : tu ne les vois pas. Dis-lui d'ouvrir le menu en haut à gauche, puis « Commandes » : elle y trouve ce que le client a payé, ce qu'il faut commander et ce qu'elle garde.
- Stock : il vient du fournisseur et se met à jour tout seul. Ne propose jamais de l'inventer ; il se lit dans la fiche de chaque bijou.
- Si rien à changer : "changements":[].

Page affichée : ${p?.nom || 'Accueil'}
Bijoux (p:<id>) :
${B.produits.map((x) => { const v = E.produit(x.id); return `${x.id} | ${v.titre} | ${(v.prix / 100).toFixed(2)} € | visible ${v.visible} | ${v.promesse}`; }).join('\n')}
Couleurs : ${Object.keys(B.couleurs).map((k) => `k:${k} (${AT.coul[k]}) ${E.valeur('k:' + k)}`).join(', ')}
Blocs : ${Object.entries(B.blocs).filter(([, b]) => b.cache).map(([k, b]) => `s:${k} (${b.nom}) caché ${E.valeur('s:' + k)}`).join(', ')}
Textes (clé | endroit | actuel) :
${textes.join('\n')}
Photos en place (clé | endroit | photo) :
${photos.join('\n')}
Photos disponibles (nom | description) :
${B.photos.map((x) => `${x.n} | ${x.a}`).join('\n')}`;
  };

  /* vérifie chaque changement proposé avant de l'appliquer */
  const valide = (c) => {
    let { cle, valeur: v } = c || {};
    if (!AT.connue(cle)) return null;
    const [g, a, b] = cle.split(':');
    if (g === 'c') {
      if (typeof v !== 'string' || !v.trim()) return null;
      if (B.champs[a].t === 'photo') { const p = B.photos.find((x) => x.n === v.trim()); return p ? { cle, v: p.u } : null; }
      return { cle, v: typo(v.trim()).slice(0, 1200) };
    }
    if (g === 's') return B.blocs[a].cache && typeof v === 'boolean' ? { cle, v } : null;
    if (g === 'k') return /^#[0-9a-f]{6}$/i.test(v) ? { cle, v: v.toLowerCase() } : null;
    if (b === 'prix') { const n = Math.round(+v * 100); return n >= (a === E.principal.id ? 1890 : 500) && n <= 30000 ? { cle, v: n } : null; }
    if (b === 'visible') return typeof v === 'boolean' && a !== E.principal.id ? { cle, v } : null;
    if (b === 'points') return Array.isArray(v) ? { cle, v: v.map((x) => typo(String(x).trim())).filter(Boolean).slice(0, 8) } : null;
    return typeof v === 'string' && v.trim() ? { cle, v: typo(v.trim()).slice(0, 1500) } : null;
  };

  const envoie = async (t) => {
    t = t.trim();
    if (!t || enCours) return;
    AT.onglet('chat');
    fil.push({ de: 'toi', t, quand: new Date().toISOString() });
    champ.value = ''; hauteur(champ);
    ecrit = 'Claude regarde ta boutique…'; montre();
    const fin = (m) => { ecrit = null; enCours = null; $('#f-chat button').disabled = false; fil.push({ de: 'claude', quand: new Date().toISOString(), ...m }); montre(); garde(); };
    $('#f-chat button').disabled = true;
    enCours = new AbortController();
    const noteDemande = (texte) => E.garde('demandes', { quand: new Date().toISOString(), type: 'texte', texte, page: AT.page?.id || '', etat: 'à faire' });
    if (!sample && !essaye) { essaye = true; sample = (await window.claude?.use?.('sample').catch(() => null)) || null; }
    if (!sample) { essaye = false; const ok = await noteDemande(t); return fin({ t: ok ? 'Je ne peux pas répondre en direct ici, mais c’est noté : je m’en occupe au prochain passage, dans les 4 heures.' : 'Je ne peux pas répondre ici. Écris-moi dans notre conversation.' }); }
    const avant = fil.slice(-9, -1).map((m) => ({ role: m.de === 'toi' ? 'user' : 'assistant', content: m.t }));
    while (avant.length && avant[0].role !== 'user') avant.shift();
    const suite = []; for (const m of avant) { if (suite.at(-1)?.role === m.role) suite.at(-1).content += '\n' + m.content; else suite.push(m); }
    const question = contexte() + '\n\nSon message : ' + t;
    if (suite.at(-1)?.role === 'user') suite.pop();
    try {
      const r = await sample.json([...suite, { role: 'user', content: question }], { cache: false, modelTier: 'default', signal: enCours.signal });
      const l = (Array.isArray(r?.changements) ? r.changements : []).map(valide).filter(Boolean), notes = [];
      for (const c of l) { const a = E.valeur(c.cle); E.pose(c.cle, c.v, true); notes.push({ cle: c.cle, avant: a, apres: E.valeur(c.cle), par: 'Claude' }); }
      if (notes.length) { E.note(notes); E.change(); }
      let pour = typeof r?.pour_claude === 'string' && r.pour_claude.trim() ? await noteDemande(r.pour_claude.trim().slice(0, 1500)) : null;
      const faits = notes.filter((n) => JSON.stringify(n.avant) !== JSON.stringify(n.apres)).map((n) => n.cle);
      let txt = String(r?.reponse || '').trim() || (faits.length ? 'C’est changé dans l’aperçu.' : 'Je n’ai pas compris. Tu peux le dire autrement ?');
      if ((r?.changements || []).length > l.length) txt += '\nUne partie n’a pas pu être changée ici.';
      if (r?.pour_claude && !pour) txt += '\nJe n’ai pas pu noter ta demande : écris-la moi dans notre conversation.';
      fin({ t: txt, fait: faits });
    } catch (x) {
      if (x?.code === 'not_granted') { sample = null; essaye = false; }
      fin({ t: { not_granted: 'Il faut autoriser cette page à parler à Claude. Renvoie ton message et accepte.', rate_limited: 'Trop de messages d’un coup. Attends une minute, puis renvoie.', invalid_json: 'Je me suis emmêlé. Renvoie ton message.' }[x?.code] || 'Ça n’a pas marché. Renvoie ton message dans un instant.' });
    }
  };

  $('#f-chat').addEventListener('submit', (e) => { e.preventDefault(); envoie(champ.value); });
  champ.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); envoie(champ.value); } });
  AT.chat = {
    envoie,
    prepare(t) { Fiche.ferme(); AT.onglet('chat'); champ.value = t; hauteur(champ); champ.focus(); },
    async idees(texte, ou) {
      sample ??= (await window.claude?.use?.('sample').catch(() => null)) || null;
      if (!sample) throw new Error('absent');
      const r = await sample.json(`Boutique française de bijoux « Attache » (bracelets gravés à deux prénoms, colliers, cadeaux). Propose 3 autres versions de ce texte, à l'endroit « ${ou} ». Français simple et naturel, tutoiement, longueur proche, pas de slogan creux, pas d'emoji, pas de promesse nouvelle, aucun chiffre ajouté. Garde les éléments entre accolades comme {prix} et les *mots en italique* s'il y en a. Réponds seulement par un tableau JSON de 3 chaînes.\nTexte : ${JSON.stringify(texte)}`, { cache: false, modelTier: 'default' });
      return (Array.isArray(r) ? r : []).filter((x) => typeof x === 'string' && x.trim()).slice(0, 3).map((x) => typo(x.trim()));
    },
    async ouvre() {
      montre();
      const db = await E.dbPret;
      if (!db) return;
      db.doc('chat/fil').get().then((s) => { if (s.exists && !fil.length) { fil = [...(s.data().messages || [])].map((m) => ({ ...m })); montre(); } }).catch(() => {});
    },
  };
})();
