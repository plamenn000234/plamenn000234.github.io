"""The app icon: a T pulled in orange sauce with the back of a spoon, and two drops of green oil. Real 3D (Blender Cycles).
smear.py NAME -> $OUT/NAME.png. LAYER = full | fg (sauce and its shadow on nothing) | cut (sauce only) | bg (plate only);
HALF = half of the picture width in scene units, CX/CY = its centre. render.sh makes all files."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; from scipy import ndimage as nd; from scipy.spatial import cKDTree
C=dict(plate='#F2EDE4',bar=('#FFA23F','#F04A08'),stem=('#FFA23F','#F04A08'),drops='#2F6E1C',style='spoon')  # colours: thin film, thick film
reset(); bpy.context.scene.view_settings.exposure=.16
N=int(W.get('GRID','1000')); xs=np.linspace(-1,1,N); X,Y=np.meshgrid(xs,xs); px=xs[1]-xs[0]; Q=np.stack([X.ravel(),Y.ravel()],1)
def bez(p,n=700):
    t=np.linspace(0,1,n)[:,None]; p=np.array(p,float); return (1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3]
def stroke(path,w,seed,style,dry=1.,head=1.,wp=None,tail=.05):
    # uv along the path; the tangent is prolonged at both ends
    T0=path[0]-path[1]; T0/=np.hypot(*T0); T1=path[-1]-path[-2]; T1/=np.hypot(*T1); step=np.hypot(*(path[1:]-path[:-1]).T); L=step.sum()
    P=np.vstack([path[0]+T0*np.linspace(.35,.002,90)[:,None],path,path[-1]+T1*np.linspace(.002,.35,90)[:,None]])
    s=np.concatenate([[0],np.cumsum(np.hypot(*(P[1:]-P[:-1]).T))])-.35; k=cKDTree(P); d,i=k.query(Q); i=np.clip(i,0,len(P)-2)
    t=P[i+1]-P[i]; t/=np.hypot(*t.T)[:,None]; r=Q-P[i]; v=(t[:,0]*r[:,1]-t[:,1]*r[:,0]).reshape(N,N); u=((s[i]+(r*t).sum(1))/L).reshape(N,N)
    g=np.random.default_rng(seed); q=lambda z,sg:(lambda a:(a-a.mean())/a.std())(nd.gaussian_filter1d(g.normal(size=500),sg))
    wp=wp or ([.05,.4,.8,1.05],[1.08,.95,.88,.82]); r0=w*wp[1][0]/L*1.0
    ww=w*np.where(u<0,wp[1][0]*np.sqrt(np.clip(1-(u/r0)**2,0,1)),np.interp(u,*wp))
    ww=ww*(1+.035*np.interp(u,np.linspace(-.3,1.3,500),q(0,28))) ; S=v/np.maximum(ww,1e-4)
    f=lambda a:np.interp(np.clip(S,-1.3,1.3),np.linspace(-1.3,1.3,500),a)
    st=f(q(0,3.2)); wd=f(q(0,11)); fine=f(q(0,1.6)); core=np.sqrt(np.clip(1-np.abs(S)**5,0,1)); hd=np.exp(-((u-.03)/.09)**2)*np.clip(1-S**2,0,1)
    if style=='brush':
        h=.046*core+.018*np.exp(-((np.abs(S)-.88)/.09)**2); on=np.clip((u-.02)*6,0,1)*np.clip((1-np.abs(S))*6,0,1); h+=(.0075*st+.0065*wd+.0022*fine)*on; rag=.05*st+.05*wd+.022*fine
    else:   # the back of a spoon: a shallow trough between two lips
        lip=np.exp(-((np.abs(S)-.80)/.15)**2); h=(.024*core+.044*lip*np.interp(u,[0,.15,.6,1],[.4,1,.9,.45])); on=np.clip((u-.05)*5,0,1)*np.clip((1-np.abs(S))*6,0,1); h+=(.0028*st+.0050*wd)*on; rag=.05*wd+.018*st
    h+=.055*head*hd
    kend=np.clip((1+rag-u)/tail,0,1); thin=np.clip(1-dry*np.clip((u-.70)/.30,0,1)*(.55+.5*st),.0,1)
    h=h*kend**.5*thin*(np.abs(S)<1)*(u>-r0*1.01); return np.nan_to_num(h)
st=C['style']
# the bar arcs like a wrist movement, the stem is a tapering pull
bar=stroke(bez([(-.55,.36),(-.25,.60),(.25,.56),(.72,.38)]),.185,3,st,.9,1.15,([.05,.35,.8,1.05],[1.12,1.0,.80,.55])); stem=stroke(bez([(-.03,.50),(.03,.12),(.03,-.35),(-.12,-.78)]),.185,8,st,.8,.0,([.0,.3,.75,1.05],[1.0,1.0,.75,.38]))
bar=nd.gaussian_filter(bar,1.5); stem=nd.gaussian_filter(stem,1.5)
bm=nd.gaussian_filter((bar>.006).astype(float),5); under=stem*np.clip(1-bm*1.6,0,1)*np.clip((.46-Y)/.04,0,1)    # the bar is pulled across the top of the stem
h=np.maximum(bar,under); mask=h>.0035; z=np.where(mask,h,-.01)
keep=nd.binary_dilation(mask,iterations=1); q=keep[:-1,:-1]&keep[1:,:-1]&keep[:-1,1:]&keep[1:,1:]; I=np.arange(N*N).reshape(N,N)
f=np.stack([I[:-1,:-1][q],I[:-1,1:][q],I[1:,1:][q],I[1:,:-1][q]],1); used=np.unique(f); mp=np.zeros(N*N,int); mp[used]=np.arange(len(used))
v=np.stack([X.ravel(),Y.ravel(),z.ravel()],1)[used]; f=mp[f]
m=mat('sauce','#ffffff',.19,sss=.22,sssr=(1,.35,.10),scale=.04,coat=.55); o=mesh('sauce',v.tolist(),f.tolist(),m)
isb=np.clip(nd.gaussian_filter((bar>under).astype(float),1.2)*2-.5,0,1).ravel()[used][:,None]; c=np.clip((h.ravel()[used]-.004)/.034,0,1)[:,None]**.8
mix=lambda p:np.array(srgb(p[0]))*(1-c)+np.array(srgb(p[1]))*c
col=mix(C['bar'])*isb+mix(C['stem'])*(1-isb)
at=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',col.astype('f').ravel()); n=m.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name='c'; m.node_tree.links.new(n.outputs[0],P(m).inputs['Base Color'])
g=mat('oil',C['drops'],.06,coat=1,sss=.15,sssr=(.5,1,.3),scale=.04)
for x,y,r in((.47,-.44,.125),(.655,-.635,.052)): sphere((x,y,0),r,g,96,(1,1,.46))
pl=mat('plate',C['plate'],.22,coat=.35)
plane(pl,0)
world('#fff4e8',.42)
area((-3,3.6,3.4),(0,0,0),1.9,215,'#fff5e8').data.shape='DISK'; area((4,-1.5,4),(0,0,0),2.6,55,'#fff').data.shape='DISK'; area((0,5,2),(0,0,0),2.5,50,'#eaf2ff')
hf=float(W.get('HALF','1.0')); co=cam((0,-1.2,9),(0,-.03,0),hf); co.data.shift_x=float(W.get('CX','0'))/(2*hf); co.data.shift_y=float(W.get('CY','0'))/(2*hf)
L=W.get('LAYER','full'); sc=bpy.context.scene; pob=bpy.data.objects['bg']   # full | fg (sauce + its shadow on nothing) | cut (sauce only) | bg (plate only)
if L in('fg','cut'): sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
if L=='fg': pob.is_shadow_catcher=True
if L=='cut': pob.visible_camera=False
if L=='bg':
    for ob in list(sc.objects):
        if ob.type=='MESH' and ob is not pob: ob.hide_render=True
render(sys.argv[1])
