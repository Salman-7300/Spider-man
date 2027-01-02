"""Acht erfundene Personen: nur Zahlen fuer Koerperbau und Gesicht."""
P={}
P['mika']=dict(frau=0,alter=27,muskel=.68,gewicht=.46,groesse=0.52,herkunft=dict(african=.85,caucasian=.15),propor=.75,fein={'head/head-oval':.4,'nose/nose-width1':-.25,'mouth/mouth-scale-horiz':.15,'chin/chin-width':.2,'*eyes':0} )
P['lena']=dict(frau=1,alter=33,muskel=.5,gewicht=.45,groesse=0.55,brust=.45,straff=.6,herkunft=dict(caucasian=.9,asian=.1),propor=.75,fein={'head/head-oval':.6,'nose/nose-scale-horiz':-.3,'cheek/*cheek-bones':.4,'chin/chin-width':-.3})
P['otto']=dict(frau=0,alter=66,muskel=.42,gewicht=.66,groesse=0.5,herkunft=dict(caucasian=1),propor=.45,fein={'head/head-rectangular':.4,'nose/nose-scale-horiz':.35,'nose/nose-hump':.4,'ears/*ear-scale':.35,'eyes/*eye-bag':.6})
P['yuna']=dict(frau=1,alter=24,muskel=.5,gewicht=.38,groesse=0.58,brust=.35,straff=.7,herkunft=dict(asian=1),propor=.75,fein={'head/head-round':.3,'chin/chin-width':-.2,'mouth/mouth-scale-horiz':-.15})
P['viktor']=dict(frau=0,alter=43,muskel=.55,gewicht=.5,groesse=0.57,herkunft=dict(caucasian=.75,asian=.25),propor=.7,fein={'head/head-square':.35,'chin/chin-prominent':.3,'nose/nose-hump':.25,'cheek/*cheek-bones':.3})
P['rosa']=dict(frau=1,alter=62,muskel=.42,gewicht=.62,groesse=0.45,brust=.6,straff=.35,herkunft=dict(caucasian=.7,african=.3),propor=.45,fein={'head/head-round':.35,'nose/nose-scale-horiz':.15,'eyes/*eye-bag':.4})
P['bruno']=dict(frau=0,alter=36,muskel=.62,gewicht=.78,groesse=0.57,herkunft=dict(caucasian=.8,african=.2),propor=.5,fein={'head/head-square':.4,'chin/chin-width':.35,'nose/nose-scale-horiz':.3})
P['amara']=dict(frau=1,alter=29,muskel=.55,gewicht=.5,groesse=0.53,brust=.5,straff=.65,herkunft=dict(african=1),propor=.75,fein={'head/head-diamond':.3,'cheek/*cheek-bones':.35,'nose/nose-scale-horiz':-.15})
for n,p in P.items(): p['fein'].update({'eyes/*eye-height2':-.24 if p['frau']<.5 else -.12,'eyes/*eye-height1':-.12})
P['viktor']['fein']['mouth/mouth-angles']=.2; P['amara']['fein']['mouth/mouth-angles']=.35; P['lena']['fein']['mouth/mouth-angles']=.35; P['yuna']['fein']['mouth/mouth-angles']=.4; P['bruno']['fein']['mouth/mouth-angles']=.3; P['mika']['fein']['mouth/mouth-angles']=.25; P['rosa']['fein']['mouth/mouth-angles']=.35
for p in P.values(): p['fein']={k:v for k,v in p['fein'].items() if '/' in k}
