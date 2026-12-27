import math, numpy as np, bpy
from kit import *
def ss(a,b,t): x=min(1,max(0,(t-a)/(b-a))); return x*x*(3-2*x)
def keys(t,K):   # eased keys (t,value)
    if t<=K[0][0]: return K[0][1]
    for (a,va),(b,vb) in zip(K,K[1:]):
        if t<=b: return va+(vb-va)*ss(a,b,t)
    return K[-1][1]
def spring(t,t0,amp,f,d): 
    u=t-t0; return 0 if u<0 else amp*math.exp(-d*u)*math.sin(2*math.pi*f*u)
def pose(t):
    s=keys(t,[(0,.70),(1.75,.72),(2.05,.62),(2.30,1.34),(2.62,1.18),(5,1.12)])
    sq=keys(t,[(0,.06),(1.75,.05),(2.05,.30),(2.28,-.30),(2.55,.10),(2.85,-.03),(3.2,0),(4.05,0),(4.3,-.05),(4.65,.05),(5,.02)])
    lean=keys(t,[(0,.02),(.9,.02),(1.25,.13),(1.8,.12),(2.05,-.04),(2.4,.05),(3.3,.03),(5,.03)])
    lid=keys(t,[(0,1),(.35,1),(.62,.62),(.80,.60),(.90,1),(1.02,.30),(1.75,.12),(2.05,.75),(2.2,.10),(3.25,.10),(3.36,1),(3.50,.45),(5,.47)])
    look=(keys(t,[(0,0),(1.02,0),(1.22,1),(1.8,1),(2.05,.2),(3.3,.2),(3.5,0),(5,0)]),keys(t,[(0,-.3),(1.02,-.2),(1.22,.9),(1.8,.9),(2.05,.0),(2.3,.5),(3.3,.4),(3.5,0),(5,0)]))
    P=keys(t,[(0,55),(1.75,65),(2.05,40),(2.30,620),(2.62,470),(5,430)])
    return dict(s=s,sq=sq,lean=lean,lid=lid,look=look,power=P,glow=keys(t,[(0,.95),(1.9,.95),(2.3,1.45),(2.8,1.22),(5,1.18)]),gas=keys(t,[(0,.75),(2.05,.7),(2.3,1.35),(3,1.1),(5,1.1)]),en=keys(t,[(0,.7),(2,.8),(2.3,1.5),(3,1.1),(5,1.05)]),eye=keys(t,[(0,1),(2.05,.95),(2.3,1.12),(2.8,1),(5,1)]))
def camera(t):
    u=ss(0,5,t)
    loc=(-1.55+1.9*u,-8.6+1.25*u,2.35-.35*u); to=(.05,.6,1.36-.16*u); return loc,to,3.42-.42*u,.8
def knob(t): return -55
def swing(t,i):
    ph=i*1.7; return math.radians(.5*math.sin(1.3*t+ph)+ (0 if t<2.3 else 2.2*(1-math.exp(-3*(t-2.3)))*math.exp(-.35*(t-2.3))*math.sin(3.1*(t-2.3)*(1+.07*i)+.3*i)))
class Embers:
    def __init__(s):
        s.m=mat('ember','#000',1,emit='#ff8a2a',es=14); s.o=[]; r=np.random.RandomState(3); s.P=[]
        for i in range(46):
            t0=2.16+r.rand()**1.6*2.7 if i<38 else r.uniform(0,2); s.P.append((t0,r.uniform(1.0,2.4),r.uniform(-.5,.55),r.uniform(.05,.5),r.uniform(.9,2.4),r.uniform(0,6.28),r.uniform(.007,.017),r.uniform(-.5,.7)))
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); o=bpy.context.object; o.data.materials.append(s.m); o.visible_shadow=False; o.visible_diffuse=False; s.o.append(o)
    def pose(s,t):
        for o,(t0,life,x,y,v,ph,r,dx) in zip(s.o,s.P):
            u=t-t0; o.hide_render=not(0<u<life)
            if o.hide_render: continue
            k=u/life; o.location=(x+dx*u*.35+.10*math.sin(4*u+ph),y+.08*math.cos(3.3*u+ph),1.15+.9*((ph*7.3)%1)+v*u*(1-.25*k)); q=r*(1-k)**.6; o.scale=(q,q,q*1.6)
