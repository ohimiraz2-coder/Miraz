# Real looking barley plants for the game: an ear with its awns on a long straw with leaves.
# Units: the ear is 1 high and begins at z = 0. The straw goes down to z = -1.9.
from studio import *
R=random.Random

def lines(m,strength=.25,scale=(90,90,7)):
    """Fine ridges along the plant."""
    t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); c=t.nodes.new('ShaderNodeTexCoord'); k=t.nodes.new('ShaderNodeMapping'); k.inputs['Scale'].default_value=scale
    n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1; n.inputs['Detail'].default_value=2; u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=strength; u.inputs['Distance'].default_value=.01
    t.links.new(c.outputs['Object'],k.inputs[0]); t.links.new(k.outputs[0],n.inputs['Vector']); t.links.new(n.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],b.inputs['Normal']); return m

def shade_along(m,stops,axis=2,lo=0,hi=1):
    """Colour that changes along the part, mixed with a little of its own."""
    t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); c=t.nodes.new('ShaderNodeTexCoord'); s=t.nodes.new('ShaderNodeSeparateXYZ'); q=t.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value=lo; q.inputs[2].default_value=hi
    r=t.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for x,(p,h) in zip(e,stops): x.position=p; x.color=(*srgb(h),1)
    i=t.nodes.new('ShaderNodeObjectInfo'); hsv=t.nodes.new('ShaderNodeHueSaturation'); v=t.nodes.new('ShaderNodeMapRange'); v.inputs[3].default_value=.80; v.inputs[4].default_value=1.16
    t.links.new(c.outputs['Object'],s.inputs[0]); t.links.new(s.outputs[axis],q.inputs[0]); t.links.new(q.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],hsv.inputs['Color']); t.links.new(i.outputs['Random'],v.inputs[0]); t.links.new(v.outputs[0],hsv.inputs['Value']); t.links.new(hsv.outputs[0],b.inputs['Base Color'])
    return m

def kernel(L=.205,W=.047,T=.040,n=30,k=18):
    """A grain in its husk: a spindle with five soft nerves, pointed where the awn begins. Its back is on +x."""
    v=[]; f=[]
    for i in range(k+1):
        t=i/k; r=max(.0,math.sin(math.pi*t**.80))**.72*(1-.10*t); r=max(r,.16 if i==0 else .055)
        for j in range(n):
            a=j/n*2*math.pi; q=1+.050*max(0,math.cos(7*a))**3*math.sin(math.pi*t)-.03; v.append((math.cos(a)*T*r*q+.016*math.sin(math.pi*t),math.sin(a)*W*r*q,L*t))
    for i in range(k):
        for j in range(n): f.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    f+=[tuple(reversed(range(n))),tuple(range(k*n,(k+1)*n))]; return v,f

def hair(length,r0,curve,seg=22,n=7,at=(0,0,0)):
    """An awn: thin, stiff, almost straight."""
    v=[]; f=[]
    for i in range(seg+1):
        t=i/seg; r=r0*(1-.80*t); x=curve*t*t*length; z=length*t
        for j in range(n): a=j/n*2*math.pi; v.append((at[0]+x+math.cos(a)*r,at[1]+math.sin(a)*r,at[2]+z))
        if i:
            for j in range(n): f.append(((i-1)*n+j,(i-1)*n+(j+1)%n,i*n+(j+1)%n,i*n+j))
    return v,f

GREENS=(((0,'#6f8c3c'),(.5,'#94ad4e'),(1,'#c2cb78')),((0,'#8ca34a'),(1,'#c9d08a')),((0,'#94ab50'),(.6,'#b3bf66'),(1,'#d3d494')))

def plant(rows,color,seed,nod=.05,leaves=()):
    r=R(seed); gold=color=='gold'
    grain=lines(shade_along(material('grain',rough=.46,sss=.10 if gold else .02,sheen=.25),GREENS[0] if color=='green' else ((0,'#a87428'),(.30,'#cf9a3e'),(.75,'#dfb25a'),(1,'#edcf8e')) if gold else ((0,'#150e18'),(.45,'#2a1c2e'),(.8,'#3b2a3a'),(1,'#5a4248')),hi=.2),.9,(170,170,9))
    husk=shade_along(material('husk',rough=.55,sss=.08 if gold else 0),GREENS[1] if color=='green' else ((0,'#c0923f'),(1,'#e9cf92')) if gold else ((0,'#2a1d2d'),(1,'#5a4455')),hi=.12)
    awn=shade_along(material('awn',rough=.42,sheen=.2),GREENS[2] if color=='green' else ((0,'#c8963d'),(.5,'#d6ab55'),(1,'#ead29a')) if gold else ((0,'#2a1d2c'),(.7,'#38282f'),(1,'#6b4f42')),hi=1.15)
    straw=lines(shade_along(material('straw',rough=.40,sss=.05,sheen=.15),((0,'#7f9a45'),(.5,'#a9ad58'),(1,'#d3b564')),lo=-1.9,hi=0),.15,(140,140,3))
    leaf=lines(shade_along(material('leaf',rough=.50,sss=.16),((0,'#5d8636'),(.6,'#769a42'),(1,'#96a552')),lo=-1.6,hi=.1),.30,(3,3,90))
    # the middle line of the whole plant: it bends a little more towards the top
    Z0=-1.95
    def line(z): q=(z-Z0)/3; return nod*q*q*3
    def frame(z): d=(line(z+.01)-line(z-.01))/.02; return Matrix.Translation((line(z),0,z))@Matrix.Rotation(math.atan(d),4,'Y')
    turn=math.radians(24 if rows==2 else 14); nodes=21; dz=.0455; k=kernel(); me=join('kernel',[k]); big=join('kernel6',[kernel(.19,.042,.037)])
    small=join('sterile',[kernel(.115,.0135,.009,10,8)]); glume=join('glume',[kernel(.090,.0085,.006,8,7)])
    def place(name,mesh_,mat,z,phi,tilt,out,scale=1,twist=0,side=0):
        o=put(name,mesh_,mat); m=frame(z)@Matrix.Rotation(turn+phi,4,'Z')@Matrix.Translation((out,side,0))@Matrix.Rotation(tilt,4,'Y')@Matrix.Rotation(twist,4,'Z')@Matrix.Scale(scale,4); o.matrix_world=m; return m
    for i in range(nodes):
        z=.02+i*dz; t=i/(nodes-1); s=0 if i%2==0 else math.pi; grow=(.86+.14*math.sin(math.pi*min(1,t*1.5+.12)))*(1-.22*max(0,t-.72)/.28); j=lambda q: (r.random()-.5)*q
        group=((0,1),) if rows==2 else ((0,1),(-1.12,1),(1.12,1))
        for phi,size in group:
            lean=(.112 if rows==2 else (.16 if phi==0 else .27))+j(.035); S=grow*size*(1+j(.06)); m=place('grain',me if rows==2 else big,grain,z,s+phi+j(.06),lean,.014 if rows==2 else (.030 if phi==0 else .044),S,j(.3))
            # the awn goes on where the husk ends
            ln=(1.18-.30*t)*(1+j(.20))*(1 if phi==0 else .90); tip=m@Vector((.003,0,(.205 if rows==2 else .19)*.985)); d=(m.to_3x3()@Vector((0,0,1))).normalized(); up=Vector((0,0,1)); aim=(d*.62+up*.50+Vector((j(.05),j(.05),0))).normalized()
            q=up.rotation_difference(aim).to_matrix().to_4x4(); h=put('awn',join('awn',[hair(ln,.0062,j(.10))]),awn); h.matrix_world=Matrix.Translation(tip)@q@Matrix.Rotation(r.random()*6.28,4,'Z')
        if rows==2:
            for side in (-1,1): place('sterile',small,husk,z-.004,s+side*.55,.17+j(.05),.022,grow,0,side*.024)
        for side in (-1,1): place('glume',glume,husk,z-.008,s+side*.16,.20+j(.06),.034,grow,0,side*.012)
    # the straw, with a soft knot where a leaf begins
    pts=[(line(z),0,z) for z in [Z0+i*(.98-Z0)/26 for i in range(27)]]; knots=[a['z']-a['sheath'] for a in leaves]; rad=[]
    for x,_,z in pts: rad.append(.0160*(1-.10*(z-Z0)/3) if z<-.03 else .009)
    tube('straw',pts,rad,straw,res=12)
    for z in knots: o=put('knot',join('knot',[ball(.0222,(0,0,0),3,(1,1,.95))]),straw); o.matrix_world=frame(z)
    for a in leaves:
        # the lower half hugs the straw, then the blade swings out, folds and hangs
        L=a['length']; W=a.get('width',.043); S=40; v=[]; f=[]; c,si=math.cos(a['turn']),math.sin(a['turn']); th=a.get('rise',.16); x=.014; z=-.02; step=L/S
        for i in range(S+1):
            t=i/S; w=W*(.50+.50*min(1,t*4.5))*(1-t**2.2)**.85+.0006; cup=.62*(1-t)**1.5+.10; tw=a.get('twist',.9)*t**1.4
            for y,dq in ((-1,cup),(-.5,cup*.28),(0,0),(.5,cup*.28),(1,cup)):
                yy=y*w*math.cos(tw); zz=w*dq*.8+y*w*math.sin(tw); nx,nz=-math.cos(th),math.sin(th); px=x+nx*zz*.9; pz=z+nz*zz*.9; v.append((px*c-yy*si,px*si+yy*c,pz))
            if i<S:
                for q in range(4): f.append((i*5+q,i*5+q+5,i*5+q+6,i*5+q+1))
            th+=a.get('bend',2.3)*step/L*(.35+1.5*t); x+=math.sin(th)*step; z+=math.cos(th)*step
        o=put('leaf',mesh('leaf',v,f),leaf); o.matrix_world=frame(a['z']); m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=1
        # the sheath around the straw below the blade
        n=a['sheath']; sh=[(line(a['z']-q),0,a['z']-q) for q in (0,.06*n,.3*n,.7*n,n)]; tube('sheath',sh,[.0215,.0208,.0200,.0190,.0178],straw,res=12)

VIEW=(-.56,.56,-1.50,2.16)  # left, right, bottom, top

def light(size,view,samples=64,exposure=0):
    sc=bpy.context.scene; x0,x1,z0,z1=view
    cam=bpy.data.cameras.new('cam'); cam.type='ORTHO'; cam.ortho_scale=max(x1-x0,z1-z0); co=bpy.data.objects.new('cam',cam); sc.collection.objects.link(co); co.location=((x0+x1)/2,-12,(z0+z1)/2); co.rotation_euler=(math.pi/2,0,0); sc.camera=co
    def area(name,energy,s,loc,color=(1,1,1)):
        l=bpy.data.lights.new(name,'AREA'); l.energy=energy; l.size=s; l.color=color; o=bpy.data.objects.new(name,l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector((0,0,.2))-o.location).to_track_quat('-Z','Y').to_euler()
    area('key',520,2.2,(-3.8,-4.4,5.2),(1,.95,.86)); area('fill',150,6,(4.5,-5,1.2),(.90,.95,1)); area('rim',330,2.5,(2.6,4.6,4.2),(1,.97,.9))
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.95,.98,1,1); bg.inputs[1].default_value=.55
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.015; c.use_denoising=True; c.max_bounces=5; c.pixel_filter_type='BLACKMAN_HARRIS'; c.filter_width=1.3
    try: c.denoiser='OPENIMAGEDENOISE'
    except Exception as x: print(x)
    sc.render.film_transparent=True; sc.render.resolution_x,sc.render.resolution_y=size; sc.render.resolution_percentage=100
    for vt in ('Khronos PBR Neutral','AgX'):
        try: sc.view_settings.view_transform=vt; break
        except Exception as x: print(x)
    sc.view_settings.exposure=exposure; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'

lv=lambda *a: [dict(z=x[0],length=x[1],turn=math.radians(x[2]),bend=x[3],twist=x[4],sheath=x[5]) for x in a]
KINDS={
 'two-gold':(2,'gold',3,.055,lv((-.50,.66,-38,2.0,1.1,.60),(-.98,.92,-148,1.9,-1.0,.62))),
 'two-black':(2,'black',4,-.045,lv((-.47,.64,-144,2.1,-1.1,.60),(-1.02,.94,-34,1.9,1.0,.62))),
 'six-gold':(6,'gold',5,.040,lv((-.53,.70,-140,2.0,-1.1,.60),(-.96,.90,-36,2.0,1.1,.62))),
 'six-black':(6,'black',6,-.050,lv((-.49,.66,-40,2.1,1.1,.60),(-1.00,.92,-146,1.9,-1.0,.62))),
}
# the small ones for the field of visitors
SMALL={
 'f0':KINDS['two-gold'],
 'f1':(2,'gold',23,-.060,lv((-.44,.70,-145,2.0,-1.1,.60),(-1.04,.84,-30,2.0,1.0,.62))),
 'f2':KINDS['six-gold'],
 'f3':(2,'green',14,.080,lv((-.50,.72,-36,2.1,1.1,.60),(-.94,.90,-150,1.9,-1.0,.62))),
 'f4':KINDS['two-black'],
 'f5':KINDS['six-black'],
}

def picture(name,width,samples,path):
    """One plant alone, without a background."""
    clean(); plant(*{**KINDS,**SMALL}[name]); light((width,round(width*(VIEW[3]-VIEW[2])/(VIEW[1]-VIEW[0]))),VIEW,samples); shoot(path)
