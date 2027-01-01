/* Pont entre une page de la boutique et l'interface : reçoit les changements, signale ce qu'on touche */
(() => {
  const H = document.documentElement, A = (window.ATT = window.ATT || {}), PAGE = window.PAGE;
  const ICONES = /*ICONES*/{};
  const un = (s, r = document) => r.querySelector(s), tous = (s, r = document) => [...r.querySelectorAll(s)];
  const dit = (o) => parent.postMessage({ de: 'vue', page: PAGE.id, ...o }, '*');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const euro = (n) => (n / 100).toFixed(2).replace('.', ',') + '\u00a0€';
  let E = null, panier = [], modif = false, choisi = null;
  H.classList.add('attend');
  setTimeout(() => H.classList.remove('attend'), 1500);

  /* ---- textes, photos, prix, couleurs ---- */
  const rendu = (brut) => {
    const u = E.principal.prix, r = E.principal.remise;
    const v = String(brut ?? '').replaceAll('{prix}', euro(u)).replaceAll('{barre}', euro(u * 2)).replaceAll('{duo}', euro(u * 2 - r)).replaceAll('{eco}', euro(r));
    return esc(v).replace(/\r?\n/g, '<br>').split('*').map((m, i) => (i % 2 ? `<em>${m}</em>` : m)).join('');
  };
  const pose = (el, html) => { if (el && el._h !== html) { el._h = html; el.innerHTML = html; } };
  const texte = (el, t) => { const ici = un('a', el) || el; if (ici.textContent !== t) ici.textContent = t; };
  const applique = () => {
    tous('[data-e]').forEach((el) => {
      const k = el.dataset.e;
      if (el.tagName === 'IMG') {
        el._src ??= el.getAttribute('src');
        const u = E.photos[k] || el._src;
        if (el.getAttribute('src') !== u) el.src = u;
      } else if (k in PAGE.defauts || k in E.contenu) pose(el, rendu(E.contenu[k] ?? PAGE.defauts[k]));
    });
    for (const [n, v] of Object.entries(E.couleurs)) H.style.setProperty({ fond: '--creme', beige: '--beige', vert: '--vert', bouton: '--bouton', accent: '--or' }[n], v);
    tous('[data-s]').forEach((s) => s.classList.toggle('est-masque', E.cacher.includes(s.dataset.s)));
    const P = E.produits;
    tous('[data-titre]').forEach((t) => {
      const p = P[t.dataset.titre];
      if (!p) return;
      texte(t, p.titre);
      t.closest('[data-bijou]')?.classList.toggle('est-masque', p.visible === false);
    });
    tous('[data-prix]').forEach((t) => {
      const p = P[t.dataset.prix];
      if (p && t.firstChild) t.firstChild.textContent = euro(p.prix) + (t.children.length ? ' ' : '');
    });
    tous('[data-produit]').forEach((z) => {
      const p = P[z.dataset.produit];
      if (!p) return;
      const c = (n) => un(`[data-p="${n}"]`, z);
      if (c('titre')) texte(c('titre'), p.titre);
      if (c('promesse')) texte(c('promesse'), p.promesse);
      if (c('prix')) c('prix').textContent = euro(p.prix);
      pose(c('description'), p.description.split(/\n{2,}/).map((x) => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join(''));
      pose(c('points'), p.points.map((x) => `<li>${esc(x)}</li>`).join(''));
      pose(c('matiere'), esc(p.matiere).replace(/\n/g, '<br>'));
      const d = { un: p.prix, plein: p.prix * 2, prix: p.prix * 2 - p.remise, demi: Math.round((p.prix * 2 - p.remise) / 2) };
      tous('[data-duo]', z).forEach((x) => (x.textContent = euro(d[x.dataset.duo])));
      A.majProduit?.((D) => { if (String(D.p) === z.dataset.produit) D.v.forEach((v) => (v.p = p.prix)); });
    });
  };

  /* ---- panier d'essai, mêmes blocs que le vrai ---- */
  const calcul = () => {
    const pr = E.principal, n = panier.filter((l) => l.p === pr.id).reduce((t, l) => t + l.n, 0);
    let plein = 0, total = 0;
    const l = panier.map((x) => {
      const u = E.produits[x.p].prix, a = u * x.n, b = x.p === pr.id && n > 1 ? a - (pr.remise / 2) * x.n : a;
      plein += a; total += b;
      return { ...x, a, b, titre: E.produits[x.p].titre };
    });
    return { l, plein, total, n: panier.reduce((t, x) => t + x.n, 0) };
  };
  const sections = () => {
    const c = calcul(), reste = 3290 - c.total;
    const html = !c.n
      ? `<div class="at-pa__vide">${ICONES.sac}<p>Ton panier est vide.</p><a class="at-b" href="c-cadeaux.html">Voir les bijoux${ICONES.fleche}</a></div>`
      : `<div class="at-pa__s"><p>${reste > 0 ? `Plus que <b>${euro(reste)}</b> pour la livraison offerte.` : '<b>Livraison offerte</b> sur cette commande.'}</p><i aria-hidden="true"><em style="width:${Math.min(100, (c.total / 3290) * 100)}%"></em></i></div>
        <ul class="at-pa__l">${c.l.map((x) => `<li data-ligne="${esc(x.cle)}"><a class="at-pa__i" href="${x.vue}.html" tabindex="-1" aria-hidden="true"><img src="../photos/${x.i}.webp" alt="" width="240" height="240"></a>
          <div class="at-pa__x"><a class="at-pa__n" href="${x.vue}.html">${esc(x.titre)}</a>${x.t ? `<span>${esc(x.t)}</span>` : ''}${x.props.map(([a, b]) => `<span>${esc(a)} : ${b === '(photo)' ? 'photo bien reçue' : `<b>${esc(b)}</b>`}</span>`).join('')}
          <div class="at-pa__q" role="group" aria-label="Quantité de ${esc(x.titre)}"><a href="#change" data-qte="${x.n - 1}" role="button" aria-label="Retirer un">${ICONES.moins}</a><span aria-live="polite">${x.n}</span><a href="#change" data-qte="${x.n + 1}" role="button" aria-label="Ajouter un">${ICONES.plus}</a></div></div>
          <div class="at-pa__p"><b>${euro(x.b)}</b>${x.b < x.a ? `<s>${euro(x.a)}</s>` : ''}<a href="#change" data-qte="0" role="button" aria-label="Supprimer ${esc(x.titre)}">${ICONES.corbeille}</a></div></li>`).join('')}</ul>
        <div class="at-pa__b"><p class="at-pa__e" data-erreur role="alert" hidden></p>${c.plein > c.total ? `<div class="at-pa__t"><span>Remise duo</span><span>−${euro(c.plein - c.total)}</span></div>` : ''}
        <div class="at-pa__t at-pa__t--g"><span>Total</span><b>${euro(c.total)}</b></div><small>Livraison et code promo à l’étape suivante. Relis bien ta gravure avant de payer.</small>
        <form action="#paie"><button class="at-b at-b--l" type="submit">Passer au paiement${ICONES.fleche}</button></form></div>`;
    const o = {};
    tous('[data-panier]').forEach((p) => {
      const id = p.closest('[id^="shopify-section-"]').id.replace('shopify-section-', ''), t = un('.at-pa__h', p);
      const n = p.cloneNode(false);
      n.dataset.nombre = c.n; n.classList.remove('est-charge');
      n.innerHTML = (t ? t.outerHTML : '') + html;
      o[id] = n.outerHTML;
    });
    return o;
  };
  A.api = {
    async ajoute(corps, infos = {}) {
      const l = corps instanceof FormData ? [{ id: +corps.get('id'), quantity: 1, properties: { ...infos.props, 'Ta photo': '(photo)' } }] : corps.items;
      for (const x of l) {
        const v = E.variantes[x.id], props = Object.entries(x.properties || {}), cle = x.id + ':' + JSON.stringify(props);
        const ici = panier.find((y) => y.cle === cle);
        if (ici) ici.n += x.quantity; else panier.push({ cle, ...v, n: x.quantity, props });
      }
      dit({ t: 'panier', panier });
      return { sections: sections() };
    },
    async change({ id, quantity }) {
      panier = panier.map((x) => (x.cle === id ? { ...x, n: quantity } : x)).filter((x) => x.n > 0);
      dit({ t: 'panier', panier });
      return { sections: sections() };
    },
  };

  /* ---- mode modification : trouver ce qui est touché ---- */
  const cherche = (e) => {
    const pile = [e.target, ...document.elementsFromPoint(e.clientX, e.clientY)].filter((n) => n instanceof Element);
    for (const n of pile) {
      let c = n.closest('[data-e]:not(img)');
      if (c) return { el: c, genre: 'texte', cle: c.dataset.e };
      if ((c = n.closest('[data-p],[data-duo]'))) return { el: c, genre: 'produit', produit: c.closest('[data-produit]')?.dataset.produit, champ: c.dataset.p || 'prix' };
      if ((c = n.closest('[data-titre]')) && c.dataset.titre) return { el: c, genre: 'produit', produit: c.dataset.titre, champ: 'titre' };
      if ((c = n.closest('[data-prix]')) && c.dataset.prix) return { el: c, genre: 'produit', produit: c.dataset.prix, champ: 'prix' };
      if (n.matches('img[data-e]')) return { el: n, genre: 'photo', cle: n.dataset.e };
      if ((c = n.closest('.at-gal'))) return { el: c, genre: 'galerie', produit: c.closest('[data-produit]')?.dataset.produit };
      if ((c = n.closest('.at-bj__i'))) { const t = un('[data-titre]', c.closest('[data-bijou]')); return { el: c, genre: 'produit', produit: t?.dataset.titre, champ: 'titre' }; }
    }
    return null;
  };
  const montre = (el) => {
    choisi?.classList.remove('est-choisi');
    choisi = el;
    if (!el) return;
    el.classList.add('est-choisi');
    const r = el.getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight * 0.4) scrollBy({ top: r.top - Math.min(110, innerHeight * 0.14), behavior: 'smooth' });
  };
  addEventListener('click', (e) => {
    if (modif) {
      const c = cherche(e);
      if (!c && e.target.closest('[data-ouvre],[data-ferme],[data-pas],[data-vignettes] button,summary,[data-haut]')) return;
      if (c?.el.closest('summary') && e.target.closest('i')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!c) return dit({ t: 'rien', texte: (e.target.closest('p,li,h1,h2,h3,td,th,label,legend,button,a') || e.target).textContent.trim().slice(0, 120) });
      const d = c.el.closest('dialog');
      if (!d) { H.classList.add('fiche'); requestAnimationFrame(() => montre(c.el)); } else { montre(null); d.close(); }
      return dit({ t: 'touche', genre: c.genre, cle: c.cle, produit: c.produit, champ: c.champ, defaut: c.cle ? PAGE.defauts[c.cle] : undefined });
    }
    const a = e.target.closest('a[href]');
    if (!a || a.closest('[data-ouvre]') || a.dataset.qte !== undefined) return;
    const h = a.getAttribute('href');
    e.preventDefault();
    if (h.startsWith('#')) return h.length > 1 && document.getElementById(h.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    if (/^(https?|mailto|tel):/.test(h)) return dit({ t: 'dit', texte: 'Ce lien s’ouvrira sur ta vraie boutique.' });
    dit({ t: 'va', href: h });
  }, true);
  addEventListener('submit', (e) => {
    const f = e.target;
    if (f.matches('[data-formulaire]')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (modif) return;
    if (f.getAttribute('role') === 'search') return dit({ t: 'va', href: 'search.html', q: un('input[type=search]', f).value.trim() });
    dit({ t: 'dit', texte: f.closest('[data-panier]') ? 'Ici c’est un essai : le paiement se fera sur ta vraie boutique.' : 'Ici c’est un essai : rien n’est envoyé.' });
  }, true);
  addEventListener('change', (e) => {
    if (!e.target.matches('[data-tri]')) return;
    e.stopImmediatePropagation();
    const g = un('.at-gr__l'), v = e.target.value, l = tous('[data-bijou]', g);
    l.forEach((b, i) => (b._i ??= i));
    const px = (b) => E.produits[un('[data-prix]', b).dataset.prix].prix;
    l.sort((a, b) => (v === 'price-ascending' ? px(a) - px(b) : v === 'price-descending' ? px(b) - px(a) : v === 'created-descending' ? b._i - a._i : a._i - b._i)).forEach((b) => g.append(b));
  }, true);

  /* ---- page de recherche ---- */
  const recherche = (q) => {
    const sim = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe'), m = sim(q).split(/\s+/).filter(Boolean);
    let n = 0;
    tous('.at-gr__l [data-bijou]').forEach((b) => {
      const p = E.produits[un('[data-titre]', b).dataset.titre], ok = m.every((x) => sim(p.titre + ' ' + p.promesse + ' ' + p.description).includes(x.replace(/s$/, '')));
      b.style.display = ok ? '' : 'none'; n += ok;
    });
    un('.at-t1').textContent = q ? `Résultats pour « ${q} »` : 'Rechercher';
    un('.at-rc input[type=search]').value = q;
    const c = un('.at-ra__c');
    if (c) { c.textContent = n ? `${n} résultat${n > 1 ? 's' : ''}` : 'Rien trouvé. Essaie « bracelet », « collier » ou « prénom ».'; c.style.cssText = n ? '' : 'text-transform:none;letter-spacing:0;font-size:17px;border:0'; }
  };

  /* ---- messages de l'interface ---- */
  addEventListener('message', (e) => {
    const d = e.data;
    if (e.source !== parent || d?.de !== 'atelier') return;
    if (d.t === 'etat') {
      const premier = !E;
      E = d.etat;
      if (premier) panier = d.panier || [];
      applique();
      if (premier || un('[data-panier] .at-pa__l')) A.rafraichit?.(sections());
      if (premier && d.q !== undefined && PAGE.id === 'search') recherche(d.q);
      if (premier && d.lot === 2) {
        const r = un('input[name^="lot-"][value="2"]');
        if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); setTimeout(() => un('.at-lots').scrollIntoView({ block: 'center', behavior: 'instant' }), 80); }
      }
      H.classList.remove('attend');
    }
    if (d.t === 'mode') { modif = d.modif; H.classList.toggle('modif', modif); if (!modif) { montre(null); H.classList.remove('fiche'); } else tous('dialog[open]').forEach((x) => x.close()); }
    if (d.t === 'haut') scrollTo({ top: 0, behavior: 'smooth' });
    if (d.t === 'recale' && choisi) { const r = choisi.getBoundingClientRect(), h = d.haut ? 132 : innerHeight * 0.3; scrollBy({ top: r.top - Math.max(8, Math.min(40, (h - r.height) / 2)), behavior: 'instant' }); }
    if (d.t === 'ferme') { montre(null); H.classList.remove('fiche'); }
    if (d.t === 'montre') {
      const el = tous(d.cle ? `[data-e="${d.cle}"]` : `[data-s="${d.bloc}"]`).find((x) => x.offsetParent && !x.closest('dialog'));
      if (!el) return;
      if (d.fiche) H.classList.add('fiche');
      requestAnimationFrame(() => (d.cle ? montre(el) : el.scrollIntoView({ block: 'start', behavior: 'smooth' })));
    }
  });
  addEventListener('DOMContentLoaded', () => dit({ t: 'pret' }));
})();
