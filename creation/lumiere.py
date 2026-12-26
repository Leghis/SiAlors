"""SiAlors · étude de verre et de métal. Blender 5.x / Cycles."""
import bpy, math, os, sys
from mathutils import Vector as V
from math import sin,cos,pi
opt=sys.argv[sys.argv.index('--')+1:]
size=int(opt[0]); samples=int(opt[1]); style=int(opt[2]); frame=int(opt[3]); count=int(opt[4]); target=opt[5]
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.engine='CYCLES'
pref=bpy.context.preferences.addons['cycles'].preferences
if os.environ.get('GPU','0')=='1':
 pref.compute_device_type='METAL';pref.refresh_devices()
 for d in pref.devices:d.use=d.type=='METAL'
 s.cycles.device='GPU'
s.render.resolution_x=size;s.render.resolution_y=size;s.render.resolution_percentage=100
s.cycles.samples=samples;s.cycles.use_denoising=True;s.cycles.max_bounces=5;s.cycles.transmission_bounces=5;s.cycles.glossy_bounces=5
s.render.film_transparent=True
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=bpy.data.worlds.new('Nocturne');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.009,.032,.022,1);bg.inputs[1].default_value=.35
def mat(name,col,ref,rough,trans=0,coat=.25):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes['Principled BSDF']
 for a,v in [('Base Color',(*col,1)),('Metallic',ref),('Roughness',rough),('Transmission Weight',trans),('Coat Weight',coat),('Coat Roughness',.082),('IOR',1.485)]:n.inputs[a].default_value=v
 return m
jade=mat('Béryl',(.012,.24,.148),.44,.17,.48)
ice=mat('Prisme',(.12,.56,.43),.65,.22,.23)
silver=mat('Argent',(.44,.62,.55),.86,.19,.03)
deep=mat('Sapin',(.012,.13,.084),.61,.21,.18)
fire=mat('Mandarine',(1,.084,.002),.16,.33,.04,.04)
n=fire.node_tree.nodes['Principled BSDF'];n.inputs['Emission Color'].default_value=(.62,.034,.002,1);n.inputs['Emission Strength'].default_value=.23
def obj(name,verts,faces,mats):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 o=bpy.data.objects.new(name,mesh);s.collection.objects.link(o)
 for m in mats:o.data.materials.append(m)
 return o
def roundEdges(o,n=.015):
 b=o.modifiers.new('Polissage','BEVEL');b.width=n;b.segments=4;b.limit_method='ANGLE';b.angle_limit=.46;b.harden_normals=True
 no=o.modifiers.new('Normales','WEIGHTED_NORMAL');no.keep_sharp=True
 for p in o.data.polygons:p.use_smooth=True
def softbox(loc,w,h,col,power,at=(0,0,0)):
 dat=bpy.data.lights.new('Softbox','AREA');dat.shape='RECTANGLE';dat.size=w;dat.size_y=h;dat.energy=power*.52;dat.color=col
 ob=bpy.data.objects.new('Softbox',dat);s.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(V(at)-V(loc)).to_track_quat('-Z','Y').to_euler()
def sphere(pos,rad,mat):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=rad,location=pos);o=bpy.context.object
 for p in o.data.polygons:p.use_smooth=True
 o.data.materials.append(mat);return o
def camera():
 d=bpy.data.cameras.new('Optique');o=bpy.data.objects.new('Optique',d);s.collection.objects.link(o);s.camera=o;o.location=(0,0,13);d.type='ORTHO';d.ortho_scale=7.6
def path(t):
 i=max(0,min(len(points)-4,int(t)));u=t-i
 a,b,c,d=points[i:i+4]
 return (a*(1-u)**3+b*(3*u**3-6*u**2+4)+c*(-3*u**3+3*u**2+3*u+1)+d*u**3)/6
def strip(points,n,k,tm,mode):
 vs=[];fs=[];N=144;z=(k/(n-1)-.5);w=1.9/n
 for j in range(N+1):
  t=j/N*(len(points)-3);p=path(t)
  tangent=(path(t+.0001)-path(t-.0001)).normalized()
  T=tangent.cross(V((0,0,1))).normalized()
  B=T.cross(tangent).normalized()
  a=.9*sin(t*1.32+.3)+.55+.26*sin(tm+t*1.4)
  if mode==1:a=.86*sin(t*.88-.7)+.7+.46*cos(tm-.4*t)
  if mode==2:a=1.23*sin(t*.94+.22)-.15+.43*cos(tm+.55*t-.38)
  if mode==3:a=.63*sin(t*1.36-.2)+.13+.38*cos(tm+.62*t)
  if mode==4:a=.67*sin(t*1.26-.7)-.93+.27*cos(tm+.62*t)
  u=cos(a)*T+sin(a)*B;v=cos(a)*B-sin(a)*T
  center=p+1.9*z*u
  for f,g in [(-1,-1),(-1,1),(1,1),(1,-1)]:
   vs.append(tuple(center+u*(f*.38*w)+v*(g*.265)))
  if j>0:
   for i in range(4):
    x=(j-1)*4;fs.append([x+i,x+(i+1)%4,x+4+(i+1)%4,x+4+i])
 fs+=[[0,3,2,1],[4*N+i for i in range(4)]]
 o=obj('Lame %02d'%k,vs,fs,[jade,ice,deep,silver])
 for i,p in enumerate(o.data.polygons):p.material_index=0 if i%2==0 else (1 if k%5 else 3)
 roundEdges(o,.018)

camera()
tm=frame/120*2*pi
softbox((-4,4,4),1.3,9,(.82,1,.94),330)
softbox((-2,4,-3),6,2,(.48,1,.73),1050)
softbox((3,2,5),4,1.3,(1,.97,.9),480)
softbox((5,-2,-1),1.5,7,(.27,1,.77),650)
softbox((-4,-3,1),3,.75,(.75,1,.93),270)
softbox((2,-5,3),6,.36,(.88,.99,1),410)
softbox((-.2,.7,6),.25,6,(.48,.72,.6),27)
def rendu(style,frame,target):
 global points,tm
 tm=frame/120*2*pi
 points=[V(p) for p in [(6,3,-1),(4.7,2.25,-.9),(1.2,1.6,-.8),(-2.48,2.22,.26),(-2.16,.26,1.15),(.4,-.21,1.4),(2.85,-.79,.65),(.84,-2.33,.2),(-1.85,-2.78,-.45),(-4,-4.3,-1),(-5,-7,-1)]]
 for i in range(21):strip(points,21,i,tm,style)
 sphere((1.13+.68*sin(tm),2.59+.21*cos(tm),1.48),.55,fire)
 s.render.filepath=os.path.abspath('rendus/'+target+'.png')
 bpy.ops.render.render(write_still=True)
 for o in list(bpy.data.objects):
  if o.type=='MESH':
   m=o.data
   bpy.data.objects.remove(o,do_unlink=True)
   bpy.data.meshes.remove(m)
if style<5:
 for i in range(count):rendu(style,frame+i,target+(str(i).zfill(3) if count>1 else ''))
def blade(loc,scale,rot,material,b=.08):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot)
 o=bpy.context.object;o.dimensions=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(material);roundEdges(o,b)
def ring(p,rot,r,t,m):
 bpy.ops.mesh.primitive_torus_add(major_segments=112,minor_segments=40,major_radius=r,minor_radius=t,location=p,rotation=rot)
 o=bpy.context.object;o.data.materials.append(m)
 for face in o.data.polygons:face.use_smooth=True
if style>=5:
 s.render.resolution_y=int(size*.82)
 s.camera.data.ortho_scale=6.75
 if style==5:
  for i in range(10):
   f=i-4.5
   blade((.06*f,.26*f,.15*f),(3.18,2.36,.152),(.94,-.18,-.48+i*.045),[jade,ice,deep,silver][i%4],.06)
  sphere((.94,1.48,1.86),.53,fire)
 if style==6:
  for i in range(16):
   rot=(.35,.38+i*.058,.49)
   ring((.133*(i-7.5),.097*(i-7.5),0),rot,1.32-.016*i,.079,[silver,ice,jade,jade][i%4])
  sphere((1.34,.86,1.17),.67,fire)
 if style==7:
  for i in range(6):
   ring((0,0,0),(-.26+i*.34,.35+i*.24,.61),2.2-i*.194,.105 if i!=2 else .15,[jade,silver,ice][i%3])
  sphere((0,0,0),.69,fire)
 s.render.filepath=os.path.abspath('rendus/'+target+'.png')
 bpy.ops.render.render(write_still=True)
