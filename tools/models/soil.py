from barley import *

def soil(width,samples,path):
    """A strip of crumbly soil that can be repeated without a seam."""
    clean(); r=R(3); W=5.0
    def clod(seed,n=2):
        q=R(seed); v,f=ball(1,(0,0,0),n); o=Vector((q.random()*9,q.random()*9,q.random()*9)); return [tuple(Vector(p)*(1+.55*noise.noise(Vector(p)*1.25+o)+.20*noise.noise(Vector(p)*3.1+o))) for p in v],f
    ms=[vary(material(f'soil{k}',rough=.96),low=srgb(a),high=srgb(b)) for k,(a,b) in enumerate((('#3a281b','#5b4230'),('#4a3424','#725641')))]
    shapes=[join(f'clod{i}',[clod(i,3)]) for i in range(10)]
    for i,m in enumerate(shapes): m.materials.append(ms[i%2]); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    top=lambda x: .0+.016*math.sin(x/W*2*math.pi*3+1)+.012*math.sin(x/W*2*math.pi*7+2)
    n=0
    for layer in range(9):
        y=-.02-.060*layer; z0=.075-.062*layer  # each row nearer and lower
        for i in range((520,300,230)[layer] if layer<3 else 190):
            x=r.random()*W; s=(.010+.030*r.random()**(3.2 if layer<2 else 2.2))*(1+.10*layer); z=top(x)+(.048+(r.random()-.5)*.040 if layer==0 else z0+(r.random()-.5)*.03)
            for dx in (-W,0,W):
                if -.3<x+dx<W+.3: o=bpy.data.objects.new('c',shapes[n%10]); bpy.context.scene.collection.objects.link(o); o.location=(x+dx,y,z); o.rotation_euler=(x*40,x*70,x*90); o.scale=(s*1.15,s,s*.85)
            n+=1
    # what lies behind the crumbs
    back=put('back',mesh('back',[(-.5,.02,-1),(W+.5,.02,-1),(W+.5,.02,.022),(-.5,.02,.022)],[(0,1,2,3)]),material('deep',srgb('#3a281b'),1))
    v=(0,W,-.36,.14); light((width,round(width*(v[3]-v[2])/W)),v,samples); shoot(path)
