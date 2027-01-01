#!/usr/bin/env python3
"""Tient le stock de la boutique au nombre près.

1. Quelles annonces relire maintenant ?
   python3 -I stock.py couts.txt            (--ouverte si la boutique est en ligne, --tout pour toutes)

2. Comparer, puis savoir quoi écrire dans Shopify et dans « prive/couts »
   python3 -I stock.py couts.txt shopify.txt annonce1.json annonce2.json … --lieu=NUMERO

couts.txt    : le document privé « prive/couts », tel que lu dans la base de la page
shopify.txt  : une ligne par choix, « numéro_du_choix quantité [en_attente] »
               en_attente = pièces d'une commande ouverte, pas encore commandées au fournisseur
annonce.json : réponse enregistrée d'une annonce
"""
import datetime, json, re, sys

CACHE = 20     # une lettre ou une écriture sous ce nombre est retirée du choix
MINCE = 50     # sous ce nombre, il est temps de changer de fournisseur
MARGE = 6.00   # ce qui doit rester au moins par vente

def resultat(fichier):
    try:
        o = json.load(open(fichier))
        corps = max((n.get('body') or '' for n in o.get('network') or []), key=len, default='')
        r = json.loads(re.search(r'\{.*\}', corps, re.S).group(0))['data']['result']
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
    """[(nom ou None, numéro d'option)] : une option par lettre, par écriture, ou une seule"""
    if 'lettres' in o:
        return [(chr(65 + i), str(int(v[1]) + i)) for v in o['lettres'].values() for i in range(26)]
    if 'lettre' in o:
        return [(chr(65 + i), str(int(o['lettre']) + i)) for i in range(26)]
    if 'choix' in o:
        return [(n, c['sku']) for n, c in o['choix'].items()]
    return [(None, o['sku'])]

def quand(t):
    return datetime.datetime.fromisoformat(t.replace('Z', '+00:00'))

def plan(C, ouverte, tout):
    ici, l = datetime.datetime.now(datetime.timezone.utc), []
    for i, p in C['produits'].items():
        age = (ici - quand(p.get('vu') or C['stock_le'])).total_seconds() / 86400
        m = p.get('min', 0)
        # un peu moins d'un jour, de deux ou de sept : le passage ne tombe jamais pile à la même minute
        if tout or age > (6.8 if not ouverte or m >= 1000 else 1.8 if m > 100 else .8):
            l.append(f'{i} {p["lien"]} (lue il y a {age:.1f} j, mini {m or "?"})')
    print('\n'.join(l) if l else 'Aucune annonce à relire.')

def compare(C, shopify, annonces, lieu):
    avant, change, prive, vus, fusion = {}, [], {}, set(), {}
    for l in open(shopify):
        m = l.split()
        if m:
            avant[m[0]] = (int(m[1]), int(m[2]) if len(m) > 2 else 0)
    parAnnonce = {re.search(r'(\d+)\.html', p['lien']).group(1): i for i, p in C['produits'].items()}
    for f in annonces:
        r = resultat(f)
        if not r:
            print('ILLISIBLE', f.split('/')[-1], ': relire cette annonce'); continue
        i = parAnnonce.get(str(r['PRICE'].get('productId')))
        if not i:
            print('ANNONCE INCONNUE', r['PRICE'].get('productId')); continue
        vus.add(i)
        P, S = C['produits'][i], options(r)
        po = port(r)
        po = P['port'] if po is None or abs(po - P['port']) < .30 else po
        lu = [(v, o, [(n, *S.get(s, (None, 0))) for n, s in groupes(o)], 2 if 'lettres' in o else 1) for v, o in P['options'].items()]
        sans = sorted({n for _, _, g, paire in lu for n, _, q in g if n and q < CACHE * paire})
        nouveau, arts, mini = {}, [], []
        for v, o, g, paire in lu:
            reste = [q for n, _, q in g if not n or n not in sans]
            stock = min(reste, default=0) // paire
            prix = max((p for _, p, _ in g if p), default=None)
            art = o['article']
            if prix is None:
                print(f'{i} {v} {o["nom"]} : OPTION DISPARUE')
            elif abs(prix * paire - art) >= .30:
                art = round(prix * paire, 2)
                nouveau[v] = {'article': art}
            arts.append(art); mini.append(stock)
            if v not in avant:
                print(f'{i} {v} absent de shopify.txt'); continue
            q, attente = avant[v]
            neuf = max(0, stock - attente)
            if neuf != q:
                print(f'{i} {v} {o["nom"]} : {q} -> {neuf}')
                change.append({'inventoryItemId': 'gid://shopify/InventoryItem/' + o['inv'], **({'locationId': 'gid://shopify/Location/' + lieu} if lieu else {}), 'quantity': neuf, 'changeFromQuantity': q})
        art = max(arts)
        cout = round(art + po + C['taxe'], 2)
        if nouveau or po != P['port']:
            # le bijou vendu par deux a aussi un coût pour la paire
            if abs(2 * P['article'] + P['port'] + C['taxe'] - C.get('duo', 0)) < .01:
                fusion['duo'] = round(2 * art + po + C['taxe'], 2)
            print(f'{i} COUT {P["cout"]:.2f} -> {cout:.2f} : prix de vente mini {max(0, (cout + MARGE + .25) / .861 - 4.90):.2f}')
        if min(mini) < MINCE:
            print(f'{i} STOCK MINCE : chercher un autre fournisseur')
        if sans != sorted(P.get('sans') or []):
            print(f'{i} SANS, à écrire dans sa fiche : {json.dumps(sans, ensure_ascii=False)}')
        ici = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
        prive[i] = {'vu': ici, 'min': min(mini), 'sans': sans, **({'port': po, 'article': art, 'cout': cout} if nouveau or po != P['port'] else {}), **({'options': nouveau} if nouveau else {})}
    manque = [i for i in C['produits'] if i not in vus]
    if manque:
        print('non lues :', ', '.join(manque))
    print(f'\nShopify, {len(change)} quantité(s) :')
    print(json.dumps(change, separators=(',', ':')))
    print('\nprive/couts, à fusionner :')
    print(json.dumps({**fusion, 'produits': prive}, ensure_ascii=False, separators=(',', ':')))

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    o = dict((x[2:].split('=', 1) + [''])[:2] for x in sys.argv[1:] if x.startswith('--'))
    if len(a) == 1:
        plan(couts(a[0]), 'ouverte' in o, 'tout' in o)
    elif len(a) > 2:
        compare(couts(a[0]), a[1], a[2:], o.get('lieu'))
    else:
        sys.exit(__doc__)
