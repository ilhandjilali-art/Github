/* Petits outils communs */
window.AT = {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ico = (n, cl = '') => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  s.setAttribute('class', 'ico ' + cl); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + n); s.append(u);
  return s;
};
/* h('button', { class: 'bt', onclick: f }, ico('x'), 'texte') : le texte passe toujours en texte, jamais en code */
const h = (nom, a, ...enfants) => {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(a || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'disabled' || k === 'checked') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat(9).filter((x) => x != null && x !== false && x !== ''));
  return e;
};
const euro = (n) => (n / 100).toFixed(2).replace('.', ',') + '\u00a0€';
const centimes = (t) => { const m = String(t).replace(/\s|€/g, '').replace(',', '.').match(/^\d+(\.\d{1,2})?$/); return m ? Math.round(+m[0] * 100) : null; };
/* espaces insécables avant ? ! : ; » € et après « */
const typo = (s) => String(s).replace(/[ \u00a0]([?!:;»€%])/g, '\u00a0$1').replace(/«[ \u00a0]?/g, '«\u00a0');
const sansAccent = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe');
const attends = (ms) => new Promise((r) => setTimeout(r, ms));
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const quand = (iso) => {
  const d = new Date(iso), j = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), n = Math.round((j(new Date()) - j(d)) / 864e5);
  return { jour: n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), heure: d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) };
};

/* petit message en bas */
let ditT;
const dis = (texte, bouton, action) => {
  const d = $('#dit');
  d.replaceChildren(texte, ...(bouton ? [h('button', { type: 'button', onclick: () => { d.classList.remove('est-la'); action(); } }, bouton)] : []));
  d.classList.add('est-la');
  clearTimeout(ditT);
  ditT = setTimeout(() => d.classList.remove('est-la'), bouton ? 7000 : 3200);
};

/* fiche : panneau qui monte du bas (petit pour modifier, grand pour les listes) */
const Fiche = {
  ouverte: false, pile: [], surFerme: null, origine: null,
  ouvre({ titre, sous = '', corps, pied, grande = false, bouton = 'Fermer', retour, ferme, garde }) {
    if (this.ouverte && !garde) this.fin();
    const f = $('#fiche');
    if (!this.ouverte) this.origine = document.activeElement;
    $('#fiche-t').textContent = titre;
    $('#fiche-s').textContent = sous;
    $('#enr').textContent = '';
    $('#fiche-x').replaceChildren(ico(bouton === 'Fermer' ? 'x' : 'check'), bouton);
    $('#fiche-r').hidden = !retour;
    $('#fiche-r').onclick = retour || null;
    $('#fiche-c').replaceChildren(...[corps].flat(9).filter(Boolean));
    $('#fiche-p').replaceChildren(...[pied].flat(9).filter(Boolean));
    $('#fiche-p').hidden = !pied;
    f.classList.toggle('grande', grande);
    const bloque = grande && !matchMedia('(min-width:1000px)').matches;
    $('#voile').hidden = !bloque;
    for (const z of [$('.tete'), $('.corps')]) z.inert = bloque;
    f.setAttribute('aria-modal', bloque);
    if (!this.ouverte) { f.hidden = false; f.style.animation = 'none'; f.offsetWidth; f.style.animation = ''; }
    $('#fiche-c').scrollTop = 0;
    this.ouverte = true;
    this.surFerme = ferme || null;
    this.cle = null;
    $('#fiche-t').focus({ preventScroll: true });
    $$('textarea', f).forEach(hauteur);
  },
  fin() { const s = this.surFerme; this.surFerme = null; s?.(); },
  ferme() {
    if (!this.ouverte) return;
    this.fin();
    this.ouverte = false;
    $('#fiche').hidden = true; $('#voile').hidden = true;
    for (const z of [$('.tete'), $('.corps')]) z.inert = false;
    AT.vue?.dit({ t: 'ferme' });
    if (this.origine?.isConnected) this.origine.focus({ preventScroll: true });
  },
};
const hauteur = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
document.addEventListener('input', (e) => { if (e.target.tagName === 'TEXTAREA') hauteur(e.target); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') Fiche.ferme(); });

/* contraste de deux couleurs (4,5 = lisible) */
const lum = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
