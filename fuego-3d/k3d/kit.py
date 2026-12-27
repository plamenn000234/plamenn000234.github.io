import bpy, math, sys, os, numpy as np
from mathutils import Vector
W=os.environ
SIZE=int(W.get('SIZE','420')); SPP=int(W.get('SPP','48'))
def srgb(h,a=1):
    h=h.lstrip('#'); h=h if len(h)==6 else ''.join(q*2 for q in h); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(a,)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=SPP; s.cycles.use_denoising=True
    s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.02
    s.cycles.max_bounces=8; s.render.resolution_x=s.render.resolution_y=SIZE; s.render.resolution_percentage=100
    s.view_settings.view_transform='Standard'; s.view_settings.look='None'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    return s
def world(col='#8a9099',st=.35):
    b=[n for n in bpy.context.scene.world.node_tree.nodes if n.type=='BACKGROUND']
    nt=bpy.context.scene.world.node_tree
    if not b:
        n=nt.nodes.new('ShaderNodeBackground'); o=nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(n.outputs[0],o.inputs[0]); b=[n]
    b[0].inputs[0].default_value=srgb(col); b[0].inputs[1].default_value=st
def mat(name,col,rough=.5,metal=0,sss=0,sssr=(1,.6,.4),scale=.05,coat=0,emit=None,es=0,ior=1.45,spec=.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; p=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
    p.inputs['Base Color'].default_value=srgb(col) if isinstance(col,str) else col
    p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    p.inputs['IOR'].default_value=ior; p.inputs['Specular IOR Level'].default_value=spec
    if sss: p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=sssr; p.inputs['Subsurface Scale'].default_value=scale
    if coat: p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.08
    if emit: p.inputs['Emission Color'].default_value=srgb(emit); p.inputs['Emission Strength'].default_value=es
    return m
def P(m): return [n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
def bump(m,scale=40,strength=.2,dist=.01,detail=4,kind='noise'):
    nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=detail
    c=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'],t.inputs['Vector'])
    b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=strength; b.inputs['Distance'].default_value=dist
    nt.links.new(t.outputs[0],b.inputs['Height']); nt.links.new(b.outputs[0],P(m).inputs['Normal']); return t,b
def mesh(name,v,f,m=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def bevel(o,w,seg=5,ang=30):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(ang); return o
def poly(name,pts,z0,z1,m,bev=.02,seg=5):
    n=len(pts); v=[(x,y,z0) for x,y in pts]+[(x,y,z1) for x,y in pts]
    f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    o=mesh(name,v,f,m,True)
    if bev: bevel(o,bev,seg)
    return o
def rrect(x0,y0,x1,y1,r,n=12):
    out=[]
    for cx,cy,a in((x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180),(x1-r,y0+r,270)):
        for i in range(n+1):
            t=math.radians(a+90*i/n); out.append((cx+r*math.cos(t),cy+r*math.sin(t)))
    return out
def sphere(loc,r,m,seg=48,scale=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r,location=loc,rotation=rot); o=bpy.context.object; o.scale=scale
    o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); return o
def plane(m,z=0,s=8):
    return mesh('bg',[(-s,-s,z),(s,-s,z),(s,s,z),(-s,s,z)],[(0,1,2,3)],m,False)
def area(loc,to,size,power,col='#ffffff',sy=None):
    d=bpy.data.lights.new('a','AREA'); d.energy=power; d.size=size; d.color=srgb(col)[:3]
    if sy: d.shape='RECTANGLE'; d.size_y=sy
    o=bpy.data.objects.new('a',d); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def cam(loc=(0,0,9),to=(0,0,0),half=1.0,lens=None):
    d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); bpy.context.collection.objects.link(o)
    o.location=loc; v=Vector(to)-Vector(loc); o.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
    d.angle=2*math.atan(half/v.length); bpy.context.scene.camera=o; return o
def render(name):
    s=bpy.context.scene; s.render.filepath=f'/tmp/w/out/{name}.png'; bpy.ops.render.render(write_still=True)
