// Lecteur de mouvement 3D pour section Shopify. Source a regrouper avec esbuild (voir SKILL.md).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const RAD = Math.PI / 180;
const COURBES = {
  lineaire: (x) => x,
  entree: (x) => x ** 3,
  sortie: (x) => 1 - (1 - x) ** 3,
  doux: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  rebond: (x) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2, // depasse puis revient
};
const REPOS = { rot: [0, 0, 0], pos: [0, 0, 0], ech: 1, cam: [0, 0, 5] };

// Une valeur absente d'une etape garde celle de l'etape precedente.
function completer(etapes) {
  let prec = REPOS;
  return etapes.map((e) => (prec = { ...prec, courbe: "doux", ...e }));
}

function etat(etapes, t) {
  let i = etapes.findIndex((e) => e.t > t);
  if (i === 0) return etapes[0];
  if (i < 0) return etapes[etapes.length - 1];
  const a = etapes[i - 1], b = etapes[i];
  const k = (COURBES[b.courbe] || COURBES.doux)((t - a.t) / (b.t - a.t));
  const m = (x, y) => (Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * k) : x + (y - x) * k);
  return { rot: m(a.rot, b.rot), pos: m(a.pos, b.pos), ech: m(a.ech, b.ech), cam: m(a.cam, b.cam) };
}

// Centre l'objet et ramene sa plus grande dimension a 2 unites, quelle que soit l'echelle du fichier.
function normaliser(objet) {
  const boite = new THREE.Box3().setFromObject(objet);
  const taille = boite.getSize(new THREE.Vector3());
  const centre = boite.getCenter(new THREE.Vector3());
  const k = 2 / Math.max(taille.x, taille.y, taille.z);
  objet.scale.multiplyScalar(k);
  objet.position.sub(centre).multiplyScalar(k);
  const g = new THREE.Group();
  g.add(objet);
  return g;
}

async function charger(c) {
  if (c.modele) return normaliser((await new GLTFLoader().loadAsync(c.modele)).scene);
  const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05, ...o });
  let image = null, ratio = 1;
  if (c.image) {
    image = await new THREE.TextureLoader().loadAsync(c.image);
    image.colorSpace = THREE.SRGBColorSpace;
    ratio = image.image.width / image.image.height;
  }
  const couleur = c.couleur || "#c9a27a";
  if (c.forme === "cylindre") {
    const cote = image ? mat({ map: image }) : mat({ color: couleur });
    const bout = mat({ color: couleur });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.6, 64), [cote, bout, bout]);
    cyl.rotation.y = Math.PI; // centre de l'image face a la camera, raccord derriere
    return normaliser(cyl);
  }
  if (c.forme === "boite" || !image) {
    const d = c.dimensions || [1, 1, 1];
    return normaliser(new THREE.Mesh(new THREE.BoxGeometry(...d), image ? mat({ map: image }) : mat({ color: couleur })));
  }
  // photo seule : plaque fine, image sur les deux faces (a l'envers du dos, retournee pour rester lisible)
  const g = new THREE.Group(), plan = new THREE.PlaneGeometry(ratio, 1);
  const face = mat({ map: image, transparent: true, alphaTest: 0.05 });
  const avant = new THREE.Mesh(plan, face), dos = new THREE.Mesh(plan, face);
  avant.position.z = 0.01; dos.position.z = -0.01; dos.rotation.y = Math.PI;
  g.add(avant, dos);
  return normaliser(g);
}

async function demarrer(racine) {
  const c = JSON.parse(racine.querySelector("[data-mouvement]").textContent);
  const etapes = completer(c.etapes);
  const duree = etapes[etapes.length - 1].t;
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // leve une erreur sans WebGL
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const soleil = new THREE.DirectionalLight(0xffffff, 1.8);
  soleil.position.set(3, 4, 5);
  scene.add(soleil);
  const camera = new THREE.PerspectiveCamera(c.angleVue || 35, 1, 0.1, 100);
  const pivot = new THREE.Group();
  pivot.add(await charger(c));
  scene.add(pivot);

  let temps = 0;
  const dessiner = (t) => {
    temps = t;
    const e = etat(etapes, t);
    pivot.rotation.set(e.rot[0] * RAD, e.rot[1] * RAD, e.rot[2] * RAD);
    pivot.position.set(...e.pos);
    pivot.scale.setScalar(Math.max(e.ech, 0.0001));
    camera.position.set(...e.cam);
    camera.lookAt(0, 0, 0);
    rendu.render(scene, camera);
  };
  const cadrer = () => {
    const w = racine.clientWidth, h = racine.clientHeight;
    if (!w || !h) return;
    rendu.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dessiner(temps);
  };
  cadrer();
  racine.append(rendu.domElement);
  racine.classList.add("est-pret"); // masque l'image de secours
  const taille = new ResizeObserver(cadrer);
  taille.observe(racine);

  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let boucle = 0, visible = false, sens = 1, avant = 0;
  const image = (ms) => {
    const dt = Math.min((ms - avant) / 1000, 0.1);
    avant = ms;
    let t = temps;
    if (c.declencheur === "defilement") {
      const r = racine.getBoundingClientRect();
      const p = (innerHeight - r.top) / (innerHeight + r.height); // 0 : entre par le bas, 1 : sort par le haut
      const but = Math.min(Math.max(p, 0), 1) * duree;
      t += (but - t) * (1 - Math.exp(-dt * 10));
    } else if (c.declencheur === "survol") t = Math.min(Math.max(t + dt * sens, 0), duree);
    else if (c.declencheur === "une-fois") t = Math.min(t + dt, duree);
    else t = (t + dt) % duree;
    if (t !== temps) dessiner(t);
    boucle = requestAnimationFrame(image);
  };
  const jouer = (oui) => {
    cancelAnimationFrame(boucle);
    if (oui) { avant = performance.now(); boucle = requestAnimationFrame(image); }
  };
  const vue = new IntersectionObserver(([e]) => { visible = e.isIntersecting; jouer(visible && !calme && !c.manuel); });
  if (calme) dessiner(c.declencheur === "boucle" ? 0 : duree);
  if (c.declencheur === "survol") {
    sens = -1;
    racine.addEventListener("pointerenter", () => (sens = 1));
    racine.addEventListener("pointerleave", () => (sens = -1));
  }
  vue.observe(racine);

  racine.mouvement3d = {
    duree, dessiner,
    detruire() { // editeur de theme : la section est rechargee a chaque reglage
      jouer(false); vue.disconnect(); taille.disconnect();
      scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); }); });
      scene.environment.dispose(); pmrem.dispose(); rendu.dispose(); rendu.forceContextLoss(); rendu.domElement.remove();
    },
  };
}

class Mouvement3D extends HTMLElement {
  connectedCallback() {
    // rien n'est charge tant que la section est loin de l'ecran
    this.guet = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      this.guet.disconnect();
      demarrer(this).then(
        () => { if (!this.isConnected) this.mouvement3d.detruire(); },
        (err) => console.warn("Mouvement 3D indisponible, image de secours conservee :", err));
    }, { rootMargin: "300px" });
    this.guet.observe(this);
  }
  disconnectedCallback() { this.guet?.disconnect(); this.mouvement3d?.detruire(); }
}
if (!customElements.get("mouvement-3d")) customElements.define("mouvement-3d", Mouvement3D);
