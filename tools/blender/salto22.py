"""blender -b -t 2 -P tools/blender/salto22.py
Eigener Schnitt für Nachtfaden. Benutzt die vorhandenen Blender-Primitive und den Rig-Exporter."""
from pathlib import Path
src22=Path(__file__).with_name('werkstatt193.py').read_text()
exec(src22.split('for role,fn,ink,trim,light in [')[0])
role='haupt'
ink,trim,light='09152b','9eb9cd','38ffe3'
ocean,slate,white='086780','233952','e9ffff'
def schale(s,f):
    def feld(path,col,b=C,d=.024,m=1):
        plate(mirrored(path,s),col,b,d,.003,m)
    def naht(path,r,col,b=C,m=3):
        q=mirrored(path,s)
        for a,z in zip(q,q[1:]):line(a,z,r,col,b,m)
    # Geformter Helm, segmentierte Keramikfassung, getrennte Lichtlinsen
    oval((0,2.369,.019),(.111,.145,.133),ink,'Head',m=0,n=28,s=18) if s==1 else None
    feld([(.003,2.396,.161),(.058,2.408,.148),(.111,2.427,.075),(.111,2.355,.079),(.066,2.318,.144),(.009,2.335,.162)],slate,'Head',.047)
    feld([(.006,2.386,.166),(.059,2.397,.151),(.104,2.405,.101),(.094,2.36,.116),(.052,2.33,.153),(.014,2.344,.167)],light,'Head',.012,3)
    feld([(.016,2.377,.17),(.058,2.389,.156),(.091,2.395,.122),(.071,2.36,.146),(.041,2.345,.162)],white,'Head',.007,3)
    feld([(.018,2.324,.151),(.07,2.31,.134),(.108,2.348,.078),(.092,2.268,.091),(.042,2.234,.137)],ocean,'Head',.045)
    naht([(.01,2.415,.148),(.051,2.46,.122),(.079,2.459,.085),(.111,2.39,.015)],.006,light,'Head')
    for j in range(3):
        naht([(.039,2.29-j*.013,.151),(.077,2.307-j*.013,.13)],.004,ink,'Head',1)
    # Brust und Rücken, asymmetrische kleine Messingverschlüsse
    oval((s*.128,1.947,.058),(.158,.122,.103),slate,C,(.06,0,s*.19),0,20,10)
    feld([(.009,2.021,.151),(.132,2.061,.12),(.247,2.03,.095),(.24,1.947,.123),(.097,1.848,.154),(.016,1.876,.166)],ocean,C,.053)
    P=[(.004,1.832,.171),(.196,1.995,.158),(.287,2.044,.069),(.205,1.946,.154),(.079,1.83,.166),(.004,1.785,.163)]
    feld(P,light,C,.017,3)
    naht([(.019,1.945,.177),(.09,1.989,.164),(.202,2.02,.148)],.008,trim,C,2)
    naht([(.012,1.795,-.179),(.18,1.974,-.173),(.256,2.047,-.128)],.017,light)
    naht([(.014,1.87,-.184),(.156,2.016,-.181)],.008,trim,C,2)
    for i in range(4):
        y=1.76-i*.084
        feld([(.011,y,.133),(.17,y+.054,.092),(.152,y-.014,.113),(.026,y-.068,.128)],slate if i%2==0 else ink,'Spine1' if i<2 else 'Spine',.043,0)
    oval((s*.298,2.004,-.043),(.115,.118,.129),ocean,f+'Arm',(0,0,-s*.44),1,18,10)
    for j in range(2):
        naht([(.29,2.083-j*.024,.061),(.368,2.017-j*.024,.068)],.007,white if j==0 else light,f+'Arm')
    for bone,t,u,r,R,col in [('ForeArm',.36,.76,.078,.059,slate),('ForeArm',.68,.73,.067,.067,light),('UpLeg',.21,.26,.136,.136,ocean),('Leg',.19,.24,.093,.092,light),('Leg',.24,.63,.094,.069,slate)]:
        a=V(rig[f+bone]);b=V(rig[f+{'ForeArm':'Hand','UpLeg':'Leg','Leg':'Foot'}[bone]])
        rod(a.lerp(b,t),a.lerp(b,u),r,col,f+bone,3 if col==light else 0,14,top=R)
    oval((.159*s,.691,.029),(.092,.123,.062),ocean,f+'Leg',m=1,n=14,s=10)
    naht([(.102,.707,.085),(.159,.679,.097),(.217,.707,.085)],.007,light,f+'Leg')
    cuff(s,f)
for fern in [False,True]:
    rows=[];facesOut=[];rand=random.Random(22)
    for s,f in [(1,'Left'),(-1,'Right')]:schale(s,f)
    assert len(rows)<65536
    payload=struct.pack('<4sII',b'CS93',len(rows),len(facesOut))+b''.join(rows)+struct.pack('<%dH'%len(facesOut),*facesOut)
    suffix='-fern' if fern else ''
    (root/f'assets/salto22{suffix}.bin').write_bytes(payload)
    print('Salto',suffix,len(rows),len(facesOut)//3,len(payload))
