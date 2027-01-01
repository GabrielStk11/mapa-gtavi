#!/usr/bin/env python3
"""Aba "Segredos" do guia: easter eggs com passo a passo. Também põe extras.seqDe (ponto -> sequência)
para o cartão do mapa mostrar "Ver a sequência". Rodar de novo regrava tudo; as marcas ficam no aparelho (seq-ID:N),
então não mude a ordem dos passos já publicados."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
LAB = 9002629
S = [
 dict(id='alien', nome='O alienígena', icone='👽', premio='Vida, fôlego e foco pra sempre (Jason e Lucia)', quando='De madrugada, do Capítulo 2 em diante', passos=[
  ('**Abdução:** vá **sozinho**, por volta das 2h. Ache o carro vazio piscando a noroeste do Starlet Motel e siga a trilha.', 9001199, 'Local do OVNI'),
  ('**Sonho:** durma com o mesmo personagem até o sonho vir. Pode levar algumas noites.',),
  ('**Código:** no sonho, conte os tracinhos de luz. São 4 números, de 1 a 4, e **mudam em cada save**. Confira nas notas do celular.',),
  ('**Laboratório:** salve, encha a vida e leve o Jason e a Lucia. É o prédio cercado ao sul de Hamlet, do lado do aeródromo de South Point. O portão é trancado: pule a cerca.', LAB, 'Laboratório'),
  ('**Porta:** digite o código do sonho e desça no elevador. Não entre na porta do meio, tem radiação.',),
  ('**Painel de luzes:** conte os botões da esquerda pra direita e aperte **4, 3, 4, 3, 1**. Depois puxe a alavanca.',),
  ('**Leite:** ponha o leite na máquina, igual no sonho, e pegue o alien na cápsula. Solta um gás venenoso: saia rápido pelo mesmo caminho.',),
  ('||Lá fora começa o tiroteio e o OVNI busca o alien.|| A melhoria cai pros dois.',)]),
 dict(id='portal', nome='Portal pra Vice City antiga', icone='🌀', premio='Camisa do Tommy Vercetti e a moto Malibu Zombie Bobber', quando='Só com o Jason, em até 24 horas do jogo',
  nota='**Zera tudo** se usar viagem rápida ou RydeMe, trocar de personagem, morrer ou ser preso. Vá de helicóptero.', passos=[
  ('**Torre Badger R&D, em Key Lento:** suba, puxe a alavanca do lado da porta e aperte o botão da TV velha.', 9002691, 'Torre'),
  ('**L** – Downtown, perto da academia Zenith: botão **D**', 9002692, 'Subestação 1'),
  ('**IF** – oeste de Balsero, a noroeste da loja do Randy: botão **D**',),
  ('**EI** – Key Lento, a noroeste da loja do Kenton: botão **ponto**', 9002693, 'Subestação 3'),
  ('**S** – norte de Penmarch Isle, Vice Beach: botão **A**',),
  ('**P** – oeste de Bayside, a noroeste do apartamento: alavanca **ponto**',),
  ('**A** – Port Gellhorn, ao norte da loja do Moses: alavanca **A**',),
  ('**SS** – Hamlet, a leste do Ammu-Nation: botão **A**',),
  ('**IN** – noroeste de Gloriana Key: botão **A**',),
  ('**G** – leste de Hamlet, a nordeste do Boone Speedway: alavanca **ponto**',),
  ('**ME** – Gellhorn, a nordeste do autódromo: alavanca **W**',),
  ('**B** – sul de Hamlet, a sudeste do Boone Speedway: alavanca **D**',),
  ('**Y** – norte de Mariana County, ao sul da Breakwater Quarry: alavanca **W**',),
  ('**Reator 2:** depois da mensagem "U-235 REACTOR2 19-06", entre no portal **entre 19h e 6h**.', 9002695, 'Reator 2')]),
 dict(id='navio', nome='Farol e navio fantasma', icone='👻', premio='Faca Amaldiçoada', quando='Das 22h às 4h', passos=[
  ('**Farol de St. Lucia:** chegue depois das 22h, de preferência sozinho, e veja a briga dos fantasmas.', 9002683, 'Farol'),
  ('**Diário:** vá até a casa em ruínas na ilhota a noroeste do farol. Está perto da lareira.', 9002684, 'Casa do diário'),
  ('**Faca:** vá num barco com equipamento de mergulho pro leste do farol. O tempo fecha e o motor para: mergulhe e ache o barco afundado. O detector de metal ajuda.', 9002685, 'Onde mergulhar'),
  ('**Navio fantasma:** volte ao topo do farol depois da 1h e olhe pro nordeste com o binóculo.', 9002683, 'Farol')]),
 dict(id='flush', nome='#NoFlushers: The Final Flush', icone='🚽', premio='Fôlego a mais pra sempre. Conta pro troféu Estranhos e doidos', quando='Qualquer capítulo, sozinho', passos=[
  ('**Cartaz:** escaneie o QR "Stop! Don\'t Flush" com o WAiNK no banheiro de Corsair Key. Responda **TRUTH** na mensagem.', 9000680, 'Cartaz'),
  ('**Frank\'s Waffles, em Tequesta:** vá à noite, fale com o Dr. Merle e responda **00-00-02**.', 9001257, 'Frank\'s Waffles'),
  ('Dirija a van dele até a estação de esgoto em Gloriana Key.', 9003711, 'Estação de esgoto'),
  ('Entre com ele. Se perguntarem se vocês são eletricistas, **minta**.',),
  ('**Painel:** deixe as 3 luzes verdes (a de cima já começa verde: aperte a do meio e a de baixo) e puxe a alavanca.',),
  ('||Aperte o botão vermelho pra dar descarga no Merle e entre você também na câmara antes da segurança chegar.||',),
  ('**Bunker no norte do mapa:** código **3612**. ||Veja quem está lá embaixo.||', 9002674, 'Bunker')]),
 dict(id='bueiros', nome='#NoFlushers: marcas nos bueiros', icone='🕳️', premio='Fecha a trilha das pichações', passos=[
  ('Escaneie com o WAiNK as 15 pichações No Flusher nas calçadas de Vice Beach.', 'so:91148', 'Ver as 15'),
  ('**QG:** a senha é **8554013** (fica no verso do bilhete ao lado do teclado).', 9002093, 'QG'),
  ('Fotografe o endereço no computador e examine tudo.',)]),
 dict(id='russo', nome='Bunkers do Presidente Russo', icone='🏛️', premio='Foco a mais pra sempre, tanque, 2 pistolas, fuzil Cold War 556 e tatuagem', quando='A última parte abre no Capítulo 3', passos=[
  ('**José Bermudez:** fale com o bêbado no memorial Friends of Freedom, em Downtown, e pergunte o que aconteceu de verdade.', 1091669, 'Memorial'),
  ('**Apartamento dele:** NW 4th Ave, em Little Cuba. Escute a gravação.',),
  ('**Bunker 1, Sharktooth Island:** código **010317**. Ligue a energia e mexa na mesa, na gaveta e no telefone.', 9001949, 'Bunker 1'),
  ('**Cofre:** **2975**. Tem a pistola do Russo e a foto com o próximo código.',),
  ('**Bunker 2, Grassrivers:** código **085355**. Aperte o botão da sala de controle pra abrir as portas e pegue o fuzil e o tanque.', 9000768, 'Bunker 2'),
  ('**Lavagem cerebral:** aperte o botão vermelho do painel, entre na sala da TV e sente na cadeira.',),
  ('Dê a volta no corredor e atenda o telefone. Pule o balcão e olhe o **relógio da recepção**.',),
  ('Dê outra volta, pule a janela quebrada e atenda o telefone. Use o Foco no quarto das camas e olhe o relógio de novo.',),
  ('No teclado, digite **090607** e atenda o telefone. No computador: **President / Russo / 0612** e escolha **Find the Source**.',),
  ('Vá ao laboratório, atenda o telefone e olhe o relógio. Volte ao laboratório, veja a foto na parede, pegue a arma e olhe o relógio outra vez.',),
  ('No computador, escolha **Break the Cycle**. ||Passe pela porta vermelha e atire no presidente.||',)]),
 dict(id='inferno', nome='Satanás e o inferno', icone='😈', premio='Escopeta Hellspawn Comshot 12, vida a mais pra sempre, tatuagens e camiseta', quando='Da meia-noite às 4h, sozinho, sem RydeMe', passos=[
  ('**Casa do norte de Port Gellhorn:** fale com os dois caras na garagem e aceite ficar.', 9000586, 'Casa'),
  ('Entre na van quando chamarem pra festa.',),
  ('Na fogueira, segure [LT] e olhe o fogo.',),
  ('||Mate os demônios. A escopeta tem munição infinita lá.||',),
  ('||Na última sala, mate as ondas. Quando a barra do Satanás ficar cinza, atire nele e repita.||',)]),
 dict(id='caranguejo', nome='Laboratório do caranguejo', icone='🦀', premio='SMG Crabshack VF5 e uns $10.000', passos=[
  ('**Posto de pesquisa no Gullet Marsh:** vá de barco (tem jacaré) e religue a energia.', 9000784, 'Posto de pesquisa'),
  ('**Computador:** senha **CLEAVES**. Leia o diário e saia. ||O caranguejo cai em cima de você: escape.||',),
  ('**Cofre:** **0072**.',),
  ('**Casa de barcos:** **0212**. Tem um jet ski pra ir embora.',),
  ('**Karkinos:** cace o caranguejo gigante na ilha de Wetman Bay. Tiro perfeito rende mais.', 9002802, 'Ilha do Karkinos')]),
 dict(id='gato', nome='Gomez, o gato fantasma', icone='🐈', premio='Tatuagem Zombie Deer do Jason e foco por um tempo', quando='À noite, de preferência com o Jason', passos=[
  ('**Grayson:** ache o gato preto **duas vezes** pela cidade. Ele some quando você chega perto.', 9002711, 'Onde o gato aparece'),
  ('**Benson Real Estate:** com o gato visto duas vezes, a porta abre à noite. Escaneie com o WAiNK a revista embaixo da mesa: é a tatuagem.', 9002680, 'Benson'),
  ('Siga o gato pra dentro da mata, ao sul, até o cemitério de bichos. Escaneie o altar com o WAiNK.', 1091684, 'Cemitério'),
  ('Acenda a **única vela apagada**. ||O gato volta a viver e dá pra fazer carinho nele.||',)]),
 dict(id='skunk', nome='Skunk Ape (Kirk)', icone='🦍', premio='Dinheiro e o rifle Mister Mangrove Laird 350. Conta pro troféu Estranhos e doidos', quando='Com o mesmo personagem nas 3 missões', passos=[
  ('**Panfleto:** leia num bar do pântano e ligue pro Kirk.', 9002657, 'Panfleto'),
  ('**1ª missão:** ache o Skunk Ape com ele, à noite.',),
  ('**2ª missão:** ache as 3 efígies.', 9001192, 'Efígies'),
  ('**3ª missão:** chega uns dias depois, à noite, perto do Cottonmouth Lake. ||Não atire dardo no Kirk nem fique parado, senão não ganha nada.||',),
  ('**Extra:** o celular com o vídeo do ataque, na cabana.', 9000585, 'Cabana')]),
 dict(id='turistas', nome='Turistas desaparecidos (Alvan)', icone='📷', premio='Sobe o relacionamento. Conta pro troféu Estranhos e doidos', quando='Do Capítulo 2 em diante', passos=[
  ('**Cartaz:** leia o de Pessoa Desaparecida no escritório do Starlet Motel.', 993002, 'Cartaz'),
  ('Ache os corpos e denuncie todos no disque-denúncia.', 9001180, 'Um deles'),
  ('Ache de onde são as fotos: o galpão pichado em frente à garagem do Moses. Entre pelo buraco do lado.', 9001164, 'Galpão das fotos'),
  ('Volte lá **sozinho**. Se for com os dois, a parte da mina não acontece.',),
  ('||Troque de personagem e salve o parceiro na mina abandonada, perto do Kalaga Reservoir.||', 9001391, 'Mina')]),
 dict(id='possuida', nome='Lucia possuída', icone='🕯️', premio='Só a cena mesmo', passos=[
  ('**Galpão abandonado no norte de Capri:** ache o pentagrama no chão.', 9001210, 'Galpão'),
  ('Desmaie alguém **sem matar**, carregue pra dentro e deite no desenho.',),
  ('O telefone toca: suba até o quarto com tábuas na porta.',),
  ('||Volte pra sala do ritual. Tiro não pega no demônio: pegue os molotovs no canto direito do fundo e queime ele.||',)]),
 dict(id='cavaleiros', nome='Sala dos Quatro Cavaleiros', icone='🐎', premio='Faca Tallaloko e $67.200', passos=[
  ('**Cabana na margem oeste do Lake Tallaloko:** suba e digite **7304** na porta trancada.', 9001927, 'Cabana'),
  ('Pegue a faca e o dinheiro da caixa.',)]),
 dict(id='cachorro', nome='O cachorro do jet ski', icone='🐕', premio='Uns $1.200 e óculos de sol', quando='À noite', passos=[
  ('Nade pra longe da costa até ouvir um latido.', 9002682, 'Onde nadar'),
  ('Siga o cachorro até a praia escondida e brinque com eles.', 9002706, 'Praia dos cachorros')]),
]
# ordem da tela: o que dá melhoria pra sempre ou conta pro troféu vem primeiro
ORDEM = ['alien','flush','russo','inferno','skunk','turistas','navio','portal','caranguejo','gato','cavaleiros','possuida','cachorro','bueiros']
S.sort(key=lambda s: ORDEM.index(s['id']))

def grava(nome, d, **k): (R / nome).write_text(json.dumps(d, ensure_ascii=False, **k), encoding='utf-8')
x = json.loads((R/'extras.json').read_text('utf-8')); d = json.loads((R/'dados.json').read_text('utf-8')); g = json.loads((R/'guia.json').read_text('utf-8'))
ids = {l['id'] for l in d['locais'] + x['locais']} - set(x['remover'])
seq = {}; blocos = []
for s in S:
    itens = []
    for n, p in enumerate(s['passos']):
        i = {'txt': p[0]}
        if len(p) > 1:
            i['ir'] = str(p[1]); i['rot'] = p[2]
            if isinstance(p[1], int):
                assert p[1] in ids, p
                seq.setdefault(str(p[1]), [s['id'], s['nome'], n + 1, len(s['passos'])])
        itens.append(i)
    blocos.append({k: s[k] for k in ('id','nome','icone','premio','quando','nota') if k in s} | {'passos': itens})
x['seqDe'] = seq
x['editar'][str(LAB)] = {'t': 'Laboratório do Alienígena', 'cod': 'os 4 números do seu sonho (mudam em cada save)', 'd': """**Onde:** prédio abandonado e cercado ao sul de Hamlet, do lado do aeródromo de South Point. O jogo não marca.

**Antes:** faça a abdução e durma até vir o sonho com o código. Salve, encha a vida e **leve o Jason e a Lucia**.

**Passo a passo:**
1. Pule a cerca. Se a porta não abrir, suba a escada e entre pelo telhado.
2. No teclado, ponha **os 4 números do seu sonho** (estão nas notas do celular) e desça no elevador.
3. No painel de luzes, conte os botões da esquerda e aperte **4, 3, 4, 3, 1**. Puxe a alavanca.
4. Ponha o leite na máquina, igual no sonho, e pegue o alien.
5. Saia rápido pelo mesmo caminho: solta um gás venenoso. ||Lá fora tem tiroteio até o OVNI buscar ele.||

**Não entre na porta do meio:** tem radiação.

**Recompensa:** vida, fôlego e foco a mais, pra sempre."""}
t = {'id': 'segredos', 'aba': 'Segredos', 'titulo': 'Segredos passo a passo',
     'resumo': 'Os easter eggs que têm ordem certa. Toque num pra abrir e vá marcando.',
     'credito': 'Dados de GTABase, Fextralife, Shacknews, VGC e TheClick.', 'blocos': [{'tipo': 'seqs', 'itens': blocos}]}
g['topicos'] = [q for q in g['topicos'] if q['id'] != 'segredos']
g['topicos'].insert(next(n for n, q in enumerate(g['topicos']) if q['id'] == 'cem') + 1, t)
for q in g['topicos']:   # troféu do OVNI leva também ao laboratório
    if q['id'] == 'trofeus':
        for i in q['blocos'][0]['itens']:
            if i['n'] == 49: i['b'] = [['Local do OVNI', '9001199'], ['Laboratório', str(LAB)], ['Ver a sequência', 'seq:alien']]
    if q['id'] == 'melhorias':
        for b in q['blocos']:
            for i in b.get('itens', []):
                if i.get('marca') == 9001199: i['pins'] = [q2 for q2 in i['pins'] if q2[0] != LAB] + [[LAB, 'Laboratório']]
grava('extras.json', x, separators=(',', ':')); grava('guia.json', g, indent=2)
print(len(S), 'sequências,', len(seq), 'pontos ligados')
