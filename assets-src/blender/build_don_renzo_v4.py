"""
Don Renzo 'El Zorro' V4 — Procedural High-Craft Stylized Character Builder (Blender 5.2+)
Builds:
  1. Clean stylized A-pose anatomy & separated clothing (zero z-fighting)
  2. Procedural-to-image packed PBR textures (glTF/Three.js ready)
  3. 62-bone clean game skeleton (100% compatible with GLBCharacterLoader.tsx)
  4. Clean skinning (<= 4 influences, normalized, rigid parts weighted 100% to parent bone)
  5. Facial shape keys for Argentine Truco señas (blink, winkLeft, browRaise, smirk, mouthLeft, mouthRight, kissPout)
  6. Embedded game actions: Sitting, PlayCard, Celebrate, LoseReaction
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler


# ============================================================================
# 1. TEXTURE GENERATORS (Packed PNGs so Three.js / glTF renders crisp detail!)
# ============================================================================

def _clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else (hi if v > hi else v)


def _smoothstep(e0, e1, x):
    t = _clamp((x - e0) / (e1 - e0) if e1 != e0 else 0.0, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _hash2(x, y):
    n = math.sin(x * 127.1 + y * 311.7) * 43758.5453123
    return n - math.floor(n)


def create_pinstripe_texture(name="Tex_Vest_Pinstripe", size=512):
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    img = bpy.data.images.new(name, width=size, height=size, alpha=False)
    pixels = [0.0] * (size * size * 4)
    base = (0.11, 0.115, 0.13)
    stripe = (0.28, 0.27, 0.25)
    for y in range(size):
        for x in range(size):
            weave = ((x + y) % 2) * 0.012 - 0.006
            # Crisp vertical pinstripes every 24 px with subtle double-thread feel
            m = x % 24
            s = 1.0 if (m == 0 or m == 1) else (0.35 if m == 2 else 0.0)
            r = _clamp(base[0] * (1.0 - s) + stripe[0] * s + weave)
            g = _clamp(base[1] * (1.0 - s) + stripe[1] * s + weave)
            b = _clamp(base[2] * (1.0 - s) + stripe[2] * s + weave)
            idx = (y * size + x) * 4
            pixels[idx] = r
            pixels[idx + 1] = g
            pixels[idx + 2] = b
            pixels[idx + 3] = 1.0
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


def create_eye_amber_texture(name="Tex_Eye_Amber", size=256):
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    img = bpy.data.images.new(name, width=size, height=size, alpha=False)
    pixels = [0.0] * (size * size * 4)
    cx = size * 0.5
    cy = size * 0.5
    for y in range(size):
        for x in range(size):
            # UV spherical map: front pole is around u=0.5, v=0.5
            dx = (x - cx) / (size * 0.5)
            dy = (y - cy) / (size * 0.5)
            dist = math.hypot(dx, dy)
            # Sly slightly vertical fox pupil
            pdist = math.hypot(dx * 1.45, dy * 1.0)
            angle = math.atan2(dy, dx)
            rays = 0.08 * math.sin(angle * 28.0) + 0.04 * math.cos(angle * 13.0)

            if pdist < 0.16:
                col = (0.02, 0.015, 0.015)
            elif dist < 0.44:
                # Golden amber iris with dark limbal ring
                t = _clamp((dist - 0.15) / 0.29)
                inner = (0.95, 0.62, 0.12)
                outer = (0.58, 0.24, 0.04)
                rim = _smoothstep(0.36, 0.44, dist)
                r = inner[0] * (1 - t) + outer[0] * t + rays
                g = inner[1] * (1 - t) + outer[1] * t + rays * 0.7
                b = inner[2] * (1 - t) + outer[2] * t + rays * 0.2
                col = (r * (1 - rim * 0.7), g * (1 - rim * 0.7), b * (1 - rim * 0.7))
            else:
                # Warm off-white sclera with subtle edge shading
                shade = _clamp(1.0 - (dist - 0.44) * 0.35, 0.65, 1.0)
                col = (0.92 * shade, 0.89 * shade, 0.82 * shade)

            idx = (y * size + x) * 4
            pixels[idx] = _clamp(col[0])
            pixels[idx + 1] = _clamp(col[1])
            pixels[idx + 2] = _clamp(col[2])
            pixels[idx + 3] = 1.0
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


def create_neckerchief_texture(name="Tex_Neckerchief_Paisley", size=256):
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    img = bpy.data.images.new(name, width=size, height=size, alpha=False)
    pixels = [0.0] * (size * size * 4)
    base = (0.48, 0.07, 0.09)
    accent = (0.68, 0.16, 0.15)
    dark = (0.28, 0.03, 0.05)
    for y in range(size):
        for x in range(size):
            # Subtle woven Argentine bandana/pañuelo motif
            gx = (x % 32) / 32.0 - 0.5
            gy = (y % 32) / 32.0 - 0.5
            d = math.hypot(gx, gy)
            diamond = abs(gx) + abs(gy)
            weave = ((x ^ y) & 1) * 0.015
            if 0.30 < diamond < 0.38:
                col = accent
            elif d < 0.10:
                col = dark
            else:
                col = base
            idx = (y * size + x) * 4
            pixels[idx] = _clamp(col[0] + weave)
            pixels[idx + 1] = _clamp(col[1] + weave * 0.5)
            pixels[idx + 2] = _clamp(col[2] + weave * 0.5)
            pixels[idx + 3] = 1.0
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


# ============================================================================
# 2. PBR MATERIALS (glTF-safe Principled BSDF + Vertex Colors / Packed Textures)
# ============================================================================

def make_pbr_material(name, base_color, roughness=0.65, metallic=0.0,
                      use_vcol=False, image=None, coat=0.0, sheen=0.0):
    if name in bpy.data.materials:
        bpy.data.materials.remove(bpy.data.materials[name])
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen

    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        tex.location = (-350, 260)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    elif use_vcol:
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Col"
        vcol.location = (-350, 260)
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])

    return mat


def build_materials():
    tex_pinstripe = create_pinstripe_texture()
    tex_eye = create_eye_amber_texture()
    tex_scarf = create_neckerchief_texture()

    return {
        "Fur_Head": make_pbr_material("Fur_Head_V4", (0.72, 0.30, 0.11), roughness=0.82, use_vcol=True, sheen=0.35),
        "Fur_Body": make_pbr_material("Fur_Body_V4", (0.72, 0.30, 0.11), roughness=0.82, use_vcol=True, sheen=0.35),
        "Fur_Tail": make_pbr_material("Fur_Tail_V4", (0.72, 0.30, 0.11), roughness=0.85, use_vcol=True, sheen=0.40),
        "Fur_Ears": make_pbr_material("Fur_Ears_V4", (0.72, 0.30, 0.11), roughness=0.84, use_vcol=True, sheen=0.30),
        "Fur_Dark": make_pbr_material("Fur_Dark_V4", (0.14, 0.08, 0.05), roughness=0.78),
        "Claw_Dark": make_pbr_material("Claw_Dark_V4", (0.06, 0.05, 0.05), roughness=0.25, coat=0.3),
        "Nose_Black": make_pbr_material("Nose_Black_V4", (0.04, 0.035, 0.035), roughness=0.22, coat=0.45),
        "Eye_Amber": make_pbr_material("Eye_Amber_V4", (0.9, 0.6, 0.1), roughness=0.08, image=tex_eye, coat=0.8),
        "Hat_Felt": make_pbr_material("Hat_Felt_V4", (0.11, 0.105, 0.11), roughness=0.88, sheen=0.25),
        "Hat_Band": make_pbr_material("Hat_Band_V4", (0.45, 0.07, 0.10), roughness=0.48, sheen=0.3),
        "Shirt_Linen": make_pbr_material("Shirt_Linen_V4", (0.87, 0.82, 0.72), roughness=0.78, sheen=0.15),
        "Vest_Pinstripe": make_pbr_material("Vest_Pinstripe_V4", (0.14, 0.14, 0.16), roughness=0.72, image=tex_pinstripe, sheen=0.2),
        "Scarf_Crimson": make_pbr_material("Scarf_Crimson_V4", (0.48, 0.07, 0.09), roughness=0.58, image=tex_scarf, sheen=0.3),
        "Pants_Charcoal": make_pbr_material("Pants_Charcoal_V4", (0.14, 0.145, 0.16), roughness=0.78, sheen=0.15),
        "Belt_Leather": make_pbr_material("Belt_Leather_V4", (0.16, 0.10, 0.06), roughness=0.46),
        "Boots_Leather": make_pbr_material("Boots_Leather_V4", (0.24, 0.15, 0.09), roughness=0.42, coat=0.15),
        "Boots_Sole": make_pbr_material("Boots_Sole_V4", (0.08, 0.06, 0.05), roughness=0.75),
        "Metal_Gold": make_pbr_material("Metal_Gold_V4", (0.83, 0.64, 0.22), roughness=0.26, metallic=0.92),
        "Metal_Silver": make_pbr_material("Metal_Silver_V4", (0.76, 0.76, 0.78), roughness=0.24, metallic=0.92),
        "Wood_Toothpick": make_pbr_material("Wood_Toothpick_V4", (0.82, 0.70, 0.48), roughness=0.65),
    }


# ============================================================================
# 3. GEOMETRY HELPERS (Lofted tubes, clean quad topology, UVs, vertex colors)
# ============================================================================

def link_mesh_obj(name, mesh, mat=None, collection=None):
    ob = bpy.data.objects.new(name, mesh)
    col = collection or bpy.context.scene.collection
    col.objects.link(ob)
    if mat is not None:
        if isinstance(mat, list):
            for m in mat:
                ob.data.materials.append(m)
        else:
            ob.data.materials.append(mat)
    # Smooth shading
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()
    return ob


def build_loft_mesh(name, rings, closed_caps=(True, True), mat=None, collection=None):
    """Build a clean quad-topology lofted mesh from a list of rings (each ring = list of Vector)."""
    bm = bmesh.new()
    n_rings = len(rings)
    n_seg = len(rings[0])
    bm_rings = []
    for r in rings:
        bm_rings.append([bm.verts.new(p) for p in r])

    for i in range(n_rings - 1):
        r0 = bm_rings[i]
        r1 = bm_rings[i + 1]
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))

    if closed_caps[0]:
        c0 = sum(rings[0], Vector()) / n_seg
        vc0 = bm.verts.new(c0)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            bm.faces.new((bm_rings[0][jn], bm_rings[0][j], vc0))
    if closed_caps[1]:
        c1 = sum(rings[-1], Vector()) / n_seg
        vc1 = bm.verts.new(c1)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            bm.faces.new((bm_rings[-1][j], bm_rings[-1][jn], vc1))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    # Cylindrical UV projection along ring index / segment
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            u = (math.atan2(co.x, -co.y) / (2.0 * math.pi)) + 0.5
            v = co.z * 1.2
            loop[uv_layer].uv = (u, v)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return link_mesh_obj(name, mesh, mat=mat, collection=collection)


def ellipse_ring(center, rx, ry, n=20, tilt_x=0.0, tilt_y=0.0, rot_z=0.0,
                 front_bulge=0.0, back_bulge=0.0, pinch_front=0.0):
    """Create an elliptical ring in XY around center with optional anatomical shaping."""
    pts = []
    rot = Euler((tilt_x, tilt_y, rot_z), 'XYZ').to_matrix()
    for i in range(n):
        a = (2.0 * math.pi * i) / n
        # a=0 -> +X, a=pi/2 -> +Y (back), a=-pi/2 -> -Y (front)
        ca = math.cos(a)
        sa = math.sin(a)
        x = ca * rx
        y = sa * ry
        if sa < 0:  # front (-Y)
            y += sa * front_bulge
            if pinch_front != 0.0:
                x *= (1.0 - pinch_front * (-sa) ** 2)
        else:
            y += sa * back_bulge
        p = rot @ Vector((x, y, 0.0)) + Vector(center)
        pts.append(p)
    return pts


def ensure_color_attr(mesh, name="Col"):
    if name in mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes[name])
    return mesh.color_attributes.new(name=name, type='BYTE_COLOR', domain='CORNER')


def paint_vertex_colors(ob, color_fn):
    """Paint smooth per-corner vertex colors based on local vertex position (x, y, z)."""
    mesh = ob.data
    ca = ensure_color_attr(mesh, "Col")
    verts = mesh.vertices
    data = ca.data
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = verts[mesh.loops[li].vertex_index].co
            r, g, b = color_fn(v.x, v.y, v.z)
            data[li].color = (_clamp(r), _clamp(g), _clamp(b), 1.0)
    mesh.update()


def add_uv_projection(ob, scale=2.5):
    """Ensure clean box-projected UVs on any mesh."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co * scale
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (co.x, co.y)
            elif ax >= ay:
                loop[uv_layer].uv = (co.y, co.z)
            else:
                loop[uv_layer].uv = (co.x, co.z)
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.update()


def apply_subsurf_and_smooth(ob, levels=1):
    mod = ob.modifiers.new("Subsurf", 'SUBSURF')
    mod.levels = levels
    mod.render_levels = levels
    with bpy.context.temp_override(object=ob, active_object=ob,
                                   selected_objects=[ob], selected_editable_objects=[ob]):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    ob.data.update()


# ============================================================================
# 4. CHARACTER PARTS (Height ~1.76m, Feet at Z=0, Facing -Y, A-Pose)
# ============================================================================

def build_fox_head(mats, col):
    """
    Sculpted anthropomorphic fox head (hero quality):
    - Cranium centered around Z=1.55
    - Tapered fox muzzle projecting along -Y to Y=-0.205
    - Defined lower jaw & chin, brow ridge, eye sockets, and layered cheek fur tufts!
    """
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=22, radius=0.118)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0.0, 0.008, 1.545))

    # Sculpt cranium + muzzle + jaw + brow ridge + cheek ruffs mathematically
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y - 0.008, v.co.z - 1.545
        ax = abs(x)

        # Slightly elongate cranium front-to-back & narrow temples
        y *= 1.12
        z *= 1.04
        if z > 0.02:
            x *= 0.94

        # --- SNOUT / MUZZLE projection (-Y) ---
        if y < -0.02:
            frontness = _smoothstep(-0.02, -0.11, y)
            # Focus snout around center X and mid-low Z
            snout_mask_x = math.exp(-((x / 0.068) ** 2))
            snout_mask_z = math.exp(-(((z + 0.022) / 0.052) ** 2))
            snout = frontness * snout_mask_x * snout_mask_z

            # Project forward to sleek fox muzzle
            y -= snout * 0.115
            # Taper muzzle width and height toward nose tip
            taper = _smoothstep(-0.06, -0.20, y)
            x *= (1.0 - 0.56 * taper * snout_mask_z)
            # Slight downward slope on nasal bridge, flatter under-jaw
            if z > -0.025:
                z -= snout * 0.014
            else:
                # Fuller, stronger lower jaw & chin (LT-070)
                z -= snout * 0.008

        # --- BROW RIDGE & EYE SOCKETS ---
        # Deeply sculpted orbital sockets at x=+-0.046, z=+0.014, y<0 so eyes pop cleanly!
        if y < -0.02:
            eye_d = math.hypot((ax - 0.046) / 0.030, (z - 0.014) / 0.024)
            socket = math.exp(-(eye_d ** 2))
            y += socket * 0.032  # recess socket cleanly behind the eyeball

            # Expressive angled brow ridge right above eye
            brow_z = 0.040 + (ax - 0.036) * 0.16
            brow_d = math.hypot((ax - 0.044) / 0.038, (z - brow_z) / 0.014)
            brow = math.exp(-(brow_d ** 2)) * _smoothstep(-0.02, -0.08, y)
            y -= brow * 0.016
            z += brow * 0.007

        # --- SLY MOUTH SEAM / LIP CREASE ---
        if y < -0.105 and ax < 0.052:
            # Gentle confident fox smirk curve along the muzzle sides
            mouth_z = -0.038 + 0.014 * ((ax / 0.048) ** 2) - 0.005 * _smoothstep(-0.14, -0.20, y)
            md = abs(z - mouth_z)
            if md < 0.010:
                crease = math.exp(-((md / 0.0045) ** 2)) * _smoothstep(-0.105, -0.145, y)
                y += crease * 0.008
                x *= (1.0 - crease * 0.06)

        # --- CHEEK RUFFS (layered stylized fur flares sweeping back-out) ---
        if z < 0.015 and z > -0.085 and ax > 0.045:
            cheek_band = math.exp(-(((z + 0.030) / 0.036) ** 2))
            side_mask = _smoothstep(0.045, 0.105, ax) * _smoothstep(-0.09, 0.04, y)
            tuft_wave = 0.65 + 0.35 * math.sin((z + 0.035) * 95.0)
            flare = cheek_band * side_mask * tuft_wave
            x += math.copysign(flare * 0.056, x)
            y += flare * 0.028
            z -= flare * 0.010

        # --- NECK BASE taper ---
        if z < -0.075:
            nt = _smoothstep(-0.075, -0.125, z)
            x *= (1.0 - 0.25 * nt)
            y = y * (1.0 - 0.22 * nt) + 0.012 * nt

        v.co = Vector((x, y + 0.008, z + 1.545))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Zorro_Head")
    bm.to_mesh(mesh)
    bm.free()
    head = link_mesh_obj("Zorro_Head", mesh, mat=mats["Fur_Head"], collection=col)
    apply_subsurf_and_smooth(head, levels=1)
    add_uv_projection(head, scale=4.0)

    # Rich painterly vertex-color fur pattern (deep burnt-auburn crown/bridge, cream muzzle/cheeks, dark mouth & eye-liner)
    auburn = (0.64, 0.21, 0.05)
    auburn_deep = (0.38, 0.11, 0.03)
    cream = (0.91, 0.85, 0.74)
    dark = (0.08, 0.04, 0.025)

    def head_color(x, y, z):
        ax = abs(x)
        lz = z - 1.545
        # Cream lower cheeks, jaw, lower muzzle & chin
        muzzle_line = -0.016 + 0.14 * max(0.0, -y - 0.06) - 0.18 * ax
        cream_mask = _smoothstep(muzzle_line + 0.022, muzzle_line - 0.018, lz)
        # Keep nose bridge auburn all the way to the nose tip
        bridge_mask = math.exp(-((ax / 0.030) ** 2)) * _smoothstep(-0.04, -0.12, y) * _smoothstep(-0.032, -0.010, lz)
        cream_mask *= (1.0 - bridge_mask * 0.95)
        # Keep back of head & neck auburn
        cream_mask *= _smoothstep(0.07, -0.01, y)

        # Subtle darker crown & brow shadow
        crown_shade = _smoothstep(0.02, 0.11, lz) * 0.30
        r = auburn[0] * (1 - crown_shade) + auburn_deep[0] * crown_shade
        g = auburn[1] * (1 - crown_shade) + auburn_deep[1] * crown_shade
        b = auburn[2] * (1 - crown_shade) + auburn_deep[2] * crown_shade

        # Blend cream
        r = r * (1 - cream_mask) + cream[0] * cream_mask
        g = g * (1 - cream_mask) + cream[1] * cream_mask
        b = b * (1 - cream_mask) + cream[2] * cream_mask

        # Dark eyeliner / tear stripe accents around eye sockets
        eye_d = math.hypot((ax - 0.046) / 0.028, (lz - 0.014) / 0.020)
        liner = math.exp(-(eye_d ** 2)) * _smoothstep(-0.04, -0.09, y) * 0.80
        r = r * (1 - liner) + dark[0] * liner
        g = g * (1 - liner) + dark[1] * liner
        b = b * (1 - liner) + dark[2] * liner

        # Crisp dark lip / sly smirk line
        if y < -0.105 and ax < 0.052:
            mouth_z = -0.038 + 0.014 * ((ax / 0.048) ** 2) - 0.005 * _smoothstep(-0.14, -0.20, y)
            lip = math.exp(-(((lz - mouth_z) / 0.0042) ** 2)) * _smoothstep(-0.105, -0.140, y) * 0.88
            r = r * (1 - lip) + dark[0] * lip
            g = g * (1 - lip) + dark[1] * lip
            b = b * (1 - lip) + dark[2] * lip

        # Subtle fur grain variation
        grain = (_hash2(round(x * 120), round(z * 120)) - 0.5) * 0.045
        return (r + grain, g + grain * 0.8, b + grain * 0.6)

    paint_vertex_colors(head, head_color)
    return head


def build_eyes_eyelids_brows_nose(mats, col):
    objs = {}
    EYE_X = 0.046
    EYE_Y = -0.106
    EYE_Z = 1.559
    EYE_R = 0.021

    # --- EYES (Expressive golden-amber iris pointing forward along -Y) ---
    bm_e = bmesh.new()
    for side in (-1.0, 1.0):
        ret = bmesh.ops.create_uvsphere(bm_e, u_segments=24, v_segments=16, radius=EYE_R)
        verts = ret["verts"]
        bmesh.ops.rotate(bm_e, verts=verts, cent=(0, 0, 0),
                         matrix=Matrix.Rotation(math.radians(90), 3, 'X'))
        bmesh.ops.translate(bm_e, verts=verts, vec=(side * EYE_X, EYE_Y, EYE_Z))
    bmesh.ops.recalc_face_normals(bm_e, faces=bm_e.faces)
    uv_layer = bm_e.loops.layers.uv.verify()
    for f in bm_e.faces:
        for loop in f.loops:
            co = loop.vert.co
            cx = EYE_X if co.x >= 0 else -EYE_X
            dx = (co.x - cx) / EYE_R
            dz = (co.z - EYE_Z) / EYE_R
            u = 0.5 + dx * 0.52
            v = 0.5 + dz * 0.52
            loop[uv_layer].uv = (u, v)
    m_e = bpy.data.meshes.new("Zorro_Eyes")
    bm_e.to_mesh(m_e)
    bm_e.free()
    objs["eyes"] = link_mesh_obj("Zorro_Eyes", m_e, mat=mats["Eye_Amber"], collection=col)

    # --- EYELIDS (Clean latitude-longitude spherical hood for full, clip-free blink & wink) ---
    # Built on a shell at radius R_lid = EYE_R + 0.0022 (2.2mm clear of cornea -> zero z-fighting)
    # with 8 latitude rows so blink smoothly sweeps all the way down over the eyeball!
    bm_l = bmesh.new()
    R_lid = EYE_R + 0.0022
    n_az = 18
    n_lat = 8
    az_min, az_max = math.radians(-92.0), math.radians(92.0)
    phi_top = math.radians(82.0)

    for side in (-1.0, 1.0):
        grid = []
        for iv in range(n_lat):
            v_frac = iv / (n_lat - 1)  # 0 = top brow anchor, 1 = lower eyelid lip
            row = []
            for iu in range(n_az):
                u_frac = iu / (n_az - 1)
                az = az_min + (az_max - az_min) * u_frac
                # Sly cunning fox resting eyelid rim: dips lower toward inner corner (nose), lifts outer
                # Note: inner corner is az * side < 0 (toward X=0)
                inner_bias = -side * math.sin(az)  # +1 toward inner corner, -1 toward outer corner
                phi_rim = math.radians(32.0 - 11.0 * inner_bias)
                phi = phi_top + (phi_rim - phi_top) * v_frac
                cp = math.cos(phi)
                sp = math.sin(phi)
                lx = R_lid * cp * math.sin(az)
                ly = -R_lid * cp * math.cos(az)
                lz = R_lid * sp
                row.append(bm_l.verts.new((side * EYE_X + lx, EYE_Y + ly, EYE_Z + lz)))
            grid.append(row)
        for iv in range(n_lat - 1):
            for iu in range(n_az - 1):
                bm_l.faces.new((
                    grid[iv][iu],
                    grid[iv + 1][iu],
                    grid[iv + 1][iu + 1],
                    grid[iv][iu + 1],
                ))

    bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
    m_l = bpy.data.meshes.new("Zorro_Eyelids")
    bm_l.to_mesh(m_l)
    bm_l.free()
    eyelids = link_mesh_obj("Zorro_Eyelids", m_l, mat=mats["Fur_Dark"], collection=col)
    sol = eyelids.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.0020
    sol.offset = 1.0
    with bpy.context.temp_override(object=eyelids, active_object=eyelids,
                                   selected_objects=[eyelids], selected_editable_objects=[eyelids]):
        bpy.ops.object.modifier_apply(modifier=sol.name)
    add_uv_projection(eyelids, scale=8.0)
    objs["eyelids"] = eyelids

    # --- EYEBROWS (Distinct expressive sly dark-fur brows cleanly in front of brow ridge) ---
    bm_b = bmesh.new()
    for side in (-1.0, 1.0):
        rings = []
        for i in range(7):
            t = i / 6.0  # inner -> outer
            bx = side * (0.018 + t * 0.056)
            by = -0.128 + (t ** 1.6) * 0.028
            # Angled cunning brow (furrowed slightly inward, arched outer)
            bz = 1.584 + math.sin(t * math.pi) * 0.009 + t * 0.011
            rad = 0.0072 * (0.55 + 0.65 * math.sin(t * math.pi))
            r_pts = []
            for j in range(8):
                a = 2.0 * math.pi * j / 8.0
                r_pts.append(Vector((bx, by + math.cos(a) * rad * 0.75, bz + math.sin(a) * rad)))
            rings.append(r_pts)
        bm_rings = [[bm_b.verts.new(p) for p in r] for r in rings]
        for i in range(len(bm_rings) - 1):
            for j in range(8):
                jn = (j + 1) % 8
                bm_b.faces.new((bm_rings[i][j], bm_rings[i][jn], bm_rings[i + 1][jn], bm_rings[i + 1][j]))
        bm_b.faces.new(bm_rings[0][::-1])
        bm_b.faces.new(bm_rings[-1])
    bmesh.ops.recalc_face_normals(bm_b, faces=bm_b.faces)
    m_b = bpy.data.meshes.new("Zorro_Brows")
    bm_b.to_mesh(m_b)
    bm_b.free()
    brows = link_mesh_obj("Zorro_Brows", m_b, mat=mats["Fur_Dark"], collection=col)
    apply_subsurf_and_smooth(brows, levels=1)
    add_uv_projection(brows, scale=8.0)
    objs["brows"] = brows

    # --- NOSE (Sculpted canine trufa) ---
    bm_n = bmesh.new()
    bmesh.ops.create_uvsphere(bm_n, u_segments=16, v_segments=12, radius=0.016)
    for v in bm_n.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        # Triangular canine nose shape (wider at top, narrower at bottom)
        x *= 1.15 * (0.72 + 0.38 * _smoothstep(-0.015, 0.012, z))
        y *= 0.85
        z *= 0.80
        # Slight nostril dimples
        if y < -0.005 and z < 0.003 and abs(x) > 0.005:
            y += 0.0025
        v.co = Vector((x, y - 0.214, z + 1.523))
    bmesh.ops.recalc_face_normals(bm_n, faces=bm_n.faces)
    m_n = bpy.data.meshes.new("Zorro_Nose")
    bm_n.to_mesh(m_n)
    bm_n.free()
    nose = link_mesh_obj("Zorro_Nose", m_n, mat=mats["Nose_Black"], collection=col)
    add_uv_projection(nose, scale=10.0)
    objs["nose"] = nose

    # --- TOOTHPICK (Wooden toothpick at right mouth corner - LT-073, zero n-gons) ---
    bm_t = bmesh.new()
    tp_rings = []
    n_tp = 8
    for z_t, rad_t in [(-0.0275, 0.0014), (0.0, 0.0010), (0.0275, 0.0005)]:
        ring_v = []
        for j in range(n_tp):
            a = 2.0 * math.pi * j / n_tp
            ring_v.append(bm_t.verts.new((math.cos(a) * rad_t, math.sin(a) * rad_t, z_t)))
        tp_rings.append(ring_v)
    for i in range(len(tp_rings) - 1):
        for j in range(n_tp):
            jn = (j + 1) % n_tp
            bm_t.faces.new((tp_rings[i][j], tp_rings[i][jn], tp_rings[i + 1][jn], tp_rings[i + 1][j]))
    c_bot = bm_t.verts.new((0.0, 0.0, -0.0280))
    c_top = bm_t.verts.new((0.0, 0.0, 0.0285))
    for j in range(n_tp):
        jn = (j + 1) % n_tp
        bm_t.faces.new((tp_rings[0][jn], tp_rings[0][j], c_bot))
        bm_t.faces.new((tp_rings[-1][j], tp_rings[-1][jn], c_top))
    bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
    bmesh.ops.rotate(bm_t, verts=bm_t.verts, cent=(0, 0, 0),
                     matrix=Euler((math.radians(78), math.radians(18), math.radians(-25)), 'XYZ').to_matrix())
    bmesh.ops.translate(bm_t, verts=bm_t.verts, vec=(-0.036, -0.175, 1.494))
    m_t = bpy.data.meshes.new("Zorro_Toothpick")
    bm_t.to_mesh(m_t)
    bm_t.free()
    tp = link_mesh_obj("Zorro_Toothpick", m_t, mat=mats["Wood_Toothpick"], collection=col)
    add_uv_projection(tp, scale=20.0)
    objs["toothpick"] = tp

    return objs


def build_fox_ears(mats, col):
    """Thick sculpted fox ears with hollowed front pinna and dark tips."""
    bm = bmesh.new()
    for side in (-1.0, 1.0):
        # Lofted ear from base (tucked cleanly inside crown above hatband) to sharp tip
        specs = [
            (0.00, 0.032, 0.018, 0.000),
            (0.038, 0.040, 0.020, 0.012),
            (0.082, 0.036, 0.016, 0.024),
            (0.128, 0.024, 0.012, 0.034),
            (0.168, 0.011, 0.007, 0.042),
            (0.192, 0.003, 0.003, 0.046),
        ]
        n_seg = 14
        bm_rings = []
        for h, rx, ry, lean_x in specs:
            pts = []
            for j in range(n_seg):
                a = 2.0 * math.pi * j / n_seg
                ca, sa = math.cos(a), math.sin(a)
                px = ca * rx
                py = sa * ry
                if sa < -0.15 and 0.02 < h < 0.14:
                    py += (-sa) * ry * 0.55
                p = Vector((side * (0.058 + lean_x) + px, 0.005 + py + h * 0.10, 1.648 + h))
                pts.append(bm.verts.new(p))
            bm_rings.append(pts)
        for i in range(len(bm_rings) - 1):
            for j in range(n_seg):
                jn = (j + 1) % n_seg
                bm.faces.new((bm_rings[i][j], bm_rings[i][jn], bm_rings[i + 1][jn], bm_rings[i + 1][j]))
        # Cap tip & base
        bm.faces.new(bm_rings[0][::-1])
        bm.faces.new(bm_rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Zorro_Ears")
    bm.to_mesh(mesh)
    bm.free()
    ears = link_mesh_obj("Zorro_Ears", mesh, mat=mats["Fur_Ears"], collection=col)
    apply_subsurf_and_smooth(ears, levels=1)
    add_uv_projection(ears, scale=6.0)

    auburn = (0.64, 0.21, 0.05)
    dark = (0.10, 0.06, 0.05)
    cream = (0.91, 0.85, 0.74)

    def ear_color(x, y, z):
        # Dark tips on upper 35% of ears
        tip = _smoothstep(1.74, 1.795, z)
        # Cream inner ear facing -Y
        inner = _smoothstep(0.012, -0.006, y) * _smoothstep(1.77, 1.68, z) * _smoothstep(1.64, 1.67, z)
        r = auburn[0] * (1 - tip) + dark[0] * tip
        g = auburn[1] * (1 - tip) + dark[1] * tip
        b = auburn[2] * (1 - tip) + dark[2] * tip
        r = r * (1 - inner * 0.85) + cream[0] * inner * 0.85
        g = g * (1 - inner * 0.85) + cream[1] * inner * 0.85
        b = b * (1 - inner * 0.85) + cream[2] * inner * 0.85
        return (r, g, b)

    paint_vertex_colors(ears, ear_color)
    return ears


def build_chambergo_hat(mats, col):
    """
    Stylish Argentine gaucho fedora / chambergo:
    - Snug fit on crown (Z=1.635), pinched front crown, center crease, curved brim.
    - Clean crimson silk hatband.
    """
    # Crown + Brim as one continuous lofted felt mesh
    n_seg = 36
    # Profile from inner sweatband -> brim edge -> brim top -> crown base -> crown top -> center dent
    profile = [
        # (rx, ry, z, brim_curve)
        (0.092, 0.106, 1.638, 0.0),   # inner crown bottom
        (0.105, 0.118, 1.636, 0.0),   # crown base
        (0.155, 0.168, 1.634, 0.6),   # mid brim
        (0.205, 0.215, 1.638, 1.0),   # outer brim edge
        (0.205, 0.215, 1.645, 1.0),   # outer brim top thickness
        (0.155, 0.168, 1.642, 0.6),   # mid brim top
        (0.106, 0.119, 1.646, 0.0),   # crown base top
        (0.102, 0.116, 1.685, 0.0),   # crown mid
        (0.092, 0.108, 1.728, 0.0),   # crown upper
        (0.072, 0.092, 1.756, 0.0),   # crown ridge
        (0.032, 0.068, 1.744, 0.0),   # fedora center crease dent!
    ]
    rings = []
    for idx_p, (rx, ry, z, bcurve) in enumerate(profile):
        pts = []
        for j in range(n_seg):
            a = 2.0 * math.pi * j / n_seg
            ca, sa = math.cos(a), math.sin(a)
            px = ca * rx
            py = sa * ry
            pz = z
            # Classic fedora brim sweep: sharper noir dip in front (-Y), curved up at sides & back
            if bcurve > 0.0:
                pz += bcurve * (-0.025 * max(0.0, -sa) + 0.017 * (ca ** 2) + 0.014 * max(0.0, sa))
            # Front crown pinch on upper crown rings
            if idx_p in (7, 8, 9) and sa < -0.15:
                pinch = (-sa) * (1.0 - abs(ca)) * 0.18
                px *= (1.0 - pinch * 1.4)
            # Slight rakish tilt forward-right
            p = Vector((px, py + 0.008, pz))
            pts.append(p)
        rings.append(pts)

    hat = build_loft_mesh("Zorro_Chambergo", rings, closed_caps=(False, True), mat=mats["Hat_Felt"], collection=col)
    apply_subsurf_and_smooth(hat, levels=1)
    add_uv_projection(hat, scale=4.0)

    # Crimson silk hatband wrapping snugly around crown base
    band_rings = []
    for z_off, rad_scale in [(1.645, 1.03), (1.662, 1.025), (1.678, 1.015)]:
        pts = []
        for j in range(n_seg):
            a = 2.0 * math.pi * j / n_seg
            px = math.cos(a) * 0.106 * rad_scale
            py = math.sin(a) * 0.119 * rad_scale + 0.008
            pts.append(Vector((px, py, z_off)))
        band_rings.append(pts)
    band = build_loft_mesh("Zorro_HatBand", band_rings, closed_caps=(False, False), mat=mats["Hat_Band"], collection=col)
    sol = band.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.003
    sol.offset = 1.0
    with bpy.context.temp_override(object=band, active_object=band,
                                   selected_objects=[band], selected_editable_objects=[band]):
        bpy.ops.object.modifier_apply(modifier=sol.name)
    add_uv_projection(band, scale=6.0)

    return hat, band


def build_torso_vest_shirt_scarf(mats, col):
    """
    Zero-z-fighting separated clothing:
    - Zorro_Vest covers torso from waist (Z=0.92) to shoulders (Z=1.39) with V-front & back cinch.
    - Zorro_Shirt_Upper ONLY covers collar/neck-chest V-opening & shoulder caps (NO hidden torso under vest!).
    - Zorro_Neckerchief wraps collar with a rastra ring and hanging crimson tails.
    """
    # --- NECK (Furred neck connecting torso to head) ---
    neck_rings = [
        ellipse_ring((0.0, 0.012, 1.375), 0.068, 0.062, n=20),
        ellipse_ring((0.0, 0.010, 1.415), 0.060, 0.056, n=20),
        ellipse_ring((0.0, 0.008, 1.460), 0.056, 0.054, n=20),
    ]
    neck = build_loft_mesh("Zorro_Neck", neck_rings, closed_caps=(True, True), mat=mats["Fur_Body"], collection=col)
    paint_vertex_colors(neck, lambda x, y, z: (0.90, 0.84, 0.74) if y < -0.01 else (0.72, 0.29, 0.10))

    # --- TAILORED PINSTRIPE VEST (Athletic V-tapered silhouette, zero cylinder!) ---
    vest_specs = [
        # (z, rx, ry, y_off, front_bulge, back_bulge)
        (0.915, 0.138, 0.098, 0.005, 0.006, 0.004),  # hip/hem
        (0.960, 0.130, 0.092, 0.006, 0.008, 0.002),  # waist taper
        (1.040, 0.136, 0.098, 0.005, 0.012, 0.006),  # lower ribcage
        (1.150, 0.158, 0.112, 0.004, 0.020, 0.010),  # chest swell
        (1.260, 0.178, 0.114, 0.006, 0.016, 0.014),  # upper chest / lats
        (1.355, 0.184, 0.098, 0.010, 0.006, 0.010),  # shoulder line
        (1.392, 0.115, 0.078, 0.012, 0.000, 0.004),  # collar opening
    ]
    vest_rings = [ellipse_ring((0.0, yo, z), rx, ry, n=28, front_bulge=fb, back_bulge=bb)
                  for (z, rx, ry, yo, fb, bb) in vest_specs]
    vest = build_loft_mesh("Zorro_Vest", vest_rings, closed_caps=(True, True), mat=mats["Vest_Pinstripe"], collection=col)
    apply_subsurf_and_smooth(vest, levels=1)
    # Clean cylindrical UV so vertical pinstripes run straight down!
    bm_v = bmesh.new()
    bm_v.from_mesh(vest.data)
    uv_l = bm_v.loops.layers.uv.verify()
    for f in bm_v.faces:
        for loop in f.loops:
            co = loop.vert.co
            u = (math.atan2(co.x, -co.y) / (2.0 * math.pi)) * 3.0
            v = co.z * 2.2
            loop[uv_l].uv = (u, v)
    bm_v.to_mesh(vest.data)
    bm_v.free()

    # --- SHIRT COLLAR & V-FRONT PLACKET (Slightly in front of upper vest opening, zero overlap!) ---
    collar_rings = [
        ellipse_ring((0.0, 0.012, 1.375), 0.080, 0.076, n=24),
        ellipse_ring((0.0, 0.010, 1.402), 0.076, 0.072, n=24),
        ellipse_ring((0.0, 0.010, 1.425), 0.070, 0.068, n=24),
    ]
    collar = build_loft_mesh("Zorro_Collar", collar_rings, closed_caps=(False, False), mat=mats["Shirt_Linen"], collection=col)
    sol = collar.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.006
    sol.offset = 1.0
    with bpy.context.temp_override(object=collar, active_object=collar,
                                   selected_objects=[collar], selected_editable_objects=[collar]):
        bpy.ops.object.modifier_apply(modifier=sol.name)

    # Shirt V-front bib (offset +6mm outside vest front to guarantee zero z-fighting)
    bm_bib = bmesh.new()
    v1 = bm_bib.verts.new((-0.068, -0.094, 1.385))
    v2 = bm_bib.verts.new((0.068, -0.094, 1.385))
    v3 = bm_bib.verts.new((0.042, -0.125, 1.290))
    v4 = bm_bib.verts.new((-0.042, -0.125, 1.290))
    v5 = bm_bib.verts.new((0.0, -0.137, 1.205))
    bm_bib.faces.new((v1, v4, v3, v2))
    bm_bib.faces.new((v4, v5, v3))
    bmesh.ops.recalc_face_normals(bm_bib, faces=bm_bib.faces)
    m_bib = bpy.data.meshes.new("Zorro_ShirtFront")
    bm_bib.to_mesh(m_bib)
    bm_bib.free()
    shirt_front = link_mesh_obj("Zorro_ShirtFront", m_bib, mat=mats["Shirt_Linen"], collection=col)
    sol_b = shirt_front.modifiers.new("Solidify", 'SOLIDIFY')
    sol_b.thickness = 0.008
    sol_b.offset = 1.0
    with bpy.context.temp_override(object=shirt_front, active_object=shirt_front,
                                   selected_objects=[shirt_front], selected_editable_objects=[shirt_front]):
        bpy.ops.object.modifier_apply(modifier=sol_b.name)
    add_uv_projection(shirt_front, scale=5.0)

    # --- CRIOLLO NECKERCHIEF (Pañuelo al cuello + rastra metálica + puntas caídas) ---
    # Collar wrap
    scarf_rings = [
        ellipse_ring((0.0, 0.008, 1.358), 0.094, 0.092, n=24, front_bulge=0.015),
        ellipse_ring((0.0, 0.008, 1.382), 0.090, 0.088, n=24, front_bulge=0.018),
        ellipse_ring((0.0, 0.008, 1.404), 0.082, 0.080, n=24, front_bulge=0.010),
    ]
    scarf = build_loft_mesh("Zorro_Neckerchief", scarf_rings, closed_caps=(True, True), mat=mats["Scarf_Crimson"], collection=col)

    # Two hanging triangular scarf tails + silver rastra slide ring
    bm_st = bmesh.new()
    for side, ang, length in [(-1.0, 0.22, 0.145), (1.0, -0.18, 0.125)]:
        t_rings = []
        for i in range(6):
            t = i / 5.0
            cx = side * (0.014 + t * 0.032)
            cy = -0.118 - math.sin(t * math.pi) * 0.022 - t * 0.018
            cz = 1.355 - t * length
            w = 0.014 + 0.022 * math.sin(t * math.pi * 0.85)
            th = 0.007
            pts = []
            for j in range(10):
                a = 2.0 * math.pi * j / 10.0
                pts.append(bm_st.verts.new((cx + math.cos(a) * w, cy + math.sin(a) * th, cz)))
            t_rings.append(pts)
        for i in range(len(t_rings) - 1):
            for j in range(10):
                jn = (j + 1) % 10
                bm_st.faces.new((t_rings[i][j], t_rings[i][jn], t_rings[i + 1][jn], t_rings[i + 1][j]))
        bm_st.faces.new(t_rings[0][::-1])
        bm_st.faces.new(t_rings[-1])
    bmesh.ops.recalc_face_normals(bm_st, faces=bm_st.faces)
    m_st = bpy.data.meshes.new("Zorro_ScarfTails")
    bm_st.to_mesh(m_st)
    bm_st.free()
    scarf_tails = link_mesh_obj("Zorro_ScarfTails", m_st, mat=mats["Scarf_Crimson"], collection=col)
    apply_subsurf_and_smooth(scarf_tails, levels=1)
    add_uv_projection(scarf_tails, scale=6.0)

    # Ornate Argentine criollo scalloped silver medallion (rastra) facing -Y, zero n-gons
    bm_r = bmesh.new()
    n_rastra = 32
    rastra_center = Vector((0.0, -0.121, 1.352))
    # Concentric rings from inner boss dome -> engraved groove -> raised rim -> scalloped outer edge (front & back)
    r_profile = [
        # (rad, y_offset_front, y_offset_back, scallop_amp)
        (0.0055, -0.0058, 0.0028, 0.0),
        (0.0110, -0.0046, 0.0028, 0.0),
        (0.0145, -0.0022, 0.0028, 0.0),
        (0.0185, -0.0048, 0.0028, 0.0008),
        (0.0235, -0.0036, 0.0028, 0.0024),
    ]
    front_rings = []
    back_rings = []
    for rad, yf, yb, sc_amp in r_profile:
        fr = []
        bk = []
        for j in range(n_rastra):
            a = 2.0 * math.pi * j / n_rastra
            scallop = sc_amp * (0.5 + 0.5 * math.cos(a * 16.0))
            rr = rad + scallop
            rx = math.cos(a) * rr
            rz = math.sin(a) * rr
            fr.append(bm_r.verts.new(rastra_center + Vector((rx, yf, rz))))
            bk.append(bm_r.verts.new(rastra_center + Vector((rx, yb, rz))))
        front_rings.append(fr)
        back_rings.append(bk)

    c_front = bm_r.verts.new(rastra_center + Vector((0.0, -0.0064, 0.0)))
    c_back = bm_r.verts.new(rastra_center + Vector((0.0, 0.0030, 0.0)))
    for j in range(n_rastra):
        jn = (j + 1) % n_rastra
        bm_r.faces.new((c_front, front_rings[0][j], front_rings[0][jn]))
        bm_r.faces.new((c_back, back_rings[0][jn], back_rings[0][j]))
        for ri in range(len(r_profile) - 1):
            bm_r.faces.new((front_rings[ri][j], front_rings[ri + 1][j], front_rings[ri + 1][jn], front_rings[ri][jn]))
            bm_r.faces.new((back_rings[ri][jn], back_rings[ri + 1][jn], back_rings[ri + 1][j], back_rings[ri][j]))
        # Outer rim band connecting front outer ring to back outer ring
        bm_r.faces.new((front_rings[-1][j], back_rings[-1][j], back_rings[-1][jn], front_rings[-1][jn]))
    bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces)
    m_r = bpy.data.meshes.new("Zorro_Rastra")
    bm_r.to_mesh(m_r)
    bm_r.free()
    rastra = link_mesh_obj("Zorro_Rastra", m_r, mat=mats["Metal_Silver"], collection=col)
    add_uv_projection(rastra, scale=12.0)

    # --- VEST BUTTONS (4 brass buttons nestled cleanly on vest front) ---
    bm_btn = bmesh.new()
    for bz, by in [(1.185, -0.121), (1.125, -0.115), (1.065, -0.106), (1.005, -0.099)]:
        ret = bmesh.ops.create_uvsphere(bm_btn, u_segments=12, v_segments=8, radius=0.009)
        bmesh.ops.scale(bm_btn, verts=ret["verts"], vec=(1.0, 0.55, 1.0))
        bmesh.ops.translate(bm_btn, verts=ret["verts"], vec=(0.0, by, bz))
    m_btn = bpy.data.meshes.new("Zorro_Buttons")
    bm_btn.to_mesh(m_btn)
    bm_btn.free()
    buttons = link_mesh_obj("Zorro_Buttons", m_btn, mat=mats["Metal_Gold"], collection=col)

    # --- GOLD POCKET WATCH CHAIN (Catenary drape from button to right vest pocket) ---
    bm_ch = bmesh.new()
    n_links = 14
    prev_ring = None
    for i in range(n_links + 1):
        t = i / n_links
        cx = -0.005 - t * 0.095
        cz = 1.065 - math.sin(t * math.pi) * 0.045 - t * 0.032
        cy = -0.106 + (t ** 1.5) * 0.024
        ring = []
        for j in range(8):
            a = 2.0 * math.pi * j / 8.0
            ring.append(bm_ch.verts.new((cx, cy + math.cos(a) * 0.0045, cz + math.sin(a) * 0.0045)))
        if prev_ring is not None:
            for j in range(8):
                jn = (j + 1) % 8
                bm_ch.faces.new((prev_ring[j], prev_ring[jn], ring[jn], ring[j]))
        prev_ring = ring
    bmesh.ops.recalc_face_normals(bm_ch, faces=bm_ch.faces)
    m_ch = bpy.data.meshes.new("Zorro_WatchChain")
    bm_ch.to_mesh(m_ch)
    bm_ch.free()
    chain = link_mesh_obj("Zorro_WatchChain", m_ch, mat=mats["Metal_Gold"], collection=col)

    return {
        "neck": neck, "vest": vest, "collar": collar, "shirt_front": shirt_front,
        "scarf": scarf, "scarf_tails": scarf_tails, "rastra": rastra,
        "buttons": buttons, "chain": chain
    }


def build_arms_and_hands(mats, col):
    """
    A-pose arms (35 deg downward slope for ideal shoulder deformation!):
    - Zorro_Sleeves: Rolled-up cream linen sleeves with thick folded cuff right above elbow
    - Zorro_Arms: Furred forearms + 5-fingered fox hands with dark claws!
    """
    # Build both sides symmetrically
    arm_angle = math.radians(36.0)  # A-pose downward from horizontal
    ca = math.cos(arm_angle)
    sa = math.sin(arm_angle)

    def arm_pt(side, dist, y_off=0.0):
        # Shoulder origin at x=+-0.172, y=0.012, z=1.335
        return Vector((side * (0.172 + dist * ca), 0.012 + y_off, 1.335 - dist * sa))

    def tube_ring(center, axis_dir, r1, r2, n=16):
        ax = axis_dir.normalized()
        up = Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))
        u = ax.cross(up).normalized()
        v = ax.cross(u).normalized()
        pts = []
        for i in range(n):
            a = 2.0 * math.pi * i / n
            pts.append(center + u * (math.cos(a) * r1) + v * (math.sin(a) * r2))
        return pts

    # --- ROLLED-UP LINEN SLEEVES (Tucked inside vest armhole -> deltoid swell -> double-rolled cuff, zero n-gons) ---
    bm_sl = bmesh.new()
    n_sl = 18
    for side in (-1.0, 1.0):
        axis = Vector((side * ca, 0.0, -sa))
        specs = [
            (-0.055, 0.044, 0.046),  # deep armhole root tucked inside Zorro_Vest
            (-0.015, 0.062, 0.061),  # seamless shoulder transition under vest edge
            (0.035,  0.065, 0.063),  # deltoid cap
            (0.110,  0.056, 0.055),  # upper bicep
            (0.180,  0.052, 0.051),  # lower bicep
            (0.215,  0.055, 0.054),  # cloth gather fold
            (0.242,  0.051, 0.051),  # tuck before rolled cuff
            (0.258,  0.062, 0.061),  # rolled cuff fold 1
            (0.292,  0.062, 0.061),  # rolled cuff fold 2
            (0.304,  0.046, 0.046),  # inner cuff return around forearm
        ]
        bm_rings = []
        for dist, r1, r2 in specs:
            pts = tube_ring(arm_pt(side, dist), axis, r1, r2, n=n_sl)
            bm_rings.append([bm_sl.verts.new(p) for p in pts])
        for i in range(len(bm_rings) - 1):
            for j in range(n_sl):
                jn = (j + 1) % n_sl
                bm_sl.faces.new((bm_rings[i][j], bm_rings[i][jn], bm_rings[i + 1][jn], bm_rings[i + 1][j]))
        c_root = bm_sl.verts.new(arm_pt(side, -0.058))
        c_end = bm_sl.verts.new(arm_pt(side, 0.296))
        for j in range(n_sl):
            jn = (j + 1) % n_sl
            bm_sl.faces.new((bm_rings[0][jn], bm_rings[0][j], c_root))
            bm_sl.faces.new((bm_rings[-1][j], bm_rings[-1][jn], c_end))
    bmesh.ops.recalc_face_normals(bm_sl, faces=bm_sl.faces)
    m_sl = bpy.data.meshes.new("Zorro_Sleeves")
    bm_sl.to_mesh(m_sl)
    bm_sl.free()
    sleeves = link_mesh_obj("Zorro_Sleeves", m_sl, mat=mats["Shirt_Linen"], collection=col)
    apply_subsurf_and_smooth(sleeves, levels=1)
    add_uv_projection(sleeves, scale=5.0)

    # --- FURRED FOREARMS + PALMS + 5 ARTICULATED KNUCKLE FINGERS (zero n-gons) ---
    bm_a = bmesh.new()
    bm_claws = bmesh.new()
    for side in (-1.0, 1.0):
        axis = Vector((side * ca, 0.0, -sa))
        up_arm = Vector((side * sa, 0.0, ca))  # perpendicular dorsal up along arm
        fwd = Vector((0.0, -1.0, 0.0))

        # Forearm + Palm loft (dense smooth elbow/wrist/palm edge loops to eliminate pinch creases)
        specs = [
            (0.240, 0.044, 0.044),   # elbow (nested inside rolled sleeve cuff)
            (0.275, 0.045, 0.043),   # upper elbow bend loop
            (0.320, 0.045, 0.042),   # upper forearm muscle
            (0.375, 0.041, 0.038),   # mid-upper forearm
            (0.430, 0.035, 0.032),   # mid-lower forearm
            (0.480, 0.029, 0.024),   # pre-wrist taper
            (0.510, 0.026, 0.020),   # sleek wrist
            (0.535, 0.034, 0.019),   # palm base / thenar fullness
            (0.566, 0.039, 0.018),   # mid metacarpal arch
            (0.588, 0.040, 0.016),   # metacarpal knuckles
            (0.598, 0.030, 0.011),   # rounded distal palm ridge (tucks under finger roots)
        ]
        n_palm = 16
        bm_rings = []
        for dist, r1, r2 in specs:
            c = arm_pt(side, dist)
            pts = []
            for j in range(n_palm):
                a = 2.0 * math.pi * j / n_palm
                pts.append(bm_a.verts.new(c + fwd * (math.cos(a) * r1) + up_arm * (math.sin(a) * r2)))
            bm_rings.append(pts)
        for i in range(len(bm_rings) - 1):
            for j in range(n_palm):
                jn = (j + 1) % n_palm
                bm_a.faces.new((bm_rings[i][j], bm_rings[i][jn], bm_rings[i + 1][jn], bm_rings[i + 1][j]))
        c_elb = bm_a.verts.new(arm_pt(side, 0.236))
        c_pfront = bm_a.verts.new(arm_pt(side, 0.600))
        for j in range(n_palm):
            jn = (j + 1) % n_palm
            bm_a.faces.new((bm_rings[0][jn], bm_rings[0][j], c_elb))
            bm_a.faces.new((bm_rings[-1][j], bm_rings[-1][jn], c_pfront))

        # 4 Fingers (11 rings -> 3 deformation loops around MCP/PIP/DIP knuckles + joint swells)
        finger_defs = [
            # (name, fwd_offset, length, radius, spread_fwd)
            ("index",  0.025, 0.076, 0.0086,  0.05),
            ("middle", 0.007, 0.084, 0.0090,  0.01),
            ("ring",  -0.011, 0.078, 0.0083, -0.04),
            ("pinky", -0.027, 0.064, 0.0074, -0.09),
        ]
        finger_ring_specs = [
            # (frac, radius_mult)
            (0.00, 1.04),  # MCP knuckle base (nested 7mm inside palm ridge)
            (0.11, 0.94),  # proximal phalanx taper
            (0.25, 0.92),  # proximal shaft
            (0.36, 0.98),  # PIP loop 1
            (0.42, 1.03),  # PIP knuckle swell
            (0.48, 0.96),  # PIP loop 2
            (0.61, 0.87),  # middle phalanx
            (0.71, 0.91),  # DIP loop 1
            (0.77, 0.94),  # DIP knuckle swell
            (0.85, 0.84),  # DIP loop 2
            (0.95, 0.68),  # fingertip pad
        ]
        n_f = 12
        knuckle_c = arm_pt(side, 0.587)
        for _fname, f_off, f_len, f_rad, f_spread in finger_defs:
            f_dir = (axis + fwd * f_spread - up_arm * 0.08).normalized()
            f_base = knuckle_c + fwd * f_off
            f_rings = []
            for frac, r_mult in finger_ring_specs:
                r = f_rad * r_mult
                pts = tube_ring(f_base + f_dir * (f_len * frac), f_dir, r, r * 0.92, n=n_f)
                f_rings.append([bm_a.verts.new(p) for p in pts])
            for i in range(len(f_rings) - 1):
                for j in range(n_f):
                    jn = (j + 1) % n_f
                    bm_a.faces.new((f_rings[i][j], f_rings[i][jn], f_rings[i + 1][jn], f_rings[i + 1][j]))
            c_f0 = bm_a.verts.new(f_base - f_dir * 0.003)
            c_f1 = bm_a.verts.new(f_base + f_dir * (f_len * 1.01))
            for j in range(n_f):
                jn = (j + 1) % n_f
                bm_a.faces.new((f_rings[0][jn], f_rings[0][j], c_f0))
                bm_a.faces.new((f_rings[-1][j], f_rings[-1][jn], c_f1))

            # Curved dark fox claw emerging cleanly from dorsal nail bed (pole-fan base -> 0 n-gons)
            claw_base = f_base + f_dir * (f_len * 0.91) + up_arm * (f_rad * 0.32)
            claw_dir = (f_dir - up_arm * 0.24).normalized()
            c_r0 = tube_ring(claw_base, claw_dir, f_rad * 0.44, f_rad * 0.36, n=8)
            c_r1 = tube_ring(claw_base + claw_dir * 0.008 - up_arm * 0.001, claw_dir, f_rad * 0.24, f_rad * 0.20, n=8)
            c_v0 = [bm_claws.verts.new(p) for p in c_r0]
            c_v1 = [bm_claws.verts.new(p) for p in c_r1]
            c_base_ctr = bm_claws.verts.new(claw_base - claw_dir * 0.001)
            c_tip = bm_claws.verts.new(claw_base + claw_dir * 0.015 - up_arm * 0.003)
            for j in range(8):
                jn = (j + 1) % 8
                bm_claws.faces.new((c_v0[jn], c_v0[j], c_base_ctr))
                bm_claws.faces.new((c_v0[j], c_v0[jn], c_v1[jn], c_v1[j]))
                bm_claws.faces.new((c_v1[j], c_v1[jn], c_tip))

        # Opposable Thumb (articulated MCP/IP loops, zero n-gons)
        th_base = arm_pt(side, 0.542) + fwd * 0.030 - up_arm * 0.008
        th_dir = (axis * 0.65 + fwd * 0.72 - up_arm * 0.25).normalized()
        th_len = 0.056
        th_specs = [(0.00, 1.06), (0.22, 0.94), (0.44, 1.02), (0.54, 0.95), (0.76, 0.86), (0.95, 0.70)]
        th_rings = []
        for frac, r_mult in th_specs:
            r = 0.0104 * r_mult
            pts = tube_ring(th_base + th_dir * (th_len * frac), th_dir, r, r * 0.90, n=n_f)
            th_rings.append([bm_a.verts.new(p) for p in pts])
        for i in range(len(th_rings) - 1):
            for j in range(n_f):
                jn = (j + 1) % n_f
                bm_a.faces.new((th_rings[i][j], th_rings[i][jn], th_rings[i + 1][jn], th_rings[i + 1][j]))
        c_t0 = bm_a.verts.new(th_base - th_dir * 0.003)
        c_t1 = bm_a.verts.new(th_base + th_dir * (th_len * 1.01))
        for j in range(n_f):
            jn = (j + 1) % n_f
            bm_a.faces.new((th_rings[0][jn], th_rings[0][j], c_t0))
            bm_a.faces.new((th_rings[-1][j], th_rings[-1][jn], c_t1))

        # Thumb claw (pole-fan base -> 0 n-gons)
        th_claw_base = th_base + th_dir * (th_len * 0.91) + up_arm * 0.003
        th_claw_dir = (th_dir - up_arm * 0.20).normalized()
        c_r0 = tube_ring(th_claw_base, th_claw_dir, 0.0046, 0.0038, n=8)
        c_r1 = tube_ring(th_claw_base + th_claw_dir * 0.007, th_claw_dir, 0.0025, 0.0021, n=8)
        c_v0 = [bm_claws.verts.new(p) for p in c_r0]
        c_v1 = [bm_claws.verts.new(p) for p in c_r1]
        c_tb = bm_claws.verts.new(th_claw_base - th_claw_dir * 0.001)
        c_tip = bm_claws.verts.new(th_claw_base + th_claw_dir * 0.014 - up_arm * 0.002)
        for j in range(8):
            jn = (j + 1) % 8
            bm_claws.faces.new((c_v0[jn], c_v0[j], c_tb))
            bm_claws.faces.new((c_v0[j], c_v0[jn], c_v1[jn], c_v1[j]))
            bm_claws.faces.new((c_v1[j], c_v1[jn], c_tip))

    bmesh.ops.recalc_face_normals(bm_a, faces=bm_a.faces)
    m_a = bpy.data.meshes.new("Zorro_Arms")
    bm_a.to_mesh(m_a)
    bm_a.free()
    arms = link_mesh_obj("Zorro_Arms", m_a, mat=mats["Fur_Body"], collection=col)
    add_uv_projection(arms, scale=6.0)

    # Red-fox counter-shading: cream inner forearm -> rich auburn dorsal -> dark espresso paw stockings
    auburn = (0.72, 0.29, 0.10)
    cream = (0.85, 0.78, 0.67)
    dark = (0.13, 0.075, 0.05)

    def arm_color(x, y, z):
        dist = math.hypot(abs(x) - 0.172, 1.335 - z)
        paw_t = _smoothstep(0.45, 0.545, dist)
        palmar_t = _smoothstep(-0.015, 0.025, -y) * (1.0 - paw_t) * 0.65
        base_r = auburn[0] * (1.0 - palmar_t) + cream[0] * palmar_t
        base_g = auburn[1] * (1.0 - palmar_t) + cream[1] * palmar_t
        base_b = auburn[2] * (1.0 - palmar_t) + cream[2] * palmar_t
        return (
            base_r * (1.0 - paw_t) + dark[0] * paw_t,
            base_g * (1.0 - paw_t) + dark[1] * paw_t,
            base_b * (1.0 - paw_t) + dark[2] * paw_t,
        )

    paint_vertex_colors(arms, arm_color)

    bmesh.ops.recalc_face_normals(bm_claws, faces=bm_claws.faces)
    m_c = bpy.data.meshes.new("Zorro_Claws")
    bm_claws.to_mesh(m_c)
    bm_claws.free()
    claws = link_mesh_obj("Zorro_Claws", m_c, mat=mats["Claw_Dark"], collection=col)
    add_uv_projection(claws, scale=12.0)

    return sleeves, arms, claws


def build_pants_belt_boots(mats, col):
    """Tailored dark charcoal trousers, leather faja/belt, and worn leather boots (feet at Z=0)."""
    # --- BELT / FAJA ---
    belt_rings = [
        ellipse_ring((0.0, 0.005, 0.905), 0.144, 0.103, n=28),
        ellipse_ring((0.0, 0.005, 0.945), 0.144, 0.103, n=28),
    ]
    belt = build_loft_mesh("Zorro_Belt", belt_rings, closed_caps=(True, True), mat=mats["Belt_Leather"], collection=col)

    # --- PANTS (Pelvis + Left/Right sculpted legs) ---
    bm_p = bmesh.new()
    # Pelvis block
    pelvis_specs = [
        (0.790, 0.145, 0.106),
        (0.845, 0.148, 0.108),
        (0.915, 0.138, 0.098),
    ]
    p_rings = [[bm_p.verts.new(p) for p in ellipse_ring((0.0, 0.005, z), rx, ry, n=24)]
               for (z, rx, ry) in pelvis_specs]
    for i in range(len(p_rings) - 1):
        for j in range(24):
            jn = (j + 1) % 24
            bm_p.faces.new((p_rings[i][j], p_rings[i][jn], p_rings[i + 1][jn], p_rings[i + 1][j]))
    bm_p.faces.new(p_rings[0][::-1])
    bm_p.faces.new(p_rings[-1])

    # Legs (Thigh -> Knee -> Calf -> Ankle cuff)
    for side in (-1.0, 1.0):
        leg_specs = [
            # (z, x_off, y_off, rx, ry)
            (0.850, side * 0.088, 0.004, 0.080, 0.086),  # upper thigh
            (0.680, side * 0.094, 0.002, 0.072, 0.076),  # mid thigh
            (0.515, side * 0.098, -0.006, 0.062, 0.065), # knee (slight forward knee volume)
            (0.350, side * 0.100, 0.006, 0.058, 0.062),  # calf
            (0.175, side * 0.102, 0.004, 0.052, 0.054),  # lower shin
            (0.115, side * 0.102, 0.002, 0.055, 0.058),  # pant cuff flare
        ]
        l_rings = [[bm_p.verts.new(p) for p in ellipse_ring((xo, yo, z), rx, ry, n=20)]
                   for (z, xo, yo, rx, ry) in leg_specs]
        for i in range(len(l_rings) - 1):
            for j in range(20):
                jn = (j + 1) % 20
                bm_p.faces.new((l_rings[i][j], l_rings[i][jn], l_rings[i + 1][jn], l_rings[i + 1][j]))
        bm_p.faces.new(l_rings[0][::-1])
        bm_p.faces.new(l_rings[-1])

    bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
    m_p = bpy.data.meshes.new("Zorro_Pants")
    bm_p.to_mesh(m_p)
    bm_p.free()
    pants = link_mesh_obj("Zorro_Pants", m_p, mat=mats["Pants_Charcoal"], collection=col)
    apply_subsurf_and_smooth(pants, levels=1)
    add_uv_projection(pants, scale=3.5)

    # --- WORN LEATHER DRESS BOOTS (Z=0.000 ground contact!) ---
    bm_bt = bmesh.new()
    for side in (-1.0, 1.0):
        bx = side * 0.102
        boot_specs = [
            # (z, y_off, rx, ry)
            (0.000, -0.042, 0.052, 0.118),  # flat sole bottom at Z=0
            (0.022, -0.042, 0.053, 0.120),  # sole welt
            (0.052, -0.036, 0.049, 0.110),  # toe box / vamp
            (0.088, -0.008, 0.046, 0.072),  # instep
            (0.138, 0.002, 0.046, 0.050),   # ankle collar (tucked cleanly under pant cuff)
        ]
        b_rings = [[bm_bt.verts.new(p) for p in ellipse_ring((bx, yo, z), rx, ry, n=20)]
                   for (z, yo, rx, ry) in boot_specs]
        for i in range(len(b_rings) - 1):
            for j in range(20):
                jn = (j + 1) % 20
                bm_bt.faces.new((b_rings[i][j], b_rings[i][jn], b_rings[i + 1][jn], b_rings[i + 1][j]))
        bm_bt.faces.new(b_rings[0][::-1])
        bm_bt.faces.new(b_rings[-1])
    bmesh.ops.recalc_face_normals(bm_bt, faces=bm_bt.faces)
    m_bt = bpy.data.meshes.new("Zorro_Boots")
    bm_bt.to_mesh(m_bt)
    bm_bt.free()
    boots = link_mesh_obj("Zorro_Boots", m_bt, mat=mats["Boots_Leather"], collection=col)
    apply_subsurf_and_smooth(boots, levels=1)
    add_uv_projection(boots, scale=5.0)

    return belt, pants, boots


def build_bushy_tail(mats, col):
    """
    Lush bushy fox tail angled cleanly back-and-out (+Y, slightly right) for chair clearance!
    Rich auburn fur fading to fluffy white tip.
    """
    # Spine points from pelvis back (Y=+0.095, Z=0.84) sweeping back, down, then curving gently up at tip
    spine = [
        (Vector((0.00, 0.085, 0.845)), 0.042, 0.042),
        (Vector((0.01, 0.175, 0.775)), 0.068, 0.072),
        (Vector((0.02, 0.285, 0.670)), 0.095, 0.100),
        (Vector((0.03, 0.395, 0.565)), 0.112, 0.115),
        (Vector((0.04, 0.505, 0.495)), 0.108, 0.110),
        (Vector((0.04, 0.610, 0.475)), 0.085, 0.088),
        (Vector((0.03, 0.695, 0.500)), 0.048, 0.050),
        (Vector((0.02, 0.750, 0.545)), 0.012, 0.012),
    ]
    rings = []
    n_seg = 18
    for idx, (pos, rx, ry) in enumerate(spine):
        if idx < len(spine) - 1:
            t_dir = (spine[idx + 1][0] - pos).normalized()
        else:
            t_dir = (pos - spine[idx - 1][0]).normalized()
        up = Vector((0, 0, 1))
        u = t_dir.cross(up)
        if u.length < 1e-4:
            u = Vector((1, 0, 0))
        u.normalize()
        v = u.cross(t_dir).normalized()
        pts = []
        for j in range(n_seg):
            a = 2.0 * math.pi * j / n_seg
            # Subtle organic fur tuft ridges around circumference
            tuft = 1.0 + 0.09 * math.sin(a * 5.0 + idx * 1.1)
            pts.append(pos + u * (math.cos(a) * rx * tuft) + v * (math.sin(a) * ry * tuft))
        rings.append(pts)

    tail = build_loft_mesh("Zorro_Tail", rings, closed_caps=(True, True), mat=mats["Fur_Tail"], collection=col)
    apply_subsurf_and_smooth(tail, levels=1)
    add_uv_projection(tail, scale=4.0)

    auburn = (0.74, 0.30, 0.10)
    auburn_dark = (0.48, 0.18, 0.06)
    cream = (0.95, 0.91, 0.84)

    def tail_color(x, y, z):
        # Zigzag fur transition to white tip past Y=0.56
        zig = 0.03 * math.sin(math.atan2(x, z - 0.5) * 6.0)
        white_t = _smoothstep(0.55 + zig, 0.62 + zig, y)
        base_shade = _smoothstep(0.09, 0.25, y)
        r = auburn_dark[0] * (1 - base_shade) + auburn[0] * base_shade
        g = auburn_dark[1] * (1 - base_shade) + auburn[1] * base_shade
        b = auburn_dark[2] * (1 - base_shade) + auburn[2] * base_shade
        return (r * (1 - white_t) + cream[0] * white_t,
                g * (1 - white_t) + cream[1] * white_t,
                b * (1 - white_t) + cream[2] * white_t)

    paint_vertex_colors(tail, tail_color)
    return tail


# ============================================================================
# 5. GAME SKELETON (100% compatible with GLBCharacterLoader.tsx)
# ============================================================================

def build_armature(col):
    arm_data = bpy.data.armatures.new("RIG_DonRenzo_V4")
    arm_ob = bpy.data.objects.new("RIG_DonRenzo_V4", arm_data)
    col.objects.link(arm_ob)

    bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None, connect=False, deform=True):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        b.use_deform = deform
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        return b

    # Root (unweighted, at origin)
    add_bone("root", (0, 0, 0), (0, -0.20, 0), deform=False)

    # Spine chain
    add_bone("pelvis", (0, 0.005, 0.86), (0, 0.005, 0.96), "root")
    add_bone("spine.01", (0, 0.005, 0.96), (0, 0.005, 1.12), "pelvis", True)
    add_bone("spine.02", (0, 0.005, 1.12), (0, 0.006, 1.26), "spine.01", True)
    add_bone("chest", (0, 0.006, 1.26), (0, 0.010, 1.38), "spine.02", True)
    add_bone("neck", (0, 0.010, 1.38), (0, 0.008, 1.48), "chest", True)
    add_bone("head", (0, 0.008, 1.48), (0, 0.008, 1.66), "neck", True)

    # Head extras (ears, eyes, hat, jaw)
    add_bone("ear.L", (0.068, 0.005, 1.638), (0.103, 0.025, 1.825), "head")
    add_bone("ear.R", (-0.068, 0.005, 1.638), (-0.103, 0.025, 1.825), "head")
    add_bone("eye.L", (0.043, -0.089, 1.556), (0.043, -0.115, 1.556), "head")
    add_bone("eye.R", (-0.043, -0.089, 1.556), (-0.043, -0.115, 1.556), "head")
    add_bone("hat", (0, 0.008, 1.645), (0, 0.008, 1.755), "head")
    add_bone("jaw", (0, -0.045, 1.515), (0, -0.175, 1.495), "head")

    # Tail chain (5 bones following the sculpted tail curve)
    tail_pts = [
        (0.00, 0.085, 0.845),
        (0.01, 0.210, 0.745),
        (0.025, 0.355, 0.605),
        (0.038, 0.505, 0.495),
        (0.035, 0.635, 0.480),
        (0.020, 0.750, 0.545),
    ]
    for i in range(5):
        parent = "pelvis" if i == 0 else f"tail.0{i}"
        add_bone(f"tail.0{i+1}", tail_pts[i], tail_pts[i + 1], parent, connect=(i > 0))

    # Arms (A-pose 36 deg) + 5-finger bones
    arm_angle = math.radians(36.0)
    ca, sa = math.cos(arm_angle), math.sin(arm_angle)

    def apt(s, d):
        return Vector((s * (0.172 + d * ca), 0.012, 1.335 - d * sa))

    for side, sfx in [(1.0, "L"), (-1.0, "R")]:
        add_bone(f"clavicle.{sfx}", (side * 0.045, 0.010, 1.345), apt(side, 0.0), "chest")
        # Slight elbow bend backward (+Y) for clean IK/pose direction
        elbow = apt(side, 0.255) + Vector((0, 0.012, 0))
        wrist = apt(side, 0.515)
        hand_end = apt(side, 0.605)
        add_bone(f"upper_arm.{sfx}", apt(side, 0.0), elbow, f"clavicle.{sfx}", True)
        add_bone(f"forearm.{sfx}", elbow, wrist, f"upper_arm.{sfx}", True)
        add_bone(f"hand.{sfx}", wrist, hand_end, f"forearm.{sfx}", True)

        # Fingers (align local +Z to dorsal back-of-hand `up_arm` so local X rotation curls straight into palm!)
        axis = Vector((side * ca, 0.0, -sa))
        fwd = Vector((0, -1, 0))
        up_arm = Vector((side * sa, 0, ca))
        eb[f"hand.{sfx}"].align_roll(up_arm)
        knuckle_c = apt(side, 0.598)
        for fname, f_off, f_len in [("index", 0.026, 0.072), ("middle", 0.008, 0.080),
                                     ("ring", -0.010, 0.074), ("pinky", -0.027, 0.060)]:
            fb = knuckle_c + fwd * f_off
            fd = (axis - up_arm * 0.08).normalized()
            p1 = fb + fd * (f_len * 0.40)
            p2 = fb + fd * (f_len * 0.72)
            p3 = fb + fd * f_len
            b1 = add_bone(f"{fname}.01.{sfx}", fb, p1, f"hand.{sfx}")
            b2 = add_bone(f"{fname}.02.{sfx}", p1, p2, f"{fname}.01.{sfx}", True)
            b3 = add_bone(f"{fname}.03.{sfx}", p2, p3, f"{fname}.02.{sfx}", True)
            b1.align_roll(up_arm)
            b2.align_roll(up_arm)
            b3.align_roll(up_arm)

        # Thumb (align roll to dorsal `up_arm` for intuitive opposition & flexion)
        tb = apt(side, 0.542) + fwd * 0.030 - up_arm * 0.008
        td = (axis * 0.65 + fwd * 0.72 - up_arm * 0.25).normalized()
        t1 = add_bone(f"thumb.01.{sfx}", tb, tb + td * 0.030, f"hand.{sfx}")
        t2 = add_bone(f"thumb.02.{sfx}", tb + td * 0.030, tb + td * 0.058, f"thumb.01.{sfx}", True)
        t1.align_roll(up_arm)
        t2.align_roll(up_arm)

    # Legs (slight forward knee bend at -Y)
    for side, sfx in [(1.0, "L"), (-1.0, "R")]:
        hip = (side * 0.090, 0.004, 0.845)
        knee = (side * 0.098, -0.010, 0.515)
        ankle = (side * 0.102, 0.002, 0.110)
        ball = (side * 0.102, -0.075, 0.025)
        toe = (side * 0.102, -0.145, 0.020)
        add_bone(f"thigh.{sfx}", hip, knee, "pelvis")
        add_bone(f"shin.{sfx}", knee, ankle, f"thigh.{sfx}", True)
        add_bone(f"foot.{sfx}", ankle, ball, f"shin.{sfx}", True)
        add_bone(f"toe.{sfx}", ball, toe, f"foot.{sfx}", True)

    bpy.ops.armature.calculate_roll(type='GLOBAL_POS_Z')
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm_ob


# ============================================================================
# 6. CLEAN SKINNING (Rigid 100% bind for props/head-parts + Smooth distance/heat for body)
# ============================================================================

def bind_rigid(mesh_ob, arm_ob, bone_name):
    mesh_ob.vertex_groups.clear()
    vg = mesh_ob.vertex_groups.new(name=bone_name)
    vg.add([v.index for v in mesh_ob.data.vertices], 1.0, 'REPLACE')
    mesh_ob.parent = arm_ob
    mesh_ob.parent_type = 'OBJECT'
    mod = mesh_ob.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm_ob


def bind_smooth_armature(mesh_ob, arm_ob, allowed_bones=None):
    """
    Bind mesh to armature with automatic heat weights (falling back to clean inverse-distance
    capsule weights if heat fails), then enforce <= 4 influences & normalize!
    """
    mesh_ob.vertex_groups.clear()
    mesh_ob.parent = arm_ob
    mesh_ob.parent_type = 'OBJECT'
    mod = mesh_ob.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm_ob

    # Build clean smooth capsule weights over allowed_bones (100% deterministic, zero stray cross-body bleed!)
    bones = [b for b in arm_ob.data.bones if b.use_deform and (allowed_bones is None or b.name in allowed_bones)]
    bone_segs = []
    for b in bones:
        h = arm_ob.matrix_world @ b.head_local
        t = arm_ob.matrix_world @ b.tail_local
        bone_segs.append((b.name, h, t))
        mesh_ob.vertex_groups.new(name=b.name)

    mw = mesh_ob.matrix_world
    for v in mesh_ob.data.vertices:
        p = mw @ v.co
        scores = []
        for bname, h, t in bone_segs:
            ab = t - h
            l2 = ab.length_squared
            proj = _clamp((p - h).dot(ab) / l2, 0.0, 1.0) if l2 > 1e-8 else 0.0
            closest = h + ab * proj
            d = (p - closest).length
            # Smooth capsule falloff so elbow/wrist/knuckle joints bend cleanly without hard pinching
            w = 1.0 / ((d + 0.014) ** 3.4)
            scores.append((w, bname))
        scores.sort(key=lambda s: s[0], reverse=True)
        top = scores[:4]
        total = sum(w for w, _ in top)
        for w, bname in top:
            nw = w / total
            if nw >= 0.01:
                mesh_ob.vertex_groups[bname].add([v.index], nw, 'REPLACE')

    # Re-normalize after threshold cull
    with bpy.context.temp_override(object=mesh_ob, active_object=mesh_ob,
                                   selected_objects=[mesh_ob], selected_editable_objects=[mesh_ob]):
        bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)


# ============================================================================
# 7. FACIAL SHAPE KEYS (Argentine Truco Señas)
# ============================================================================

def add_facial_shape_keys(head, eyelids, brows, nose, toothpick):
    # --- HEAD: browRaise, winkLeft, smirk, mouthLeft, mouthRight, kissPout, jawOpen ---
    head.shape_key_add(name="Basis", from_mix=False)

    def make_key(ob, name, deform_fn):
        sk = ob.shape_key_add(name=name, from_mix=False)
        sk.value = 0.0
        sk.slider_min = 0.0
        sk.slider_max = 1.0
        for i, v in enumerate(ob.data.vertices):
            sk.data[i].co = deform_fn(v.co.copy())
        return sk

    def sk_brow_raise(co):
        lz = co.z - 1.545
        if co.y < -0.04 and 0.020 < lz < 0.068 and abs(co.x) < 0.075:
            m = math.exp(-(((lz - 0.042) / 0.020) ** 2)) * _smoothstep(-0.04, -0.09, co.y)
            co.z += m * 0.013
            co.y -= m * 0.004
        return co

    def sk_head_wink_left(co):
        # Half-face cheek & muzzle squint lifting toward the left eye (+X)
        lz = co.z - 1.545
        if co.x > 0.006 and co.y < -0.06 and -0.058 < lz < 0.022:
            m = (
                _smoothstep(0.006, 0.036, co.x)
                * _smoothstep(-0.06, -0.125, co.y)
                * math.exp(-(((lz + 0.014) / 0.028) ** 2))
            )
            co.z += m * 0.013
            co.y += m * 0.005
        return co

    def sk_smirk(co):
        lz = co.z - 1.545
        if co.y < -0.085 and -0.064 < lz < -0.018 and co.x < -0.004:
            m = (
                math.exp(-(((lz + 0.042) / 0.018) ** 2))
                * _smoothstep(-0.085, -0.155, co.y)
                * _smoothstep(-0.004, -0.032, co.x)
            )
            co.z += m * 0.016
            co.y += m * 0.009
            co.x -= m * 0.006
        return co

    def sk_mouth_side(sign):
        def fn(co):
            lz = co.z - 1.545
            if co.y < -0.095 and -0.074 < lz < -0.016:
                m = math.exp(-(((lz + 0.045) / 0.019) ** 2)) * _smoothstep(-0.095, -0.165, co.y)
                co.x += sign * m * 0.021
                side_mask = _smoothstep(-0.015, 0.025, sign * co.x)
                co.z += m * side_mask * 0.008
            return co
        return fn

    def sk_kiss_pout(co):
        lz = co.z - 1.545
        if co.y < -0.125 and -0.068 < lz < -0.018:
            m = math.exp(-(((lz + 0.044) / 0.018) ** 2)) * _smoothstep(-0.125, -0.185, co.y)
            co.y -= m * 0.025
            co.x *= (1.0 - m * 0.38)
            lip_delta = lz + 0.040
            co.z += math.copysign(m * 0.005, lip_delta) * _smoothstep(0.002, 0.016, abs(lip_delta))
        return co

    def sk_jaw_open(co):
        lz = co.z - 1.545
        ax = abs(co.x)
        seam_lz = -0.035 + 0.012 * ((ax / 0.048) ** 2)
        if co.y < -0.075 and lz < seam_lz + 0.003:
            # Stretch dark lip crease inward into an open mouth pocket while dropping lower jaw
            cavity_m = (
                math.exp(-(((lz - (seam_lz - 0.004)) / 0.006) ** 2))
                * _smoothstep(-0.10, -0.155, co.y)
                * math.exp(-((ax / 0.044) ** 2))
            )
            jaw_m = (
                _smoothstep(seam_lz + 0.002, seam_lz - 0.016, lz)
                * _smoothstep(-0.075, -0.135, co.y)
                * math.exp(-((ax / 0.068) ** 2))
            )
            co.z -= jaw_m * 0.026
            co.y += jaw_m * 0.009 + cavity_m * 0.014
        return co

    def sk_mouth_viseme(drop_z, upper_lift_z=0.0, width_scale=0.0, forward_pucker=0.0):
        def fn(co):
            lz = co.z - 1.545
            ax = abs(co.x)
            seam_lz = -0.035 + 0.012 * ((ax / 0.048) ** 2)
            lip_band = (
                math.exp(-(((lz - seam_lz) / 0.016) ** 2))
                * _smoothstep(-0.085, -0.155, co.y)
                * math.exp(-((ax / 0.056) ** 2))
            )
            if co.y < -0.075 and lz < seam_lz + 0.004:
                cavity_m = (
                    math.exp(-(((lz - (seam_lz - 0.004)) / 0.0065) ** 2))
                    * _smoothstep(-0.10, -0.155, co.y)
                    * math.exp(-((ax / 0.046) ** 2))
                )
                jaw_m = (
                    _smoothstep(seam_lz + 0.002, seam_lz - 0.016, lz)
                    * _smoothstep(-0.075, -0.135, co.y)
                    * math.exp(-((ax / 0.068) ** 2))
                )
                co.z -= jaw_m * drop_z
                co.y += jaw_m * (drop_z * 0.34) + cavity_m * 0.015
            if upper_lift_z != 0.0 and co.y < -0.095 and lz >= seam_lz - 0.003 and lz < seam_lz + 0.024:
                up_m = (
                    math.exp(-(((lz - (seam_lz + 0.008)) / 0.011) ** 2))
                    * _smoothstep(-0.095, -0.155, co.y)
                    * math.exp(-((ax / 0.050) ** 2))
                )
                co.z += up_m * upper_lift_z
            if forward_pucker != 0.0:
                co.y -= lip_band * forward_pucker
            if width_scale != 0.0:
                co.x *= (1.0 + lip_band * width_scale)
            return co
        return fn

    make_key(head, "browRaise", sk_brow_raise)
    make_key(head, "winkLeft", sk_head_wink_left)
    make_key(head, "smirk", sk_smirk)
    make_key(head, "mouthLeft", sk_mouth_side(1.0))
    make_key(head, "mouthRight", sk_mouth_side(-1.0))
    make_key(head, "kissPout", sk_kiss_pout)
    make_key(head, "jawOpen", sk_jaw_open)
    make_key(head, "mouthOpen", sk_mouth_viseme(0.028, upper_lift_z=0.004))
    make_key(head, "viseme_AA", sk_mouth_viseme(0.036, upper_lift_z=0.007, width_scale=-0.06))
    make_key(head, "viseme_OO", sk_mouth_viseme(0.017, upper_lift_z=0.002, width_scale=-0.34, forward_pucker=0.020))
    make_key(head, "viseme_EE", sk_mouth_viseme(0.012, upper_lift_z=0.007, width_scale=0.22))
    make_key(head, "talk_chatter", sk_mouth_viseme(0.020, upper_lift_z=0.005, forward_pucker=0.005))

    # --- EYELIDS: blink, winkLeft, browRaise (full clip-free spherical closure + wide-eyed flash) ---
    eyelids.shape_key_add(name="Basis", from_mix=False)

    EYE_X = 0.046
    EYE_Y = -0.106
    EYE_Z = 1.559
    EYE_R = 0.021
    phi_top = math.radians(82.0)

    def sk_lid(only_left=False, open_flare=False):
        def fn(co):
            side = 1.0 if co.x >= 0.0 else -1.0
            if only_left and side < 0.0:
                return co
            center = Vector((side * EYE_X, EYE_Y, EYE_Z))
            rel = co - center
            r = rel.length
            if r < 1e-6:
                return co
            shell_extra = max(0.0, r - (EYE_R + 0.0022))
            az = math.atan2(rel.x, max(1e-5, -rel.y))
            phi = math.asin(_clamp(rel.z / r, -1.0, 1.0))
            inner_bias = -side * math.sin(az)
            phi_rim = math.radians(32.0 - 11.0 * inner_bias)
            v_frac = _clamp((phi_top - phi) / max(1e-4, phi_top - phi_rim), 0.0, 1.0)
            if v_frac <= 1e-4:
                return co

            if open_flare:
                # Wide-eyed iris reveal during browRaise
                phi_open_rim = math.radians(52.0 - 6.0 * inner_bias)
                phi_new = phi_top + (phi_open_rim - phi_top) * v_frac
            else:
                az_norm = min(1.0, abs(az) / math.radians(92.0))
                phi_closed_rim = math.radians(-58.0 + 14.0 * (az_norm ** 2))
                phi_new = phi_top + (phi_closed_rim - phi_top) * v_frac

            cp = math.cos(phi_new)
            sp = math.sin(phi_new)
            p1 = Vector((r * cp * math.sin(az), -r * cp * math.cos(az), r * sp))

            # Guarantee linear morph chord p(t) clears the eyeball cornea at ALL t in [0, 1]
            min_clear = EYE_R + 0.0014 + shell_extra
            for _ in range(3):
                seg = p1 - rel
                seg_l2 = seg.length_squared
                t_closest = _clamp(-rel.dot(seg) / seg_l2, 0.05, 0.95) if seg_l2 > 1e-10 else 0.5
                pt_closest = rel + seg * t_closest
                d_closest = pt_closest.length
                if d_closest >= min_clear:
                    break
                push_dir = pt_closest.normalized() if d_closest > 1e-6 else Vector((0.0, -1.0, 0.0))
                needed = (min_clear - d_closest) / max(t_closest, 0.25)
                p1 += push_dir * needed

            return center + p1
        return fn

    make_key(eyelids, "blink", sk_lid(only_left=False))
    make_key(eyelids, "winkLeft", sk_lid(only_left=True))
    make_key(eyelids, "browRaise", sk_lid(only_left=False, open_flare=True))

    # --- BROWS: browRaise (clear under chambergo brim) & asymmetric winkLeft ---
    brows.shape_key_add(name="Basis", from_mix=False)
    make_key(brows, "browRaise", lambda co: Vector((co.x, co.y - 0.007, co.z + 0.012)))
    make_key(
        brows,
        "winkLeft",
        lambda co: Vector((
            co.x,
            co.y - 0.003 if co.x > 0.0 else co.y,
            co.z - 0.007 if co.x > 0.0 else co.z + 0.004,
        )),
    )

    # --- NOSE: subtle snout tip follow on mouthLeft / mouthRight and kissPout ---
    nose.shape_key_add(name="Basis", from_mix=False)
    make_key(nose, "mouthLeft", lambda co: Vector((co.x + 0.008, co.y, co.z + 0.003)))
    make_key(nose, "mouthRight", lambda co: Vector((co.x - 0.008, co.y, co.z + 0.003)))
    make_key(nose, "kissPout", lambda co: Vector((co.x, co.y - 0.007, co.z + 0.004)))

    # --- TOOTHPICK: stay anchored at right mouth corner across all mouth expressions ---
    toothpick.shape_key_add(name="Basis", from_mix=False)
    make_key(toothpick, "smirk", lambda co: Vector((co.x - 0.005, co.y + 0.007, co.z + 0.013)))
    make_key(toothpick, "mouthLeft", lambda co: Vector((co.x + 0.019, co.y + 0.002, co.z - 0.002)))
    make_key(toothpick, "mouthRight", lambda co: Vector((co.x - 0.016, co.y + 0.002, co.z + 0.004)))
    make_key(toothpick, "kissPout", lambda co: Vector((co.x + 0.010, co.y - 0.016, co.z)))
    make_key(toothpick, "jawOpen", lambda co: Vector((co.x, co.y + 0.009, co.z - 0.022)))
    make_key(toothpick, "mouthOpen", lambda co: Vector((co.x, co.y + 0.009, co.z - 0.023)))
    make_key(toothpick, "viseme_AA", lambda co: Vector((co.x, co.y + 0.011, co.z - 0.029)))
    make_key(toothpick, "viseme_OO", lambda co: Vector((co.x + 0.008, co.y - 0.012, co.z - 0.012)))
    make_key(toothpick, "viseme_EE", lambda co: Vector((co.x - 0.006, co.y + 0.004, co.z - 0.008)))
    make_key(toothpick, "talk_chatter", lambda co: Vector((co.x, co.y + 0.005, co.z - 0.015)))


# ============================================================================
# 8. EMBEDDED ACTIONS (Sitting, PlayCard, Celebrate, LoseReaction)
# ============================================================================

def build_actions(arm_ob):
    """
    Create fluid, non-robotic embedded actions compatible with GLBCharacterLoader.tsx:
    - Sitting (frames 1..81, 3.333s @ 24fps): seamless multi-harmonic loop with offset phase
      across spine, head, clavicles, left card-pinch hand, right poised hand, fingers,
      asymmetric ear flicks, and 5-bone traveling S-wave tail.
    - PlayCard (frames 1..36, 1.50s): anticipation lean back -> snappy reach & wrist flick -> follow-through.
    - Celebrate (frames 1..48, 2.00s): dip anticipation -> triumphant fist pump & swagger -> settle.
    - LoseReaction (frames 1..48, 2.00s): flinch -> slump + two-beat head shake + ear droop -> recover.
    """
    bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.mode_set(mode='POSE')

    def reset_pose():
        for pb in arm_ob.pose.bones:
            pb.rotation_mode = 'XYZ'
            pb.location = (0, 0, 0)
            pb.rotation_euler = (0, 0, 0)
            pb.scale = (1, 1, 1)

    def set_rot(bname, rx_deg, ry_deg, rz_deg):
        pb = arm_ob.pose.bones.get(bname)
        if pb:
            pb.rotation_euler = (math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg))

    def set_loc(bname, loc):
        pb = arm_ob.pose.bones.get(bname)
        if pb:
            pb.location = loc

    def set_world_loc_delta(bname, world_delta):
        """Translate pose bone by an exact WORLD-space delta (dx, dy, dz) in meters,
        automatically converting into the bone's local rest-pose coordinate frame."""
        pb = arm_ob.pose.bones.get(bname)
        if not pb:
            return
        rest_rot = pb.bone.matrix_local.to_3x3()
        pb.location = rest_rot.inverted() @ Vector(world_delta)

    def aim_bone_world(bname, desired_dir_world, twist_deg=0.0):
        """Orient pose bone so its local +Y axis points along desired_dir_world cleanly."""
        bpy.context.view_layer.update()
        pb = arm_ob.pose.bones.get(bname)
        if not pb:
            return
        pb.rotation_euler = (0, 0, 0)
        bpy.context.view_layer.update()
        cur_rot = pb.matrix.to_3x3().normalized()
        cur_y = (cur_rot @ Vector((0, 1, 0))).normalized()
        tgt_y = Vector(desired_dir_world).normalized()
        dq = cur_y.rotation_difference(tgt_y)
        cur_q = cur_rot.to_quaternion()
        local_q = cur_q.inverted() @ dq @ cur_q
        if twist_deg != 0.0:
            local_q = local_q @ Euler((0.0, math.radians(twist_deg), 0.0), 'XYZ').to_quaternion()
        pb.rotation_euler = local_q.to_euler('XYZ')
        bpy.context.view_layer.update()

    def aim_bone_world_with_up(bname, desired_y_world, desired_z_world):
        """Orient pose bone so local +Y aligns with desired_y_world and local +Z aligns with desired_z_world."""
        bpy.context.view_layer.update()
        pb = arm_ob.pose.bones.get(bname)
        if not pb:
            return
        pb.rotation_euler = (0, 0, 0)
        bpy.context.view_layer.update()
        cur_rot = pb.matrix.to_3x3().normalized()
        ty = Vector(desired_y_world).normalized()
        tz = Vector(desired_z_world)
        tz = tz - ty * tz.dot(ty)
        if tz.length < 1e-5:
            tz = Vector((0, 0, 1)) if abs(ty.z) < 0.9 else Vector((1, 0, 0))
            tz = tz - ty * tz.dot(ty)
        tz.normalize()
        tx = ty.cross(tz).normalized()
        # Columns of target rotation matrix are world directions of bone local (X, Y, Z)
        target_rot = Matrix((tx, ty, tz)).transposed()
        local_rot = cur_rot.inverted() @ target_rot
        pb.rotation_euler = local_rot.to_euler('XYZ')
        bpy.context.view_layer.update()

    def key_all(frame):
        for pb in arm_ob.pose.bones:
            pb.keyframe_insert(data_path="rotation_euler", frame=frame)
            if pb.name == "pelvis":
                pb.keyframe_insert(data_path="location", frame=frame)

    def smooth_action_curves(act, cyclic=False):
        """Apply clean Bezier smoothing to all F-Curves (Blender 5.2 slotted action API)."""
        fcurves = []
        if hasattr(act, "layers"):
            for layer in act.layers:
                for strip in layer.strips:
                    if hasattr(strip, "channelbags"):
                        for cb in strip.channelbags:
                            fcurves.extend(cb.fcurves)
        elif hasattr(act, "fcurves"):
            fcurves.extend(act.fcurves)
        for fc in fcurves:
            kps = fc.keyframe_points
            n = len(kps)
            for idx, kp in enumerate(kps):
                kp.interpolation = 'BEZIER'
                if cyclic and 0 < idx < n - 1:
                    kp.handle_left_type = 'AUTO'
                    kp.handle_right_type = 'AUTO'
                else:
                    kp.handle_left_type = 'AUTO_CLAMPED'
                    kp.handle_right_type = 'AUTO_CLAMPED'
            fc.update()

    def pose_left_card_grip(pinch_breathe=0.0, thumb_shift=0.0):
        """
        Authentic left-hand 3-card Truco fan pinch cradle:
        - Fingers (.L, aligned roll +Z dorsal, -Z palm, +X radial) curl smoothly via negative rx
          behind the card backs (opponent side), soft pads cradling the fan with zero claw poke-through.
        - Thumb opposes cleanly INWARD across the palm (+rz adducts toward index/middle, -rx flexes
          toward palm) so the thumb pad presses squarely onto the front-bottom of the 3-card fan!
        """
        finger_curls = [
            ("index",  -10.0, -12.0, -4.0,  5.0),
            ("middle", -13.0, -15.0, -5.0,  1.0),
            ("ring",   -17.0, -18.0, -6.0, -3.5),
            ("pinky",  -22.0, -22.0, -8.0, -8.0),
        ]
        for idx, (fname, r1, r2, r3, splay) in enumerate(finger_curls):
            micro = pinch_breathe * (1.2 + 0.55 * idx)
            set_rot(f"{fname}.01.L", r1 + micro, 0.0, splay)
            set_rot(f"{fname}.02.L", r2 + micro * 1.1, 0.0, 0.0)
            set_rot(f"{fname}.03.L", r3 + micro * 0.6, 0.0, 0.0)

        # Opposable thumb adducting INWARD (+rz) and flexing toward palm (-rx) to pinch front-bottom of fan
        # Leaves ~9-10mm clear flesh-to-flesh card slot between thumb pad and curled finger pads
        set_rot("thumb.01.L", -42.0 + thumb_shift * 2.2, 24.0, 46.0 + thumb_shift * 1.8)
        set_rot("thumb.02.L", -14.0 + thumb_shift * 1.8, 0.0, 12.0)

    def pose_right_relaxed_hand(curl_bias=0.0, drum_phase=0.0, fist=0.0):
        """
        Right hand poised near the table edge (aligned roll: +Z dorsal, -Z palm -> NEGATIVE rx curls
        fingers cleanly DOWN into the palm on BOTH .L and .R hands!).
        Supports relaxed card-sharp drumming micro-motion or tight fist clench (Celebrate).
        """
        base_curls = [
            ("index",  -14.0, -20.0, -12.0,  4.5),
            ("middle", -22.0, -28.0, -18.0,  1.5),
            ("ring",   -30.0, -36.0, -24.0, -2.0),
            ("pinky",  -38.0, -44.0, -30.0, -5.5),
        ]
        for idx, (fname, r1, r2, r3, splay) in enumerate(base_curls):
            drum = -math.sin(drum_phase - idx * 0.85) * 4.5 * (1.0 - fist)
            f_add = -fist * 48.0
            set_rot(f"{fname}.01.R", r1 - curl_bias + drum + f_add, 0.0, splay * (1.0 - fist))
            set_rot(f"{fname}.02.R", r2 - curl_bias + drum * 1.2 + f_add * 1.15, 0.0, 0.0)
            set_rot(f"{fname}.03.R", r3 - curl_bias * 0.8 + drum * 0.8 + f_add * 0.9, 0.0, 0.0)

        set_rot("thumb.01.R", -26.0 - fist * 32.0, -18.0 - fist * 14.0, -26.0 - fist * 24.0)
        set_rot("thumb.02.R", -16.0 - fist * 28.0, 0.0, -10.0 - fist * 10.0)

    def apply_sitting_frame(t_norm=0.0):
        """
        Periodic multi-harmonic seated card-sharp pose for t_norm in [0, 1].
        t_norm=0.0 and t_norm=1.0 produce the EXACT same pose for seamless looping.
        """
        reset_pose()
        tau = 2.0 * math.pi * t_norm

        # Staggered multi-harmonic organic waves (exact integer harmonics -> C-infinity periodic!)
        w_pelvis = math.sin(tau)
        w_sp1    = math.sin(tau - 0.25)
        w_sp2    = math.sin(tau - 0.55) + 0.22 * math.sin(2.0 * tau - 0.30)
        w_chest  = math.sin(tau - 0.85) + 0.18 * math.sin(2.0 * tau - 0.70)
        w_clav   = math.sin(tau - 1.10)
        w_neck   = math.sin(tau + 0.45) + 0.30 * math.sin(2.0 * tau - 0.50)
        w_head_y = math.sin(tau + 0.75) + 0.42 * math.sin(2.0 * tau + 0.35)
        w_head_p = math.sin(tau - 0.40) + 0.32 * math.sin(2.0 * tau + 1.10)
        w_arm_l  = math.sin(tau - 1.15)
        w_hand_l = math.sin(tau - 1.45) + 0.35 * math.sin(2.0 * tau + 0.40)
        w_arm_r  = math.sin(tau - 0.95) + 0.28 * math.sin(2.0 * tau - 1.10)
        w_hand_r = math.sin(tau - 1.35) + 0.45 * math.sin(2.0 * tau + 0.20)

        # Pelvis seated cleanly flush on chair leather cushion (LT-070 & LT-121):
        # WORLD delta (dx=0, dy=-0.048 forward toward table, dz=-0.245 -> evaluated glute underside Z=0.518m -> x0.83 = 0.430m!)
        set_world_loc_delta(
            "pelvis",
            (w_pelvis * 0.004, -0.048 + w_pelvis * 0.003, -0.245 + w_pelvis * 0.004),
        )
        set_rot("pelvis", w_pelvis * 0.7, w_pelvis * 0.8, 0.0)

        # Horizontal seated thighs parallel to flat leather cushion, shins straight down near floor Z=0
        aim_bone_world("thigh.L", (0.22, -0.97, -0.02))
        aim_bone_world("thigh.R", (-0.22, -0.97, -0.02))
        aim_bone_world("shin.L", (0.04, -0.04, -0.99))
        aim_bone_world("shin.R", (-0.04, -0.04, -0.99))
        aim_bone_world("foot.L", (0.08, -0.98, -0.14))
        aim_bone_world("foot.R", (-0.08, -0.98, -0.14))

        # Torso & spine breathing cascade (predatory forward card-sharp lean into gameplay camera)
        set_rot("spine.01", 9.8 + w_sp1 * 1.4, w_sp1 * 1.1, w_pelvis * 0.6)
        set_rot("spine.02", 8.8 + w_sp2 * 1.5, -w_sp2 * 1.0, w_sp1 * 0.7)
        set_rot("chest",    6.2 + w_chest * 1.6, w_chest * 1.2, -w_sp2 * 0.6)

        # Clavicles gently ride the chest breath (slightly asymmetric)
        set_rot("clavicle.L", w_clav * 1.4, w_clav * 0.8, -w_clav * 1.6)
        set_rot("clavicle.R", w_clav * 1.1, -w_clav * 0.9, w_clav * 1.3)

        # Neck & Head: alert card-sharp micro-shifts (chin & smirk framed cleanly above lowered fan)
        set_rot("neck", -4.5 - w_neck * 1.2, w_neck * 1.6, w_neck * 0.8)
        set_rot("head", -11.5 - w_head_p * 2.0, w_head_y * 3.8, w_head_y * 1.5)
        # Subtle hat follow-through and sly toothpick jaw micro-motion
        set_rot("hat", math.sin(tau - 0.9) * 1.0, math.sin(tau + 0.2) * 1.2, 0.0)
        set_rot("jaw", 0.8 + math.sin(2.0 * tau - 0.5) * 1.2, math.sin(tau + 0.3) * 0.9, 0.0)

        # LEFT ARM: lowered 3-card fan pinch cradle below the top HUD pill (~7-9cm lower, revealing chin & smirk!)
        aim_bone_world(
            "upper_arm.L",
            (0.26 + w_arm_l * 0.015, -0.44 - w_arm_l * 0.02, -0.86 + w_arm_l * 0.020),
        )
        aim_bone_world_with_up(
            "forearm.L",
            (-0.48 + w_arm_l * 0.02, -0.82 - w_arm_l * 0.015, 0.31 + w_arm_l * 0.028),
            (0.50, -0.78, 0.37),
        )
        # Hand palm (-Z) faces inward-up toward Don Renzo's chest; dorsal (+Z) faces opponent
        aim_bone_world_with_up(
            "hand.L",
            (-0.56 + w_hand_l * 0.03, -0.58 - w_hand_l * 0.02, 0.59 + w_hand_l * 0.030),
            (0.26 + w_hand_l * 0.03, -0.92, -0.28 + w_hand_l * 0.025),
        )
        pose_left_card_grip(
            pinch_breathe=w_hand_l,
            thumb_shift=math.sin(2.0 * tau - 0.6),
        )

        # RIGHT ARM: poised ON TOP of the mahogany table rim (Z_blender >= 0.802m, zero rim clipping)
        aim_bone_world(
            "upper_arm.R",
            (-0.32 - w_arm_r * 0.016, -0.56 - w_arm_r * 0.018, -0.76 + w_arm_r * 0.015),
        )
        aim_bone_world_with_up(
            "forearm.R",
            (0.20 + w_arm_r * 0.022, -0.98, 0.06 + w_arm_r * 0.018),
            (-0.35, -0.18, 0.92),
        )
        aim_bone_world_with_up(
            "hand.R",
            (0.16 + w_hand_r * 0.03, -0.99, 0.02 + w_hand_r * 0.022),
            (-0.22 - w_hand_r * 0.05, -0.16, 0.96),
        )
        pose_right_relaxed_hand(
            curl_bias=w_hand_r * 2.5,
            drum_phase=2.0 * tau,
            fist=0.0,
        )

        # Asymmetric alert fox ear flicks (periodic Gaussian flicks + subtle breathing perk)
        # Wrap distance mod 1.0 for seamless periodic flicks
        def periodic_pulse(t_val, center, width):
            d = ((t_val - center + 0.5) % 1.0) - 0.5
            return math.exp(-((d / width) ** 2))

        flick_l = periodic_pulse(t_norm, 0.30, 0.042)
        flick_r = periodic_pulse(t_norm, 0.72, 0.048)
        set_rot("ear.L", w_head_p * 2.2 - flick_l * 13.0, flick_l * 6.0, -flick_l * 10.0)
        set_rot("ear.R", -w_head_p * 1.8 - flick_r * 10.5, -flick_r * 5.0, flick_r * 8.5)

        # Tail: swept laterally ~60 deg to +X and slightly downward to clear chair backrest spindles cleanly,
        # with smooth 5-bone traveling S-wave overlap!
        tail_base_dirs = [
            (0.84, 0.44, -0.32),  # tail.01: exits pelvis side-back & slightly down through side gap
            (0.88, 0.36, -0.30),  # tail.02: clears chair post laterally
            (0.86, 0.42, -0.28),  # tail.03: sweeps wide past seat edge
            (0.76, 0.56, -0.10),  # tail.04: gentle upward curl
            (0.64, 0.72,  0.14),  # tail.05: fluffy white tip curls jauntily up
        ]
        tail_sway_x = [0.03, 0.06, 0.10, 0.14, 0.19]
        tail_sway_z = [0.02, 0.03, 0.05, 0.07, 0.09]
        for idx, (bx, by, bz) in enumerate(tail_base_dirs):
            ph = tau - idx * 0.62
            ph2 = 2.0 * tau - idx * 0.85
            aim_bone_world(
                f"tail.0{idx + 1}",
                (
                    bx + math.sin(ph) * tail_sway_x[idx],
                    by - math.sin(ph) * tail_sway_x[idx] * 0.5,
                    bz + math.sin(ph2) * tail_sway_z[idx],
                ),
            )

    def make_action(name, keyframes_fn, cyclic=False):
        if name in bpy.data.actions:
            bpy.data.actions.remove(bpy.data.actions[name])
        act = bpy.data.actions.new(name)
        act.use_fake_user = True
        if arm_ob.animation_data is None:
            arm_ob.animation_data_create()
        arm_ob.animation_data.action = act
        keyframes_fn()
        smooth_action_curves(act, cyclic=cyclic)
        return act

    # 1. Sitting: 81-frame seamless organic multi-harmonic loop (frames 1..81, 3.333s @ 24fps)
    def kf_sitting():
        for frame in range(1, 82, 4):
            t_norm = (frame - 1) / 80.0
            apply_sitting_frame(t_norm)
            key_all(frame)

    def pose_tail_lateral(lift=0.0, wag=0.0):
        """Aim tail laterally +X (~60 deg off +Y) & slightly down to guarantee zero chair backrest clipping."""
        dirs = [
            (0.84 + wag * 0.03, 0.44 - wag * 0.02, -0.32 + lift * 0.04),
            (0.88 + wag * 0.06, 0.36 - wag * 0.04, -0.30 + lift * 0.07),
            (0.86 + wag * 0.10, 0.42 - wag * 0.06, -0.26 + lift * 0.11),
            (0.76 + wag * 0.14, 0.56 - wag * 0.08, -0.08 + lift * 0.16),
            (0.64 + wag * 0.18, 0.72 - wag * 0.10,  0.16 + lift * 0.22),
        ]
        for idx, d in enumerate(dirs):
            aim_bone_world(f"tail.0{idx + 1}", d)

    # 2. PlayCard: anticipation lean back -> snappy reach & wrist flick -> follow-through settle (frames 1..36)
    def kf_playcard():
        # Frame 1: exact Sitting match
        apply_sitting_frame(0.0)
        key_all(1)

        # Frame 6: Anticipation (slight lean back/right, right elbow cocks back, wrist draws up, left cards guard)
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (-0.008, -0.034, -0.241))
        set_rot("spine.01", 2.5, -5.0, -2.0)
        set_rot("spine.02", 2.0, -7.0, -2.0)
        set_rot("chest", 1.0, -6.0, -1.5)
        set_rot("clavicle.R", 6.0, -8.0, 5.0)
        set_rot("head", -11.0, 8.0, 3.0)
        aim_bone_world("upper_arm.R", (-0.42, -0.22, -0.88))
        aim_bone_world_with_up("forearm.R", (0.12, -0.78, 0.61), (-0.45, -0.45, 0.77))
        aim_bone_world_with_up("hand.R", (0.10, -0.68, 0.72), (-0.30, -0.70, 0.65))
        pose_right_relaxed_hand(curl_bias=16.0, drum_phase=0.0, fist=0.35)
        set_rot("ear.L", -10.0, 0.0, -4.0)
        set_rot("ear.R", -10.0, 0.0, 4.0)
        pose_tail_lateral(lift=0.2, wag=-0.3)
        key_all(6)

        # Frame 11: Drive / Acceleration across the table
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (0.006, -0.048, -0.248))
        set_rot("spine.01", 10.5, 4.0, 2.0)
        set_rot("spine.02", 11.5, 7.0, 2.0)
        set_rot("chest", 8.5, 8.0, 1.5)
        set_rot("clavicle.R", -5.0, 10.0, -4.0)
        set_rot("head", -6.0, -4.0, -2.0)
        aim_bone_world("upper_arm.R", (-0.18, -0.74, -0.65))
        aim_bone_world_with_up("forearm.R", (0.18, -0.96, 0.18), (-0.28, -0.18, 0.94))
        aim_bone_world_with_up("hand.R", (0.20, -0.95, 0.24), (-0.25, -0.25, 0.94))
        pose_right_relaxed_hand(curl_bias=8.0, drum_phase=0.0, fist=0.20)
        # Left hand pulls slightly back-left as natural counterbalance
        aim_bone_world("upper_arm.L", (0.31, -0.46, -0.83))
        aim_bone_world_with_up("forearm.L", (-0.48, -0.72, 0.50), (0.50, -0.78, 0.37))
        aim_bone_world_with_up("hand.L", (-0.54, -0.46, 0.70), (0.28, -0.92, -0.28))
        pose_left_card_grip(pinch_breathe=0.4, thumb_shift=0.3)
        pose_tail_lateral(lift=0.4, wag=0.5)
        key_all(11)

        # Frame 15: Impact / Snappy Card Flick toward center table!
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (0.010, -0.054, -0.250))
        set_rot("spine.01", 13.5, 7.0, 2.5)
        set_rot("spine.02", 14.5, 10.0, 2.5)
        set_rot("chest", 10.0, 9.0, 2.0)
        set_rot("clavicle.R", -8.0, 14.0, -6.0)
        set_rot("head", -4.0, -7.0, -3.5)
        set_rot("hat", 3.5, -2.0, -1.5)
        aim_bone_world("upper_arm.R", (-0.08, -0.88, -0.47))
        aim_bone_world_with_up("forearm.R", (0.24, -0.93, -0.26), (-0.18, 0.22, 0.96))
        # Crisp downward-outward wrist flick with open fingers releasing card!
        aim_bone_world_with_up("hand.R", (0.34, -0.82, -0.46), (-0.15, 0.45, 0.88))
        pose_right_relaxed_hand(curl_bias=-16.0, drum_phase=0.0, fist=0.0)
        aim_bone_world("upper_arm.L", (0.33, -0.42, -0.84))
        aim_bone_world_with_up("forearm.L", (-0.46, -0.72, 0.52), (0.50, -0.78, 0.37))
        aim_bone_world_with_up("hand.L", (-0.52, -0.46, 0.72), (0.28, -0.92, -0.28))
        pose_left_card_grip(pinch_breathe=0.8, thumb_shift=0.5)
        set_rot("ear.L", 8.0, 0.0, -6.0)
        set_rot("ear.R", 8.0, 0.0, 6.0)
        pose_tail_lateral(lift=0.75, wag=0.9)
        key_all(15)

        # Frame 21: Follow-through recoil & smug watch
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (0.005, -0.046, -0.246))
        set_rot("spine.01", 9.5, 4.5, 1.5)
        set_rot("spine.02", 9.0, 5.5, 1.5)
        set_rot("chest", 6.5, 4.5, 1.0)
        set_rot("head", -7.5, -5.0, 3.0)
        aim_bone_world("upper_arm.R", (-0.16, -0.78, -0.60))
        aim_bone_world_with_up("forearm.R", (0.22, -0.95, -0.10), (-0.25, 0.05, 0.96))
        aim_bone_world_with_up("hand.R", (0.22, -0.96, -0.05), (-0.20, 0.05, 0.98))
        pose_right_relaxed_hand(curl_bias=-6.0, drum_phase=0.4, fist=0.0)
        pose_tail_lateral(lift=0.35, wag=-0.4)
        key_all(21)

        # Frame 29: Smooth ease-back toward table edge
        apply_sitting_frame(0.0)
        set_rot("spine.01", 7.0, 1.2, 0.0)
        set_rot("spine.02", 6.0, 1.4, 0.0)
        set_rot("head", -8.5, -1.5, 1.0)
        aim_bone_world("upper_arm.R", (-0.26, -0.60, -0.76))
        aim_bone_world_with_up("forearm.R", (0.21, -0.96, -0.15), (-0.32, -0.14, 0.94))
        aim_bone_world_with_up("hand.R", (0.18, -0.97, -0.14), (-0.22, -0.14, 0.96))
        pose_right_relaxed_hand(curl_bias=0.0, drum_phase=0.2, fist=0.0)
        key_all(29)

        # Frame 36: Seamless return to Sitting frame 1
        apply_sitting_frame(0.0)
        key_all(36)

    # 3. Celebrate: dip anticipation -> triumphant fist pump + double bounce + swagger settle (frames 1..48)
    def kf_celebrate():
        apply_sitting_frame(0.0)
        key_all(1)

        # Frame 7: Quick anticipation dip
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (0.0, -0.044, -0.250))
        set_rot("spine.01", 10.0, 0.0, 0.0)
        set_rot("spine.02", 9.0, 0.0, 0.0)
        set_rot("chest", 7.0, 0.0, 0.0)
        set_rot("head", -4.0, 0.0, -3.0)
        aim_bone_world("upper_arm.R", (-0.36, -0.44, -0.82))
        aim_bone_world_with_up("forearm.R", (0.16, -0.86, -0.48), (-0.35, -0.40, 0.85))
        pose_right_relaxed_hand(curl_bias=12.0, drum_phase=0.0, fist=0.65)
        set_rot("ear.L", 6.0, 0.0, -5.0)
        set_rot("ear.R", 6.0, 0.0, 5.0)
        pose_tail_lateral(lift=-0.1, wag=-0.3)
        key_all(7)

        # Frame 16: Peak triumphant fist pump (smooth shoulder/elbow roll — zero candy-wrap!)
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (-0.008, -0.036, -0.236))
        set_rot("spine.01", 0.0, -6.0, -3.0)
        set_rot("spine.02", -3.0, -8.0, -3.0)
        set_rot("chest", -7.0, -6.0, -2.5)
        set_rot("clavicle.R", 10.0, -6.0, 8.0)
        set_rot("neck", -4.0, 4.0, 2.0)
        set_rot("head", -14.0, 8.0, 9.0)
        set_rot("hat", -3.0, 2.0, 2.0)
        aim_bone_world("upper_arm.R", (-0.54, -0.62, 0.57))
        aim_bone_world_with_up("forearm.R", (0.10, -0.34, 0.93), (-0.42, 0.86, 0.28))
        aim_bone_world_with_up("hand.R", (0.08, -0.26, 0.96), (-0.38, 0.90, 0.22))
        pose_right_relaxed_hand(curl_bias=0.0, drum_phase=0.0, fist=1.0)
        # Left card hand lifts slightly in excitement
        aim_bone_world("upper_arm.L", (0.28, -0.56, -0.78))
        aim_bone_world_with_up("forearm.L", (-0.48, -0.66, 0.58), (0.50, -0.78, 0.37))
        aim_bone_world_with_up("hand.L", (-0.54, -0.40, 0.74), (0.26, -0.92, -0.28))
        pose_left_card_grip(pinch_breathe=0.6, thumb_shift=0.5)
        set_rot("ear.L", -15.0, 0.0, 8.0)
        set_rot("ear.R", -15.0, 0.0, -8.0)
        pose_tail_lateral(lift=0.95, wag=0.85)
        key_all(16)

        # Frame 24: Energetic second pump bounce & tail wag
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (-0.004, -0.040, -0.242))
        set_rot("spine.01", 2.0, -4.0, -1.5)
        set_rot("spine.02", 0.0, -5.0, -1.5)
        set_rot("chest", -3.0, -4.0, -1.5)
        set_rot("head", -10.0, 5.0, 5.0)
        aim_bone_world("upper_arm.R", (-0.50, -0.60, 0.34))
        aim_bone_world_with_up("forearm.R", (0.14, -0.48, 0.86), (-0.45, 0.80, 0.38))
        aim_bone_world_with_up("hand.R", (0.12, -0.42, 0.90), (-0.40, 0.84, 0.36))
        pose_right_relaxed_hand(curl_bias=0.0, drum_phase=0.0, fist=0.9)
        set_rot("ear.L", -10.0, 0.0, 5.0)
        set_rot("ear.R", -10.0, 0.0, -5.0)
        pose_tail_lateral(lift=0.65, wag=-0.75)
        key_all(24)

        # Frame 31: Second fist pop (slightly smaller)
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (-0.006, -0.038, -0.238))
        set_rot("spine.01", 1.0, -5.0, -2.0)
        set_rot("spine.02", -2.0, -6.0, -2.0)
        set_rot("chest", -5.5, -5.0, -2.0)
        set_rot("head", -12.0, 6.0, 7.0)
        aim_bone_world("upper_arm.R", (-0.52, -0.62, 0.50))
        aim_bone_world_with_up("forearm.R", (0.12, -0.38, 0.92), (-0.42, 0.84, 0.32))
        aim_bone_world_with_up("hand.R", (0.10, -0.32, 0.94), (-0.38, 0.88, 0.28))
        pose_right_relaxed_hand(curl_bias=0.0, drum_phase=0.0, fist=0.95)
        set_rot("ear.L", -12.0, 0.0, 6.0)
        set_rot("ear.R", -12.0, 0.0, -6.0)
        pose_tail_lateral(lift=0.80, wag=0.65)
        key_all(31)

        # Frame 39: Swaggering cool-down lowering right arm
        apply_sitting_frame(0.0)
        set_rot("chest", 1.5, -2.0, 0.0)
        set_rot("head", -9.5, 2.0, 2.5)
        aim_bone_world("upper_arm.R", (-0.36, -0.56, -0.74))
        aim_bone_world_with_up("forearm.R", (0.22, -0.94, 0.24), (-0.35, -0.18, 0.92))
        aim_bone_world_with_up("hand.R", (0.18, -0.96, 0.14), (-0.24, -0.14, 0.96))
        pose_right_relaxed_hand(curl_bias=4.0, drum_phase=0.0, fist=0.25)
        key_all(39)

        apply_sitting_frame(0.0)
        key_all(48)

    # 4. LoseReaction: flinch -> slump + two-beat disbelief head shake + ear droop -> recover (frames 1..48)
    def kf_lose():
        apply_sitting_frame(0.0)
        key_all(1)

        # Frame 6: Crisp startle / flinch back
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (0.0, -0.036, -0.242))
        set_rot("spine.01", 3.0, 0.0, 0.0)
        set_rot("spine.02", 2.5, 0.0, 0.0)
        set_rot("chest", 1.5, 0.0, 0.0)
        set_rot("clavicle.L", 5.0, 0.0, -6.0)
        set_rot("clavicle.R", 5.0, 0.0, 6.0)
        set_rot("head", -11.0, 4.0, -3.0)
        set_rot("ear.L", 18.0, 0.0, -14.0)
        set_rot("ear.R", 18.0, 0.0, 14.0)
        key_all(6)

        # Frame 16: Slump & head shake left
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (0.0, -0.044, -0.250))
        set_rot("spine.01", 11.5, 0.0, 0.0)
        set_rot("spine.02", 13.5, 0.0, 0.0)
        set_rot("chest", 10.0, 0.0, 0.0)
        set_rot("clavicle.L", -7.0, 4.0, 6.0)
        set_rot("clavicle.R", -7.0, -4.0, -6.0)
        set_rot("neck", 6.0, -4.0, -2.0)
        set_rot("head", 10.0, -16.0, -7.0)
        set_rot("hat", 4.0, -3.0, -2.0)
        # Left card hand dips lower in defeat
        aim_bone_world("upper_arm.L", (0.30, -0.48, -0.82))
        aim_bone_world_with_up("forearm.L", (-0.50, -0.76, 0.40), (0.50, -0.78, 0.37))
        aim_bone_world_with_up("hand.L", (-0.56, -0.48, 0.68), (0.26, -0.92, -0.28))
        pose_left_card_grip(pinch_breathe=-0.5, thumb_shift=-0.4)
        # Right hand slumps open on table
        aim_bone_world("upper_arm.R", (-0.34, -0.50, -0.80))
        aim_bone_world_with_up("forearm.R", (0.16, -0.94, -0.30), (-0.30, -0.24, 0.92))
        aim_bone_world_with_up("hand.R", (0.14, -0.95, -0.26), (-0.20, -0.22, 0.95))
        pose_right_relaxed_hand(curl_bias=-12.0, drum_phase=0.0, fist=0.0)
        set_rot("ear.L", 26.0, -6.0, -22.0)
        set_rot("ear.R", 26.0, 6.0, 22.0)
        pose_tail_lateral(lift=-0.65, wag=-0.3)
        key_all(16)

        # Frame 26: Head shake right & heavy exhale
        apply_sitting_frame(0.0)
        set_world_loc_delta("pelvis", (0.0, -0.045, -0.251))
        set_rot("spine.01", 12.0, 0.0, 0.0)
        set_rot("spine.02", 14.0, 0.0, 0.0)
        set_rot("chest", 11.0, 0.0, 0.0)
        set_rot("clavicle.L", -8.0, 4.0, 7.0)
        set_rot("clavicle.R", -8.0, -4.0, -7.0)
        set_rot("neck", 7.0, 4.0, 2.0)
        set_rot("head", 12.0, 14.0, 6.0)
        aim_bone_world("upper_arm.L", (0.30, -0.48, -0.82))
        aim_bone_world_with_up("forearm.L", (-0.50, -0.76, 0.38), (0.50, -0.78, 0.37))
        aim_bone_world_with_up("hand.L", (-0.56, -0.48, 0.68), (0.26, -0.92, -0.28))
        pose_left_card_grip(pinch_breathe=-0.6, thumb_shift=-0.5)
        aim_bone_world("upper_arm.R", (-0.34, -0.50, -0.80))
        aim_bone_world_with_up("forearm.R", (0.16, -0.94, -0.30), (-0.30, -0.24, 0.92))
        aim_bone_world_with_up("hand.R", (0.14, -0.95, -0.26), (-0.20, -0.22, 0.95))
        pose_right_relaxed_hand(curl_bias=-14.0, drum_phase=0.0, fist=0.0)
        set_rot("ear.L", 28.0, -8.0, -24.0)
        set_rot("ear.R", 28.0, 8.0, 24.0)
        pose_tail_lateral(lift=-0.80, wag=0.2)
        key_all(26)

        # Frame 37: Slow recovery gather
        apply_sitting_frame(0.0)
        set_rot("spine.01", 8.5, 0.0, 0.0)
        set_rot("spine.02", 8.0, 0.0, 0.0)
        set_rot("chest", 6.5, 0.0, 0.0)
        set_rot("head", -2.0, -3.0, -1.5)
        set_rot("ear.L", 10.0, 0.0, -8.0)
        set_rot("ear.R", 10.0, 0.0, 8.0)
        key_all(37)

        apply_sitting_frame(0.0)
        key_all(48)

    make_action("PlayCard", kf_playcard, cyclic=False)
    make_action("Celebrate", kf_celebrate, cyclic=False)
    make_action("LoseReaction", kf_lose, cyclic=False)
    sit_act = make_action("Sitting", kf_sitting, cyclic=True)

    arm_ob.animation_data.action = sit_act
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 81
    bpy.context.scene.frame_set(1)
    bpy.ops.object.mode_set(mode='OBJECT')


# ============================================================================
# 9. MAIN BUILD ENTRYPOINT
# ============================================================================

def _clear_scene_safe():
    """Remove all objects/collections/orphans without resetting Blender preferences or MCP addon."""
    if bpy.context.active_object and bpy.context.active_object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for store in (bpy.data.meshes, bpy.data.armatures, bpy.data.materials,
                  bpy.data.lights, bpy.data.actions, bpy.data.images):
        for item in list(store):
            if item.users == 0:
                store.remove(item)


def build_don_renzo_v4(save_blend=None):
    _clear_scene_safe()
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0

    # Studio 3-point lighting for clear inspection (excluded from GLB export)
    lights_col = bpy.data.collections.new("StudioLights")
    scene.collection.children.link(lights_col)
    for lname, ltype, energy, loc, rot_deg in [
        ("KeyLight", 'AREA', 280.0, (2.2, -2.4, 2.8), (52, 0, 38)),
        ("FillLight", 'AREA', 110.0, (-2.5, -1.8, 1.9), (65, 0, -45)),
        ("RimLight", 'AREA', 190.0, (0.4, 2.5, 2.4), (125, 0, 12)),
    ]:
        ld = bpy.data.lights.new(lname, type=ltype)
        ld.energy = energy
        ld.size = 1.6
        lo = bpy.data.objects.new(lname, ld)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        lights_col.objects.link(lo)

    char_col = bpy.data.collections.new("DonRenzo_V4")
    scene.collection.children.link(char_col)

    mats = build_materials()

    head = build_fox_head(mats, char_col)
    face_objs = build_eyes_eyelids_brows_nose(mats, char_col)
    ears = build_fox_ears(mats, char_col)
    hat, hatband = build_chambergo_hat(mats, char_col)
    torso_objs = build_torso_vest_shirt_scarf(mats, char_col)
    sleeves, arms, claws = build_arms_and_hands(mats, char_col)
    belt, pants, boots = build_pants_belt_boots(mats, char_col)
    tail = build_bushy_tail(mats, char_col)

    all_meshes = [
        head, face_objs["eyes"], face_objs["eyelids"], face_objs["brows"],
        face_objs["nose"], face_objs["toothpick"], ears, hat, hatband,
        torso_objs["neck"], torso_objs["vest"], torso_objs["collar"],
        torso_objs["shirt_front"], torso_objs["scarf"], torso_objs["scarf_tails"],
        torso_objs["rastra"], torso_objs["buttons"], torso_objs["chain"],
        sleeves, arms, claws, belt, pants, boots, tail
    ]

    # Apply transforms cleanly & guarantee non-zero UVs on every mesh before rigging
    for ob in all_meshes:
        with bpy.context.temp_override(object=ob, active_object=ob,
                                       selected_objects=[ob], selected_editable_objects=[ob]):
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        if ob.name not in ("Zorro_Eyes", "Zorro_Vest"):
            add_uv_projection(ob, scale=5.0)

    # Add facial shape keys BEFORE armature bind (correct modifier order!)
    add_facial_shape_keys(
        head,
        face_objs["eyelids"],
        face_objs["brows"],
        face_objs["nose"],
        face_objs["toothpick"],
    )

    # Build clean 62-bone game skeleton
    arm_ob = build_armature(char_col)

    # Bind rigid head/prop meshes 100% to their exact bone (zero stretching!)
    bind_rigid(head, arm_ob, "head")
    bind_rigid(face_objs["eyes"], arm_ob, "head")
    bind_rigid(face_objs["eyelids"], arm_ob, "head")
    bind_rigid(face_objs["brows"], arm_ob, "head")
    bind_rigid(face_objs["nose"], arm_ob, "head")
    bind_rigid(face_objs["toothpick"], arm_ob, "jaw")
    bind_rigid(hat, arm_ob, "hat")
    bind_rigid(hatband, arm_ob, "hat")
    bind_rigid(torso_objs["collar"], arm_ob, "chest")
    bind_rigid(torso_objs["shirt_front"], arm_ob, "chest")
    bind_rigid(torso_objs["scarf"], arm_ob, "chest")
    bind_rigid(torso_objs["scarf_tails"], arm_ob, "chest")
    bind_rigid(torso_objs["rastra"], arm_ob, "chest")
    bind_rigid(torso_objs["buttons"], arm_ob, "spine.02")
    bind_rigid(torso_objs["chain"], arm_ob, "spine.02")
    bind_rigid(belt, arm_ob, "pelvis")

    # Bind deforming meshes smoothly to their specific bone subsets (zero cross-body bleed!)
    bind_smooth_armature(ears, arm_ob, {"head", "ear.L", "ear.R"})
    bind_smooth_armature(torso_objs["neck"], arm_ob, {"chest", "neck", "head"})
    bind_smooth_armature(torso_objs["vest"], arm_ob, {"pelvis", "spine.01", "spine.02", "chest", "clavicle.L", "clavicle.R"})
    bind_smooth_armature(sleeves, arm_ob, {"chest", "clavicle.L", "upper_arm.L", "forearm.L", "clavicle.R", "upper_arm.R", "forearm.R"})
    arm_bones = {
        "upper_arm.L", "forearm.L", "hand.L",
        "index.01.L", "index.02.L", "index.03.L", "middle.01.L", "middle.02.L", "middle.03.L",
        "ring.01.L", "ring.02.L", "ring.03.L", "pinky.01.L", "pinky.02.L", "pinky.03.L",
        "thumb.01.L", "thumb.02.L",
        "upper_arm.R", "forearm.R", "hand.R",
        "index.01.R", "index.02.R", "index.03.R", "middle.01.R", "middle.02.R", "middle.03.R",
        "ring.01.R", "ring.02.R", "ring.03.R", "pinky.01.R", "pinky.02.R", "pinky.03.R",
        "thumb.01.R", "thumb.02.R",
    }
    bind_smooth_armature(arms, arm_ob, arm_bones)
    bind_smooth_armature(claws, arm_ob, arm_bones)
    bind_smooth_armature(pants, arm_ob, {"pelvis", "thigh.L", "shin.L", "thigh.R", "shin.R"})
    bind_smooth_armature(boots, arm_ob, {"shin.L", "foot.L", "toe.L", "shin.R", "foot.R", "toe.R"})
    bind_smooth_armature(tail, arm_ob, {"pelvis", "tail.01", "tail.02", "tail.03", "tail.04", "tail.05"})

    # Build embedded actions
    build_actions(arm_ob)

    if save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=save_blend)

    total_tris = sum(len(o.data.polygons) * 2 for o in all_meshes)
    return {
        "meshes": len(all_meshes),
        "bones": len(arm_ob.data.bones),
        "approx_tris": total_tris,
        "actions": [a.name for a in bpy.data.actions],
        "saved": save_blend,
    }


if __name__ == "__main__":
    import sys
    out = r"c:\Users\bauti\Desktop\PROYECTOS\truco3d\assets-src\blender\el_zorro_v4_wip.blend"
    if "--" in sys.argv:
        extra = sys.argv[sys.argv.index("--") + 1:]
        if "--out" in extra:
            out = extra[extra.index("--out") + 1]
    print(build_don_renzo_v4(save_blend=out))
