# gera rotas.json: ordem mais curta (aprox.) para cada categoria de Coleções/Atividades e alguns grupos
import json,subprocess,sys,os,collections,time
base=sys.argv[1]
d=json.load(open(f'{base}/dados.json')); x=json.load(open(f'{base}/extras.json'))
cats={c['id']:dict(c) for c in d['categorias']+x['categorias']}
for k,v in x.get('grupoDe',{}).items(): cats[int(k)]['g']=v
gr={g['id']:g for g in d['grupos']+x.get('grupos',[])}
sec={s['id']:s for s in d['secoes']}
rm=set(x.get('remover',[]))
L=[dict(l,**x['editar'].get(str(l['id']),{})) for l in [l for l in d['locais'] if l['id'] not in rm]+x['locais']]
por=collections.defaultdict(list)
for l in L: por[l['c']].append(l)
FORA={91131}  # eventos aleatórios: aparecem em qualquer lugar, rota não ajuda
CENTRO=(0.66,-0.53)  # começa pela ponta mais perto do centro de Vice City
def resolver(pts):
  n=len(pts)
  if n<=2: return pts
  R=30 if n<60 else 15 if n<250 else 6
  inp=f"{n}\n"+"\n".join(f"{p['lng']} {p['lat']}" for p in pts)
  out=subprocess.run([os.path.join(os.path.dirname(os.path.abspath(__file__)),'tsp'),str(R)],input=inp,capture_output=True,text=True,check=True).stdout.split('\n')
  ordem=[pts[int(i)] for i in out[0].split()]
  assert sorted(id(p) for p in ordem)==sorted(id(p) for p in pts)
  dist=lambda p:(p['lat']-CENTRO[0])**2+(p['lng']-CENTRO[1])**2
  if dist(ordem[-1])<dist(ordem[0]): ordem.reverse()
  return ordem
rotas=[]
t=time.time()
for cid,c in cats.items():
  g=gr[c['g']]
  if not sec[g['s']].get('conta') or cid in FORA or len(por[cid])<5: continue
  o=resolver(por[cid]); rotas.append({'id':f'c{cid}','nome':c['nome'],'grupo':g['nome'],'cats':[cid],'ordem':[p['id'] for p in o]})
# rotas de grupo: tudo de um grupo numa volta só
for gnome in ['Cartões Colecionáveis','Locais do WAiNK','Acrobacias']:
  gid=[g for g in gr.values() if g['nome']==gnome][0]['id']
  cs=[cid for cid,c in cats.items() if c['g']==gid and por[cid]]
  pts=[p for cid in cs for p in por[cid]]
  o=resolver(pts); rotas.append({'id':f'g{gid}','nome':f'Todos: {gnome}','grupo':gnome,'cats':cs,'ordem':[p['id'] for p in o],'todos':True})
json.dump({'rotas':rotas},open(f'{base}/rotas.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(rotas),'rotas em',round(time.time()-t,1),'s', os.path.getsize(f'{base}/rotas.json')//1024,'KB')
