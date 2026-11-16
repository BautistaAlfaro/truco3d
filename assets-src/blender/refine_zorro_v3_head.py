"""Don Renzo V3 — FASE 2: Organic Head & Face Refinement (Iteration 2) in Blender 5.2.1 LTS.

Fixes all visual defects spotted in Checkpoint 1 inspection:
  1. Continuous neck extending down to Z=1.295 inside Zorro_Collar / Zorro_Lengue.
  2. Smooth vertex-color ("FurBlend") shader transition on Zorro_Head — zero jagged polygon borders!
  3. True sculpted fox nose pad (Zorro_Nose) with nostrils + philtrum + mouth seam.
  4. Deep-set almond eyes with radial amber iris + limbal ring + glossy pupil,
     cupped by thick, fleshy, contoured upper & lower eyelids.
  5. Anatomical concave ears angled cleanly clear of the chambergo brim, plus raised HatBand.
"""

import json
import math
import os
import shutil
import sys
import bpy
import bmesh
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SKILLS_QA_DIR = os.path.join(ROOT, ".agents", "skills", "blender-asset-qa", "scripts")
sys.path.insert(0, SKILLS_QA_DIR)
import qa_check  # noqa: E402

BASE_BLEND = os.path.join(ROOT, "assets-src", "blender", "el_zorro_v3_base.blend")
WIP_BLEND = os.path.join(ROOT, "assets-src", "blender", "el_zorro_v3_head_wip.blend")
OUT_DIR = os.path.join(ROOT, "apps", "web", "public", "concepts")
ART_DIR = r"C:\Users\bauti\.gemini\antigravity\brain\e8afe5ce-ab5a-4b64-ab11-3639e5038c51"


def remove_obj(name: str) -> None:
    o = bpy.data.objects.get(name)
    if o:
        bpy.data.objects.remove(o, do_unlink=True)


def ensure_mat(name: str, color=None, rough=0.65, spec=0.35):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
    for n in m.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            if color is not None:
                n.inputs["Base Color"].default_value = (*color, 1.0)
            n.inputs["Roughness"].default_value = rough
            if "Specular IOR Level" in n.inputs:
                n.inputs["Specular IOR Level"].default_value = spec
    return m


def build_head_fur_material():
    """Smooth vertex-color driven fox fur shader (Auburn / Dark Brow / Cream)."""
    m = bpy.data.materials.get("Fur_Head_Blended")
    if m is None:
        m = bpy.data.materials.new("Fur_Head_Blended")
    nt = m.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.72
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.25
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.06

    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "FurBlend"

    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def build_eye_iris_material():
    """Procedural warm amber fox iris with dark limbal ring and crisp black pupil."""
    m = bpy.data.materials.get("Eye_Amber_Pro")
    if m is None:
        m = bpy.data.materials.new("Eye_Amber_Pro")
    nt = m.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.06
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.90
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.65
        bsdf.inputs["Coat Roughness"].default_value = 0.03

    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "EyeCol"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def smart_uv_unwrap(obj: bpy.types.Object) -> None:
    if not obj.data.uv_layers:
        obj.data.uv_layers.new(name="UVMap")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0 + 1e-6)))
    return t * t * (3.0 - 2.0 * t)


def build_organic_head():
    remove_obj("Zorro_Brows")
    remove_obj("Zorro_Head")
    remove_obj("Zorro_Nose")

    # High-res manifold UV sphere sculpted into anatomical fox skull + muzzle + continuous neck
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=44, radius=1.0)

    for v in bm.verts:
        ux, uy, uz = v.co.x, v.co.y, v.co.z

        # Base cranium
        x = ux * 0.095
        y = uy * 0.092 - 0.008
        z = uz * 0.108 + 1.500

        # Narrow top dome slightly, broaden cheekbones
        if uz > 0.25:
            x *= 1.0 - 0.18 * (uz - 0.25)

        # 1. Anatomical Forehead-to-Muzzle "Stop" + Muzzle Protrusion
        muzzle_w = max(0.0, -uy - 0.12) / 0.88
        muzzle_z = math.exp(-((uz + 0.20) / 0.34) ** 2)
        muzzle_x = math.exp(-(ux / 0.50) ** 2)
        m_fac = muzzle_w * muzzle_z * muzzle_x
        y -= 0.122 * m_fac
        x *= 1.0 - 0.44 * m_fac
        z -= 0.028 * m_fac

        # Gentle concave stop between brow (uz ~ 0.15) and nasal bridge (uz ~ -0.05)
        stop_dip = max(0.0, -uy - 0.4) * math.exp(-(ux / 0.26) ** 2) * math.exp(-((uz - 0.08) / 0.14) ** 2)
        y += 0.010 * stop_dip

        # Rounded nasal bridge crest
        bridge = max(0.0, -uy - 0.30) * math.exp(-(ux / 0.22) ** 2) * math.exp(-((uz + 0.14) / 0.26) ** 2)
        z += 0.009 * bridge
        y -= 0.008 * bridge

        # Whisker pads (fleshy cushions on sides of upper muzzle)
        ax = abs(x)
        if uy < -0.35:
            wp = math.exp(-((ax - 0.022) / 0.016) ** 2) * math.exp(-((z - 1.442) / 0.016) ** 2)
            y -= 0.009 * wp * muzzle_w
            x += math.copysign(0.006 * wp * muzzle_w, ux)

        # 2. Deep Recessed Orbital Eye Sockets (around x=±0.039, y=-0.068, z=1.512)
        d_eye = math.hypot((ax - 0.039) / 0.026, (z - 1.512) / 0.022)
        if uy < -0.10 and d_eye < 1.35:
            sock = math.cos(min(1.0, d_eye / 1.35) * math.pi * 0.5) ** 1.3
            y += 0.030 * sock

        # 3. Sculpted Brow Ridge overhanging eye socket (cunning arch)
        if uy < -0.10:
            brow_z = 1.534 + 0.006 * math.sin((ax - 0.015) / 0.050 * math.pi)
            d_brow = math.hypot((ax - 0.042) / 0.030, (z - brow_z) / 0.012)
            if d_brow < 1.0:
                bf = (1.0 - d_brow ** 2) ** 1.4
                y -= 0.017 * bf
                z += 0.005 * bf

        # 4. Mouth Seam, Upper Lip & Chin/Lower Jaw (clearly visible in front, 3/4, side)
        if y < -0.095:
            mouth_z = 1.434 + 0.006 * min(1.0, (ax / 0.042) ** 1.5)
            dz_m = z - mouth_z
            if abs(dz_m) < 0.009 and ax < 0.046:
                seam = (1.0 - abs(dz_m) / 0.009) * (1.0 - (ax / 0.046) ** 2)
                y += 0.014 * seam
            # Upper whisker lip cushion
            if 0.004 < dz_m < 0.018 and ax < 0.044:
                ul = math.sin((dz_m - 0.004) / 0.014 * math.pi) * (1.0 - (ax / 0.044) ** 2)
                y -= 0.005 * ul
            if -0.028 < dz_m < -0.002 and ax < 0.038:
                chin = math.sin((-dz_m - 0.002) / 0.026 * math.pi) * (1.0 - (ax / 0.038) ** 2)
                y -= 0.007 * chin
                z -= 0.004 * chin

        # 5. Flared Layered Fox Cheek Fur Tufts
        if ax > 0.050 and uz < 0.16 and uy > -0.65:
            t1 = math.exp(-((z - 1.462) / 0.022) ** 2) * math.exp(-((y + 0.028) / 0.045) ** 2)
            t2 = math.exp(-((z - 1.430) / 0.018) ** 2) * math.exp(-((y + 0.020) / 0.042) ** 2)
            flare = 0.046 * t1 + 0.036 * t2
            x += math.copysign(flare, ux)
            y += 0.014 * (t1 + t2)

        # 6. Continuous Anatomical Neck extending down to Z=1.292 (inside shirt collar!)
        if uz < -0.58:
            # Map uz in [-0.58, -1.0] -> Z in [1.415, 1.292]
            nt = (-0.58 - uz) / 0.42  # 0..1
            nt_smooth = nt * nt * (3.0 - 2.0 * nt)
            # Keep horizontal cross-section as a clean neck cylinder (radius ~0.054) centered at (0, 0.005)
            horiz_len = math.hypot(ux, uy) + 1e-6
            neck_rx = 0.052 + 0.006 * nt_smooth
            neck_ry = 0.054 + 0.006 * nt_smooth
            nx = (ux / horiz_len) * neck_rx * min(1.0, horiz_len / 0.45)
            ny = (uy / horiz_len) * neck_ry * min(1.0, horiz_len / 0.45) + 0.005
            nz = 1.415 - 0.123 * nt
            x = x * (1.0 - nt_smooth) + nx * nt_smooth
            y = y * (1.0 - nt_smooth) + ny * nt_smooth
            z = z * (1.0 - nt_smooth) + nz * nt_smooth

        v.co = Vector((x, y, z))

    bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.25, use_axis_x=True, use_axis_y=True, use_axis_z=True)

    me = bpy.data.meshes.new("Zorro_Head_Mesh")
    bm.to_mesh(me)
    bm.free()

    # Paint smooth vertex color attribute "FurBlend"
    col_attr = me.color_attributes.new(name="FurBlend", type="BYTE_COLOR", domain="CORNER")
    c_auburn = Vector((0.58, 0.21, 0.065))
    c_cream = Vector((0.88, 0.80, 0.68))
    c_brow = Vector((0.24, 0.10, 0.04))
    c_mouth = Vector((0.22, 0.12, 0.10))

    for poly in me.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            co = me.vertices[vi].co
            ax = abs(co.x)

            # Smooth cream mask on lower muzzle, lower cheeks, chin, and front throat
            cream_line = 1.448 - 0.08 * max(0.0, -co.y - 0.06) + 0.012 * math.exp(-((ax - 0.08) / 0.05) ** 2)
            w_cream = (1.0 - smoothstep(cream_line - 0.012, cream_line + 0.012, co.z)) * (
                1.0 - smoothstep(0.005, 0.032, co.y)
            )
            # Soft dark brow accent along brow arch
            w_brow = (
                math.exp(-((co.z - 1.535) / 0.008) ** 2)
                * math.exp(-((ax - 0.042) / 0.024) ** 2)
                * (1.0 - smoothstep(-0.075, -0.052, co.y))
            )
            # Crisp dark shadow inside mouth seam
            mouth_z = 1.434 + 0.006 * min(1.0, (ax / 0.042) ** 1.5)
            w_mouth = (
                math.exp(-((co.z - mouth_z) / 0.0045) ** 2)
                * (1.0 - smoothstep(0.036, 0.046, ax))
                * (1.0 - smoothstep(-0.115, -0.095, co.y))
            )

            col = c_auburn.lerp(c_cream, w_cream)
            col = col.lerp(c_brow, min(0.90, w_brow * 0.95))
            col = col.lerp(c_mouth, min(0.85, w_mouth * 0.92))
            col_attr.data[li].color = (col.x, col.y, col.z, 1.0)

    obj = bpy.data.objects.new("Zorro_Head", me)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(build_head_fur_material())
    smart_uv_unwrap(obj)

    # Sculpted 3D Fox Nose Pad (glossy dark leather button capping the tip of the muzzle)
    bm_n = bmesh.new()
    bmesh.ops.create_uvsphere(bm_n, u_segments=24, v_segments=16, radius=1.0)
    for v in bm_n.verts:
        nx = v.co.x * 0.0165
        ny = v.co.y * 0.0135
        nz = v.co.z * 0.0115
        if nz < 0:
            nx *= 1.0 - 0.42 * (-nz / 0.0115)
        if nz > 0:
            nx *= 1.0 + 0.14 * (nz / 0.0115)
        if ny < -0.002 and abs(abs(nx) - 0.0065) < 0.004 and abs(nz) < 0.004:
            ny += 0.0028
        v.co = Vector((nx, ny - 0.214, nz + 1.454))
    bmesh.ops.recalc_face_normals(bm_n, faces=bm_n.faces)
    me_n = bpy.data.meshes.new("Zorro_Nose_Mesh")
    bm_n.to_mesh(me_n)
    bm_n.free()
    for p in me_n.polygons:
        p.use_smooth = True
    obj_n = bpy.data.objects.new("Zorro_Nose", me_n)
    bpy.context.collection.objects.link(obj_n)
    obj_n.data.materials.append(ensure_mat("Nose_Black", (0.03, 0.025, 0.025), rough=0.22, spec=0.75))
    smart_uv_unwrap(obj_n)
    return obj, obj_n


def build_eyes_and_lids():
    remove_obj("Zorro_Eyes")
    remove_obj("Zorro_Eyelids")

    # 1. Expressive Amber Eyes recessed inside orbital sockets
    bm_e = bmesh.new()
    eye_centers = [(-0.039, -0.070, 1.512), (0.039, -0.070, 1.512)]
    for cx, cy, cz in eye_centers:
        res = bmesh.ops.create_uvsphere(bm_e, u_segments=32, v_segments=22, radius=0.0175)
        for v in res["verts"]:
            v.co += Vector((cx, cy, cz))

    me_e = bpy.data.meshes.new("Zorro_Eyes_Mesh")
    bm_e.to_mesh(me_e)
    bm_e.free()

    col_e = me_e.color_attributes.new(name="EyeCol", type="BYTE_COLOR", domain="CORNER")
    c_sclera = Vector((0.92, 0.88, 0.82))
    c_limbal = Vector((0.26, 0.10, 0.02))
    c_iris_out = Vector((0.76, 0.34, 0.04))
    c_iris_in = Vector((0.95, 0.65, 0.10))
    c_pupil = Vector((0.015, 0.012, 0.012))

    for poly in me_e.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            co = me_e.vertices[me_e.loops[li].vertex_index].co
            cx = 0.039 if co.x > 0 else -0.039
            dx = co.x - cx * 0.96
            dz = co.z - 1.512
            dy = co.y - (-0.070)
            if dy > -0.004:
                col = c_sclera
            else:
                r = math.hypot(dx, dz)
                r_pup = math.hypot(dx / 0.0040, dz / 0.0062)
                if r_pup < 1.0:
                    col = c_pupil
                elif r < 0.0110:
                    t = smoothstep(0.0042, 0.0110, r)
                    col = c_iris_in.lerp(c_iris_out, t)
                elif r < 0.0130:
                    t = smoothstep(0.0110, 0.0130, r)
                    col = c_iris_out.lerp(c_limbal, t)
                else:
                    t = smoothstep(0.0130, 0.0146, r)
                    col = c_limbal.lerp(c_sclera, t)
            col_e.data[li].color = (col.x, col.y, col.z, 1.0)

    obj_e = bpy.data.objects.new("Zorro_Eyes", me_e)
    bpy.context.collection.objects.link(obj_e)
    obj_e.data.materials.append(build_eye_iris_material())
    smart_uv_unwrap(obj_e)

    # 2. Thick, Fleshy Contoured Upper & Lower Eyelids wrapping around the recessed eyeball
    bm_l = bmesh.new()
    m_auburn = ensure_mat("Fur_Auburn")
    m_lash = ensure_mat("Fur_Dark")

    for sx in (-1.0, 1.0):
        eye_c = Vector((sx * 0.039, -0.070, 1.512))
        for is_upper in (True, False):
            segs = 20
            ring_pts = 10
            rings = []
            for i in range(segs + 1):
                t = i / segs
                ang_x = (t - 0.5) * math.pi * 1.15
                slant = (t - 0.5) * 0.0055
                arc_h = math.sin(t * math.pi)
                if is_upper:
                    z_off = 0.0042 + 0.0080 * arc_h + slant
                    thick = 0.0062 * (0.45 + 0.55 * arc_h)
                else:
                    z_off = -0.0090 - 0.0035 * arc_h + slant
                    thick = 0.0046 * (0.45 + 0.55 * arc_h)

                r_eye = 0.0195
                px = sx * (0.039 + r_eye * 0.96 * math.sin(ang_x))
                pz = 1.512 + z_off
                dy_sq = max(0.0001, r_eye ** 2 - (px - eye_c.x) ** 2 - (pz - eye_c.z) ** 2)
                py = eye_c.y - math.sqrt(dy_sq)
                pt_c = Vector((px, py, pz))
                normal = (pt_c - eye_c).normalized()
                tangent = Vector((sx, 0.0, 0.0))
                binorm = normal.cross(tangent).normalized()

                rv = []
                for j in range(ring_pts):
                    phi = 2 * math.pi * j / ring_pts
                    offset = normal * (thick * 0.72 * math.cos(phi)) + binorm * (thick * 1.25 * math.sin(phi))
                    rv.append(bm_l.verts.new(pt_c + offset))
                rings.append(rv)

            for i in range(segs):
                for j in range(ring_pts):
                    nj = (j + 1) % ring_pts
                    f = bm_l.faces.new((rings[i][j], rings[i+1][j], rings[i+1][nj], rings[i][nj]))
                    f.smooth = True
                    # Lashline inner edge gets dark, outer lid fold blends with auburn fur
                    f.material_index = 1 if (3 <= j <= 6) else 0
            bm_l.faces.new(reversed(rings[0])).material_index = 0
            bm_l.faces.new(rings[-1]).material_index = 0

    bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
    me_l = bpy.data.meshes.new("Zorro_Eyelids_Mesh")
    bm_l.to_mesh(me_l)
    bm_l.free()
    obj_l = bpy.data.objects.new("Zorro_Eyelids", me_l)
    bpy.context.collection.objects.link(obj_l)
    obj_l.data.materials.append(m_auburn)
    obj_l.data.materials.append(m_lash)
    smart_uv_unwrap(obj_l)
    return obj_e, obj_l


def build_ears():
    remove_obj("Zorro_Ears")

    bm = bmesh.new()
    for sx in (-1.0, 1.0):
        # Placed cleanly behind/outside the brim with organic outward flare (no hat clipping)
        base = Vector((sx * 0.076, 0.022, 1.588))
        tip = Vector((sx * 0.175, 0.055, 1.812))
        ear_up = (tip - base).normalized()
        ear_out = Vector((sx * 0.88, 0.28, -0.36)).normalized()
        ear_fwd = ear_up.cross(ear_out).normalized()
        if sx < 0:
            ear_fwd = -ear_fwd

        stations = [
            (0.00, 0.032, 0.016, 0.000),
            (0.22, 0.038, 0.018, 0.007),
            (0.48, 0.035, 0.015, 0.009),
            (0.74, 0.022, 0.010, 0.005),
            (0.92, 0.009, 0.005, 0.002),
            (1.00, 0.003, 0.003, 0.000),
        ]
        rings = []
        segs = 18
        length = (tip - base).length
        for t, hw, hd, scoop in stations:
            c = base + ear_up * (length * t)
            rv = []
            for i in range(segs):
                a = 2 * math.pi * i / segs
                ca, sa = math.cos(a), math.sin(a)
                front_push = scoop if sa < -0.1 else 0.0
                pt = c + ear_out * (hw * ca) + ear_fwd * (hd * sa + front_push)
                rv.append(bm.verts.new(pt))
            rings.append((t, rv))

        for k in range(len(rings) - 1):
            _, r0 = rings[k]
            _, r1 = rings[k + 1]
            for i in range(segs):
                ni = (i + 1) % segs
                f = bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
                f.smooth = True

        bm.faces.new(reversed(rings[0][1]))
        bm.faces.new(rings[-1][1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Zorro_Ears_Mesh")
    bm.to_mesh(me)
    bm.free()

    # Smooth vertex-colored FurBlend on ears (no jagged polygon steps!)
    col_attr = me.color_attributes.new(name="FurBlend", type="BYTE_COLOR", domain="CORNER")
    c_auburn = Vector((0.58, 0.21, 0.065))
    c_cream = Vector((0.90, 0.83, 0.72))
    c_dark = Vector((0.14, 0.09, 0.07))

    for poly in me.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            # Normalized height along ear (1.588 -> 1.812)
            tz = (co.z - 1.588) / 0.224
            w_tip = smoothstep(0.68, 0.88, tz)
            # Front inner ear cream mask
            w_cream = (1.0 - smoothstep(0.012, 0.036, co.y)) * smoothstep(0.18, 0.35, tz) * (1.0 - smoothstep(0.65, 0.80, tz))
            col = c_auburn.lerp(c_cream, w_cream * 0.92).lerp(c_dark, w_tip)
            col_attr.data[li].color = (col.x, col.y, col.z, 1.0)

    obj = bpy.data.objects.new("Zorro_Ears", me)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(build_head_fur_material())
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    smart_uv_unwrap(obj)
    return obj


def clean_chambergo():
    hat = bpy.data.objects.get("Zorro_Chambergo")
    hb = bpy.data.objects.get("Zorro_HatBand")
    if hat:
        # Seat hat snugly on brow, slightly forward/tilted so ears clear cleanly
        hat.location = Vector((0.0, -0.026, 1.592))
        for idx in range(len(hat.data.materials) - 1, -1, -1):
            if hat.data.materials[idx] and hat.data.materials[idx].name == "Silk_Crimson":
                hat.data.materials.pop(index=idx)
        bm = bmesh.new()
        bm.from_mesh(hat.data)
        # Slightly tuck rear brim (y > 0.06) inward/upward so it frames the ears without slicing them
        for v in bm.verts:
            if v.co.y > 0.06 and math.hypot(v.co.x, v.co.y) > 0.125:
                v.co.y *= 0.80
                v.co.z += 0.012
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(hat.data)
        bm.free()
        smart_uv_unwrap(hat)
    if hb:
        bm = bmesh.new()
        bm.from_mesh(hb.data)
        for v in bm.verts:
            v.co.z += 0.006
        bm.to_mesh(hb.data)
        bm.free()
        smart_uv_unwrap(hb)


def setup_neutral_studio_lighting():
    for name in ("KeyLight", "FillLight", "RimLight"):
        l_obj = bpy.data.objects.get(name)
        if l_obj and l_obj.type == "LIGHT":
            if name == "KeyLight":
                l_obj.data.energy = 190.0
                l_obj.data.color = (1.0, 0.98, 0.96)
            elif name == "FillLight":
                l_obj.data.energy = 120.0
                l_obj.data.color = (0.94, 0.96, 1.0)
            elif name == "RimLight":
                l_obj.data.energy = 95.0
                l_obj.data.color = (1.0, 1.0, 1.0)


def render_checkpoint_views():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 48
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.image_settings.file_format = "PNG"

    cam_data = bpy.data.cameras.new("HeadCheckpointCam")
    cam_obj = bpy.data.objects.new("HeadCheckpointCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    old_cam = scene.camera
    scene.camera = cam_obj

    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(ART_DIR, exist_ok=True)

    shots = [
        ((0.0, -0.88, 1.50), (0.0, -0.02, 1.49), "don_renzo_v3_head_front.png", 65.0),
        ((0.88, -0.04, 1.50), (0.0, -0.04, 1.49), "don_renzo_v3_head_side.png", 65.0),
        ((-0.56, -0.68, 1.54), (0.0, -0.03, 1.49), "don_renzo_v3_head_3q.png", 65.0),
        ((-0.24, -0.46, 1.49), (0.0, -0.10, 1.47), "don_renzo_v3_head_closeup.png", 72.0),
    ]
    for loc, tgt, fname, lens in shots:
        cam_data.lens = lens
        cam_obj.location = Vector(loc)
        cam_obj.rotation_euler = (Vector(tgt) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
        out_p = os.path.join(OUT_DIR, fname)
        scene.render.filepath = out_p
        bpy.ops.render.render(write_still=True)
        shutil.copy2(out_p, os.path.join(ART_DIR, fname))

    scene.camera = old_cam
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def main():
    bpy.ops.wm.open_mainfile(filepath=BASE_BLEND)
    build_organic_head()
    build_eyes_and_lids()
    build_ears()
    clean_chambergo()
    setup_neutral_studio_lighting()

    bpy.ops.wm.save_as_mainfile(filepath=WIP_BLEND)

    qa = qa_check.run(
        objects=["Zorro_Head", "Zorro_Nose", "Zorro_Eyes", "Zorro_Eyelids", "Zorro_Ears", "Zorro_Chambergo", "Zorro_HatBand"],
        profile="game",
    )
    print("HEAD_QA:", json.dumps({"pass": qa["pass"], "errors": qa["errors"], "warnings": qa["warnings"]}))

    render_checkpoint_views()


if __name__ == "__main__":
    main()
