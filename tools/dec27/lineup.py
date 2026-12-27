import sys; sys.argv=[sys.argv[0]]+sys.argv[1:]
which,rx,ry,spp,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
src=open('/tmp/r3/scene.py').read(); src=src[:src.index("if which=='nature':")].replace("which,res,spp,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]","res=rx")
exec(src)
import numpy as np
S.render.resolution_y=ry; S.cycles.max_bounces=8
b2.inputs[0].default_value=lin('#eceae5'); bg.inputs[0].default_value=(.80,.80,.78,1); bg.inputs[1].default_value=.30
S.render.film_transparent=(which!='macro')
if which in('whole','macro'):
    sys.path.insert(0,'/tmp/bake'); from load import load
    P={k:v for k,v in load().items() if not k.startswith('fig')}
    green=mat('green',(.0032,.021,.012),.42,**{'Coat Weight':1.0,'Coat Roughness':.045,'Specular IOR Level':.25})
    N,Lk,B=nodes(green); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.4; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.02; bp.inputs['Distance'].default_value=.05; Lk.new(nz.outputs[0],bp.inputs['Height']); Lk.new(bp.outputs[0],B.inputs['Coat Normal'])
    alum=mat('al',(.80,.805,.82),.28,1); blk=mat('blk',(.014,.014,.015),.4); plate=mat('pl',(.66,.655,.63),.42)
    cone=mat('cone',(.02,.02,.021),.55); N,Lk,B=nodes(cone); geo=N.new('ShaderNodeNewGeometry'); at=N.new('ShaderNodeAttribute'); at.attribute_name='rk'; cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation='CONSTANT'
    e=cr.color_ramp.elements; e[0].position=0; e[0].color=(.022,.022,.023,1); e[1].position=.36; e[1].color=(.013,.013,.014,1); q=e.new(.80); q.color=(.009,.009,.0095,1); q=e.new(.93); q.color=(.006,.015,.010,1); Lk.new(at.outputs['Fac'],cr.inputs[0]); Lk.new(cr.outputs[0],B.inputs['Base Color'])
    rr=N.new('ShaderNodeValToRGB'); rr.color_ramp.interpolation='CONSTANT'; e=rr.color_ramp.elements; e[0].color=(.38,)*3+(1,); e[1].position=.36; e[1].color=(.68,)*3+(1,); q=e.new(.80); q.color=(.32,)*3+(1,); q=e.new(.93); q.color=(.12,)*3+(1,); Lk.new(at.outputs['Fac'],rr.inputs[0]); Lk.new(rr.outputs[0],B.inputs['Roughness'])
    nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=22; nz.inputs['Detail'].default_value=6; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.03; Lk.new(nz.outputs[0],bp.inputs['Height']); Lk.new(bp.outputs[0],B.inputs['Normal'])
    MM=dict(housing=green,podL=green,podR=green,horn=green,lab12=cone,midL=cone,midR=cone,hornStand=alum,standL=alum,standR=alum,connectors=alum,plate=plate)
    AX=dict(lab12=(0,0,5.0),midL=(9.2,9.17,2.7),midR=(9.2,-9.17,2.7))
    for k,(v,f) in P.items():
        ky=np.round(v*2000).astype(np.int64); u,ix,inv=np.unique(ky,axis=0,return_index=True,return_inverse=True); f=inv.reshape(-1)[f]; v=v[ix]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
        me=D.meshes.new(k); me.from_pydata(np.c_[v[:,0],-v[:,2],v[:,1]].tolist(),[],f.tolist()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=.6)
        if k in AX: y,z,R=AX[k]; a=me.attributes.new('rk','FLOAT','POINT'); a.data.foreach_set('value',np.clip(np.hypot(v[:,1]-y,v[:,2]-z)/R,0,.999))
        obj(k,me,MM.get(k,blk))
    pine=wood('pine',(.50,.27,.11),(.74,.50,.26),.16); N,Lk,B=nodes(pine); [setattr(n.inputs['Scale'],'default_value',(.10,1.6,1.6)) for n in N if n.type=='MAPPING']
    for z in(-7.2,7.2): box(14.5,2.0,1.9,(.9,z,-6.96),pine,.06)
    (bpy.ops.mesh.primitive_plane_add(size=600,location=(0,0,-7.92)),setattr(C.object,'is_shadow_catcher',True)) if which=='whole' else None
    if which=='macro': bpy.ops.mesh.primitive_plane_add(size=400,location=(0,0,-7.92)); C.object.data.materials.append(mat('fl',lin('#e9e7e1'),.8))
    area((12,8,34),(0,0,0),26,7600,(1,.99,.96),18); area((34,-34,16),(0,0,3),10,6400,(.95,.97,1),30); area((26,38,10),(0,0,2),6,3000,(1,1,.98),28); area((-34,-14,22),(0,0,4),20,6500,(.92,.95,1))
    if which=='whole': cam((58,-36,16),(0,0,1.6),70)
    else: cam((27,-20.5,14.5),(4.2,-2.0,5.3),62); S.camera.data.dof.use_dof=True; S.camera.data.dof.focus_distance=27.5; S.camera.data.dof.aperture_fstop=.09
else:
    drum=wood('dr',(.035,.014,.008),(.13,.045,.02),1.0); B=nodes(drum)[2]; B.inputs['Coat Weight'].default_value=.8; B.inputs['Coat Roughness'].default_value=.12
    skin=mat('sk',(.80,.72,.58),.55); st=mat('stud',(.03,.028,.026),.3,1); tim=wood('tm',(.10,.05,.025),(.24,.13,.07),1.1); n=40;k=96;V=[];F=[]
    for i in range(n+1):
        t=i/n*2-1; r=1.0*(1+.17*(1-t*t)); V+=[(t*1.05,r*math.cos(6.2832*j/k),r*math.sin(6.2832*j/k)) for j in range(k)]
    F=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n) for j in range(k)]
    me=D.meshes.new('d'); me.from_pydata(V,[],F); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); obj('d',me,drum)
    for q in(-1,1):
        cyl(1.012,.05,(q*1.06,0,0),skin,128,(0,math.pi/2,0),bev=.02)
        for row in(0,1):
            for j in range(44): a=6.2832*(j+.5*row)/44; bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.03,location=(q*(.95-.085*row),(1.03+.02*row)*math.cos(a),(1.03+.02*row)*math.sin(a))); C.object.data.materials.append(st)
    for q in(-1,1): box(1.9,.16,.55,(0,q*.72,-1.12),tim,.03,(q*.35,0,0))
    for q in(-1,1): box(.18,1.9,.16,(q*.62,0,-1.36),tim,.03)
    catcher(-1.45); cam((8.6,-6.0,2.2),(0,0,-.16),78)
    area((4,-2,7),(0,0,0),4,520,(1,.98,.94)); area((6,5,2),(0,0,0),2,150,(.9,.95,1),5); area((-5,-4,4),(0,0,0),4,260,(.9,.94,1))
bpy.ops.render.render(write_still=True)
