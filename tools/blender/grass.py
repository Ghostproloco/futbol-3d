# Césped repetible: un parche de 1x1 m con briznas, repetido 3x3 con la misma semilla; se renderiza el centro en ortográfica.
import bpy, sys, math, random
OUT = sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_x = sc.render.resolution_y = 1024
sc.view_settings.view_transform = 'Standard'
# hojas como mallas reales (más controlables que pelo): triángulos finos inclinados
import bmesh
random.seed(7)
blades = []
N = 24000
for i in range(N):
    x, y = random.random(), random.random()
    h = 0.018 + random.random()*0.022
    w = 0.0022 + random.random()*0.0018
    ang = random.random()*math.tau
    lean = 0.35 + random.random()*0.6
    tone = random.random()
    blades.append((x, y, h, w, ang, lean, tone))
mesh = bpy.data.meshes.new('g'); bm = bmesh.new()
col = bm.loops.layers.color.new('Col')
for ox in (-1, 0, 1):
    for oy in (-1, 0, 1):
        for (x, y, h, w, ang, lean, tone) in blades:
            X, Y = x+ox, y+oy
            if not (-0.08 < X < 1.08 and -0.08 < Y < 1.08): continue
            ca, sa = math.cos(ang), math.sin(ang)
            px, py = -sa*w, ca*w
            tx, ty = X+ca*h*lean, Y+sa*h*lean
            v1 = bm.verts.new((X-px, Y-py, 0)); v2 = bm.verts.new((X+px, Y+py, 0))
            v3 = bm.verts.new((X+ca*h*lean*0.55+px*0.6, Y+sa*h*lean*0.55+py*0.6, h*0.6))
            v4 = bm.verts.new((tx, ty, h*0.85))
            f1 = bm.faces.new((v1, v2, v3)); f2 = bm.faces.new((v1, v3, v4))
            # verde de hierba: algunas más amarillas, otras más oscuras
            g = (0.07+0.09*tone, 0.22+0.17*tone, 0.04+0.04*tone, 1)
            if tone > 0.93: g = (0.42, 0.42, 0.16, 1)
            for f in (f1, f2):
                for l in f.loops: l[col] = g
bm.to_mesh(mesh); bm.free()
ob = bpy.data.objects.new('grass', mesh); sc.collection.objects.link(ob)
m = bpy.data.materials.new('gm'); m.use_nodes = True; nt = m.node_tree
bsdf = nt.nodes['Principled BSDF']; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = 0.6
ob.data.materials.append(m)
# suelo (tierra oscura entre briznas)
bpy.ops.mesh.primitive_plane_add(size=3, location=(0.5, 0.5, -0.0005))
soil = bpy.context.object; sm = bpy.data.materials.new('soil'); sm.use_nodes = True
sb=sm.node_tree.nodes['Principled BSDF']; sb.inputs['Base Color'].default_value = (0.03, 0.07, 0.015, 1); sb.inputs['Roughness'].default_value = 1.0
for k in ('Specular IOR Level','Specular'):
    if k in sb.inputs: sb.inputs[k].default_value = 0.0
soil.data.materials.append(sm)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1.0
co = bpy.data.objects.new('c', cam); co.location = (0.5, 0.5, 1); sc.collection.objects.link(co); sc.camera = co
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.0; sun.angle = 0.3
so = bpy.data.objects.new('s', sun); so.rotation_euler = (0.25, 0.0, 0.0); sc.collection.objects.link(so)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.6, 0.7, 0.8, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8; sc.world = w
sc.render.filepath = OUT; sc.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
print('OK', OUT)
