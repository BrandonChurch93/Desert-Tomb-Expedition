# Blade bridge (Area 5) and key room (Area 6), round 1: meshes by script, maps baked in Blender, two models.
#
#   blender --background --python pipeline/blender/bridge_keyroom/build_bridge_keyroom.py
#
# Reads world/layout.json for every size and place. Writes public/assets/bridge_keyroom/ (two .glb, nine maps,
# manifest.json) and out/work/bridge_keyroom/bk.blend (git ignores it; the beauty render reads it).
# Axes: the world is y up and walks toward -z; Blender is z up, so a world point (x, y, z) stands at (x, -z, y).
import bpy, bmesh, json, math, os, sys, hashlib
from mathutils import Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "bridge_keyroom")
WORK = os.path.join(ROOT, "out", "work", "bridge_keyroom")
os.makedirs(OUT, exist_ok=True)
os.makedirs(WORK, exist_ok=True)

LAYOUT = json.load(open(os.path.join(ROOT, "world", "layout.json")))
AREA = {a["id"]: a for a in LAYOUT["areas"]}


def solid(area, name):
    for s in AREA[area]["solids"]:
        if s["name"] == name:
            return s
    raise KeyError(name)


def opening(area, name):
    for s in AREA[area]["openings"]:
        if s["name"] == name:
            return s
    raise KeyError(name)


# ---- the numbers, read from the layout -------------------------------------------------------------------------
B5 = AREA["5"]["bounds"]
B6 = AREA["6"]["bounds"]
FLOOR = AREA["5"]["floor_level"]                       # -3.5
NEAR = solid("5", "Near ledge")
FAR = solid("5", "Far ledge")
NEAR_Z0 = NEAR["centre"][2] + NEAR["size"][2] / 2      # -54
NEAR_Z1 = NEAR["centre"][2] - NEAR["size"][2] / 2      # -56
FAR_Z0 = FAR["centre"][2] + FAR["size"][2] / 2         # -63.5
FAR_Z1 = FAR["centre"][2] - FAR["size"][2] / 2         # -65
X0, X1 = B5["min"][0], B5["max"][0]                    # -2.75, 2.75
Y_BOTTOM, Y_TOP = B5["min"][1], B5["max"][1]           # -15.5, 4.5
DOOR5 = opening("5", "Doorway on the far ledge")       # 1.2 x 2.2
DECK = solid("5", "Stone bridge, no rails")
BLADE = solid("5", "Bronze blade 1")
PED = solid("6", "Pedestal")
SLAB = solid("6", "Spiked ceiling slab")
DOOR6_IN = opening("6", "Way in from the blade bridge")
DOOR6_OUT = opening("6", "Far door to the gallery")
K_X0, K_X1 = B6["min"][0], B6["max"][0]                # -2.6, 1.4
K_Z0, K_Z1 = B6["max"][2], B6["min"][2]                # -66, -70
K_CEIL = solid("6", "Key room fixed ceiling (above the spiked slab)")
K_TOP = K_CEIL["centre"][1] - K_CEIL["size"][1] / 2    # -0.05
REC_OVER = solid("6", "Key room left wall with the gear recess, part over opening 1")
REC_SILL = solid("6", "Left wall under the gear recess (sill)")
REC_BACK = solid("6", "Back of the gear recess")
REC_Z0 = REC_OVER["centre"][2] + REC_OVER["size"][2] / 2   # -68.5
REC_Z1 = REC_OVER["centre"][2] - REC_OVER["size"][2] / 2   # -69.5
REC_Y0 = REC_SILL["centre"][1] + REC_SILL["size"][1] / 2   # -2.7
REC_Y1 = REC_OVER["centre"][1] - REC_OVER["size"][1] / 2   # -1.3
REC_X = REC_BACK["centre"][0] + REC_BACK["size"][0] / 2    # -3.1

TILE_BLOCKS_M = 4.0     # the wall tile: 4 m, 4 blocks across and 8 courses up (1.0 x 0.5 m blocks)
TILE_SLAB_M = 2.0       # the plain worn stone
MAPS = {"blocks": 2048, "slab": 1024, "metal": 1024}


def W(x, y, z):
    return Vector((x, -z, y))


# ---- mesh helpers ----------------------------------------------------------------------------------------------
class Mesh:
    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.mats = []

    def slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def face(self, pts, uvs, mat, shade=None):
        """pts: world points (x, y, z), counter-clockwise seen from the room. uvs: one pair a point."""
        vs = [self.bm.verts.new(W(*p)) for p in pts]
        f = self.bm.faces.new(vs)
        f.material_index = self.slot(mat)
        for loop, uv, p in zip(f.loops, uvs, pts):
            loop[self.uv].uv = uv
            c = shade(p) if shade else 1.0
            loop[self.col] = (c, c, c, 1.0) if not isinstance(c, tuple) else (c[0], c[1], c[2], 1.0)
        return f

    def rect(self, o, eu, ev, lu, lv, mat, tile, step=1.0, shade=None, uv_axes=None, uv_scale=(1.0, 1.0), uv_shift=(0.0, 0.0)):
        """A wall, floor or ceiling: from the corner o, lu along eu and lv along ev (world), the normal eu x ev."""
        o, eu, ev = Vector(o), Vector(eu), Vector(ev)
        nu, nv = max(1, round(lu / step)), max(1, round(lv / step))
        n = eu.cross(ev)
        if uv_axes is None:
            ax = max(range(3), key=lambda i: abs(n[i]))
            uv_axes = {0: (2, 1), 1: (0, 2), 2: (0, 1)}[ax]

        def uvof(p):
            return ((p[uv_axes[0]] / tile) * uv_scale[0] + uv_shift[0], (p[uv_axes[1]] / tile) * uv_scale[1] + uv_shift[1])

        for i in range(nu):
            for j in range(nv):
                ps = [o + eu * (lu * a / nu) + ev * (lv * b / nv) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
                self.face([tuple(p) for p in ps], [uvof(p) for p in ps], mat, shade)

    def box(self, lo, hi, mat, tile, step=1.0, shade=None, skip=()):
        """An axis box seen from outside. skip: faces left out, of '-x +x -y +y -z +z'."""
        (x0, y0, z0), (x1, y1, z1) = lo, hi
        dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
        sides = {
            "+x": ((x1, y0, z1), (0, 0, -1), (0, 1, 0), dz, dy), "-x": ((x0, y0, z0), (0, 0, 1), (0, 1, 0), dz, dy),
            "+y": ((x0, y1, z1), (1, 0, 0), (0, 0, -1), dx, dz), "-y": ((x0, y0, z0), (1, 0, 0), (0, 0, 1), dx, dz),
            "+z": ((x0, y0, z1), (1, 0, 0), (0, 1, 0), dx, dy), "-z": ((x1, y0, z0), (-1, 0, 0), (0, 1, 0), dx, dy),
        }
        for key, (o, eu, ev, lu, lv) in sides.items():
            if key not in skip:
                self.rect(o, eu, ev, lu, lv, mat, tile, step, shade)

    def finish(self, weld=True, smooth=False):
        if weld:
            bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        for p in me.polygons:
            p.use_smooth = smooth
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        me.color_attributes.active_color = me.color_attributes["Col"]
        me.color_attributes.render_color_index = 0
        return ob


def rough(ob, amount, scale, seed=0.0, keep=None):
    """Hewn stone: each vertex moved along its normal by a noise of its place."""
    me = ob.data
    for v in me.vertices:
        if keep and keep(v.co):
            continue
        n = noise.noise(Vector((v.co.x * scale + seed, v.co.y * scale - seed, v.co.z * scale + 2 * seed)))
        v.co += v.normal * (amount * n)
    me.update()


# ---- what a place's stone looks like beyond the tile: soot, damp, the dark of the shaft (vertex colour) ---------
def shade_bridge(p):
    x, y, z = p
    c = 1.0
    if y < FLOOR:                                   # the shaft falls into black
        c *= max(0.05, 1.0 - (FLOOR - y) / 8.5) ** 1.6
    c *= 0.86 + 0.14 * min(1.0, max(0.0, (y - FLOOR) / 0.8)) if y >= FLOOR else 1.0     # grime at the ledges' foot
    c *= 0.88 + 0.24 * (0.5 + 0.5 * noise.noise(Vector((x * 0.23, y * 0.31, z * 0.23))))
    if y > 2.0:                                     # soot under the ceiling
        c *= 1.0 - 0.35 * min(1.0, (y - 2.0) / 2.5)
    return (min(1.0, c), min(1.0, c * 0.985), min(1.0, c * 0.96))


def shade_keyroom(p):
    x, y, z = p
    c = 0.86 + 0.14 * min(1.0, max(0.0, (y - FLOOR) / 0.6))
    c *= 0.88 + 0.24 * (0.5 + 0.5 * noise.noise(Vector((x * 0.6 + 9.0, y * 0.7, z * 0.6))))
    if y > -1.2:                                    # soot above the torches' height
        c *= 1.0 - 0.30 * min(1.0, (y + 1.2) / 1.2)
    if x < K_X0 - 0.01:                             # the gear recess: grease and shadow
        c *= 0.6
    return (min(1.0, c), min(1.0, c * 0.985), min(1.0, c * 0.96))


# ---- materials: every look is a node tree over a tile's own coordinates, so that it can repeat ------------------
class G:
    def __init__(self, mat):
        self.t = mat.node_tree
        self.n = self.t.nodes
        self.l = self.t.links

    def new(self, kind, **props):
        node = self.n.new(kind)
        for k, v in props.items():
            setattr(node, k, v)
        return node

    def link(self, a, b):
        self.l.new(a, b)

    def math(self, op, a, b=None, clamp=False):
        node = self.new("ShaderNodeMath", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                node.inputs[i].default_value = v
            else:
                self.link(v, node.inputs[i])
        return node.outputs[0]

    def mix(self, fac, a, b):
        node = self.new("ShaderNodeMix", data_type="RGBA")
        for sock, v in ((node.inputs[0], fac), (node.inputs[6], a), (node.inputs[7], b)):
            if isinstance(v, (int, float)):
                sock.default_value = v
            elif isinstance(v, tuple):
                sock.default_value = (v[0], v[1], v[2], 1.0)
            else:
                self.link(v, sock)
        return node.outputs[2]

    def ramp(self, v, lo, hi):
        node = self.new("ShaderNodeMapRange", clamp=True)
        self.link(v, node.inputs[0])
        node.inputs[1].default_value, node.inputs[2].default_value = lo, hi
        return node.outputs[0]


def srgb(r, g, b):
    f = lambda c: ((c / 255 + 0.055) / 1.055) ** 2.4 if c / 255 > 0.04045 else c / 255 / 12.92
    return (f(r), f(g), f(b))


def finish_material(mat, g, albedo, height_m, ao, rough_v, metal):
    """Three outputs for the three bakes: the surface (normal from the height), albedo as light, ORM as light."""
    bump = g.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 1.0
    bump.inputs["Distance"].default_value = 1.0
    g.link(height_m, bump.inputs["Height"])
    bsdf = g.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.5, 0.5, 0.5, 1)
    g.link(bump.outputs["Normal"], bsdf.inputs["Normal"])
    e_alb = g.new("ShaderNodeEmission")
    g.link(albedo, e_alb.inputs["Color"])
    comb = g.new("ShaderNodeCombineColor")
    for sock, v in zip(comb.inputs[:3], (ao, rough_v, metal)):
        if isinstance(v, (int, float)):
            sock.default_value = v
        else:
            g.link(v, sock)
    e_orm = g.new("ShaderNodeEmission")
    g.link(comb.outputs[0], e_orm.inputs["Color"])
    out = g.new("ShaderNodeOutputMaterial")
    img = g.new("ShaderNodeTexImage")
    img.name = "BAKE"
    mat["k_out"] = out.name
    mat["k_surf"] = {"normal": bsdf.name, "albedo": e_alb.name, "orm": e_orm.name}
    g.link(bsdf.outputs[0], out.inputs["Surface"])


def torus(g):
    """A tile's (u, v) laid round a torus in four dimensions: every noise read there repeats with the tile."""
    uv = g.new("ShaderNodeUVMap", uv_map="UVMap")
    sep = g.new("ShaderNodeSeparateXYZ")
    g.link(uv.outputs[0], sep.inputs[0])
    au = g.math("MULTIPLY", sep.outputs[0], 2 * math.pi)
    av = g.math("MULTIPLY", sep.outputs[1], 2 * math.pi)
    comb = g.new("ShaderNodeCombineXYZ")
    g.link(g.math("COSINE", au), comb.inputs[0])
    g.link(g.math("SINE", au), comb.inputs[1])
    g.link(g.math("COSINE", av), comb.inputs[2])
    return uv.outputs[0], comb.outputs[0], g.math("SINE", av)


def noise4(g, vec, w, scale, detail=4.0, rough_v=0.55):
    node = g.new("ShaderNodeTexNoise", noise_dimensions="4D")
    g.link(vec, node.inputs["Vector"])
    g.link(w, node.inputs["W"])
    node.inputs["Scale"].default_value = scale
    node.inputs["Detail"].default_value = detail
    node.inputs["Roughness"].default_value = rough_v
    return node.outputs["Fac"]


def stone_material(name, blocks):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    g = G(mat)
    uv, vec, w = torus(g)
    big = noise4(g, vec, w, 0.45, 3.0)
    mid = noise4(g, vec, w, 2.2, 6.0, 0.62)
    fine = noise4(g, vec, w, 22.0 if blocks else 11.0, 5.0, 0.6)
    stain = noise4(g, vec, w, 1.1, 5.0, 0.7)
    vor = g.new("ShaderNodeTexVoronoi", voronoi_dimensions="4D", feature="F1")
    g.link(vec, vor.inputs["Vector"])
    g.link(w, vor.inputs["W"])
    vor.inputs["Scale"].default_value = 9.0 if blocks else 5.0
    pits = g.math("SUBTRACT", 1.0, g.ramp(vor.outputs["Distance"], 0.02, 0.11))
    pits = g.math("MULTIPLY", pits, g.ramp(mid, 0.50, 0.62))
    albedo = g.mix(g.ramp(big, 0.30, 0.72), srgb(178, 144, 90), srgb(218, 190, 134))
    albedo = g.mix(g.math("MULTIPLY", g.ramp(mid, 0.35, 0.75), 0.45), albedo, srgb(200, 166, 108))
    albedo = g.mix(g.math("MULTIPLY", g.ramp(stain, 0.56, 0.74), 0.40), albedo, srgb(150, 120, 80))
    albedo = g.mix(g.math("MULTIPLY", pits, 0.50), albedo, srgb(128, 102, 70))
    height = g.math("ADD", g.math("MULTIPLY", mid, 0.006), g.math("MULTIPLY", fine, 0.0022))
    height = g.math("SUBTRACT", height, g.math("MULTIPLY", pits, 0.005))
    ao = g.math("SUBTRACT", 1.0, g.math("MULTIPLY", pits, 0.35))
    rough_v = g.math("ADD", 0.84, g.math("MULTIPLY", fine, 0.12))
    if blocks:
        warp = g.new("ShaderNodeVectorMath", operation="ADD")
        wv = g.new("ShaderNodeCombineXYZ")
        g.link(g.math("MULTIPLY", g.math("SUBTRACT", mid, 0.5), 0.010), wv.inputs[0])
        g.link(g.math("MULTIPLY", g.math("SUBTRACT", stain, 0.5), 0.010), wv.inputs[1])
        g.link(uv, warp.inputs[0])
        g.link(wv.outputs[0], warp.inputs[1])
        brick = g.new("ShaderNodeTexBrick", offset=0.5, offset_frequency=2, squash=1.0, squash_frequency=2)
        g.link(warp.outputs[0], brick.inputs["Vector"])
        brick.inputs["Scale"].default_value = 1.0
        brick.inputs["Brick Width"].default_value = 1.0 / 4
        brick.inputs["Row Height"].default_value = 1.0 / 8
        brick.inputs["Mortar Size"].default_value = 0.0022          # a thin joint: about 9 mm in a 4 m tile
        brick.inputs["Mortar Smooth"].default_value = 0.6
        brick.inputs["Bias"].default_value = 0.0
        joint = brick.outputs["Fac"]
        wide = g.new("ShaderNodeTexBrick", offset=0.5, offset_frequency=2, squash=1.0, squash_frequency=2)
        g.link(warp.outputs[0], wide.inputs["Vector"])
        wide.inputs["Scale"].default_value = 1.0
        wide.inputs["Brick Width"].default_value = 1.0 / 4
        wide.inputs["Row Height"].default_value = 1.0 / 8
        wide.inputs["Mortar Size"].default_value = 0.009            # the worn, rounded arris beside each joint
        wide.inputs["Mortar Smooth"].default_value = 1.0
        worn = wide.outputs["Fac"]
        albedo = g.mix(g.math("MULTIPLY", worn, 0.22), albedo, srgb(166, 138, 100))
        albedo = g.mix(g.math("MULTIPLY", joint, 0.85), albedo, srgb(146, 124, 98))     # warm dusty taupe mortar, set back
        height = g.math("SUBTRACT", height, g.math("MULTIPLY", worn, 0.007))
        height = g.math("SUBTRACT", height, g.math("MULTIPLY", joint, 0.010))
        ao = g.math("MULTIPLY", ao, g.math("SUBTRACT", 1.0, g.math("MULTIPLY", joint, 0.22)))
        ao = g.math("MULTIPLY", ao, g.math("SUBTRACT", 1.0, g.math("MULTIPLY", worn, 0.08)))
    finish_material(mat, g, albedo, height, ao, rough_v, 0.0)
    return mat


def object_noise(g, scale, detail=4.0, rough_v=0.55):
    tc = g.new("ShaderNodeTexCoord")
    node = g.new("ShaderNodeTexNoise")
    g.link(tc.outputs["Object"], node.inputs["Vector"])
    node.inputs["Scale"].default_value = scale
    node.inputs["Detail"].default_value = detail
    node.inputs["Roughness"].default_value = rough_v
    return tc.outputs["Object"], node.outputs["Fac"]


def blade_material(name, a, b, y_top):
    """Dark bronze with a half sun and rays of brass (as the picture's blades), a worn bright edge, green in patches.
    The blade's own object: x across, z up in Blender (the world's y), the sun's centre at the top's middle."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    g = G(mat)
    obj, n1 = object_noise(g, 9.0, 6.0, 0.6)
    _, n2 = object_noise(g, 60.0, 3.0, 0.5)
    _, n3 = object_noise(g, 3.0, 5.0, 0.7)
    sep = g.new("ShaderNodeSeparateXYZ")
    g.link(obj, sep.inputs[0])
    x = sep.outputs[0]
    dz = g.math("SUBTRACT", y_top, sep.outputs[2])                  # down from the top edge
    rx = g.math("DIVIDE", x, a)
    rz = g.math("DIVIDE", dz, b)
    r = g.math("SQRT", g.math("ADD", g.math("MULTIPLY", rx, rx), g.math("MULTIPLY", rz, rz)))
    ang = g.math("ARCTAN2", rz, rx)
    rays = g.math("SINE", g.math("MULTIPLY", ang, 23.0))            # 23 half waves over the half turn
    ray_w = g.ramp(r, 0.25, 0.80)                                   # rays thin toward their tips
    rays = g.ramp(g.math("SUBTRACT", rays, g.math("MULTIPLY", ray_w, 0.9)), 0.0, 0.08)
    rays = g.math("MULTIPLY", rays, g.math("MULTIPLY", g.ramp(r, 0.255, 0.27), g.math("SUBTRACT", 1.0, g.ramp(r, 0.78, 0.80))))
    sun = g.math("SUBTRACT", 1.0, g.ramp(r, 0.20, 0.215))
    brass = g.math("MAXIMUM", rays, sun)
    below = g.ramp(dz, 0.0, 0.004)                                  # the yoke over the top edge stays plain
    brass = g.math("MULTIPLY", brass, below)
    edge = g.math("MULTIPLY", g.ramp(r, 0.852, 0.868), below)      # the ground bevel: from the shoulder to the cutting edge
    patina = g.math("MULTIPLY", g.ramp(n3, 0.56, 0.70), g.math("SUBTRACT", 1.0, g.math("MAXIMUM", brass, edge)))
    albedo = g.mix(g.ramp(n1, 0.3, 0.7), srgb(92, 62, 34), srgb(128, 88, 44))
    albedo = g.mix(brass, albedo, srgb(214, 164, 72))
    albedo = g.mix(edge, albedo, g.mix(g.ramp(n2, 0.2, 0.8), srgb(222, 196, 146), srgb(244, 226, 186)))
    albedo = g.mix(g.math("MULTIPLY", patina, 0.7), albedo, srgb(58, 104, 84))
    height = g.math("ADD", g.math("MULTIPLY", brass, 0.0016), g.math("MULTIPLY", n2, 0.0006))
    height = g.math("ADD", height, g.math("MULTIPLY", n1, 0.0012))
    rough_v = g.math("ADD", 0.46, g.math("MULTIPLY", n1, 0.16))
    rough_v = g.math("SUBTRACT", rough_v, g.math("MULTIPLY", g.math("MAXIMUM", brass, edge), 0.20))
    rough_v = g.math("ADD", rough_v, g.math("MULTIPLY", patina, 0.30))
    rough_v = g.math("ADD", g.math("MULTIPLY", rough_v, g.math("SUBTRACT", 1.0, edge)), g.math("MULTIPLY", edge, 0.22))
    metal = g.math("SUBTRACT", 1.0, g.math("MULTIPLY", patina, 0.75))
    metal = g.math("SUBTRACT", metal, g.math("MULTIPLY", edge, 0.30))   # honed bright: it shows in a fire's light with no room to mirror
    ao = g.math("SUBTRACT", 1.0, g.math("MULTIPLY", patina, 0.15))
    finish_material(mat, g, albedo, height, ao, rough_v, metal)
    return mat


def spike_material(name):
    """Bronze gone green, as the picture's spikes: verdigris over most of it, dark bronze at the tips and the collar."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    g = G(mat)
    obj, n1 = object_noise(g, 14.0, 6.0, 0.65)
    _, n2 = object_noise(g, 90.0, 3.0, 0.5)
    sep = g.new("ShaderNodeSeparateXYZ")
    g.link(obj, sep.inputs[0])
    down = g.math("MULTIPLY", sep.outputs[2], -1.0)                 # 0 at the slab, 1 at the tip
    green = g.math("MULTIPLY", g.ramp(n1, 0.30, 0.62), g.math("SUBTRACT", 1.0, g.math("MULTIPLY", g.ramp(down, 0.80, 1.0), 0.7)))
    albedo = g.mix(g.ramp(n1, 0.3, 0.7), srgb(70, 50, 30), srgb(104, 74, 40))
    albedo = g.mix(green, albedo, g.mix(g.ramp(n2, 0.3, 0.7), srgb(46, 98, 80), srgb(92, 150, 122)))
    height = g.math("ADD", g.math("MULTIPLY", n1, 0.0012), g.math("MULTIPLY", n2, 0.0005))
    rough_v = g.math("ADD", 0.42, g.math("MULTIPLY", green, 0.40))
    metal = g.math("SUBTRACT", 1.0, g.math("MULTIPLY", green, 0.80))
    finish_material(mat, g, albedo, height, 1.0, rough_v, metal)
    return mat


# ---- the scene -------------------------------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
M_BLOCKS = stone_material("bk_sandstone_blocks", True)
M_SLAB = stone_material("bk_sandstone_slab", False)
A_BLADE, B_BLADE = BLADE["size"][0] / 2, 0.60
YOKE_H = BLADE["size"][1] - B_BLADE                      # 0.10
Y_BLADE_TOP = BLADE["size"][1] / 2 - YOKE_H              # 0.25 over the blade's middle
M_BLADE = blade_material("bk_bronze_blade", A_BLADE, B_BLADE, Y_BLADE_TOP)
M_SPIKE = spike_material("bk_bronze_spike")
TB, TS = TILE_BLOCKS_M, TILE_SLAB_M

# -- the bridge chamber's shell: side walls, far wall with its doorway, both ledges, the ceiling
m = Mesh("bk_bridge_shell")
m.rect((X0, Y_BOTTOM, NEAR_Z0), (0, 0, -1), (0, 1, 0), NEAR_Z0 - FAR_Z1, Y_TOP - Y_BOTTOM, M_BLOCKS, TB, 1.0, shade_bridge)
m.rect((X1, Y_BOTTOM, FAR_Z1), (0, 0, 1), (0, 1, 0), NEAR_Z0 - FAR_Z1, Y_TOP - Y_BOTTOM, M_BLOCKS, TB, 1.0, shade_bridge, uv_shift=(0.37, 0.125))
dw, dh = DOOR5["width"] / 2, DOOR5["height"]
m.rect((X0, FLOOR, FAR_Z1), (1, 0, 0), (0, 1, 0), -dw - X0, Y_TOP - FLOOR, M_BLOCKS, TB, 1.0, shade_bridge)
m.rect((dw, FLOOR, FAR_Z1), (1, 0, 0), (0, 1, 0), X1 - dw, Y_TOP - FLOOR, M_BLOCKS, TB, 1.0, shade_bridge)
m.rect((-dw, FLOOR + dh, FAR_Z1), (1, 0, 0), (0, 1, 0), 2 * dw, Y_TOP - FLOOR - dh, M_BLOCKS, TB, 1.0, shade_bridge)
reveal = lambda p: tuple(c * 0.55 for c in shade_bridge(p))      # the doorway's inside: plain and dim, as ruled
m.rect((-dw, FLOOR, FAR_Z1), (0, 0, -1), (0, 1, 0), 1.0, dh, M_SLAB, TS, 1.0, reveal)
m.rect((dw, FLOOR, FAR_Z1 - 1.0), (0, 0, 1), (0, 1, 0), 1.0, dh, M_SLAB, TS, 1.0, reveal)
m.rect((-dw, FLOOR + dh, FAR_Z1 - 1.0), (1, 0, 0), (0, 0, 1), 2 * dw, 1.0, M_SLAB, TS, 1.0, reveal)
m.rect((-dw, FLOOR, FAR_Z1), (1, 0, 0), (0, 0, -1), 2 * dw, 1.0, M_SLAB, TS, 1.0, reveal)
flags = dict(uv_scale=(1.0, 0.5))                                 # floors: the tile's courses stretched to 1 m flags
m.rect((X0, FLOOR, NEAR_Z0), (1, 0, 0), (0, 0, -1), X1 - X0, NEAR_Z0 - NEAR_Z1, M_BLOCKS, TB, 0.5, shade_bridge, **flags)
m.rect((X0, FLOOR, FAR_Z0), (1, 0, 0), (0, 0, -1), X1 - X0, FAR_Z0 - FAR_Z1, M_BLOCKS, TB, 0.5, shade_bridge, **flags)
m.rect((X1, Y_BOTTOM, NEAR_Z1), (-1, 0, 0), (0, 1, 0), X1 - X0, FLOOR - Y_BOTTOM, M_BLOCKS, TB, 1.0, shade_bridge, uv_shift=(0.19, 0.0))
m.rect((X0, Y_BOTTOM, FAR_Z0), (1, 0, 0), (0, 1, 0), X1 - X0, FLOOR - Y_BOTTOM, M_BLOCKS, TB, 1.0, shade_bridge, uv_shift=(0.61, 0.25))
m.rect((X0, Y_TOP, FAR_Z1), (1, 0, 0), (0, 0, 1), X1 - X0, NEAR_Z0 - FAR_Z1, M_SLAB, TS, 1.0, shade_bridge)
# carved lips of the two ledges: a proud course under each edge, with a cut groove's shadow under it
LIP = 0.05
for z_edge, sgn in ((NEAR_Z1, -1.0), (FAR_Z0, 1.0)):
    zf = z_edge + sgn * LIP
    lo = (X0, FLOOR - 0.32, min(z_edge, zf))
    hi = (X1, FLOOR - 0.0005, max(z_edge, zf))
    m.box(lo, hi, M_SLAB, TS, 0.5, shade_bridge, skip=("-x", "+x", "+z" if sgn < 0 else "-z"))
bridge_shell = m.finish()

# -- the deck: five slabs, each a model of its own (the runtime drops them one by one in the escape)
planks = []
n_planks = 5
plank_len = DECK["size"][2] / n_planks
for i in range(n_planks):
    zc = NEAR_Z1 - (i + 0.5) * plank_len
    yc = DECK["shown"]["centre"][1]
    gap = 0.012 + 0.006 * ((i * 7) % 3)
    hw, hh, hl = DECK["size"][0] / 2, DECK["size"][1] / 2, plank_len / 2 - gap
    m = Mesh("bk_bridge_plank_%d" % i)
    shade = lambda p, i=i: tuple(c * (0.96 + 0.04 * ((i * 5) % 3)) for c in shade_bridge((p[0], max(p[1] + yc, FLOOR), p[2] + zc)))
    m.box((-hw, -hh, -hl), (hw, hh, hl), M_SLAB, TS, 0.2, shade)
    ob = m.finish()
    for loop in ob.data.loops:                                   # each slab reads its own part of the stone
        uvl = ob.data.uv_layers["UVMap"].data[loop.index]
        uvl.uv = (uvl.uv[0] + 0.23 * i, uvl.uv[1] + 0.41 * i)
    top = hh
    rough(ob, 0.010, 2.3, seed=3.1 * i, keep=None)
    for v in ob.data.vertices:                                   # worn, rounded upper edges; the top stays walkable
        ex = max(0.0, abs(v.co.x) - (hw - 0.06)) / 0.06
        ez = max(0.0, abs(v.co.y) - (hl - 0.06)) / 0.06
        e = max(ex, ez)
        if v.co.z > 0:
            v.co.z = min(v.co.z, top) - 0.022 * e * e
    ob.location = W(0.0, yc, zc)
    for p in ob.data.polygons:
        p.use_smooth = True
    planks.append(ob)

# -- one blade for the four: a half round of bronze under a yoke with two eyes; its middle at the object's origin
m = Mesh("bk_bridge_blade")
RINGS = (0.0, 0.14, 0.28, 0.42, 0.56, 0.70, 0.85, 0.87, 0.935, 1.0)   # a tight pair at the bevel's shoulder keeps it crisp
NR, NT = len(RINGS) - 1, 36
SHOULDER = 0.86
def half_t(r):
    if r <= SHOULDER:
        return 0.026 * (1.0 - 0.25 * (r / SHOULDER) ** 2)
    return 0.0012 + (0.0195 - 0.0012) * (1.0 - r) / (1.0 - SHOULDER)
def blade_pt(r, th, side):
    return (A_BLADE * r * math.cos(th), Y_BLADE_TOP - B_BLADE * r * math.sin(th), side * half_t(r))
def blade_uv(p, side):
    u = 0.02 + 0.72 * (p[0] + A_BLADE) / (2 * A_BLADE)
    v = (p[1] + BLADE["size"][1] / 2 + 0.07) / (BLADE["size"][1] + 0.14)
    return (u, 0.635 + 0.345 * v) if side > 0 else (u, 0.27 + 0.345 * v)
for side in (1.0, -1.0):
    for i in range(NR):
        for j in range(NT):
            r0, r1 = RINGS[i], RINGS[i + 1]
            t0, t1 = math.pi * j / NT, math.pi * (j + 1) / NT
            ps = [blade_pt(r0, t0, side), blade_pt(r1, t0, side), blade_pt(r1, t1, side), blade_pt(r0, t1, side)]
            if i == 0:
                ps = ps[:3]
            if side > 0:
                ps = ps[::-1]
            m.face(ps, [blade_uv(p, side) for p in ps], M_BLADE)
for j in range(NT):                                              # the cutting edge closes front to back
    t0, t1 = math.pi * j / NT, math.pi * (j + 1) / NT
    ps = [blade_pt(1.0, t0, 1.0), blade_pt(1.0, t1, 1.0), blade_pt(1.0, t1, -1.0), blade_pt(1.0, t0, -1.0)]
    m.face(ps, [blade_uv(p, 1.0) for p in ps], M_BLADE)
yoke_uv = lambda p: (0.76 + 0.22 * ((p[1] - Y_BLADE_TOP + 0.02) / 0.24 + (p[2] + 0.05) / 0.4), 0.27 + 0.71 * (p[0] + A_BLADE) / (2 * A_BLADE))
def yoke_box(lo, hi):
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    c = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 4, 7, 3)):
        ps = [c[k] for k in q]
        m.face(ps, [yoke_uv(p) for p in ps], M_BLADE)
yoke_box((-A_BLADE + 0.03, Y_BLADE_TOP - 0.02, -0.04), (A_BLADE - 0.03, Y_BLADE_TOP + YOKE_H - 0.02, 0.04))
for sx in (-1.0, 1.0):                                           # the eyes the chains hold
    cx, cy, R, rr = sx * (A_BLADE - 0.14), Y_BLADE_TOP + YOKE_H - 0.02 + 0.035, 0.055, 0.017
    for a in range(12):
        for b in range(6):
            def tp(a, b):
                aa, bb = 2 * math.pi * a / 12, 2 * math.pi * b / 6
                return (cx + (R + rr * math.cos(bb)) * math.cos(aa), cy + (R + rr * math.cos(bb)) * math.sin(aa), rr * math.sin(bb))
            ps = [tp(a, b), tp(a + 1, b), tp(a + 1, b + 1), tp(a, b + 1)]
            m.face(ps, [yoke_uv(p) for p in ps], M_BLADE)
blade = m.finish(smooth=True)

# -- the key room's shell: floor, four walls with both doorways and the gear recess, the fixed ceiling
TK = 3.0                                                         # the same tile at 3 m: blocks 0.75 x 0.375 m, as the picture's
m = Mesh("bk_keyroom_shell")
sk = shade_keyroom
m.rect((K_X0, FLOOR, K_Z0), (1, 0, 0), (0, 0, -1), K_X1 - K_X0, K_Z0 - K_Z1, M_BLOCKS, TK, 0.5, sk, uv_scale=(1.0, 0.5))
m.rect((K_X0, K_TOP, K_Z1), (1, 0, 0), (0, 0, 1), K_X1 - K_X0, K_Z0 - K_Z1, M_SLAB, TS, 1.0, sk)
m.rect((K_X1, FLOOR, K_Z1), (0, 0, 1), (0, 1, 0), K_Z0 - K_Z1, K_TOP - FLOOR, M_BLOCKS, TK, 0.5, sk, uv_shift=(0.21, 0.0))
# left wall round the recess
m.rect((K_X0, FLOOR, K_Z0), (0, 0, -1), (0, 1, 0), K_Z0 - REC_Z0, K_TOP - FLOOR, M_BLOCKS, TK, 0.5, sk)
m.rect((K_X0, FLOOR, REC_Z1), (0, 0, -1), (0, 1, 0), REC_Z1 - K_Z1, K_TOP - FLOOR, M_BLOCKS, TK, 0.5, sk)
m.rect((K_X0, FLOOR, REC_Z0), (0, 0, -1), (0, 1, 0), REC_Z0 - REC_Z1, REC_Y0 - FLOOR, M_BLOCKS, TK, 0.5, sk)
m.rect((K_X0, REC_Y1, REC_Z0), (0, 0, -1), (0, 1, 0), REC_Z0 - REC_Z1, K_TOP - REC_Y1, M_BLOCKS, TK, 0.5, sk)
m.rect((REC_X, REC_Y0, REC_Z0), (0, 0, -1), (0, 1, 0), REC_Z0 - REC_Z1, REC_Y1 - REC_Y0, M_SLAB, TS, 0.5, sk)
m.rect((REC_X, REC_Y0, REC_Z0), (1, 0, 0), (0, 0, -1), K_X0 - REC_X, REC_Z0 - REC_Z1, M_SLAB, TS, 0.5, sk)
m.rect((REC_X, REC_Y1, REC_Z1), (1, 0, 0), (0, 0, 1), K_X0 - REC_X, REC_Z0 - REC_Z1, M_SLAB, TS, 0.5, sk)
m.rect((REC_X, REC_Y0, REC_Z1), (1, 0, 0), (0, 1, 0), K_X0 - REC_X, REC_Y1 - REC_Y0, M_SLAB, TS, 0.5, sk)
m.rect((K_X0, REC_Y0, REC_Z0), (-1, 0, 0), (0, 1, 0), K_X0 - REC_X, REC_Y1 - REC_Y0, M_SLAB, TS, 0.5, sk)
# near wall (the way in) and far wall (the way on)
for z_wall, door, into in ((K_Z0, DOOR6_IN, -1.0), (K_Z1, DOOR6_OUT, 1.0)):
    hw, top = door["width"] / 2, FLOOR + door["height"]
    spans = ((K_X0, -hw, FLOOR, K_TOP), (hw, K_X1, FLOOR, K_TOP), (-hw, hw, top, K_TOP))
    for xa, xb, ya, yb in spans:
        if into < 0:
            m.rect((xb, ya, z_wall), (-1, 0, 0), (0, 1, 0), xb - xa, yb - ya, M_BLOCKS, TK, 0.5, sk, uv_shift=(0.43, 0.125))
        else:
            m.rect((xa, ya, z_wall), (1, 0, 0), (0, 1, 0), xb - xa, yb - ya, M_BLOCKS, TK, 0.5, sk, uv_shift=(0.77, 0.25))
keyroom_shell = m.finish()

# -- the heavy doorway frames: two jambs and a lintel of proud blocks round each doorway, inside the room
m = Mesh("bk_keyroom_doorframes")
PROUD, JAMB = 0.07, 0.30
for z_wall, door, into in ((K_Z0, DOOR6_IN, -1.0), (K_Z1, DOOR6_OUT, 1.0)):
    hw, top = door["width"] / 2, FLOOR + door["height"]
    za, zb = sorted((z_wall, z_wall + into * PROUD))
    skip = ("-z",) if into > 0 else ("+z",)
    m.box((-hw - JAMB, FLOOR, za), (-hw, top, zb), M_SLAB, TS, 0.5, sk, skip=skip + ("-y",))
    m.box((hw, FLOOR, za), (hw + JAMB, top, zb), M_SLAB, TS, 0.5, sk, skip=skip + ("-y",))
    m.box((-hw - JAMB - 0.08, top, za - (0.03 if into < 0 else 0.0)), (hw + JAMB + 0.08, top + 0.42, zb + (0.03 if into > 0 else 0.0)), M_SLAB, TS, 0.5, sk, skip=skip)
keyroom_frames = m.finish()
rough(keyroom_frames, 0.006, 3.0, seed=5.0, keep=lambda co: False)

# -- the pedestal: carved temple masonry inside the layout's box (0.8 x 1.0 x 0.8): a stepped plinth of two courses,
#    a shaft, a chamfered cornice, and on top a sunk bronze band round the level key plate
m = Mesh("bk_keyroom_pedestal")
px, py, pz = PED["centre"]
sx, sy, sz = (s / 2 for s in PED["size"])
psh = lambda p: sk((p[0] + px, p[1] + py, p[2] + pz))
def ped_course(i0, y0, i1, y1, mat=None, n=4, mesh=None):
    """Four faces from the square at inset i0, height y0 to the square at inset i1, height y1 (seen from outside)."""
    mat = mat or M_SLAB
    mesh = mesh or m
    upright = abs(y1 - y0) >= abs(i1 - i0)
    for k, (ga, gb) in enumerate((((1, 1), (-1, 1)), ((-1, 1), (-1, -1)), ((-1, -1), (1, -1)), ((1, -1), (1, 1)))):
        def P(t, top):
            i, y = (i1, y1) if top else (i0, y0)
            a = ((sx - i) * ga[0], y, (sz - i) * ga[1])
            b = ((sx - i) * gb[0], y, (sz - i) * gb[1])
            return tuple(a[c] + (b[c] - a[c]) * t for c in range(3))
        def uvof(p):
            if mat is M_SPIKE:                                   # the freed corner of the metal sheet
                return (0.84 + 0.13 * (p[0] / (2 * sx) + 0.5), 0.03 + 0.20 * (p[2] / (2 * sz) + 0.5))
            if not upright:
                return (p[0] / TS + 0.31, p[2] / TS + 0.17)
            return ((p[0] if k % 2 == 0 else p[2]) / TS + 0.13 * k, p[1] / TS + 0.07 * k)
        for j in range(n):
            ps = [P((j + 1) / n, False), P(j / n, False), P(j / n, True), P((j + 1) / n, True)]
            mesh.face(ps, [uvof(p) for p in ps], mat, psh)
PROFILE = ((0.0, -sy), (0.0, -sy + 0.09), (0.045, -sy + 0.09), (0.045, -sy + 0.17), (0.09, -sy + 0.17), (0.105, -sy + 0.20),
           (0.105, sy - 0.215), (0.09, sy - 0.20), (0.09, sy - 0.185), (0.02, sy - 0.115), (0.02, sy - 0.03), (0.045, sy),
           (0.11, sy), (0.11, sy - 0.014))
for (ia, ya), (ib, yb) in zip(PROFILE, PROFILE[1:]):
    ped_course(ia, ya, ib, yb)
m_trim = Mesh("bk_keyroom_pedestal_trim")                        # the bronze band, sunk 14 mm: baked on its own, then joined
ped_course(0.11, sy - 0.014, 0.15, sy - 0.014, M_SPIKE, mesh=m_trim)
ped_course(0.15, sy - 0.014, 0.15, sy)
m.rect((-(sx - 0.15), sy, sz - 0.15), (1, 0, 0), (0, 0, -1), 2 * (sx - 0.15), 2 * (sz - 0.15), M_SLAB, TS, 0.25, psh)
pedestal = m.finish(smooth=False)
pedestal.location = W(px, py, pz)
ped_trim = m_trim.finish(smooth=False)
ped_trim.location = W(px, py, pz)

# -- the spiked slab: its underside at the object's origin (as the runtime's slab), 3.0 x 0.45 x 2.5
m = Mesh("bk_keyroom_slab")
hx, th, hz = SLAB["size"][0] / 2, SLAB["size"][1], SLAB["size"][2] / 2
m.box((-hx, 0.0, -hz), (hx, th, hz), M_SLAB, TS, 0.15, lambda p: sk((p[0] + SLAB["centre"][0], -1.6, p[2] + SLAB["centre"][2])))
slab = m.finish()
rough(slab, 0.014, 2.6, seed=8.3)
for v in slab.data.vertices:                                     # broken lower edges, as the picture's slab
    ex = max(0.0, abs(v.co.x) - (hx - 0.08)) / 0.08
    ez = max(0.0, abs(v.co.y) - (hz - 0.08)) / 0.08
    e = max(ex, ez)
    if v.co.z < 0.03:
        v.co.z = 0.035 * e * e + 0.004 * noise.noise(v.co * 5.0)
for p in slab.data.polygons:
    p.use_smooth = True

# -- one spike for the forty-five: a socket at the slab and a long taper; 1.0 long down from the origin
m = Mesh("bk_keyroom_spike")
SEG = 10
prof = ((0.0, 0.060), (-0.012, 0.062), (-0.040, 0.050), (-0.075, 0.044), (-0.085, 0.036), (-0.40, 0.027), (-0.80, 0.013), (-1.0, 0.0015))
for k in range(len(prof) - 1):
    (ya, ra), (yb, rb) = prof[k], prof[k + 1]
    for s in range(SEG):
        a0, a1 = 2 * math.pi * s / SEG, 2 * math.pi * (s + 1) / SEG
        ps = [(ra * math.cos(a0), ya, ra * math.sin(a0)), (ra * math.cos(a1), ya, ra * math.sin(a1)),
              (rb * math.cos(a1), yb, rb * math.sin(a1)), (rb * math.cos(a0), yb, rb * math.sin(a0))]
        # the spike lies along the sheet's lower strip (v 0.02..0.24), clear of the blade's part above it
        uvs = [(0.02 - 0.78 * yy, 0.02 + 0.22 * (s + d) / SEG) for d, yy in ((0, ya), (1, ya), (1, yb), (0, yb))]
        m.face(ps, uvs, M_SPIKE)
spike = m.finish(smooth=True)

# -- the two drop-door slabs (entry: 1.2 x 2.2 x 0.30, exit: 1.0 x 2.0 x 0.30), centred at origin as the runtime moves them
def build_door_slab(name, w, h, d, z_ref, seed):
    dm = Mesh(name)
    hw, hh, hd = w / 2, h / 2, d / 2
    door_shade = lambda p: sk((p[0], FLOOR + hh + p[1], z_ref + p[2]))
    # Main carved sandstone slab
    dm.box((-hw, -hh, -hd), (hw, hh, hd), M_SLAB, TS, 0.14, door_shade)
    # Two proud horizontal stone relief bands matching the key room drop-door profile
    bw, bh, bd = (w - 0.12) / 2, 0.04, (d + 0.03) / 2
    for sy in (0.28 * h, -0.28 * h):
        dm.box((-bw, sy - bh, -bd), (bw, sy + bh, bd), M_SLAB, TS, 0.14, door_shade)
    ob = dm.finish(weld=True)
    rough(ob, 0.007, 3.2, seed=seed)
    for poly in ob.data.polygons:
        poly.use_smooth = True
    return ob

door_entry = build_door_slab("bk_keyroom_door_entry", DOOR6_IN["width"], DOOR6_IN["height"], 0.30, K_Z0, seed=11.1)
door_exit = build_door_slab("bk_keyroom_door_exit", DOOR6_OUT["width"], DOOR6_OUT["height"], 0.30, K_Z1, seed=12.7)

# ---- bakes -----------------------------------------------------------------------------------------------------
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 8
scene.cycles.use_denoising = False
scene.render.bake.margin = 8
scene.render.bake.use_clear = False


def tile_plane(name, size_m, mat):
    """The tile itself: a square of the tile's own size, its UVs the whole sheet."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(0, 0, 0), (size_m, 0, 0), (size_m, size_m, 0), (0, size_m, 0)], [], [(0, 1, 2, 3)])
    uvl = me.uv_layers.new(name="UVMap")
    for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uvl.data[i].uv = uv
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


ONLY = [s for s in os.environ.get("BK_ONLY", "").split(",") if s]   # e.g. BK_ONLY=metal: keep the other sets' sheets


def bake_set(set_name, objs, mats, size):
    files = {}
    for kind in ("albedo", "normal", "orm"):
        if ONLY and set_name not in ONLY and os.path.exists(os.path.join(OUT, "%s_%s.png" % (set_name, kind))):
            print("BK kept", set_name, kind)
            continue
        img = bpy.data.images.new("bk_%s_%s" % (set_name, kind), size, size, alpha=False)
        img.colorspace_settings.name = "sRGB" if kind == "albedo" else "Non-Color"
        for mat in mats:
            nodes = mat.node_tree.nodes
            nodes["BAKE"].image = img
            nodes.active = nodes["BAKE"]
            out = nodes[mat["k_out"]]
            surf = nodes[mat["k_surf"][kind]]
            mat.node_tree.links.new(surf.outputs[0], out.inputs["Surface"])
        bpy.ops.object.select_all(action="DESELECT")
        for ob in objs:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if kind == "normal":
            bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT")
        else:
            bpy.ops.object.bake(type="EMIT")
        path = os.path.join(OUT, "%s_%s.png" % (set_name, kind))
        img.filepath_raw = path
        img.file_format = "PNG"
        img.save()
        files[kind] = path
        print("BK baked", set_name, kind, size)
    for mat in mats:                                             # leave the surface on for the beauty render
        nodes = mat.node_tree.nodes
        mat.node_tree.links.new(nodes[mat["k_surf"]["normal"]].outputs[0], nodes[mat["k_out"]].inputs["Surface"])
    return files


t_blocks = tile_plane("tile_blocks", TILE_BLOCKS_M, M_BLOCKS)
t_slab = tile_plane("tile_slab", TILE_SLAB_M, M_SLAB)
bake_set("blocks", [t_blocks], [M_BLOCKS], MAPS["blocks"])
bake_set("slab", [t_slab], [M_SLAB], MAPS["slab"])
bake_set("metal", [blade, spike, ped_trim], [M_BLADE, M_SPIKE], MAPS["metal"])
bpy.ops.object.select_all(action="DESELECT")                     # the band becomes a second surface of the pedestal
ped_trim.select_set(True)
pedestal.select_set(True)
bpy.context.view_layer.objects.active = pedestal
bpy.ops.object.join()
for ob in (t_blocks, t_slab):
    bpy.data.objects.remove(ob)

# ---- export ----------------------------------------------------------------------------------------------------
def export(path, objs):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    kw = dict(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
              export_texcoords=True, export_normals=True, export_materials="EXPORT", export_image_format="NONE",
              export_animations=False, export_cameras=False, export_lights=False)
    try:
        bpy.ops.export_scene.gltf(export_vertex_color="ACTIVE", export_all_vertex_colors=False, **kw)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


bridge_objs = [bridge_shell, blade] + planks
keyroom_objs = [keyroom_shell, keyroom_frames, pedestal, slab, spike, door_entry, door_exit]
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, "bk.blend"))
export(os.path.join(OUT, "bridge.glb"), bridge_objs)
export(os.path.join(OUT, "keyroom.glb"), keyroom_objs)


def info(path):
    data = open(path, "rb").read()
    return {"file": os.path.basename(path), "bytes": len(data), "mb": round(len(data) / 1048576, 3), "sha256": hashlib.sha256(data).hexdigest()}


def part(ob, mats):
    return {"node": ob.name, "triangles": tris(ob), "drawCalls": len(ob.data.materials), "materials": [mm.name for mm in ob.data.materials]}


SET_OF = {"bk_sandstone_blocks": "blocks", "bk_sandstone_slab": "slab", "bk_bronze_blade": "metal", "bk_bronze_spike": "metal"}
manifest = {
    "unit": "bridge_keyroom", "round": 2, "state": "in work",
    "made_by": "pipeline/blender/bridge_keyroom/build_bridge_keyroom.py",
    "axes": "y up, metres, world places as world/layout.json",
    "materials": {
        name: {"set": SET_OF[name], "emissive": False, "metal": name.startswith("bk_bronze"),
               "tileM": {"bk_sandstone_blocks": TILE_BLOCKS_M, "bk_sandstone_slab": TILE_SLAB_M}.get(name),
               "vertexColour": name.startswith("bk_sandstone")}
        for name in SET_OF
    },
    "sets": {
        s: {"size": MAPS[s], "repeat": s != "metal",
            "albedo": info(os.path.join(OUT, s + "_albedo.png")), "normal": info(os.path.join(OUT, s + "_normal.png")),
            "orm": info(os.path.join(OUT, s + "_orm.png"))}
        for s in MAPS
    },
    "models": {
        "bridge": dict(info(os.path.join(OUT, "bridge.glb")), parts=[part(o, None) for o in bridge_objs],
                       instances={"bk_bridge_blade": 4},
                       triangles=sum(tris(o) for o in bridge_objs) + 3 * tris(blade),
                       drawCalls=sum(len(o.data.materials) for o in bridge_objs) + 3),
        "keyroom": dict(info(os.path.join(OUT, "keyroom.glb")), parts=[part(o, None) for o in keyroom_objs],
                        instances={"bk_keyroom_spike": 45},
                        triangles=sum(tris(o) for o in keyroom_objs) + 44 * tris(spike),
                        drawCalls=sum(len(o.data.materials) for o in keyroom_objs)),
    },
}
manifest["textureMb"] = round(sum(manifest["sets"][s][k]["mb"] for s in MAPS for k in ("albedo", "normal", "orm")), 3)
manifest["glbMb"] = round(manifest["models"]["bridge"]["mb"] + manifest["models"]["keyroom"]["mb"], 3)
json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
print("BK manifest", json.dumps({k: (v["triangles"], v["drawCalls"], v["mb"]) for k, v in manifest["models"].items()}), "textures MB", manifest["textureMb"])
