import bpy,math,random,sys
from mathutils import Vector,Matrix
which,res,spp,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
random.seed(4); D=bpy.data; C=bpy.context
bpy.ops.wm.read_factory_settings(use_empty=True); S=C.scene
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.cycles.adaptive_threshold=.03
S.render.resolution_x=S.render.resolution_y=res; S.render.filepath=out; S.render.image_settings.file_format='PNG'; S.view_settings.view_transform='Standard'
def lin(h): 
    v=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v]+[1]
BLUE=lin('#101d8f')
def mat(n,col,rough=.5,metal=0,**k):
    m=D.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=col if len(col)==4 else (*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a].default_value=v
    return m
def obj(name,me,m,loc=(0,0,0)):
    o=D.objects.new(name,me); S.collection.objects.link(o); o.location=loc
    if m: o.data.materials.append(m)
    return o
def box(sx,sy,sz,loc,m,bev=.02,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=C.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if rot: o.rotation_euler=rot
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    o.data.materials.append(m); return o
def cyl(r,h,loc,m,n=64,rot=None,bev=0,r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc); o=C.object
    if rot: o.rotation_euler=rot
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'
    o.data.materials.append(m); return o
def tube(pts,rad,m,res=3):
    cu=D.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=res; sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1); sp.points[i].radius=rad[i] if isinstance(rad,list) else rad
    o=D.objects.new('t',cu); S.collection.objects.link(o); cu.materials.append(m); return o
def area(loc,to,size,pw,col=(1,1,1),sy=None):
    l=D.lights.new('a','AREA'); l.energy=pw; l.color=col; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=D.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def cam(loc,to,lens):
    c=D.cameras.new('c'); c.lens=lens; o=D.objects.new('c',c); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.camera=o; return c
# backdrop: brand blue to the camera whatever the light; objects still cast a soft shadow on the floor
w=D.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; lp=nt.nodes.new('ShaderNodeLightPath'); mx=nt.nodes.new('ShaderNodeMixShader'); b2=nt.nodes.new('ShaderNodeBackground')
bg.inputs[0].default_value=(.30,.36,.62,1); bg.inputs[1].default_value=.55; b2.inputs[0].default_value=BLUE; b2.inputs[1].default_value=1
nt.links.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); nt.links.new(bg.outputs[0],mx.inputs[1]); nt.links.new(b2.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes['World Output'].inputs[0])
S.render.film_transparent=True
def catcher(z): bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,z)); C.object.is_shadow_catcher=True
def nodes(m): return m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']
def wood(n,c1,c2,scale=1.0):
    m=mat(n,(1,1,1),.55); N,Lk,B=nodes(m); tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9*scale,9*scale,.8*scale); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.2; nz.inputs['Detail'].default_value=6
    cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(*c1,1); cr.color_ramp.elements[1].color=(*c2,1); cr.color_ramp.elements[0].position=.35; cr.color_ramp.elements[1].position=.68
    Lk.new(tc.outputs['Object'],mp.inputs[0]); Lk.new(mp.outputs[0],nz.inputs['Vector']); Lk.new(nz.outputs['Fac'] if 'Fac' in nz.outputs else nz.outputs[0],cr.inputs[0]); Lk.new(cr.outputs[0],B.inputs['Base Color'])
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.15; Lk.new(nz.outputs[0],bp.inputs['Height']); Lk.new(bp.outputs[0],B.inputs['Normal']); return m

if which=='nature':
    # a tree whose leaves grow along the ridges of a fingerprint
    bark=wood('bark',(.10,.055,.03),(.26,.16,.09),1.6)
    leafm=mat('leaf',(.10,.30,.06),.42,**{'Subsurface Weight':.15,'Subsurface Radius':(.1,.2,.05),'Subsurface Scale':.05}); N,Lk,B=nodes(leafm); oi=N.new('ShaderNodeObjectInfo'); at=N.new('ShaderNodeAttribute'); at.attribute_name='tone'; cr=N.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color=(.012,.075,.022,1); cr.color_ramp.elements[1].color=(.20,.42,.07,1); Lk.new(at.outputs['Fac'],cr.inputs[0]); Lk.new(cr.outputs[0],B.inputs['Base Color'])
    cz,R=3.35,1.75
    tips=[]
    def branch(p,d,r,l,dep):
        pts=[p.copy()]; rad=[r]; n=6
        for i in range(n):
            d=(d+Vector((random.uniform(-.13,.13),random.uniform(-.1,.1),random.uniform(-.02,.10)))).normalized(); p=p+d*l/n; pts.append(p.copy()); rad.append(r*(1-.38*(i+1)/n))
        tube([tuple(q) for q in pts],rad,bark,4)
        if dep==0: return
        k=3 if dep>2 else 2
        for i in range(k):
            a=random.uniform(0,6.28); s=.62 if dep>2 else .7; e=(d+Vector((math.cos(a)*s*.9+(i-(k-1)/2)*.42,math.sin(a)*s*.7,.16))).normalized(); branch(p,e,r*.60,l*.74,dep-1)
    trunk=[Vector((0,0,-.05)),Vector((.03,0,.35)),Vector((-.02,0,.8)),Vector((.02,0,1.25))]; tube([tuple(p) for p in trunk],[.235,.16,.135,.125],bark,6)
    for a in range(6): t=a*1.05+.3; tube([(0,0,.16),(.17*math.cos(t),.17*math.sin(t),.05),(.42*math.cos(t),.42*math.sin(t),-.03)],[.10,.075,.02],bark,4)
    for i in range(5): branch(Vector((0,0,1.2)),Vector(((i-2)*.27,random.uniform(-.2,.2),1)).normalized(),.082,.86,3)
    # fingerprint: ridge phase over the dome (x across, y up), a whorl that leans, opening into arches at the bottom
    def phase(x,y):
        yy=y+.08; r=math.hypot(x*1.22+.06*math.sin(yy*4),yy*.84); th=math.atan2(yy,x); w=0
        return r*32+th*1.0+1.1*math.sin(x*3.2+yy*2.4)+.6*math.sin(yy*6)
    V=[];F=[];T=[]
    def leaf(p,nr,up,s,t):
        nr=nr.normalized(); u=(up-nr*up.dot(nr)).normalized(); v=nr.cross(u); b=len(V)
        for a,c,h in((0,0,0),(.5,.30,.04),(.5,-.30,.04),(1.05,0,-.08)): V.append(tuple(p+u*(a*s)+v*(c*s)+nr*(h*s)))
        F.extend([(b,b+1,b+3),(b,b+3,b+2)]); T.extend([t]*4)
    n=0
    while n<6800:
        x,y=random.uniform(-1,1),random.uniform(-1,1); rr=x*x+y*y
        if rr>1: continue
        s=math.sin(phase(x,y)); 
        if s<.34: continue
        z=math.sqrt(1-rr); edge=1-.05*random.random()
        p=Vector((x*R*edge,-z*R*.62*edge,cz+y*R*.98*edge)); nr=Vector((x,-z*1.4,y)); 
        d=Vector((random.gauss(0,.45),random.gauss(0,.25),random.gauss(.1,.5))); leaf(p,nr+Vector((random.gauss(0,.2),random.gauss(0,.1),random.gauss(.1,.2))),d+Vector((0,0,.2)),random.uniform(.085,.12),min(1,max(0,.45+.25*s+random.gauss(0,.18)))); n+=1
    me=D.meshes.new('l'); me.from_pydata(V,[],F); a=me.attributes.new('tone','FLOAT','POINT'); a.data.foreach_set('value',T); obj('leaves',me,leafm)
    # moss mound
    moss=mat('moss',(.07,.18,.04),.9); N,Lk,B=nodes(moss); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=30; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.9; Lk.new(nz.outputs[0],bp.inputs['Height']); Lk.new(bp.outputs[0],B.inputs['Normal'])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=1,location=(0,0,-.16)); o=C.object; o.scale=(1.25,1.0,.17); bpy.ops.object.shade_smooth(); o.data.materials.append(moss)
    catcher(-.2); cam((0,-14,3.0),(0,0,2.42),74)
    area((-5,-6,9),(0,0,3),5,1250,(1,.96,.86)); area((6,-5,5),(0,0,2.5),4,420,(.85,.9,1)); area((0,6,8),(0,0,3),4,700,(.8,.88,1))
elif which=='tradition':
    # the tower of a Bon Odori festival: timber, red and white cloth, a drum on top, strings of lit lanterns
    tim=wood('tim',(.30,.15,.06),(.62,.38,.19),1.2); red=mat('red',(.62,.03,.025),.75); wht=mat('wht',(.85,.83,.78),.8); dark=mat('dk',(.03,.025,.02),.5); skin=mat('skin',(.86,.78,.62),.6); drum=mat('drum',(.35,.05,.025),.3,**{'Coat Weight':.6}); brass=mat('br',(.75,.52,.2),.3,1); rope=mat('rope',(.05,.045,.04),.8)
    RING=[]
    def lantern(p,s=1,redd=False):
        for q in range(1,8): t=q/8; a=(t-.5)*math.pi*.86; RING.append([p[0],p[2]+.20*s*math.sin(a)/math.sin(math.pi*.43),-p[1],.1715*s*math.cos(a)])
        m=D.materials.get('lr' if redd else 'lw')
        if not m:
            m=mat('lr' if redd else 'lw',(.75,.10,.05) if redd else (.95,.72,.42),.6); N,Lk,B=nodes(m); B.inputs['Emission Color'].default_value=(1,.13,.03,1) if redd else (1,.50,.15,1); B.inputs['Emission Strength'].default_value=.95 if redd else 1.05
        prof=[]; nn=20
        for i in range(nn+1): t=i/nn; a=(t-.5)*math.pi*.86; prof.append((.17*math.cos(a),.20*math.sin(a)/math.sin(math.pi*.43)))
        V=[];F=[];k=36
        for r,z in prof:
            for j in range(k): V.append((r*s*math.cos(6.2832*j/k),r*s*math.sin(6.2832*j/k),z*s))
        for i in range(nn):
            for j in range(k): F.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
        me=D.meshes.new('ln'); me.from_pydata(V,[],F); [setattr(q,'use_smooth',True) for q in me.polygons]; o=obj('ln',me,m,p); cyl(.085*s,.035*s,(p[0],p[1],p[2]+.205*s),dark,24); cyl(.085*s,.035*s,(p[0],p[1],p[2]-.205*s),dark,24)
    H1,H2,W1=1.35,2.95,1.0
    for x in(-1,1):
        for y in(-1,1): box(.11,.11,3.05,(x*W1*.86,y*W1*.86,1.5),tim,.012)
    for z in(.18,H1-.08): 
        for q in(-1,1): box(1.95,.08,.10,(0,q*W1*.86,z),tim,.01); box(.08,1.95,.10,(q*W1*.86,0,z),tim,.01)
    for q in(-1,1):
        for a in(-1,1): L=math.hypot(1.72,1.05); box(L,.05,.07,(0,q*W1*.86,.72),tim,.008,(0,a*math.atan2(1.05,1.72),0)); box(.05,L,.07,(q*W1*.86,0,.72),tim,.008,(a*math.atan2(1.05,1.72),0,0))
    box(2.3,2.3,.09,(0,0,H1+.02),tim,.012)
    # cloth round the platform: vertical red and white stripes with soft folds
    for side in range(4):
        n=14; V=[];F=[];mi=[]; sub=10; half=1.13
        for i in range(n*sub+1):
            u=i/(n*sub)*2-1; fold=.018*math.cos(i/sub*math.pi*2)
            for z in(H1+.50,H1+.28,H1-.02): V.append((u*half,-half-fold*(1.4 if z<H1+.1 else .6),z-.03*abs(math.sin(i/(sub*2)*math.pi))*(z<H1+.1)))
        for i in range(n*sub):
            for j in range(2): F.append((i*3+j,i*3+3+j,i*3+4+j,i*3+1+j)); mi.append((i//sub)%2)
        me=D.meshes.new('cl'); me.from_pydata(V,[],F); me.materials.append(red); me.materials.append(wht); me.polygons.foreach_set('material_index',mi); [setattr(q,'use_smooth',True) for q in me.polygons]; o=D.objects.new('cl',me); S.collection.objects.link(o); o.rotation_euler=(0,0,side*math.pi/2)
        r=box(2.3,.05,.05,(0,-1.13,H1+.53),tim,.01); r.location=(1.13*math.sin(side*math.pi/2),-1.13*math.cos(side*math.pi/2),H1+.53); r.rotation_euler=(0,0,side*math.pi/2)
    # roof
    V=[(-1.35,-1.35,H2),(1.35,-1.35,H2),(1.35,1.35,H2),(-1.35,1.35,H2),(0,0,H2+.78)]; me=D.meshes.new('rf'); me.from_pydata(V,[],[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(3,2,1,0)]); o=obj('rf',me,mat('tile',(.05,.055,.075),.45)); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.05
    for k in range(1,9):
        t=k/9
        for s_ in range(4): 
            h=1.35*(1-t); a=s_*math.pi/2; p=Vector((0,-h-.012,H2+.78*t+.02)); r=box(2*h,.03,.03,p,D.materials['tile'],.006); r.location=Matrix.Rotation(a,3,'Z')@p; r.rotation_euler=(0,0,a)
    for q in(-1,1): box(2.72,.07,.12,(0,q*1.33,H2-.02),tim,.01); box(.07,2.72,.12,(q*1.33,0,H2-.02),tim,.01)
    # taiko on its stand
    n=10; V=[];F=[];k=32
    for i in range(n+1):
        t=i/n*2-1; r=.40*(1+.17*(1-t*t))
        for j in range(k): V.append((r*math.cos(6.2832*j/k),t*.42,r*math.sin(6.2832*j/k)))
    for i in range(n):
        for j in range(k): F.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    me=D.meshes.new('tk'); me.from_pydata(V,[],F); [setattr(q,'use_smooth',True) for q in me.polygons]; obj('tk',me,drum,(0,-.25,H1+.83))
    for q in(-1,1): cyl(.405,.02,(0,-.25+q*.425,H1+.83),skin,64,(math.pi/2,0,0)); 
    for j in range(30): a=6.2832*j/30; bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=.017,location=(.413*math.cos(a),-.25-.385,H1+.83+.413*math.sin(a))); C.object.data.materials.append(brass)
    for q in(-1,1): box(.07,.7,.5,(q*.33,-.25,H1+.3),tim,.01)
    # lantern strings
    for a in range(8):
        th=a*math.pi/4+.22+math.pi/8+.12; p0=Vector((1.3*math.cos(th),1.3*math.sin(th),H2+.02)); p1=Vector((4.6*math.cos(th),4.6*math.sin(th),2.15)); pts=[]
        for i in range(21): t=i/20; p=p0.lerp(p1,t); p.z-=.62*4*t*(1-t)*.6; pts.append(tuple(p))
        tube(pts,.010,rope,2)
        for i in(4,9,14,19): p=Vector(pts[i]); lantern((p.x,p.y,p.z-.30),1.12,(i//4+a)%3==0)
    for x in(-.9,-.3,.3,.9): lantern((x,-1.36,H2-.34),.85)
    for y in(-.9,-.3,.3,.9): lantern((1.36,y,H2-.34),.85); lantern((-1.36,y,H2-.34),.85)
    catcher(0); cam((3.1,-9.6,2.75),(0,0,1.86),62)
    area((-5,-6,7),(0,0,1.5),4,420,(.8,.86,1)); area((5,-3,6),(0,0,1.5),3,230,(1,.9,.8)); area((0,6,6),(0,0,2),4,420,(.6,.7,1))
else:
    # face milling: a six-insert face mill taking the second pass over an aluminium block
    def alu(n,rough,kind):
        m=mat(n,(.86,.87,.89),rough,1); N,Lk,B=nodes(m); tc=N.new('ShaderNodeTexCoord'); bp=N.new('ShaderNodeBump')
        if kind=='mill': # arcs left by the inserts, one per feed step, along each pass
            sx=N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Object'],sx.inputs[0]); f=N.new('ShaderNodeMath')
            def M(op,a,b=None):
                q=N.new('ShaderNodeMath'); q.operation=op
                for i,v in enumerate((a,b)):
                    if v is None: continue
                    if isinstance(v,(int,float)): q.inputs[i].default_value=v
                    else: Lk.new(v,q.inputs[i])
                return q.outputs[0]
            x,y=sx.outputs[0],sx.outputs[1]
            # distance along the feed (y) minus the arc of the cutter: s = y + sqrt(R^2 - (x-xc)^2)
            xc=M('MULTIPLY',M('ADD',M('FLOOR',M('DIVIDE',M('ADD',x,2.0),1.5)),.5),1.5); dx=M('SUBTRACT',M('ADD',x,2.0),xc); arc=M('SQRT',M('MAXIMUM',M('SUBTRACT',.95**2,M('MULTIPLY',dx,dx)),.0001)); s=M('SUBTRACT',y,arc); wv=M('PINGPONG',M('MULTIPLY',s,17.0),.5)
            bp.inputs['Strength'].default_value=.7; bp.inputs['Distance'].default_value=.03; Lk.new(wv,bp.inputs['Height']); rr=M('ADD',M('MULTIPLY',wv,.18),rough-.05); Lk.new(rr,B.inputs['Roughness'])
        else:
            nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=9 if kind=='raw' else 3; nz.inputs['Detail'].default_value=8; mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,14,14) if kind=='saw' else (1,1,1); Lk.new(tc.outputs['Object'],mp.inputs[0]); Lk.new(mp.outputs[0],nz.inputs['Vector']); bp.inputs['Strength'].default_value=.22; bp.inputs['Distance'].default_value=.03; Lk.new(nz.outputs[0],bp.inputs['Height'])
        Lk.new(bp.outputs[0],B.inputs['Normal']); return m
    side=alu('side',.38,'saw'); raw=alu('raw',.52,'raw'); mill=alu('mill',.24,'mill'); steel=mat('steel',(.20,.21,.23),.28,1); gold=mat('ins',(.95,.70,.25),.25,1); shank=mat('sh',(.62,.63,.66),.2,1); scr=mat('scr',(.05,.05,.055),.35,1)
    X,Y,Z,st=2.2,1.7,.95,.16
    box(2*X,2*Y,2*Z-st,(0,0,Z-st/2),side,.035)
    # the milled face, then the metal still standing: everything right of the second pass and in front of the cutter
    me=D.meshes.new('m'); z=2*Z-st+.0015; me.from_pydata([(-X+.03,-Y+.03,z),(X-.03,-Y+.03,z),(X-.03,Y-.03,z),(-X+.03,Y-.03,z)],[],[(0,1,2,3)]); obj('m',me,mill)
    xe=1.0; cx,cy,R=.25,-.15,.95   # cutter centre and radius
    pts=[(X,-Y),(X,Y),(xe+.18,Y)]; e=cx+R-.0; pts=[(X,-Y),(X,Y),(e,Y)]
    pts+= [(e,cy)]; n=40
    for i in range(1,n+1): a=-i/n*math.pi*.98; q=(cx+R*math.cos(a),cy+R*math.sin(a)); 
    arc=[(cx+R*math.cos(-i/40*math.pi),cy+R*math.sin(-i/40*math.pi)) for i in range(41)]; left=cx-R
    poly=[(X,-Y),(X,Y),(e,Y),(e,cy)]+arc[1:-1]+[(max(left,-X),cy),(max(left,-X),-Y)]
    import bmesh; bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,y,2*Z-st)) for x,y in poly]); r=bmesh.ops.extrude_face_region(bm,geom=[f]); [setattr(v.co,'z',2*Z) for v in r['geom'] if isinstance(v,bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=D.meshes.new('st'); bm.to_mesh(me); o=obj('st',me,raw); b=o.modifiers.new('b','BEVEL'); b.width=.012; b.segments=2; b.limit_method='ANGLE'
    zc=2*Z-st; T=zc+.10
    cyl(R*.93,.34,(cx,cy,T+.22),steel,96,bev=.03,r2=R*.80); cyl(R*.62,.30,(cx,cy,T+.52),steel,96,bev=.03,r2=R*.55); cyl(.36,1.5,(cx,cy,T+1.4),shank,96,bev=.02); cyl(.62,1.2,(cx,cy,T+2.7),shank,96,bev=.04)
    for i in range(6):
        a=i*math.pi/3+.35; d=Vector((math.cos(a),math.sin(a),0)); tn=Vector((-d.y,d.x,0)); p=Vector((cx,cy,0))+d*(R*.86)
        k=box(.24,.30,.30,(p.x-tn.x*.13,p.y-tn.y*.13,T+.20),scr,.02,(0,0,a)); ins=box(.23,.075,.25,(p.x+d.x*.03,p.y+d.y*.03,zc+.125),gold,.022,(0,.0,a)); s=cyl(.045,.03,(p.x+d.x*.03+tn.x*.05,p.y+d.y*.03+tn.y*.05,zc+.13),scr,24,(math.pi/2,0,a))
    # chips: thin curls thrown out of the cut
    ch=mat('chip',(.9,.91,.93),.18,1)
    for i in range(46):
        a=random.uniform(-2.5,.5); r=random.uniform(1.0,2.0); fly=random.random()<.55; p=Vector((cx+math.cos(a)*r*1.05,cy+math.sin(a)*r,2*Z+(random.uniform(.05,1.0) if fly else .03)))
        if not fly: p.x=max(-X+.1,min(X-.1,p.x)); p.y=max(-Y+.1,min(Y-.1,p.y)); p.z=2*Z+.03 if (p.x>cx-R and p.y<cy) or p.x>cx+R else zc+.03
        t=random.uniform(2.5,5.5); rr=random.uniform(.03,.06); w_=random.uniform(.03,.055); V=[];F=[]; m_=14; Ro=Matrix.Rotation(random.uniform(0,6.28),3,'Z')@Matrix.Rotation(random.uniform(0,3),3,'X')
        for j in range(m_+1): b=j/m_*t; q=rr*(1+.25*b/t*3); V+= [tuple(Ro@Vector((q*math.cos(b),q*math.sin(b),0))+p),tuple(Ro@Vector((q*math.cos(b),q*math.sin(b),w_))+p)]
        for j in range(m_): F.append((j*2,j*2+1,j*2+3,j*2+2))
        me=D.meshes.new('ch'); me.from_pydata(V,[],F); [setattr(q,'use_smooth',True) for q in me.polygons]; o=obj('ch',me,ch); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.006
    catcher(0); cam((-6.9,-8.1,6.1),(.05,-.05,1.62),58)
    area((3.5,6.5,5.5),(0,0,1.6),3.4,330,(1,.98,.95)); area((-7,1,5),(0,0,1.2),2.2,130,(.85,.92,1)); area((1,-8,2.2),(0,0,1.0),1.2,60,(1,1,1),3.5); area((-5.5,-5.5,8),(0,0,1.5),1.6,75,(1,1,1))

import json,numpy as np
dg=C.evaluated_depsgraph_get(); G={}
for o in list(S.objects):
    if o.type not in('MESH','CURVE') or getattr(o,'is_shadow_catcher',False): continue
    e=o.evaluated_get(dg); me=e.to_mesh(); 
    if me is None: continue
    me.calc_loop_triangles(); M_=np.array(o.matrix_world); v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3)@M_[:3,:3].T+M_[:3,3]
    t=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3); mi=np.empty(len(t),int); me.loop_triangles.foreach_get('material_index',mi)
    for k in np.unique(mi):
        n=me.materials[k].name if len(me.materials) else 'x'; f=t[mi==k]; u,inv=np.unique(f,return_inverse=True); f=inv.reshape(-1,3); p=v[u]; g=G.setdefault(n,[[],[],0]); g[0].append(np.c_[p[:,0],p[:,2],-p[:,1]]); g[1].append(f+g[2]); g[2]+=len(p)
OUT={k:dict(p=np.round(np.vstack(g[0]),4).reshape(-1).tolist(),i=np.vstack(g[1]).reshape(-1).tolist()) for k,g in G.items()}
if which=='tradition': OUT['rings']=RING
json.dump(OUT,open(out,'w')); print({k:(g[2],sum(map(len,g[1]))) for k,g in G.items()})
