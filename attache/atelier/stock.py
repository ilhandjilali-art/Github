#!/usr/bin/env python3
"""Compare le stock réel du fournisseur avec celui de la boutique.

python3 -I stock.py couts.json shopify.txt annonce1.json annonce2.json ...

couts.json   : le document privé « prive/couts » (tel que lu dans la base de la page)
shopify.txt  : une ligne par choix, « numéro_du_choix quantité [en_attente] »
               en_attente = pièces déjà payées par un client, pas encore commandées au fournisseur
annonce.json : réponse enregistrée de chaque annonce

Affiche ce qui change, puis la liste « quantities » prête pour inventorySetQuantities.
"""
import json, re, sys

BAS = 20  # sous ce nombre, une lettre ou une écriture est à cacher ; la boutique affiche alors le nombre exact
MARGE = 4.50

def resultat(fichier):
    o = json.load(open(fichier))
    corps = max((n.get('body') or '' for n in o.get('network') or []), key=len, default='')
    m = re.search(r'\{.*\}', corps, re.S)
    try:
        r = json.loads(m.group(0))['data']['result']
        return r if 'PRICE' in r and 'SKU' in r else None
    except (AttributeError, KeyError, TypeError, ValueError):
        return None

def nombre(t):
    try:
        return float(re.sub(r'[^\d,.]', '', t or '').replace(',', '.'))
    except ValueError:
        return None

def options(r):
    prix = r['PRICE'].get('skuIdStrPriceInfoMap') or {}
    return {p['skuIdStr']: (nombre((prix.get(p['skuIdStr']) or {}).get('salePriceString')), p.get('skuStock') or 0) for p in r['SKU'].get('skuPaths') or []}

def port(r):
    for o in r.get('SHIPPING', {}).get('originalLayoutResultList') or []:
        b = o.get('bizData') or {}
        if b.get('displayAmount') is not None:
            return float(b['displayAmount'])
    return None

def couts(fichier):
    d = json.loads(open(fichier).read().strip().split('\n')[0])
    return d.get('data', d)

def groupes(o):
    """[(nom du groupe ou None, numéro d'option)] : une option par lettre, par écriture, ou une seule"""
    if 'lettres' in o:
        return [(chr(65 + i), str(int(v[1]) + i)) for v in o['lettres'].values() for i in range(26)]
    if 'lettre' in o:
        return [(chr(65 + i), str(int(o['lettre']) + i)) for i in range(26)]
    if 'choix' in o:
        return [(n, c['sku']) for n, c in o['choix'].items()]
    return [(None, o['sku'])]

def main(a):
    C, avant, change, vus = couts(a[0]), {}, [], set()
    for l in open(a[1]):
        m = l.split()
        if m:
            avant[m[0]] = (int(m[1]), int(m[2]) if len(m) > 2 else 0)
    parAnnonce = {re.search(r'(\d+)\.html', p['lien']).group(1): i for i, p in C['produits'].items()}
    for f in a[2:]:
        r = resultat(f)
        if not r:
            print('ILLISIBLE', f.split('/')[-1], ': relire cette annonce'); continue
        i = parAnnonce.get(str(r['PRICE'].get('productId')))
        if not i:
            print('ANNONCE INCONNUE', r['PRICE'].get('productId')); continue
        vus.add(i)
        P, S, po = C['produits'][i], options(r), port(r)
        if po is not None and abs(po - P['port']) >= .30:
            print(f'{i} PORT {P["port"]:.2f} -> {po:.2f}')
        for v, o in P['options'].items():
            g = [(n, *S.get(s, (None, 0))) for n, s in groupes(o)]
            paire = 2 if 'lettres' in o else 1
            cacher = sorted({n for n, _, q in g if n and q < BAS * paire})
            reste = [q for n, _, q in g if n not in cacher] if cacher else [q for _, _, q in g]
            stock = (min(reste) if reste else 0) // paire
            prix = max((p for _, p, _ in g if p), default=None)
            if prix is None:
                print(f'{i} {v} {o["nom"]} : OPTION DISPARUE')
            elif abs(prix * paire - o['article']) >= .30:
                c = round(prix * paire + (po or P['port']) + C['taxe'], 2)
                print(f'{i} {v} {o["nom"]} ARTICLE {o["article"]:.2f} -> {prix * paire:.2f}, rendu {c:.2f}, prix mini {max(0, (c + MARGE + .25) / .861 - 4.90):.2f}')
            if cacher:
                print(f'{i} {v} A CACHER (sans) :', ', '.join(cacher))
            if v not in avant:
                print(f'{i} {v} absent de shopify.txt'); continue
            q, attente = avant[v]
            neuf = max(0, stock - attente)
            if neuf != q:
                change.append({'inventoryItemId': 'gid://shopify/InventoryItem/' + o['inv'], 'quantity': neuf, 'changeFromQuantity': q})
            if neuf < 200 or neuf != q:
                print(f'{i} {v} {o["nom"]} : {q} -> {neuf}' + (' BAS' if neuf <= BAS else ''))
    manque = [i for i in C['produits'] if i not in vus]
    if manque:
        print('non lus :', ', '.join(manque))
    print(len(change), 'quantité(s) à écrire (ajouter locationId)')
    print(json.dumps(change, separators=(',', ':')))

if __name__ == '__main__':
    main(sys.argv[1:])
