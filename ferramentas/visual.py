# Monta visual.json (cortes, barbas, maquiagem, unhas, cores, roupas e outfits) e as abas dos salões em extras.json.
# uso: python3 ferramentas/visual.py ferramentas/visual-raw.json     (raw = linhas coletadas do meowdb: tipo|nome|quem|loja|parte|tag|precos|foto|id)
import json, re, sys, collections
rows = json.load(open(sys.argv[1]))
D = json.load(open('dados.json')); X = json.load(open('extras.json'))
pts = [l for l in D['locais'] + X['locais'] if l['id'] not in set(X['remover'])]
titulo = {l['id']: l['t'] for l in pts}

# ---------- lojas e salões -> pontos do mapa ----------
SAL = {'Barnacle Beauties': 1091301, 'L. S. Hair & Beauty': 1091298, 'Hair by Clair': 1091300, "Kurt's Barber Shop": 1091297, "Sara's Unisex Salon": 1091296,
       'Au Courant': 1091293, 'Salon Pérez': 1091290, 'Bellissima Hair Salon': 1091294, 'Salon Belle': 1091291, "Fabiola's Unisex Salon": 1091289, 'Crosstown Cutz': 1091287,
       'Clip & Fade': 1091286, 'Onyx Salon': 1091288, 'Oomph!': 1091285, 'Gabriel Wexler': 1091284, 'A Better You': 1091292, 'Pearl Hair Salon': 1091299, 'Cpt. Starlings Barber': 1091295}
AB = dict(BB='Barnacle Beauties', LS='L. S. Hair & Beauty', HC='Hair by Clair', KB="Kurt's Barber Shop", SU="Sara's Unisex Salon", AC='Au Courant', SP='Salon Pérez', BH='Bellissima Hair Salon',
          SB='Salon Belle', FU="Fabiola's Unisex Salon", CC='Crosstown Cutz', CF='Clip & Fade', ON='Onyx Salon', OO='Oomph!', GW='Gabriel Wexler', BY='A Better You', PH='Pearl Hair Salon', CS='Cpt. Starlings Barber')
CATS = {29042, 29043, 29044, 29045, 29046, 29047, 29041}
NOMES = {'Wonder Whale': 'A Baleia Maravilha', 'We Have Shoes': 'WHS', 'Nifty Threads': 'Nifty Threads Island Wear', 'Little Cuba Souvenirs': 'Little Cuba Souvenir Store'}
lojas = {}
def loja(p):
    if p in lojas: return
    if p in SAL: ids = [SAL[p]]
    else:
        alvo = NOMES.get(p, p)
        ids = [l['id'] for l in pts if l['c'] in CATS and (l['t'] == alvo or l['t'].startswith(alvo + ' - '))]
    e = {'ids': ids}
    if ids: e['n'] = titulo[ids[0]].split(' - ')[0]
    if p in ("Sara's Unisex Salon", 'Stock 305'): e['ue'] = 1
    lojas[p] = e

# ---------- cabelos: em português (para ler e buscar) ----------
PT = {
 'Straight Bob': 'chanel liso', 'Short Straight Ponytail': 'rabo de cavalo curto e liso', 'Wavy Topknot': 'coque alto ondulado', 'Wavy Ponytail': 'rabo de cavalo ondulado',
 'Straight High Ponytail': 'rabo de cavalo alto e liso', 'Long Straight Ponytail': 'rabo de cavalo longo e liso', 'Sleek Bun': 'coque liso', 'Braided Cornrows': 'tranças nagô', 'Straight Classic': 'liso clássico solto',
 '90s Beachy Waves': 'ondas praianas anos 90', 'Beachy Waves': 'ondas praianas', 'Bun & Asymmetrical Side Fringe': 'coque com franja lateral', 'Bun & Forehead Curl': 'coque com cachinho na testa',
 'Buzz Cut': 'raspado', 'Cecilia Chop': 'corte curto repicado', 'Choppy Mullet': 'mullet repicado', 'Clasped Bun & Wavy Bangs': 'coque preso com franja ondulada', 'Curly High Bun & Center Part': 'coque alto cacheado, repartido no meio',
 'Curly Pixie Cut': 'pixie cacheado', 'Dutch Braid Cornrows': 'nagô com trança holandesa', 'Dutch Braids': 'tranças boxeadoras', 'Dutch Braids & Tied Headband': 'tranças boxeadoras com faixa amarrada',
 'Flicked Bob & Top Braids': 'chanel virado com trancinhas', 'French Braid Updo': 'preso com trança embutida', 'Goddess Box Braids': 'box braids longas com cachos', 'High Loose Bun & Wavy Framing': 'coque alto solto com mechas',
 'High Pinned Bun & Wavy Framing': 'coque alto preso com mechas', 'High Ponytail & Loose Strands': 'rabo alto com fios soltos', 'High Top Knot & Bangs': 'coque alto com franja', 'High Top Ponytail & Baby Hair': 'rabo bem alto com baby hair',
 'Long Bangs Pixie Cut': 'pixie com franja longa', 'Long Braided Cornrows': 'nagô longa', 'Long Curly Ponytail': 'rabo de cavalo longo cacheado', 'Long High-Volume Center Part': 'longo com volume, repartido no meio',
 'Long Straight & Loose Bun': 'longo liso com coquinho', 'Long Wavy & Choppy Bangs': 'longo ondulado com franja repicada', 'Long Wavy & Loose Bun': 'longo ondulado com coquinho', 'Long Wavy & Side Braids': 'longo ondulado com tranças laterais',
 'Long Wavy Side Part': 'longo ondulado, repartido de lado', 'Loose Bun & Stray Curls': 'coque solto com cachos', 'Messy Ponytail & Bangs': 'rabo bagunçado com franja', 'Shaggy Ear Tuck': 'repicado atrás da orelha',
 'Short Ponytail & Bangs': 'rabinho curto com franja', 'Short Slick Back': 'curto puxado para trás', 'Short Undercut High Ponytail': 'rabo alto com lateral raspada', 'Shoulder Length Swept Back': 'médio jogado para trás',
 'Shoulder Length Textured Bob': 'chanel médio texturizado', 'Shoulder Length Wavy Side Part': 'médio ondulado, repartido de lado', 'Side Part Curly Bob': 'chanel cacheado de lado', 'Sleek Braided Cornrows': 'nagô bem lisa',
 'Spiky Bun': 'coque espetado', 'Spiky Twin Buns': 'dois coques espetados', 'Straight Lob': 'chanel longo liso', 'Straight Lob & Wide Headband': 'chanel longo com faixa larga', 'Straight Middle Part Clipped': 'liso no meio com presilhas',
 'Straight Side Ponytail & Clip': 'rabo lateral liso com presilha', 'Straight Side Ponytail & Pin': 'rabo lateral liso com grampo', 'Thick Cornrows & Low Bun': 'nagô grossa com coque baixo', 'Top Knot & Hair Tie': 'coque alto com lenço',
 'Top Knot & Twist Framing': 'coque alto com torcidinhos', 'Tousled Lob & Bangs': 'chanel longo bagunçado com franja', 'Twin Bun & Headband': 'dois coques com faixa', 'Twin Bun & Tied Headband': 'dois coques com faixa amarrada',
 'Undercut Curly Bob': 'chanel cacheado com lateral raspada', 'Undercut Pixie Cut': 'pixie com lateral raspada', 'Voluminous Curls': 'cachos volumosos', 'Voluminous Curly Lob': 'chanel longo cacheado volumoso',
 'Wavy High Ponytail': 'rabo alto ondulado', 'Wavy High Ponytail & Braids': 'rabo alto ondulado com tranças', 'Wavy Pixie Cut': 'pixie ondulado', 'Wavy Side Part & Black Pin': 'ondulado de lado com grampo preto', 'Wavy Side Part & Gold Pin': 'ondulado de lado com grampo dourado',
 'Black Ear Web Buzz Cut': 'raspado com teia na orelha', 'Floral Bun & Wavy Framing': 'coque florido com mechas onduladas', 'High Bun & MyMy Clip': 'coque alto com presilha MyMy', 'Lilac-Brown 90s Beachy Waves': 'ondas anos 90 lilás e castanho',
 'Pixie Cut': 'pixie', 'Rose High Twin Buns': 'dois coques altos rosa', 'Spiky Bun & Framing': 'coque espetado com franja', 'Platinum-Pink Ombré Straight Lob': 'chanel longo platinado com rosa',
 '90s Preppy': 'mauricinho anos 90', 'Backswept Mullet': 'mullet para trás', 'Backswept Spiky': 'espetado para trás', 'Beaded Cornrows Fade': 'nagô com miçangas e degradê', 'Braided Cornrows Top Knot': 'nagô com coque',
 'Caesar Cut': 'corte César, franja curta', 'Close Sides Tousled Quiff': 'topete bagunçado, lateral baixa', 'Cornrows Fade': 'nagô com degradê', 'Crew Cut': 'militar', 'Crew Cut & Light Spikes': 'militar com pontinhas', 'Faux Hawk': 'moicano falso',
 'Flat Top': 'topo reto', 'Flat Top Mullet': 'mullet de topo reto', 'Flowing Off-Center Part': 'médio solto, risca fora do meio', 'French Crop': 'french crop', 'Front Swept Textured Faux Hawk': 'moicano falso texturizado para a frente',
 'High Fade Side Swept': 'degradê alto jogado de lado', 'Induction Cut': 'máquina zero', 'Layered Flow': 'longo em camadas', 'Long Slick Back': 'longo puxado para trás', 'Long Straight Ear Tuck': 'longo liso atrás da orelha',
 'Long Straightened': 'longo escorrido', 'Long Wavy Ear Tuck': 'longo ondulado atrás da orelha', 'Messy Fringe Side Swept': 'franja bagunçada de lado', 'Messy Mullet': 'mullet bagunçado', 'Mid Fade Mohawk': 'moicano com degradê médio',
 'Mid Length Slick Back': 'médio puxado para trás', 'Mid Length Wavy Ear Tuck': 'médio ondulado atrás da orelha', 'Mullet Faux Hawk': 'moicano falso com mullet', 'Shaggy Mullet': 'mullet repicado', 'Shaggy Rock Star': 'roqueiro repicado',
 'Shaggy Side Fringe': 'franja repicada de lado', 'Shaved Close Mohawk': 'moicano com lateral raspada', 'Short Undercut Pompadour': 'pompadour curto com undercut', 'Side Part Curtains': 'cortina repartida de lado', 'Skin Fade Buzz Cut': 'raspado com degradê',
 'Skinny Box Braids': 'box braids finas', 'Skullet': 'careca em cima, comprido atrás', 'Slick Back Ear Tuck': 'para trás, atrás da orelha', 'Spiky Fringe Flick': 'franja espetada', 'Straight Quiff': 'topete liso', 'Straight Rear Knot': 'liso com coque atrás',
 'Straight Side Part': 'liso repartido de lado', 'Surf Center Part': 'surfista, repartido no meio', 'Textured Bed Head': 'bagunçado de quem acordou', 'Textured Caesar Cut': 'César texturizado', 'Textured Spiky': 'espetado texturizado',
 'Tied Box Braids': 'box braids amarradas', 'Tousled Caesar Cut': 'César bagunçado', 'Tousled Quiff': 'topete bagunçado', 'Undercut Side Part Quiff': 'topete de lado com undercut', 'Undercut Slick Back': 'para trás com undercut',
 'Undercut Top Knot': 'coque samurai com undercut', 'Wavy Center Part': 'ondulado repartido no meio', 'Wavy Mullet': 'mullet ondulado', 'Wavy Slick Back': 'ondulado para trás', 'Zigzag Cornrows': 'nagô em zigue-zague',
 'Blonde-Brown Side Part Curtains': 'cortina loiro-castanho', 'Green & Red Shards Buzz Cut': 'raspado com triângulos verdes e vermelhos', 'Light Blonde Wavy Spikes': 'espetado ondulado loiro', 'Platinum Undercut Mullet': 'mullet platinado com undercut',
 'Rainbow Leopard Buzz Cut': 'raspado de oncinha arco-íris', 'Red Braided Cornrows Top Knot': 'coque com trancinhas vermelhas', 'Rose Buzz Cut': 'raspado rosa'}
PADRAO = {'L': dict(zip(['Straight Bob', 'Short Straight Ponytail', 'Wavy Topknot', 'Wavy Ponytail', 'Straight High Ponytail', 'Long Straight Ponytail', 'Sleek Bun', 'Braided Cornrows', 'Straight Classic'], [75, 72, 65, 52, 63, 80, 77, 95, 69])),
          'J': dict(zip(['Buzz Cut', 'Caesar Cut', 'Crew Cut', 'Straight Quiff', 'Messy Fringe Side Swept', 'Wavy Slick Back', 'Shaggy Side Fringe', 'Straight Side Part', 'Long Slick Back'], [35, 34, 38, 46, 52, 66, 44, 55, 63]))}
# revista (WAiNK): corte -> ponto do mapa
REV = {'L': {'High Bun & MyMy Clip': 9000941, 'Black Ear Web Buzz Cut': 9000962, 'Lilac-Brown 90s Beachy Waves': 9000971, 'Floral Bun & Wavy Framing': 9000973, 'Pixie Cut': 9003448, 'Spiky Bun & Framing': 9003454, 'Rose High Twin Buns': 9003455},
       'J': {'Red Braided Cornrows Top Knot': 9000924, 'Light Blonde Wavy Spikes': 9000968, 'Rose Buzz Cut': 9003450, 'Rainbow Leopard Buzz Cut': 9003452, 'Platinum Undercut Mullet': 9003456, 'Green & Red Shards Buzz Cut': 9003459, 'Blonde-Brown Side Part Curtains': 9003461}}
REVB = {'Square Goatee': 9000922, 'Cowboy Horseshoe Mustache': 9000947, 'Mutton Chops': 9003445, 'Lumberjack': 9003449, 'Van Dyke': 9000977, 'Hipster Mustache': 9003458}
PACOTE = {'Voluminous Curly Lob', 'Layered Flow'}
# o que os outros guias dizem (keengamer, games.gg, ezg / keengamer, space4games): salão -> quantos guias citam
OUTROS = {'L': [
 {'Flicked Bob & Top Braids': 'BB', 'Beachy Waves': 'BB', '90s Beachy Waves': 'BB', 'Long Wavy & Side Braids': 'BB', 'Top Knot & Twist Framing': 'BB', 'French Braid Updo': 'BB', 'Twin Bun & Headband': 'BB', 'Long Wavy Side Part': 'LS', 'Short Ponytail & Bangs': 'LS', 'Messy Ponytail & Bangs': 'LS', 'High Ponytail & Loose Strands': 'LS', 'Straight Middle Part Clipped': 'BB HC', 'Long Wavy & Loose Bun': 'HC GW ON SB', 'Wavy High Ponytail & Braids': 'HC CF AC', 'Curly High Bun & Center Part': 'HC CF AC', 'Wavy High Ponytail': 'HC OO SU', 'High Loose Bun & Wavy Framing': 'HC AC', 'Bun & Asymmetrical Side Fringe': 'HC', 'Wavy Pixie Cut': 'CS KB', 'Shoulder Length Swept Back': 'CS SP LS', 'Tousled Lob & Bangs': 'CS KB SU', 'Long Braided Cornrows': 'CS FU', 'Dutch Braids': 'CS CC', 'Choppy Mullet': 'KB', 'Shaggy Ear Tuck': 'KB SU', 'Curly Pixie Cut': 'CC SP', 'Goddess Box Braids': 'CC', 'High Top Ponytail & Baby Hair': 'CC GW', 'Bun & Forehead Curl': 'CC ON', 'Shoulder Length Wavy Side Part': 'AC', 'Long High-Volume Center Part': 'AC', 'Straight Side Ponytail & Clip': 'AC', 'Loose Bun & Stray Curls': 'AC', 'Straight Lob & Wide Headband': 'AC', 'Clasped Bun & Wavy Bangs': 'GW', 'Wavy Side Part & Gold Pin': 'OO', 'Long Wavy & Choppy Bangs': 'OO', 'Voluminous Curls': 'OO', 'Long Straight & Loose Bun': 'CF', 'Spiky Bun': 'CF', 'Spiky Twin Buns': 'CF', 'Side Part Curly Bob': 'SP BY', 'Wavy Side Part & Black Pin': 'SP', 'Straight Lob': 'SP KB', 'Undercut Pixie Cut': 'PH', 'Short Undercut High Ponytail': 'PH', 'Shoulder Length Textured Bob': 'PH', 'Straight Side Ponytail & Pin': 'BY', 'High Top Knot & Bangs': 'BY', 'High Pinned Bun & Wavy Framing': 'ON', 'Long Curly Ponytail': 'FU', 'Thick Cornrows & Low Bun': 'FU', 'Dutch Braids & Tied Headband': 'FU', 'Top Knot & Hair Tie': 'FU', 'Buzz Cut': 'SU', 'Short Slick Back': 'SU', 'Undercut Curly Bob': 'SU', 'Dutch Braid Cornrows': 'SU', 'Sleek Braided Cornrows': 'SU', 'Twin Bun & Tied Headband': 'SU'},
 {'Short Ponytail & Bangs': 'LS BH', 'Wavy High Ponytail': 'HC OO SU', 'French Braid Updo': 'BB LS', 'Clasped Bun & Wavy Bangs': 'GW OO BY', 'Loose Bun & Stray Curls': 'AC GW SB', 'High Loose Bun & Wavy Framing': 'HC AC', 'High Top Ponytail & Baby Hair': 'GW SB FU', 'Curly High Bun & Center Part': 'HC AC FU', 'Bun & Asymmetrical Side Fringe': 'HC ON', 'Bun & Forehead Curl': 'ON CC', 'Long Curly Ponytail': 'FU SB', 'Long Braided Cornrows': 'FU CS', 'Wavy High Ponytail & Braids': 'HC AC OO', 'Goddess Box Braids': 'FU', 'Straight Middle Part Clipped': 'BB HC', '90s Beachy Waves': 'BB SB', 'Beachy Waves': 'BB GW', 'Long Wavy & Loose Bun': 'HC GW ON', 'Long High-Volume Center Part': 'AC OO SB', 'Straight Lob': 'SP BY', 'Shaggy Ear Tuck': 'SU KB', 'Wavy Pixie Cut': 'BH CS', 'Straight Lob & Wide Headband': 'AC ON BY', 'Shoulder Length Swept Back': 'SP LS BH', 'Curly Pixie Cut': 'SP CC', 'Tousled Lob & Bangs': 'LS OO SU', 'Flicked Bob & Top Braids': 'BB LS', 'Side Part Curly Bob': 'SP BY', 'Long Bangs Pixie Cut': 'BH', 'Choppy Mullet': 'KB', 'Dutch Braids': 'CS'},
 {'90s Beachy Waves': 'BB SB', 'Choppy Mullet': 'PH KB', 'Curly High Bun & Center Part': 'HC CF AC', 'Curly Pixie Cut': 'CC SP', 'Dutch Braids': 'CC CS', 'Goddess Box Braids': 'CC FU', 'High Top Ponytail & Baby Hair': 'CC FU', 'Long Braided Cornrows': 'CS FU', 'Long Wavy & Loose Bun': 'HC GW', 'Messy Ponytail & Bangs': 'PH LS', 'Shoulder Length Swept Back': 'PH LS', 'Side Part Curly Bob': 'SP BY', 'Tousled Lob & Bangs': 'CS KB', 'Wavy High Ponytail & Braids': 'CF AC HC', 'Wavy Pixie Cut': 'CS BH', 'Long Bangs Pixie Cut': 'BH'}],
 'J': [
 {'Induction Cut': 'CS CC SP HC CF', 'Skin Fade Buzz Cut': 'CS CC SP', 'Undercut Slick Back': 'CS CC HC CF', 'Shaved Close Mohawk': 'CS CF', 'Mid Length Slick Back': 'CS', 'Short Undercut Pompadour': 'CC SP HC', 'High Fade Side Swept': 'CC SP HC', 'Close Sides Tousled Quiff': 'CC SP', 'Flat Top': 'CC SP', 'Mid Fade Mohawk': 'SP', 'Faux Hawk': 'SP CF', 'Crew Cut & Light Spikes': 'HC CF', 'Braided Cornrows Top Knot': 'CF'},
 {'Close Sides Tousled Quiff': 'CC AC ON SP', 'Faux Hawk': 'PH BH CF SP SU', 'Flat Top': 'CC BH KB LS SP', 'High Fade Side Swept': 'HC AC CC ON SP', 'Induction Cut': 'HC CS CF CC FU GW KB LS ON SP SU', 'Long Straightened': 'PH AC CS GW OO', 'Mid Fade Mohawk': 'KB BH SP', 'Mid Length Slick Back': 'PH CS GW', 'Mid Length Wavy Ear Tuck': 'BB AC GW LS ON', 'Shaved Close Mohawk': 'CS CF SU', 'Short Undercut Pompadour': 'HC CC GW ON SP', 'Skin Fade Buzz Cut': 'BB BH CS CC KB LS SP', 'Undercut Slick Back': 'HC CS CF CC KB ON'}]}

W = {'Lucia': 'L', 'Jason': 'J', '': ''}
def precos(s):
    out = []
    for p in s.split(';'):
        p = p.strip()
        if not p: continue
        m = re.match(r'^(.*?)\s*\$([\d,]+)$', p)
        if m: out.append([m.group(1).strip(), int(m.group(2).replace(',', ''))])
        else: out.append([re.sub(r'\s*·.*$', '', p) if '·' in p else ('' if 'No price' in p else p), None])
    return out
def foto(s): return s.replace('~', 'footage/').replace('/gta6/media/', '')

itens = []
def grupo_cabelo(n):
    n = n.lower()
    for g, ks in [('Tranças', ['braid', 'cornrow']), ('Moicano', ['hawk']), ('Mullet', ['mullet', 'skullet']), ('Coque', ['bun', 'knot']), ('Rabo de cavalo', ['ponytail']),
                  ('Raspado', ['buzz', 'induction', 'crew cut', 'fade']), ('Curto', ['pixie', 'caesar', 'crop', 'quiff', 'flat top', 'pompadour', 'spiky', 'spikes', 'short', 'chop', 'preppy', 'undercut', 'side swept', 'side part', 'fringe']), ('Chanel', ['bob', 'lob'])]:
        if any(k in n for k in ks) and not (g == 'Curto' and ('bob' in n or 'lob' in n or 'long' in n or 'wavy side part' in n)): return g
    return 'Solto'
H = [r for r in rows if r[0] == 'H']
def junta(tag, tipo):
    g = collections.OrderedDict()
    for r in H:
        if r[5] != tag: continue
        g.setdefault((r[1], W[r[2]]), []).append(r)
    for (n, w), rs in g.items():
        if tipo == 'cabelo' and not w: continue
        cor = collections.OrderedDict()
        for r in rs:
            for c, p in precos(r[6]): cor[c] = max(cor.get(c) or 0, p or 0) or None
        fs = list(dict.fromkeys(foto(r[7]) for r in rs if r[7]))
        it = {'n': n, 'w': w, 't': tipo, 'v': [[c, p] for c, p in cor.items() if p or c], 'f': fs[:5]}
        cit = collections.Counter(r[3] for r in rs)
        yield it, set(cit)
ALL = list(SAL)
for p in ALL: loja(p)
def poe(it, viu, so1=()):
    it['l'] = [p for p in ALL if p in viu]
    if so1: it['l1'] = [p for p in ALL if p in so1]
    itens.append(it)
cab = {}
for it, viu in junta('Hairstyle', 'cabelo'):
    n, w = it['n'], it['w']; it['g'] = grupo_cabelo(n); it['pt'] = PT.get(n, '')
    if n in PADRAO[w]:
        it['v'] = [['', PADRAO[w][n]]]; it['s'] = 'padrao'; viu = set(ALL)
    if n in REV[w]: it['m'] = REV[w][n]; it['s'] = 'revista'; viu = set(ALL)
    if n in PACOTE: it['s'] = 'pacote'; it['v'] = []; viu = set(ALL)
    so1 = set()
    if 's' not in it:
        cit = collections.Counter()
        for fonte in OUTROS[w]:
            for a in fonte.get(n, '').split(): cit[AB[a]] += 1
        for p, q in cit.items():
            if p not in viu: (viu if q >= 2 else so1).add(p)
    cab[(w, n)] = it
    poe(it, viu, so1)
for w, f in OUTROS.items():
    for fonte in f:
        for n in fonte: assert (w, n) in cab, (w, n)
for it, viu in junta('Creative style', 'cabelo'):
    it['g'] = 'Desenhado'; it['s'] = 'desenho'; it['pt'] = PT.get(it['n'], ''); poe(it, viu)
for it, viu in junta('Beard', 'barba'):
    it['g'] = 'Bigode' if re.search('mustache|horseshoe|chevron|royale|knocker', it['n'], re.I) else 'Por fazer' if re.search('stubble|growth|shadow', it['n'], re.I) else 'Barba'
    if it['n'] in REVB: it['m'] = REVB[it['n']]; it['s'] = 'revista'; viu = set(ALL)
    elif it['n'] in {'Heavy Growth', 'Medium Growth', 'Light Growth', 'Heavy Stubble', 'Shaped Stubble', 'Smart Stubble', 'Short Stubble', 'Chevron Mustache', "5 O'Clock Shadow"}: it['s'] = 'padrao'; viu = set(ALL)
    poe(it, viu)
for it, viu in junta('Makeup', 'make'):
    it['g'] = 'Maquiagem'
    if any('Free with' in c for c, _ in it['v']): it['v'] = []; it['s'] = 'pacote'
    poe(it, viu)
for tag, g in (('Short Nails', 'Unha curta'), ('Long Nails', 'Unha longa'), ('Special Nails', 'Unha especial')):
    for it, viu in junta(tag, 'unha'):
        it['g'] = g; it['w'] = 'L'; it['v'] = [[c.replace('Short Nails', 'Curta').replace('Long Nails', 'Longa'), p] for c, p in it['v']]
        if any('Free with' in c for c, _ in it['v']): it['v'] = []; it['s'] = 'pacote'
        poe(it, viu)
for tag, g in (('Hair color', 'Cor de cabelo'), ('Facial hair color', 'Cor da barba')):
    for it, viu in junta(tag, 'cor'): it['g'] = g; poe(it, viu)

# ---------- roupas ----------
def grupo(r):
    n, tag, part = r[1].lower(), r[5].lower(), r[4]; s = tag + ' ' + n
    def tem(*k, em=s): return any(x in em for x in k)
    if part == 'Outfits' or tag == 'outfit': return 'Conjuntos'
    if tem('eyewear', 'sunglasses', em=tag): return 'Óculos'
    if tem('mask', 'neckwear', em=tag): return 'Máscaras'
    if tem('jewelry', 'watch', 'bracelet', em=tag): return 'Joias e relógios'
    if tem('hats', 'caps', 'beanie', 'headwear', 'fedora', ' cap', em=tag) or n.endswith(' cap'): return 'Bonés e chapéus'
    if part == 'Footwear' or tem('sneaker', 'boots', 'sandals', 'heels', 'socks', em=tag):
        if tem('boot', 'brogue', 'loafer', 'monk'): return 'Botas e sapatos'
        if tem('sandal', 'slide', 'flip flop', 'heel', 'stiletto', 'court', 'espadrille', 'ballet'): return 'Saltos e sandálias'
        return 'Tênis'
    if tem('bikini', 'swim', 'sarong'): return 'Praia'
    if tem('dress', em=n) and 'shirt' not in tag and 'pants' not in n: return 'Vestidos'
    if tem('bodysuit', 'romper', 'jumpsuit', 'unitard'): return 'Bodies e macacões'
    if tem('skirt', em=n): return 'Saias'
    if tem('shorts', 'cutoff'): return 'Shorts'
    if part == 'Bottoms' or tem('jeans', 'pants', 'leggings', em=tag): return 'Calças'
    if tem('jersey', em=n): return 'Camisas de time'
    if tem('jacket', 'hoodie', 'sweat', 'blazer', 'cardigan', 'shrug', 'bomber', 'gilet', 'windbreaker', 'sweater'): return 'Jaquetas e moletons'
    if tem('t-shirt', em=n) or 't-shirt' in tag: return 'Camisetas'
    if tem('polo', 'blouse', 'flannel') or re.search(r'\bshirt', n): return 'Camisas'
    return 'Tops e regatas'
FEM = re.compile(r'skirt|bikini|bra\b|bralette|stiletto|court shoes|heel|sarong|legging|dress(?! shirt)|flared|bodysuit', re.I)
juntos = collections.OrderedDict()
for r in rows:
    if r[0] != 'C': continue
    w = W[r[2]] or ('L' if 'lucia' in r[7] or FEM.search(r[1]) else 'J' if 'jason' in r[7] else '')
    juntos.setdefault((r[1], w, r[3]), []).append(r)
for (n, w, p), rs in juntos.items():
    # mesma peça sem dono dito: entra junto com a que tem dono
    if not w and ((n, 'L', p) in juntos or (n, 'J', p) in juntos): pass
    cor = collections.OrderedDict()
    for r in rs:
        for c, v in precos(r[6]):
            c = re.sub(r'^[A-Z][\w &\'-]*?: ', '', c)
            cor[c] = max(cor.get(c) or 0, v or 0) or None
    # preço de quem tem GTA+ (10% a menos) misturado com o cheio: fica o cheio
    cheios = {v for v in cor.values() if v}
    for c, v in cor.items():
        for f in cheios:
            if v and f > v and v in (int(f * .9), round(f * .9)): cor[c] = f
    if p == 'Stock 305':  # lá os preços cheios terminam em 0 ou 5
        for c, v in cor.items():
            if v and v % 5: cor[c] = next((f for f in range(v, int(v / .9) + 6) if f % 5 == 0 and int(f * .9) == v), v)
    if p == 'Big Shots': cor = {c: {86: 96, 53: 59}.get(v, v) for c, v in cor.items()}  # conferido no RankedBoost
    fs = list(dict.fromkeys(foto(r[7]) for r in rs if r[7]))
    loja(p)
    it = {'n': n, 'w': w, 't': 'roupa', 'g': grupo(rs[0]), 'v': [[c, v] for c, v in cor.items()], 'f': fs[:3], 'l': [p]}
    if p.endswith('wardrobe') or p == 'Items wheel': it['s'] = 'guarda'
    if p == 'Shop Not Shown': it['s'] = 'semloja'
    itens.append(it)
for i, it in enumerate(itens): it['i'] = i

# ---------- outfits ----------
def acha(w, t, nome, p, cor):
    c = [i for i in itens if i['n'] == nome and i['t'] == t and i['w'] in (w, '') and (p is None or p in i['l'])]
    if cor: c = [i for i in c if any(v[0] == cor for v in i['v'])] 
    if not c: raise SystemExit(f'nao achei {w} {t} {nome} {p} {cor} -> ' + str([(i['n'], i['w'], i['l'], i['v']) for i in itens if i['n'] == nome][:4]))
    c.sort(key=lambda i: i['w'] != w)
    it = c[0]; k = next((k for k, v in enumerate(it['v']) if v[0] == cor), 0) if cor else 0
    return [it['i'], k]
from importlib.machinery import SourceFileLoader
import os
looks = []
for q in SourceFileLoader('l', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'looks.py')).load_module().LOOKS:
    w, nome, txt, pecas = q
    looks.append({'w': w, 'n': nome, 'd': txt, 'p': [acha(w, *(x if len(x) == 4 else x + (None,))) for x in pecas]})
json.dump({'data': '21/12/2026', 'base': 'https://meowdb.com/gta6/media/', 'lojas': lojas, 'itens': itens, 'looks': looks}, open('visual.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# ---------- abas dos salões ----------
BASE = 'https://meowdb.com/gta6/media/'
def rot(it):
    ps = [v[1] for v in it['v'] if v[1]]
    return f"${min(ps)}" if ps else ('grátis no pacote' if it.get('s') == 'pacote' else 'preço não informado')
for p, pid in SAL.items():
    e = X['editar'].setdefault(str(pid), {}); tipo = re.search(r'\*\*Tipo:\*\* ([^\n]+)', e['abas'][0]['d']) if e.get('abas') else None
    abas = []
    for w, nome in (('L', 'Lucia'), ('J', 'Jason')):
        do = [i for i in itens if p in i['l'] and i['w'] in (w,) and i['t'] != 'roupa' and i.get('s') not in ('padrao', 'revista')]
        cor = [i for i in do if i['t'] == 'cor']; ass = [i for i in do if i['t'] == 'cabelo' and i.get('s') is None]; des = [i for i in do if i.get('s') == 'desenho']
        bar = [i for i in do if i['t'] == 'barba']; mk = [i for i in do if i['t'] == 'make']; un = [i for i in do if i['t'] == 'unha']
        lst = lambda t, a: f"**{t}:**\n" + '\n'.join(f"- {i['n']}{' (' + i['pt'] + ')' if i.get('pt') else ''} — {rot(i)}" for i in sorted(a, key=lambda i: i['n'])) if a else ''
        curto = lambda t, a: f"**{t} ({len(a)}):** " + ', '.join(sorted({i['n'] for i in a})) if a else ''
        so1 = [i for i in itens if i['w'] == w and p in i.get('l1', [])]
        partes = [f"**Tipo:** {tipo.group(1)}" if tipo else '', 'Só para quem tem a **Ultimate Edition**.' if p == "Sara's Unisex Salon" else '',
                  lst('Cortes deste salão', ass), lst('Cortes desenhados', des), lst('Barbas', bar), curto('Cores', cor), curto('Maquiagens', mk), curto('Unhas', un),
                  ('**Só um guia cita aqui, não confirmado:** ' + ', '.join(i['n'] for i in so1)) if so1 else '',
                  'Todo salão também tem os 9 cortes padrão e os de revista que você já escaneou.']
        fts = [i for i in ass + des + bar if i['f']]
        abas.append({'n': nome, 'd': '\n\n'.join(q for q in partes if q), 'fu': [BASE + i['f'][0] for i in fts], 'fl': [f"{i['n']} · {rot(i)}" for i in fts]})
    e['abas'] = abas
for p, e in lojas.items():
    for pid in e['ids']: X['editar'].setdefault(str(pid), {})['vis'] = 'salao' if p in SAL else 'loja'
json.dump(X, open('extras.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(itens), collections.Counter(i['t'] for i in itens), collections.Counter((i['g']) for i in itens))
print('sem ponto:', [p for p, e in lojas.items() if not e['ids']], {p: len(e['ids']) for p, e in lojas.items() if p not in SAL})
for w in 'LJ': print(w, 'cortes', sum(1 for i in itens if i['t'] == 'cabelo' and i['w'] == w), 'l1', [(i['n'], i['l1']) for i in itens if i['w'] == w and i.get('l1')])
for l in looks: print(l['w'], l['n'], sum((itens[a]['v'][k][1] or 0) if itens[a]['v'] else 0 for a, k in l['p']))
