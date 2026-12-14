# Aficionado sentado de pocos polígonos para la grada (instanciado miles de veces en el juego).
# Máscara por vértice: 0 piel, 1 camiseta, 2 pantalón, 3 pelo. Exporta posiciones, normales y máscara a JSON.
import bpy, bmesh, sys, json, math
from mathutils import Vector, Matrix
OUT = sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = []
def add(prim, mask, loc, scale, rot=(0,0,0), **kw):
    getattr(bpy.ops.mesh, 'primitive_' + prim + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o['mask'] = mask; parts.append(o); return o
# Versión ligera (40 triángulos): se dibujan unas 20.000 personas.
t = add('cylinder', 1, (0, 0.0, 0.42), (0.2, 0.13, 0.27), vertices=6)                               # tronco
bm = bmesh.new(); bm.from_mesh(t.data)
for v in bm.verts:
    k = (v.co.z - 0.15) / 0.54
    v.co.x *= 0.8 + 0.32 * k; v.co.y *= 0.92 + 0.1 * k
bm.faces.ensure_lookup_table()
bot = [f for f in bm.faces if all(v.co.z < 0.16 for v in f.verts)]
bmesh.ops.delete(bm, geom=bot, context='FACES')
bm.to_mesh(t.data); bm.free()
for sx in (1, -1):
    a = add('cylinder', 1, (sx * 0.25, 0.06, 0.45), (0.05, 0.05, 0.2), rot=(0.55, sx * 0.1, 0), vertices=4)   # brazo hacia el regazo
    bm = bmesh.new(); bm.from_mesh(a.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == 4 and abs(f.normal.z) > 0.8 or len(f.verts) > 4], context='FACES'); bm.to_mesh(a.data); bm.free()
add('uv_sphere', 0, (0, 0.02, 0.84), (0.1, 0.11, 0.13), rot=(0, 0, math.pi / 4), segments=4, ring_count=3)   # cabeza (pelo en el sombreador)
# juntar todo con la máscara como atributo de vértice
verts, norms, mask = [], [], []
dg = bpy.context.evaluated_depsgraph_get()
for o in parts:
    me = o.data; me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None
    m = o['mask']
    if m == 3:  # sólo la mitad de arriba/atrás del casquete
        pass
    for tri in me.loop_triangles:
        cs = [me.vertices[i].co for i in tri.vertices]
        n = tri.normal
        for c in cs:
            # al juego: x igual, y arriba (z de Blender), z hacia atrás (-y de Blender): mira hacia -z
            verts += [round(c.x, 4), round(c.z + 0.04, 4), round(-c.y, 4)]
            norms += [round(n.x, 3), round(n.z, 3), round(-n.y, 3)]
            mask.append(m)
json.dump({'p': verts, 'n': norms, 'm': mask}, open(OUT, 'w'), separators=(',', ':'))
print('OK tris', len(mask) // 3)
