# The four scale models. White for everything that is built. Colour only for what lives, flows or shines.
from studio import *
R=random.Random

def leafy(name,h,light=False):
    return material(name,srgb(h),.55,sss=.18)

def shades(m,a,b):
    return vary(m,low=srgb(a),high=srgb(b))

GREEN=('#6f9a4a','#a9c26a'); DEEP=('#2f6b3a','#7da54b'); STRAW=('#d9ae55','#efd08a'); WATER=srgb('#2f6fe8'); BLUE=srgb('#2438f5')

def water(w,d,top,loc,r=.12):
    m=material('water',srgb('#3f86f2'),.06,coat=.6); o=slab('water',w,d,.06,r,m,top=top,loc=loc,bevel=.012)
    # tiny ripples
    t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3.2; n.inputs['Detail'].default_value=2; bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.08
    t.links.new(n.outputs[0],bp.inputs['Height']); t.links.new(bp.outputs[0],b.inputs['Normal']); return o

def rice_mesh(seed,h=1,ripe=0,blades=15):
    r=R(seed); L=[]; G=[]
    for i in range(blades):
        a=i*2.39996+r.random()*.5; L.append(blade(h*(.78+r.random()*.42),.021,.20+r.random()*.34,.16+r.random()*.34,9,.5,a,(math.cos(a)*.03,math.sin(a)*.03,0)))
    for k in range(5 if ripe else 0):
        a=k*1.257+r.random()*.5; c,s=math.cos(a),math.sin(a)
        for i in range(24):
            t=i/23; d=.07+.40*t; z=h*(1.02+.17*math.sin(t*2.5)-.32*t*t)+(r.random()-.5)*.03; q=(r.random()-.5)*.07*(1.15-t)
            G.append(ball(.0165,(c*d-s*q,s*d+c*q,z),1,(1,1,1.8)))
    return join('rice',L),(join('grain',G) if G else None)

def field(places,h,ripe,green,gold=STRAW,kinds=5,seed=1):
    gm=shades(leafy('rice',green[0]),*green); sm=shades(leafy('grain',gold[0]),*gold) if ripe else None; r=R(seed)
    sets=[rice_mesh(seed*50+k,h,ripe) for k in range(kinds)]; z0=places[0][2]; wind=(z0+.02,z0+h*1.25)
    for k,(a,b) in enumerate(sets):
        here=[((x,y,z),r.random()*6.28,.88+r.random()*.2) for i,(x,y,z) in enumerate(places) if (i*7+i//5)%kinds==k]
        copies(f'rice{k}',a,gm,here,wind=wind)
        if b: copies(f'grain{k}',b,sm,here,wind=wind)

def maize_mesh(seed,h=2.05):
    r=R(seed); leaves=[]; n=11
    for i in range(n):
        t=i/(n-1); a=(i%2)*math.pi+(r.random()-.5)*.7; ln=.62+.72*math.sin(math.pi*min(1,.25+.75*(1-abs(t-.45))))*.8
        v,f=blade(ln,.078,.58+r.random()*.22,.55+r.random()*.35,16,.55,a,(0,0,h*(.10+.80*t)))
        # wavy edges
        v=[(x,y,z+(.016*math.sin(j*1.9+i) if j%3!=1 else 0)) for j,(x,y,z) in enumerate(v)]; leaves.append((v,f))
    stem=[]
    for k in range(13):
        z0,z1=h*k/13,h*(k+1)/13; rad=.050-.022*k/13; m=10; v=[]; f=[]
        for z,q in ((z0,rad*1.10),(z0+.03,rad),(z1-.01,rad*.97)):
            for j in range(m): v.append((math.cos(j/m*6.283)*q,math.sin(j/m*6.283)*q,z))
        for a in range(2):
            for j in range(m): f.append((a*m+j,a*m+(j+1)%m,(a+1)*m+(j+1)%m,(a+1)*m+j))
        stem.append((v,f))
    tassel=[]
    for i in range(9):
        a=i*2.4; lean=0 if i==0 else .42+r.random()*.3
        for j in range(13):
            t=j/12; d=lean*.44*t; tassel.append(ball(.016,(math.cos(a)*d,math.sin(a)*d,h+.02+.46*t*(1-.35*lean*t)),1,(1,1,1.9)))
    cob=[]
    for i in range(20):
        t=i/19; rr=.088*math.sin(math.pi*min(1,.18+.82*(1-t)))**.5
        for j in range(12):
            a=j/12*6.283+(i%2)*.26; cob.append(ball(.0225,(math.cos(a)*rr,math.sin(a)*rr,.02+.47*t),1,(1,1,.82)))
    tilt=Matrix.Translation((.10,.02,h*.44))@Matrix.Rotation(.42,4,'Y')
    cob=[([tuple(tilt@Vector(p)) for p in v],f) for v,f in cob]
    husk=[]
    for a in (.4,2.3,4.3,5.4):
        v,f=blade(.50,.085,.20,.06,9,.9,a,(0,0,-.03)); husk.append(([tuple(tilt@Vector(p)) for p in v],f))
    return join('mleaf',leaves+stem+husk),join('tassel',tassel),join('cob',cob)

def cloud(loc,scale=1):
    m=material('cloud',(.93,.93,.94),.9,sss=.3); r=R(4)
    parts=[ball(q,(x,y,z),3) for x,y,z,q in ((0,0,0,.56),(.56,-.04,-.08,.43),(-.56,.02,-.09,.41),(.20,.05,.30,.43),(-.27,-.04,.22,.40),(.96,.0,-.19,.27),(-.95,.0,-.19,.26),(.1,-.3,-.05,.38),(-.1,.32,-.05,.38),(.52,.24,.08,.30),(-.55,-.22,.05,.30),(.05,-.18,.38,.30))]
    me=join('cloud',parts); o=put('cloud',me,m,loc,scale=(scale,)*3)
    q=o.modifiers.new('r','REMESH'); q.mode='VOXEL'; q.voxel_size=.035; q.use_smooth_shade=True
    w=o.modifiers.new('s','SMOOTH'); w.iterations=9; w.factor=.6
    return o

def weather():
    white=material('white'); slab('base',6.9,4.3,.30,.28,white,top=0)
    r=R(8); lm=shades(leafy('mleaf','#6f9a4a'),'#4f8340','#8fb257'); tm=shades(leafy('tassel','#d8b45c'),'#cfa44c','#ecd08c'); cm=material('cob',srgb('#f2b32c'),.35,sss=.15)
    kinds=[maize_mesh(k) for k in range(4)]; spots=[(-2.93+i*.72,-1.55+j*1.03) for i in range(4) for j in range(4)]
    for k,(a,b,c) in enumerate(kinds):
        here=[((x+(r.random()-.5)*.08,y+(r.random()-.5)*.08,0),r.random()*6.28,.90+r.random()*.12) for i,(x,y) in enumerate(spots) if (i*3+i//4)%4==k]
        [copies(n,me,mt,here,wind=(.05,2.7)) for n,me,mt in ((f'ma{k}',a,lm),(f'ta{k}',b,tm),(f'co{k}',c,cm))]
    # the rice stands in shallow water behind a low bank
    slab('bank',3.35,3.98,.10,.16,white,top=.10,loc=(1.62,0)); water(3.13,3.76,.115,(1.62,0))
    field([(.42+i*.40+(r.random()-.5)*.05,-1.46+j*.417+(r.random()-.5)*.05,.11) for i in range(7) for j in range(8)],.86,1,('#7f9f45','#b3bf62'),seed=3)
    cloud((.25,.35,3.55),1.12)
    sun(.64,(-1.02,1.25,3.98))
    dm=material('drop',srgb('#2f6fe8'),.08,coat=.8); drop=join('drop',[ball(.030,(0,0,0),2,(1,1,5.2))]); d=[]
    for i in range(46):
        a=i*2.39996; q=math.sqrt((i+.5)/46); d.append(((.35+math.cos(a)*q*1.05,.35+math.sin(a)*q*.55,3.02-1.05*r.random()),0,.85+r.random()*.3))
    copies('drop',drop,dm,d)
    return dict(target=(.05,0,1.90),dist=30,elev=15,azim=24)

def solar():
    white=material('white'); steel=material('steel',(.72,.74,.75),.32,metal=.85); slab('base',7.0,4.5,.30,.28,white,top=0); r=R(5)
    slab('bank',3.72,4.16,.12,.18,white,top=.12,loc=(1.56,0)); water(3.46,3.90,.135,(1.56,0))
    field([(.22+i*.445+(r.random()-.5)*.05,-1.42+j*.49+(r.random()-.5)*.05,.125) for i in range(7) for j in range(7) if not (i<2 and j<2)],.72,0,('#5f9a3f','#a6c766'),seed=5)
    # the panel: white frame, blue cells with a fine silver grid
    cell=material('cell',srgb('#14279a'),.10,coat=1); vary(cell,low=srgb('#10228c'),high=srgb('#2745d8')); tilt=Matrix.Translation((-2.02,.15,1.86))@Matrix.Rotation(math.radians(33),4,'X')
    def on(o,l): o.matrix_world=tilt@Matrix.Translation(l)
    on(box('frame',(2.72,1.86,.10),white,(0,0,0),.02),(0,0,0))
    c=box('cellm',(.395,.395,.014),cell,(0,0,0),.006); me=c.data; me.polygons.foreach_set('use_smooth',[False]*len(me.polygons)); bpy.data.objects.remove(c)
    for i in range(6):
        for j in range(4):
            o=bpy.data.objects.new('cell',me); bpy.context.scene.collection.objects.link(o); on(o,(-1.0525+i*.421,-.6315+j*.421,.055))
    box('post',(.13,.13,1.72),steel,(-2.02,.28,.86),.02); tube('arm',[(-2.74,.16,1.79),(-2.02,.28,1.52),(-1.30,.16,1.79)],.035,steel)
    box('control',(.44,.20,.58),white,(-2.02,.10,.86),.04); box('light',(.18,.02,.05),material('led',BLUE,.3),(-2.02,-.005,1.02),.008)
    # well head, pipe and the water that leaves it
    lathe('well',[(0,.0),(.34,0),(.34,.10),(.27,.16),(.20,.17),(.20,.22),(0,.22)],white,(-1.28,-1.28,0))
    tube('pipe',[(-1.28,-1.28,.1),(-1.28,-1.28,.72),(-1.22,-1.27,.93),(-.90,-1.24,.98),(-.12,-1.14,.98),(.15,-1.11,.95),(.22,-1.10,.80)],.115,white,res=16)
    lathe('mouth',[(.128,-.05),(.140,-.05),(.140,.05),(.128,.05)],steel,(.22,-1.10,.80),n=40)
    tube('cable',[(-2.02,.02,.60),(-2.0,-.25,.06),(-1.75,-.85,.03),(-1.42,-1.18,.10),(-1.34,-1.23,.24)],.022,material('cable',(.10,.12,.11),.5))
    wm=material('flow',srgb('#3f86f2'),.04,coat=.8); tube('flow',[(.22,-1.10,.80),(.225,-1.10,.60),(.24,-1.10,.36),(.25,-1.10,.12)],[.098,.086,.080,.100],wm,res=14)
    for q in (.16,.26,.37): tor=lathe('ring',[(q-.014,.136),(q,.148),(q+.014,.136)],wm,(.25,-1.10,0),n=64)
    sun(.50,(.95,1.5,3.15))
    return dict(target=(.02,0,1.36),dist=30,elev=20,azim=26)

def tree_meshes(seed,h,w):
    """A small broadleaf tree: a trunk and a crown of single leaves."""
    r=R(seed); leaves=[]; lobes=[((r.random()-.5)*w*1.0,(r.random()-.5)*w*1.0,h*(.50+.42*r.random()),w*(.42+.25*r.random())) for _ in range(7)]+[(0,0,h*.72,w*.62)]
    for lx,ly,lz,lr in lobes:
        for _ in range(150):
            u=r.random()*2-1; a=r.random()*6.283; q=math.sqrt(1-u*u); n=Vector((q*math.cos(a),q*math.sin(a),u*.9+.18)).normalized(); p=Vector((lx,ly,lz))+n*lr*(.80+.24*r.random())
            s=.034+.028*r.random(); t=n.cross(Vector((r.random()-.5,r.random()-.5,r.random()-.5))).normalized(); m=n.cross(t); tip=(n*.35+t).normalized()
            leaves.append(([tuple(p-tip*s),tuple(p+m*s*.55+n*.010),tuple(p+tip*s),tuple(p-m*s*.55+n*.010)],[(0,1,2,3)]))
    v=[]; f=[]; k=7
    for z,q in ((0,.034),(h*.55,.022),(h*.8,.008)):
        for j in range(k): v.append((math.cos(j/k*6.283)*q,math.sin(j/k*6.283)*q,z))
    for a in range(2):
        for j in range(k): f.append((a*k+j,a*k+(j+1)%k,(a+1)*k+(j+1)%k,(a+1)*k+j))
    return join('crown',leaves),join('trunk',[(v,f)])

def building(x,y,w,d,h,white,glass,r,floors=None):
    fl=floors or max(2,round(h/.40)); fh=h/fl; box('core',(w-.10,d-.10,h),glass,(x,y,h/2),.0)
    for k in range(fl+1): box('deck',(w+(.05 if k in (0,fl) else 0),d+(.05 if k in (0,fl) else 0),.075 if k<fl else .09),white,(x,y,k*fh+(.02 if k<fl else .0)),.010)
    nx=max(2,round(w/.27)); ny=max(2,round(d/.27))
    for i in range(nx+1):
        for s in (-1,1): box('rib',(.055,.055,h),white,(x-w/2+.03+i*(w-.06)/nx,y+s*(d/2-.03),h/2),.006)
    for i in range(1,ny):
        for s in (-1,1): box('rib',(.055,.055,h),white,(x+s*(w/2-.03),y-d/2+.03+i*(d-.06)/ny,h/2),.006)
    # a third of the bays are closed walls, a few have balconies
    for k in range(fl):
        for i in range(nx):
            q=r.random(); bx=x-w/2+.03+(i+.5)*(w-.06)/nx; bw=(w-.06)/nx
            if q<.34: box('wall',(bw,.05,fh),white,(bx,y-d/2+.035,(k+.5)*fh),.0)
            elif q<.52 and k: box('balcony',(bw+.03,.15,.15),white,(bx,y-d/2-.055,k*fh+.085),.008)
        for i in range(ny):
            if r.random()<.42: box('wall',(.05,(d-.06)/ny,fh),white,(x+w/2-.035,y-d/2+.03+(i+.5)*(d-.06)/ny,(k+.5)*fh),.0)
    # parapet, stair house and water tank, as on every roof in Dhaka
    for s in (-1,1): box('par',(w+.04,.045,.13),white,(x,y+s*d/2,h+.09),.006); box('par',(.045,d+.04,.13),white,(x+s*w/2,y,h+.09),.006)
    box('stair',(w*.34,d*.36,.30),white,(x-w*.2,y+d*.14,h+.17),.012); lathe('tank',[(0,.32),(.05,.32),(.10,.285),(.125,.25),(.125,.02),(0,.02)],white,(x+w*.24,y-d*.16,h+.06),n=36)

def forest():
    white=material('white'); glass=material('glass',(.50,.56,.60),.12); road=material('road',(.78,.79,.775),.9); r=R(21)
    slab('base',6.9,5.5,.30,.28,white,top=0); slab('street',6.52,5.12,.02,.2,road,top=.006)
    for x,y,w,d in ((-2.25,1.75,1.72,1.18),(-.15,1.80,1.86,1.10),(2.02,1.80,1.80,1.10),(-2.45,-.10,1.34,1.70),(-2.45,-1.78,1.34,1.10)): slab('walk',w,d,.06,.07,white,top=.06,loc=(x,y),bevel=.012)
    for x,y,w,d,h in ((-2.62,1.78,.78,.90,2.75),(-1.78,1.78,.68,.86,1.85),(-.62,1.84,.78,.86,3.25),(.32,1.84,.78,.80,2.20),(1.58,1.84,.76,.84,2.65),(2.46,1.84,.70,.80,1.70),(-2.45,.28,.98,.70,1.95),(-2.45,-.52,.98,.66,1.35),(-2.45,-1.78,1.02,.80,2.15)): building(x,y,w,d,h,white,glass,r)
    slab('curb',4.42,3.36,.10,.14,white,top=.10,loc=(.90,-.74)); slab('soil',4.20,3.14,.05,.10,material('soil',srgb('#6b4a33'),1),top=.125,loc=(.90,-.74))
    kinds=[tree_meshes(k,h,w) for k,(h,w) in enumerate(((1.0,.25),(1.25,.27),(1.45,.28),(.72,.24),(1.1,.33),(.5,.20),(1.62,.26)))]
    ms=[material(f'leaf{k}',srgb('#3f8243'),.5,sss=.12) for k in range(4)]; [vary(m,low=srgb(a),high=srgb(b)) for m,(a,b) in zip(ms,(('#2c6a38','#4f9146'),('#3c8040','#76a94b'),('#5f9a44','#a3bd55'),('#27593a','#3f7d4a')))]; bark=material('bark',srgb('#8a6a4c'),.9)
    spots=[]; i=0
    for a in range(13):
        for b in range(10):
            x=.90-1.92+a*.320+(r.random()-.5)*.17; y=-.74-1.40+b*.311+(r.random()-.5)*.17; edge=min(a,12-a,b,9-b); spots.append((x,y,edge))
    for k,(crown,trunk) in enumerate(kinds):
        here=[]
        for i,(x,y,e) in enumerate(spots):
            tall=[5,3,0,1,4,2,6]; want=tall[min(6,int(e*1.25+r.random()*2.4))] if e<5 else 6
            if (i*31+17)%7==k or want==k and False: here.append(((x,y,.12),r.random()*6.28,(.80+.09*min(e,3)+r.random()*.16)))
        copies(f'crown{k}',crown,ms[k%4],here,smooth=False,wind=(.2,2.2)); copies(f'trunk{k}',trunk,bark,here,wind=(.2,2.2))
    return dict(target=(.02,.05,1.28),dist=32,elev=29,azim=27)

def leaf_bit(seed):
    """A torn piece of a cabbage leaf."""
    r=R(seed); n=9; v=[(0,0,.02)]; f=[]
    for i in range(n):
        a=i/n*6.283; q=.13*(.75+.5*r.random()); v.append((math.cos(a)*q*1.2,math.sin(a)*q,.05*math.sin(a*2+seed)+.02*r.random()))
    f=[(0,i+1,(i+1)%n+1) for i in range(n)]; return mesh('bitL',v,f)

def bokashi():
    white=material('white',rough=.45,coat=.25); matte=material('matte'); r=R(12); slab('base',6.3,3.9,.30,.3,matte,top=0)
    # a bucket with a window cut into its wall
    bx,by=-.95,.10; a0,a1=math.radians(-90+58+6),math.radians(-90-58+6+360); H=2.35; R0,R1=.98,1.17; th=.055
    prof=[(0,.04),(R0-.03,.04),(R0,.07),(R1,H-.10),(R1+.07,H-.10),(R1+.07,H),(R1-th,H),(R0-th,.11),(0,.11)]
    lathe('pail',prof[1:-1],white,(bx,by,0),n=150,a0=a0,a1=a1); lathe('floor',[(0,.10),(R0-.02,.10),(R0-.02,.04),(0,.04)],white,(bx,by,0),n=96)
    for a in (a0,a1):
        v=[(math.cos(a)*q,math.sin(a)*q,z) for q,z in prof[1:-1]]; put('edge',mesh('edge',v,[tuple(range(len(v)))]),white,(bx,by,0),smooth=False)
    lathe('rim',[(R0-.005,.04),(R0+.0,.10),(R0-.05,.10)],white,(bx,by,0),n=96)
    rad=lambda z: R0-th-.015+(R1-R0)*(z-.1)/(H-.1)
    bran=material('bran',srgb('#dcb877'),.95); layers=[('scrap',.11,.46),('bran',.57,.11),('scrap',.68,.46),('bran',1.14,.11),('scrap',1.25,.42),('bran',1.67,.13)]
    dark=material('mash',srgb('#7b5a38'),1); fm=[vary(material(f'bit{k}',(1,1,1),.55,sss=.1),low=srgb(a),high=srgb(b)) for k,(a,b) in enumerate((('#c9662a','#e39a4a'),('#4c7a35','#93b257'),('#a8402f','#cf6f4f'),('#d9c8a0','#f3ead4'),('#d3b04a','#ead07c'),('#6d5a3a','#9a7f52')))]
    flake=join('flake',[ball(.05,(0,0,0),1,(1,.6,.28))]); flake.materials.append(vary(material('flakes',(1,1,1),.9),low=srgb('#c79a55'),high=srgb('#ecd29a')))
    shapes=[join('bitA',[ball(.11,(0,0,0),2,(1.3,.75,.42))]),join('bitB',[ball(.09,(0,0,0),2,(1,1,.7))]),join('bitC',[ball(.12,(0,0,0),2,(1.5,.42,.30))]),leaf_bit(1),leaf_bit(2)]
    for kind,z,h in layers:
        lathe('fill',[(0,z),(rad(z)-.03,z),(rad(z+h)-.03,z+h),(0,z+h)],bran if kind=='bran' else dark,(bx,by,0),n=96)
        n=420 if kind=='bran' else 210
        for i in range(n):
            s=.7+r.random()*.6 if kind=='bran' else .75+1.05*r.random()**1.6; a=math.radians(-90+6)+(r.random()-.5)*math.radians(118 if kind=='bran' else 110-9*s); u=r.random(); q=rad(z+h*u)-.035-(r.random()*.05+.05*s if kind=='scrap' else 0); loc=(bx+math.cos(a)*q,by+math.sin(a)*q,z+h*(.06+.88*u))
            me=flake if kind=='bran' else shapes[i%5]
            o=bpy.data.objects.new('bit',me); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(r.random()*6,r.random()*6,r.random()*6); o.scale=(s,)*3
            if kind=='scrap':
                if not me.materials: me.materials.append(fm[0])
                o.material_slots[0].link='OBJECT'; o.material_slots[0].material=fm[1 if i%5>2 and i%4 else (i*5+i//7)%6]
    for i in range(330):
        a=r.random()*6.283; q=math.sqrt(r.random())*(rad(1.8)-.05); o=bpy.data.objects.new('top',flake); bpy.context.scene.collection.objects.link(o); o.location=(bx+math.cos(a)*q,by+math.sin(a)*q,1.815); o.rotation_euler=(r.random()*6,r.random()*6,r.random()*6)
    # tap for the liquid
    ta=math.radians(-90+6+75); tx,ty=bx+math.cos(ta)*(R0+.0),by+math.sin(ta)*(R0+.0)
    e=Vector((math.cos(ta),math.sin(ta),0)); p=Vector((tx,ty,.40)); tube('tap',[p-e*.05,p+e*.12,p+e*.26,p+e*.33+Vector((0,0,-.05)),p+e*.34+Vector((0,0,-.17))],.066,white,res=14); box('knob',(.05,.20,.09),material('knob',BLUE,.35),p+e*.15+Vector((0,0,.12)),.02,(0,0,ta))
    drop=join('drip',[ball(.045,(0,0,0),3,(1,1,1.25))]); put('drip',drop,material('juice',srgb('#c98a2b'),.05,coat=.8),p+e*.34+Vector((0,0,-.29)))
    # the lid floats above the bucket, ready to close it
    lid=lathe('lid',[(0,.13),(.86,.13),(.90,.10),(1.18,.10),(1.25,.07),(1.25,-.03),(1.20,-.03),(1.20,.04),(0,.04)],white,n=130); grip=lathe('grip',[(0,.27),(.20,.27),(.24,.24),(.25,.13),(0,.13)],white,n=64); grip.parent=lid
    lid.matrix_world=Matrix.Translation((bx,by,H+.62))@Matrix.Rotation(math.radians(-7),4,'X')@Matrix.Rotation(math.radians(5),4,'Y')
    # a white pot with a young plant
    px,py=1.62,-.18; lathe('pot',[(0,0),(.46,0),(.50,.03),(.60,.74),(.68,.74),(.70,.77),(.70,.93),(.68,.95),(.61,.95),(.60,.80),(0,.80)],white,(px,py,0),n=110); lathe('earth',[(0,.86),(.40,.865),(.60,.84)],material('earth',srgb('#4a3222'),1),(px,py,0),n=64)
    clod=join('clod',[ball(.045,(0,0,0),1,(1,.8,.6))]); copies('clod',clod,vary(material('clods',(1,1,1),1),low=srgb('#3b271a'),high=srgb('#6b4a33')),[((px+math.cos(i*2.4)*.57*math.sqrt(i/120),py+math.sin(i*2.4)*.57*math.sqrt(i/120),.865),r.random()*6,.6+r.random()*.7) for i in range(120)])
    lm=material('plant',srgb('#5b9a3c'),.42,sss=.2); tube('stem',[(px,py,.84),(px+.02,py,1.25),(px-.01,py+.01,1.66),(px+.01,py,1.98)],[.040,.034,.026,.014],lm)['wind']=(.86,2.3)
    for i,(z,a,l,w) in enumerate(((1.10,.5,.78,.19),(1.28,2.75,.82,.20),(1.46,4.55,.74,.18),(1.62,1.35,.62,.155),(1.76,3.45,.50,.125),(1.88,5.6,.38,.095),(1.95,.9,.28,.07))):
        v=[]; f=[]; c,s=math.cos(a),math.sin(a); S=16
        for k in range(S+1):
            t=k/S; x=l*(t*.92); zz=l*(.55*t-.62*t*t*t); ww=w*(math.sin(math.pi*min(1,t*.97+.03))**.75)*(1-t*.25)
            for y,dz in ((-ww,.03*t),(-ww*.5,.012),(0,-.015),(ww*.5,.012),(ww,.03*t)): v.append((x*c-y*s+px,x*s+y*c+py,z+zz+dz))
            if k<S:
                for q in range(4): f.append((k*5+q,k*5+q+5,k*5+q+6,k*5+q+1))
        o=put('leaf',mesh('leaf',v,f),vary(lm,low=srgb('#4c8c37'),high=srgb('#86b54e')) if i==0 else lm); m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=1; o['wind']=(.86,2.3)
    return dict(target=(.08,-.05,1.52),dist=29,elev=17,azim=10)

# the names are the ones in app/live/sets.js. The numbers are for the tall picture: how much nearer, and how much lower it looks
MODELS={'rice-and-maize':(weather,.85,-.12),'solar-pump':(solar,.82,-.10),'city-forest':(forest,.80,-.05),'bokashi':(bokashi,.74,-.05)}
