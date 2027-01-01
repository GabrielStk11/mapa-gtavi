# aba Troféus do guia (guia.json) + marcação do que já foi conquistado (progresso.json)
import json,os
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
g=json.load(open(P+'guia.json'));pr=json.load(open(P+'progresso.json'))
B,S,O='bronze','prata','ouro'
# n: (nome pt, nome en, grau, requisito)
T={0:('Vice City cobra caro!','Vice Got a Price!','platina','Conquiste todos os outros troféus.'),
1:('Vivendo no paraíso','Just Like Paradise',B,'Missão "Tá nervoso? Vai pescar".'),2:('Paraíso perdido','Paradise Lost',B,'Concluir o Capítulo 1.'),
3:('T***, rabeta, droga e grana','Ti*s Ass Drug Money',B,'Concluir o Capítulo 2.'),4:('Vice City, baby!','Vice City, Baby!',B,'Concluir o Capítulo 3.'),
5:('No topo do mundo','Top Of The World, Ma',B,'Concluir o Capítulo 4.'),6:('Tem que saber a hora de sair','You Gotta Know When to Get Off',O,'Concluir a última missão.'),
7:('Confia','Trust',B,'Missão "Café da manhã pra viagem".'),8:('Fechando a conta','Break the Bank',B,'Missão "Golpe do cartel".'),
9:('Questões de família','Family Matters',B,'Missão "Brincadeira de criança".'),10:('DWNGRADE','DWNFALL',B,'Missão "Atrações principais".'),
11:('Extraviado','Hi-Jacked',B,'Missão "Turbulência no Aeroporto de Vice City".'),12:('Empoderado','Snow Storm',B,'Missão "Operação glória brutal".'),
13:('Longa estrada','A Long Road',O,'Concluir 100% do jogo.'),14:('Manobras e crânios rachados','Cunning Stunts',S,'Concluir 250 acrobacias.'),
15:('Pau pra toda obra','Master of None',B,'Tentar todos os tipos de atividade uma vez.'),16:('O atirador','The Shootist',S,'Ouro em todos os desafios de estande de tiro.'),
17:('Top Fun','Top Fun',B,'Vencer uma corrida de drones em todos os locais.'),18:('Sempre no corre','Earn Cash, Not Kudos',B,'Vencer 20 corridas diferentes.'),
19:('Pega na minha vara','Baited My Tackle',B,'Derrotar o Cal num desafio de pesca.'),20:('Meia-lua e soco','Stick Fiddler',B,'Concluir um jogo de fliperama.'),
21:('Rumo à reabilitação','Road to Rehabilitation',B,'Última missão da Andy.'),22:('Não foi acidente de barco','This Was No Boat Accident',B,'Última missão do Kenton.'),
23:('Estrada solitária','The Lone Rider',B,'Última missão do Billy.'),24:('Estranhos e doidos','Strangers & Freaks',S,'Concluir 8 linhas de missões de desconhecidos.'),
25:('Oferta e procura','Supply & Demand',B,'Última missão do Randy.'),26:('Spin On This!','Spin On This!',B,'Última missão do Tyrone.'),
27:('Pensamentos positivos','Positive Mental Attitude',B,'Meditar em todos os locais de meditação.'),28:('Presa fácil','Fair Game',B,'Caçar um animal notável para o Bret.'),
29:('Não toca no meu baralho','Don’t Touch My Deck',S,'Completar 3 conjuntos de cartas colecionáveis.'),30:('Só no WAiNK','You WAiNKer!',S,'Usar o WAiNK IT em 100 locais.'),
31:('Só mais uma coisa','One Last Thing',B,'Concluir 50 desafios.'),32:('Pressão a dois','Hot Together',B,'Despistar 4 estrelas com o parceiro.'),
33:('Banho de loja','Retail Therapy',B,'Roubar 3 lojas seguidas com o parceiro sem perder o nível de procurado.'),34:('Autos achados','Whip It Good',B,'Descobrir 100 veículos.'),
35:('Pontaria focada','Gunslinger',B,'Matar 5 inimigos num único uso do Foco de Combate.'),36:('Prenda-me se for capaz','Catch Me If You Can',B,'Decolagem improvisada no aeroporto de Vice City.'),
37:('Tanquinho invejável','Challenging Tank',B,'Roubar um tanque Rhino.'),38:('Mão leve','Sneakthief',B,'Roubar uma joalheria sem ser detectado.'),
39:('Sacou, vazou','Maximum Withdrawal',S,'Roubar 5 caixas-fortes de banco e escapar.'),40:('Jogada ensaiada clássica','A Classic Blitz Play',B,'Roubar um carro-forte e escapar.'),
41:('O Estado da Curtição','The Goodtime State',B,'Explorar toda Leonida.'),42:('Fazendo a limpa','Pest Control',B,'Roubar uma operação ilegal de cada gangue.'),
43:('No início...','In The Beginning…',B,'Tomar um coquetel com vista em Ocean Beach.'),44:('Infração capital','Capital Offense',B,'Sair de uma concessionária quebrando tudo.'),
45:('Bora pro boliche','Let’s Go Bowling',B,'Fazer tudo na pista de boliche da Kolt & Associates.'),46:('Recorde pessoal','Personal Best',B,'Força máxima com o Jason e a Lucia.'),
47:('Melhor fazer do que falar','Actions Speak Louder',B,'Fazer 500 ações que mexem no perfil criminoso.'),48:('Azar, eu acho','Bad Luck, I Guess',B,'Roubar de novo a Payday Loans com a Lucia.'),
49:('A verdade está lá fora','The Truth Is Out There',B,'Encontrar o OVNI.'),50:('Strike','Ten Pin',B,'Derrubar 10 pessoas com golpes passando de moto ou bicicleta.'),
51:('Lavou, tá novo','Dime on the Dollar',B,'Ganhar $250.000 lavando cédulas marcadas.'),52:('Eu mereço','Treat Yo Self',B,'Gastar $100.000 em lojas.'),
53:('Tudo reservado','Little Boxes',B,'Comprar todas as garagens.'),54:('Tá na mão','On the Spot',B,'Registrar 10 veículos no Scooter Bros.')}
JA=[*range(1,13),18,20,21,23,25,26,32,34,36,38,39,40,41,46,48,51,52,53,54]
assert len(JA)==29 and len(T)==55
R,M,L='rapido','medio','longo'
# dicas do que falta: ritmo, progresso visto em 27/12, passos, botões (id do ponto, 'so:categoria' ou 'rota:id')
D={
43:(R,'',['Suba de elevador no Ocean View, em Ocean Beach, até o Rooftop Bar.','Compre um **Apple Martini** ($10).','Beba em pé, do lado do balcão.'],[('Rooftop Bar',1091486)]),
50:(R,'',['Pegue uma moto ou bicicleta e vá pra areia de Vice Beach, de dia.','Passe devagar perto das pessoas, mire com o analógico e chute com [X].','Acerte **10 em 60 segundos**.'],[('Vice Beach',9000538)]),
44:(R,'',['Vá ao showroom da Sunrise Premium Autos, no Southside.','Clone a chave do **Banshee azul** com o Key Cloner. Só vale esse.','Saia de carro **pela vitrine** e continue descendo a rua: o troféu demora um pouquinho.'],[('Showroom',1091167)]),
45:(R,'',['Invada o Kingpin Bowling, em Port Gellhorn.','Pegue os 3 itens: relógio de luxo (escritório sudeste), escopeta única (mesa a nordeste) e o cofre (corredor nordeste, código **0300**).','Fuja da polícia. Dá pra pegar os itens em mais de uma visita.'],[('Kingpin Bowling',1091956)]),
37:(R,'',['Salve antes. Vá à Mile Zero Air Station, a base militar na ilha do sudoeste.','Entre pelo portão ou voe pela rampa perto da entrada sudeste.','Pegue um **Rhino** na parte sul e atire nos inimigos até o troféu sair.'],[('Rampa da base',1089704)]),
53:(R,'87%: falta 1 garagem',['Abra o **Vice City Real Estate** no celular.','Compre a garagem que ainda aparece à venda. São 8 no total.'],[('Ver garagens','so:29062')]),
49:(R,'',['Vá **sozinho** à estrada a noroeste do Starlet Motel, depois das **2h**.','Ache o carro com as luzes piscando. Não tem? Saia de perto e volte.','Siga a trilha, ajude a mulher e leve ela de volta ao carro.'],[('Local do OVNI',9001199)],'Aproveite: é o começo da missão que dá Vida, Fôlego e Foco permanentes. Veja na aba Melhorias.'),
19:(R,'',['O Cal manda mensagem depois da missão do Capítulo 1 em que você conhece ele.','Vá até o ícone roxo de pesca, a oeste de Key Lento.','Vença ele no desafio de pesca.'],[]),
35:(R,'',['Encha o Foco antes (comida, bebida ou banho). Leve adrenalina e uma **escopeta**.','Vá à Irons Building Supply, em Ambrosia, e suba no telhado: os motoqueiros se juntam bem colados.','Mire, ligue o Foco com [LS] + [RS] e derrube **5** antes de acabar.'],[('Irons Building Supply',1091965)],'Polícia, soldado e civil não contam. Salve antes: eles demoram a voltar.'),
33:(R,'',['Leve colete, bombas adesivas e cura. Jogue **com o parceiro**.','Roube 3 alvos seguidos **sem perder as estrelas**. As 3 joalherias do norte de Vice City são o melhor caminho.','Pegue vários itens em cada uma e, se der, estoure o cofre dos fundos.'],[('Joalherias','so:29026')],'Sai uns 30 s depois da terceira. Se não sair, roube uma quarta.'),
20:(M,'',['Na TV de casa, escolha Tenebrae Lux, Street Trash III ou Time Jackers Rewind. Nos fliperamas tem o Bang For Your Buck.','Termine **todas as fases de um deles**. Não precisa dos desafios.'],[('Fliperamas','so:29028')]),
22:(M,'',['Precisa de **3 locais de mergulho** do Kenton entregues e da conversa na loja dele.','Espere ele chamar de novo e passe na loja, em Key Lento, com o **Jason**.','Conclua a última missão, Maritime Dispute.'],[('Loja do Kenton',1090289)],'Pros 100% são 5 dos 7 conjuntos dele.'),
41:(M,'59%',['Pegue um avião.','Sobrevoe tudo que ainda está preto no mapa, inclusive as bordas e o mar.'],[]),
42:(M,'44%: 4 de 9 gangues',['Em Progresso > Gangues, veja quais 5 faltam.','Roube **uma** operação de cada uma que falta. O boliche acima já vale pela Kolt & Associates.'],[]),
15:(M,'44%: 4 de 9 tipos',['Os 9 tipos: pesca, caça, golfe, estande de tiro, sinuca (vencer 1), basquete, videogame, corrida (vencer 1) e acrobacias.','Em acrobacias, faça **uma de cada**: salto, embaixo de ponte, voo de faca e paraquedas.'],[('Sinuca','so:29061'),('Golfe','so:29028')]),
47:(M,'75%: umas 375 de 500',['Sai sozinho enquanto você joga.','Pra acelerar, atropele pedestres e polícia. Cuidado: perfil muito ruim deixa a polícia mais agressiva.'],[]),
18:(M,'40%: 8 de 20',['Faltam **12 corridas diferentes**. Repetir a mesma não conta.','Escolha entre os circuitos e os clubes. Se perder, tente com um carro melhor.'],[('Hit ’n’ Run VC','rota:c29088'),('Gellhorn Raceway','rota:c29091'),('Mud Club','rota:c29086'),('Animal Crackers','rota:c29087')]),
27:(M,'27%: 5 de 18',['Faltam 13. Medite em cada ponto **com o Jason e com a Lucia**: conta 2.','Valem os pontos roxos do mapa. O último fica no topo do Mount Kalaga.'],[('Rota das meditações','rota:c91126')],'Todas juntas também dão Foco permanente.'),
24:(M,'50%: 4 de 8',['Faltam **4 linhas**. As do Kirk são 3 missões: você já está nelas.','Valem também Kyle, Dr. Merle, Freddie, Alvan West, Yago, Papa Audacity e Pilot Pete.'],[('Ver os 8 no mapa','so:92301')],'Andy, Billy, Tyrone, Moses e Yasmani não contam aqui.'),
28:(M,'',['Conheça o Bret com o **Jason**, no Condado de Lummox.','Complete os baralhos de alvo: os 3 últimos têm animais únicos, e **um** já basta.','Mire no ponto fraco com o Foco: ele só aceita em bom estado.'],[('Pontos de caça','so:91132')]),
29:(M,'0%',['Precisa de **3 conjuntos completos**. Os menores: Backyard Wrestling (12) e Delights (18).','O terceiro: o conjunto de 24 ou 25 cartas em que você estiver mais adiantado.','Pode vender as cartas: o progresso não se perde.'],[('Backyard Wrestling','rota:c91102'),('Delights','rota:c29113')],'Pros 100% são 15 dos 18 conjuntos.'),
30:(L,'2%: 2 de 100',['Segure ↑ e aperte [RB] pra escanear.','Valem pontos turísticos, curiosidades, esculturas, outdoors e pichações. Quase todos entram: vá pela rota.'],[('Rota do WAiNK','rota:g27134')]),
17:(L,'0%',['São **14 locais**: vença uma corrida em cada.','Pros 100% precisa das 42, então vale vencer todas de cada lugar de uma vez.'],[('Rota dos drones','rota:c29142')]),
16:(L,'0%',['Ouro em **todos** os desafios: são 42 medalhas em 12 locais.','Faça todos do mesmo local antes de sair. Dois estandes ainda dão Foco permanente.'],[('Rota dos estandes','rota:c29017')]),
14:(L,'2%',['Faça 250 das 397. Pros 100% são 300.','**Embaixo da ponte** é o mais rápido: 202 delas, de helicóptero ou avião.'],[('Rota das pontes','rota:c29060'),('Voo de faca','rota:c29059'),('Saltos','rota:c29019')]),
31:(L,'48%: 24 de 50',['Faltam 26. Muitos saem sozinhos com os outros troféus: deixe pro fim.','Veja a lista na aba Desafios e escolha os mais rápidos.'],[],'Pros 100% são 70 dos 80.'),
13:(L,'72%',['Veja o que falta em Progresso > Estatísticas > 100%.','A aba **100%** do guia mostra quanto precisa de cada coisa.'],[]),
0:(L,'29 de 55',['Sai sozinho quando você pegar os outros 54.'],[]),
}
D[15]=D[15][:3]+([('Sinuca','so:29061'),('Pesca','so:29099'),('Basquete','so:29011'),('Paraquedas','so:29057')],)
for n in JA: D.pop(n,None)  # conquistado não precisa de dica
assert set(D)==set(T)-set(JA), set(T)-set(JA)^set(D)
x=json.load(open(P+'extras.json'));d=json.load(open(P+'dados.json'))
ids={l['id'] for l in d['locais']+x['locais']};cs={str(c['id']) for c in d['categorias']+x['categorias']};rs={r['id'] for r in json.load(open(P+'rotas.json'))['rotas']}
itens=[]
for n in list(D)+JA:
    pt,en,gr,req=T[n];o={'n':n,'t':pt,'en':en,'g':gr,'req':req}
    if n in D:
        r=D[n];o['r']=r[0]
        if r[1]:o['p']=r[1]
        o['passos']=r[2];o['b']=[[a,str(b)] for a,b in r[3]]
        if len(r)>4:o['nota']=r[4]
        for a,b in o['b']:
            assert (b[3:] in cs) if b.startswith('so:') else (b[5:] in rs) if b.startswith('rota:') else int(b) in ids,(n,b)
    itens.append(o)
t={'id':'trofeus','aba':'Troféus','titulo':'Troféus','resumo':'Os que faltam vêm primeiro, dos mais rápidos pros mais longos. Nenhum é perdível.','credito':'Dicas do PowerPyx e de outros guias, conferidas em 27/12/2026. O progresso mostrado é o do seu vídeo desse dia.',
 'blocos':[{'tipo':'trofeus','id':'trofeus','itens':itens},{'tipo':'dicas','itens':[{'t':'Trapaça','txt':'Códigos de trapaça desligam os troféus e o save.'},{'t':'Salve antes','txt':'Use um slot novo antes do tanque, das joalherias e do Foco: se der errado, é só voltar.'}]}]}
g['topicos']=[t]+[a for a in g['topicos'] if a['id']!='trofeus']
json.dump(g,open(P+'guia.json','w'),ensure_ascii=False,indent=2)
pr.pop('so',None);pr.update(versao=pr['versao']+1,mostrar=[],marcados=[f'trofeus:{n}' for n in JA]+[k for k in pr['marcados'] if not k.startswith('trofeus:')])
json.dump(pr,open(P+'progresso.json','w'))
