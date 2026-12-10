import json,math,io,time,urllib.request
from PIL import Image,ImageDraw,ImageFont
P=json.load(open('pts2.json'))
lat0=45.55; KX=111.32*math.cos(math.radians(lat0)); KY=110.574
def xy(p): return ((p[1]-6.0)*KX,(p[0]-lat0)*KY)
def ll(x,y): return (lat0+y/KY, 6.0+x/KX)
G=xy(P['Gresy']); C=xy(P['GrandeCasse'])
dx,dy=C[0]-G[0],C[1]-G[1]; L=math.hypot(dx,dy); ux,uy=dx/L,dy/L
nx,ny=uy,-ux   # côté « perp positif » (sud-ouest)
def par(cm,t0,t1):  # parallèle à la flèche à cm, de t0 à t1 km le long
    d=cm*1.5; return [ll(G[0]+ux*t+nx*d,G[1]+uy*t+ny*d) for t in (t0,t1)]
def tilexy(lat,lon,z):
    n=2**z; x=(lon+180)/360*n; y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n; return x,y
def fetch(z,x,y):
    fn=f'tile_{z}_{x}_{y}.png'
    try: return Image.open(fn)
    except Exception: pass
    req=urllib.request.Request(f'https://tile.openstreetmap.org/{z}/{x}/{y}.png',headers={'User-Agent':'treasure-map-research/1.0 (one-off study)'})
    b=urllib.request.urlopen(req,timeout=30).read(); open(fn,'wb').write(b); time.sleep(0.3); return Image.open(io.BytesIO(b))
def render(name,z,lat_min,lat_max,lon_min,lon_max,draws):
    x0,y0=tilexy(lat_max,lon_min,z); x1,y1=tilexy(lat_min,lon_max,z)
    tx0,ty0,tx1,ty1=int(x0),int(y0),int(x1),int(y1)
    W=(tx1-tx0+1)*256; H=(ty1-ty0+1)*256
    im=Image.new('RGB',(W,H),'white')
    for tx in range(tx0,tx1+1):
        for ty in range(ty0,ty1+1): im.paste(fetch(z,tx,ty).convert('RGB'),((tx-tx0)*256,(ty-ty0)*256))
    d=ImageDraw.Draw(im,'RGBA')
    def px(p):
        x,y=tilexy(p[0],p[1],z); return ((x-tx0)*256,(y-ty0)*256)
    for kind,*a in draws:
        if kind=='line': d.line([px(p) for p in a[0]],fill=a[1],width=a[2])
        if kind=='circle':
            c=px(a[0]); r=abs(px(ll(xy(a[0])[0]+a[1],xy(a[0])[1]))[0]-c[0]); d.ellipse([c[0]-r,c[1]-r,c[0]+r,c[1]+r],outline=a[2],width=a[3])
        if kind=='pt':
            c=px(a[0]); d.ellipse([c[0]-6,c[1]-6,c[0]+6,c[1]+6],fill=a[2],outline='black'); d.text((c[0]+8,c[1]-8),a[1],fill='black',stroke_width=3,stroke_fill='white')
    # crop to bbox
    cx0,cy0=px((lat_max,lon_min)); cx1,cy1=px((lat_min,lon_max))
    im=im.crop((int(cx0),int(cy0),int(cx1),int(cy1)))
    d=ImageDraw.Draw(im); d.text((6,im.size[1]-16),'© contributeurs OpenStreetMap',fill='black',stroke_width=2,stroke_fill='white')
    im.save(name); print(name,im.size)
