"""
Don Carmelo 'El Chancho' V4 — Procedural Heavyweight Boar/Pig Butcher Builder (Blender 5.2+)
Reuses RIG_DonRenzo_V4's 62-bone naming contract, seated/card actions, and facial shape-key
targets while authoring a completely new heavy-set *Liar's Bar* Bristle-inspired silhouette:
  - Heavy pig cranium, jowls, double chin, flat wet pebbled snout, curved ivory tusks, lit cigar
  - Tilted weathered flat cap (boina), wide floppy pig ears, curly compact pig tail
  - Heavy barrel chest & rounded belly, stained cotton shirt, weathered leather butcher apron
    with brass-buckled suspenders, thick muscular pig arms & chunky hands gripping cards cleanly
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

from build_don_renzo_v4 import (  # noqa: E402
    _clamp,
    _smoothstep,
    _hash2,
    make_pbr_material,
    link_mesh_obj,
    build_loft_mesh,
    ellipse_ring,
    paint_vertex_colors,
    add_uv_projection,
    apply_subsurf_and_smooth,
    bind_rigid,
    bind_smooth_armature,
    build_actions,
    _clear_scene_safe,
)


COLLECTION_NAME = "ElChancho_V4"
ARMATURE_NAME = "RIG_ElChancho_V4"

SHOULDER_X = 0.228
SHOULDER_Y = 0.014
SHOULDER_Z = 1.310

HIP_X = 0.116
KNEE_X = 0.124
ANKLE_X = 0.126

EYE_X = 0.056
EYE_Y = -0.124
EYE_Z = 1.568
EYE_R = 0.0195


def create_boar_eye_texture(name="Tex_Chancho_Eye", size=256):
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    img = bpy.data.images.new(name, width=size, height=size, alpha=False)
    pixels = [0.0] * (size * size * 4)
    cx = size * 0.5
    cy = size * 0.5
    for y in range(size):
        for x in range(size):
            dx = (x - cx) / (size * 0.5)
            dy = (y - cy) / (size * 0.5)
            dist = math.hypot(dx, dy)
            pdist = math.hypot(dx * 1.08, dy * 1.0)
            angle = math.atan2(dy, dx)
            rays = 0.07 * math.sin(angle * 24.0) + 0.04 * math.cos(angle * 11.0)

            if pdist < 0.17:
                col = (0.02, 0.015, 0.015)
            elif dist < 0.43:
                t = _clamp((dist - 0.16) / 0.27)
                inner = (0.86, 0.48, 0.12)
                outer = (0.42, 0.17, 0.05)
                rim = _smoothstep(0.35, 0.43, dist)
                r = inner[0] * (1 - t) + outer[0] * t + rays
                g = inner[1] * (1 - t) + outer[1] * t + rays * 0.6
                b = inner[2] * (1 - t) + outer[2] * t + rays * 0.2
                col = (r * (1 - rim * 0.72), g * (1 - rim * 0.72), b * (1 - rim * 0.72))
            else:
                shade = _clamp(1.0 - (dist - 0.43) * 0.35, 0.62, 1.0)
                vein = max(0.0, math.sin(angle * 7.0 + dist * 6.0)) * _smoothstep(0.45, 0.75, dist) * 0.14
                col = (0.90 * shade, (0.82 - vein) * shade, (0.76 - vein) * shade)

            idx = (y * size + x) * 4
            pixels[idx] = _clamp(col[0])
            pixels[idx + 1] = _clamp(col[1])
            pixels[idx + 2] = _clamp(col[2])
            pixels[idx + 3] = 1.0
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


def build_chancho_materials():
    tex_eye = create_boar_eye_texture()
    return {
        "Skin_Head": make_pbr_material("Chancho_SkinHead_V4", (0.60, 0.37, 0.31), roughness=0.68, use_vcol=True, sheen=0.22),
        "Skin_Body": make_pbr_material("Chancho_SkinBody_V4", (0.60, 0.37, 0.31), roughness=0.70, use_vcol=True, sheen=0.25),
        "Skin_Ears": make_pbr_material("Chancho_SkinEars_V4", (0.58, 0.35, 0.29), roughness=0.68, use_vcol=True, sheen=0.20),
        "Skin_Tail": make_pbr_material("Chancho_SkinTail_V4", (0.58, 0.35, 0.29), roughness=0.70, use_vcol=True, sheen=0.20),
        "Bristle_Dark": make_pbr_material("Chancho_BristleDark_V4", (0.14, 0.09, 0.08), roughness=0.82),
        "Snout_Pink": make_pbr_material("Chancho_Snout_V4", (0.68, 0.34, 0.32), roughness=0.40, use_vcol=True, coat=0.25),
        "Eye_Boar": make_pbr_material("Chancho_Eye_V4", (0.85, 0.50, 0.12), roughness=0.06, image=tex_eye, coat=0.85),
        "Tusk_Ivory": make_pbr_material("Chancho_Tusk_V4", (0.89, 0.83, 0.68), roughness=0.28, coat=0.20),
        "Cigar_Brown": make_pbr_material("Chancho_Cigar_V4", (0.28, 0.15, 0.08), roughness=0.82, use_vcol=True),
        "Nail_Dark": make_pbr_material("Chancho_Nail_V4", (0.14, 0.11, 0.09), roughness=0.30, coat=0.25),
        "Cap_Wool": make_pbr_material("Chancho_CapWool_V4", (0.16, 0.15, 0.13), roughness=0.90, sheen=0.25),
        "Shirt_Cotton": make_pbr_material("Chancho_Shirt_V4", (0.76, 0.70, 0.60), roughness=0.84, sheen=0.15),
        "Apron_Butcher": make_pbr_material("Chancho_Apron_V4", (0.20, 0.10, 0.09), roughness=0.72, sheen=0.18),
        "Leather_Straps": make_pbr_material("Chancho_Straps_V4", (0.16, 0.09, 0.05), roughness=0.44),
        "Brass_Aged": make_pbr_material("Chancho_Brass_V4", (0.82, 0.64, 0.28), roughness=0.24, metallic=0.90),
        "Pants_Work": make_pbr_material("Chancho_Pants_V4", (0.15, 0.14, 0.13), roughness=0.82, sheen=0.15),
        "Boots_Work": make_pbr_material("Chancho_Boots_V4", (0.20, 0.12, 0.08), roughness=0.45, coat=0.10),
    }


def build_chancho_head(mats, col):
    """
    Broad, jowly anthropomorphic boar/pig cranium centered around Z=1.545:
    - Heavy sagging cheeks & double chin
    - Deep-set mean brow ridge & orbital sockets at x=+-0.056
    - Short broad stubby snout bridge tapering into flat pig snout disc
    """
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=34, v_segments=24, radius=0.146)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0.0, 0.012, 1.545))

    for v in bm.verts:
        x, y, z = v.co.x, v.co.y - 0.012, v.co.z - 1.545
        ax = abs(x)

        # Wide porcine head proportion, slightly domed crown, heavy lower half
        x *= 1.06
        y *= 0.96
        z *= 0.96
        if z > 0.02:
            x *= 0.90
        if z < -0.01:
            # Wide puffy jowls
            x *= 1.12

        # Short broad snout bridge projecting forward (-Y)
        if y < -0.02:
            frontness = _smoothstep(-0.02, -0.10, y)
            snout_mx = math.exp(-((x / 0.072) ** 2))
            snout_mz = math.exp(-(((z + 0.016) / 0.048) ** 2))
            snout = frontness * snout_mx * snout_mz
            y -= snout * 0.068
            # Broad blunt pig muzzle (barely tapers!)
            taper = _smoothstep(-0.08, -0.20, y)
            x *= (1.0 - 0.22 * taper * snout_mz)

        # Deep orbital sockets at (x=+-0.056, z=+0.023 local) + heavy furrowed brow
        if y < -0.02:
            eye_d = math.hypot((ax - EYE_X) / 0.030, (z - 0.023) / 0.023)
            socket = math.exp(-(eye_d ** 2))
            y += socket * 0.030

            brow_z = 0.047 - (ax - 0.036) * 0.08
            brow_d = math.hypot((ax - 0.048) / 0.044, (z - brow_z) / 0.017)
            brow = math.exp(-(brow_d ** 2)) * _smoothstep(-0.02, -0.09, y)
            y -= brow * 0.020
            z += brow * 0.008

        # Scowling porcine mouth crease + heavy under-chin jowl sag
        if y < -0.095 and ax < 0.072:
            mouth_z = -0.046 + 0.010 * ((ax / 0.060) ** 2)
            md = abs(z - mouth_z)
            if md < 0.012:
                crease = math.exp(-((md / 0.0055) ** 2)) * _smoothstep(-0.095, -0.145, y)
                y += crease * 0.011

        # Sagging jowls & meaty double chin
        if z < -0.025 and ax > 0.040:
            jowl = math.exp(-(((z + 0.058) / 0.042) ** 2)) * _smoothstep(0.040, 0.115, ax)
            jowl *= _smoothstep(0.05, -0.11, y)
            x += math.copysign(jowl * 0.034, x)
            z -= jowl * 0.018

        if z < -0.065:
            chin_drop = math.exp(-((ax / 0.082) ** 2)) * _smoothstep(-0.05, -0.125, y)
            z -= chin_drop * 0.028
            y -= chin_drop * 0.014

        v.co = Vector((x, y + 0.012, z + 1.545))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Chancho_Head")
    bm.to_mesh(mesh)
    bm.free()
    head = link_mesh_obj("Chancho_Head", mesh, mat=mats["Skin_Head"], collection=col)
    apply_subsurf_and_smooth(head, levels=1)
    add_uv_projection(head, scale=4.0)

    skin_pink = (0.34, 0.16, 0.12)
    skin_rosy = (0.40, 0.14, 0.11)
    bristle = (0.07, 0.04, 0.03)
    dark_crease = (0.03, 0.015, 0.012)

    def head_color(x, y, z):
        ax = abs(x)
        lz = z - 1.545
        # Grizzled boar bristle shading on crown, sides, jaw stubble & under-chin
        crown = _smoothstep(0.025, 0.115, lz) * 0.58
        stubble = _smoothstep(-0.010, -0.095, lz) * _smoothstep(-0.18, -0.07, y) * 0.45
        rosy = math.exp(-(((ax - 0.075) / 0.042) ** 2)) * math.exp(-(((lz + 0.018) / 0.036) ** 2)) * _smoothstep(-0.03, -0.11, y) * 0.55

        r = skin_pink[0] * (1 - rosy) + skin_rosy[0] * rosy
        g = skin_pink[1] * (1 - rosy) + skin_rosy[1] * rosy
        b = skin_pink[2] * (1 - rosy) + skin_rosy[2] * rosy

        mix_b = _clamp(crown + stubble)
        r = r * (1 - mix_b) + bristle[0] * mix_b
        g = g * (1 - mix_b) + bristle[1] * mix_b
        b = b * (1 - mix_b) + bristle[2] * mix_b

        eye_d = math.hypot((ax - EYE_X) / 0.030, (lz - 0.023) / 0.020)
        liner = math.exp(-(eye_d ** 2)) * _smoothstep(-0.04, -0.10, y) * 0.65
        r = r * (1 - liner) + dark_crease[0] * liner
        g = g * (1 - liner) + dark_crease[1] * liner
        b = b * (1 - liner) + dark_crease[2] * liner

        if y < -0.095 and ax < 0.072:
            mouth_z = -0.046 + 0.010 * ((ax / 0.060) ** 2)
            lip = math.exp(-(((lz - mouth_z) / 0.005) ** 2)) * _smoothstep(-0.095, -0.140, y) * 0.85
            r = r * (1 - lip) + dark_crease[0] * lip
            g = g * (1 - lip) + dark_crease[1] * lip
            b = b * (1 - lip) + dark_crease[2] * lip

        grain = (_hash2(round(x * 110), round(z * 110)) - 0.5) * 0.04
        return (r + grain, g + grain * 0.8, b + grain * 0.7)

    paint_vertex_colors(head, head_color)
    return head


def build_chancho_face_parts(mats, col):
    objs = {}

    # --- EYES (Deep-set mean amber boar eyes at EYE_X=+-0.056) ---
    bm_e = bmesh.new()
    for side in (-1.0, 1.0):
        ret = bmesh.ops.create_uvsphere(bm_e, u_segments=24, v_segments=16, radius=EYE_R)
        verts = ret["verts"]
        bmesh.ops.rotate(bm_e, verts=verts, cent=(0, 0, 0),
                         matrix=Matrix.Rotation(math.radians(90), 3, "X"))
        bmesh.ops.translate(bm_e, verts=verts, vec=(side * EYE_X, EYE_Y, EYE_Z))
    bmesh.ops.recalc_face_normals(bm_e, faces=bm_e.faces)
    uv_layer = bm_e.loops.layers.uv.verify()
    for f in bm_e.faces:
        for loop in f.loops:
            co = loop.vert.co
            cx = EYE_X if co.x >= 0 else -EYE_X
            dx = (co.x - cx) / EYE_R
            dz = (co.z - EYE_Z) / EYE_R
            loop[uv_layer].uv = (0.5 + dx * 0.52, 0.5 + dz * 0.52)
    m_e = bpy.data.meshes.new("Chancho_Eyes")
    bm_e.to_mesh(m_e)
    bm_e.free()
    objs["eyes"] = link_mesh_obj("Chancho_Eyes", m_e, mat=mats["Eye_Boar"], collection=col)

    # --- EYELIDS (Heavy hooded boar eyelids at R_lid = EYE_R + 0.0024 -> clip-free blink & winkLeft) ---
    bm_l = bmesh.new()
    R_lid = EYE_R + 0.0024
    n_az = 18
    n_lat = 8
    az_min, az_max = math.radians(-92.0), math.radians(92.0)
    phi_top = math.radians(82.0)
    for side in (-1.0, 1.0):
        grid = []
        for iv in range(n_lat):
            v_frac = iv / (n_lat - 1)
            row = []
            for iu in range(n_az):
                u_frac = iu / (n_az - 1)
                az = az_min + (az_max - az_min) * u_frac
                inner_bias = -side * math.sin(az)
                # Slightly heavier upper lid droop than Don Renzo for grumpy butcher stare
                phi_rim = math.radians(24.0 - 9.0 * inner_bias)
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
                bm_l.faces.new((grid[iv][iu], grid[iv + 1][iu], grid[iv + 1][iu + 1], grid[iv][iu + 1]))
    bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
    m_l = bpy.data.meshes.new("Chancho_Eyelids")
    bm_l.to_mesh(m_l)
    bm_l.free()
    eyelids = link_mesh_obj("Chancho_Eyelids", m_l, mat=mats["Skin_Ears"], collection=col)
    sol = eyelids.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = 0.0022
    sol.offset = 1.0
    with bpy.context.temp_override(object=eyelids, active_object=eyelids,
                                   selected_objects=[eyelids], selected_editable_objects=[eyelids]):
        bpy.ops.object.modifier_apply(modifier=sol.name)
    paint_vertex_colors(eyelids, lambda x, y, z: (0.25, 0.11, 0.09))
    add_uv_projection(eyelids, scale=8.0)
    objs["eyelids"] = eyelids

    # --- BROWS (Thick bristled furrowed boar eyebrows cleanly clear below tilted flat cap) ---
    bm_b = bmesh.new()
    for side in (-1.0, 1.0):
        rings = []
        for i in range(7):
            t = i / 6.0
            bx = side * (0.022 + t * 0.062)
            by = -0.144 + (t ** 1.6) * 0.028
            bz = 1.592 + math.sin(t * math.pi) * 0.007 + t * 0.005
            rad = 0.0092 * (0.58 + 0.62 * math.sin(t * math.pi))
            r_pts = []
            for j in range(8):
                a = 2.0 * math.pi * j / 8.0
                r_pts.append(Vector((bx, by + math.cos(a) * rad * 0.78, bz + math.sin(a) * rad)))
            rings.append(r_pts)
        bm_rings = [[bm_b.verts.new(p) for p in r] for r in rings]
        for i in range(len(bm_rings) - 1):
            for j in range(8):
                jn = (j + 1) % 8
                bm_b.faces.new((bm_rings[i][j], bm_rings[i][jn], bm_rings[i + 1][jn], bm_rings[i + 1][j]))
        bm_b.faces.new(bm_rings[0][::-1])
        bm_b.faces.new(bm_rings[-1])
    bmesh.ops.recalc_face_normals(bm_b, faces=bm_b.faces)
    m_b = bpy.data.meshes.new("Chancho_Brows")
    bm_b.to_mesh(m_b)
    bm_b.free()
    brows = link_mesh_obj("Chancho_Brows", m_b, mat=mats["Bristle_Dark"], collection=col)
    apply_subsurf_and_smooth(brows, levels=1)
    add_uv_projection(brows, scale=8.0)
    objs["brows"] = brows

    # --- FLAT PIG SNOUT DISC (Watertight sculpted oval snout embedded in muzzle with twin nostrils) ---
    bm_sn = bmesh.new()
    n_sn = 28
    # Loft from buried root inside muzzle -> fleshy rolled rim -> flat front -> recessed nostril indent
    sn_specs = [
        # (y_pos, rx, rz, rim_pinch)
        (-0.155, 0.044, 0.032, 0.0),
        (-0.178, 0.048, 0.035, 0.0),
        (-0.198, 0.050, 0.037, 0.0),
        (-0.214, 0.046, 0.034, 0.0),
        (-0.219, 0.038, 0.027, 0.0),
        (-0.211, 0.022, 0.015, 0.0),
    ]
    sn_rings = []
    for y_p, rx, rz, _ in sn_specs:
        ring = []
        for j in range(n_sn):
            a = 2.0 * math.pi * j / n_sn
            ca, sa = math.cos(a), math.sin(a)
            # Kidneys/bean curve at bottom edge of flat snout
            bean = 1.0 - 0.14 * max(0.0, -sa) * (1.0 - abs(ca))
            px = ca * rx
            pz = 1.530 + sa * rz * bean
            py = y_p
            # Depress two twin oval nostril wells on the flat front face
            if y_p <= -0.208:
                for nx in (-0.017, 0.017):
                    nd = math.hypot((px - nx) / 0.0088, (pz - 1.530) / 0.0115)
                    if nd < 1.35:
                        py += math.exp(-(nd ** 2)) * 0.015
            ring.append(bm_sn.verts.new((px, py, pz)))
        sn_rings.append(ring)
    for i in range(len(sn_rings) - 1):
        for j in range(n_sn):
            jn = (j + 1) % n_sn
            bm_sn.faces.new((sn_rings[i][j], sn_rings[i][jn], sn_rings[i + 1][jn], sn_rings[i + 1][j]))
    c_back = bm_sn.verts.new((0.0, -0.152, 1.530))
    c_front = bm_sn.verts.new((0.0, -0.214, 1.530))
    for j in range(n_sn):
        jn = (j + 1) % n_sn
        bm_sn.faces.new((sn_rings[0][jn], sn_rings[0][j], c_back))
        bm_sn.faces.new((sn_rings[-1][j], sn_rings[-1][jn], c_front))
    bmesh.ops.recalc_face_normals(bm_sn, faces=bm_sn.faces)
    m_sn = bpy.data.meshes.new("Chancho_Snout")
    bm_sn.to_mesh(m_sn)
    bm_sn.free()
    snout = link_mesh_obj("Chancho_Snout", m_sn, mat=mats["Snout_Pink"], collection=col)
    apply_subsurf_and_smooth(snout, levels=1)
    add_uv_projection(snout, scale=10.0)

    def snout_color(x, y, z):
        # Twin recessed nostril pits painted deep dark regardless of subsurf smoothing
        n_pit = 0.0
        for nx in (-0.017, 0.017):
            nd = math.hypot((x - nx) / 0.0072, (z - 1.530) / 0.0095)
            n_pit = max(n_pit, math.exp(-(nd ** 2)))
        front_mask = _smoothstep(-0.195, -0.205, y)
        lip_rim = _smoothstep(-0.185, -0.216, y)
        base = (
            0.34 * (1 - lip_rim) + 0.44 * lip_rim,
            0.14 * (1 - lip_rim) + 0.16 * lip_rim,
            0.12 * (1 - lip_rim) + 0.14 * lip_rim,
        )
        dark_w = _clamp(n_pit * front_mask * 0.92)
        return (
            base[0] * (1 - dark_w) + 0.02 * dark_w,
            base[1] * (1 - dark_w) + 0.01 * dark_w,
            base[2] * (1 - dark_w) + 0.01 * dark_w,
        )

    paint_vertex_colors(snout, snout_color)
    objs["snout"] = snout

    # --- CURVED BOAR TUSKS (Deeply rooted inside lower jaw Y=-0.105 -> zero floating!) ---
    bm_tk = bmesh.new()
    n_tk = 10
    for side in (-1.0, 1.0):
        tk_rings = []
        for i in range(8):
            t = i / 7.0
            cx = side * (0.042 + t * 0.024)
            cy = -0.105 - t * 0.080
            cz = 1.470 + (t ** 1.45) * 0.060
            rad = 0.0092 * (1.0 - t * 0.78)
            pts = []
            for j in range(n_tk):
                a = 2.0 * math.pi * j / n_tk
                pts.append(bm_tk.verts.new((cx + math.cos(a) * rad, cy + math.sin(a) * rad, cz)))
            tk_rings.append(pts)
        for i in range(len(tk_rings) - 1):
            for j in range(n_tk):
                jn = (j + 1) % n_tk
                bm_tk.faces.new((tk_rings[i][j], tk_rings[i][jn], tk_rings[i + 1][jn], tk_rings[i + 1][j]))
        c_t0 = bm_tk.verts.new((side * 0.041, -0.103, 1.469))
        c_t1 = bm_tk.verts.new((side * 0.066, -0.186, 1.532))
        for j in range(n_tk):
            jn = (j + 1) % n_tk
            bm_tk.faces.new((tk_rings[0][jn], tk_rings[0][j], c_t0))
            bm_tk.faces.new((tk_rings[-1][j], tk_rings[-1][jn], c_t1))
    bmesh.ops.recalc_face_normals(bm_tk, faces=bm_tk.faces)
    m_tk = bpy.data.meshes.new("Chancho_Tusks")
    bm_tk.to_mesh(m_tk)
    bm_tk.free()
    tusks = link_mesh_obj("Chancho_Tusks", m_tk, mat=mats["Tusk_Ivory"], collection=col)
    add_uv_projection(tusks, scale=14.0)
    objs["tusks"] = tusks

    # --- PULPERIA CIGAR STUB (Lit ember & ash tip, firmly rooted in right mouth corner) ---
    bm_c = bmesh.new()
    n_cg = 10
    cg_rings = []
    for z_t, rad_t in [(-0.032, 0.0068), (-0.002, 0.0074), (0.024, 0.0068), (0.033, 0.0056)]:
        rv = []
        for j in range(n_cg):
            a = 2.0 * math.pi * j / n_cg
            rv.append(bm_c.verts.new((math.cos(a) * rad_t, math.sin(a) * rad_t, z_t)))
        cg_rings.append(rv)
    for i in range(len(cg_rings) - 1):
        for j in range(n_cg):
            jn = (j + 1) % n_cg
            bm_c.faces.new((cg_rings[i][j], cg_rings[i][jn], cg_rings[i + 1][jn], cg_rings[i + 1][j]))
    c_cb = bm_c.verts.new((0.0, 0.0, -0.033))
    c_ct = bm_c.verts.new((0.0, 0.0, 0.034))
    for j in range(n_cg):
        jn = (j + 1) % n_cg
        bm_c.faces.new((cg_rings[0][jn], cg_rings[0][j], c_cb))
        bm_c.faces.new((cg_rings[-1][j], cg_rings[-1][jn], c_ct))
    bmesh.ops.recalc_face_normals(bm_c, faces=bm_c.faces)
    bmesh.ops.rotate(bm_c, verts=bm_c.verts, cent=(0, 0, 0),
                     matrix=Euler((math.radians(82), math.radians(16), math.radians(-22)), "XYZ").to_matrix())
    bmesh.ops.translate(bm_c, verts=bm_c.verts, vec=(-0.036, -0.175, 1.495))
    m_c = bpy.data.meshes.new("Chancho_Cigar")
    bm_c.to_mesh(m_c)
    bm_c.free()
    cigar = link_mesh_obj("Chancho_Cigar", m_c, mat=mats["Cigar_Brown"], collection=col)
    add_uv_projection(cigar, scale=16.0)
    paint_vertex_colors(
        cigar,
        lambda x, y, z: (0.85, 0.28, 0.06) if y < -0.205 else ((0.42, 0.39, 0.37) if y < -0.200 else (0.19, 0.10, 0.05)),
    )
    objs["cigar"] = cigar

    return objs


def build_chancho_ears(mats, col):
    """Broad floppy-tipped pig ears flaring outward/forward cleanly below the flat cap."""
    bm = bmesh.new()
    for side in (-1.0, 1.0):
        specs = [
            # (t_out, y_off, z_off, r_width, r_thick)
            (0.00,  0.006, 1.622, 0.026, 0.010),
            (0.032, -0.004, 1.644, 0.036, 0.012),
            (0.068, -0.024, 1.652, 0.038, 0.011),
            (0.098, -0.048, 1.636, 0.026, 0.008),
            (0.118, -0.064, 1.616, 0.010, 0.005),
        ]
        n_seg = 12
        bm_rings = []
        for out_x, y_o, z_o, rw, rt in specs:
            pts = []
            for j in range(n_seg):
                a = 2.0 * math.pi * j / n_seg
                ca, sa = math.cos(a), math.sin(a)
                p = Vector((
                    side * (0.104 + out_x) + sa * rt * 0.45,
                    y_o + sa * rw,
                    z_o + ca * rt,
                ))
                pts.append(bm.verts.new(p))
            bm_rings.append(pts)
        for i in range(len(bm_rings) - 1):
            for j in range(n_seg):
                jn = (j + 1) % n_seg
                bm.faces.new((bm_rings[i][j], bm_rings[i][jn], bm_rings[i + 1][jn], bm_rings[i + 1][j]))
        c0 = bm.verts.new((side * 0.100, 0.008, 1.622))
        c1 = bm.verts.new((side * 0.226, -0.068, 1.612))
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            bm.faces.new((bm_rings[0][jn], bm_rings[0][j], c0))
            bm.faces.new((bm_rings[-1][j], bm_rings[-1][jn], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Chancho_Ears")
    bm.to_mesh(mesh)
    bm.free()
    ears = link_mesh_obj("Chancho_Ears", mesh, mat=mats["Skin_Ears"], collection=col)
    apply_subsurf_and_smooth(ears, levels=1)
    add_uv_projection(ears, scale=6.0)
    paint_vertex_colors(
        ears,
        lambda x, y, z: (0.14, 0.06, 0.05) if y < -0.035 else (0.32, 0.15, 0.11),
    )
    return ears


def build_butcher_cap(mats, col):
    """
    Weathered dark wool butcher flat cap / boina tilted jauntily up in front
    so eyebrows stay >= 12mm clear at browRaise=1.0!
    """
    n_seg = 32
    profile = [
        # (rx, ry, z, y_shift)
        (0.116, 0.124, 1.644, 0.012),  # inner band embedded cleanly on crown
        (0.130, 0.142, 1.648, 0.008),  # cap sweatband rim
        (0.158, 0.172, 1.676, 0.002),  # puffed wool sides
        (0.152, 0.176, 1.714, -0.006), # flat cap pancake swell
        (0.110, 0.138, 1.732, -0.010), # flat top outer
        (0.042, 0.055, 1.736, 0.000),  # center crown button base
    ]
    rings = []
    for rx, ry, z, ys in profile:
        pts = []
        for j in range(n_seg):
            a = 2.0 * math.pi * j / n_seg
            ca, sa = math.cos(a), math.sin(a)
            px = ca * rx
            py = sa * ry + ys + 0.012
            # Subtle peak/visor shelf jutting forward (-Y) over brow
            pz = z
            if sa < -0.20 and z > 1.655:
                py -= (-sa) * 0.022
            # Slight jaunty side tilt
            pz += px * 0.045
            pts.append(Vector((px, py, pz)))
        rings.append(pts)
    cap = build_loft_mesh("Chancho_Cap", rings, closed_caps=(True, True), mat=mats["Cap_Wool"], collection=col)
    apply_subsurf_and_smooth(cap, levels=1)
    add_uv_projection(cap, scale=4.5)
    return cap


def build_heavy_torso_apron_suspenders(mats, col):
    """
    Heavy barrel chest & round belly butcher upper body (zero z-fighting):
    - Chancho_Neck: thick bull neck connecting barrel chest to head
    - Chancho_Shirt: barrel torso & round belly (Z=0.89..1.39)
    - Chancho_Collar: open V-collar wrapping neck base
    - Chancho_Apron: dark weathered butcher apron (+11mm outside shirt so zero z-fight, anchored into collar/belt)
    - Chancho_Suspenders + Chancho_Buckles: leather shoulder straps + aged brass clasps
    """
    # --- BULL NECK ---
    neck_rings = [
        ellipse_ring((0.0, 0.014, 1.365), 0.106, 0.098, n=22),
        ellipse_ring((0.0, 0.014, 1.420), 0.098, 0.092, n=22),
        ellipse_ring((0.0, 0.012, 1.475), 0.092, 0.086, n=22),
    ]
    neck = build_loft_mesh("Chancho_Neck", neck_rings, closed_caps=(True, True), mat=mats["Skin_Body"], collection=col)
    paint_vertex_colors(
        neck,
        lambda x, y, z: (0.32, 0.15, 0.11) if y < 0.0 else (0.14, 0.07, 0.05),
    )

    # --- HEAVY COTTON SHIRT (Massive barrel chest + overhanging Bristle-style round belly) ---
    shirt_specs = [
        # (z, rx, ry, y_off, front_bulge, back_bulge)
        (0.895, 0.210, 0.148, 0.008, 0.034, 0.014),  # tucked hip waist
        (0.955, 0.240, 0.172, 0.006, 0.068, 0.018),  # heavy lower belly overhang
        (1.045, 0.256, 0.186, 0.006, 0.088, 0.022),  # big round belly peak!
        (1.150, 0.252, 0.176, 0.008, 0.068, 0.024),  # upper gut / ribs
        (1.255, 0.248, 0.154, 0.012, 0.034, 0.024),  # broad barrel chest
        (1.340, 0.252, 0.132, 0.014, 0.012, 0.016),  # wide shoulder cap transition
        (1.392, 0.128, 0.102, 0.014, 0.002, 0.006),  # neck opening
    ]
    shirt_rings = [
        ellipse_ring((0.0, yo, z), rx, ry, n=28, front_bulge=fb, back_bulge=bb)
        for (z, rx, ry, yo, fb, bb) in shirt_specs
    ]
    shirt = build_loft_mesh("Chancho_Shirt", shirt_rings, closed_caps=(True, True), mat=mats["Shirt_Cotton"], collection=col)
    apply_subsurf_and_smooth(shirt, levels=1)
    add_uv_projection(shirt, scale=3.5)

    # --- OPEN WORK SHIRT COLLAR ---
    collar_rings = [
        ellipse_ring((0.0, 0.014, 1.375), 0.118, 0.110, n=24),
        ellipse_ring((0.0, 0.014, 1.404), 0.112, 0.104, n=24),
        ellipse_ring((0.0, 0.014, 1.425), 0.106, 0.098, n=24),
    ]
    collar = build_loft_mesh("Chancho_Collar", collar_rings, closed_caps=(False, False), mat=mats["Shirt_Cotton"], collection=col)
    sol_c = collar.modifiers.new("Solidify", "SOLIDIFY")
    sol_c.thickness = 0.007
    sol_c.offset = 1.0
    with bpy.context.temp_override(object=collar, active_object=collar,
                                   selected_objects=[collar], selected_editable_objects=[collar]):
        bpy.ops.object.modifier_apply(modifier=sol_c.name)
    add_uv_projection(collar, scale=5.0)

    # --- BUTCHER APRON (Stops cleanly at belly-waist overhang z=0.87 so thighs stay crisp, zero z-fighting!) ---
    bm_ap = bmesh.new()
    apron_levels = [
        # (z, half_angle_deg, front_push, rx, ry, y_off, fb)
        (0.870, 56.0, 0.013, 0.214, 0.152, 0.006, 0.038),  # bottom apron hem resting cleanly over lap
        (0.925, 68.0, 0.014, 0.236, 0.168, 0.006, 0.062),  # waist cinch under belly overhang
        (1.045, 72.0, 0.014, 0.258, 0.188, 0.006, 0.088),  # big round belly apron wrap
        (1.160, 62.0, 0.014, 0.254, 0.178, 0.008, 0.068),  # mid chest
        (1.265, 45.0, 0.014, 0.248, 0.156, 0.012, 0.034),  # bib top
        (1.318, 34.0, 0.014, 0.242, 0.138, 0.012, 0.018),  # bib upper hem
    ]
    n_u = 14
    ap_grid = []
    for z, h_ang, push, rx, ry, yo, fb in apron_levels:
        row = []
        ang_rad = math.radians(h_ang)
        for j in range(n_u):
            t = -1.0 + 2.0 * (j / (n_u - 1))
            a = -math.pi * 0.5 + t * ang_rad
            ca, sa = math.cos(a), math.sin(a)
            px = ca * (rx + push)
            py = yo + sa * (ry + push + fb)
            row.append(bm_ap.verts.new((px, py, z)))
        ap_grid.append(row)
    for i in range(len(ap_grid) - 1):
        for j in range(n_u - 1):
            bm_ap.faces.new((ap_grid[i][j], ap_grid[i][j + 1], ap_grid[i + 1][j + 1], ap_grid[i + 1][j]))
    bmesh.ops.recalc_face_normals(bm_ap, faces=bm_ap.faces)
    m_ap = bpy.data.meshes.new("Chancho_Apron")
    bm_ap.to_mesh(m_ap)
    bm_ap.free()
    apron = link_mesh_obj("Chancho_Apron", m_ap, mat=mats["Apron_Butcher"], collection=col)
    sol_ap = apron.modifiers.new("Solidify", "SOLIDIFY")
    sol_ap.thickness = 0.008
    sol_ap.offset = 1.0
    with bpy.context.temp_override(object=apron, active_object=apron,
                                   selected_objects=[apron], selected_editable_objects=[apron]):
        bpy.ops.object.modifier_apply(modifier=sol_ap.name)
    apply_subsurf_and_smooth(apron, levels=1)
    add_uv_projection(apron, scale=3.5)

    # --- LEATHER SUSPENDERS (Clears Shirt & Apron by >= +10mm everywhere along back/shoulders/chest -> ZERO z-fighting!) ---
    bm_st = bmesh.new()
    for side in (-1.0, 1.0):
        pts_ctrl = [
            (side * 0.072, -0.260, 1.045),  # front belly anchor (proud +14mm outside apron front!)
            (side * 0.088, -0.248, 1.165),  # bib overlap
            (side * 0.095, -0.202, 1.275),  # upper bib / clasp zone
            (side * 0.112, -0.122, 1.374),  # front shoulder
            (side * 0.120,  0.015, 1.402),  # shoulder crest
            (side * 0.114,  0.162, 1.335),  # upper back (+14mm clear of shirt back!)
            (side * 0.100,  0.214, 1.150),  # mid back (+14mm clear of shirt back!)
            (side * 0.088,  0.192, 0.925),  # back waist tuck into belt
        ]
        strap_grid = []
        for idx_p, (sx, sy, sz) in enumerate(pts_ctrl):
            t_prev = Vector(pts_ctrl[max(0, idx_p - 1)])
            t_next = Vector(pts_ctrl[min(len(pts_ctrl) - 1, idx_p + 1)])
            tang = (t_next - t_prev).normalized()
            lat = Vector((1.0, 0.0, 0.0))
            norm = lat.cross(tang).normalized()
            lat = tang.cross(norm).normalized()
            half_w = 0.020
            half_th = 0.0045
            ring = [
                bm_st.verts.new(Vector((sx, sy, sz)) - lat * half_w + norm * half_th),
                bm_st.verts.new(Vector((sx, sy, sz)) + lat * half_w + norm * half_th),
                bm_st.verts.new(Vector((sx, sy, sz)) + lat * half_w - norm * half_th),
                bm_st.verts.new(Vector((sx, sy, sz)) - lat * half_w - norm * half_th),
            ]
            strap_grid.append(ring)
        for i in range(len(strap_grid) - 1):
            for j in range(4):
                jn = (j + 1) % 4
                bm_st.faces.new((strap_grid[i][j], strap_grid[i][jn], strap_grid[i + 1][jn], strap_grid[i + 1][j]))
        bm_st.faces.new((strap_grid[0][3], strap_grid[0][2], strap_grid[0][1], strap_grid[0][0]))
        bm_st.faces.new(strap_grid[-1])
    bmesh.ops.recalc_face_normals(bm_st, faces=bm_st.faces)
    m_st = bpy.data.meshes.new("Chancho_Suspenders")
    bm_st.to_mesh(m_st)
    bm_st.free()
    suspenders = link_mesh_obj("Chancho_Suspenders", m_st, mat=mats["Leather_Straps"], collection=col)
    add_uv_projection(suspenders, scale=5.0)

    # --- AGED BRASS SUSPENDER CLASPS ---
    bm_bk = bmesh.new()
    for side in (-1.0, 1.0):
        ret = bmesh.ops.create_cube(bm_bk, size=1.0)
        bmesh.ops.scale(bm_bk, verts=ret["verts"], vec=(0.046, 0.015, 0.028))
        bmesh.ops.rotate(bm_bk, verts=ret["verts"], cent=(0, 0, 0),
                         matrix=Euler((math.radians(-16), 0.0, 0.0), "XYZ").to_matrix())
        bmesh.ops.translate(bm_bk, verts=ret["verts"], vec=(side * 0.095, -0.205, 1.276))
    bmesh.ops.recalc_face_normals(bm_bk, faces=bm_bk.faces)
    m_bk = bpy.data.meshes.new("Chancho_Buckles")
    bm_bk.to_mesh(m_bk)
    bm_bk.free()
    buckles = link_mesh_obj("Chancho_Buckles", m_bk, mat=mats["Brass_Aged"], collection=col)
    add_uv_projection(buckles, scale=10.0)

    return {
        "neck": neck,
        "shirt": shirt,
        "collar": collar,
        "apron": apron,
        "suspenders": suspenders,
        "buckles": buckles,
    }


def build_heavy_arms_and_hands(mats, col):
    """
    A-pose 36 deg thick muscular pig arms starting at widened shoulder X=+-0.224
    so elbows & forearms cleanly clear the wide barrel belly in Sitting/PlayCard/Celebrate.
    """
    arm_angle = math.radians(36.0)
    ca = math.cos(arm_angle)
    sa = math.sin(arm_angle)

    def arm_pt(side, dist, y_off=0.0):
        return Vector((side * (SHOULDER_X + dist * ca), SHOULDER_Y + y_off, SHOULDER_Z - dist * sa))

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

    # --- ROLLED COTTON SLEEVES ---
    bm_sl = bmesh.new()
    n_sl = 18
    for side in (-1.0, 1.0):
        axis = Vector((side * ca, 0.0, -sa))
        specs = [
            (-0.075, 0.044, 0.046),
            (-0.020, 0.056, 0.056),
            (0.035,  0.062, 0.060),
            (0.110,  0.063, 0.062),
            (0.180,  0.062, 0.061),
            (0.215,  0.066, 0.065),
            (0.242,  0.062, 0.061),
            (0.258,  0.073, 0.071),
            (0.292,  0.073, 0.071),
            (0.304,  0.056, 0.056),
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
    m_sl = bpy.data.meshes.new("Chancho_Sleeves")
    bm_sl.to_mesh(m_sl)
    bm_sl.free()
    sleeves = link_mesh_obj("Chancho_Sleeves", m_sl, mat=mats["Shirt_Cotton"], collection=col)
    apply_subsurf_and_smooth(sleeves, levels=1)
    add_uv_projection(sleeves, scale=5.0)

    # --- CHUNKY PIG FOREARMS + PALMS + 5 SAUSAGE FINGERS + NAILS ---
    bm_a = bmesh.new()
    bm_nails = bmesh.new()
    for side in (-1.0, 1.0):
        axis = Vector((side * ca, 0.0, -sa))
        up_arm = Vector((side * sa, 0.0, ca))
        fwd = Vector((0.0, -1.0, 0.0))

        specs = [
            (0.240, 0.056, 0.056),
            (0.275, 0.059, 0.056),
            (0.320, 0.060, 0.055),
            (0.375, 0.054, 0.049),
            (0.430, 0.046, 0.041),
            (0.480, 0.038, 0.032),
            (0.510, 0.035, 0.027),
            (0.535, 0.044, 0.025),
            (0.566, 0.049, 0.023),
            (0.588, 0.050, 0.020),
            (0.598, 0.038, 0.015),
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
        c_elb = bm_a.verts.new(arm_pt(side, 0.232))
        c_pfront = bm_a.verts.new(arm_pt(side, 0.604))
        for j in range(n_palm):
            jn = (j + 1) % n_palm
            bm_a.faces.new((bm_rings[0][jn], bm_rings[0][j], c_elb))
            bm_a.faces.new((bm_rings[-1][j], bm_rings[-1][jn], c_pfront))

        # 4 thick pig fingers matching Don Renzo finger lengths for exact card-pinch parity
        finger_defs = [
            ("index",  0.028, 0.072, 0.0112,  0.05),
            ("middle", 0.008, 0.078, 0.0118,  0.01),
            ("ring",  -0.012, 0.073, 0.0110, -0.04),
            ("pinky", -0.031, 0.060, 0.0098, -0.09),
        ]
        finger_ring_specs = [
            (0.00, 1.06), (0.14, 0.98), (0.30, 0.96), (0.42, 1.04),
            (0.54, 0.95), (0.72, 0.94), (0.86, 0.86), (0.96, 0.72),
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
            c_f1 = bm_a.verts.new(f_base + f_dir * (f_len * 1.02))
            for j in range(n_f):
                jn = (j + 1) % n_f
                bm_a.faces.new((f_rings[0][jn], f_rings[0][j], c_f0))
                bm_a.faces.new((f_rings[-1][j], f_rings[-1][jn], c_f1))

            # Blunt hoof-like dark keratin nail cap raised >=2.5mm off dorsal tip -> zero z-fighting
            nail_base = f_base + f_dir * (f_len * 0.87) + up_arm * (f_rad * 0.72)
            nail_dir = (f_dir - up_arm * 0.06).normalized()
            c_r0 = tube_ring(nail_base, nail_dir, f_rad * 0.44, f_rad * 0.26, n=8)
            c_r1 = tube_ring(nail_base + nail_dir * 0.009, nail_dir, f_rad * 0.34, f_rad * 0.20, n=8)
            c_v0 = [bm_nails.verts.new(p) for p in c_r0]
            c_v1 = [bm_nails.verts.new(p) for p in c_r1]
            c_nb = bm_nails.verts.new(nail_base - nail_dir * 0.002)
            c_nt = bm_nails.verts.new(nail_base + nail_dir * 0.011)
            for j in range(8):
                jn = (j + 1) % 8
                bm_nails.faces.new((c_v0[jn], c_v0[j], c_nb))
                bm_nails.faces.new((c_v0[j], c_v0[jn], c_v1[jn], c_v1[j]))
                bm_nails.faces.new((c_v1[j], c_v1[jn], c_nt))

        # Thick opposable thumb
        th_base = arm_pt(side, 0.542) + fwd * 0.034 - up_arm * 0.009
        th_dir = (axis * 0.65 + fwd * 0.72 - up_arm * 0.25).normalized()
        th_len = 0.056
        th_specs = [(0.00, 1.08), (0.24, 0.96), (0.48, 1.02), (0.72, 0.90), (0.95, 0.74)]
        th_rings = []
        for frac, r_mult in th_specs:
            r = 0.0132 * r_mult
            pts = tube_ring(th_base + th_dir * (th_len * frac), th_dir, r, r * 0.92, n=n_f)
            th_rings.append([bm_a.verts.new(p) for p in pts])
        for i in range(len(th_rings) - 1):
            for j in range(n_f):
                jn = (j + 1) % n_f
                bm_a.faces.new((th_rings[i][j], th_rings[i][jn], th_rings[i + 1][jn], th_rings[i + 1][j]))
        c_t0 = bm_a.verts.new(th_base - th_dir * 0.003)
        c_t1 = bm_a.verts.new(th_base + th_dir * (th_len * 1.02))
        for j in range(n_f):
            jn = (j + 1) % n_f
            bm_a.faces.new((th_rings[0][jn], th_rings[0][j], c_t0))
            bm_a.faces.new((th_rings[-1][j], th_rings[-1][jn], c_t1))

        th_nail_base = th_base + th_dir * (th_len * 0.87) + up_arm * 0.0092
        c_r0 = tube_ring(th_nail_base, th_dir, 0.0056, 0.0034, n=8)
        c_r1 = tube_ring(th_nail_base + th_dir * 0.008, th_dir, 0.0042, 0.0025, n=8)
        c_v0 = [bm_nails.verts.new(p) for p in c_r0]
        c_v1 = [bm_nails.verts.new(p) for p in c_r1]
        c_tb = bm_nails.verts.new(th_nail_base - th_dir * 0.002)
        c_tip = bm_nails.verts.new(th_nail_base + th_dir * 0.010)
        for j in range(8):
            jn = (j + 1) % 8
            bm_nails.faces.new((c_v0[jn], c_v0[j], c_tb))
            bm_nails.faces.new((c_v0[j], c_v0[jn], c_v1[jn], c_v1[j]))
            bm_nails.faces.new((c_v1[j], c_v1[jn], c_tip))

    bmesh.ops.recalc_face_normals(bm_a, faces=bm_a.faces)
    m_a = bpy.data.meshes.new("Chancho_Arms")
    bm_a.to_mesh(m_a)
    bm_a.free()
    arms = link_mesh_obj("Chancho_Arms", m_a, mat=mats["Skin_Body"], collection=col)
    add_uv_projection(arms, scale=6.0)

    def arm_color(x, y, z):
        dist = math.hypot(abs(x) - SHOULDER_X, SHOULDER_Z - z)
        knuckle_grime = _smoothstep(0.46, 0.58, dist) * 0.35
        dorsal_bristle = _smoothstep(-0.02, 0.04, y) * 0.25
        m = _clamp(knuckle_grime + dorsal_bristle)
        return (
            0.34 * (1 - m) + 0.14 * m,
            0.16 * (1 - m) + 0.07 * m,
            0.12 * (1 - m) + 0.05 * m,
        )

    paint_vertex_colors(arms, arm_color)

    bmesh.ops.recalc_face_normals(bm_nails, faces=bm_nails.faces)
    m_c = bpy.data.meshes.new("Chancho_Nails")
    bm_nails.to_mesh(m_c)
    bm_nails.free()
    nails = link_mesh_obj("Chancho_Nails", m_c, mat=mats["Nail_Dark"], collection=col)
    add_uv_projection(nails, scale=12.0)

    return sleeves, arms, nails


def build_heavy_lower_body_and_tail(mats, col):
    """Belt cinched under belly (wrapping over apron waist), brass buckle, heavy trousers, flat work boots at Z=0, and curly pig tail."""
    # --- WIDE LEATHER BELT (Snug waist cinch under overhanging belly -> zero hula-hoop gap) ---
    belt_rings = [
        ellipse_ring((0.0, 0.008, 0.892), 0.228, 0.162, n=28, front_bulge=0.056, back_bulge=0.014),
        ellipse_ring((0.0, 0.008, 0.936), 0.228, 0.162, n=28, front_bulge=0.056, back_bulge=0.014),
    ]
    belt = build_loft_mesh("Chancho_Belt", belt_rings, closed_caps=(True, True), mat=mats["Leather_Straps"], collection=col)

    bm_bb = bmesh.new()
    ret = bmesh.ops.create_cube(bm_bb, size=1.0)
    bmesh.ops.scale(bm_bb, verts=ret["verts"], vec=(0.068, 0.018, 0.050))
    bmesh.ops.translate(bm_bb, verts=ret["verts"], vec=(0.0, -0.248, 0.916))
    bmesh.ops.recalc_face_normals(bm_bb, faces=bm_bb.faces)
    m_bb = bpy.data.meshes.new("Chancho_BeltBuckle")
    bm_bb.to_mesh(m_bb)
    bm_bb.free()
    belt_buckle = link_mesh_obj("Chancho_BeltBuckle", m_bb, mat=mats["Brass_Aged"], collection=col)
    add_uv_projection(belt_buckle, scale=10.0)

    # --- HEAVY WORK TROUSERS ---
    bm_p = bmesh.new()
    pelvis_specs = [
        (0.790, 0.206, 0.146),
        (0.845, 0.212, 0.148),
        (0.915, 0.205, 0.145),
    ]
    p_rings = [
        [bm_p.verts.new(p) for p in ellipse_ring((0.0, 0.008, z), rx, ry, n=24)]
        for (z, rx, ry) in pelvis_specs
    ]
    def cap_ring_tris(bm, ring, center_vec, flip=False):
        vc = bm.verts.new(center_vec)
        rn = len(ring)
        for j in range(rn):
            jn = (j + 1) % rn
            if flip:
                bm.faces.new((ring[jn], ring[j], vc))
            else:
                bm.faces.new((ring[j], ring[jn], vc))

    for i in range(len(p_rings) - 1):
        for j in range(24):
            jn = (j + 1) % 24
            bm_p.faces.new((p_rings[i][j], p_rings[i][jn], p_rings[i + 1][jn], p_rings[i + 1][j]))
    cap_ring_tris(bm_p, p_rings[0], Vector((0.0, 0.008, 0.788)), flip=True)
    cap_ring_tris(bm_p, p_rings[-1], Vector((0.0, 0.008, 0.917)), flip=False)

    for side in (-1.0, 1.0):
        leg_specs = [
            (0.850, side * HIP_X,   0.006, 0.104, 0.112),
            (0.680, side * 0.120,   0.002, 0.092, 0.098),
            (0.515, side * KNEE_X, -0.006, 0.078, 0.082),
            (0.350, side * 0.125,   0.006, 0.072, 0.076),
            (0.175, side * ANKLE_X, 0.004, 0.062, 0.065),
            (0.115, side * ANKLE_X, 0.002, 0.065, 0.068),
        ]
        l_rings = [
            [bm_p.verts.new(p) for p in ellipse_ring((xo, yo, z), rx, ry, n=20)]
            for (z, xo, yo, rx, ry) in leg_specs
        ]
        for i in range(len(l_rings) - 1):
            for j in range(20):
                jn = (j + 1) % 20
                bm_p.faces.new((l_rings[i][j], l_rings[i][jn], l_rings[i + 1][jn], l_rings[i + 1][j]))
        cap_ring_tris(bm_p, l_rings[0], Vector((side * HIP_X, 0.006, 0.854)), flip=True)
        cap_ring_tris(bm_p, l_rings[-1], Vector((side * ANKLE_X, 0.002, 0.112)), flip=False)

    bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
    m_p = bpy.data.meshes.new("Chancho_Pants")
    bm_p.to_mesh(m_p)
    bm_p.free()
    pants = link_mesh_obj("Chancho_Pants", m_p, mat=mats["Pants_Work"], collection=col)
    add_uv_projection(pants, scale=3.5)

    # --- WORK BOOTS (Flat soles strictly at Z=0.000, zero n-gons) ---
    bm_bt = bmesh.new()
    for side in (-1.0, 1.0):
        bx = side * ANKLE_X
        boot_specs = [
            (0.000, -0.044, 0.062, 0.126),
            (0.024, -0.044, 0.063, 0.128),
            (0.056, -0.036, 0.058, 0.116),
            (0.092, -0.008, 0.054, 0.078),
            (0.140,  0.002, 0.054, 0.058),
        ]
        b_rings = [
            [bm_bt.verts.new(p) for p in ellipse_ring((bx, yo, z), rx, ry, n=20)]
            for (z, yo, rx, ry) in boot_specs
        ]
        for i in range(len(b_rings) - 1):
            for j in range(20):
                jn = (j + 1) % 20
                bm_bt.faces.new((b_rings[i][j], b_rings[i][jn], b_rings[i + 1][jn], b_rings[i + 1][j]))
        cap_ring_tris(bm_bt, b_rings[0], Vector((bx, -0.044, 0.000)), flip=True)
        cap_ring_tris(bm_bt, b_rings[-1], Vector((bx, 0.002, 0.143)), flip=False)
    bmesh.ops.recalc_face_normals(bm_bt, faces=bm_bt.faces)
    m_bt = bpy.data.meshes.new("Chancho_Boots")
    bm_bt.to_mesh(m_bt)
    bm_bt.free()
    boots = link_mesh_obj("Chancho_Boots", m_bt, mat=mats["Boots_Work"], collection=col)
    add_uv_projection(boots, scale=5.0)

    # --- SHORT CURLY PIG TAIL (Clean non-pinching curl embedded deep at y=0.090 in pelvis!) ---
    bm_tl = bmesh.new()
    n_tseg = 12
    tl_rings = []
    for i in range(16):
        t = i / 15.0
        ang = t * 1.35 * math.pi
        rad_curl = 0.030 * _smoothstep(0.15, 0.70, t)
        cx = math.sin(ang) * rad_curl
        cy = 0.090 + t * 0.125
        cz = 0.855 + (1.0 - math.cos(ang)) * rad_curl * 0.85 + t * 0.025
        tube_r = 0.011 * (1.0 - 0.62 * t)
        ring = []
        for j in range(n_tseg):
            a = 2.0 * math.pi * j / n_tseg
            ring.append(bm_tl.verts.new((cx + math.cos(a) * tube_r, cy + math.sin(a) * tube_r * 0.55, cz + math.sin(a) * tube_r)))
        tl_rings.append(ring)
    for i in range(len(tl_rings) - 1):
        for j in range(n_tseg):
            jn = (j + 1) % n_tseg
            bm_tl.faces.new((tl_rings[i][j], tl_rings[i][jn], tl_rings[i + 1][jn], tl_rings[i + 1][j]))
    cap_ring_tris(bm_tl, tl_rings[0], Vector((0.0, 0.086, 0.855)), flip=True)
    end_ang = 1.35 * math.pi
    cap_ring_tris(
        bm_tl,
        tl_rings[-1],
        Vector((math.sin(end_ang) * 0.030, 0.218, 0.855 + (1.0 - math.cos(end_ang)) * 0.0255 + 0.025)),
        flip=False,
    )
    bmesh.ops.recalc_face_normals(bm_tl, faces=bm_tl.faces)
    m_tl = bpy.data.meshes.new("Chancho_Tail")
    bm_tl.to_mesh(m_tl)
    bm_tl.free()
    tail = link_mesh_obj("Chancho_Tail", m_tl, mat=mats["Skin_Tail"], collection=col)
    add_uv_projection(tail, scale=8.0)
    paint_vertex_colors(tail, lambda x, y, z: (0.32, 0.15, 0.11))

    return belt, belt_buckle, pants, boots, tail


def build_chancho_armature(col):
    """Exact 62-bone skeleton contract matching RIG_DonRenzo_V4 with widened shoulder/hip origins."""
    arm_data = bpy.data.armatures.new(ARMATURE_NAME)
    arm_ob = bpy.data.objects.new(ARMATURE_NAME, arm_data)
    col.objects.link(arm_ob)

    bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.mode_set(mode="EDIT")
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

    add_bone("root", (0, 0, 0), (0, -0.20, 0), deform=False)
    add_bone("pelvis", (0, 0.006, 0.86), (0, 0.006, 0.96), "root")
    add_bone("spine.01", (0, 0.006, 0.96), (0, 0.006, 1.12), "pelvis", True)
    add_bone("spine.02", (0, 0.006, 1.12), (0, 0.010, 1.26), "spine.01", True)
    add_bone("chest", (0, 0.010, 1.26), (0, 0.014, 1.38), "spine.02", True)
    add_bone("neck", (0, 0.014, 1.38), (0, 0.012, 1.48), "chest", True)
    add_bone("head", (0, 0.012, 1.48), (0, 0.012, 1.66), "neck", True)

    add_bone("ear.L", (0.104, 0.006, 1.622), (0.220, -0.064, 1.616), "head")
    add_bone("ear.R", (-0.104, 0.006, 1.622), (-0.220, -0.064, 1.616), "head")
    add_bone("eye.L", (EYE_X, -0.095, EYE_Z), (EYE_X, -0.128, EYE_Z), "head")
    add_bone("eye.R", (-EYE_X, -0.095, EYE_Z), (-EYE_X, -0.128, EYE_Z), "head")
    add_bone("hat", (0, 0.012, 1.648), (0, 0.012, 1.745), "head")
    add_bone("jaw", (0, -0.045, 1.505), (0, -0.175, 1.485), "head")

    tail_pts = [
        (0.000, 0.145, 0.855),
        (0.014, 0.168, 0.870),
        (0.024, 0.190, 0.885),
        (0.006, 0.212, 0.892),
        (0.018, 0.226, 0.896),
        (0.024, 0.236, 0.898),
    ]
    for i in range(5):
        parent = "pelvis" if i == 0 else f"tail.0{i}"
        add_bone(f"tail.0{i + 1}", tail_pts[i], tail_pts[i + 1], parent, connect=(i > 0))

    arm_angle = math.radians(36.0)
    ca, sa = math.cos(arm_angle), math.sin(arm_angle)

    def apt(s, d):
        return Vector((s * (SHOULDER_X + d * ca), SHOULDER_Y, SHOULDER_Z - d * sa))

    for side, sfx in [(1.0, "L"), (-1.0, "R")]:
        add_bone(f"clavicle.{sfx}", (side * 0.055, 0.012, 1.345), apt(side, 0.0), "chest")
        elbow = apt(side, 0.255) + Vector((0, 0.012, 0))
        wrist = apt(side, 0.515)
        hand_end = apt(side, 0.605)
        add_bone(f"upper_arm.{sfx}", apt(side, 0.0), elbow, f"clavicle.{sfx}", True)
        add_bone(f"forearm.{sfx}", elbow, wrist, f"upper_arm.{sfx}", True)
        add_bone(f"hand.{sfx}", wrist, hand_end, f"forearm.{sfx}", True)

        axis = Vector((side * ca, 0.0, -sa))
        fwd = Vector((0, -1, 0))
        up_arm = Vector((side * sa, 0, ca))
        eb[f"hand.{sfx}"].align_roll(up_arm)
        knuckle_c = apt(side, 0.598)
        for fname, f_off, f_len in [
            ("index", 0.028, 0.070),
            ("middle", 0.008, 0.076),
            ("ring", -0.012, 0.071),
            ("pinky", -0.031, 0.058),
        ]:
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

        tb = apt(side, 0.542) + fwd * 0.034 - up_arm * 0.009
        td = (axis * 0.65 + fwd * 0.72 - up_arm * 0.25).normalized()
        t1 = add_bone(f"thumb.01.{sfx}", tb, tb + td * 0.030, f"hand.{sfx}")
        t2 = add_bone(f"thumb.02.{sfx}", tb + td * 0.030, tb + td * 0.058, f"thumb.01.{sfx}", True)
        t1.align_roll(up_arm)
        t2.align_roll(up_arm)

    for side, sfx in [(1.0, "L"), (-1.0, "R")]:
        hip = (side * HIP_X, 0.006, 0.845)
        knee = (side * KNEE_X, -0.010, 0.515)
        ankle = (side * ANKLE_X, 0.002, 0.110)
        ball = (side * ANKLE_X, -0.078, 0.025)
        toe = (side * ANKLE_X, -0.148, 0.020)
        add_bone(f"thigh.{sfx}", hip, knee, "pelvis")
        add_bone(f"shin.{sfx}", knee, ankle, f"thigh.{sfx}", True)
        add_bone(f"foot.{sfx}", ankle, ball, f"shin.{sfx}", True)
        add_bone(f"toe.{sfx}", ball, toe, f"foot.{sfx}", True)

    bpy.ops.armature.calculate_roll(type="GLOBAL_POS_Z")
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_ob


def add_chancho_shape_keys(head, eyelids, brows, snout, tusks, cigar):
    """Exact Truco facial shape-key names compatible with GLBCharacterLoader.tsx."""
    def make_key(ob, name, deform_fn):
        sk = ob.shape_key_add(name=name, from_mix=False)
        sk.value = 0.0
        sk.slider_min = 0.0
        sk.slider_max = 1.0
        for i, v in enumerate(ob.data.vertices):
            sk.data[i].co = deform_fn(v.co.copy())
        return sk

    # --- HEAD ---
    head.shape_key_add(name="Basis", from_mix=False)

    def sk_brow_raise(co):
        lz = co.z - 1.545
        if co.y < -0.04 and 0.024 < lz < 0.078 and abs(co.x) < 0.095:
            m = math.exp(-(((lz - 0.048) / 0.022) ** 2)) * _smoothstep(-0.04, -0.10, co.y)
            co.z += m * 0.013
            co.y -= m * 0.004
        return co

    def sk_head_wink_left(co):
        lz = co.z - 1.545
        if co.x > 0.008 and co.y < -0.06 and -0.056 < lz < 0.026:
            m = (
                _smoothstep(0.008, 0.045, co.x)
                * _smoothstep(-0.06, -0.130, co.y)
                * math.exp(-(((lz + 0.010) / 0.030) ** 2))
            )
            co.z += m * 0.012
            co.y += m * 0.005
        return co

    def sk_smirk(co):
        lz = co.z - 1.545
        if co.y < -0.085 and -0.072 < lz < -0.018 and co.x < -0.004:
            m = (
                math.exp(-(((lz + 0.048) / 0.020) ** 2))
                * _smoothstep(-0.085, -0.150, co.y)
                * _smoothstep(-0.004, -0.038, co.x)
            )
            co.z += m * 0.015
            co.y += m * 0.009
            co.x -= m * 0.006
        return co

    def sk_mouth_side(sign):
        def fn(co):
            lz = co.z - 1.545
            if co.y < -0.095 and -0.082 < lz < -0.018:
                m = math.exp(-(((lz + 0.050) / 0.022) ** 2)) * _smoothstep(-0.095, -0.165, co.y)
                co.x += sign * m * 0.021
                side_mask = _smoothstep(-0.015, 0.030, sign * co.x)
                co.z += m * side_mask * 0.007
            return co
        return fn

    def sk_kiss_pout(co):
        lz = co.z - 1.545
        if co.y < -0.120 and -0.078 < lz < -0.018:
            m = math.exp(-(((lz + 0.048) / 0.020) ** 2)) * _smoothstep(-0.120, -0.180, co.y)
            co.y -= m * 0.024
            co.x *= (1.0 - m * 0.34)
        return co

    def sk_jaw_open(co):
        lz = co.z - 1.545
        ax = abs(co.x)
        seam_lz = -0.046 + 0.010 * ((ax / 0.060) ** 2)
        if co.y < -0.070 and lz < seam_lz + 0.004:
            cavity_m = (
                math.exp(-(((lz - (seam_lz - 0.004)) / 0.0065) ** 2))
                * _smoothstep(-0.095, -0.150, co.y)
                * math.exp(-((ax / 0.058) ** 2))
            )
            jaw_m = (
                _smoothstep(seam_lz + 0.003, seam_lz - 0.018, lz)
                * _smoothstep(-0.070, -0.130, co.y)
                * math.exp(-((ax / 0.084) ** 2))
            )
            co.z -= jaw_m * 0.028
            co.y += jaw_m * 0.008 + cavity_m * 0.015
        return co

    def sk_chancho_viseme(drop_z, upper_lift_z=0.0, width_scale=0.0, forward_pucker=0.0):
        def fn(co):
            lz = co.z - 1.545
            ax = abs(co.x)
            seam_lz = -0.046 + 0.010 * ((ax / 0.060) ** 2)
            lip_band = (
                math.exp(-(((lz - seam_lz) / 0.018) ** 2))
                * _smoothstep(-0.080, -0.150, co.y)
                * math.exp(-((ax / 0.072) ** 2))
            )
            if co.y < -0.070 and lz < seam_lz + 0.004:
                cavity_m = (
                    math.exp(-(((lz - (seam_lz - 0.004)) / 0.007) ** 2))
                    * _smoothstep(-0.095, -0.150, co.y)
                    * math.exp(-((ax / 0.058) ** 2))
                )
                jaw_m = (
                    _smoothstep(seam_lz + 0.003, seam_lz - 0.018, lz)
                    * _smoothstep(-0.070, -0.130, co.y)
                    * math.exp(-((ax / 0.084) ** 2))
                )
                co.z -= jaw_m * drop_z
                co.y += jaw_m * (drop_z * 0.30) + cavity_m * 0.015
            if upper_lift_z != 0.0 and co.y < -0.090 and lz >= seam_lz - 0.003 and lz < seam_lz + 0.026:
                up_m = (
                    math.exp(-(((lz - (seam_lz + 0.009)) / 0.012) ** 2))
                    * _smoothstep(-0.090, -0.150, co.y)
                    * math.exp(-((ax / 0.066) ** 2))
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
    make_key(head, "mouthOpen", sk_chancho_viseme(0.030, upper_lift_z=0.004))
    make_key(head, "viseme_AA", sk_chancho_viseme(0.038, upper_lift_z=0.007, width_scale=-0.06))
    make_key(head, "viseme_OO", sk_chancho_viseme(0.018, upper_lift_z=0.002, width_scale=-0.30, forward_pucker=0.019))
    make_key(head, "viseme_EE", sk_chancho_viseme(0.013, upper_lift_z=0.006, width_scale=0.20))
    make_key(head, "talk_chatter", sk_chancho_viseme(0.022, upper_lift_z=0.005, forward_pucker=0.005))

    # --- EYELIDS (Clip-free spherical chord clearance for boar eyes) ---
    eyelids.shape_key_add(name="Basis", from_mix=False)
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
            shell_extra = max(0.0, r - (EYE_R + 0.0024))
            az = math.atan2(rel.x, max(1e-5, -rel.y))
            phi = math.asin(_clamp(rel.z / r, -1.0, 1.0))
            inner_bias = -side * math.sin(az)
            phi_rim = math.radians(24.0 - 9.0 * inner_bias)
            v_frac = _clamp((phi_top - phi) / max(1e-4, phi_top - phi_rim), 0.0, 1.0)
            if v_frac <= 1e-4:
                return co
            if open_flare:
                phi_open_rim = math.radians(48.0 - 5.0 * inner_bias)
                phi_new = phi_top + (phi_open_rim - phi_top) * v_frac
            else:
                az_norm = min(1.0, abs(az) / math.radians(92.0))
                phi_closed_rim = math.radians(-58.0 + 14.0 * (az_norm ** 2))
                phi_new = phi_top + (phi_closed_rim - phi_top) * v_frac
            cp = math.cos(phi_new)
            sp = math.sin(phi_new)
            p1 = Vector((r * cp * math.sin(az), -r * cp * math.cos(az), r * sp))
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
                p1 += push_dir * ((min_clear - d_closest) / max(t_closest, 0.25))
            return center + p1
        return fn

    make_key(eyelids, "blink", sk_lid(only_left=False))
    make_key(eyelids, "winkLeft", sk_lid(only_left=True))
    make_key(eyelids, "browRaise", sk_lid(only_left=False, open_flare=True))

    # --- BROWS ---
    brows.shape_key_add(name="Basis", from_mix=False)
    make_key(brows, "browRaise", lambda co: Vector((co.x, co.y - 0.006, co.z + 0.011)))
    make_key(
        brows,
        "winkLeft",
        lambda co: Vector((
            co.x,
            co.y - 0.003 if co.x > 0.0 else co.y,
            co.z - 0.006 if co.x > 0.0 else co.z + 0.004,
        )),
    )

    # --- SNOUT ---
    snout.shape_key_add(name="Basis", from_mix=False)
    make_key(snout, "mouthLeft", lambda co: Vector((co.x + 0.009, co.y, co.z + 0.003)))
    make_key(snout, "mouthRight", lambda co: Vector((co.x - 0.009, co.y, co.z + 0.003)))
    make_key(snout, "kissPout", lambda co: Vector((co.x, co.y - 0.010, co.z + 0.004)))

    # --- TUSKS & CIGAR ---
    tusks.shape_key_add(name="Basis", from_mix=False)
    make_key(tusks, "jawOpen", lambda co: Vector((co.x, co.y + 0.008, co.z - 0.025)))
    make_key(tusks, "mouthOpen", lambda co: Vector((co.x, co.y + 0.008, co.z - 0.026)))
    make_key(tusks, "viseme_AA", lambda co: Vector((co.x, co.y + 0.010, co.z - 0.032)))
    make_key(tusks, "viseme_OO", lambda co: Vector((co.x * 0.90, co.y - 0.010, co.z - 0.014)))
    make_key(tusks, "viseme_EE", lambda co: Vector((co.x * 1.08, co.y + 0.004, co.z - 0.009)))
    make_key(tusks, "talk_chatter", lambda co: Vector((co.x, co.y + 0.005, co.z - 0.018)))
    make_key(tusks, "mouthLeft", lambda co: Vector((co.x + 0.014, co.y, co.z)))
    make_key(tusks, "mouthRight", lambda co: Vector((co.x - 0.014, co.y, co.z)))
    make_key(tusks, "smirk", lambda co: Vector((co.x - 0.004, co.y + 0.004, co.z + 0.009 if co.x < 0 else co.z)))

    cigar.shape_key_add(name="Basis", from_mix=False)
    make_key(cigar, "smirk", lambda co: Vector((co.x - 0.005, co.y + 0.007, co.z + 0.013)))
    make_key(cigar, "mouthLeft", lambda co: Vector((co.x + 0.018, co.y + 0.002, co.z - 0.002)))
    make_key(cigar, "mouthRight", lambda co: Vector((co.x - 0.016, co.y + 0.002, co.z + 0.004)))
    make_key(cigar, "kissPout", lambda co: Vector((co.x + 0.010, co.y - 0.015, co.z)))
    make_key(cigar, "jawOpen", lambda co: Vector((co.x, co.y + 0.008, co.z - 0.024)))
    make_key(cigar, "mouthOpen", lambda co: Vector((co.x, co.y + 0.008, co.z - 0.025)))
    make_key(cigar, "viseme_AA", lambda co: Vector((co.x, co.y + 0.010, co.z - 0.031)))
    make_key(cigar, "viseme_OO", lambda co: Vector((co.x + 0.007, co.y - 0.012, co.z - 0.013)))
    make_key(cigar, "viseme_EE", lambda co: Vector((co.x - 0.006, co.y + 0.004, co.z - 0.009)))
    make_key(cigar, "talk_chatter", lambda co: Vector((co.x, co.y + 0.005, co.z - 0.017)))


def build_el_chancho_v4(save_blend=None):
    _clear_scene_safe()
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    lights_col = bpy.data.collections.new("StudioLights")
    scene.collection.children.link(lights_col)
    for lname, ltype, energy, loc, rot_deg in [
        ("KeyLight", "AREA", 280.0, (2.2, -2.4, 2.8), (52, 0, 38)),
        ("FillLight", "AREA", 110.0, (-2.5, -1.8, 1.9), (65, 0, -45)),
        ("RimLight", "AREA", 190.0, (0.4, 2.5, 2.4), (125, 0, 12)),
    ]:
        ld = bpy.data.lights.new(lname, type=ltype)
        ld.energy = energy
        ld.size = 1.6
        lo = bpy.data.objects.new(lname, ld)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        lights_col.objects.link(lo)

    char_col = bpy.data.collections.new(COLLECTION_NAME)
    scene.collection.children.link(char_col)

    mats = build_chancho_materials()
    head = build_chancho_head(mats, char_col)
    face_objs = build_chancho_face_parts(mats, char_col)
    ears = build_chancho_ears(mats, char_col)
    cap = build_butcher_cap(mats, char_col)
    torso_objs = build_heavy_torso_apron_suspenders(mats, char_col)
    sleeves, arms, nails = build_heavy_arms_and_hands(mats, char_col)
    belt, belt_buckle, pants, boots, tail = build_heavy_lower_body_and_tail(mats, char_col)

    all_meshes = [
        head, face_objs["eyes"], face_objs["eyelids"], face_objs["brows"],
        face_objs["snout"], face_objs["tusks"], face_objs["cigar"],
        ears, cap, torso_objs["neck"], torso_objs["shirt"], torso_objs["collar"],
        torso_objs["apron"], torso_objs["suspenders"], torso_objs["buckles"],
        sleeves, arms, nails, belt, belt_buckle, pants, boots, tail,
    ]

    for ob in all_meshes:
        with bpy.context.temp_override(object=ob, active_object=ob,
                                       selected_objects=[ob], selected_editable_objects=[ob]):
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        if ob.name != "Chancho_Eyes":
            add_uv_projection(ob, scale=5.0)

    add_chancho_shape_keys(
        head,
        face_objs["eyelids"],
        face_objs["brows"],
        face_objs["snout"],
        face_objs["tusks"],
        face_objs["cigar"],
    )

    arm_ob = build_chancho_armature(char_col)

    bind_rigid(head, arm_ob, "head")
    bind_rigid(face_objs["eyes"], arm_ob, "head")
    bind_rigid(face_objs["eyelids"], arm_ob, "head")
    bind_rigid(face_objs["brows"], arm_ob, "head")
    bind_rigid(face_objs["snout"], arm_ob, "head")
    bind_rigid(face_objs["tusks"], arm_ob, "jaw")
    bind_rigid(face_objs["cigar"], arm_ob, "jaw")
    bind_rigid(cap, arm_ob, "hat")
    bind_rigid(torso_objs["collar"], arm_ob, "chest")
    bind_rigid(torso_objs["buckles"], arm_ob, "chest")
    bind_rigid(belt, arm_ob, "pelvis")
    bind_rigid(belt_buckle, arm_ob, "pelvis")

    bind_smooth_armature(ears, arm_ob, {"head", "ear.L", "ear.R"})
    bind_smooth_armature(torso_objs["neck"], arm_ob, {"chest", "neck", "head"})
    bind_smooth_armature(torso_objs["shirt"], arm_ob, {"pelvis", "spine.01", "spine.02", "chest", "clavicle.L", "clavicle.R"})
    bind_smooth_armature(torso_objs["apron"], arm_ob, {"pelvis", "spine.01", "spine.02", "chest"})
    bind_smooth_armature(torso_objs["suspenders"], arm_ob, {"pelvis", "spine.01", "spine.02", "chest", "clavicle.L", "clavicle.R"})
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
    bind_smooth_armature(nails, arm_ob, arm_bones)
    bind_smooth_armature(pants, arm_ob, {"pelvis", "thigh.L", "shin.L", "thigh.R", "shin.R"})
    bind_smooth_armature(boots, arm_ob, {"shin.L", "foot.L", "toe.L", "shin.R", "foot.R", "toe.R"})
    bind_rigid(tail, arm_ob, "pelvis")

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
    out = os.path.join(THIS_DIR, "el_chancho_v4_wip.blend")
    if "--" in sys.argv:
        extra = sys.argv[sys.argv.index("--") + 1:]
        if "--out" in extra:
            out = extra[extra.index("--out") + 1]
    print(build_el_chancho_v4(save_blend=out))
