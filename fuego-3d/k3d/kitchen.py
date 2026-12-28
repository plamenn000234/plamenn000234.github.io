import math, random, numpy as np, bpy
from kit import *
import os; TILE=os.environ.get('TILE','#8fa0b4,#c3cfdb').split(','); rnd=random.Random(7); npr=np.random.RandomState(7)
def obj(name,v,f,m,smooth=True): return mesh(name,[tuple(map(float,p)) for p in v],[tuple(map(int,q)) for q in f],m,smooth)
def lathe(name,prof,m,seg=96,loc=(0,0,0),rot=(0,0,0)):
    n=len(prof); v=[]; f=[]
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        j=(i+1)%seg
        for k in range(n-1): f.append((i*n+k,j*n+k,j*n+k+1,i*n+k+1))
    o=obj(name,v,f,m); o.location=loc; o.rotation_euler=rot
    b=o.modifiers.new('e','EDGE_SPLIT'); b.split_angle=math.radians(50); return o
def box(name,c,s,m,bev=.04,rot=(0,0,0),seg=3):
    x,y,z=[q/2 for q in s]
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    o=obj(name,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m); o.location=c; o.rotation_euler=rot
    if bev: bevel(o,bev,seg); o.modifiers.new('wn','WEIGHTED_NORMAL')
    return o
def tube(name,pts,r,m,radii=None,parent=None,res=6):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.use_fill_caps=True
    s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=min(4,len(pts)); s.resolution_u=10
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=radii[i] if radii else 1
    o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); c.materials.append(m)
    if parent: o.parent=parent
    return o
def wear(m,rlo,rhi,scale=6,stretch=(1,1,1),bumps=0,bscale=60):
    nt=m.node_tree; N=nt.nodes; L=nt.links
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
    no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=7
    mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7
    mr.inputs['To Min'].default_value=rlo; mr.inputs['To Max'].default_value=rhi
    L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],no.inputs['Vector']); L.new(no.outputs[0],mr.inputs[0]); L.new(mr.outputs[0],P(m).inputs['Roughness'])
    if bumps: bump(m,bscale,bumps,.01,5)
    return m
def materials():
    M={}
    M['steel']=wear(mat('steel','#a9b2c0',.3,1),.30,.33,9,(.6,46,46))
    M['steelp']=wear(mat('steelp','#9da7b6',.34,1),.35,.385,9,(46,1,.6))
    M['iron']=wear(mat('iron','#090b10',.5,0,spec=.16),.42,.50,9,bumps=.10,bscale=110); M['capm']=mat('capm','#07090e',.30,0,spec=.30); M['port']=mat('port','#15171c',.55,0,spec=.10)
    M['enamel']=wear(mat('enamel','#1b1c20',.3,.0,coat=.5),.2,.45,5)
    M['copper']=wear(mat('copper','#e07a45',.2,1),.17,.27,2.6)
    M['tin']=wear(mat('tin','#cfc8ba',.3,1),.27,.36,2.2)
    M['brass']=wear(mat('brass','#c9973f',.25,1),.2,.36,6)
    M['tile']=mat('tile','#d9d3c6',.13,0,coat=.5); M['grout']=mat('grout','#66727f',.9); M['deck']=wear(mat('deck','#10141b',.2,0,coat=.6,spec=.5),.16,.24,3); M['satin']=mat('satin','#b9bfc9',.24,1); M['bcap']=wear(mat('bcap','#d79a3a',.25,1),.20,.30,3)
    M['knob']=wear(mat('knob','#ff7a24',.35,0,coat=.4),.28,.42,6); M['white']=mat('white','#f3efe6',.4)
    M['black']=wear(mat('black','#121215',.5),.35,.6,8)
    # tile colour variation by random per island
    nt=M['tile'].node_tree; g=nt.nodes.new('ShaderNodeNewGeometry'); r=nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color=srgb(TILE[0]); r.color_ramp.elements[1].color=srgb(TILE[1])
    nt.links.new(g.outputs['Random Per Island'],r.inputs[0]); nt.links.new(r.outputs[0],P(M['tile']).inputs['Base Color'])
    bump(M['tile'],3.2,.12,.03,2)
    return M
def tiles(M,y=5.0,x0=-6,x1=6,z0=-.2,z1=9,w=1.16,h=.56,g=.045):
    V=[];F=[]; b=.045
    row=0; z=z0
    while z<z1:
        x=x0-(w/2 if row%2 else 0)
        while x<x1:
            a=[(x+g/2,z+g/2),(x+w-g/2,z+g/2),(x+w-g/2,z+h-g/2),(x+g/2,z+h-g/2)]
            cx,cz=x+w/2,z+h/2; tx,tz=npr.normal(0,.010,2); dp=npr.uniform(-.012,.012)
            n=len(V)
            for lev,(ins,dy) in enumerate(((0,.0),(.0,-.05),(.014,-.076),(b,-.088))):
                for px,pz in a:
                    qx=px+(ins if px<cx else -ins); qz=pz+(ins if pz<cz else -ins)
                    V.append((qx,y+dy+dp+tx*(qx-cx)+tz*(qz-cz),qz))
            for l in range(3):
                for i in range(4):
                    j=(i+1)%4; F.append((n+l*4+i,n+l*4+j,n+l*4+4+j,n+l*4+4+i))
            F.append((n+12,n+13,n+14,n+15)); x+=w
        z+=h; row+=1
    o=obj('tiles',V,F,M['tile'],True); e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(38)
    obj('grout',[(x0,y-.045,z0-3),(x1,y-.045,z0-3),(x1,y-.045,z1),(x0,y-.045,z1)],[(0,1,2,3)],M['grout'],False)
def grate(M,cx,cy,w=2.5):
    e=bpy.data.objects.new('g',None); bpy.context.collection.objects.link(e); e.location=(cx,cy,0)
    s=w/2; t=.095; top=.40; h=.13
    for a in ((0,-s+t/2,w,t),(0,s-t/2,w,t),(-s+t/2,0,t,w-2*t),(s-t/2,0,t,w-2*t)):
        o=box('gf',(a[0],a[1],top-h/2),(a[2],a[3],h),M['iron'],.035); o.parent=e
    for x in(-1,1):
        for y in(-1,1):
            o=box('gl',(x*(s-t/2),y*(s-t/2),(top-h)/2),(t*1.5,t*1.5,top-h+.03),M['iron'],.03); o.parent=e
    for k in range(4):   # arms run from the corners to the burner and lift a little at the nose
        a=k*math.pi/2+math.pi/4; L0=.80; L1=(s-t*.6)*2**.5; tt=.47; q=[(L0,tt-.045),(L0+.035,tt),(L0+.30,tt),(L1-.30,top+.005),(L1,top),(L1,top-h),(L1-.30,top-h),(L0+.32,tt-h*.95),(L0+.03,tt-h*1.25),(L0,tt-h*1.1)]
        n=len(q); wd=[.036,.040,.045,.05,.05,.05,.05,.045,.040,.036]; v=[(x,-ww,z) for (x,z),ww in zip(q,wd)]+[(x,ww,z) for (x,z),ww in zip(q,wd)]
        f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
        o=obj('arm',v,f,M['iron']); bevel(o,.022,3); o.modifiers.new('wn','WEIGHTED_NORMAL'); o.rotation_euler=(0,0,a); o.parent=e
    return e
def burner(M,cx,cy):
    lathe('bowl',[(1.0,.012),(.98,.03),(.8,.035),(.74,.02),(.7,.02)],M['satin'],128,(cx,cy,0))
    lathe('base',[(.62,0),(.62,.07),(.56,.10),(.5,.10)],M['bcap'],128,(cx,cy,0))
    # crown with ports: castellated ring
    seg=192; V=[];F=[]
    for i in range(seg):
        a=2*math.pi*i/seg; slot=(i%8)in(0,1)
        zt=.17 if slot else .235; ro=.485 if slot else .5
        for r,z in((.5,.09),(ro,zt),(.36,zt)): V.append((cx+r*math.cos(a),cy+r*math.sin(a),z))
    for i in range(seg):
        j=(i+1)%seg
        for k in range(2): F.append((i*3+k,j*3+k,j*3+k+1,i*3+k+1))
    obj('crown',V,F,M['bcap'],False)
    lathe('cap',[(.515,.235),(.525,.25),(.52,.268),(.49,.288),(.40,.300),(.385,.294),(.37,.300),(0,.305)],M['bcap'],96,(cx,cy,0))
def pan_copper(M,x,z,y,r=.78,hook=.0,L=1.35,tilt=0,cast=False,back=False):
    e=bpy.data.objects.new('pan',None); bpy.context.collection.objects.link(e); e.location=(x,y,z)  # pivot = hook point
    d=.26*r/.78*1.25; outer=M['black'] if cast else M['copper']; inner=M['black'] if cast else M['tin']
    cz=-(L+r)
    # pan hangs, its inside towards the camera (-y). lathe axis z -> rotate so axis = -y
    rot=(math.radians(90),0,0)
    if back: rot=(math.radians(-90),0,0); py=-d*1.0
    else: py=0
    o=lathe('pout',[(0,0),(r*.74,0),(r*.80,.008),(r*.86,.03),(r*.94,d*.6),(r,d),(r+.03,d+.015),(r+.035,d+.04)],outer,160,(0,py,cz),rot); o.parent=e
    o=lathe('pin',[(r+.035,d+.04),(r+.02,d+.055),(r-.05,d+.05),(r-.065,d+.03)],outer,160,(0,py,cz),rot); o.parent=e
    o=lathe('pin',[(r-.065,d+.03),(r*.90,d*.6),(r*.82,.05),(r*.77,.035),(0,.035)],inner,160,(0,py,cz),rot); o.parent=e
    hz0=cz+r*.93
    v=[];f=[];N=18
    for i in range(N+1):
        t=i/N; zz=hz0+(L*1.0)*t-.0; w=.105*(1-.45*math.sin(math.pi*min(1,t*1.15))**1)+.05*max(0,(t-.8)/.2)**.5
        if t>.93: w*=math.sqrt(max(0,1-((t-.93)/.075)**2))+.02
        yy=-d*.78+.10*math.sin(math.pi*t)*.8 + .12*t
        for sx,sy in((-1,-.028),(1,-.028),(1,.028),(-1,.028)): v.append((sx*w,yy+sy,zz))
    for i in range(N):
        for k in range(4): a=i*4+k;b=i*4+(k+1)%4; f.append((a,b,b+4,a+4))
    f+= [(3,2,1,0),(N*4,N*4+1,N*4+2,N*4+3)]
    o=obj('hand',v,f,M['iron']); bevel(o,.018,3); o.parent=e
    for sx,sz in((-.07,-.02),(.07,-.02),(0,-.14)):
        q=sphere((sx,-d*.80-.035,hz0+sz+.12),.03,M['brass'],16,(1,.6,1)); q.parent=e
    # S hook through the handle top
    tube('hook',[(0,-.1,.34),(0,-.2,.30),(0,-.17,.10),(0,-.05,.02),(0,-.02,-.10),(0,-.12,-.16),(0,-.2,-.10)],.026,M['steel'],parent=e)
    e.rotation_euler=(0,math.radians(tilt),0); return e
def ladle(M,x,z,y,L=1.9,kind='ladle',tilt=0):
    e=bpy.data.objects.new('lad',None); bpy.context.collection.objects.link(e); e.location=(x,y,z)
    tube('lh',[(0,-.1,.22),(0,-.22,.2),(0,-.24,.05),(0,-.18,-.05),(0,-.16,-.5),(0,-.16,-L*.8),(0,-.1,-L)],.04,M['steel'],[.55,.55,.7,1,1.1,1,.95],e)
    if kind=='ladle':
        R=.34; pr=[(R*math.sin(a),-R*math.cos(a)) for a in np.linspace(0,math.pi/2,14)]+[(R+.02,.01),(R-.02,.0)]+[((R-.03)*math.sin(a),-(R-.03)*math.cos(a)) for a in np.linspace(math.pi/2,0,14)]
        o=lathe('lb',pr,M['steel'],64,(0,-.42,-L-.02),(math.radians(28),0,0)); o.parent=e
    else:
        o=lathe('sk',[(0,0),(.3,.02),(.42,.07),(.45,.10),(.42,.09),(.3,.04),(0,.02)],M['steel'],64,(0,-.16,-L-.36),(math.radians(84),0,0)); o.parent=e
        for ring,nn in((.12,6),(.24,12),(.35,18)):
            for i in range(nn):
                a=2*math.pi*i/nn; q=sphere((ring*math.cos(a),-.16-.055,-L-.36+ring*math.sin(a)),.026,M['black'],12,(1,.25,1)); q.parent=e
    e.rotation_euler=(0,math.radians(tilt),0); return e
def saucepan(M,cx,cy,z,r=.85,h=.95,ang=20,cop=True):
    c=M['copper'] if cop else M['steel']
    lathe('sp',[(0,0),(r*.93,0),(r*.985,.03),(r,.08),(r,h-.04),(r+.05,h),(r+.05,h+.02),(r-.03,h+.0),(r-.04,h-.05),(r-.04,.1),(r-.1,.05),(0,.05)],c,128,(cx,cy,z))
    a=math.radians(ang); d=(math.cos(a),math.sin(a)); p=[(cx+d[0]*q,cy+d[1]*q,z+h*.78+k) for q,k in((r*.98,0),(r+.35,.06),(r+.9,.2),(r+1.6,.3),(r+1.9,.31))]
    tube('sph',p,.085,M['iron'],[1.1,.8,.85,1.05,.9])
def knob(M,x,z,y,ang=0,col='knob'):
    e=bpy.data.objects.new('kn',None); bpy.context.collection.objects.link(e); e.location=(x,y,z)
    r=(math.radians(90),0,0)
    o=lathe('kr',[(.46,0),(.46,.05),(.43,.08),(.36,.08)],M['steel'],96,(0,0,0),r); o.parent=e
    V=[];F=[];seg=180;pr=[(.36,.05),(.36,.3),(.335,.36),(.30,.375),(0,.38)]
    for i in range(seg):
        a=2*math.pi*i/seg; fl=1-.055*(.5+.5*math.cos(a*14))**3
        for r0,h in pr: V.append((r0*math.cos(a)*(fl if h<.37 else 1),-h,r0*math.sin(a)*(fl if h<.37 else 1)))
    n=len(pr)
    for i in range(seg):
        j=(i+1)%seg
        for k in range(n-1): F.append((i*n+k,i*n+k+1,j*n+k+1,j*n+k))
    o=obj('kb',V,F,M[col]); es=o.modifiers.new('e','EDGE_SPLIT'); es.split_angle=math.radians(45); o.parent=e
    o=box('ki',(0,-.385,.17),(.05,.02,.24),M['white'],.008); o.parent=e
    e.rotation_euler=(0,math.radians(ang),0); return e
def build(M=None):
    M=M or materials(); R={}
    tiles(M)
    # range top: pressed steel deck with raised front lip, panel below
    box('deck',(0,1.6,-.1),(14,6.4,.2),M['deck'],.05)
    lip=[(-1.62,-.02),(-1.62,.05),(-1.68,.09),(-1.78,.09),(-1.9,.03),(-1.96,-.1),(-1.96,-.24),(-1.9,-.3),(-1.72,-.32)]
    V=[(x,y,z) for x in(-7,7) for y,z in lip]; n=len(lip); o=obj('lip',V,[(i,i+1,n+i+1,n+i) for i in range(n-1)],M['steelp'])
    box('panel',(0,-1.62,-1.15),(14,.2,1.8),M['steelp'],.02)
    box('under',(0,-1.5,-3.2),(14,.3,2.2),M['steelp'],.02); box('gap',(0,-1.52,-2.08),(14,.2,.1),M['black'],0)
    box('splash',(0,4.72,.35),(14,.16,1.1),M['steelp'],.04)
    for x in(-2.62,0,2.62):
        for y in(0,2.62): grate(M,x,y); burner(M,x,y)
    R['knobs']=[knob(M,x,-.74,-1.72,a,'knob' if x==0 else 'black') for x,a in((-2.62,0),(-1.31,0),(0,-55),(1.31,0),(2.62,0))]
    # rail
    zr=4.98; yr=4.45
    tube('rail',[(-7,yr,zr),(0,yr,zr),(7,yr,zr)],.05,M['steel'])
    for x in(-2.9,2.9): tube('br',[(x,4.95,zr+.1),(x,yr+.1,zr+.1),(x,yr,zr)],.04,M['steel'])
    y=yr+.12
    R['pans']=[ladle(M,-2.42,zr-.22,y,1.55,'skim'),pan_copper(M,-1.45,zr-.3,y,.62,L=1.0),ladle(M,-.42,zr-.22,y,1.35,'ladle'),
      pan_copper(M,.62,zr-.3,y,.76,L=1.0,back=True),pan_copper(M,2.12,zr-.3,y,.58,L=1.25,cast=True)]
    saucepan(M,2.62,2.62,.52,.82,.9,-155+180+20)
    saucepan(M,-2.75,2.62,.52,.9,1.25,170,cop=False)
    return M,R
