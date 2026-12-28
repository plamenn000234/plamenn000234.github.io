"""Feature-film kitchen: a brass and enamel range in front, a deep restaurant kitchen at night behind it. Burner at the origin, 1 unit = 10 cm."""
import os; os.environ.setdefault('TILE','#4e7f86,#86b0ad')
from kitchen import *; import kitchen, kit
def em(name,col,es): return mat(name,'#000000',1,emit=col,es=es)
def glow_card(name,loc,size,col,a,soft=1.0,rot=(math.pi/2,0,0),es=1.):
    """soft additive glow: haze and lamp halos"""
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; K=m.node_tree.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); tc=N.new('ShaderNodeTexCoord'); gr=N.new('ShaderNodeTexGradient'); gr.gradient_type='SPHERICAL'; mp=N.new('ShaderNodeMapping')
    K.new(tc.outputs['Object'],mp.inputs[0]); K.new(mp.outputs[0],gr.inputs[0]); pw=N.new('ShaderNodeMath'); pw.operation='POWER'; K.new(gr.outputs['Fac'],pw.inputs[0]); pw.inputs[1].default_value=1.6*soft; mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; K.new(pw.outputs[0],mu.inputs[0]); mu.inputs[1].default_value=a*es
    e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=srgb(col); K.new(mu.outputs[0],e.inputs[1]); t=N.new('ShaderNodeBsdfTransparent'); ad=N.new('ShaderNodeAddShader'); K.new(e.outputs[0],ad.inputs[0]); K.new(t.outputs[0],ad.inputs[1]); K.new(ad.outputs[0],o.inputs[0])
    q=mesh(name,[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[(0,1,2,3)],m,False); q.location=loc; q.scale=(size[0],size[1],1); q.rotation_euler=rot; q.visible_shadow=q.visible_diffuse=q.visible_glossy=False; return q
def leafy(M,c,n,r,seed,size=.22):
    R=np.random.RandomState(seed); V=[];F=[]
    for i in range(n):
        a=R.uniform(0,6.283); h=R.uniform(0,1); rr=r*(.35+.75*R.rand())*(1-.35*h); p=np.array([rr*math.cos(a),rr*math.sin(a),h*r*1.5]); d=np.array([math.cos(a),math.sin(a),R.uniform(.0,.9)]); d/=np.linalg.norm(d); sd=np.cross(d,[0,0,1]); sd/=np.linalg.norm(sd)+1e-6; up=np.cross(sd,d); s=size*R.uniform(.7,1.25); b=len(V)
        for u,w,z in((0,0,0),(.35,.30,.05),(.7,.26,.04),(1,0,-.08),(.7,-.26,.04),(.35,-.30,.05),(.5,0,-.03)): V.append(tuple(np.array(c)+p+s*(d*u+sd*w+up*z)))
        F+=[(b,b+1,b+6),(b+1,b+2,b+6),(b+2,b+3,b+6),(b+3,b+4,b+6),(b+4,b+5,b+6),(b+5,b,b+6)]
    return obj('leaf',V,F,M['leaf'],True)
def materials5():
    M=materials(); M['teal']=wear(mat('teal','#0d4a50',.2,0,coat=1),.12,.22,3); M['navy']=wear(mat('navy','#131c2b',.2,0,coat=.8),.12,.2,3); M['deck']=M['navy']; M['wood']=mat('wood','#8a5431',.45,0,coat=.25); M['wood2']=mat('wood2','#5e3520',.5)
    M['cream']=mat('cream','#efe3cc',.25,0,coat=.5); M['red']=mat('red','#c92d17',.22,0,sss=.25,sssr=(1,.25,.1),scale=.12,coat=.5); M['leaf']=mat('leaf','#3f8a34',.45,0,sss=.2,sssr=(.4,1,.2),scale=.05); M['garlic']=mat('garlic','#f1e6d6',.5,0,sss=.3,scale=.1)
    M['oil']=mat('oil','#b7a017',.08,0,coat=1); M['oil'].node_tree.nodes; P(M['oil']).inputs['Transmission Weight'].default_value=.55; M['wall']=mat('wall','#24353f',.8); M['floor']=mat('floor','#2b2520',.5); M['bgbrass']=mat('bgbrass','#d8a24a',.28,1); M['linen']=mat('linen','#e9e2d6',.9)
    m=M['wood'].node_tree; tc=m.nodes.new('ShaderNodeTexCoord'); mp=m.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,1.2,9); w=m.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=2.2; w.inputs['Detail'].default_value=5; r=m.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=srgb('#6e3f22'); r.color_ramp.elements[1].color=srgb('#b0713f'); m.links.new(tc.outputs['Object'],mp.inputs[0]); m.links.new(mp.outputs[0],w.inputs[0]); m.links.new(w.outputs[0],r.inputs[0]); m.links.new(r.outputs[0],P(M['wood']).inputs['Base Color'])
    return M
def light(kind,loc,energy,col,size=.3,to=None,sx=None,sy=None,spot=None):
    d=bpy.data.lights.new('l5',kind); d.energy=energy; d.color=srgb(col)[:3]
    if kind=='AREA': d.shape='RECTANGLE'; d.size=sx or size; d.size_y=sy or size
    else: d.shadow_soft_size=size
    if spot: d.spot_size=math.radians(spot); d.spot_blend=.9
    o=bpy.data.objects.new('l5',d); bpy.context.collection.objects.link(o); o.location=loc
    if to: o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o
def pendant(M,x,y,z,r=.95,pw=260):
    lathe('shade',[(.10,r*.98),(.16,r*.92),(.20,r*.72),(r*.45,r*.60),(r*.80,r*.32),(r*.97,.06),(r,.0),(r*.96,.0),(r*.78,r*.28),(r*.42,r*.55),(.12,r*.62)],M['bgbrass'],64,(x,y,z)); tube('cord',[(x,y,z+r*.9),(x,y,z+4),(x,y,z+9)],.035,M['black'])
    b=sphere((x,y,z+.12),.24,em('bulb','#ffc67a',26),24); b.visible_diffuse=False; b.visible_shadow=False; light('POINT',(x,y,z-.15),pw,'#ffb163',.25); glow_card('halo',(x,y-.5,z),(2.6,2.6),'#ff9a45',.16)
def plate_stack(M,x,y,z,r,n,m='cream'):
    for i in range(n): lathe('pl',[(0,0),(r*.6,0),(r*.66,.03),(r,.13),(r,.16),(r*.62,.07),(0,.06)],M[m],64,(x+rnd.uniform(-.02,.02),y,z+i*.085))
def bottle(M,x,y,z,h,r,m): lathe('bt',[(0,0),(r*.95,0),(r,.05),(r,h*.55),(r*.85,h*.66),(r*.34,h*.78),(r*.30,h*.95),(r*.38,h*.96),(r*.38,h),(0,h)],M[m],48,(x,y,z))
def tomato(M,x,y,z,r):
    pr=[(r*math.sin(a)*(1+.04*math.sin(a)),-r*.82*math.cos(a)-.10*r*math.exp(-((a-math.pi)/.35)**2)) for a in np.linspace(0,math.pi,24)]; V=[];F=[];n=len(pr);seg=60
    for i in range(seg):
        a=2*math.pi*i/seg; k=1+.028*math.cos(5*a)
        for rr,zz in pr: V.append((x+rr*k*math.cos(a),y+rr*k*math.sin(a),z+r*.82+zz))
    for i in range(seg):
        for k in range(n-1): j=(i+1)%seg; F.append((i*n+k,j*n+k,j*n+k+1,i*n+k+1))
    obj('tom',V,F,M['red'])
    for i in range(5):
        a=2*math.pi*i/5+.3; tube('cal',[(x,y,z+r*1.55),(x+.3*r*math.cos(a),y+.3*r*math.sin(a),z+r*1.62),(x+.62*r*math.cos(a),y+.62*r*math.sin(a),z+r*1.50)],.045*r/.3,M['leaf'],[1,1,.15])
def trivet(M,cx,cy,R0=1.16):
    """round cast-iron trivet: a low ring and four arms, nothing crosses in front of him"""
    e=bpy.data.objects.new('tv',None); bpy.context.collection.objects.link(e); e.location=(cx,cy,0)
    n=96; q=[(R0+.055*math.cos(a),.075+.055*math.sin(a)) for a in np.linspace(0,2*math.pi,17)]; lathe('ring',q,M['iron'],n,(0,0,0)).parent=e
    for k in range(4):
        a=k*math.pi/2+math.pi/4; pr=[(.80,.40),(.815,.445),(.86,.46),(1.10,.45),(1.24,.37),(1.29,.22),(1.29,.03),(1.13,.03),(1.12,.17),(1.05,.27),(.90,.32),(.82,.345)]; m=len(pr); w=[.034]*3+[.045]*6+[.040]*3
        v=[(x,-h,z) for (x,z),h in zip(pr,w)]+[(x,h,z) for (x,z),h in zip(pr,w)]; f=[tuple(range(m)),tuple(range(2*m-1,m-1,-1))]+[(i,i+m,(i+1)%m+m,(i+1)%m) for i in range(m)]
        o=obj('arm',v,f,M['iron']); bevel(o,.022,3); o.modifiers.new('wn','WEIGHTED_NORMAL'); o.rotation_euler=(0,0,a); o.parent=e
def build5():
    M=materials5(); R={}
    # ---- the range: midnight enamel deck, brass edge, two rows of burners
    box('deck',(0,.9,-.14),(11,5.3,.28),M['deck'],.09,seg=6); tube('edge',[(-6,-1.78,.02),(0,-1.78,.02),(6,-1.78,.02)],.075,M['bgbrass'],res=10); box('front',(0,-1.72,-1.7),(11,.2,2.8),M['teal'],.05)
    tube('rail',[(-6,-2.25,-.62),(0,-2.25,-.62),(6,-2.25,-.62)],.10,M['bgbrass'],res=10)
    for x in(-2.62,0,2.62): trivet(M,x,0); burner(M,x,0)
    for x in(-1.75,1.95): trivet(M,x,2.45)
    # on the range
    saucepan(M,-1.75,2.35,.47,.85,.95,195); lathe('lid',[(0,.20),(.3,.17),(.8,.05),(.98,0),(1.0,.03),(.8,.10),(.3,.23),(0,.26)],M['copper'],96,(1.95,2.55,1.92)); lathe('lk',[(0,.0),(.10,.0),(.07,.1),(.17,.17),(.17,.25),(0,.30)],M['bgbrass'],48,(1.95,2.55,2.16))
    lathe('pot',[(0,0),(.95,0),(1.02,.05),(1.05,.15),(1.05,1.38),(1.10,1.42),(1.10,1.47),(1.0,1.45),(.99,1.3)],M['teal'],128,(1.95,2.55,.47))
    for s in(-1,1): tube('hd',[(1.95+s*1.02,2.35,1.55),(1.95+s*1.32,2.35,1.60),(1.95+s*1.32,2.75,1.60),(1.95+s*1.02,2.75,1.55)],.07,M['bgbrass'])
    # ---- opposite counter, wall, shelves
    box('floor',(0,9,-9),(40,40,.2),M['floor'],0); box('cnt',(0,14.6,-.35),(26,4.2,.5),M['wood'],.12); box('cab',(0,14.9,-4.5),(26,3.6,8),M['teal'],.05)
    npr.seed(7); tiles(M,y=17.2,x0=-11,x1=11,z0=-.2,z1=13,w=1.5,h=.75,g=.05)
    for z in(3.3,5.7): box('shelf',(-3.9,16.3,z),(6.6,1.5,.22),M['wood'],.06); [box('brk',(x,16.8,z-.35),(.12,.8,.5),M['bgbrass'],.03) for x in(-6.4,-1.4)]
    plate_stack(M,-6.0,16.2,3.42,.85,7); plate_stack(M,-4.1,16.2,3.42,.62,10); bottle(M,-2.9,16.2,3.42,1.5,.30,'oil'); bottle(M,-2.2,16.2,3.42,1.15,.32,'copper'); bottle(M,-1.5,16.3,3.42,1.6,.26,'teal')
    for i,x in enumerate((-6.2,-5.1,-4.0)): lathe('jar',[(0,0),(.4,0),(.43,.05),(.43,.9),(.36,1.0),(.36,1.15),(0,1.15)],M[('cream','copper','cream')[i]],48,(x,16.2,5.82))
    leafy(M,(-2.6,16.2,6.6),110,.75,3,.42); lathe('pt',[(0,0),(.36,0),(.5,.75),(.54,.75),(.54,.85),(0,.85)],M['copper'],48,(-2.6,16.2,5.82))
    box('board',(-1.4,13.6,.0),(2.4,1.5,.16),M['wood2'],.07)
    for x,y,r in((-2.0,13.5,.36),(-1.25,13.3,.40),(-.75,13.9,.34)): tomato(M,x,y,.06,r)
    leafy(M,(.9,14.0,.75),150,.8,5,.45); lathe('pt',[(0,0),(.42,0),(.58,.85),(.63,.85),(.63,.98),(0,.98)],M['cream'],48,(.9,14.0,-.1)); plate_stack(M,3.0,14.0,-.1,1.0,9); bottle(M,4.6,14.2,-.1,2.3,.42,'oil')
    # ---- window: blue night and far city lights
    wx0,wx1,wz0,wz1=.4,5.4,2.2,9.4; cx,cz=(wx0+wx1)/2,(wz0+wz1)/2
    n=bpy.data.materials.new('night'); n.use_nodes=True; N=n.node_tree.nodes; K=n.node_tree.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); e=N.new('ShaderNodeEmission'); tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); r=N.new('ShaderNodeValToRGB'); K.new(tc.outputs['Generated'],sp.inputs[0]); K.new(sp.outputs[2],r.inputs[0]); r.color_ramp.elements[0].color=srgb('#5a6fc0'); r.color_ramp.elements[1].color=srgb('#122452'); K.new(r.outputs[0],e.inputs[0]); e.inputs[1].default_value=.9; K.new(e.outputs[0],o.inputs[0])
    obj('sky',[(wx0,16.95,wz0),(wx1,16.95,wz0),(wx1,16.95,wz1),(wx0,16.95,wz1)],[(0,1,2,3)],n,False)
    q=np.random.RandomState(4); cols=['#ffb45a','#ffd9a0','#ff7a4a','#9fc4ff','#ffe6b8']
    for i in range(34):
        s=sphere((q.uniform(wx0+.2,wx1-.2),16.85,wz0+.2+(q.rand()**1.8)*3.6),q.uniform(.035,.075),em('c%d'%i,cols[i%5],q.uniform(14,45)),10); s.visible_diffuse=False
    for x in(wx0,cx,wx1): box('wf',(x,16.75,cz),(.22,.35,wz1-wz0+.3),M['cream'],.05)
    for z in(wz0,cz+1.0,wz1): box('wf',(cx,16.75,z),(wx1-wx0+.3,.35,.22),M['cream'],.05)
    box('sill',(cx,16.3,wz0-.15),(wx1-wx0+.8,1.1,.2),M['cream'],.05)
    # ---- rack with copper, pendants
    yr=8.6; tube('rk',[(-9,yr,7.2),(0,yr,7.2),(9,yr,7.2)],.09,M['bgbrass']); R['pans']=[]
    for x,r_,L_,kind in((-2.75,.60,1.0,'c'),(-1.45,.66,.9,'b'),(1.75,.60,.8,'c'),(3.1,.7,1.0,'c')):
        p=pan_copper(M,x,6.6,yr,r_,L=L_,back=kind=='b'); p.scale=(1.35,)*3; R['pans'].append(p)
    for x in(.0,): p=ladle(M,x-.55,7.0,yr,1.3,'ladle'); p.scale=(1.35,)*3; R['pans'].append(p)
    pendant(M,-3.0,11.6,5.9,1.0,900); pendant(M,1.0,13.2,6.6,1.0,900); light('AREA',(-3.2,12.2,8.5),900,'#ffb877',to=(-3.4,17,3.6),sx=5,sy=1.5)
    # ---- light: moon through the window as a back light, soft cool fill, warm bounce
    R['moon']=light('AREA',(5.2,15.6,7.6),2600,'#6f94ff',to=(0,0,.8),sx=4.6,sy=6); light('AREA',(-7,-4,7),260,'#5a78d8',to=(0,1,.5),sx=6,sy=6); light('AREA',(6.5,3.5,5.5),420,'#7ea2ff',to=(0,.5,.6),sx=2.5,sy=3); light('AREA',(-6,6,6),240,'#ff9f5c',to=(0,1,.8),sx=2.5,sy=2.5)
    light('AREA',(-1.2,4.2,3.4),260,'#ffb27a',to=(-1.6,8.6,4.4),sx=2.5,sy=1.2); light('AREA',(-3.6,-2.6,3.0),120,'#ffb98a',to=(-1.6,2.3,.9),sx=2,sy=2); glow_card('haze',(1.0,10.5,2.2),(9,6.5),'#3f66c8',.050); glow_card('haze2',(-2.5,6.0,.6),(6,3.2),'#ff8a3c',.035); R['bg']=(yr,); return M,R
