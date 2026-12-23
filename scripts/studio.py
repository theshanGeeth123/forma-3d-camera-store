# Cycles product studio for the uncompressed source models
import bpy,math,os
from mathutils import Vector,Matrix
from pathlib import Path
root=Path.cwd()
models=os.getenv("ITEMS","x1:50").split()
out=Path(os.getenv("OUT",".local/renders")).resolve()
out.mkdir(exist_ok=True,parents=True)
for item in models:
 ident=item.split(':')[0]
 fn=out/(ident+'.webp')
 if os.getenv('SKIP') and fn.exists():continue
 bpy.ops.wm.read_factory_settings(use_empty=True)
 s=bpy.context.scene;s.render.engine='CYCLES';s.render.film_transparent=True
 s.render.image_settings.file_format='WEBP';s.render.image_settings.color_mode='RGBA';s.render.image_settings.quality=int(os.getenv('Q','93'))
 s.render.resolution_percentage=100;s.render.resolution_x=int(os.getenv('W','736'));s.render.resolution_y=int(os.getenv('H','550'))
 s.cycles.samples=int(os.getenv('N',10));s.cycles.max_bounces=3;s.cycles.diffuse_bounces=1;s.cycles.glossy_bounces=2;s.cycles.use_denoising=False
 s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.026;s.cycles.sample_clamp_indirect=3.5
 s.world=bpy.data.worlds.new('studio');s.world.use_nodes=True
 bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.942,.96,1,1);bg.inputs[1].default_value=.4
 s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.3
 for slug in item.split(':'):
  path=next(root/q/(slug+'.glb') for q in ['.local/models'] if (root/q/(slug+'.glb')).exists())
  bpy.ops.import_scene.gltf(filepath=str(path))
 black=ident in ('n2','d7','d5','c12','c6','p90','air','twin') or os.getenv('BLACK')
 for mat in bpy.data.materials:
  if not mat.use_nodes:continue
  nodes=mat.node_tree.nodes;links=mat.node_tree.links
  bs=nodes.get('Principled BSDF')
  if not bs:continue
  if mat.name in ('Leather','Finish','Knurl','Rubber') or mat.name.startswith('Finish'):
   tex=nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=1.14 if mat.name=='Leather' else 6
   tex.inputs['Detail'].default_value=3.7;tex.inputs['Roughness'].default_value=.72
   tc=nodes.new('ShaderNodeTexCoord');links.new(tc.outputs['Object'],tex.inputs['Vector'])
   b=nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.77 if mat.name=='Leather' else .27;b.inputs['Distance'].default_value=.44 if mat.name=='Leather' else .051
   links.new(tex.outputs['Fac'],b.inputs['Height']);links.new(b.outputs['Normal'],bs.inputs['Normal'])
  if mat.name=='Finish':
   bs.inputs['Base Color'].default_value=(.016,.016,.018,1) if black else (.37,.365,.354,1)
   bs.inputs['Roughness'].default_value=.34 if black else .38
  if mat.name=='Contrast' and black:bs.inputs['Base Color'].default_value=(.87,.86,.83,1)
  if mat.name=='Leather':bs.inputs['Base Color'].default_value=(.0061,.0062,.0065,1);bs.inputs['Roughness'].default_value=.56
 bpy.ops.object.camera_add();cam=bpy.context.object;s.camera=cam
 cam.data.lens=float(os.getenv('L','68'));cam.data.sensor_width=36;cam.data.clip_end=30000
 theta=float(os.getenv('A','.55'));tilt=float(os.getenv('P','.246'))
 if ident in ('trek','column','glide','float','beam','halo','panel','round','speed','mic'):tilt=.13
 if ident in ('35','50','85','macro','wide','zoom','tele','sport'):theta=-.83;tilt=.40
 if out.name in ('alternate','still') and theta==-.83:theta=2.34;tilt=.27
 pix=[];loose=[]
 for obj in s.objects:
  if obj.type!='MESH':continue
  M=obj.matrix_world
  pix.extend(M@v.co for v in obj.data.vertices)
 lo=Vector([min(v[j] for v in pix) for j in range(3)]);hi=Vector([max(v[j] for v in pix) for j in range(3)]);target=(lo+hi)*.5
 vec=Vector((-math.sin(theta)*math.cos(tilt),-math.cos(theta)*math.cos(tilt),math.sin(tilt)))
 rot=(-vec).to_track_quat('-Z','Y')
 margin=float(os.getenv('FILL','.894'));ratio=s.render.resolution_x/s.render.resolution_y
 verts=[rot.inverted()@(p-target) for p in pix];f=2*cam.data.lens/36
 off=Vector((0,0,0))
 for _ in range(7):
  D=max(max(abs(p.x-off.x),abs(p.y-off.y)*ratio)*f/margin+p.z for p in verts)
  for j in range(2):
   ext=[(p[j]-off[j])*D/(D-p.z) for p in verts];off[j]+=(min(ext)+max(ext))*.5
 cam.location=target+vec*D+rot@off;cam.rotation_euler=rot.to_euler()
 size=max(hi-lo)/150
 def light(pos,watts,w,h,color):
  l=bpy.data.lights.new('softbox','AREA');o=bpy.data.objects.new('softbox',l);s.collection.objects.link(o);l.energy=watts*size**2;l.shape='RECTANGLE';l.size=w*size;l.size_y=h*size;l.color=color
  o.location=target+Vector(pos)*size;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
 light((-138,-144,212),710000,166,119,(1,.975,.945))
 light((128,-197,97),297000,46,163,(.89,.935,1))
 light((68,90,162),935000,180,105,(1,1,.98))
 light((-175,122,66),461000,41,130,(.912,.955,1))
 light((88,-160,-78),49500,100,29,(.86,.903,1))
 light((3,-245,14),63000,22,98,(1,1,1))
 s.render.filepath=str(fn);bpy.ops.render.render(write_still=True)
 print('PRODUCT',ident,tuple(round(a,1) for a in hi-lo))
