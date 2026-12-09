import re,sys
t=open('sources/livre_savoie.txt',encoding='utf-8').read()
order=["EN PLEINE TERRE","DES PAROLES EN L'AIR","DROIT AU BUT","INVENTA","PRÉLUDE","LE FEU SOUS LA GLACE","JEU","POURSUIS CETTE ÉTONNANTE AVENTURE","DU BLANC AU VERT","PAS À PAS"]
end=t.find('SOLUTIONS')
idx=sorted((t.find('- '+x),x) for x in order)
B={}
for n,(i,x) in enumerate(idx):
    j=idx[n+1][0] if n+1<len(idx) else end
    ls=[l.strip() for l in t[i:j].split('\n')]
    B[x]=[l for l in ls if l and not l.startswith('---') and not re.fullmatch(r'\d+',l) and 'Notes' not in l and not l.startswith('- ') and 'HÉSITATION' not in l and not re.fullmatch(r'-? ?[\d.]+',l)]
B["DES PAROLES EN L'AIR"]=["Ici le premier a laissé sa trace","Tu le trouveras et ne le quitteras pas","lui et son illustre maison"]
B["LE FEU SOUS LA GLACE"].append("21.53")
def W(l): return re.findall(r"[A-Za-zÀ-ÿ]+|\d[\d.]*\d|\d",l.replace("’","'"))
ws={x:[w for l in B[x] for w in W(l)] for x in order}
if __name__=='__main__':
    print({x[:8]:len(ws[x]) for x in order})
    for N in range(1,50):
        print(N,':',' | '.join((ws[x][-N] if N<=len(ws[x]) else '–') for x in order))
