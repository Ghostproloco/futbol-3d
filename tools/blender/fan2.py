# v101: aficionado de grada con brazos que se mueven (celebrar, aplaudir, levantar los brazos) y piernas para ponerse de pie.
# Máscara por vértice: 0 piel, 1 camiseta, 2 pantalón, 3 pelo, 4 manga (brazo), 5 mano.
# Brazo por vértice: -1 izquierdo, +1 derecho, 0 cuerpo. El juego gira los brazos en el sombreador alrededor del hombro.
# Uso: python3 tools/blender/fan2.py -- salida.json
import bpy, bmesh, sys, json, math
OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = []
def add(prim, mask, loc, scale, rot=(0, 0, 0), arm=0, shape=None, **kw):
    getattr(bpy.ops.mesh, 'primitive_' + prim + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if shape:
        bm = bmesh.new(); bm.from_mesh(o.data); shape(bm); bm.to_mesh(o.data); bm.free()
    o['mask'] = mask; o['arm'] = arm; parts.append(o); return o
def drop_faces(pred):
    def f(bm):
        bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[x for x in bm.faces if pred(x)], context='FACES')
    return f
# Blender: z arriba, -y hacia delante (al campo). Sentado: cadera a 0,42 m, hombros a 0,70 m, cabeza a 0,86 m.
def torso_shape(bm):
    for v in bm.verts:
        k = (v.co.z - 0.40) / 0.32                       # 0 en la cintura, 1 en los hombros
        v.co.x *= 0.78 + 0.34 * k; v.co.y *= 0.9 + 0.12 * k
    bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.8], context='FACES')
add('cylinder', 1, (0, 0, 0.56), (0.19, 0.12, 0.16), vertices=6, shape=torso_shape)                 # tronco
add('cube', 2, (0, -0.02, 0.36), (0.17, 0.12, 0.07), shape=drop_faces(lambda f: f.normal.z > 0.8))  # cadera
add('cube', 2, (0, -0.2, 0.36), (0.16, 0.16, 0.065), shape=drop_faces(lambda f: f.normal.y > 0.8 or f.normal.z < -0.8))   # muslos (se ven de pie)
add('cube', 2, (0, -0.36, 0.17), (0.15, 0.06, 0.17), shape=drop_faces(lambda f: abs(f.normal.z) > 0.8))     # piernas
add('uv_sphere', 0, (0, 0.0, 0.86), (0.1, 0.11, 0.13), rot=(0, 0, math.pi / 4), segments=5, ring_count=3)   # cabeza (pelo en el sombreador)
# brazos: hombro en (±0,22, 0, 0,70); en reposo cuelgan hacia el regazo. Manga (4) y mano (5)
SH = 0.22
for sx in (1, -1):
    arm = sx
    def tube(bm):
        bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4 or abs(f.normal.z) > 0.9], context='FACES')
    # brazo entero como un tubo de 4 caras del hombro (z 0,70) al codo/regazo; la mano al final
    add('cylinder', 4, (sx * SH, -0.07, 0.53), (0.048, 0.048, 0.18), rot=(0.42, 0, 0), arm=arm, vertices=4, shape=tube)
verts, norms, mask, arms = [], [], [], []
for o in parts:
    me = o.data; me.calc_loop_triangles()
    for tri in me.loop_triangles:
        n = tri.normal
        for i in tri.vertices:
            c = me.vertices[i].co
            verts += [round(c.x, 4), round(c.z + 0.04, 4), round(-c.y, 4)]      # al juego: y arriba, mira hacia -z
            norms += [round(n.x, 3), round(n.z, 3), round(-n.y, 3)]
            mask.append(5 if o['mask'] == 4 and c.z < 0.42 else o['mask']); arms.append(o['arm'])
json.dump({'p': verts, 'n': norms, 'm': mask, 'a': arms, 'sh': [SH, 0.70 + 0.04, 0.0]}, open(OUT, 'w'), separators=(',', ':'))
print('OK tris', len(mask) // 3)
