"""Zwoelf erfundene Personen (3.12): Koerperbau, Haut, Haare, Kleidung."""
import leute8
P=leute8.P
P['timo']=dict(frau=0,alter=31,muskel=.66,gewicht=.55,groesse=.50,herkunft=dict(caucasian=1),propor=.7,fein={'head/head-oval':.3,'chin/chin-width':.15,'nose/nose-width1':-.15,'mouth/mouth-angles':.3,'eyes/*eye-height2':-.2,'eyes/*eye-height1':-.10})
P['nele']=dict(frau=1,alter=26,muskel=.60,gewicht=.42,groesse=.60,brust=.40,straff=.7,herkunft=dict(caucasian=1),propor=.8,fein={'head/head-oval':.5,'nose/nose-scale-horiz':-.2,'cheek/*cheek-bones':.3,'mouth/mouth-angles':.4,'eyes/*eye-height2':-.10,'eyes/*eye-height1':-.10})
P['kenji']=dict(frau=0,alter=29,muskel=.52,gewicht=.44,groesse=.50,herkunft=dict(asian=1),propor=.7,fein={'head/head-oval':.3,'chin/chin-width':-.1,'mouth/mouth-angles':.3,'eyes/*eye-height2':-.10,'eyes/*eye-height1':-.05})
P['ines']=dict(frau=1,alter=46,muskel=.48,gewicht=.54,groesse=.52,brust=.5,straff=.5,herkunft=dict(caucasian=.75,african=.25),propor=.6,fein={'head/head-diamond':.25,'nose/nose-scale-horiz':-.1,'mouth/mouth-angles':.35,'eyes/*eye-height2':-.12,'eyes/*eye-height1':-.10})
P['mika']['fein']['mouth/mouth-angles']=.35; P['otto']['fein']['mouth/mouth-angles']=.30; P['viktor']['fein']['mouth/mouth-angles']=.30
for n_,p_ in P.items():
    if p_['frau']>.5: p_['fein'].update({'eyes/*eye-height2':-.34,'eyes/*eye-height1':-.24})
    else: p_['fein'].update({'eyes/*eye-height2':-.38,'eyes/*eye-height1':-.24})
S='/home/claude/work/mhassets/d/package/public/data/skins/'
bild=lambda d,n: S+d+'/textures/'+n+'.png'
JF,JM=bild('young_caucasian_female','young_lightskinned_female_diffuse'),bild('young_caucasian_male','young_lightskinned_male_diffuse')
MF,MM=bild('middleage_caucasian_female','middleage_lightskinned_female_diffuse'),bild('middleage_caucasian_male','middleage_lightskinned_male_diffuse')
AF,AM=bild('old_caucasian_female','old_lightskinned_female_diffuse'),bild('old_caucasian_male','old_lightskinned_male_diffuse')
SF,SM=bild('young_asian_female','young_lightskinned_female_diffuse3'),bild('young_asian_male','young_lightskinned_male_diffuse3')
DF,DM=bild('young_african_female','young_darkskinned_female_diffuse'),bild('young_african_male','young_darkskinned_male_diffuse')
# haut: Zielton Wange; brau: Brauenform; haar: (Frisur, Farbe, Maßstab der Frisur); bart 0..1; oben/hose/innen/schuh: (Stueck, Farbe)
Q=dict(
 mika =dict(bild=DM,haut=(126,80,58),brau=(4,1.0),haar=('afro01',(26,20,17),.75),bart=.25,iris=(58,36,22),oben=('lang',(150,58,48)),hose=('jeans',(70,74,82)),schuh=('turn',(235,235,230))),
 lena =dict(bild=JF,haut=(224,180,154),brau=(1,.95),haar=('long01',(70,47,33),1.),laenge=.50,bart=0,iris=(84,108,96),mund=(196,104,100),oben=('sakko',(196,176,150)),innen=(240,238,232),hose=('jeansw',(52,58,72)),schuh=('leder',(70,44,34))),
 otto =dict(bild=AM,haut=(220,174,150),brau=(9,.8),haar=('short04',(176,174,170),1.),bart=.20,iris=(92,118,140),oben=('hemd',(84,104,96)),hose=('jeansh',(150,132,104)),schuh=('leder',(84,54,36))),
 yuna =dict(bild=SF,haut=(220,178,148),brau=(4,.95),haar=('bob01',(30,24,22),1.),pony=.046,bart=0,iris=(52,34,24),mund=(200,104,102),oben=('tee',(232,196,84)),hose=('kurz',(92,122,160)),schuh=('turn',(238,238,234))),
 viktor=dict(bild=MM,haut=(210,166,140),brau=(12,1.),haar=('short03',(52,38,28),1.),pony=.050,bart=.45,iris=(70,58,40),oben=('anzug',(58,66,84)),innen=(238,240,244),hose=('anzugh',(58,66,84)),schuh=('leder2',(40,30,26))),
 rosa =dict(bild=AF,haut=(198,150,122),brau=(4,1.),haar=('bob02',(168,160,152),1.),pony=.046,bart=0,iris=(64,44,30),mund=(166,82,80),oben=('bluse',(146,70,66)),hose=('rock',(60,62,70)),schuh=('leder2',(70,40,34))),
 bruno=dict(bild=MM,haut=(208,160,134),brau=(8,1.),haar=('short01',(88,56,36),1.),bart=1.,iris=(80,100,110),oben=('jacke',(120,60,46)),innen=(226,222,212),hose=('jeans',(74,92,126)),schuh=('turn',(110,80,56))),
 amara=dict(bild=DF,haut=(112,70,52),brau=(1,1.),haar=('afro01',(26,18,14),2.3),bart=0,iris=(50,30,20),mund=(128,58,56),oben=('kleid',(196,120,60)),schuh=('leder2',(150,104,70))),
 timo =dict(bild=JM,haut=(218,172,146),brau=(4,.95),haar=('short02',(134,100,66),1.),bart=.35,iris=(84,112,130),oben=('tee06',(214,214,208)),hose=('latz',(70,98,142)),schuh=('leder',(120,80,46))),
 nele =dict(bild=JF,haut=(224,180,154),brau=(1,.8),haar=('ponytail01',(186,146,92),1.),bart=0,iris=(90,116,140),mund=(206,116,110),oben=('sport',(70,140,150)),hose=('leggings',(44,48,58)),schuh=('turn',(236,236,232))),
 kenji=dict(bild=SM,haut=(216,174,146),brau=(1,1.),haar=('short01',(28,24,24),1.1),bart=.10,iris=(50,34,24),oben=('tee06b',(226,222,212)),hose=('jeans',(60,64,74)),schuh=('turn',(44,46,52))),
 ines =dict(bild=MF,haut=(196,148,120),brau=(10,.9),haar=('long01',(58,36,27),1.),laenge=.26,bart=0,iris=(70,50,34),mund=(176,74,76),oben=('jackew',(92,104,84)),innen=(238,232,222),hose=('jeansw',(40,44,54)),schuh=('leder',(96,58,38))))
