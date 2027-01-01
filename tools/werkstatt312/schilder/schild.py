"""Ladenschilder 2048 x 1024: zwei Spalten zu acht Zeilen (1024 x 128). Alle Namen sind erfunden."""
from PIL import Image,ImageDraw,ImageFont,ImageFilter; import random,math,numpy as np
F='/usr/share/fonts/'; I=F+'opentype/inter/InterDisplay-'
C='/mnt/skills/examples/canvas-design/canvas-fonts/'; SC={'black':I+'Black.otf','bi':I+'BlackItalic.otf','semi':I+'SemiBold.otf','ser':F+'truetype/dejavu/DejaVuSerif-Bold.ttf','seri':F+'truetype/dejavu/DejaVuSerif-BoldItalic.ttf','cal':F+'truetype/crosextra/Caladea-BoldItalic.ttf','bask':F+'truetype/baskerville/GFSBaskerville.otf','cond':F+'truetype/adf/GilliusADFNo2-BoldCond.otf','gil':F+'truetype/adf/GilliusADF-Bold.otf','light':I+'Light.otf','big':C+'BigShoulders-Bold.ttf','young':C+'YoungSerif-Regular.ttf','erica':C+'EricaOne-Regular.ttf','gloock':C+'Gloock-Regular.ttf','tek':C+'Tektur-Medium.ttf','lora':C+'Lora-BoldItalic.ttf','brico':C+'BricolageGrotesque-Bold.ttf'}
# name, unterzeile, grund, schrift, art, rahmen
L=[('CORNER DELI','SANDWICHES · GROCERY · SINCE 1961','#124f3c','#fbf1d2','big','#d8b866'),
('PIZZA','BY THE SLICE','#a8271c','#ffe7a8','erica','#ffe7a8'),
('Metro Jazz','LIVE EVERY NIGHT','#1f1838','#ffbf62','seri','#8a5cff'),
('FRESH MARKET','FRUIT · FLOWERS · JUICE','#1d5a44','#f0ffe4','brico','#8fcf6a'),
('Coffee','OPEN 24 HOURS','#3a1f16','#ffdcb4','lora','#c98a4a'),
('CITY DINER','BREAKFAST ALL DAY','#0f5f76','#fff8dc','bi','#ff6a5a'),
('RECORDS','NEW + USED VINYL','#16131f','#ffab36','black','#ffab36'),
('Turning Page','BOOKS · MAPS · PRINTS','#5c1d25','#f6e6b6','young','#d9a84a'),
('bloom','FLOWERS & PLANTS','#f1ece2','#2f5a3c','gloock','#e8708a'),
('UPTOWN BARBER','CUTS · SHAVES','#1b2024','#f4ead4','big','#c03a30'),
('NORDEN','CLOTHING','#e9e4da','#1c1f22','light','#1c1f22'),
('PIXEL REPAIR','PHONES · LAPTOPS · CONSOLES','#101c24','#6fe6ff','tek','#6fe6ff')]
B=Image.new('RGB',(2048,1024),'#ffffff'); rnd=random.Random(3)
def passt(t,f,b,h):
    g=h
    while True:
        s=ImageFont.truetype(SC[f],int(g)); x0,y0,x1,y1=s.getbbox(t)
        if x1-x0<=b and y1-y0<=h: return s,(x0,y0,x1,y1)
        g*=.96
for i,(n,u,bg,fg,f,ra) in enumerate(L):
    Z=3; W,H=1024*Z,128*Z; im=Image.new('RGB',(W,H),bg); d=ImageDraw.Draw(im)
    d.rounded_rectangle((7*Z,7*Z,W-7*Z,H-7*Z),10*Z,outline=ra,width=int(1.6*Z)); d.rounded_rectangle((11*Z,11*Z,W-11*Z,H-11*Z),7*Z,outline=ra,width=max(1,int(.6*Z)))
    sp=' ' if f!='light' else '   '; t=n if f not in('light',) else '  '.join(n); s,(x0,y0,x1,y1)=passt(t,f,W*.52 if f!='big' else W*.56,74*Z); tw=x1-x0; links=i%3==0
    us,(a0,b0,a1,b1)=passt(u,'semi',W*.30,15*Z); ges=tw+(a1-a0)+46*Z; x=(W-ges)/2; y=(H-(y1-y0))/2-y0
    sh=Image.new('L',(W,H),0); ImageDraw.Draw(sh).text((x-x0+2.5*Z,y+3*Z),t,font=s,fill=150); im.paste(Image.new('RGB',(W,H),'#000000'),(0,0),sh.filter(ImageFilter.GaussianBlur(2*Z))); d=ImageDraw.Draw(im); d.text((x-x0,y),t,font=s,fill=fg)
    lx=x+tw+23*Z; d.line((lx,H*.30,lx,H*.70),fill=ra,width=int(1.2*Z)); d.text((lx+23*Z-a0,(H-(b1-b0))/2-b0),u,font=us,fill=fg)
    im=im.resize((1024,128),Image.LANCZOS); a=np.asarray(im).astype(float)
    # leichte Alterung: Laufspuren und matte Stellen
    r=np.random.RandomState(i); st=np.repeat(r.rand(1,1024),128,0)*np.linspace(.3,1,128)[:,None]; k=1-.07*(st>.93)*st; fl=np.asarray(Image.fromarray((r.rand(8,64)*255).astype('uint8')).resize((1024,128),Image.BICUBIC))/255.; a*=(k*(.95+.08*fl))[...,None]; im=Image.fromarray(np.clip(a,0,255).astype('uint8')); B.paste(im,((i%2)*1024,(i//2)*128))
# Zeile 7 und 8: Leuchtschriften (je 256 x 128), dann weisse Flaeche
N=[('OPEN','#ff4a3a','bi'),('OPEN 24H','#ffb03a','black'),('SLICE','#ff5a3a','cal'),('Live','#b06aff','cal'),('Espresso','#ffcf8a','cal'),('EAT','#5ae0ff','black'),('VINYL','#ff8a3a','bi'),('SALE','#ff5a7a','black')]
for i,(t,c,f) in enumerate(N):
    im=Image.new('RGB',(768,384),'#06070a'); s,(x0,y0,x1,y1)=passt(t,f,610,190); p=((768-(x1-x0))/2-x0,(384-(y1-y0))/2-y0); g=Image.new('RGB',(768,384)); ImageDraw.Draw(g).text(p,t,font=s,fill=c,stroke_width=8,stroke_fill=c); im=Image.blend(im,Image.new('RGB',(768,384)),0); a=np.asarray(im).astype(float)
    for r_,k in ((34,.55),(14,.5)): a+=np.asarray(g.filter(ImageFilter.GaussianBlur(r_))).astype(float)*k
    o=Image.new('L',(768,384)); ImageDraw.Draw(o).text(p,t,font=s,fill=0,stroke_width=9,stroke_fill=255); ImageDraw.Draw(o).text(p,t,font=s,fill=0); o=np.asarray(o.filter(ImageFilter.GaussianBlur(1.5)))/255.; cc=np.array(Image.new('RGB',(1,1),c).getpixel((0,0))).astype(float); a=a*(1-o[...,None])+(cc*.55+255*.45)*o[...,None]
    im=Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((256,128),Image.LANCZOS); B.paste(im,((i%8)*256,768))
B.save('/home/claude/v35/neu/assets/laeden312.webp',quality=90,method=6); B.save('/home/claude/work/out/w_x.jpg',quality=90)
import os; print(os.path.getsize('/home/claude/v35/neu/assets/laeden312.webp'))
