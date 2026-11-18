"""Don Renzo V3 — ETAPA B: Body Refinement, PBR Materials, Texture Bake, Rig & Animations.

Starts from `assets-src/blender/el_zorro_v3_head_wip.blend` (leaving
`el_zorro_v3_base.blend`, `el_zorro_v3_rig_blockout.blend`, and
`el_zorro_v3_head_wip.blend` intact).

Outputs:
  - `assets-src/blender/el_zorro_v3_final.blend`
  - `apps/web/public/models/el_zorro_v3.glb`
"""

import json
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
_MAIN_ROOT = r"C:\Users\bauti\Desktop\PROYECTOS\truco3d"
SKILLS_RIG_DIR = next(
    (p for p in [
        os.path.join(ROOT, ".agents", "skills", "blender-character-rigging", "scripts"),
        os.path.join(_MAIN_ROOT, ".agents", "skills", "blender-character-rigging", "scripts"),
    ] if os.path.isdir(p)),
    os.path.join(ROOT, ".agents", "skills", "blender-character-rigging", "scripts"),
)
SKILLS_QA_DIR = next(
    (p for p in [
        os.path.join(ROOT, ".agents", "skills", "blender-asset-qa", "scripts"),
        os.path.join(_MAIN_ROOT, ".agents", "skills", "blender-asset-qa", "scripts"),
    ] if os.path.isdir(p)),
    os.path.join(ROOT, ".agents", "skills", "blender-asset-qa", "scripts"),
)
sys.path.insert(0, SKILLS_RIG_DIR)
sys.path.insert(0, SKILLS_QA_DIR)

import bind_mesh  # noqa: E402
import rig_check  # noqa: E402
import qa_check  # noqa: E402

HEAD_WIP_BLEND = os.path.join(ROOT, "assets-src", "blender", "el_zorro_v3_head_wip.blend")
FINAL_BLEND = os.path.join(ROOT, "assets-src", "blender", "el_zorro_v3_final.blend")
OUT_GLB = os.path.join(ROOT, "apps", "web", "public", "models", "el_zorro_v3.glb")
TEX_DIR = os.path.join(ROOT, "assets-src", "blender", "textures")


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0 + 1e-6)))
    return t * t * (3.0 - 2.0 * t)


def smart_uv(obj: bpy.types.Object) -> None:
    if not obj.data.uv_layers:
        obj.data.uv_layers.new(name="UVMap")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")


def apply_all_geo_modifiers(obj: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        if mod.type in {"MIRROR", "SOLIDIFY", "SUBSURF"}:
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception as exc:
                print(f"WARN: could not apply {mod.name} on {obj.name}: {exc}")


def refine_body_and_clothing():
    """Apply symmetry/subsurf cleanly, convert any curve (WatchChain) to mesh, smooth tail fur transition, add vest pinstripe & UVs."""
    # Convert any Curve (Zorro_WatchChain) to Mesh first so it can be UV'd and weighted
    for o in list(bpy.data.objects):
        if o.name.startswith("Zorro_") and o.type == "CURVE":
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.convert(target="MESH")

    # 1. Apply Mirror/Subsurf/Solidify on body & hat objects so everything is clean single-mesh for rigging
    for o in list(bpy.data.objects):
        if o.name.startswith("Zorro_") and o.type == "MESH":
            if o.name == "Zorro_Arms":
                # Extend only the three finger roots into each palm. Keep their
                # tips and separate articulated islands unchanged.
                bm_digits = bmesh.new()
                bm_digits.from_mesh(o.data)
                unseen = set(bm_digits.verts)
                while unseen:
                    stack = [unseen.pop()]
                    island = []
                    while stack:
                        v = stack.pop()
                        island.append(v)
                        for edge in v.link_edges:
                            neighbor = edge.other_vert(v)
                            if neighbor in unseen:
                                unseen.remove(neighbor)
                                stack.append(neighbor)
                    if len(island) != 32 or sum(v.co.x for v in island) / 32 <= 0.41:
                        continue
                    root_x = min(v.co.x for v in island)
                    tip_x = max(v.co.x for v in island)
                    outer_finger = sum(v.co.y for v in island) / 32 < -0.04
                    for v in island:
                        along_finger = (v.co.x - root_x) / (tip_x - root_x)
                        root_falloff = 1.0 - smoothstep(0.1, 0.6, along_finger)
                        v.co.x -= 0.012 * root_falloff
                        if outer_finger:
                            v.co.z += 0.010 * root_falloff
                bm_digits.to_mesh(o.data)
                bm_digits.free()
            if o.name == "Zorro_Buttons":
                # Seat the raised ornaments against the shirt, not in midair.
                for v in o.data.vertices:
                    v.co.y += 0.012
            if o.name == "Zorro_Pants":
                # A crotch vertex crosses the mirror plane and doubles the seam.
                for v in o.data.vertices:
                    if v.co.x < 0:
                        v.co.x = 0.0
            apply_all_geo_modifiers(o)
            # Clean duplicate verts & ensure normals
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
            if o.name in {"Zorro_Pants", "Zorro_Vest"}:
                # The mirrored half retains invisible center caps after welding.
                center_caps = [
                    face for face in bm.faces
                    if all(abs(v.co.x) < 1e-5 for v in face.verts)
                ]
                bmesh.ops.delete(bm, geom=center_caps, context="FACES")
            if o.name == "Zorro_Vest":
                # Keep the layered shoulder clear of the torso without a hard edge.
                for v in bm.verts:
                    x, _, z = v.co
                    if abs(x) > 0.07 and z > 1.10:
                        fade = min(1.0, (abs(x) - 0.07) / 0.025, (z - 1.10) / 0.06)
                        v.co.x += math.copysign(0.003 * fade, x)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            for f in bm.faces:
                f.smooth = True
            bm.to_mesh(o.data)
            bm.free()
            smart_uv(o)

    # 2. Smooth vertex-colored tail fur (auburn base -> cream tip, no jagged polygon seam)
    tail = bpy.data.objects.get("Zorro_Tail")
    if tail:
        me = tail.data
        me.materials.clear()
        head_mat = bpy.data.materials.get("Fur_Head_Blended")
        if head_mat:
            me.materials.append(head_mat)
        col_attr = me.color_attributes.get("FurBlend") or me.color_attributes.new(
            name="FurBlend", type="BYTE_COLOR", domain="CORNER"
        )
        c_auburn = Vector((0.55, 0.20, 0.06))
        c_cream = Vector((0.90, 0.83, 0.72))
        # Tail tip is around X < -0.22, Z < 0.36
        for poly in me.polygons:
            for li in poly.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co
                d_tip = math.hypot(co.x - (-0.30), co.z - 0.24)
                w_tip = 1.0 - smoothstep(0.11, 0.19, d_tip)
                col = c_auburn.lerp(c_cream, w_tip)
                col_attr.data[li].color = (col.x, col.y, col.z, 1.0)

    # 3. Give Vest_Pinstripe subtle procedural pinstripe + cloth roughness in vertex color for baking
    vest = bpy.data.objects.get("Zorro_Vest")
    if vest:
        me = vest.data
        m_vest = bpy.data.materials.new("Vest_Pinstripe_Baked")
        nt = m_vest.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = 0.78
        if "Sheen Weight" in bsdf.inputs:
            bsdf.inputs["Sheen Weight"].default_value = 0.35
        attr = nt.nodes.new("ShaderNodeAttribute")
        attr.attribute_name = "VestCol"
        nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        me.materials.clear()
        me.materials.append(m_vest)

        col_v = me.color_attributes.new(name="VestCol", type="BYTE_COLOR", domain="CORNER")
        c_base = Vector((0.095, 0.095, 0.105))
        c_stripe = Vector((0.18, 0.18, 0.20))
        for poly in me.polygons:
            for li in poly.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co
                stripe = 1.0 if abs(math.sin(co.x * 180.0)) > 0.92 else 0.0
                c = c_base.lerp(c_stripe, stripe * 0.7)
                col_v.data[li].color = (c.x, c.y, c.z, 1.0)

    # 4. Refine PBR roughness/albedo values on remaining cloth/leather/metal materials
    mat_tweaks = {
        "Hat_Charcoal": ((0.06, 0.055, 0.06), 0.78, 0.0),
        "Silk_Crimson": ((0.52, 0.06, 0.07), 0.42, 0.0),
        "Shirt_Linen": ((0.82, 0.79, 0.73), 0.80, 0.0),
        "Pants_Dark": ((0.07, 0.07, 0.08), 0.76, 0.0),
        "Boots_Leather": ((0.14, 0.09, 0.06), 0.38, 0.0),
        "Metal_Silver": ((0.78, 0.76, 0.72), 0.24, 1.0),
    }
    for mname, (col, rough, metal) in mat_tweaks.items():
        m = bpy.data.materials.get(mname)
        if m:
            for n in m.node_tree.nodes:
                if n.type == "BSDF_PRINCIPLED":
                    n.inputs["Base Color"].default_value = (*col, 1.0)
                    n.inputs["Roughness"].default_value = rough
                    n.inputs["Metallic"].default_value = metal


def refine_fox_face():
    """Shorten and broaden the muzzle while preserving the skinned topology."""
    head = bpy.data.objects["Zorro_Head"]
    for vertex in head.data.vertices:
        co = vertex.co
        muzzle = smoothstep(-0.10, -0.19, co.y)
        muzzle *= smoothstep(1.395, 1.425, co.z)
        muzzle *= 1.0 - smoothstep(1.495, 1.535, co.z)
        co.y += 0.028 * muzzle
        co.x *= 1.0 + 0.17 * muzzle

    nose = bpy.data.objects["Zorro_Nose"]
    for vertex in nose.data.vertices:
        vertex.co.y += 0.028


def bake_vertex_color_textures():
    """Bake vertex-color attributes (FurBlend, EyeCol, VestCol) to packed PNGs for glTF 2.0 parity."""
    os.makedirs(TEX_DIR, exist_ok=True)
    scene = bpy.context.scene
    old_engine = scene.render.engine
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 4
    scene.cycles.bake_type = "EMIT"

    bake_jobs = [
        ("Fur_Head_Blended", "FurBlend", ["Zorro_Head"], "don_renzo_v3_head_fur.png", 1024),
        ("Fur_Ears_Blended", "FurBlend", ["Zorro_Ears"], "don_renzo_v3_ears_fur.png", 512),
        ("Fur_Tail_Blended", "FurBlend", ["Zorro_Tail"], "don_renzo_v3_tail_fur.png", 512),
        ("Eye_Amber_Pro", "EyeCol", ["Zorro_Eyes"], "don_renzo_v3_eye.png", 512),
        ("Vest_Pinstripe_Baked", "VestCol", ["Zorro_Vest"], "don_renzo_v3_vest.png", 512),
    ]

    # Ensure Zorro_Ears and Zorro_Tail have their own material instances so bakes never overwrite each other
    for oname, mname in [("Zorro_Ears", "Fur_Ears_Blended"), ("Zorro_Tail", "Fur_Tail_Blended")]:
        o = bpy.data.objects.get(oname)
        if o and o.data.materials:
            m_copy = o.data.materials[0].copy()
            m_copy.name = mname
            o.data.materials[0] = m_copy

    for mat_name, attr_name, obj_names, png_name, res in bake_jobs:
        mat = bpy.data.materials.get(mat_name)
        if not mat:
            continue
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        emit = nt.nodes.new("ShaderNodeEmission")
        attr = nt.nodes.new("ShaderNodeAttribute")
        attr.attribute_name = attr_name
        nt.links.new(attr.outputs["Color"], emit.inputs["Color"])
        nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])

        img = bpy.data.images.new(png_name, width=res, height=res)
        img_node = nt.nodes.new("ShaderNodeTexImage")
        img_node.image = img
        nt.nodes.active = img_node

        bpy.ops.object.select_all(action="DESELECT")
        active_o = None
        for oname in obj_names:
            o = bpy.data.objects.get(oname)
            if o:
                o.select_set(True)
                active_o = o
        if active_o is None:
            continue
        bpy.context.view_layer.objects.active = active_o
        bpy.ops.object.bake(type="EMIT", margin=4)

        png_path = os.path.join(TEX_DIR, png_name)
        img.filepath_raw = png_path
        img.file_format = "PNG"
        img.save()
        img.pack()

        # Rewire Principled BSDF cleanly to baked Image Texture (100% glTF-compatible!)
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = 0.08 if mat_name == "Eye_Amber_Pro" else 0.74
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        print("BAKED_AND_PACKED:", png_path)

    scene.render.engine = old_engine


def add_facial_shape_keys():
    """Add glTF morph targets on Zorro_Head and Zorro_Eyelids for Truco signals & blinking."""
    head = bpy.data.objects.get("Zorro_Head")
    lids = bpy.data.objects.get("Zorro_Eyelids")

    if head:
        head.shape_key_add(name="Basis", from_mix=False)
        basis = head.data.shape_keys.key_blocks["Basis"].data

        def add_head_key(kname, deform_fn):
            kb = head.shape_key_add(name=kname, from_mix=False)
            kb.value = 0.0
            for i, b in enumerate(basis):
                kb.data[i].co = deform_fn(b.co.copy())

        # SignalType.EYEBROWS (browRaise)
        def fn_brow(co):
            ax = abs(co.x)
            if co.y < -0.05 and 1.522 <= co.z <= 1.555 and ax < 0.075:
                w = math.exp(-((co.z - 1.536) / 0.014) ** 2) * (1.0 - smoothstep(0.055, 0.078, ax))
                co.z += 0.011 * w
            return co

        # SignalType.MOUTH_LEFT
        def fn_mouth_left(co):
            if co.y < -0.09 and co.z < 1.452 and co.x > -0.01:
                w = math.exp(-((co.z - 1.434) / 0.018) ** 2) * smoothstep(-0.005, 0.035, co.x)
                co.x += 0.010 * w
                co.z += 0.005 * w
            return co

        # SignalType.MOUTH_RIGHT
        def fn_mouth_right(co):
            if co.y < -0.09 and co.z < 1.452 and co.x < 0.01:
                w = math.exp(-((co.z - 1.434) / 0.018) ** 2) * smoothstep(-0.005, 0.035, -co.x)
                co.x -= 0.010 * w
                co.z += 0.005 * w
            return co

        # Confident Truco smirk
        def fn_smirk(co):
            ax = abs(co.x)
            if co.y < -0.09 and 1.415 <= co.z <= 1.448 and ax > 0.012:
                w = math.exp(-((co.z - 1.434) / 0.014) ** 2) * smoothstep(0.015, 0.044, ax)
                co.z += 0.008 * w
                co.y += 0.004 * w
            return co

        add_head_key("browRaise", fn_brow)
        add_head_key("mouthLeft", fn_mouth_left)
        add_head_key("mouthRight", fn_mouth_right)
        add_head_key("smirk", fn_smirk)

    if lids:
        lids.shape_key_add(name="Basis", from_mix=False)
        basis_l = lids.data.shape_keys.key_blocks["Basis"].data

        # blink (both upper lids drop to close) and winkLeft (+X upper lid drops)
        for kname, side_filter in [("blink", lambda x: True), ("winkLeft", lambda x: x > 0.0)]:
            kb = lids.shape_key_add(name=kname, from_mix=False)
            kb.value = 0.0
            for i, b in enumerate(basis_l):
                co = b.co.copy()
                if side_filter(co.x) and co.z > 1.510:
                    co.z -= 0.014
                    co.y -= 0.002
                kb.data[i].co = co


def add_bone(eb, name, head, tail, parent=None, connected=False, deform=True):
    b = eb.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent is not None:
        b.parent = parent
        b.use_connect = connected
    b.use_deform = deform
    return b


def build_final_rig():
    arm_data = bpy.data.armatures.new("RIG_DonRenzo_V3_Data")
    arm_data.display_type = "OCTAHEDRAL"
    arm_obj = bpy.data.objects.new("RIG_DonRenzo_V3", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)

    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    root = add_bone(eb, "root", (0.0, 0.0, 0.0), (0.0, -0.22, 0.0), deform=False)
    pelvis = add_bone(eb, "pelvis", (0.0, 0.0, 0.87), (0.0, 0.0, 0.99), parent=root)
    sp1 = add_bone(eb, "spine.01", (0.0, 0.0, 0.99), (0.0, 0.005, 1.13), parent=pelvis, connected=True)
    sp2 = add_bone(eb, "spine.02", (0.0, 0.005, 1.13), (0.0, 0.0, 1.24), parent=sp1, connected=True)
    chest = add_bone(eb, "chest", (0.0, 0.0, 1.24), (0.0, -0.005, 1.34), parent=sp2, connected=True)
    neck = add_bone(eb, "neck", (0.0, -0.005, 1.34), (0.0, -0.008, 1.43), parent=chest, connected=True)
    head = add_bone(eb, "head", (0.0, -0.008, 1.43), (0.0, -0.008, 1.61), parent=neck, connected=True)
    add_bone(eb, "jaw", (0.0, -0.03, 1.43), (0.0, -0.18, 1.425), parent=head)
    add_bone(eb, "hat", (0.0, -0.026, 1.592), (0.0, -0.026, 1.69), parent=head)

    add_bone(eb, "eye.L", (0.039, -0.070, 1.512), (0.039, -0.100, 1.512), parent=head)
    add_bone(eb, "ear.L", (0.076, 0.022, 1.588), (0.175, 0.055, 1.812), parent=head)

    p_sh = Vector((0.145, 0.000, 1.275))
    p_wr = Vector((0.375, -0.020, 0.905))
    p_el = p_sh.lerp(p_wr, 0.52) + Vector((0.0, 0.016, 0.0))
    arm_dir = (p_wr - p_sh).normalized()
    p_hand_end = p_wr + arm_dir * 0.075

    clav_l = add_bone(eb, "clavicle.L", (0.035, -0.005, 1.295), p_sh, parent=chest)
    uarm_l = add_bone(eb, "upper_arm.L", p_sh, p_el, parent=clav_l, connected=True)
    farm_l = add_bone(eb, "forearm.L", p_el, p_wr, parent=uarm_l, connected=True)
    hand_l = add_bone(eb, "hand.L", p_wr, p_hand_end, parent=farm_l, connected=True)

    th_base = p_wr + arm_dir * 0.032 + Vector((-0.005, -0.025, 0.0))
    th_dir = (arm_dir * 0.75 + Vector((-0.35, -0.55, 0.0))).normalized()
    t1 = add_bone(eb, "thumb.01.L", th_base, th_base + th_dir * 0.026, parent=hand_l)
    add_bone(eb, "thumb.02.L", t1.tail, th_base + th_dir * 0.052, parent=t1, connected=True)

    for fname, y_off, flen in [("index", -0.020, 0.068), ("middle", 0.000, 0.074), ("ring", 0.020, 0.062)]:
        fb = p_hand_end + Vector((-0.008, y_off, 0.0))
        fd = (arm_dir + Vector((-0.18, 0.0, 0.0))).normalized()
        f1 = add_bone(eb, f"{fname}.01.L", fb, fb + fd * (flen * 0.40), parent=hand_l)
        f2 = add_bone(eb, f"{fname}.02.L", f1.tail, fb + fd * (flen * 0.75), parent=f1, connected=True)
        add_bone(eb, f"{fname}.03.L", f2.tail, fb + fd * flen, parent=f2, connected=True)

    thigh_l = add_bone(eb, "thigh.L", (0.092, 0.00, 0.855), (0.095, -0.018, 0.49), parent=pelvis)
    shin_l = add_bone(eb, "shin.L", (0.095, -0.018, 0.49), (0.095, 0.005, 0.105), parent=thigh_l, connected=True)
    foot_l = add_bone(eb, "foot.L", (0.095, 0.005, 0.105), (0.095, -0.095, 0.025), parent=shin_l, connected=True)
    add_bone(eb, "toe.L", (0.095, -0.095, 0.025), (0.095, -0.150, 0.020), parent=foot_l, connected=True)

    bpy.ops.armature.select_all(action="DESELECT")
    for b in eb:
        if b.name.endswith(".L"):
            b.select = True
            b.select_head = True
            b.select_tail = True
    bpy.ops.armature.symmetrize()

    tail_pts = [
        (0.00, 0.085, 0.875),
        (-0.04, 0.165, 0.740),
        (-0.11, 0.235, 0.560),
        (-0.19, 0.255, 0.390),
        (-0.26, 0.220, 0.270),
        (-0.31, 0.175, 0.230),
    ]
    prev = pelvis
    for idx in range(len(tail_pts) - 1):
        prev = add_bone(
            eb,
            f"tail.0{idx + 1}",
            tail_pts[idx],
            tail_pts[idx + 1],
            parent=prev,
            connected=(idx > 0),
        )

    bpy.ops.armature.select_all(action="SELECT")
    bpy.ops.armature.calculate_roll(type="GLOBAL_POS_Z")
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def bind_body_and_clothing(arm_obj):
    # Apply object transforms cleanly before binding
    for o in bpy.data.objects:
        if o.name.startswith("Zorro_") and o.type == "MESH":
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # 1. Rigid head/hat meshes -> 100% weight to head or hat (glTF-safe)
    rigid_map = {
        "Zorro_Chambergo": "hat",
        "Zorro_HatBand": "hat",
        "Zorro_Nose": "head",
        "Zorro_Eyes": "head",
        "Zorro_Eyelids": "head",
        "Zorro_Ears": "head",
    }
    for name, bname in rigid_map.items():
        o = bpy.data.objects.get(name)
        if not o:
            continue
        o.vertex_groups.clear()
        vg = o.vertex_groups.new(name=bname)
        vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
        mod = o.modifiers.new("Armature", "ARMATURE")
        mod.object = arm_obj
        o.parent = arm_obj
        o.matrix_parent_inverse = arm_obj.matrix_world.inverted()

    # 2. Deforming organic body & clothes
    deform_primary = ["Zorro_Head", "Zorro_Torso", "Zorro_Arms", "Zorro_Pants", "Zorro_Boots", "Zorro_Tail"]
    bind_mesh.run(armature=arm_obj.name, meshes=deform_primary, limit=4)

    # 3. Transfer weights from Zorro_Torso to layered clothing (Vest, Collar, Lengue, Buttons, WatchChain)
    torso = bpy.data.objects.get("Zorro_Torso")
    layered_clothes = ["Zorro_Vest", "Zorro_Collar", "Zorro_Lengue", "Zorro_Buttons", "Zorro_WatchChain"]
    if torso:
        for cname in layered_clothes:
            c_obj = bpy.data.objects.get(cname)
            if not c_obj:
                continue
            c_obj.vertex_groups.clear()
            for vg in torso.vertex_groups:
                c_obj.vertex_groups.new(name=vg.name)
            dt = c_obj.modifiers.new("DataTransfer", "DATA_TRANSFER")
            dt.object = torso
            dt.use_vert_data = True
            dt.data_types_verts = {"VGROUP_WEIGHTS"}
            dt.vert_mapping = "POLYINTERP_NEAREST"
            bpy.ops.object.select_all(action="DESELECT")
            c_obj.select_set(True)
            bpy.context.view_layer.objects.active = c_obj
            bpy.ops.object.datalayout_transfer(modifier=dt.name)
            bpy.ops.object.modifier_apply(modifier=dt.name)
            bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
            bpy.ops.object.vertex_group_clean(group_select_mode="ALL", limit=0.01, keep_single=True)
            bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
            mod = c_obj.modifiers.new("Armature", "ARMATURE")
            mod.object = arm_obj
            c_obj.parent = arm_obj
            c_obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()

    # Clean head weights so skull above Z=1.42 is 100% head, smooth neck blend below
    head_o = bpy.data.objects.get("Zorro_Head")
    if head_o:
        head_o.vertex_groups.clear()
        vg_h = head_o.vertex_groups.new(name="head")
        vg_n = head_o.vertex_groups.new(name="neck")
        vg_c = head_o.vertex_groups.new(name="chest")
        for v in head_o.data.vertices:
            z = v.co.z
            if z >= 1.425:
                vg_h.add([v.index], 1.0, "REPLACE")
            elif z >= 1.350:
                t = smoothstep(1.350, 1.425, z)
                vg_h.add([v.index], t, "REPLACE")
                vg_n.add([v.index], 1.0 - t, "REPLACE")
            else:
                t = smoothstep(1.292, 1.350, z)
                vg_n.add([v.index], t, "REPLACE")
                vg_c.add([v.index], 1.0 - t, "REPLACE")

    all_deform = deform_primary + layered_clothes
    qa = rig_check.run(armature=arm_obj.name, meshes=all_deform, profile="game", limit=4)
    print("FINAL_RIG_CHECK:", json.dumps({"pass": qa["pass"], "errors": qa["errors"], "bones": qa["bones"]}))


def build_truco_animations(arm_obj):
    """Author seated Truco animations using Blender 5.x layered Actions + NLA tracks for glTF."""
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    pb = arm_obj.pose.bones

    # Set Euler XYZ on all pose bones for predictable animation curves
    for b in pb:
        b.rotation_mode = "XYZ"

    def clear_pose():
        for b in pb:
            b.location = (0.0, 0.0, 0.0)
            b.rotation_euler = (0.0, 0.0, 0.0)
            b.scale = (1.0, 1.0, 1.0)

    def set_rot(bname, rx, ry, rz):
        b = pb.get(bname)
        if b:
            b.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(rz))

    def key_all(frame):
        for b in pb:
            b.keyframe_insert(data_path="location", frame=frame)
            b.keyframe_insert(data_path="rotation_euler", frame=frame)

    def apply_seated_base():
        clear_pose()
        # Seated pose: pelvis drops 0.34m; aim thighs forward (-Y), shins straight down (-Z)
        pb["pelvis"].location = (0.0, 0.0, -0.34)
        # With GLOBAL_POS_Z roll: +X swings thighs forward (-Y), +X on shin bends knees DOWN (-Z)
        set_rot("thigh.L", 82, 0, 8)
        set_rot("thigh.R", 82, 0, -8)
        set_rot("shin.L", 86, 0, 0)
        set_rot("shin.R", 86, 0, 0)
        set_rot("foot.L", -8, 0, 0)
        set_rot("foot.R", -8, 0, 0)

        # Left arm: tucked forward in front of chest, palm turned inward to grip a 3-card fan
        set_rot("upper_arm.L", -10, -22, -38)
        set_rot("forearm.L", -20, -48, -44)
        set_rot("hand.L", 4, 32, -16)
        # Curl left fingers around the back/side of the card fan (-X closes toward palm)
        for fn, b_c, m_c, t_c in [
            ("index", -42, -52, -38),
            ("middle", -48, -58, -42),
            ("ring", -54, -64, -46),
        ]:
            set_rot(f"{fn}.01.L", b_c, 0, 0)
            set_rot(f"{fn}.02.L", m_c, 0, 0)
            set_rot(f"{fn}.03.L", t_c, 0, 0)
        # Left thumb opposing fingers cleanly to pinch the card fan
        set_rot("thumb.01.L", 12, 16, -28)
        set_rot("thumb.02.L", -18, 8, -22)

        # Right arm: relaxed slightly forward over the table rim
        set_rot("upper_arm.R", -12, 22, 32)
        set_rot("forearm.R", -12, 42, 32)
        set_rot("hand.R", 12, -18, 12)
        for fn, b_c, m_c, t_c in [
            ("index", -20, -24, -18),
            ("middle", -24, -28, -20),
            ("ring", -28, -32, -22),
        ]:
            set_rot(f"{fn}.01.R", b_c, 0, 0)
            set_rot(f"{fn}.02.R", m_c, 0, 0)
            set_rot(f"{fn}.03.R", t_c, 0, 0)
        set_rot("thumb.01.R", -12, 10, -18)
        set_rot("thumb.02.R", -14, 0, -10)

        set_rot("tail.01", -15, 0, 14)
        set_rot("tail.02", -10, 0, 10)

    def make_clip(clip_name, keyframes_fn, f_start=1, f_end=60):
        act = bpy.data.actions.new(name=clip_name)
        arm_obj.animation_data_create()
        arm_obj.animation_data.action = act
        keyframes_fn()
        # Push to NLA track so glTF exporter writes every clip cleanly
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip_name
        strip = track.strips.new(clip_name, f_start, act)
        strip.action_frame_start = f_start
        strip.action_frame_end = f_end
        arm_obj.animation_data.action = None

    # 1. Sitting (60 frames looping idle + gentle breathing + subtle ear/head/tail micro-motion)
    def kf_sitting():
        for f, breath, sway, ear_t in [
            (1, 0.0, 0.0, 0.0),
            (16, 0.7, 0.6, 1.0),
            (30, 1.0, 1.0, 0.2),
            (46, 0.4, -0.5, -0.7),
            (60, 0.0, 0.0, 0.0),
        ]:
            apply_seated_base()
            set_rot("chest", 2.2 * breath, 0.0, 1.8 * sway)
            set_rot("head", -2.0 * breath, 2.2 * sway, 0.8 * sway)
            set_rot("ear.L", 2.0 * ear_t, 1.5 * sway, -3.5 * ear_t)
            set_rot("ear.R", -2.0 * ear_t, -1.5 * sway, 3.5 * ear_t)
            set_rot("tail.02", -10 + 4 * sway, 0, 10 + 6 * sway)
            key_all(f)

    # 2. PlayCard (36 frames: lean forward and reach the table rim with the right hand)
    def kf_play_card():
        apply_seated_base()
        key_all(1)
        apply_seated_base()
        set_rot("spine.01", 35, 0, 0)
        set_rot("chest", 30, 0, -6)
        set_rot("head", 4, 0, 0)
        set_rot("upper_arm.R", -1.33, 32.63, 74.57)
        set_rot("forearm.R", -17.53, 40.76, -7.89)
        set_rot("hand.R", 22.39, -20, -5.88)
        key_all(16)
        apply_seated_base()
        key_all(36)

    # 3. Celebrate (40 frames: confident lean back & nod)
    def kf_celebrate():
        apply_seated_base()
        key_all(1)
        apply_seated_base()
        set_rot("chest", -8, 0, 0)
        set_rot("head", -10, 0, 6)
        set_rot("upper_arm.R", 45, -25, -30)
        set_rot("forearm.R", 78, 0, -10)
        key_all(18)
        apply_seated_base()
        key_all(40)

    # 4. LoseReaction (40 frames: subtle slump & head shake)
    def kf_lose():
        apply_seated_base()
        key_all(1)
        apply_seated_base()
        set_rot("spine.01", 8, 0, 0)
        set_rot("chest", 10, 0, 0)
        set_rot("head", 12, 0, -12)
        key_all(18)
        apply_seated_base()
        key_all(40)

    make_clip("Sitting", kf_sitting, 1, 60)
    make_clip("PlayCard", kf_play_card, 1, 36)
    make_clip("Celebrate", kf_celebrate, 1, 40)
    make_clip("LoseReaction", kf_lose, 1, 40)

    # Leave Sitting pose active in viewport/default
    apply_seated_base()
    bpy.ops.object.mode_set(mode="OBJECT")


def main():
    bpy.ops.wm.open_mainfile(filepath=HEAD_WIP_BLEND)
    refine_body_and_clothing()
    refine_fox_face()
    bake_vertex_color_textures()
    add_facial_shape_keys()
    arm_obj = build_final_rig()
    bind_body_and_clothing(arm_obj)
    build_truco_animations(arm_obj)

    bpy.ops.wm.save_as_mainfile(filepath=FINAL_BLEND)
    print("SAVED_FINAL_BLEND:", FINAL_BLEND)

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    for o in bpy.data.objects:
        if o.name.startswith("Zorro_") and o.type == "MESH":
            o.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_animations=True,
        export_morph=True,
        export_skins=True,
        export_nla_strips=True,
    )
    print("EXPORTED_GLB:", OUT_GLB, os.path.getsize(OUT_GLB))


if __name__ == "__main__":
    main()
