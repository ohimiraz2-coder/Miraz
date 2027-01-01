# A small photo studio in Blender: one soft key light from the upper left, a pale floor, a long lens.
# Every model is white, and only what the study is about has colour.
import bpy, bmesh, math, random, sys, time
from mathutils import Vector, Matrix, Quaternion, Euler, noise

WHITE=(.86,.86,.835); FLOOR=(.80,.825,.765)

def srgb(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)

def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name,color=WHITE,rough=.75,metal=0,ior=1.45,trans=0,sss=0,coat=0,sheen=0,emit=None):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    def put(k,v):
        if k in b.inputs: b.inputs[k].default_value=v
    put('Base Color',(*color,1)); put('Roughness',rough); put('Metallic',metal); put('IOR',ior); put('Transmission Weight',trans); put('Subsurface Weight',sss); put('Coat Weight',coat); put('Sheen Weight',sheen)
    if sss: put('Subsurface Radius',(.10,.10,.09)); put('Subsurface Scale',.35)
    if emit: put('Emission Color',(*emit,1)); put('Emission Strength',1)
    return m

def vary(m,amount=.12,low=(1,1,1),high=(1,1,1),per='object'):
    """Every copy gets a slightly different colour."""
    t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); base=tuple(b.inputs['Base Color'].default_value)
    info=t.nodes.new('ShaderNodeObjectInfo'); ramp=t.nodes.new('ShaderNodeValToRGB'); t.links.new(info.outputs['Random'],ramp.inputs[0]); t.links.new(ramp.outputs[0],b.inputs['Base Color'])
    ramp.color_ramp.elements[0].color=(*low,1); ramp.color_ramp.elements[1].color=(*high,1)
    return m

def put(name,mesh,mat,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1),smooth=True,bevel=0,seg=3):
    o=bpy.data.objects.new(name,mesh); bpy.context.scene.collection.objects.link(o)
    o.location=loc; o.rotation_euler=rot; o.scale=scale
    if mat and not mesh.materials: mesh.materials.append(mat)
    if smooth: mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    if bevel:
        b=o.modifiers.new('bevel','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.harden_normals=True
    return o

def mesh(name,verts,faces):
    m=bpy.data.meshes.new(name); m.from_pydata(verts,[],faces); m.update(); return m

def box(name,size,mat,loc,bevel=.02,rot=(0,0,0)):
    x,y,z=(s/2 for s in size)
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return put(name,mesh(name,v,f),mat,loc,rot,smooth=True,bevel=bevel)

def slab(name,w,d,h,r,mat,top=0,loc=(0,0),bevel=.03,n=10):
    """Rounded plate with its top at `top`."""
    v=[]; 
    for cx,cy,a0 in ((w/2-r,d/2-r,0),(-w/2+r,d/2-r,math.pi/2),(-w/2+r,-d/2+r,math.pi),(w/2-r,-d/2+r,1.5*math.pi)):
        for i in range(n+1):
            a=a0+i/n*math.pi/2; v.append((cx+math.cos(a)*r,cy+math.sin(a)*r))
    k=len(v); vs=[(x,y,-h) for x,y in v]+[(x,y,0) for x,y in v]
    f=[tuple(reversed(range(k))),tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]
    return put(name,mesh(name,vs,f),mat,(loc[0],loc[1],top),bevel=bevel,seg=4)

def tube(name,points,radius,mat,res=10,seg=24):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=res//2; c.resolution_u=12; c.use_fill_caps=True
    s=c.splines.new('NURBS'); s.points.add(len(points)-1); s.use_endpoint_u=True; s.order_u=min(4,len(points))
    for i,p in enumerate(points):
        s.points[i].co=(*p,1); s.points[i].radius=radius[i] if hasattr(radius,'__len__') else radius
    o=bpy.data.objects.new(name,c); bpy.context.scene.collection.objects.link(o); c.materials.append(mat); return o

def lathe(name,profile,mat,loc=(0,0,0),n=96,a0=0,a1=2*math.pi,cap=False):
    full=abs(a1-a0-2*math.pi)<1e-6; m=n if full else n+1; v=[]; f=[]; k=len(profile)
    for i in range(m):
        a=a0+(a1-a0)*i/n
        for r,z in profile: v.append((math.cos(a)*r,math.sin(a)*r,z))
    for i in range(n):
        j=(i+1)%m
        for p in range(k-1): f.append((i*k+p,j*k+p,j*k+p+1,i*k+p+1))
    return put(name,mesh(name,v,f),mat,loc)

def join(name,parts):
    """Many meshes (verts, faces) into one."""
    v=[]; f=[]
    for pv,pf in parts:
        o=len(v); v+=pv; f+=[tuple(i+o for i in q) for q in pf]
    return mesh(name,v,f)

def blade(length=1,width=.1,arch=.6,droop=.5,steps=10,fold=.35,turn=0,at=(0,0,0),lift=0):
    """A grass leaf: arches from the origin, folded along its middle."""
    v=[]; f=[]; c,s=math.cos(turn),math.sin(turn)
    for i in range(steps+1):
        t=i/steps; x=length*(arch*t+.25*t*t); z=length*(t*(1-.15*arch)-droop*t**3)+lift*t; w=width*max(0,math.sin(math.pi*min(1,t*.86+.14)))**.8*(1-t*.35)
        for y,dz in ((-w,0),(0,-w*fold),(w,0)): v.append((x*c-y*s+at[0],x*s+y*c+at[1],z+dz+at[2]))
        if i<steps:
            a=i*3; f+=[(a,a+3,a+4,a+1),(a+1,a+4,a+5,a+2)]
    return v,f

def ball(r,loc,sub=2,squash=(1,1,1)):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r); v=[(p.co.x*squash[0]+loc[0],p.co.y*squash[1]+loc[1],p.co.z*squash[2]+loc[2]) for p in bm.verts]; f=[tuple(x.index for x in q.verts) for q in bm.faces]; bm.free(); return v,f

def copies(name,me,mat,places,smooth=True,wind=None):
    if mat and not me.materials: me.materials.append(mat)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    for i,(loc,rz,s) in enumerate(places):
        o=bpy.data.objects.new(f'{name}{i}',me); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(0,0,rz); o.scale=(s,s,s) if not hasattr(s,'__len__') else s
        if wind: o['wind']=wind

def studio(size=(1600,900),samples=96,target=(0,0,.9),dist=19,elev=24,azim=32,lens=85,floor=FLOOR,key=640,fill=.5,shift=(0,0),exposure=0,low=-.30,wall=5):
    sc=bpy.context.scene
    fl=material('floor',floor,.95); v=60
    # the floor runs up behind the model, so there is no horizon
    n=24; vs=[]; fs=[]; a=math.radians(azim)
    prof=[(-v,0),(14,0)]+[(14+10*math.sin(t/n*math.pi/2),10-10*math.cos(t/n*math.pi/2)) for t in range(1,n+1)]+[(24,60)]
    for y,z in prof:
        for x in (-v,v): vs.append((x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a),z+low))
    for i in range(len(prof)-1): fs.append((2*i,2*i+1,2*i+3,2*i+2))
    ground=put('floor',mesh('floor',vs,fs),fl)
    cam=bpy.data.cameras.new('cam'); cam.lens=lens; cam.sensor_width=36; cam.shift_x,cam.shift_y=shift; co=bpy.data.objects.new('cam',cam); sc.collection.objects.link(co)
    e=math.radians(elev); t=Vector(target); co.location=t+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist
    co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler(); sc.camera=co
    def area(name,energy,size_,direction,d,color=(1,1,1)):
        l=bpy.data.lights.new(name,'AREA'); l.energy=energy; l.size=size_; l.color=color; o=bpy.data.objects.new(name,l); sc.collection.objects.link(o)
        q=Vector(direction).normalized()*d; r=Matrix.Rotation(a,4,'Z'); o.location=t+(r@q); o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler()
    area('key',key*6,4.2,(-.85,-.35,1.15),15,(1,.965,.90)); area('fill',key*1.1,11,(.9,-.8,.5),17,(.90,.95,1))
    l=bpy.data.lights.new('wall','AREA'); l.energy=key*wall; l.size=34; l.color=(.97,1,.97); o=bpy.data.objects.new('wall',l); sc.collection.objects.link(o); rz=Matrix.Rotation(a,4,'Z'); o.location=rz@Vector((0,-2,30)); aim=rz@Vector((0,23,7)); o.rotation_euler=(aim-o.location).to_track_quat('-Z','Y').to_euler(); l.spread=math.radians(70); only=bpy.data.collections.new('only the wall'); only.objects.link(ground); o.light_linking.receiver_collection=only
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(n_ for n_ in w.node_tree.nodes if n_.type=='BACKGROUND'); bg.inputs[0].default_value=(.93,.97,1,1); bg.inputs[1].default_value=fill
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False
    try: c.denoiser='OPENIMAGEDENOISE'
    except Exception as x: print('denoiser',x)
    sc.render.resolution_x,sc.render.resolution_y=size; sc.render.resolution_percentage=100
    for vt in ('Khronos PBR Neutral','AgX'):
        try: sc.view_settings.view_transform=vt; break
        except Exception as x: print('view',x)
    sc.view_settings.exposure=exposure
    sc.render.image_settings.file_format='PNG'; sc.render.use_persistent_data=True
    return co

def sun(r,loc):
    """A matt ball in warm yellow that shines a little by itself."""
    return put('sun',join('sun',[ball(r,(0,0,0),6)]),material('sun',srgb('#ffb000'),1,emit=tuple(c*.22 for c in srgb('#ffa200'))),loc)

def shoot(path):
    sc=bpy.context.scene; sc.render.filepath=path; t=time.time(); bpy.ops.render.render(write_still=True); print('rendered',path,round(time.time()-t),'s',flush=True)

def data(path,size,near,far,height=3.2):
    """The same view as numbers: red how near, green how far the wind may bend it, blue its own moment."""
    sc=bpy.context.scene; cam=sc.camera
    def numbers(live,tall):
        m=bpy.data.materials.new('numbers'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); N=t.nodes.new; L=t.links.new
        out=N('ShaderNodeOutputMaterial'); e=N('ShaderNodeEmission'); c=N('ShaderNodeCombineColor'); L(c.outputs[0],e.inputs[0]); L(e.outputs[0],out.inputs[0])
        d=N('ShaderNodeCameraData'); k=N('ShaderNodeMapRange'); k.inputs[1].default_value=far; k.inputs[2].default_value=near; L(d.outputs['View Z Depth'],k.inputs[0]); L(k.outputs[0],c.inputs[0])
        if live:
            g=N('ShaderNodeNewGeometry'); x=N('ShaderNodeSeparateXYZ'); q=N('ShaderNodeMapRange'); q.inputs[1].default_value=live; q.inputs[2].default_value=tall; L(g.outputs['Position'],x.inputs[0]); L(x.outputs[2],q.inputs[0]); L(q.outputs[0],c.inputs[1])
            o=N('ShaderNodeObjectInfo'); L(o.outputs['Random'],c.inputs[2])
        else: c.inputs[1].default_value=0; c.inputs[2].default_value=.5
        return m
    still=numbers(0,0); cache={}
    for o in sc.objects:
        if o.type not in ('MESH','CURVE'): continue
        w=o.get('wind'); m=still
        if w is not None: m=cache.setdefault(tuple(w),None) or numbers(*w); cache[tuple(w)]=m
        if not o.data.materials: o.data.materials.append(m)
        for s_ in o.material_slots: s_.link='OBJECT'; s_.material=m
    for o in [o for o in sc.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
    next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND').inputs[1].default_value=0
    sc.cycles.samples=32; sc.cycles.use_denoising=False; sc.cycles.max_bounces=0; sc.view_settings.view_transform='Raw'; sc.view_settings.exposure=0; sc.render.image_settings.color_depth='16'
    sc.render.resolution_x,sc.render.resolution_y=size; shoot(path)
