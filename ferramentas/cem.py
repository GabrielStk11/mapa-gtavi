# aba 100% (contador) no guia + avisos "pros 100%" nas categorias do mapa (extras.json: metas)
import json,os
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
g=json.load(open(P+'guia.json'));x=json.load(open(P+'extras.json'));d=json.load(open(P+'dados.json'));pr=json.load(open(P+'progresso.json'))
COR=[29086,29087,29088,29089,29090,29091];CARTAS=[29112,29113,29114,*range(91101,91116)]
GANG=[*range(29133,29142)];WA=[29065,29066,29067,91148,91149];ACR=[29019,29057,29059,29060]
# chave, nome, precisa, total, cats do mapa que contam sozinhas, nota
A=[('historia','História',1,1,[],'Feita! É metade dos 100%.'),
('tarefas','Tarefas opcionais',100,0,[],'Missões secundárias, entregas, meditação, pesca e desconhecidos.'),
('gangue','Operações de gangue',39,39,GANG,'Todas. Precisa levar todos os itens-chave.'),
('bancos','Trabalhos em banco',22,22,[29022,29023],'Todos, com caixas e cofre.'),
('payday','Payday Loans',7,7,[29024],'Todas: balcão e cofre dos fundos.'),
('smash','Joalherias e penhores',34,35,[29025,29026,29027],'Leve o cofre dos fundos também.'),
('lojas','Assaltos a loja',50,91,[29051,29052,29054],'Conveniência, bebidas ou fast food.'),
('cofres','Cofres grandes de banco',8,8,[],''),
('drogas','Drogas vendidas',100000,0,[],'Ao receptador. O que está guardado não conta.'),
('joias','Joias vendidas',100000,0,[],''),
('notas','Notas marcadas vendidas',250000,0,[],'É o mesmo do troféu Lavou, tá novo.'),
('carros','Carros vendidos',200000,0,[],'O Randy paga mais.')]
B=[('corridas','Corridas únicas',30,40,COR,'Repetir a mesma não conta, nem a introdução com o Beau.'),
('ouro-corrida','Ouro nos desafios de corrida',10,13,[29085],'Dá pra pular 3. O da Gellhorn Raceway é o mais difícil.'),
('drones','Corridas de drone',42,42,[29142],'Todas. Também dão o troféu Top Fun.'),
('acrobacias','Acrobacias',300,397,ACR,'O troféu sai com 250.'),
('desafios','Desafios',70,80,[],'Marque na aba Desafios. O troféu sai com 50.'),
('basquete','Cestas de basquete',90,100,[29011],'Cestas diferentes.'),
('tiro','Ouro no estande de tiro',42,42,[],'Todos. Também dão o troféu O atirador.'),
('sinuca','Adversários de sinuca',5,7,[],''),
('golfe','Minigolfe',2,3,[29015],'Golfe normal não conta.'),
('games','Videogames jogados',4,4,[],'Basta abrir cada um. O troféu pede terminar um.'),
('bret','Baralhos do Bret',15,15,[],'Todos, com o Jason.'),
('cartas','Coleções de cartas',15,18,[],'Coleções inteiras. O troféu sai com 3.'),
('waink','WAiNK escaneados',100,110,WA,'O mesmo do troféu.'),
('sub','Descobertas subaquáticas',33,33,[91146],'Todas.'),
('kenton','Conjuntos do Kenton',5,7,[],''),
('revistas','Revistas, livros e HQs',30,34,[],''),
('meditacao','Meditações',15,18,[],'**Mas o troféu pede as 18.** Cada ponto conta 2: Jason e Lucia.'),
('flamingos','Flamingos de cocaína',100,125,[91119],'Só os de bico preto e branco.'),
('playlists','Playlists únicas',2,2,[],''),
('estilos','Estilos descobertos',70,79,[],'')]
C=[('modelos','Veículos descobertos',200,277,[],'Barcos, motos e aeronaves contam; a aba Distintos não. O que mais falta pra você: barcos (14), carros potentes (8), caminhões (8), militares (6) e motos (6).'),
('armas','Armas padrão achadas',50,66,[],''),('animais','Animais estudados',100,255,[],'Basta olhar com o binóculo.')]
assert len(A+B+C)==35
def lin(q): return [dict(k=k,n=n,p=p,t=t,c=c,nota=o,**({'u':'$'} if p>=100000 else {}),**({'conj':CARTAS} if k=='cartas' else {})) for k,n,p,t,c,o in q]
t=next(t for t in g['topicos'] if t['id']=='cem')
dicas=[b for b in t['blocos'] if b['tipo']=='dicas'][0]
t.update(titulo='O que falta pros 100%',resumo='O necessário pra cada coisa, já sem o que dá pra pular. O que você marca no mapa soma sozinho; o resto, ajuste no + e no −.',
 credito='Números do PowerPyx, conferidos em outros guias em 27/12/2026.',
 blocos=[{'tipo':'cem','grupos':[['Exploração e atividades',lin(B)],['História e tarefas',lin(A)],['Descobertas',lin(C)]]},dicas])
g['topicos']=[a for a in g['topicos'] if a['id'] in('trofeus',)]+[t]+[a for a in g['topicos'] if a['id'] not in('trofeus','cem')]
de=next(a for a in g['topicos'] if a['id']=='desafios')
de['blocos']=[{'tipo':'soma','pre':'des-','total':80,'metas':[[50,'troféu'],[70,'100%']]}]+[b for b in de['blocos'] if b['tipo']!='soma']
# avisos no mapa: por grupo (g) e por categoria (c)
x['metas']={'g': {'27136': 'faça só 30 das 40 corridas e 10 ouros dos 13 desafios. Drones, os 42', '27127': 'são 397, faça só 300', '27134': 'são 110, faça só 100', '27138': 'são 18 coleções, complete só 15', '27140': 'precisa das 39'}, 'c': {'29011': 'são 100, faça só 90', '91119': 'são 125, faça só 100', '29085': 'são 13, faça só 10 (de ouro)', '29142': 'precisa das 42', '91146': 'precisa das 33', '29015': 'são 3, faça só 2', '29061': 'são 7 adversários, vença só 5', '29017': 'precisa de ouro em tudo', '29028': 'basta jogar', '91126': 'são 18, faça só 15 (mas o troféu pede as 18)', '29022': 'precisa de todos', '29023': 'precisa de todos', '29024': 'precisa de todas'}}
x['cem']=sorted({*COR,29085,29142,*ACR,29011,29017,29061,29015,29028,91132,*CARTAS,*WA,91146,91117,29093,29120,91124,91125,91126,91119,29143,29183,*GANG,29022,29023,29024,29025,29026,29027})
ids={c['id'] for c in d['categorias']+x['categorias']};assert set(x['cem'])<=ids
# mínimos que os troféus já provam
pr.update(versao=pr['versao']+1,cem={'historia':1,'corridas':20,'notas':250000,'waink':2,'meditacao':5,'desafios':24,'cofres':5,'modelos':194})
json.dump(g,open(P+'guia.json','w'),ensure_ascii=False,indent=2)
json.dump(x,open(P+'extras.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(pr,open(P+'progresso.json','w'))
