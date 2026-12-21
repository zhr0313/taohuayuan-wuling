"""Additional sculpt pass on the nineteen existing MPFB heads.
All edits happen before subdivision and before baking attachments. Keep the
same ordered surface, UVs and hand/face animation channels as the master."""
from heads import *
from fields import fields
import sys
# notes, dimensions in millimetres; the split between eye height and width
# is important to preserve the individual fold and the outer canthus.
# frame, orbital span, eye height, canthus, taper, zygoma, jaw, chin, bridge,
# nose wing, projection, cupid, mouth, brow, temple
traits=[
[.42,1.15,.17,-.18,.41,.23, .04,.41,.38,.18,.021, .04,.1,.07,.0], # 村老
[.54,1.316,.237,.186,.563,.31,-.15,.18,.42,.598,.277,.41,.21,.137,.162],
[.86,1.47,.19,.58,1.0,.53,.21,.42,.91,.72,.192,.46,.38,.26,.23],
[.61,1.15,.28,.21,.52,.23,.1,.09,.33,.47,.35,.33,.21,.13,.18],
[.39,1.13,.06,-.26,.56,.43,.32,.22,.73,.13,.235,-.04,.11,.19,.22], # 邻翁
[.31,1.21,.02,.14,.37,.23,.38,.27,.47,.11,.122,.11,.13,.29,.0],
[.75,1.43,.17,.21,.89,.46,.04,.54,.61,.55,.26,.18,.23,.12,.22],
[.38,1.31,.09,.35,.76,.37,.31,.42,.72,.33,.07,.17,.13,.25,.21],
[.72,1.33,.16,.21,.77,.45,.07,.36,.68,.52,.12,.32,.18,.16,.08], # 刘子骥
[.23,1.12,.11,.13,.53,.29,.23,.12,.31,.41,.24,.08,.17,.12,.09],
[.64,1.25,.21,.08,.82,.31,.18,.45,.59,.71,.33,.18,.32,.18,.16],
[.14,.63,.17,.12,.22,.066,.0,.04,.12,.3,.20,.26,.32,.01,.03], # 垂髫
[.24,.72,.21,.17,.19,.096,.0,.03,.13,.51,.19,.13,.31,.0,.1],
[.62,1.32,.25,.57,.68,.34,.06,.28,.47,.61,.18,.34,.38,.18,.13],
[.73,1.25,.12,-.08,.72,.6,.52,.26,.27,.14,.18,.07,.14,.18,.12],
[.54,1.21,.05,-.19,.43,.49,.18,.15,.58,.19,.25,.0,.12,.11,.02],
[.874,1.243,.272,.62,.997,.387,-.099,.346,.633,.798,.347,.566,.302,.19,.144], # 摘花人
[.84,1.43,.11,.27,.88,.54,.33,.31,.79,.42,.16,.24,.23,.23,.05], # 菜农
[.18,.92,.13,-.24,.21,.17,.11,.15,.24,.21,.105,.09,.12,.02,.1]]
def gau(x,s):return np.exp(-(x/s)**2)
def shape_role(id):
 name,p=profiles[id]
 p=p.copy()
 femme=id in [1,3,12,13,16,18]
 elderly=id in (0,4,8,18)
 kid=id in (11,12)
 fat,width,gap,cant,taper,cheek,jaw,tip,ridge,nose,proj,bow,lip,brow,temple=traits[id]
 if id==2:
    p=shape('male',.20,{'head-square':.17,'chin-width-incr':.24,'cheek-bones-incr':.39,'mouth-angles-up':.32,'nose-scale-depth-incr':.36,'chin-bones-incr':.45},-.038,.42)
 if id==1:
    p=shape('female',.045,{'head-oval':.31,'cheek-volume-incr':.38,'mouth-angles-up':.296,'nose-point-up':.167,'chin-width-decr':.21},-.156,.1)
 if id==16:
    p=shape('female',.088,{'head-round':.066,'nose-point-up':.29,'mouth-angles-up':.41,'eye-corner2-up':.175,'cheek-volume-incr':.21,'forehead-temple-incr':.07},-.039,-.12)
 if id==17:
    p=shape('male',.39,{'head-rectangular':.095,'head-square':.11,'cheek-bones-incr':.65,'chin-bones-incr':.12,'chin-width-incr':.13,'nose-volume-incr':.15,'mouth-scale-horiz-incr':.18,'mouth-angles-up':.14},.071,.41)
 if id==13:
    p=shape('female',.26,{'head-diamond':.22,'nose-scale-depth-incr':.31,'chin-width-decr':.29,'mouth-angles-up':.2,'cheek-bones-incr':.31,'eye-epicanthus-out':.07},-.05,.11)
 def adjust(k,v):
    if v:
     folder=k.split('-')[0]
     delta=both(k) if folder in ('eye','cheek') else target(folder+'/'+k)
     p[:]+=v*delta
 adjust('head-fat-decr',fat*(.148 if femme else .23))
 adjust('head-invertedtriangular',taper*(.198 if femme else .166))
 adjust('chin-width-decr',taper*.191)
 adjust('chin-triangle',tip*.571)
 adjust('chin-prominent-incr',jaw*.61)
 adjust('chin-bones-incr',jaw*.284)
 adjust('forehead-temple-incr',temple*.187)
 adjust('eyebrows-trans-down',brow*.461)
 adjust('nose-scale-depth-incr',proj)
 adjust('nose-width3-decr',nose)
 adjust('nose-width2-decr',nose*.45)
 adjust('nose-greek-incr',ridge)
 adjust('mouth-cupidsbow-incr',bow*.672)
 adjust('mouth-scale-horiz-decr',lip)
 adjust('mouth-lowerlip-volume-decr',lip*.773)
 adjust('mouth-upperlip-height-decr',lip*.71)
 adjust('eye-scale-incr',width*.58)
 adjust('eye-trans-out',.199*width)
 adjust('eye-corner1-up',cant*.883)
 adjust('eye-height2-incr',gap*.364)
 adjust('eye-height3-incr',gap*.48)
 adjust('eye-eyefold-concave',.108*width)
 # Soft tissue volumes flow continuously from the orbit to the temporal
 # plane. Localised corner and cheek adjustments do not modify the skull.
 x,y,z=(p.T*1000)
 X=np.abs(x)
 gate=smooth(-6,53,z)
 # Soften the hard notch between the chin and the angle of the jaw.
 sideVol=smooth(-30,24,z)*smooth(22,42,X)*gau(y+66,29)
 p[:,0]+=.001*np.sign(x)*sideVol*({2:1.76,17:1.83,16:1.051,13:2.36,1:1.31,8:1.74,6:1.36}.get(id,.36))
 # Keep the youthful cheek and the corners of the mouth in one curve.
 if id in [1,2,13,16,17,6,8]:
    p[:,2]+=.001*gate*gau(X-20,13)*(1.68 if femme else .98)*gau(y+67,14)
  
 center=(p[13352]+p[13370])*.5*1000
 ex,ey,ez=center
 lens=gate*gau(y-ey,14)*gau(X-ex,24)
 ax=np.sign(x)*(X-ex)
 p[:,0]+=.001*lens*ax*(.071+.027*taper)
 p[:,1]+=.001*lens*((X-ex)*(.039*cant-.036)+(y-ey)*(-.118 if not femme else -.065))
 # Shape the wet margin: inner and outer canthi sit higher than the
 # deepest point of the lower lid, most strongly on the medial side.
 eyeY=y-ey;eyeX=X-ex
 crease=gate*gau(eyeY,9.5)*gau(eyeX,24)
 raised=1.413*gau(eyeX+12.4,5.9)-.351*gau(eyeX-1.7,6.5)
 lidSet=eyeY*(-.079 if kid else -.068 if femme else -.045)
 p[:,1]+=.001*crease*(raised+lidSet+.311*gau(eyeX-10.,4.8))
 # Tighten the plane behind the cheekbone without pulling the corners
 # of the mouth. Preserve the weight of the lower face on older people.
 jawMask=smooth(-9,-97,y)*smooth(-165,-111,y)*smooth(-44,16,z)*smooth(10,48,X)
 p[:,0]-=.001*np.sign(x)*(2.37*taper+.62*fat)*jawMask
 p[:,2]+=.001*gate*(3.04*cheek*gau(X-39,20)*gau(y+23,21)-1.25*fat*gau(X-48,15)*gau(y+61,20))
 p[:,2]+=.001*gate*(.92*ridge*gau(X,8.6)*gau(y+14,23)-.87*lip*gau(X,27)*gau(y+69,19))
 p[:,1]-=.001*gate*smooth(-84,-108,y)*smooth(-145,-116,y)*gau(x,35)*tip*2.37
 # Facial proportions: the woman in the village has round, high malar
 # pads and a deeper cupid's bow. The flower picker has a longer taper,
 # an oblique lid crease and a light break beside the lower lip.
 if id in [1,16,13]:
    u=gate*smooth(-16,-68,y)*smooth(-139,-98,y)
    stretch={1:-.519,13:.686,16:1.17}[id]
    p[:,1]-=.001*(stretch*1.11*u+.96*stretch*gau(y+92,19)*gate)
    p[:,2]+=.001*(.69 if id==16 else 1.13)*gate*gau(X,18)*gau(y+66,4.83)
    p[:,2]+=.001*gate*gau(X-36,16)*gau(y+25,17.8)*({1:1.02,13:-.39,16:.23}[id])
    p[:,0]-=.001*np.sign(x)*gau(X-38,19)*gate*gau(y+78,26)*stretch*1.29
    p[:,1]+=.001*gate*gau(eyeX,16.1)*gau(eyeY,8.6)*(.063*stretch*eyeX-.014*eyeY)
    p[:,2]+=.001*gate*gau(X,7.79)*gau(y+31,12)*stretch*.882
 if id in [0,8,18,4]:
    # Gravity softens the upper lid. The thin volume under it breaks into
    # a short trough just before the convex plane of the cheek.
    sag={0:.964,8:.636,4:.681,18:.883}[id]
    p[:,2]+=.001*sag*gate*gau(eyeX-1,13)*(1.36*gau(eyeY+8.3,3.85)-.582*gau(eyeY+13.5,2.41))
    p[:,1]-=.001*sag*gate*gau(eyeX-5,12.4)*gau(eyeY-6.8,4.43)
    g=26.2-.449*(y+65)
    p[:,2]+=.001*sag*gate*gau(y+66,18)*(-.913*gau(X-g,2.53)+1.192*gau(X-g-6,6.26))
 # A few silhouettes read as relatives once seen across the yard. Build
 # the planes of the temples, jaw, upper lip and cheek independently.
 # The elastic falloff at the back leaves the ear and tie line unbroken.
 cheekline=smooth(0,51,X)*smooth(-20,16,z)*smooth(-112,-91,y)
 chin=gate*gau(y+97,19)*smooth(8,46,X)
 noseWing=gate*gau(y+43,10)*gau(X-11,6.1)
 side=np.sign(x)
 if id==4:
    # A long, sunken cheek and a tired, oblique upper lid.
    p[:,0]-=.001*side*(3.61*cheekline*gau(y+60,31)+2.63*chin)
    p[:,2]-=.001*gate*gau(X-39,16)*gau(y+54,15)*3.097
    p[:,1]-=.001*gate*(2.78*gau(y+93,29)+1.31*gau(X-11,18)*gau(y+46,16))
    p[:,1]-=.001*gate*gau(eyeX-8,12)*gau(eyeY-2,9)*(.84+.096*eyeX)
    p[:,2]+=.001*gate*gau(X,7.)*gau(y+32,13)*2.16
 if id==5:
    # A full jaw and flat, weighty lower lids. Preserve the hat line.
    p[:,0]+=.001*side*(2.73*cheekline*gau(y+39,28)+1.28*chin+.71*noseWing)
    p[:,2]+=.001*gate*gau(X-33,18)*gau(y+57,26)*3.77
    p[:,1]+=.001*gate*(1.94*gau(y+76,31)-1.08*gau(X-20,7)*gau(y+74,7))
    p[:,1]+=.001*gate*gau(eyeX,16)*gau(eyeY,11)*(.062*eyeX-.044*eyeY)
 if id==8:
    # Oval face; a narrow bridge turning sharply into a downward tip.
    p[:,0]-=.001*side*(3.72*cheekline*gau(y+45,47)+1.21*chin+.86*noseWing)
    p[:,2]+=.001*gate*(2.84*gau(X,7.6)*gau(y+37,14)-1.38*gau(X-45,16)*gau(y+47,24))
    p[:,1]-=.001*gate*gau(y+49,13)*gau(X,14)*2.37
    p[:,1]+=.001*gate*gau(y+75,7)*gau(X-20,6)*.943
 if id==14:
    # Wide, compact lower face. Heavy brow ridge and blunt nasal tip.
    p[:,0]+=.001*side*(4.72*cheekline*gau(y+73,24)+4.43*chin+2.33*noseWing)
    p[:,1]+=.001*gate*(2.72*gau(y+95,26)+1.238*gau(y+52,22))
    p[:,2]+=.001*gate*(2.07*gau(y+89,21)*gau(X-27,14)+2.18*gau(y-9,6.7)*gau(eyeX,17))
    p[:,1]+=.001*gate*gau(eyeY,9)*gau(eyeX,18)*(.075*eyeX-.08*eyeY)
 if kid:
    # A deeper cranial vault relative to the soft, shorter lower face.
    p[:,0]+=.001*side*(3.03*cheekline*gau(y+46,17)+.51*chin)
    p[:,1]+=.001*gate*((4.023 if id==11 else 2.98)*gau(y+72,32)+.877*gau(y+41,14))
    p[:,2]+=.001*gate*(3.712*gau(X-31,21)*gau(y+37,19)-1.906*gau(X,14)*gau(y+29,14))
    p[:,1]+=.001*gate*gau(eyeY,9)*gau(eyeX,18)*(.134*eyeY+.037*eyeX)
    p[:,0]+=.001*gate*gau(eyeY,11)*gau(eyeX,18)*ax*.048
 # Asymmetric corners and lid set; less than one millimetre at rest.
 bias=np.sin(1.653*id+.628)
 p[:,1]+=.001*bias*np.sign(x)*gate*(.417*gau(X-19,8.5)*gau(y+71,8.9)-.343*gau(X-39,11)*gau(y,8.7))
 return p
def lipseal(p,hp):
    # Relaxed neutral mouths. Leave the visible outer vermilion and each
    # moving lip on its own side of the crease as the jaw opens.
    lip=hp[550].copy()
    x,y,z=(hp-lip).T*1000
    X=np.abs(x)
    lo=hp[557].copy()
    gap=(lip[1]-lo[1])*1000
    # movement folds into the mouth corners
    w=smooth(28,10,X)*gau(y+.32,4.9)*smooth(-11,-1.7,z)*smooth(11,4,z)
    delta=np.clip(gap*.5-.018,.23,1.32)
    hp[:,1]-=.001*delta*w*np.tanh((y+gap*.514)/.31)
    return hp
def bake(only=range(19)):
 data=P('assets/faces.dat')
 info=json.loads(P('src/faces.json').read_text())
 raw=bytearray(data.read_bytes())
 def put(k,a):
  start,n,d=info['index'][k]
  assert a.size==n,k
  b=a.astype(d).tobytes()
  raw[start:start+len(b)]=b
 for i in only:
  p=shape_role(i)
  hp=lipseal(p,head.eval(p))
  put('P'+str(i),intPos(hp))
  put('A'+str(i),ambient(hp,head)*255.)
  f=fields(hp)
  put('field'+str(i),np.round(200*np.maximum(f,0)))
  hi,lo=p[13352],p[13370]
  cen=(hi+lo)*.5
  info['roles'][i][1]=list(cen)+[float(hi[1]-lo[1])]
  print(i,profiles[i][0],np.round(np.array(info['roles'][i][1])*1000,2),flush=True)
 data.write_bytes(raw)
 P('src/faces.json').write_text(json.dumps(info,separators=(',',':')))
if __name__=='__main__':bake([int(k) for k in sys.argv[1:]] or range(19))

