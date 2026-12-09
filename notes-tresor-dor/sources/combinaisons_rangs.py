import sys,re,itertools
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import rows
B=dict(rows.B); order=rows.order
B["DES PAROLES EN L'AIR"]=["Ici le premier a laissé sa trace","trouveras le et ne le quitteras pas","lui et son illustre maison"]
B["LE FEU SOUS LA GLACE"]=[l for l in B["LE FEU SOUS LA GLACE"] if l!="21.53"]+["21 53"]
comp=['mi-chemin','demi-pas','ex-quadra']
def W(l):
    l=l.replace("’","'")
    for c in comp: l=l.replace(c,c.replace('-','§'))
    return [w.replace('§','-') for w in re.findall(r"[A-Za-zÀ-ÿ§]+|\d[\d.]*\d|\d",l)]
ws=[[w for l in B[x] for w in W(l)] for x in order]
stop=set("""de la le les l d un une des du au aux à a et ou où mais si ne n pas que qui il elle tu te t toi lui sa son ses ta ton tes mon ma mes ce cet cette ces en dans sur sous vers pour par sans se s y est es sont était être as a ont ai été plus ici là déjà encore non peu tout tous Ce Il Elle Mon Et Mais Un Des Les De Le La Pour Si Tu Ne Où Qui À A D""".split())
stop|={w.lower() for w in stop}
def content(w): return w.lower() not in stop and not w[0].isdigit()
def get(i,r):  # r>0 from start, r<0 from end
    a=ws[i]
    if r>0 and r<=len(a): return a[r-1]
    if r<0 and -r<=len(a): return a[r]
    return None
solve=[5,4,6,10,2,9,1,7,8,3]; srank=[solve.index(i+1)+1 for i in range(10)]
res=[]
def add(name,ranks):
    wl=[get(i,ranks[i]) for i in range(10)]
    if sum(w is None for w in wl)>1: return
    sc=sum(1 for w in wl if w and content(w))
    res.append((sc,name,' '.join(w or '·' for w in wl)))
# 1 fixed
for r in range(1,41):
    add(f'fixe début {r}',[r]*10); add(f'fixe fin {r}',[-r]*10)
# 2 parity alternation
for a in range(1,21):
    for b in range(1,21):
        if a==b: continue
        for sa in (1,-1):
            for sb in (1,-1):
                add(f'impairs {"déb" if sa>0 else "fin"} {a} / pairs {"déb" if sb>0 else "fin"} {b}',[(sa*a if i%2==0 else sb*b) for i in range(10)])
# 3 diagonals
for k in range(0,31):
    for sgn in (1,-1):
        for step in (1,-1,2,-2):
            for base,lab in ((list(range(1,11)),'livre'),(srank,'parcours')):
                rk=[k+step*base[i] for i in range(10)]
                if min(rk)<1: continue
                add(f'diag {"déb" if sgn>0 else "fin"} k={k} pas={step} {lab}',[sgn*x for x in rk])
# 4 digit keys cyclic (+offset)
keys={'143':[1,4,3],'73412':[7,3,4,1,2],'456':[4,5,6],'2153':[2,1,5,3],'21.53':[21,53],'ordre':solve,'rang':srank,'11/13':[11,13],'13/11':[13,11],'1/3':[1,3],'14/3':[14,3]}
for kn,kv in keys.items():
    for off in range(0,14):
        for sgn in (1,-1):
            add(f'clé {kn} +{off} {"déb" if sgn>0 else "fin"}',[sgn*(kv[i%len(kv)]+off) for i in range(10)])
# 5 mixes 11/13 from end ; 13 end / 13 start ; 13 end / 11 start
for a,b,lab in ((-13,-11,'fin13/fin11'),(-13,13,'fin13/déb13'),(-13,11,'fin13/déb11'),(-13,-14,'fin13/fin14'),(-13,-12,'fin13/fin12')):
    for m in range(1,1023):
        add(f'mix {lab} {m:010b}',[(a if not (m>>i)&1 else b) for i in range(10)])
res.sort(key=lambda x:-x[0])
from collections import Counter
print(Counter(r[0] for r in res)); 
seen=set()
for sc,name,txt in res:
    if txt in seen: continue
    seen.add(txt)
    if sc>=8: print(sc,'|',name,'|',txt)
