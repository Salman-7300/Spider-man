"""SALTOs Anzug wird das Heldenmodell: held-anzug.glb -> assets/hero.glb, dazu neutrale Knotennamen in allen Figuren.
Aufruf: python3 tools/held_glb.py ALTER_ANZUG.glb (die Quelle liegt nicht mehr im Spiel)"""
import sys,json,struct,glob,os
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
def lies(p): b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[20+n:]
def schreib(p,j,rest): k=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); k+=b' '*(-len(k)%4); open(p,'wb').write(struct.pack('<4sIII4s',b'glTF',2,20+len(k)+len(rest),len(k),b'JSON')+k+rest)
def neutral(j):
    n=0
    for q in j.get('nodes',[])+j.get('meshes',[])+j.get('scenes',[]):
        if any(w in (q.get('name') or '') for w in ('Amazing','Spider','Sketchfab')): q['name']={'Sketchfab_model':'Wurzel','Sketchfab_Scene':'Szene'}.get(q['name'],'Figur'); n+=1
    return n
if len(sys.argv)>1:
    j,r=lies(sys.argv[1])
    for m in j['materials']: m['name']='Model001_Material005.eigen' if 'Visier' in m['name'] else 'Model001_Material001.eigen'
    neutral(j); schreib(A+'/hero.glb',j,r); print('hero.glb neu',os.path.getsize(A+'/hero.glb'))
for p in sorted(glob.glob(A+'/*.glb')):
    j,r=lies(p); n=neutral(j)
    if n: schreib(p,j,r); print(os.path.basename(p),n)
