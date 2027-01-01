#!/usr/bin/env python3
"""Mesure le mouvement d'une video, ou compare deux videos.
  python3 mouvement.py analyser REF.mp4 SORTIE/ [--debut s] [--fin s] [--ips 10]
  python3 mouvement.py comparer REF.mp4 COPIE.mp4 SORTIE/ [--debut s] [--fin s] [--ips 10]
Necessite ffmpeg, numpy et Pillow."""
import argparse, json, math, pathlib, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

L = 480  # largeur d'analyse


def infos(video):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                        "format=duration:stream=codec_type,width,height,avg_frame_rate",
                        "-of", "json", video], capture_output=True, text=True, check=True)
    d = json.loads(r.stdout)
    v = next(s for s in d["streams"] if s["codec_type"] == "video")
    return {"duree": float(d["format"]["duration"]), "largeur": v["width"], "hauteur": v["height"],
            "ips_source": v["avg_frame_rate"], "son": any(s["codec_type"] == "audio" for s in d["streams"])}


def images(video, debut, fin, ips):
    # PNG via tube : la taille reelle (rotation du telephone comprise) vient de l'image elle-meme
    cmd = ["ffmpeg", "-v", "error", "-ss", str(debut), "-i", video, "-t", str(fin - debut),
           "-vf", f"fps={ips}:round=up:start_time=0,scale={L}:-2", "-f", "image2pipe", "-c:v", "ppm", "-"]
    brut = subprocess.run(cmd, capture_output=True, check=True).stdout
    out, p = [], 0
    while p < len(brut):
        a = brut.index(b"\n", p); b = brut.index(b"\n", a + 1); c = brut.index(b"\n", b + 1)
        w, h = map(int, brut[a + 1:b].split())
        out.append(np.frombuffer(brut, np.uint8, w * h * 3, c + 1).reshape(h, w, 3))
        p = c + 1 + w * h * 3
    if not out:
        sys.exit("Aucune image extraite : verifier --debut / --fin.")
    return out


def silhouette(img):
    """Objet = pixels differents du fond (couleur mediane du bord). Fiable sur fond uni seulement."""
    f = img.astype(np.float32)
    bord = np.concatenate([f[:6].reshape(-1, 3), f[-6:].reshape(-1, 3), f[:, :6].reshape(-1, 3), f[:, -6:].reshape(-1, 3)])
    fond = np.median(bord, 0)
    bruit = float(np.percentile(np.abs(bord - fond).max(1), 90))
    m = np.abs(f - fond).max(2) > max(18, bruit * 1.5)
    h, w = m.shape
    if m.sum() < 0.002 * w * h:
        return None, bruit
    y, x = np.nonzero(m)
    x0, x1 = np.percentile(x, [1, 99]); y0, y1 = np.percentile(y, [1, 99])
    c = np.cov(x, y)
    return {"cx": round(float((x0 + x1) / 2 / w), 3), "cy": round(float((y0 + y1) / 2 / h), 3),
            "larg": round(float((x1 - x0) / w), 3), "haut": round(float((y1 - y0) / h), 3),
            # angle du grand axe ; 90 = vertical ; peu parlant si l'objet est presque rond ou carre
            "angle": round(math.degrees(0.5 * math.atan2(-2 * c[0, 1], c[0, 0] - c[1, 1])) % 180, 1)}, bruit


def mesurer(ims, debut, ips):
    lignes, bruits = [], []
    for i, im in enumerate(ims):
        s, b = silhouette(im); bruits.append(b)
        e = 0.0 if i == 0 else float(np.abs(im.astype(np.int16) - ims[i - 1]).mean())
        lignes.append({"t": round(debut + i / ips, 3), "energie": round(e, 2), **(s or {})})
    return lignes, float(np.median(bruits))


def planches(ims, temps, sortie, prefixe, cols=4, rangs=3):
    h, w = ims[0].shape[:2]; n = cols * rangs; chemins = []
    for d in range(0, len(ims), n):
        lot = ims[d:d + n]
        p = Image.new("RGB", (cols * w, math.ceil(len(lot) / cols) * h), "black")
        for k, im in enumerate(lot):
            v = Image.fromarray(im).copy(); g = ImageDraw.Draw(v)
            g.rectangle((0, 0, 74, 16), fill="black"); g.text((4, 2), f"{temps[d + k]:.2f} s", fill="yellow")
            p.paste(v, ((k % cols) * w, (k // cols) * h))
        q = sortie / f"{prefixe}_{d // n + 1:02d}.jpg"; p.save(q, quality=88); chemins.append(str(q))
    return chemins


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = a.add_subparsers(dest="cmd", required=True)
    for n in ("analyser", "comparer"):
        q = s.add_parser(n); q.add_argument("ref")
        if n == "comparer":
            q.add_argument("copie")
        q.add_argument("sortie"); q.add_argument("--debut", type=float, default=0)
        q.add_argument("--fin", type=float); q.add_argument("--ips", type=float, default=10)
    o = a.parse_args()
    sortie = pathlib.Path(o.sortie); sortie.mkdir(parents=True, exist_ok=True)
    i = infos(o.ref); fin = min(o.fin or i["duree"], i["duree"])
    if (fin - o.debut) * o.ips > 400:
        sys.exit(f"{fin - o.debut:.0f} s a {o.ips} ips : trop d'images. Cibler le mouvement avec --debut/--fin ou baisser --ips.")
    ims = images(o.ref, o.debut, fin, o.ips)
    m, bruit = mesurer(ims, o.debut, o.ips)
    fiable = bruit < 25 and sum("cx" in x for x in m) > 0.8 * len(m)

    if o.cmd == "analyser":
        en = [x["energie"] for x in m[1:]] or [0]
        seuil = max(20, 5 * float(np.median(en)))
        print(json.dumps(i))
        print("coupures probables :", [x["t"] for x in m if x["energie"] > seuil] or "aucune")
        print("silhouette :", "fiable (fond uni)" if fiable else "NON FIABLE (fond charge) : se fier aux planches")
        print("   t     energie   cx     cy    larg   haut  angle")
        for x in m:
            print(f"{x['t']:6.2f} {x['energie']:8.2f} " + (" ".join(f"{x[k]:6.3f}" for k in ("cx", "cy", "larg", "haut")) + f" {x['angle']:6.1f}" if "cx" in x else "   (objet absent)"))
        (sortie / "mesures.json").write_text(json.dumps({"video": i, "fiable": fiable, "mesures": m}, indent=1))
        print("planches :", *planches(ims, [x["t"] for x in m], sortie, "planche"), sep="\n  ")
        return

    # la copie est lue depuis 0 et alignee sur le debut du passage de reference
    ic = infos(o.copie)
    c = images(o.copie, 0, min(fin - o.debut, ic["duree"]), o.ips)
    n = min(len(ims), len(c)); h, w = ims[0].shape[:2]
    c = [np.asarray(Image.fromarray(x).resize((w, h))) for x in c[:n]]
    mc, bc = mesurer(c, o.debut, o.ips)
    paires = [np.concatenate([ims[k], c[k]], 1) for k in range(n)]
    if abs(len(ims) - n) > 1:
        print(f"ATTENTION : durees differentes, {len(ims)} images contre {n}")
    if fiable and bc < 25:
        for k in ("cx", "cy", "larg", "haut"):
            d = [(abs(x[k] - y[k]), x["t"]) for x, y in zip(m, mc) if k in x and k in y]
            if d:
                print(f"{k:5s} ecart moyen {np.mean([z[0] for z in d]):.3f}   max {max(d)[0]:.3f} a {max(d)[1]:.2f} s")
    else:
        print("silhouette NON FIABLE : juger sur les planches")
    print("planches (gauche = reference, droite = copie) :",
          *planches(paires, [x["t"] for x in m], sortie, "comparaison", 2, 4), sep="\n  ")


main()
