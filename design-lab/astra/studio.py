import ctypes as ct, os, math, random, re, html
from math import sin,cos,pi,exp,sqrt
os.chdir(os.path.dirname(os.path.abspath(__file__)))
C=ct.CDLL('/opt/homebrew/lib/libcairo.dylib')
F=ct.CDLL('/opt/homebrew/lib/libfreetype.dylib')
p,d,i,s=ct.c_void_p,ct.c_double,ct.c_int,ct.c_char_p
def bind(name,r,*args):
 f=getattr(C,'cairo_'+name); f.restype=r; f.argtypes=args
 return f
def method(name,*args):
 f=bind(name,None,p,*args)
 return lambda *a:f(ctx,*a)
for name,args in dict(save='',restore='',move_to='dd',line_to='dd',curve_to='dddddd',close_path='',new_path='',arc='ddddd',rectangle='dddd',fill='',stroke='',set_line_width='d',clip='',set_source_rgba='dddd',set_source='p',set_line_join='i',set_line_cap='i',translate='dd',scale='dd',rotate='d',set_font_face='p',set_font_size='d',text_path='s',set_font_options='p',paint='',set_source_surface='pdd',transform='p').items():
 globals()[name]=method(name,*[globals()[v] for v in args])
lib=p(); F.FT_Init_FreeType(ct.byref(lib))
fonts={}
for key,f in [('i','Inter-Regular'),('m','Inter-Medium'),('b','Inter-Bold'),('h','InterDisplay-Black'),('e','InterDisplay-ExtraBold'),('c','OpenSans_CondBold'),('r','RobotoMono_Regular'),('rb','RobotoMono_Bold'),('l','Lora_Regular'),('t','Merriweather_Bold'),('it','Merriweather_Italic')]:
 face=p()
 file=os.path.expanduser('~/Library/Fonts/'+f+'.otf') if f.startswith('Inter') else '/Library/Fonts/'+f+'.ttf'
 assert F.FT_New_Face(lib,file.encode(),0,ct.byref(face))==0
 fonts[key]=bind('ft_font_face_create_for_ft_face',p,p,i)(face,0)
opt=bind('font_options_create',p)()
bind('font_options_set_hint_style',None,p,i)(opt,1)
bind('font_options_set_hint_metrics',None,p,i)(opt,1)
def start(w=390,h=844):
 global ctx,surf,W,H
 W,H=w,h
 surf=bind('recording_surface_create',p,i,p)(0x3000,None)
 ctx=bind('create',p,p)(surf)
 set_font_options(opt); set_line_join(1);set_line_cap(1)
def finish(name,title='',res=2,check=False):
 global ctx
 assert bind('status',i,p)(ctx)==0
 bind('destroy',None,p)(ctx)
 for svg in ([False,True] if title else [False]):
  if svg:
   buf=bytearray()
   cb=ct.CFUNCTYPE(i,p,p,ct.c_uint)(lambda _,data,n:buf.extend(ct.string_at(data,n)) or 0)
   out=bind('svg_surface_create_for_stream',p,p,p,d,d)(cb,None,W,H)
  else:out=bind('image_surface_create',p,i,i,i)(0,int(W*res),int(H*res))
  ctx=bind('create',p,p)(out)
  if not svg:scale(res,res)
  set_source_surface(surf,0,0); paint()
  if not svg:assert bind('surface_write_to_png',i,p,s)(out,(name+'.png').encode())==0
  bind('destroy',None,p)(ctx);bind('surface_finish',None,p)(out)
  assert bind('surface_status',i,p)(out)==0
  bind('surface_destroy',None,p)(out)
  if svg:
   xml=buf.decode().split('?>')[-1].strip().replace('390pt','390px').replace('844pt','844px')
   xml=xml.replace('<svg ',f'<svg role="img" aria-label="{html.escape(title)}" ',1)
   assert 'image/png' not in xml
   open(name+'.html','w').write(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=390, initial-scale=1">
<title>{html.escape(title)} · Chess Legion</title>
<style>*{{box-sizing:border-box}}body{{margin:0;background:#111}}main{{margin:auto;width:390px;height:844px}}svg{{display:block;width:100%;height:100%}}</style>
</head><body><main>{xml}</main></body></html>''')
 bind('surface_destroy',None,p)(surf)
def rgba(c):
 c=c.lstrip('#')
 if len(c)==6:c+='ff'
 return [int(c[j:j+2],16)/255 for j in range(0,8,2)]
def color(c):
 if type(c)==str:set_source_rgba(*rgba(c))
 else:
  pts,colors=c
  grad=bind('pattern_create_'+('linear' if len(pts)==4 else 'radial'),p,*([d]*len(pts)))(*pts)
  for j,v in enumerate(colors):bind('pattern_add_color_stop_rgba',None,p,d,d,d,d,d)(grad,j/(len(colors)-1),*rgba(v))
  set_source(grad);bind('pattern_destroy',None,p)(grad)
def grad(a,b,*cols):return (0,a,0,b),cols
def apply(c,w=0):
 if c==None:clip();return
 color(c)
 if w:set_line_width(w);stroke()
 else:fill()
def rect(x,y,w,h,c,lw=0):
 rectangle(x,y,w,h);apply(c,lw)
def dot(x,y,r,c,lw=0):
 arc(x,y,r,0,pi*2);apply(c,lw)
def line(coords,c,w=1):
 move_to(*coords[:2])
 for j in range(2,len(coords),2):line_to(*coords[j:j+2])
 apply(c,w)
def path(cmd,c,w=0):
 data=iter(re.findall(r'[MLCZ]|[-+]?[0-9]*\.?[0-9]+',cmd))
 for t in data:
  n={'M':2,'L':2,'C':6,'Z':0}[t]
  [move_to,line_to,curve_to,close_path][['M','L','C','Z'].index(t)](*[float(next(data)) for j in range(n)])
 apply(c,w)
def place(x,y,k=1,ky=None,rot=0):
 save(); translate(x,y);rotate(rot);scale(k,k if ky==None else ky)
def measure(st):
 ext=(d*6)()
 bind('text_extents',None,p,s,p)(ctx,st.encode(),ct.byref(ext));return ext[4]
def text(x,y,st,size,c,font='m',anchor='l',track=0,fit=None,slant=0,stretch=1):
 st=str(st)
 place(x,y);set_font_face(fonts[font]);set_font_size(size)
 widths=[measure(ch)+track+(size*.09 if font=='h' and ch==' ' else 0) for ch in st];width=sum(widths)-track
 scale(min(stretch,fit/width) if fit else stretch,1)
 transform((d*6)(1,0,-slant,1,0,0))
 pos={'l':0,'m':-.5,'r':-1}[anchor]*width
 for ch,v in zip(st,widths):
  move_to(pos,0);text_path(ch.encode());pos+=v
 apply(c);restore()
def icon(x,y,what,c,size=22,w=1.65):
 cmds={
 'arrow':'M3 12L21 12M14 5L21 12L14 19',
 'up':'M5 19L19 5M5 5L19 5L19 19',
 'back':'M20 12L4 12M11 5L4 12L11 19',
 'more':'M9 5L16 12L9 19',
 'menu':'M2 6L22 6M2 12L22 12M10 18L22 18',
 'bars':'M2 8L22 8M2 16L22 16',
 'battle':'M4 21L8 17M3 15L9 21M6 18L20 4L21 3L21 7L10 18M9 11L3 5L3 3L6 3L11 8M15 13L19 17M15 21L21 15M17 19L20 22',
 'play':'M7 3L21 12L7 21Z',
 'book':'M12 6C10 4 6 3 2 4L2 19C6 18 9 19 12 21C15 19 18 18 22 19L22 4C18 3 14 4 12 6L12 21',
 'home':'M2 11L12 2L22 11M5 9L5 21L10 21L10 15L14 15L14 21L19 21L19 9',
 'build':'M5 21L6 17L8 16L9 9L5 7L5 2L8 2L8 5L11 5L11 2L14 2L14 5L17 5L17 2L20 2L20 7L16 9L17 16L19 17L20 21ZM8 16L17 16M9 9L16 9',
 'undo':'M9 4L3 10L9 16M3 10L15 10C21 10 22 16 20 20',
 'share':'M4 11L4 21L20 21L20 11M12 15L12 2M6 8L12 2L18 8',
 'repeat':'M20 12C20 17 17 21 12 21C7 21 3 17 3 12C3 7 7 3 12 3C16 3 19 5 21 9M21 3L21 9L15 9',
 'eraser':'M3 15L14 3L22 10L12 21L9 21ZM8 10L16 17M12 21L22 21',
 'swap':'M2 8L21 8L16 3M22 16L3 16L8 21',
 'close':'M5 5L19 19M5 19L19 5',
 'plus':'M4 12L20 12M12 4L12 20',
 'down':'M5 9L12 16L19 9',
 'flag':'M5 22L5 3C10 0 16 7 21 3L21 14C16 18 10 11 5 14'}
 place(x-size/2,y-size/2,size/24);path(cmds[what],c,w);restore()
def piece(x,y,size,name,light='fffef2',dark='10161c',edge='eff6ff'):
 if name=='.':return
 place(x-size/2,y-size/2,size/44)
 white=name.isupper();n=name.lower()
 fillc=light if white else dark; ink=dark if white else edge
 def shape(cmd):
  path(cmd,fillc);path(cmd,ink,1.8 if white else 1.15)
 def detail(cmd):path(cmd,ink,1.5)
 if n=='p':
  shape('M10 38C10 31 14 27 17 26C12 23 14 17 17 16C13 10 18 6 22 6C26 6 31 10 27 16C30 17 32 23 27 26C30 27 34 31 34 38Z')
  detail('M11 35L33 35')
 elif n=='n':
  shape('M7 36C8 29 21 25 19 16L14 22L8 25L4 20L13 9L12 4L18 6L22 3L23 7C35 9 37 24 37 36Z')
  detail('M23 8C30 13 31 24 31 32M8 21L9 20M15 13L17 12')
 elif n=='r':
  shape('M8 5L14 5L14 10L19 10L19 5L25 5L25 10L30 10L30 5L36 5L36 14L32 18L32 30L35 34L35 37L9 37L9 34L12 30L12 18L8 14Z')
  detail('M9 14L35 14M12 18L32 18M12 30L32 30M10 33L34 33')
 elif n=='b':
  shape('M8 35C11 32 17 31 17 26C6 18 16 12 22 6C28 12 38 18 27 26C27 31 33 32 36 35ZM16 26L28 26')
  detail('M27 11L21 18M15 23L29 23M17 29L27 29')
  dot(22,5,2.45,fillc);dot(22,5,2.45,ink,1.25)
 elif n=='q':
  shape('M9 35C14 29 9 25 5 12L14 20L13 8L19 18L22 6L25 18L31 8L30 20L39 12C35 25 30 29 35 35Z')
  for a,b in [(5,12),(13,8),(22,6),(31,8),(39,12)]:
   dot(a,b,2.25,fillc);dot(a,b,2.25,ink,1.3)
  detail('M11 26C18 24 26 24 33 26M12 30C19 28 25 28 32 30')
 else:
  path('M22 3L22 13M18 6L26 6',ink,4.4);path('M22 3L22 13M18 6L26 6',fillc,2.1)
  shape('M10 35L11 28C-2 16 11 10 17 16C16 9 28 9 27 16C33 10 46 16 33 28L34 35Z')
  detail('M17 16L22 24L27 16M11 28C17 25 27 25 33 28M11 31C17 28 27 28 33 31')
 if n!='p':
  shape('M6 39L7 35C12 33 32 33 37 35L38 39Z')
 restore()
position=['rnb.kbnr','pppppppp']+['........']*4+['PPPPPPPP','RN.QK..R']
def board(y,size,v):
 x=(390-size)/2;u=size/8
 pale,deep,white,black,edge=[('bdcdd1','617887','faffff','0b1016','e3ecef'),('c3e1dc','477898','fff6dc','082340','ebf6ec'),('ffcfbf','be716c','fff6e6','1a101a','ffe1d5')][v-1]
 if v==1:
  rect(x-4,y-4,size+8,size+8,'475962',.8)
  for a in [0,1]:
   for b in [0,1]:
    xx=x-5+a*(size+10); yy=y-5+b*(size+10)
    line([xx+(1-2*a)*13,yy,xx,yy,xx,yy+(1-2*b)*13],'c9ff46',2)
 if v==2:
  for k in [4,17,20]:rect(x-k,y-k,size+2*k,size+2*k,'85b7bd' if k==4 else 'ba9870',.65)
  for a in [0,1]:
   for b in [0,1]:
    place(x-11+a*(size+22),y-11+b*(size+22),1,rot=pi/4)
    rect(-3,-3,6,6,'ffb17b');restore()
 if v==3:
  rect(x-5,y-5,size+10,size+10,'f9b19d',1)
 for a in range(8):
  for b in range(8):
   xx=x+a*u; yy=y+b*u
   c=deep if (a+b)%2 else pale
   rect(xx,yy,u+.08,u+.08,c)
   if v==2:rect(xx,yy,u,u,grad(yy,yy+u,'ffffff18','042d4b13'))
   if v==3:
    if a==0:text(xx+1.6,yy+8,8-b,8,'4b1d26','b')
    if b==7:text(xx+u-1.2,yy+u-1.4,'abcdefgh'[a],8,'4b1d26','b','r')
   piece(xx+u/2,yy+u/2,u*(.89 if v==3 else .95),position[b][a],white,black,edge)
  if v!=3:
   f='rb' if v==1 else 't';col='adbec1' if v==1 else 'efcd9b'
   text(x-(13 if v==1 else 10.5),y+(a+.5)*u+3,8-a,9,col,f,'m')
   text(x+(a+.5)*u,y+size+14,'abcdefgh'[a],10,col,f,'m')
   if v==2:
    text(x+size+10.5,y+(a+.5)*u+3,8-a,9,col,f,'m')
    text(x+(a+.5)*u,y-8,'abcdefgh'[a],10,col,f,'m')
   else:
    line([x+(a+.5)*u,y-4,x+(a+.5)*u,y-8],'9faeb2',1)
    line([x+size+4,y+(a+.5)*u,x+size+8,y+(a+.5)*u],'9faeb2',1)
def grid(x,y,w,h,step,col):
 for a in range(x,x+w+1,step):line([a,y,a,y+h],col,.6)
 for a in range(y,y+h+1,step):line([x,a,x+w,a],col,.6)
def chart(x,y,w,h,v):
 vals=[0,-.04,.06,.02,.12,-.06,-.12,-.06,-.22,-.18,-.27,-.19,-.21,-.09,.19,.11,.14,.28,.07,.15,.12,.03,.18,.12,.07,.32,.44,.31,.4,.46,.35,.26,.36,.24,.32,.23,.54,.62,.52,.65,.59,.86,.82,.94,1]
 accent,sec,font=[('c4fa46','92a7ad','r'),('ffa17e','a1c5ce','m'),('ff573b','ffc1bd','b')][v-1]
 unit=w/(len(vals)-1);zero=y+h*.67
 text(x-12,y+8,'Minors',10.5,accent,font,'r')
 text(x-12,y+h,'Queen',10.5,sec,font,'r')
 text(x-12,y+h+17,'Move',10,sec,font,'r')
 for j in [0,1,2,3]:
  yy=y+h*j/3;line([x,yy,x+w,yy],sec+('aa' if j==2 else '45'),.75)
 for j in range(5):
  xx=x+w*j/4
  if v!=3:line([xx,y,xx,y+h],sec+'35',.7)
  text(xx,y+h+17,max(1,j*11),10,sec,font,'m')
 pts=[]
 for j,z in enumerate(vals):
  xx=x+j*unit;yy=zero-z*h*.61
  if v==3:
   rect(xx-2.05,zero,4.1,yy-zero,accent if z>0 else sec)
  else:pts.extend([xx,yy])
 if v!=3:
  line([*pts,x+w,zero,x,zero],grad(y,y+h,accent+'89',accent+'09'),0)
  line(pts,accent,2.1)
  dot(xx,yy,5,accent+'50');dot(xx,yy,3,accent)
def notch(x,y,w,h,c,cut=9):
 line([x+cut,y,x+w,y,x+w,y+h-cut,x+w-cut,y+h,x,y+h,x,y+cut],c,0)
def ticks(x,y,w,n,c):
 for k in range(n):
  rect(x+k*w/n,y,w/n-2,5,c)
def hatch(x,y,w,h,c,dist=5,thick=1):
 save();rect(x,y,w,h,None)
 for k in range(-int(h),int(w),dist):line([x+k,y+h,x+k+h,y],c,thick)
 restore()
def triangle(x,y,c,s=6):
 line([x-s*.65,y-s,x+s,y,x-s*.65,y+s],c,0)

# Signal Corps
A='c4fc43';B='0c1012';T='f2f6f2';S='a1b0b5';D='354148'
def mono(x,y,msg,c=S,sz=11,anchor='l',tr=.85):
 text(x,y,msg,sz,c,'rb',anchor,tr)
def loud(x,y,msg,sz,c=T,fit=None,anchor='l',stretch=.68):
 text(x,y,msg.upper(),sz,c,'h',anchor,-sz*.032,fit,.105,stretch)
def ah(title=''):
 start();rect(0,0,390,844,B)
 if not title:
  place(19,19,1.12)
  for n in range(3):line([5+n*8,0,11+n*8,0,6+n*8,20,0+n*8,20],A,0)
  line([0,20,22,20,23,15,2,15],A,0);restore()
  text(59,38,'CHESS LEGION',22,T,'h','l',-.65,180,.09,.9)
 else:
  icon(30,30,'back',T,22)
  mono(57,34,title,A,12)
 icon(357,30,'menu',T,23)
 rect(0,60,390,1,D)
def radar(cx,cy,rad):
 for n in range(1,5):dot(cx,cy,rad*n/4,'aede493a',.7)
 for j in range(96):
  a=pi*j/48;r=rad+(8 if j%4==0 else 3)
  line([cx+rad*cos(a),cy+rad*sin(a),cx+r*cos(a),cy+r*sin(a)],'bcf94b99',.9)
 for j in range(4):
  place(cx,cy,1,rot=pi*.5*j)
  line([0,0,rad+18,0],'bdf76561',.65);restore()
def contours(cx,cy,n=32):
 for j in range(n):
  points=[]
  for k in range(181):
   a=k*pi/90;r=(j*6+10)*(1+.09*sin(5*a+j*.06)+.04*sin(8*a)+.026*sin(12*a-j*.18)+.16*cos(3*a+j*.03))
   points.extend([cx+r*cos(a),cy+r*sin(a)*.86])
  line(points,'79907f47' if j%5==0 else '79907f2b',.65)
def courser(x,y,k):
 place(x,y,k)
 ink='131b18'
 # Full profile and sweep of the mane
 outer='M15 221L20 192C25 170 60 151 75 132L82 104L62 125L51 128L26 148L10 145L1 128L13 110L27 77L48 54L50 12L72 32L91 1L96 31C149 39 184 99 179 191L176 221Z'
 path(outer,A)
 path('M15 221L20 192C25 170 60 151 75 132L82 104L62 125L51 128L26 148L10 145L1 128L13 110L27 77L48 54L50 12L72 32L91 1L96 31C149 39 184 99 179 191L176 221Z',ink,2)
 path('M121 218C151 156 133 80 93 41C139 58 169 103 166 190L168 218Z',ink)
 path('M97 43C144 69 156 127 152 175C150 111 128 70 97 43Z',A)
 for j in range(13):
  a=j/12
  line([137+a*31,62+a*113,152+a*29,68+a*102],ink,1.5)
 path('M12 145L23 135L37 131L58 111L73 108L99 75L86 106L62 127L54 128L26 150Z',ink)
 path('M22 117L18 127L24 125L32 113ZM44 69L76 51L65 68L51 72L44 81ZM57 44L55 25L65 35ZM77 36L89 12L86 31Z',ink)
 dot(57,65,2.65,A)
 path('M26 98L42 76L38 93L31 94Z',ink)
 path('M20 204C45 161 101 160 105 80C119 143 83 146 88 182L123 206Z',ink)
 path('M27 206C52 172 84 164 99 121C85 166 48 183 51 199Z',A)
 save();path('M103 80C131 157 95 154 133 190L129 202L89 185Z',None)
 hatch(78,80,65,130,ink,4,1.4);restore()
 path('M23 184C42 150 78 153 82 102C94 144 43 160 23 184Z',ink)
 path('M3 228L12 205L169 205L179 228Z',A)
 path('M11 203L172 203L176 211L9 211Z',ink)
 rect(6,221,170,3,ink);rect(0,229,181,6,A)
 restore()
def acta(y,msg,ico='arrow',width=350):
 notch(20,y,width,56,A)
 text(38,y+36,msg,18,B,'e','l',-.25)
 icon(width-9,y+28,ico,B,24,2.2)
def ahome():
 ah()
 save();rect(0,61,390,421,None)
 rect(0,61,390,421,((300,260,2,300,260,245),['283726','101719',B]))
 grid(-5,61,420,420,35,'ffffff10');contours(331,185,36)
 radar(292,256,113)
 courser(211,147,.955)
 rect(0,365,390,117,grad(365,453,'0c101200',B))
 restore()
 rect(20,89,8,8,A);mono(37,97,'DAILY BATTLE',A)
 mono(370,97,'CHS–007',T,11,'r')
 loud(17,186,'Queen',82,fit=181)
 loud(18,251,'vs',46,A,fit=45)
 loud(70,252,'Three',63,fit=131)
 loud(15,322,'Minors',80,fit=189)
 mono(21,362,'30 PTS',T,12);icon(96,358,'swap',S,18);mono(120,362,'30 PTS',A,12)
 acta(407,'Choose your winner')
 mono(20,513,'OPERATIONS',S);hatch(117,505,253,8,'536069',5,1.25)
 for j,(ic,m,sub) in enumerate([('build','Build a battle','Set up two armies'),('play','Play Stockfish','Levels I–X'),('book','Learn','Lessons and puzzles')]):
  y=533+j*91
  line([20,y,370,y],D)
  icon(39,y+45,ic,A,29)
  text(79,y+40,m,22,T,'e','l',-.55)
  text(79,y+63,sub,14,S)
  icon(356,y+45,'up',T,20)
 line([20,806,370,806],D)
def aarmy():
 ah('ARMY BUILDER')
 loud(18,110,'Queen vs Three Minors',41,T,345)
 for j,(x,name,c) in enumerate([(20,'QUEEN',A),(205,'THREE MINORS',T)]):
  mono(x,147,name,c,10.5)
  text(x+165,148,'30 pts',17,c,'e','r',-.4)
  ticks(x,161,167,30,c)
 mono(195,193,'EQUAL MATERIAL',S,10,'m')
 board(219,328,1)
 rect(20,584,350,1,D);rect(20,582,138,3,A)
 mono(20,610,'WHITE UNITS',A);icon(141,606,'swap',A,19)
 icon(304,606,'undo',S,20);icon(357,606,'eraser',S,21)
 for j,n in enumerate('KQRBNP'):
  x=20+59*j
  rect(x,626,54,62,'20292d' if j!=1 else '2b3920')
  if j==1:rect(x,626,54,62,A,1.3)
  piece(x+25,652,38,n)
  mono(x+27,680,['1','1','2','0','1','8'][j],A if j==1 else S,11,'m')
 mono(20,734,'GAMES')
 for j,n in enumerate([2,4,6,10,20]):
  x=131+54*j
  if not j:rect(x-22,711,44,37,T)
  text(x,735,n,15,B if not j else T,'b','m')
 acta(764,'Run battle','battle')
def aresult():
 ah('BATTLE REPORT')
 save();rect(0,61,390,307,None);contours(343,164,32);grid(0,61,390,320,40,'ffffff0d')
 radar(344,195,113);restore()
 mono(20,99,'CHS–007   /   FINAL',A)
 loud(17,160,'Three Minors win',55,T,345)
 loud(16,299,'1',158,A,84,stretch=.98)
 line([111,247,161,247],T,12)
 loud(173,299,'0',158,T,101,stretch=.95)
 mono(367,296,'1 DRAW',T,13,'r')
 mono(20,330,'THREE MINORS',A,11);mono(184,330,'QUEEN',T,11)
 rect(20,358,350,1,D)
 text(20,399,'Game 1 evaluation',19,T,'e','l',-.4);mono(370,398,'MATE  /  44',A,10,'r')
 chart(70,423,294,114,1)
 for j,(result,moves) in enumerate([('Three Minors','44 moves'),('Draw','62 moves')]):
  y=578+61*j
  line([20,y,370,y],D)
  mono(20,y+35,'0'+str(j+1),S,12);text(61,y+36,result,16,T,'b')
  mono(314,y+35,moves,S,11,'r',0);triangle(356,y+30,A)
 line([20,700,370,700],D)
 acta(728,'Share result','share',280);rect(312,728,58,56,D);icon(341,756,'repeat',T)
 mono(195,815,'STOCKFISH   /   2 GAMES',S,10,'m')

# House of Tides
N='081d30';M='11314b';P='fff1d8';FIRE='ff997a';SEA='93c6ca';G='d4b78b'
def swell(y,amp,period,phase):
 return [d for x in range(-4,397,4) for d in (x,y+amp*(sin(x/period+phase)+.45*cos(1.5*x/period+phase)+.36*sin(2.45*x/period+phase)))]
def ship(x,y,k):
 place(x,y,k)
 navy='071a2e';gold='efbb82'
 # Deck and hull
 path('M-95 -20L-58 -15L-56 -9L35 -9L42 -14L68 -14L73 -21L100 -23L87 -6L67 13L-68 13Z',navy)
 for j in range(3):line([-84,-14+4*j,-62,-10+4*j,-58,-5+4*j,47,-5+4*j,79,-14+4*j],gold,1)
 for j in range(12):dot(-51+j*10,4,1.25,gold)
 line([-80,-7,-115,-43],navy,2.5)
 for a,b in [(-65,-82),(-15,-157),(53,-115)]:
  line([a,0,a,b],navy,2.8)
  path('M0 0L1 0',navy)
  for dx in [-56,-41,40,54]:
   line([a,b+12,a+dx,-14],navy,1)
  place(a,b)
  path('M0 1C-14 -7 -23 6 -43 -3L-34 5L-41 9C-20 14 -16 4 0 10Z','ef7255' if b!=-157 else navy)
  restore()
 for a,b,w,h in [(53,-90,52,29),(53,-57,64,39),(-67,-60,36,40),(-17,-130,56,30),(-17,-94,86,72)]:
  place(a,b,w/80,h/70)
  line([-48,0,49,0],navy,2.9)
  sail='M-39 1L39 1C28 29 31 49 45 68C12 60 -12 61 -50 70C-56 43 -45 23 -39 1Z'
  path(sail,grad(0,68,'f8d798','ffefce','eaa674'))
  path(sail,navy,1.6)
  save();path(sail,None)
  for j in range(-40,41,10):
   path(f'M{j} 1C{j-11} 30 {j-12} 53 {j-2} 68','9b4d3a75',.75)
  path('M-39 1C-42 21 -61 63 44 62L46 71L-60 78L-64 11Z','a2483533')
  restore()
  if w==86:
   place(-7,32,.78)
   path('M-18 17L-16 12L-13 11L-11 -6L-16 -10L-16 -20L-9 -20L-9 -14L-4 -14L-4 -20L4 -20L4 -14L9 -14L9 -20L16 -20L16 -10L11 -6L13 11L16 12L18 17Z','913b32')
   path('M-3 17L-3 7C-3 2 3 2 3 7L3 17Z','fbe3b5')
   restore()
  restore()
 restore()
def seascape(y,h,large=True):
 save();rect(0,y,390,h,None)
 place(0,y)
 rect(0,0,390,h,grad(0,h,N,'194463','538891','ec946f'))
 cx=215 if large else 302
 cy=h*.5 if large else h*.55
 r=88 if large else 71
 dot(cx,cy,r,grad(cy-r,cy+r,'ffc48d','ff7056','dc4e43'))
 save();dot(cx,cy,r,None)
 for j in range(23):rect(cx-r,cy-28+j*6,2*r,.3+j*.065,'ffe7be42')
 restore()
 rng=random.Random(432)
 for j in range(54):
  xx=rng.uniform(0,390);yy=rng.uniform(5,h*.54)
  if (xx-cx)**2+(yy-cy)**2>r*r:dot(xx,yy,rng.uniform(.25,1),'fff3d788')
 for x,yy,l in [(38,65,78),(103,69,35),(282,49,137),(334,43,63),(296,52,71),(-8,105,164),(73,109,103),(252,124,108),(16,99,32)]:
  line([x,yy,x+l,yy],P+'73',.85)
 for x,yy,z in [(64,83,1),(83,74,.55),(55,96,.62),(325,82,.72),(312,90,.45)]:
  place(x,yy,z)
  path('M-10 -4C-3 -4 -2 -1 0 2C2 -2 6 -5 11 -6',P,1.3);restore()
 base=h-49
 for j,col in enumerate(['397083','2a556a','173c55']):
  coords=[]
  for x in range(-5,398,4):
   yy=base-4-(.4+.6*cos(x/66))*(53-9*j+12*sin(x/17+j)+6*sin(x/8)+rng.random()*5)+j*7
   coords.extend([x,yy])
  line([*coords,395,h,-5,h],col,0)
  line(coords,P+'68',.7)
 for x,z in ([(51,.24),(332,.32),(376,.17)] if large else [(340,.23)]):
  ship(x,base,z)
 for j in range(6):
  yy=base+j*11-4
  coords=swell(yy,4+j*1.4,14+j*2.4,j*1.37)
  if j==1:ship(194 if large else 296,yy-6,1 if large else .69)
  line([*coords,399,h+10,-4,h+10],['45798a','276076','174358','0e354c','0b263b',N][j],0)
  line(coords,['b8daca','a9daca','7db4b7','47909f','266076','173d50'][j],1.25)
  for m in range(1,4):
   line([a if t%2==0 else a+m*2.6 for t,a in enumerate(coords)],'93d1cc4a',.6)
 rect(0,h-24,390,24,grad(h-24,h,N+'00',N))
 restore();restore()
def vmark(x,y,k=1):
 place(x,y,k);icon(0,-4,'build',FIRE,21,2)
 for j in [6,10]:
  line([-14,j-2,-7,j+1,0,j-2,7,j+1,14,j-2],G,1.5)
 restore()
def bh(title=''):
 start();rect(0,0,390,844,N)
 if title:
  icon(30,33,'back',P,22)
  text(195,40,title,22,P,'l','m',-.5)
  icon(358,33,'bars',P,22)
  rect(22,63,346,.75,'466373')
 else:
  vmark(37,35)
  text(62,42,'Chess Legion',24,P,'t','l',-.75)
  icon(358,34,'bars',P,22)
def label(x,y,msg,c=G,anchor='m',size=10):
 text(x,y,msg,size,c,'b',anchor,1.85)
def diamond(x,y,c=G):
 place(x,y,1,rot=pi/4);rect(-2.35,-2.35,4.7,4.7,c);restore()
def nav(active):
 rect(0,763,390,81,'071827')
 rect(0,763,390,1,'2a475b')
 for j,(ic,n) in enumerate([('home','Home'),('battle','Battle'),('play','Play'),('book','Learn')]):
  x=51+96*j;c=FIRE if j==active else 'a6c1cd'
  if j==active:rect(x-24,763,48,2,FIRE)
  icon(x,792,ic,c,22,1.7)
  text(x,820,n,12,c,'m','m')
def flagbutton(x,y,w,msg,ic=None):
 h=53
 def shape(offset,col,lw):
  z=offset;g=7
  line([x+z,y+g+z,x+g+z,y+z,x+w-g-z,y+z,x+w-z,y+g+z,x+w-z,y+h-g-z,x+w-g-z,y+h-z,x+g+z,y+h-z,x+z,y+h-g-z,x+z,y+g+z],col,lw)
 shape(0,grad(y,y+h,'ffb38b',FIRE),0);shape(4,'913f3580',.7)
 text(x+w/2-(11 if ic else 0),y+33,msg,17,N,'t','m',-.45)
 if ic:icon(x+w/2+measure_btn(msg),y+26,ic,N,20,2)
def measure_btn(msg):return len(msg)*4.2+8
def bhome():
 bh();seascape(62,258)
 label(195,345,'BATTLE OF THE DAY',FIRE)
 for x in [87,303]:
  diamond(x,341);line([x+(-48 if x<100 else 48),341,x,341],G,.7)
 text(195,399,'Queen',49,P,'l','m',-1.8)
 text(195,429,'vs',20,FIRE,'it','m')
 text(195,478,'Three Minors',49,P,'l','m',-1.8)
 text(195,519,'Equal points. Who wins?',16,SEA,'m','m',-.15)
 for j,n in enumerate(['Queen','Three Minors']):
  x=22+178*j
  rect(x,542,168,81,M)
  rect(x,542,168,81,G if not j else SEA,.85)
  piece(x+28,582,35,'Q' if j==0 else 'n',P,N,P)
  text(x+53,577,n,15,P,'t','l',-.45)
  text(x+53,600,'30 pts',14,SEA)
 flagbutton(22,643,346,'Build a battle','arrow')
 text(195,732,'Play Stockfish   ·   Levels I–X',14,P,'m','m')
 nav(0)
def barmy():
 bh('Army builder')
 text(195,100,'Queen vs Three Minors',23,P,'l','m',-.65)
 for j,(y,msg,n) in enumerate([(115,'Three Minors','n'),(534,'Queen','Q')]):
  piece(39,y+18,30,n,P,N,P)
  text(65,y+24,msg,17,P,'t','l',-.35)
  text(366,y+25,'30 pts',18,FIRE if j else SEA,'t','r')
  rect(23,y+(40 if not j else -5),344,2,SEA if not j else FIRE)
  diamond(195,y+(41 if not j else -4),SEA if not j else FIRE)
 board(178,328,2)
 rect(22,585,346,1,'446476')
 label(22,613,'WHITE UNITS',FIRE,'l')
 icon(155,609,'swap',FIRE,19)
 icon(302,608,'undo',P,20);icon(357,608,'eraser',P,21)
 for j,n in enumerate('KQRBNP'):
  x=50+j*58
  if j==1:
   dot(x,654,24,'33404b');dot(x,654,24,FIRE,1)
  piece(x,653,36,n,P,N,P)
  text(x,697,[1,1,2,0,1,8][j],14,SEA,'b','m')
 rect(22,714,346,1,'446476')
 text(23,749,'Series length',16,P)
 text(333,749,'2 games',16,P,'b','r')
 icon(359,744,'down',FIRE,17)
 flagbutton(22,769,346,'Run battle','arrow')
def bresult():
 bh('Battle report');seascape(65,194,False)
 rect(0,65,270,194,((0,0,270,0),[N,N+'dc',N+'00']))
 label(23,113,'FINAL SCORE',FIRE,'l')
 text(20,202,'1 – 0',81,P,'l','l',-4,190)
 text(24,237,'1 draw',17,P,'m')
 text(21,300,'Three Minors win',37,P,'l','l',-1.3,345)
 text(23,331,'One win and a draw against the Queen.',15,SEA,'m','l',-.25)
 rect(22,355,346,.8,'446476')
 text(22,393,'Evaluation',20,P,'t','l',-.45)
 text(327,392,'Game 1',14,SEA,'b','r');icon(353,387,'down',SEA,18)
 chart(72,418,289,94,2)
 for j,(name,res) in enumerate([('Game 1','Three Minors · 44 moves'),('Game 2','Draw · 62 moves')]):
  y=551+j*53
  rect(22,y,346,.7,'446476')
  text(22,y+33,name,14,SEA,'m')
  text(105,y+33,res,15,P,'m','l',-.35)
  dot(352,y+27,14,G,.9);triangle(353,y+27,G,5)
 flagbutton(22,684,346,'Share result','share')
 nav(1)

# The Vanguard
INK='181216';RED='ff4829';PINK='ffb9be';MILK='fff1e9';ASH='d2babc';RULE='584146'
def heavy(x,y,msg,sz,col,anchor='l',fit=None):
 text(x,y,msg,sz,col,'h',anchor,-sz*.019,fit)
def star(x,y,r,n,c,inner=.6,rot=0):
 pts=[]
 for j in range(n*2):
  a=rot+j*pi/n;rr=r*(inner if j%2 else 1)
  pts.extend([x+rr*cos(a),y+rr*sin(a)])
 line(pts,c,0)
def crest(x,y,c=RED):
 place(x,y)
 path('M-16 -14L-10 -14L-10 -8L-4 -8L-4 -14L4 -14L4 -8L10 -8L10 -14L16 -14L16 -2L0 11L-16 -2Z',c)
 path('M-16 3L0 16L16 3L16 9L0 22L-16 9Z',c)
 restore()
def ch(name=''):
 start();rect(0,0,390,844,INK)
 if not name:
  crest(34,31)
  heavy(62,44,'Chess Legion',31,MILK)
 else:
  icon(31,34,'back',PINK,24,2.25)
  heavy(57,43,name,25,MILK)
 icon(355,34,'bars',MILK,25,2.4)
def screen(x,y,w,h,col,gap=5,rad=1.5):
 for j in range(int(h/gap)):
  for k in range(int(w/gap)):
   dot(x+k*gap+(j%2)*gap/2,y+j*gap,rad*(1-j*gap/h)**.62,col)
def printqueen(x,y,k):
 place(x,y,k)
 path('M-47 0L-43 -12L-34 -19L-35 -25L-28 -31C-10 -56 -18 -86 -23 -96L-29 -99L-29 -107L-44 -151L-22 -129L-26 -169L-9 -132L0 -178L10 -132L27 -169L22 -129L44 -151L29 -107L29 -99L23 -96C17 -86 12 -56 28 -31L35 -25L34 -19L43 -12L47 0Z',PINK)
 for a,b in [(-44,-151),(-26,-169),(0,-178),(27,-169),(44,-151)]:dot(a,b,5.7,PINK)
 path('M0 -178L10 -132L27 -169L22 -129L44 -151L29 -107L29 -99L23 -96C17 -86 12 -56 28 -31L35 -25L34 -19L43 -12L47 0L-16 0L-12 -14L-2 -20L-12 -22L-9 -31C0 -55 0 -74 -1 -98L-16 -101L-3 -102Z',INK)
 for a,b in [(0,-178),(27,-169),(44,-151)]:dot(a,b,5.7,INK)
 path('M-38 -16L37 -18L-36 -20ZM-28 -30L32 -27L26 -32ZM-28 -110L31 -105L25 -110Z',INK)
 save();path('M-25 -29C-8 -50 -15 -78 -16 -96L3 -98L4 -28Z',None);screen(-22,-96,36,76,INK,3,1.05);restore()
 restore()
def printbishop(x,y,k):
 place(x,y,k)
 path('M-36 0L-35 -10L-25 -16L-26 -21C-15 -34 -13 -55 -14 -69L-21 -72L-21 -78C-43 -108 -15 -116 0 -142L10 -128L-6 -105L13 -124C30 -108 35 -90 21 -78L21 -72L14 -69C14 -55 15 -34 26 -21L25 -16L35 -10L36 0Z',INK)
 dot(0,-140,6,INK)
 path('M5 -74L22 -77L14 -69C14 -55 15 -34 26 -21L17 -22C8 -37 9 -58 5 -74ZM12 -119C26 -106 30 -86 14 -83C21 -91 18 -106 12 -119ZM-8 -15L26 -17L33 -11Z',RED)
 restore()
def poster(y):
 place(0,y);rect(0,0,390,240,None)
 for j in range(11):
  a=3.12+j*.316
  line([187,236,187+500*cos(a),236+500*sin(a),187+500*cos(a+.142),236+500*sin(a+.142)],PINK+'8c',0)
 rect(0,0,390,51,grad(0,51,RED,RED+'00'))
 dot(188,202,91,PINK)
 save();dot(188,202,91,None);screen(98,111,185,185,RED,5,1.9);restore()
 # Emblems on the two opposing staircases
 for j in range(7):
  rect(0,163+j*13,66+j*21,90,INK)
  rect(287-j*21,150+j*15,150+j*21,91,INK)
  if j<6:line([287-j*21,150+j*15,390,150+j*15],RED,1.3)
 printbishop(30,164,.89);printbishop(85,177,.77)
 rect(78,176,35,54,INK)
 rect(249,150,44,14,INK);rect(236,165,44,14,INK);rect(223,180,44,14,INK)
 rect(210,195,44,14,INK);rect(197,210,49,14,INK)
 place(179,104,-.47,.47)
 path('M0 181C2 133 64 118 59 78L40 100L29 101L7 114L-4 96L26 39L28 10L48 19L63 2L65 21C117 39 125 79 128 180Z',INK)
 path('M19 77L37 45L53 41L38 52ZM70 34C107 46 119 101 112 160C99 111 112 87 70 34Z',RED)
 restore()
 rect(102,187,83,53,INK)
 for j in range(4):line([95+j*8,187+j*14,185,187+j*14],RED,1)
 printqueen(301,151,.807)
 for j in range(4):
  line([0,183+j*17,62+j*22,195+j*15,0,188+j*17],PINK,0)
 for j in range(3):
  line([390,185+j*18,288-j*28,216+j*10,390,190+j*18],RED,0)
 restore()
def ccta(y,msg,ico='arrow',col=RED,x=18,w=354):
 rect(x,y,w,57,col)
 heavy(x+16,y+37,msg,23,INK)
 icon(x+w-30,y+28,ico,INK,25,2.3)
def chome():
 ch()
 rect(0,68,390,421,RED)
 text(18,100,'DAILY BATTLE',12,INK,'b','l',1.45)
 text(371,100,'CHS — 007',12,INK,'b','r',1.3)
 rect(18,111,354,1.5,INK)
 poster(249)
 heavy(15,177,'Queen',75,INK,'l',261)
 heavy(267,177,'vs',50,INK)
 heavy(15,238,'Three Minors',67,INK,'l',354)
 rect(0,489,390,2,PINK)
 text(19,523,'30 pts vs 30 pts',16,PINK,'b','l',-.4)
 text(369,523,'Stockfish',15,ASH,'m','r',-.4)
 ccta(542,'Predict the winner','up',PINK)
 for j,(title,sub) in enumerate([('Build a battle','Custom armies'),('Play','Levels I–X'),('Learn','Lessons & puzzles')]):
  y=623+j*64
  rect(18,y,354,1,RULE)
  heavy(18,y+41,title,24,MILK)
  text(328,y+39,sub,14,ASH,'m','r',-.45)
  icon(360,y+33,'more',RED,19,2.4)
def carmy():
 ch('Army builder')
 rect(18,67,354,1,RULE)
 heavy(17,109,'Queen vs Three Minors',32,MILK,'l',353)
 for j,(x,col,name) in enumerate([(18,PINK,'Queen'),(197,RED,'Three Minors')]):
  rect(x,129,175,52,col)
  text(x+10,160,name,14,INK,'b','l',-.5)
  heavy(x+164,161,'30 pts',19,INK,'r')
 board(199,344,3)
 text(18,584,'UNIT ROSTER',12,PINK,'b','l',1.35)
 icon(306,580,'undo',MILK,21,2.1);icon(359,580,'eraser',MILK,21,2.1)
 for j in range(2):
  y=599+j*51
  rect(18,y,354,48,PINK if not j else '38272f')
  for m,n in enumerate('KQRBNP'):
   x=18+m*59
   if m:rect(x,y,1,48,INK+'40' if not j else RULE)
   if j==0 and m==1:rect(x,y,59,48,RED)
   piece(x+23,y+24,36,n if not j else n.lower(),MILK,INK,PINK)
   text(x+48,y+19,[[1,1,2,0,1,8],[1,0,2,2,2,8]][j][m],13,MILK if j else INK,'b','m')
 text(19,744,'Games',17,MILK,'b','l',-.5)
 for j,num in enumerate([2,4,6,10,20]):
  x=141+j*52
  if j==0:dot(x,738,20,PINK)
  text(x,744,num,16,MILK if j else INK,'b','m')
 ccta(768,'Run battle','arrow')
def cresult():
 ch('Battle result')
 rect(0,68,390,322,RED)
 screen(1,68,390,102,'80183285',6,1.5)
 heavy(16,136,'Three Minors win',48,INK,'l',352)
 rect(19,156,352,2,INK)
 heavy(8,323,'1',205,INK)
 rect(119,244,70,19,INK)
 heavy(192,323,'0',205,INK)
 place(326,292,1,rot=-.17)
 star(0,0,55,18,PINK,.86)
 heavy(0,-1,'1',34,INK,'m')
 text(0,19,'DRAW',13,INK,'b','m',.3)
 restore()
 text(19,365,'THREE MINORS',13,INK,'b','l',.8)
 text(212,365,'QUEEN',13,INK,'b','l',.8)
 heavy(18,439,'Evaluation',27,MILK)
 text(341,438,'Game 1',15,PINK,'b','r')
 icon(362,433,'down',PINK,17,2)
 chart(71,464,293,100,3)
 for j,(title,body) in enumerate([('Three Minors','Mate · 44 moves'),('Draw','62 moves')]):
  y=607+j*62
  rect(18,y,354,1,RULE)
  text(18,y+37,'0'+str(j+1),14,RED,'b')
  heavy(57,y+38,title,20,MILK)
  text(322,y+37,body,14,ASH,'m','r',-.45)
  triangle(357,y+31,PINK,7)
 rect(18,731,354,1,RULE)
 ccta(758,'Share result','share',RED,w=286)
 rect(315,758,57,57,PINK);icon(343,786,'repeat',INK,23,2.1)

titles=['Signal Corps','House of Tides','The Vanguard']
pages=['Home','Army','Result']
def sheet(res=2):
 start(1302,2880)
 rect(0,0,1302,2880,'212329')
 text(42,62,'Chess Legion',36,'ffffff','e','l',-.9)
 text(1260,61,'ASTRA     /     MOBILE CONCEPTS      01 — 03',14,'ced1d8','rb','r',1)
 for j,name in enumerate(titles):
  c=[A,FIRE,RED][j];y=96+j*929
  rect(42,y,1218,1,'55565c')
  rect(42,y+17,45,29,c);text(64,y+37,'C'+str(j+1),16,INK,'b','m')
  text(101,y+41,name,26,'ffffff','e','l',-.5)
  for m,page in enumerate(pages):
   x=42+m*414
   text(x+390,y+40,['HOME','ARMY BUILDER','RESULT'][m],14,'dddfe3','rb','r',1.7)
   img=bind('image_surface_create_from_png',p,s)(f'C{j+1}/{page.lower()}.png'.encode())
   assert bind('image_surface_get_width',i,p)(img)==780
   assert bind('image_surface_get_height',i,p)(img)==1688
   place(x,y+61,.5);set_source_surface(img,0,0);paint();restore()
   bind('surface_destroy',None,p)(img)
 finish('concepts_sheet',res=res)
if __name__=='__main__':
 import sys
 if 'sheet' not in sys.argv:
  for j,group in enumerate([(ahome,aarmy,aresult),(bhome,barmy,bresult),(chome,carmy,cresult)]):
   for f,page,desc in zip(group,pages,['Queen vs Three Minors · 30 pts vs 30 pts · Play Stockfish at levels I–X','Queen vs Three Minors · 30 pts vs 30 pts · 2 games','Three Minors 1 – 0 · 1 draw against Queen']):
    f();finish(f'C{j+1}/{page.lower()}',f'{titles[j]} · {page} · {desc}')
 sheet()

