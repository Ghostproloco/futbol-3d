# Eleven Reign 27 · piezas del futbolista modeladas en Blender (bpy) y exportadas a js/bodyparts.js
#
# Uso (Blender 4.2+ o el módulo bpy de pip):
#   blender -b -P tools/blender/jugadores.py            # o:  python tools/blender/jugadores.py
#   ... -- --render carpeta/                             # además saca una foto de las piezas montadas
#
# Cada pieza se modela como una "jaula" de anillos (secciones del cuerpo: pecho con pectorales, muslo con
# cuádriceps, gemelo, bota...), Blender la suaviza con Subdivision Surface y se exporta con normales suaves y
# las MISMAS coordenadas de textura que usa three.js (camiseta: u=0.25 es el pecho; cabeza: u=0.5 es la cara),
# así la camiseta con dorsal y la cara pintada siguen encajando. Los puntos de giro y medidas son los de
# js/models.js: el esqueleto y todas las animaciones no cambian.
# Ejes como en three.js: +x delante del jugador, +y arriba, +z a su izquierda.
import bpy, bmesh, math, sys, os, base64, struct

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TAU = math.tau
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

def smooth(xs, ys, x):
    """Interpolación suave (Catmull-Rom) de una tabla: perfiles anatómicos sin esquinas."""
    if xs[0] > xs[-1]: xs, ys = xs[::-1], ys[::-1]
    if x <= xs[0]: return ys[0]
    if x >= xs[-1]: return ys[-1]
    i = max(j for j in range(len(xs) - 1) if xs[j] <= x)
    t = (x - xs[i]) / (xs[i + 1] - xs[i])
    p0 = ys[max(i - 1, 0)]; p1 = ys[i]; p2 = ys[i + 1]; p3 = ys[min(i + 2, len(ys) - 1)]
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)

def bump(d, w):
    return math.exp(-(d / w) ** 2)

def section(th, W, F, B, n=2.4):
    """Sección tipo superelipse: W media anchura (z), F hacia delante (x+), B hacia atrás (x-).
    th sigue a three.js: x = sin(th), z = cos(th)."""
    s, c = math.sin(th), math.cos(th)
    k = 2.0 / n
    x = (F if s >= 0 else B) * math.copysign(abs(s) ** k, s)
    z = W * math.copysign(abs(c) ** k, c)
    return x, z

def cage(name, rings, seg, top=None, bot=None):
    """Jaula de anillos: rings = [(y, f(th) -> (x, z)), ...] de abajo arriba; top/bot = y del polo que cierra."""
    bm = bmesh.new()
    vs = []
    rings = sorted(rings, key=lambda r: r[0])
    for y, f in rings:
        row = []
        for i in range(seg):
            th = TAU * i / seg
            x, z = f(th)
            row.append(bm.verts.new((x, y, z)))
        vs.append(row)
    for r in range(len(vs) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((vs[r][i], vs[r][j], vs[r + 1][j], vs[r + 1][i]))
    def capf(row, y, up):
        cx = sum(v.co.x for v in row) / seg; cz = sum(v.co.z for v in row) / seg
        p = bm.verts.new((cx, y, cz))
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((row[i], row[j], p) if up else (row[j], row[i], p))
    if top is not None: capf(vs[-1], top, True)
    if bot is not None: capf(vs[0], bot, False)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    return ob

def subdivide(ob, levels=0):
    if not levels: return ob
    m = ob.modifiers.new('subsurf', 'SUBSURF'); m.levels = levels; m.render_levels = levels
    return ob

def evaluated(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    for p in me.polygons: p.use_smooth = True
    me.calc_loop_triangles()
    return me

def tri_export(me, uvf, scale=(1, 1, 1)):
    """Triangula, calcula UV por esquina y junta vértices iguales. Devuelve posiciones, normales, uv e índices."""
    pos, nor, uvs, idx, seen = [], [], [], [], {}
    vn = [v.normal for v in me.vertices]
    for t in me.loop_triangles:
        cors = [me.vertices[i].co for i in t.vertices]
        tuv = [uvf(c) if uvf else (0.0, 0.0) for c in cors]
        if uvf:   # costura de la textura (u pasa de 1 a 0): mueve las esquinas del lado pequeño
            us = [u for u, _ in tuv]
            if max(us) - min(us) > 0.5: tuv = [(u + 1 if u < 0.5 else u, v) for u, v in tuv]
            poles = [k for k, c in enumerate(cors) if math.hypot(c.x, c.z) < 1e-6]
            for k in poles:
                o = [tuv[m][0] for m in range(3) if m not in poles]
                if o: tuv[k] = (sum(o) / len(o), tuv[k][1])
        for k, vi in enumerate(t.vertices):
            key = (vi, round(tuv[k][0], 4), round(tuv[k][1], 4))
            if key not in seen:
                seen[key] = len(pos) // 3
                c = me.vertices[vi].co; n = vn[vi]
                pos += [c.x / scale[0], c.y / scale[1], c.z / scale[2]]
                # normal correcta tras la escala del modelo: n' = n * escala (y normalizar)
                nx, ny, nz = n.x * scale[0], n.y * scale[1], n.z * scale[2]; l = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
                nor += [nx / l, ny / l, nz / l]
                uvs += list(tuv[k])
            idx.append(seen[key])
    return pos, nor, uvs, idx

def cyl_uv(y0, y1):
    def f(c):
        u = (math.atan2(c.x, c.z) / TAU) % 1.0
        v = min(1.0, max(0.0, (c.y - y0) / (y1 - y0)))
        return u, v
    return f

PARTS = {}
def part(name, ob, uvf=None, scale=(1, 1, 1)):
    me = evaluated(ob)
    PARTS[name] = tri_export(me, uvf, scale)
    bpy.data.meshes.remove(me)

# ---------------------------------------------------------------- torso
# Pecho (grupo "upper", y 0..0.34; hombros a y=0.3, z=±0.235). La escala del modelo (0.66, 1, complexión) se
# deshace al exportar para que models.js no cambie.
def chest():
    Y = [-0.045, 0.0, 0.08, 0.16, 0.22, 0.27, 0.305, 0.335, 0.36]
    W = [0.186, 0.184, 0.188, 0.206, 0.224, 0.228, 0.205, 0.140, 0.084]
    F = [0.122, 0.121, 0.126, 0.140, 0.150, 0.146, 0.128, 0.098, 0.070]
    B = [0.114, 0.113, 0.114, 0.122, 0.128, 0.130, 0.118, 0.092, 0.066]
    rings = []
    for y in [-0.045, -0.03, 0.02, 0.08, 0.14, 0.2, 0.245, 0.28, 0.31, 0.335, 0.355]:
        w, fr, bk = smooth(Y, W, y), smooth(Y, F, y), smooth(Y, B, y)
        def f(th, w=w, fr=fr, bk=bk, y=y):
            x, z = section(th, w, fr, bk, 2.6 if y < 0.3 else 2.2)
            if x > 0:   # pectorales: dos relieves a los lados del esternón
                pec = 0.012 * bump(y - 0.215, 0.045) * (bump(abs(z) - 0.085, 0.05) - 0.35 * bump(z, 0.022))
                x += pec
            else:       # omóplatos
                x -= 0.008 * bump(y - 0.24, 0.05) * bump(abs(z) - 0.09, 0.05)
            if y < -0.04: x, z = x * 0.97, z * 0.97
            return x, z
        rings.append((y, f))
    ob = cage('pecho', rings, 20, top=0.364, bot=None)
    part('chest', subdivide(ob), cyl_uv(0.0, 0.34), (0.66, 1, 1))

def abdomen():
    Y = [0.0, 0.08, 0.16, 0.26]
    W = [0.160, 0.162, 0.168, 0.176]
    F = [0.104, 0.108, 0.110, 0.114]
    B = [0.098, 0.094, 0.098, 0.106]
    rings = []
    for y in [-0.01, 0.06, 0.13, 0.2, 0.27]:
        w, fr, bk = smooth(Y, W, y), smooth(Y, F, y), smooth(Y, B, y)
        rings.append((y, lambda th, w=w, fr=fr, bk=bk: section(th, w, fr, bk, 2.4)))
    ob = cage('abdomen', rings, 20)
    part('abdomen', subdivide(ob), cyl_uv(0.0, 0.26), (0.62, 1, 1))

def pelvis():
    # pantalón: cintura con goma, glúteos detrás, más ancho abajo (y -0.11..0.11 en el grupo pelvis)
    Y = [-0.11, -0.04, 0.04, 0.11]
    W = [0.180, 0.194, 0.186, 0.168]
    F = [0.112, 0.126, 0.120, 0.110]
    B = [0.128, 0.146, 0.128, 0.108]
    rings = []
    for y in [-0.115, -0.07, -0.02, 0.03, 0.075, 0.1, 0.115]:
        w, fr, bk = smooth(Y, W, y), smooth(Y, F, y), smooth(Y, B, y)
        def f(th, w=w, fr=fr, bk=bk, y=y):
            x, z = section(th, w, fr, bk, 2.5)
            if x < 0: x -= 0.012 * bump(y + 0.05, 0.04) * bump(abs(z) - 0.08, 0.06)   # glúteos
            g = 1 + 0.03 * bump(y - 0.1, 0.012)                                     # goma de la cintura
            return x * g, z * g
        rings.append((y, f))
    ob = cage('pelvis', rings, 18, top=0.118, bot=-0.13)
    part('pelvis', subdivide(ob), None, (0.72, 1, 1))

def short_leg():
    rings = []
    for y, r in [(-0.192, 0.122), (-0.185, 0.126), (-0.15, 0.121), (-0.08, 0.117), (0.0, 0.114), (0.03, 0.11)]:
        def f(th, r=r, y=y):
            x, z = section(th, r, r * 1.02, r * 1.04, 2.2)
            return x, z
        rings.append((y, f))
    ob = cage('pernera', rings, 14, top=0.034, bot=-0.186)
    part('shortLeg', subdivide(ob), None)

# ---------------------------------------------------------------- piernas
def thigh():
    # muslo desde la cadera (y=0) a la rodilla (y=-0.44): cuádriceps delante, isquios detrás, rodilla estrecha
    Y = [-0.02, -0.1, -0.2, -0.3, -0.38, -0.44, -0.47]
    W = [0.090, 0.098, 0.090, 0.076, 0.064, 0.058, 0.040]
    F = [0.094, 0.108, 0.104, 0.086, 0.068, 0.062, 0.040]
    B = [0.098, 0.100, 0.094, 0.078, 0.060, 0.054, 0.036]
    rings = []
    for y in [-0.02, -0.07, -0.13, -0.2, -0.27, -0.33, -0.385, -0.415, -0.44, -0.46, -0.477]:
        w, fr, bk = smooth(Y, W, y), smooth(Y, F, y), smooth(Y, B, y)
        def f(th, w=w, fr=fr, bk=bk, y=y):
            x, z = section(th, w, fr, bk, 2.1)
            if x > 0: x += 0.012 * bump(y + 0.43, 0.02) * bump(z, 0.035)   # rótula
            return x, z
        rings.append((y, f))
    ob = cage('muslo', rings, 14, top=0.02, bot=-0.49)
    part('thigh', subdivide(ob))

def shin():
    # espinilla con media: gemelo marcado detrás, tibia plana delante, tobillo fino; puño de la media arriba
    Y = [0.02, -0.03, -0.1, -0.17, -0.25, -0.33, -0.4, -0.43]
    W = [0.056, 0.060, 0.062, 0.056, 0.046, 0.038, 0.036, 0.030]
    F = [0.058, 0.060, 0.056, 0.050, 0.043, 0.037, 0.040, 0.030]
    B = [0.054, 0.066, 0.082, 0.074, 0.052, 0.040, 0.040, 0.030]
    rings = []
    for y in [0.03, 0.0, -0.035, -0.08, -0.13, -0.19, -0.26, -0.33, -0.39, -0.425, -0.44]:
        w, fr, bk = smooth(Y, W, y), smooth(Y, F, y), smooth(Y, B, y)
        cuff = 1 + 0.06 * bump(y + 0.035, 0.015)
        rings.append((y, lambda th, w=w, fr=fr, bk=bk, c=cuff: tuple(v * c for v in section(th, w, fr, bk, 2.2))))
    ob = cage('espinilla', rings, 14, top=0.045, bot=-0.448)
    part('shin', subdivide(ob))

def boot():
    # bota (grupo "foot": tobillo en 0,0,0, suela abajo). Se modela a lo largo de x con secciones en y-z.
    X = [-0.075, -0.06, -0.02, 0.03, 0.07, 0.1]
    TOP = [-0.03, 0.012, 0.024, 0.006, -0.018, -0.03]
    BOT = [-0.068, -0.074, -0.074, -0.074, -0.074, -0.074]
    HW = [0.026, 0.040, 0.044, 0.047, 0.050, 0.050]
    bm = bmesh.new(); seg = 12; rows = []
    xs = [-0.077, -0.07, -0.055, -0.03, 0.0, 0.03, 0.06, 0.085, 0.104]
    for x in xs:
        top, bot, hw = smooth(X, TOP, x), smooth(X, BOT, x), smooth(X, HW, x)
        cy, hy = (top + bot) / 2, (top - bot) / 2
        row = []
        for i in range(seg):
            a = TAU * i / seg
            s, c = math.sin(a), math.cos(a)
            y = cy + hy * math.copysign(abs(s) ** 0.75, s)
            z = hw * math.copysign(abs(c) ** 0.8, c)
            row.append(bm.verts.new((x, y, z)))
        rows.append(row)
    for r in range(len(rows) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((rows[r][i], rows[r][j], rows[r + 1][j], rows[r + 1][i]))
    for row, xe, up in [(rows[0], -0.082, False), (rows[-1], 0.11, True)]:
        p = bm.verts.new((xe, sum(v.co.y for v in row) / seg, 0))
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((row[i], row[j], p) if up else (row[j], row[i], p))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('bota'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('bota', me); bpy.context.collection.objects.link(ob)
    part('heel', subdivide(ob))

def toe():
    # puntera (grupo "toe": a x=0.085, y=-0.01 del tobillo); redondeada y algo achatada
    X = [-0.03, 0.0, 0.04, 0.08, 0.11, 0.125]
    TOP = [-0.012, -0.012, -0.02, -0.03, -0.042, -0.052]
    BOT = [-0.064, -0.064, -0.064, -0.064, -0.062, -0.058]
    HW = [0.050, 0.051, 0.050, 0.045, 0.034, 0.018]
    bm = bmesh.new(); seg = 12; rows = []
    for x in [-0.03, -0.005, 0.025, 0.055, 0.08, 0.1, 0.115, 0.124]:
        top, bot, hw = smooth(X, TOP, x), smooth(X, BOT, x), smooth(X, HW, x)
        cy, hy = (top + bot) / 2, (top - bot) / 2
        row = []
        for i in range(seg):
            a = TAU * i / seg; s, c = math.sin(a), math.cos(a)
            row.append(bm.verts.new((x, cy + hy * math.copysign(abs(s) ** 0.8, s), hw * math.copysign(abs(c) ** 0.8, c))))
        rows.append(row)
    for r in range(len(rows) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((rows[r][i], rows[r][j], rows[r + 1][j], rows[r + 1][i]))
    for row, xe, up in [(rows[0], -0.034, False), (rows[-1], 0.13, True)]:
        p = bm.verts.new((xe, sum(v.co.y for v in row) / seg, 0))
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((row[i], row[j], p) if up else (row[j], row[i], p))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('puntera'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('puntera', me); bpy.context.collection.objects.link(ob)
    part('toe', subdivide(ob))

def sole():
    # suela con forma de pie y seis tacos (grupo "foot")
    bm = bmesh.new()
    def plate(x0, x1, y, h, hw0, hw1, n=10):
        pts = []
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n; t = i / n
            hw = (hw0 + (hw1 - hw0) * math.sin(t * math.pi / 2)) * (1 - 0.65 * max(0, t - 0.82) / 0.18) ** 0.5
            pts.append((x, hw))
        top = [bm.verts.new((x, y + h / 2, z)) for x, hw in pts for z in (hw,)] + [bm.verts.new((x, y + h / 2, -hw)) for x, hw in reversed(pts)]
        botv = [bm.verts.new((v.co.x, y - h / 2, v.co.z)) for v in top]
        bm.faces.new(top); bm.faces.new(list(reversed(botv)))
        for i in range(len(top)):
            j = (i + 1) % len(top)
            bm.faces.new((botv[i], botv[j], top[j], top[i]))
    plate(-0.078, 0.21, -0.076, 0.012, 0.036, 0.05)
    for x, z in [(-0.055, 0.022), (-0.055, -0.022), (0.08, 0.03), (0.08, -0.03), (0.15, 0.028), (0.15, -0.028)]:
        bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.008, radius2=0.006, depth=0.012,
                              matrix=__import__('mathutils').Matrix.Translation((x, -0.088, z)) @ __import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'X'))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('suela'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('suela', me); bpy.context.collection.objects.link(ob)
    me2 = evaluated(ob)
    for p in me2.polygons: p.use_smooth = False
    # caras planas: normales por cara
    pos, nor, idx = [], [], []
    for t in me2.loop_triangles:
        n = t.normal
        for vi in t.vertices:
            c = me2.vertices[vi].co; idx.append(len(pos) // 3); pos += [c.x, c.y, c.z]; nor += [n.x, n.y, n.z]
    PARTS['sole'] = (pos, nor, [0.0] * (len(pos) // 3 * 2), idx)

# ---------------------------------------------------------------- brazos
def upper_arm():
    # del hombro (y=0) al codo (y=-0.27): deltoides arriba, bíceps delante, tríceps detrás
    Y = [0.015, -0.02, -0.08, -0.15, -0.21, -0.26, -0.29]
    W = [0.058, 0.064, 0.062, 0.054, 0.048, 0.044, 0.030]
    F = [0.060, 0.066, 0.068, 0.066, 0.054, 0.044, 0.030]
    B = [0.060, 0.064, 0.066, 0.060, 0.050, 0.046, 0.030]
    rings = [(y, lambda th, y=y: section(th, smooth(Y, W, y), smooth(Y, F, y), smooth(Y, B, y), 2.1))
             for y in [0.015, -0.01, -0.06, -0.12, -0.18, -0.23, -0.265, -0.285]]
    ob = cage('brazo', rings, 12, top=0.034, bot=-0.3)
    part('upperArm', subdivide(ob))

def fore_arm():
    # antebrazo: músculo arriba, muñeca plana (como la palma)
    Y = [0.02, -0.03, -0.08, -0.15, -0.21, -0.25]
    W = [0.042, 0.048, 0.046, 0.038, 0.034, 0.030]
    F = [0.042, 0.050, 0.046, 0.034, 0.026, 0.022]
    B = [0.042, 0.048, 0.042, 0.032, 0.025, 0.022]
    rings = [(y, lambda th, y=y: section(th, smooth(Y, W, y), smooth(Y, F, y), smooth(Y, B, y), 2.2))
             for y in [0.02, -0.02, -0.07, -0.13, -0.19, -0.23, -0.25]]
    ob = cage('antebrazo', rings, 12, top=0.04, bot=-0.262)
    part('foreArm', subdivide(ob))

def sleeve():
    # manga corta con algo de vuelo y dobladillo (y 0.02..-0.11 en el grupo del hombro)
    rings = []
    for y, r in [(-0.11, 0.079), (-0.1, 0.083), (-0.06, 0.08), (-0.01, 0.077), (0.02, 0.07)]:
        rings.append((y, lambda th, r=r: section(th, r * 1.03, r * 1.04, r, 2.1)))
    ob = cage('manga', rings, 12, top=0.04, bot=-0.1)
    part('sleeveTube', subdivide(ob))

# ---------------------------------------------------------------- cabeza
def head():
    # Esfera UV con las mismas coordenadas que THREE.SphereGeometry (u=0.5 delante) y luego "esculpida":
    # mandíbula y barbilla, pómulos, arco de las cejas, cuencas de los ojos, sienes y nuca.
    # Se exporta sin la escala del modelo (0.93, 1.13, 0.86) para que la cara pintada quede en su sitio.
    SX, SY, SZ = 0.93, 1.13, 0.86
    R = 0.115; ws, hs = 28, 20
    bm = bmesh.new(); grid = []
    for iy in range(hs + 1):
        row = []
        for ix in range(ws + 1):
            u, v = ix / ws, iy / hs
            phi, th = u * TAU, v * math.pi
            d = (-math.cos(phi) * math.sin(th), math.cos(th), math.sin(phi) * math.sin(th))
            # posición final (espacio con escala) de un punto de la cabeza en la dirección d
            x, y, z = d[0] * R * SX, d[1] * R * SY, d[2] * R * SZ
            low = max(0.0, -d[1])                       # 0 en el ecuador (ojos), 1 en la barbilla
            front = max(0.0, d[0])
            # mandíbula: estrecha la parte baja a los lados y la acerca hacia delante; barbilla marcada
            z *= 1 - 0.30 * low ** 1.6
            x *= 1 - 0.18 * low ** 2 * (1 - front)
            x += 0.010 * bump(d[1] + 0.82, 0.12) * bump(d[2], 0.35) * front
            y -= 0.008 * low ** 2 * front
            # pómulos y arco ciliar
            z *= 1 + 0.05 * bump(d[1] + 0.12, 0.18) * front
            x += 0.006 * bump(d[1] - 0.2, 0.08) * bump(d[2], 0.45) * front
            # cuencas de los ojos (donde van pintados) y sienes algo planas
            for s in (-1, 1):
                x -= 0.006 * bump(d[1] - 0.13, 0.09) * bump(d[2] - s * 0.38, 0.17) * front
            z *= 1 - 0.05 * bump(d[1] - 0.25, 0.25) * bump(d[0], 0.4)
            # nuca y cráneo
            back = max(0.0, -d[0])
            x += 0.006 * back * bump(d[1] - 0.25, 0.45)   # algo más plana: el pelo de models.js la cubre
            row.append((bm.verts.new((x, y, z)), (u, 1 - v)))
        grid.append(row)
    uv = bm.loops.layers.uv.new('uv')
    faces = []
    for iy in range(hs):
        for ix in range(ws):
            a, b, c, d = grid[iy][ix], grid[iy + 1][ix], grid[iy + 1][ix + 1], grid[iy][ix + 1]
            quad = [a, b, c, d]
            if iy == 0: quad = [a, b, c]
            elif iy == hs - 1: quad = [a, b, d]
            f = bm.faces.new([q[0] for q in quad])
            for l, q in zip(f.loops, quad): l[uv].uv = q[1]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('cabeza'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('cabeza', me); bpy.context.collection.objects.link(ob)
    m = evaluated(ob)
    # exporta con las UV de la esfera (por esquina)
    pos, nor, uvs, idx, seen = [], [], [], [], {}
    lay = m.uv_layers[0].data
    for t in m.loop_triangles:
        for li, vi in zip(t.loops, t.vertices):
            u, v = lay[li].uv
            key = (vi, round(u, 5), round(v, 5))
            if key not in seen:
                seen[key] = len(pos) // 3
                c = m.vertices[vi].co; n = m.vertices[vi].normal
                pos += [c.x / SX, c.y / SY, c.z / SZ]
                nx, ny, nz = n.x * SX, n.y * SY, n.z * SZ; l = math.sqrt(nx * nx + ny * ny + nz * nz)
                nor += [nx / l, ny / l, nz / l]; uvs += [u, v]
            idx.append(seen[key])
    PARTS['head'] = (pos, nor, uvs, idx)

def ear():
    # oreja: concha aplanada con borde
    rings = []
    for y, w, d in [(-0.024, 0.0, 0.0), (-0.02, 0.008, 0.012), (-0.008, 0.012, 0.018), (0.008, 0.012, 0.02), (0.02, 0.009, 0.016), (0.026, 0.0, 0.0)]:
        rings.append((y, lambda th, w=w, d=d: section(th, w, d, d * 0.8, 2.0)))
    ob = cage('oreja', rings[1:-1], 8, top=0.026, bot=-0.024)
    part('ear', subdivide(ob))

def nose():
    # nariz con puente y aletas; mira a +x (models.js la coloca delante de la cara)
    rings = []
    for x, w, h, yc in [(-0.016, 0.012, 0.03, 0.0), (-0.004, 0.009, 0.03, 0.0), (0.006, 0.01, 0.026, -0.004), (0.012, 0.012, 0.016, -0.009), (0.016, 0.006, 0.008, -0.01)]:
        rings.append((x, w, h, yc))
    bm = bmesh.new(); seg = 8; rows = []
    for x, w, h, yc in rings:
        rows.append([bm.verts.new((x, yc + h / 2 * math.sin(TAU * i / seg), w * math.cos(TAU * i / seg))) for i in range(seg)])
    for r in range(len(rows) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((rows[r][i], rows[r][j], rows[r + 1][j], rows[r + 1][i]))
    p = bm.verts.new((0.019, -0.009, 0))
    for i in range(seg):
        j = (i + 1) % seg; bm.faces.new((rows[-1][i], rows[-1][j], p))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('nariz'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('nariz', me); bpy.context.collection.objects.link(ob)
    # la nariz original se escala (1.25, 1.45, 1.2) en models.js
    part('nose', subdivide(ob), None, (1.25, 1.45, 1.2))

# ---------------------------------------------------------------- exportar
def b64(fmt, vals):
    return base64.b64encode(struct.pack('<%d%s' % (len(vals), fmt), *vals)).decode()

def export(path):
    out = ['// GENERADO por tools/blender/jugadores.py (Blender). No editar a mano: cambia el script y vuelve a ejecutarlo.',
           '// Piezas del futbolista: posiciones (int16 / 16384), normales (int8 / 127), uv (uint16 / 65535), índices (uint16).',
           'export const PARTS = {']
    tris = 0
    for name, (pos, nor, uvs, idx) in PARTS.items():
        q = [max(-32767, min(32767, round(v * 16384))) for v in pos]
        n = [max(-127, min(127, round(v * 127))) for v in nor]
        t = [max(0, min(65535, round(v * 65535))) for v in uvs]
        tris += len(idx) // 3
        out.append(f"  {name}: ['{b64('h', q)}','{b64('b', n)}','{b64('H', t)}','{b64('H', idx)}'],")
        print(f'{name:11s} {len(pos)//3:5d} vértices {len(idx)//3:5d} triángulos')
    out.append('};')
    open(path, 'w').write('\n'.join(out) + '\n')
    print('total', tris, 'triángulos por pieza única ->', path, os.path.getsize(path) // 1024, 'KB')

bpy.ops.wm.read_factory_settings(use_empty=True)
for fn in (chest, abdomen, pelvis, short_leg, thigh, shin, boot, toe, sole, upper_arm, fore_arm, sleeve, head, ear, nose):
    fn()
export(os.path.join(ROOT, 'js', 'bodyparts.js'))
