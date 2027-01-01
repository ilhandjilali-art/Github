/* Attache : comportements de la boutique */
(() => {
  const A = (window.ATT = window.ATT || {});
  const un = (s, r = document) => r.querySelector(s);
  const tous = (s, r = document) => [...r.querySelectorAll(s)];
  const prix = (n) => (n / 100).toFixed(2).replace('.', ',') + '\u00a0€';
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.remove('sans-js');

  /* panier : échanges avec Shopify */
  const sectionsPanier = () => tous('[data-panier]').map((p) => p.closest('[id^="shopify-section-"]')?.id.replace('shopify-section-', '')).filter(Boolean);
  const envoie = async (url, corps) => {
    const o = { method: 'POST', headers: { Accept: 'application/json' } };
    if (corps instanceof FormData) {
      corps.append('sections', sectionsPanier().join(','));
      o.body = corps;
    } else {
      o.headers['Content-Type'] = 'application/json';
      o.body = JSON.stringify({ ...corps, sections: sectionsPanier() });
    }
    const r = await fetch(url + '.js', o).catch(() => { throw new Error('Pas de connexion. Vérifie ton réseau, puis réessaie.'); });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.description || d.message || 'Le panier ne répond pas. Réessaie dans un instant.');
    return d;
  };
  const api = {
    ajoute: (corps) => envoie(A.ajout || '/cart/add', corps),
    change: (corps) => envoie(A.change || '/cart/change', corps),
    ...A.api,
  };
  const rafraichit = (sections) => {
    for (const [id, html] of Object.entries(sections || {})) {
      const neuf = new DOMParser().parseFromString(html || '', 'text/html').querySelector('[data-panier]');
      const ici = document.getElementById('shopify-section-' + id)?.querySelector('[data-panier]');
      if (!neuf || !ici) continue;
      const liste = un('.at-pa__l', ici)?.scrollTop || 0;
      ici.replaceWith(neuf);
      const l = un('.at-pa__l', neuf);
      if (l) l.scrollTop = liste;
      const n = +neuf.dataset.nombre;
      tous('[data-nb]').forEach((b) => { b.textContent = n; b.hidden = !n; });
    }
  };
  A.rafraichit = rafraichit;

  /* fenêtres : menu, panier, instants */
  const ouvre = (id) => {
    const d = document.getElementById(id);
    if (!d || !d.showModal) return false;
    if (!d.open) d.showModal();
    return true;
  };
  A.ouvre = ouvre;
  document.addEventListener('click', async (e) => {
    const o = e.target.closest('[data-ouvre]');
    if (o) { if (ouvre(o.dataset.ouvre)) e.preventDefault(); return; }
    if (e.target.closest('[data-ferme]')) return e.target.closest('dialog')?.close();
    if (e.target.tagName === 'DIALOG') {
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close();
      return;
    }
    const q = e.target.closest('[data-qte]');
    if (q) {
      e.preventDefault();
      const p = q.closest('[data-panier]');
      p.classList.add('est-charge');
      try {
        rafraichit((await api.change({ id: q.closest('[data-ligne]').dataset.ligne, quantity: +q.dataset.qte })).sections);
      } catch (x) {
        p.classList.remove('est-charge');
        const m = un('[data-erreur]', p);
        if (m) { m.textContent = x.message; m.hidden = false; }
      }
      return;
    }
    const a = e.target.closest('[data-ajout]');
    if (a) {
      a.classList.add('est-charge');
      try {
        rafraichit((await api.ajoute({ items: [{ id: +a.dataset.ajout, quantity: 1 }] })).sections);
        ouvre('panier');
      } catch (x) {
        const t = un('span', a), av = t.textContent;
        t.textContent = 'Épuisé';
        setTimeout(() => (t.textContent = av), 2500);
      }
      a.classList.remove('est-charge');
      return;
    }
    const c = e.target.closest('[data-bijou] [data-v]');
    if (c) {
      const b = c.closest('[data-bijou]');
      tous('[data-v]', b).forEach((x) => x.setAttribute('aria-pressed', x === c));
      const im = un('[data-vue]', b);
      im.removeAttribute('srcset');
      im.src = c.dataset.photo;
      tous('a', b).forEach((l) => (l.href = c.dataset.url));
      const bt = un('[data-ajout]', b);
      if (bt) bt.dataset.ajout = c.dataset.v;
    }
  });

  /* piste qui défile : compteur, vignettes, jauge */
  const piste = (p, suit) => {
    let t;
    const lit = () => suit(Math.round(p.scrollLeft / p.clientWidth), p.scrollLeft / Math.max(1, p.scrollWidth - p.clientWidth));
    p.addEventListener('scroll', () => { cancelAnimationFrame(t); t = requestAnimationFrame(lit); }, { passive: true });
  };

  const annonces = (z) => {
    const d = tous('[data-diapo]', z);
    if (d.length < 2) return tous('[data-pas]', z).forEach((b) => (b.style.visibility = 'hidden'));
    let i = 0, pause = false;
    const va = (n) => {
      i = (n + d.length) % d.length;
      d.forEach((x, k) => { x.classList.toggle('est-vu', k === i); x.toggleAttribute('aria-hidden', k !== i); });
    };
    tous('[data-pas]', z).forEach((b) => b.addEventListener('click', () => { pause = true; va(i + +b.dataset.pas); }));
    z.addEventListener('pointerenter', () => (pause = true));
    z.addEventListener('focusin', () => (pause = true));
    if (!calme) setInterval(() => { if (!pause && !document.hidden) va(i + 1); }, 5000);
  };

  const entete = (h) => {
    let avant = scrollY;
    const lit = () => {
      const y = scrollY, haut = h.parentElement.offsetTop + 70;
      h.classList.toggle('est-plein', y > haut + 20);
      h.classList.toggle('est-cache', y > haut + 260 && y > avant + 2);
      if (Math.abs(y - avant) > 2) avant = y;
    };
    addEventListener('scroll', () => requestAnimationFrame(lit), { passive: true });
    lit();
  };

  /* bloc produit */
  const produit = (z) => {
    const f = un('[data-formulaire]', z);
    const pi = un('[data-piste]', z), vi = tous('[data-vignettes] button', z), n = un('[data-i]', z);
    const aller = (k, doux = true) => pi && pi.scrollTo({ left: k * pi.clientWidth, behavior: doux && !calme ? 'smooth' : 'instant' });
    if (pi) piste(pi, (k) => {
      if (n) n.textContent = k + 1;
      vi.forEach((b, j) => {
        if (j === k && !b.hasAttribute('aria-current')) {
          b.setAttribute('aria-current', 'true');
          b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.clientWidth / 2 + 30, behavior: calme ? 'instant' : 'smooth' });
        } else if (j !== k) b.removeAttribute('aria-current');
      });
    });
    vi.forEach((b, k) => b.addEventListener('click', () => aller(k)));
    if (!f) return;

    const D = JSON.parse(un('[data-donnees]', f).textContent);
    const bouton = un('[data-acheter]', f), lib = un('[data-bouton]', f), err = un('[data-erreur]', f);
    const ap = un('[data-apercu]', f), champs = tous('[data-champ]', f);
    const parId = (id) => D.v.find((v) => v.id === +id);
    const lot = () => +(un('[data-lots] input[name^="lot-"]:checked', f)?.value || 1);
    const choix = () => {
      if (D.duo) return tous(`[data-lot="${lot()}"] [data-piece] input:checked`, f).map((r) => parId(r.value));
      const o = tous('[data-option]', f).map((g) => un('input:checked', g)?.value);
      return [o.length ? D.v.find((v) => o.every((x, k) => v.o[k] === x)) : D.v[0]];
    };
    /* combien de fois ce choix peut encore être commandé ; null = stock non suivi */
    const reste = (vs) => {
      const n = {};
      vs.forEach((x) => { if (x) n[x.id] = (n[x.id] || 0) + 1; });
      const l = vs.filter((x) => x && x.q != null).map((x) => Math.floor(Math.max(0, x.q) / n[x.id]));
      return l.length ? Math.min(...l) : null;
    };
    const dernier = (vs) => vs.length === 2 && vs[0] && vs[0] === vs[1] && vs[0].q === 1;
    const stock = (vs, r, ok) => {
      const s = un('[data-stock]', f);
      if (!s) return;
      const u = D.duo && vs.length === 2 ? 'duo' : s.dataset.unite, bas = ok && r !== null && r <= +s.dataset.stock;
      const un1 = { paire: 'une paire disponible', duo: 'un duo disponible' }[u] || 'un seul disponible';
      s.textContent = !vs.every(Boolean) ? 'Indisponible'
        : !ok ? (dernier(vs) ? 'Il ne reste qu’un bracelet dans ce coloris' : 'Épuisé')
        : !bas ? 'Disponible'
        : r === 1 ? 'Plus qu’' + un1 : `Plus que ${r} ${u ? u + 's ' : ''}disponibles`;
      s.classList.toggle('est-bas', bas);
      s.classList.toggle('est-vide', !ok);
    };
    const epuises = () => {
      if (D.duo) return tous('[data-piece] input', f).forEach((i) => (i.disabled = !parId(i.value)?.a));
      const g = tous('[data-option]', f), o = g.map((x) => un('input:checked', x)?.value);
      g.forEach((x, k) => tous('input', x).forEach((i) => i.closest('label').classList.toggle('est-vide', !D.v.some((v) => v.a && v.o.every((y, j) => y === (j === k ? i.value : o[j]))))));
    };
    const texte = (t) => {
      const c = champs[+t.dataset.texte], i = c && un('input', c);
      const v = i?.value.trim(), m = (v || i?.placeholder.replace('ex. ', '') || '').toUpperCase();
      t.textContent = m;
      t.classList.toggle('est-ex', !v);
      t.style.fontSize = t.dataset.corps + 'px';
      const l = t.getComputedTextLength?.() || 0;
      if (l > +t.dataset.max) t.style.fontSize = (t.dataset.corps * t.dataset.max) / l + 'px';
    };
    const apercu = () => ap && tous('[data-texte]', ap).forEach(texte);
    const maj = (montre) => {
      const vs = choix(), v = vs[0], r = reste(vs), ok = vs.every((x) => x && x.a) && r !== 0;
      tous('fieldset', f).forEach((g) => { const r = un('input:checked', g), nm = un('[data-nom]:not(input)', g); if (r?.dataset.nom && nm) nm.textContent = r.dataset.nom; });
      if (D.duo) {
        tous('[data-lot]', f).forEach((l) => l.toggleAttribute('data-choisi', +l.dataset.lot === lot()));
        if (v) tous('[data-lot-photo]', f).forEach((i) => (i.src = v.i));
      }
      if (v) un('[data-id]', f).value = v.id;
      const s = vs.reduce((t, x) => t + (x ? x.p : 0), 0);
      stock(vs, r, ok);
      epuises();
      if (!ok) lib.textContent = dernier(vs) ? 'Choisis un autre coloris' : vs.every(Boolean) ? 'Épuisé' : 'Indisponible';
      else if (D.duo && vs.length === 2) lib.innerHTML = `Ajouter le duo · ${prix(s - D.duo.remise)} <s>${prix(s)}</s>`;
      else lib.textContent = (D.duo ? 'Ajouter 1 bracelet · ' : 'Ajouter au panier · ') + prix(s);
      bouton.disabled = !ok;
      const px = un('[data-prix]', f);
      if (px && v) px.textContent = prix(v.p);
      if (ap && v) { un('[data-fond]', ap).setAttribute('href', ap.dataset.prefixe + v.h + '.webp'); apercu(); }
      if (montre && v?.m) { const k = tous('[data-m]', z).findIndex((x) => +x.dataset.m === v.m); if (k >= 0) aller(k); }
    };
    A.majProduit = (fn) => { fn(D); maj(); };
    f.addEventListener('change', (e) => {
      const r = e.target;
      if (r.name?.startsWith('lot-')) {
        const d = un(`[data-lot="${3 - lot()}"] [data-piece="1"] input:checked`, f);
        const ici = d && tous(`[data-lot="${lot()}"] [data-piece="1"] input`, f).find((x) => x.value === d.value);
        if (ici) ici.checked = true;
        return maj();
      }
      if (r.type === 'radio') return maj(true);
      if (r.type === 'file') return photo(r);
      if (r.tagName === 'SELECT') faute(r.closest('[data-champ]'), '');
    });
    f.addEventListener('input', (e) => {
      const r = e.target, c = r.closest('[data-champ]');
      if (!c || r.type !== 'text') return;
      if (r.hasAttribute('data-maj')) { const s = r.selectionStart; r.value = r.value.toUpperCase(); r.setSelectionRange(s, s); }
      const k = un('[data-compte]', c);
      if (k) k.textContent = r.value.length;
      faute(c, '');
      apercu();
    });
    const faute = (c, m) => {
      const e = un('[data-err]', c);
      c.classList.toggle('est-faux', !!m);
      e.textContent = m; e.hidden = !m;
      un('input,select', c).toggleAttribute('aria-invalid', !!m);
    };
    const photo = (r) => {
      const c = r.closest('[data-champ]'), fi = r.files[0], vue = un('[data-vue]', c);
      if (!fi) return;
      if (fi.size > 19e6) { r.value = ''; return faute(c, 'Cette photo est trop lourde. Choisis-en une de moins de 19 Mo.'); }
      faute(c, '');
      vue.textContent = '';
      const im = new Image(), b = document.createElement('b');
      im.src = URL.createObjectURL(fi); im.alt = '';
      im.onerror = () => im.remove();
      b.textContent = 'Photo choisie. Touche pour la changer.';
      vue.append(im, b);
    };
    const verifie = () => {
      let premier;
      champs.forEach((c) => {
        const r = un('input,select', c);
        const vide = r.required && (r.type === 'file' ? !r.files.length : !r.value.trim());
        faute(c, vide ? { photo: 'Ajoute une photo.', lettre: 'Choisis une lettre.' }[c.dataset.type] || 'Écris le texte à graver ici.' : '');
        if (vide && !premier) premier = r;
      });
      premier?.focus();
      premier?.scrollIntoView({ block: 'center', behavior: calme ? 'instant' : 'smooth' });
      return !premier;
    };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.hidden = true;
      if (!verifie()) return;
      const vs = choix();
      if (!vs.every(Boolean)) return;
      bouton.classList.add('est-charge');
      try {
        const fichier = un('input[type=file]', f);
        let corps;
        const props = {};
        champs.forEach((c) => { const r = un('input,select', c); if (r.type !== 'file' && r.value.trim()) props[r.name.slice(11, -1)] = r.value.trim(); });
        if (fichier?.files.length) {
          corps = new FormData();
          corps.append('id', vs[0].id); corps.append('quantity', 1);
          for (const [a, b] of Object.entries(props)) corps.append(`properties[${a}]`, b);
          corps.append(fichier.name, fichier.files[0]);
        } else corps = { items: vs.map((v) => ({ id: v.id, quantity: 1, properties: props })) };
        rafraichit((await api.ajoute(corps, { produit: D, variantes: vs, props })).sections);
        ouvre('panier');
      } catch (x) { err.textContent = x.message; err.hidden = false; }
      bouton.classList.remove('est-charge');
    });

    /* dates de livraison estimées */
    const d1 = +f.dataset.delai, d2 = +f.dataset.delaiMax, dt = un('[data-dates]', f);
    if (dt && d1) {
      const j = (x) => new Date(Date.now() + x * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
      dt.textContent = `entre le ${j(d1)} et le ${j(d2)}`;
    }
    const q = new URLSearchParams(location.search);
    if (D.duo && q.get('lot') === '2') { const r = un('input[name^="lot-"][value="2"]', f); if (r) r.checked = true; }
    maj();
    if (D.duo && q.get('lot')) setTimeout(() => un('.at-lots', f)?.scrollIntoView({ block: 'center', behavior: 'instant' }), 60);
    document.fonts?.ready.then(apercu);
  };

  const init = (r) => {
    tous('[data-annonces]', r).forEach(annonces);
    tous('[data-entete]', r).forEach(entete);
    tous('[data-produit]', r).forEach(produit);
    tous('.at-ca', r).forEach((s) => {
      const p = un('[data-piste]', s), j = un('[data-jauge]', s);
      piste(p, (k, x) => (j.style.width = 25 + 75 * x + '%'));
    });
    tous('[data-tri]', r).forEach((s) => s.addEventListener('change', () => { const u = new URL(location); u.searchParams.set('sort_by', s.value); u.searchParams.delete('page'); location = u; }));
    const o = 'IntersectionObserver' in window && new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('est-la'); o.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    tous('[data-app]', r).forEach((e) => (o ? o.observe(e) : e.classList.add('est-la')));
  };
  init(document);
  document.addEventListener('shopify:section:load', (e) => init(e.target));
  const h = un('[data-haut]');
  if (h) {
    addEventListener('scroll', () => h.classList.toggle('est-vu', scrollY > 900), { passive: true });
    h.addEventListener('click', () => scrollTo({ top: 0, behavior: calme ? 'instant' : 'smooth' }));
  }
})();
