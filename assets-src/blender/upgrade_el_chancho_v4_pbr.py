"""
Don Carmelo 'El Chancho' V4 — Cycles PBR Baking, Micro-Normals & glTF Export.

Reuses the Pass 1 PBR baking utilities from upgrade_don_renzo_v4_pbr.py:
  1. Packs all 22 non-eye meshes into a single clean non-overlapping 0..1 UVMap atlas.
  2. Bakes real 1024x1024 Cycles Ambient Occlusion in REST pose (grounds cap, neck,
     collar, apron-bib, suspenders, brass clasps, belt-overhang, snout & jowls).
  3. Synthesizes OpenGL tangent-space micro-normals (porcine skin pores, coarse bristles,
     pebbled wet snout, woven wool cap, butcher canvas apron, stained cotton, saddle leather,
     aged brushed brass, ivory tusk grain) + ORM (R=AO, G=Roughness, B=Metallic).
  4. Multiplies baked contact AO into skin/bristle vertex colors ('Col') and garments atlas.
  5. Exports apps/web/public/models/el_chancho_v4.glb with tangents, skins, morphs & actions.
"""

import json
import math
import os
import sys
import bpy
import numpy as np

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

from upgrade_don_renzo_v4_pbr import (  # noqa: E402
    _srgb_to_lin,
    _select_only,
    _new_image,
    _dilate_masked,
    _configure_cycles_for_bake,
    _attach_temp_bake_target,
    _remove_temp_nodes,
    _fbm_aniso,
    _pebble_height,
    _gltf_output_group,
)

REPO_ROOT = os.path.abspath(os.path.join(THIS_DIR, "..", ".."))
TEX_OUT_DIR = os.path.join(REPO_ROOT, "assets-src", "blender", "textures", "el_chancho_v4_pbr")
BLEND_IN = os.path.join(REPO_ROOT, "assets-src", "blender", "el_chancho_v4_wip.blend")
BLEND_OUT = os.path.join(REPO_ROOT, "assets-src", "blender", "el_chancho_v4_final.blend")
GLB_OUT = os.path.join(REPO_ROOT, "apps", "web", "public", "models", "el_chancho_v4.glb")

COLLECTION_NAME = "ElChancho_V4"
ARMATURE_NAME = "RIG_ElChancho_V4"
EYE_MESH_NAME = "Chancho_Eyes"
VCOL_MESHES = {
    "Chancho_Head",
    "Chancho_Neck",
    "Chancho_Ears",
    "Chancho_Eyelids",
    "Chancho_Snout",
    "Chancho_Cigar",
    "Chancho_Arms",
    "Chancho_Tail",
}

CHANCHO_UV_SCALE = {
    "Chancho_Head": 1.70,
    "Chancho_Snout": 2.30,
    "Chancho_Eyelids": 1.40,
    "Chancho_Brows": 1.40,
    "Chancho_Tusks": 1.90,
    "Chancho_Cigar": 1.70,
    "Chancho_Ears": 1.35,
    "Chancho_Cap": 1.35,
    "Chancho_Neck": 1.35,
    "Chancho_Collar": 1.45,
    "Chancho_Shirt": 1.35,
    "Chancho_Apron": 1.65,
    "Chancho_Suspenders": 1.55,
    "Chancho_Buckles": 2.10,
    "Chancho_Sleeves": 1.30,
    "Chancho_Arms": 1.40,
    "Chancho_Nails": 1.50,
    "Chancho_Belt": 1.25,
    "Chancho_BeltBuckle": 2.10,
    "Chancho_Pants": 0.65,
    "Chancho_Boots": 0.65,
    "Chancho_Tail": 1.15,
}

# Material ID specs: (id, srgb_albedo_or_None, rough_mean, rough_var, metal, normal_style, normal_strength, ao_floor)
CHANCHO_MAT_SPECS = {
    "Chancho_SkinHead_V4":    (1,  None,                 0.68, 0.09, 0.0,  "skin_pore", 0.44, 0.56),
    "Chancho_SkinBody_V4":    (2,  None,                 0.70, 0.09, 0.0,  "skin_pore", 0.42, 0.56),
    "Chancho_SkinEars_V4":    (3,  None,                 0.68, 0.08, 0.0,  "skin_pore", 0.40, 0.58),
    "Chancho_SkinTail_V4":    (4,  None,                 0.70, 0.08, 0.0,  "skin_pore", 0.40, 0.60),
    "Chancho_BristleDark_V4": (5,  (0.19, 0.13, 0.11),   0.80, 0.07, 0.0,  "bristle",   0.50, 0.58),
    "Chancho_Snout_V4":       (6,  None,                 0.40, 0.07, 0.0,  "pebble",    0.42, 0.60),
    "Chancho_Tusk_V4":        (7,  (0.90, 0.84, 0.70),   0.28, 0.05, 0.0,  "ivory",     0.22, 0.66),
    "Chancho_Cigar_V4":       (8,  None,                 0.82, 0.06, 0.0,  "leaf",      0.34, 0.62),
    "Chancho_Nail_V4":        (9,  (0.16, 0.13, 0.11),   0.30, 0.05, 0.0,  "ivory",     0.22, 0.66),
    "Chancho_CapWool_V4":     (10, (0.20, 0.19, 0.17),   0.90, 0.05, 0.0,  "felt",      0.40, 0.54),
    "Chancho_Shirt_V4":       (11, (0.83, 0.78, 0.69),   0.84, 0.07, 0.0,  "linen",     0.26, 0.58),
    "Chancho_Apron_V4":       (12, (0.24, 0.12, 0.10),   0.72, 0.11, 0.0,  "canvas",    0.34, 0.52),
    "Chancho_Straps_V4":      (13, (0.24, 0.14, 0.09),   0.44, 0.08, 0.0,  "leather",   0.38, 0.56),
    "Chancho_Brass_V4":       (14, (0.94, 0.80, 0.48),   0.22, 0.05, 0.90, "brushed",   0.26, 0.72),
    "Chancho_Pants_V4":       (15, (0.20, 0.19, 0.18),   0.82, 0.06, 0.0,  "twill",     0.26, 0.58),
    "Chancho_Boots_V4":       (16, (0.29, 0.19, 0.12),   0.45, 0.08, 0.0,  "leather",   0.38, 0.58),
}


def get_chancho_meshes():
    col = bpy.data.collections.get(COLLECTION_NAME)
    if col is None:
        raise RuntimeError(f"Missing collection {COLLECTION_NAME}")
    meshes = [ob for ob in col.objects if ob.type == "MESH"]
    meshes.sort(key=lambda o: o.name)
    return col, meshes


def prepare_chancho_atlas_uvs(non_eye_meshes):
    for ob in non_eye_meshes:
        ob.hide_viewport = False
        ob.hide_render = False
        if ob.data.shape_keys:
            ob.active_shape_key_index = 0
        uvs = ob.data.uv_layers
        if len(uvs) == 0:
            uvs.new(name="UVMap")
        uvs[0].name = "UVMap"
        for layer in list(uvs):
            if layer.name != "UVMap":
                uvs.remove(layer)
        uvs["UVMap"].active = True
        uvs["UVMap"].active_render = True
        uvs.active_index = 0

    _select_only(non_eye_meshes, active=non_eye_meshes[0])
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66.0),
        island_margin=0.014,
        correct_aspect=True,
        scale_to_bounds=False,
    )
    bpy.ops.object.mode_set(mode="OBJECT")

    for ob in non_eye_meshes:
        factor = CHANCHO_UV_SCALE.get(ob.name, 1.0)
        if abs(factor - 1.0) > 1e-4:
            uv_layer = ob.data.uv_layers["UVMap"]
            buf = np.empty(len(ob.data.loops) * 2, dtype=np.float32)
            uv_layer.uv.foreach_get("vector", buf)
            uv = buf.reshape(-1, 2)
            center = uv.mean(axis=0)
            uv = (uv - center) * factor + center
            uv_layer.uv.foreach_set("vector", uv.ravel())
            ob.data.update()

    _select_only(non_eye_meshes, active=non_eye_meshes[0])
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=0.015, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")

    for ob in non_eye_meshes:
        uv_layer = ob.data.uv_layers["UVMap"]
        buf = np.empty(len(ob.data.loops) * 2, dtype=np.float32)
        uv_layer.uv.foreach_get("vector", buf)
        uv = np.clip(buf.reshape(-1, 2), 0.002, 0.998)
        uv_layer.uv.foreach_set("vector", uv.ravel())
        ob.data.update()


def bake_chancho_cycles_ao(non_eye_meshes, size=1024):
    _configure_cycles_for_bake(samples=48)
    ao_img = _new_image("Tex_Chancho_AO_1024", size, colorspace="Non-Color", fill=(1.0, 1.0, 1.0, 1.0))

    mats = {m for ob in non_eye_meshes for m in ob.data.materials if m is not None}
    temp_nodes = _attach_temp_bake_target(mats, ao_img)
    try:
        _select_only(non_eye_meshes, active=non_eye_meshes[0])
        bpy.ops.object.bake(
            type="AO",
            margin=8,
            margin_type="EXTEND",
            use_clear=True,
            uv_layer="UVMap",
        )
    finally:
        _remove_temp_nodes(temp_nodes)

    buf = np.empty(size * size * 4, dtype=np.float32)
    ao_img.pixels.foreach_get(buf)
    img_hwc = buf.reshape(size, size, 4)
    ao = img_hwc[:, :, 0]
    pad = np.pad(ao, 1, mode="edge")
    smooth = (
        4.0 * pad[1:-1, 1:-1]
        + 2.0 * (pad[:-2, 1:-1] + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:])
        + 1.0 * (pad[:-2, :-2] + pad[:-2, 2:] + pad[2:, :-2] + pad[2:, 2:])
    ) / 16.0
    smooth = np.clip(smooth, 0.0, 1.0)
    img_hwc[:, :, :3] = smooth[:, :, None]
    img_hwc[:, :, 3] = 1.0
    ao_img.pixels.foreach_set(img_hwc.ravel())

    out_path = os.path.join(TEX_OUT_DIR, "el_chancho_ao_1024.png")
    ao_img.filepath_raw = out_path
    ao_img.file_format = "PNG"
    ao_img.save()
    return ao_img, smooth


def bake_chancho_mat_ids(non_eye_meshes, size=1024):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False

    mats = sorted({m for ob in non_eye_meshes for m in ob.data.materials if m is not None}, key=lambda m: m.name)
    saved_links = {}
    for mat in mats:
        nt = mat.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        surf_in = out.inputs["Surface"]
        saved_links[mat.name] = surf_in.links[0].from_socket if surf_in.links else None

    id_img = _new_image("Tmp_ChanchoMatID", size, colorspace="Non-Color", fill=(0.0, 0.0, 0.0, 1.0))
    id_nodes = []
    try:
        for mat in mats:
            nt = mat.node_tree
            out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
            emit = nt.nodes.new("ShaderNodeEmission")
            mid = CHANCHO_MAT_SPECS[mat.name][0]
            emit.inputs["Color"].default_value = (mid / 255.0, mid / 255.0, mid / 255.0, 1.0)
            emit.inputs["Strength"].default_value = 1.0
            nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = id_img
            for n in nt.nodes:
                n.select = False
            tex.select = True
            nt.nodes.active = tex
            id_nodes.append((nt, emit, tex))

        _select_only(non_eye_meshes, active=non_eye_meshes[0])
        bpy.ops.object.bake(
            type="EMIT",
            margin=6,
            margin_type="EXTEND",
            use_clear=True,
            uv_layer="UVMap",
        )
    finally:
        for nt, emit, tex in id_nodes:
            for n in (emit, tex):
                if n.name in nt.nodes:
                    nt.nodes.remove(n)
        for mat in mats:
            nt = mat.node_tree
            out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
            orig = saved_links.get(mat.name)
            if orig is not None:
                nt.links.new(orig, out.inputs["Surface"])

    id_buf = np.empty(size * size * 4, dtype=np.float32)
    id_img.pixels.foreach_get(id_buf)
    mat_id_raw = np.rint(id_buf.reshape(size, size, 4)[:, :, 0] * 255.0).astype(np.int32)
    bpy.data.images.remove(id_img)
    return mat_id_raw


def synthesize_chancho_maps(mat_id_hw, ao_hw, size=1024):
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)

    skin_pore_h = 0.65 * _pebble_height(size, size, scale=144, seed=17) + 0.35 * _fbm_aniso(size, size, 96, 64, octaves=3, seed=29)
    bristle_h = _fbm_aniso(size, size, 128, 36, octaves=4, seed=31)
    pebble_h = _pebble_height(size, size, scale=150, seed=43)
    felt_h = _fbm_aniso(size, size, 210, 210, octaves=4, seed=53)
    linen_h = (
        0.42 * (0.5 + 0.5 * np.sin(xx * (2.0 * math.pi / 2.8)))
        + 0.42 * (0.5 + 0.5 * np.sin(yy * (2.0 * math.pi / 2.8)))
        + 0.16 * _fbm_aniso(size, size, 130, 130, octaves=2, seed=61)
    )
    canvas_h = (
        0.45 * (0.5 + 0.5 * np.sin(xx * (2.0 * math.pi / 3.4)))
        + 0.45 * (0.5 + 0.5 * np.sin(yy * (2.0 * math.pi / 3.4)))
        + 0.10 * _fbm_aniso(size, size, 72, 72, octaves=3, seed=67)
    )
    twill_h = 0.55 * (0.5 + 0.5 * np.sin((xx + yy) * (2.0 * math.pi / 3.0))) + 0.45 * _fbm_aniso(size, size, 140, 140, octaves=2, seed=73)
    leather_h = 0.65 * _pebble_height(size, size, scale=104, seed=83) + 0.35 * _fbm_aniso(size, size, 76, 76, octaves=3, seed=89)
    brushed_h = 0.72 * _fbm_aniso(size, size, 32, 220, octaves=3, seed=97) + 0.28 * _fbm_aniso(size, size, 120, 120, octaves=2, seed=101)
    ivory_h = _fbm_aniso(size, size, 24, 160, octaves=2, seed=109)
    leaf_h = _fbm_aniso(size, size, 40, 140, octaves=3, seed=113)

    style_heights = {
        "skin_pore": skin_pore_h,
        "bristle": bristle_h,
        "pebble": pebble_h,
        "felt": felt_h,
        "linen": linen_h,
        "canvas": canvas_h,
        "twill": twill_h,
        "leather": leather_h,
        "brushed": brushed_h,
        "ivory": ivory_h,
        "leaf": leaf_h,
    }

    rough_noise = _fbm_aniso(size, size, 32, 32, octaves=4, seed=311) - 0.5
    micro_noise = _fbm_aniso(size, size, 112, 112, octaves=2, seed=317) - 0.5
    grime_noise = _fbm_aniso(size, size, 18, 18, octaves=3, seed=331)

    rough_map = np.full((size, size), 0.75, dtype=np.float32)
    metal_map = np.zeros((size, size), dtype=np.float32)
    height_map = np.zeros((size, size), dtype=np.float32)
    nstr_map = np.zeros((size, size), dtype=np.float32)
    contact_ao_map = np.ones((size, size), dtype=np.float32)
    garment_rgb = np.zeros((size, size, 3), dtype=np.float32)
    garment_mask = np.zeros((size, size), dtype=bool)

    valid_mask = mat_id_hw > 0
    for mat_name, (mid, srgb_col, r_mean, r_var, metal, n_style, n_str, ao_floor) in CHANCHO_MAT_SPECS.items():
        m = mat_id_hw == mid
        if not m.any():
            continue
        rough_map[m] = np.clip(
            r_mean + (rough_noise[m] * 1.4 + micro_noise[m] * 0.6) * r_var,
            0.05,
            0.98,
        )
        metal_map[m] = metal
        height_map[m] = style_heights[n_style][m]
        nstr_map[m] = n_str
        ao_vals = ao_hw[m]
        contact_ao_map[m] = np.clip(1.0 - ((1.0 - ao_vals) ** 1.28) * (1.0 - ao_floor), ao_floor, 1.0)

        if srgb_col is not None:
            garment_mask |= m
            # Add subtle butcher grime/wear to apron, shirt, pants & leather
            wear = np.ones(m.sum(), dtype=np.float32)
            if mat_name in ("Chancho_Apron_V4", "Chancho_Shirt_V4", "Chancho_Pants_V4"):
                wear = 0.84 + 0.24 * grime_noise[m]
            elif mat_name in ("Chancho_Straps_V4", "Chancho_Boots_V4", "Chancho_CapWool_V4"):
                wear = 0.88 + 0.18 * grime_noise[m]
            garment_rgb[m, 0] = np.clip(srgb_col[0] * wear, 0.0, 1.0)
            garment_rgb[m, 1] = np.clip(srgb_col[1] * wear, 0.0, 1.0)
            garment_rgb[m, 2] = np.clip(srgb_col[2] * wear, 0.0, 1.0)

    orm_raw = np.stack([np.clip(ao_hw, 0.0, 1.0), rough_map, metal_map], axis=-1)
    orm_dilated = _dilate_masked(orm_raw, valid_mask, passes=10)

    meta_raw = np.stack([height_map, nstr_map, contact_ao_map], axis=-1)
    meta_dilated = _dilate_masked(meta_raw, valid_mask, passes=10)
    h_field = meta_dilated[:, :, 0]
    n_strength = meta_dilated[:, :, 1]
    contact_ao_dilated = meta_dilated[:, :, 2]

    same_x = (np.roll(mat_id_hw, -1, axis=1) == np.roll(mat_id_hw, 1, axis=1)) & valid_mask
    same_y = (np.roll(mat_id_hw, -1, axis=0) == np.roll(mat_id_hw, 1, axis=0)) & valid_mask
    dh_dx = np.where(same_x, (np.roll(h_field, -1, axis=1) - np.roll(h_field, 1, axis=1)) * 0.5, 0.0)
    dh_dy = np.where(same_y, (np.roll(h_field, -1, axis=0) - np.roll(h_field, 1, axis=0)) * 0.5, 0.0)

    scale = n_strength * 3.8
    nx = -dh_dx * scale
    ny = -dh_dy * scale
    nz = np.ones_like(nx)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_rgb = np.clip(
        np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1),
        0.0,
        1.0,
    )
    normal_dilated = _dilate_masked(normal_rgb, valid_mask, passes=10)

    norm_img = _new_image("Tex_Chancho_Normal_1024", size, colorspace="Non-Color")
    norm_rgba = np.concatenate([normal_dilated, np.ones((size, size, 1), dtype=np.float32)], axis=-1)
    norm_img.pixels.foreach_set(norm_rgba.ravel())
    norm_img.filepath_raw = os.path.join(TEX_OUT_DIR, "el_chancho_normal_1024.png")
    norm_img.file_format = "PNG"
    norm_img.save()
    norm_img.pack()

    orm_img = _new_image("Tex_Chancho_ORM_1024", size, colorspace="Non-Color")
    orm_rgba = np.concatenate([orm_dilated, np.ones((size, size, 1), dtype=np.float32)], axis=-1)
    orm_img.pixels.foreach_set(orm_rgba.ravel())
    orm_img.filepath_raw = os.path.join(TEX_OUT_DIR, "el_chancho_orm_1024.png")
    orm_img.file_format = "PNG"
    orm_img.save()
    orm_img.pack()

    garment_dilated = _dilate_masked(garment_rgb, garment_mask, passes=48)
    rgb_lin = np.power(np.clip(garment_dilated, 0.0, 1.0), 2.2) * contact_ao_dilated[:, :, None]
    garment_srgb = np.clip(np.power(rgb_lin, 1.0 / 2.2), 0.0, 1.0)
    garment_img = _new_image("Tex_Chancho_Garments_1024", size, colorspace="sRGB")
    garment_rgba = np.concatenate([garment_srgb, np.ones((size, size, 1), dtype=np.float32)], axis=-1)
    garment_img.pixels.foreach_set(garment_rgba.ravel())
    garment_img.filepath_raw = os.path.join(TEX_OUT_DIR, "el_chancho_garments_1024.png")
    garment_img.file_format = "PNG"
    garment_img.save()
    garment_img.pack()

    return norm_img, orm_img, garment_img


def apply_contact_ao_to_vcol_meshes(ao_hw, size=1024):
    updated = {}
    for mesh_name in sorted(VCOL_MESHES):
        ob = bpy.data.objects.get(mesh_name)
        if not ob:
            continue
        mesh = ob.data
        uv_layer = mesh.uv_layers["UVMap"]
        ca = mesh.color_attributes.get("Col")
        if ca is None:
            continue

        backup_name = "Col_BaseBackup"
        if backup_name in mesh.color_attributes:
            src_ca = mesh.color_attributes[backup_name]
        else:
            src_ca = mesh.color_attributes.new(name=backup_name, type="BYTE_COLOR", domain="CORNER")
            raw_cols = np.empty(len(mesh.loops) * 4, dtype=np.float32)
            ca.data.foreach_get("color", raw_cols)
            src_ca.data.foreach_set("color", raw_cols)

        uv_buf = np.empty(len(mesh.loops) * 2, dtype=np.float32)
        uv_layer.uv.foreach_get("vector", uv_buf)
        uv = uv_buf.reshape(-1, 2)

        ux = np.clip(uv[:, 0], 0.0, 1.0) * (size - 1)
        vy = np.clip(uv[:, 1], 0.0, 1.0) * (size - 1)
        x0 = np.floor(ux).astype(np.int32)
        y0 = np.floor(vy).astype(np.int32)
        x1 = np.minimum(x0 + 1, size - 1)
        y1 = np.minimum(y0 + 1, size - 1)
        fx = ux - x0
        fy = vy - y0
        ao_s = (
            ao_hw[y0, x0] * (1 - fx) * (1 - fy)
            + ao_hw[y0, x1] * fx * (1 - fy)
            + ao_hw[y1, x0] * (1 - fx) * fy
            + ao_hw[y1, x1] * fx * fy
        )
        contact = np.clip(1.0 - ((1.0 - ao_s) ** 1.28) * 0.44, 0.56, 1.0)

        base_cols = np.empty(len(mesh.loops) * 4, dtype=np.float32)
        src_ca.data.foreach_get("color", base_cols)
        cols = base_cols.reshape(-1, 4)
        cols[:, :3] = np.clip(cols[:, :3] * contact[:, None], 0.0, 1.0)
        ca.data.foreach_set("color", cols.ravel())
        mesh.color_attributes.remove(src_ca)
        mesh.update()
        updated[mesh_name] = {
            "min_ao": round(float(contact.min()), 3),
            "mean_ao": round(float(contact.mean()), 3),
        }
    return updated


def create_chancho_eye_textures(size=512):
    for img_name in ("Tex_Chancho_Eye_512", "Tex_Chancho_EyeEmi_512"):
        if img_name in bpy.data.images:
            bpy.data.images.remove(bpy.data.images[img_name])

    alb = bpy.data.images.new("Tex_Chancho_Eye_512", width=size, height=size, alpha=False)
    alb.colorspace_settings.name = "sRGB"
    emi = bpy.data.images.new("Tex_Chancho_EyeEmi_512", width=size, height=size, alpha=False)
    emi.colorspace_settings.name = "sRGB"

    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    dx = (xx - size * 0.5) / (size * 0.5)
    dy = (yy - size * 0.5) / (size * 0.5)
    dist = np.hypot(dx, dy)
    pdist = np.hypot(dx * 1.08, dy * 1.0)
    angle = np.arctan2(dy, dx)

    rays = 0.08 * np.sin(angle * 26.0) + 0.04 * np.cos(angle * 15.0)
    is_pupil = pdist < 0.17
    is_iris = (~is_pupil) & (dist < 0.435)

    t = np.clip((dist - 0.155) / 0.28, 0.0, 1.0)
    rim = np.clip((dist - 0.345) / 0.09, 0.0, 1.0)
    rim = rim * rim * (3.0 - 2.0 * rim)

    iris_r = np.clip((0.88 * (1 - t) + 0.44 * t + rays) * (1.0 - rim * 0.72), 0.0, 1.0)
    iris_g = np.clip((0.50 * (1 - t) + 0.18 * t + rays * 0.6) * (1.0 - rim * 0.72), 0.0, 1.0)
    iris_b = np.clip((0.12 * (1 - t) + 0.05 * t + rays * 0.2) * (1.0 - rim * 0.72), 0.0, 1.0)

    shade = np.clip(1.0 - (dist - 0.435) * 0.36, 0.62, 1.0)
    vein = np.maximum(0.0, np.sin(angle * 7.0 + dist * 6.0)) * np.clip((dist - 0.44) * 3.0, 0.0, 1.0) * 0.14
    scl_r = 0.90 * shade
    scl_g = (0.82 - vein) * shade
    scl_b = (0.76 - vein) * shade

    alb_rgba = np.ones((size, size, 4), dtype=np.float32)
    alb_rgba[:, :, 0] = np.where(is_pupil, 0.02, np.where(is_iris, iris_r, scl_r))
    alb_rgba[:, :, 1] = np.where(is_pupil, 0.015, np.where(is_iris, iris_g, scl_g))
    alb_rgba[:, :, 2] = np.where(is_pupil, 0.015, np.where(is_iris, iris_b, scl_b))

    emi_mask = is_iris.astype(np.float32) * (1.0 - rim * 0.5)
    emi_rgba = np.ones((size, size, 4), dtype=np.float32)
    emi_rgba[:, :, 0] = iris_r * emi_mask
    emi_rgba[:, :, 1] = iris_g * emi_mask
    emi_rgba[:, :, 2] = iris_b * emi_mask

    alb.pixels.foreach_set(alb_rgba.ravel())
    emi.pixels.foreach_set(emi_rgba.ravel())

    alb.filepath_raw = os.path.join(TEX_OUT_DIR, "el_chancho_eye_512.png")
    alb.file_format = "PNG"
    alb.save()
    alb.pack()

    emi.filepath_raw = os.path.join(TEX_OUT_DIR, "el_chancho_eye_emissive_512.png")
    emi.file_format = "PNG"
    emi.save()
    emi.pack()
    return alb, emi


def rebuild_chancho_materials(norm_img, orm_img, garment_img, eye_alb, eye_emi):
    gltf_group = _gltf_output_group()

    for mat_name, spec in CHANCHO_MAT_SPECS.items():
        mat = bpy.data.materials.get(mat_name)
        if mat is None:
            continue
        nt = mat.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)

        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (450, 0)
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (120, 0)
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        if spec[1] is None:
            vcol = nt.nodes.new("ShaderNodeVertexColor")
            vcol.layer_name = "Col"
            vcol.location = (-400, 320)
            nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            tex_alb = nt.nodes.new("ShaderNodeTexImage")
            tex_alb.image = garment_img
            tex_alb.location = (-450, 320)
            nt.links.new(tex_alb.outputs["Color"], bsdf.inputs["Base Color"])

        tex_orm = nt.nodes.new("ShaderNodeTexImage")
        tex_orm.image = orm_img
        tex_orm.location = (-520, 20)
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        sep.location = (-220, 20)
        nt.links.new(tex_orm.outputs["Color"], sep.inputs["Color"])
        nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
        nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

        g_node = nt.nodes.new("ShaderNodeGroup")
        g_node.node_tree = gltf_group
        g_node.location = (450, -220)
        nt.links.new(sep.outputs["Red"], g_node.inputs["Occlusion"])

        tex_norm = nt.nodes.new("ShaderNodeTexImage")
        tex_norm.image = norm_img
        tex_norm.location = (-520, -320)
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.space = "TANGENT"
        nmap.inputs["Strength"].default_value = 1.0
        nmap.location = (-200, -320)
        nt.links.new(tex_norm.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    eye_mat = bpy.data.materials.get("Chancho_Eye_V4")
    if eye_mat:
        nt = eye_mat.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (420, 0)
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (100, 0)
        bsdf.inputs["Roughness"].default_value = 0.06
        bsdf.inputs["Metallic"].default_value = 0.0
        bsdf.inputs["Emission Strength"].default_value = 0.13
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        tex_eye = nt.nodes.new("ShaderNodeTexImage")
        tex_eye.image = eye_alb
        tex_eye.location = (-360, 220)
        nt.links.new(tex_eye.outputs["Color"], bsdf.inputs["Base Color"])

        tex_emi = nt.nodes.new("ShaderNodeTexImage")
        tex_emi.image = eye_emi
        tex_emi.location = (-360, -140)
        nt.links.new(tex_emi.outputs["Color"], bsdf.inputs["Emission Color"])

    for img in list(bpy.data.images):
        if img.users == 0:
            bpy.data.images.remove(img)


def save_and_export_chancho_glb(arm_ob, all_meshes):
    os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)
    arm_ob.data.pose_position = "POSE"
    sit_act = bpy.data.actions.get("Sitting")
    if sit_act and arm_ob.animation_data:
        arm_ob.animation_data.action = sit_act
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()

    bpy.context.scene.render.engine = "BLENDER_EEVEE"
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)

    export_objs = [arm_ob] + list(all_meshes)
    _select_only(export_objs, active=arm_ob)

    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_tangents=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_all_vertex_colors=True,
        export_skins=True,
        export_morph=True,
        export_morph_normal=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
    )


def run():
    os.makedirs(TEX_OUT_DIR, exist_ok=True)
    arm_ob = bpy.data.objects.get(ARMATURE_NAME)
    if arm_ob is None:
        raise RuntimeError(f"Missing armature {ARMATURE_NAME}")

    _, all_meshes = get_chancho_meshes()
    non_eye_meshes = [ob for ob in all_meshes if ob.name != EYE_MESH_NAME]

    arm_ob.data.pose_position = "REST"
    bpy.context.view_layer.update()

    prepare_chancho_atlas_uvs(non_eye_meshes)
    _ao_img, ao_hw = bake_chancho_cycles_ao(non_eye_meshes, size=1024)
    mat_id_hw = bake_chancho_mat_ids(non_eye_meshes, size=1024)
    norm_img, orm_img, garment_img = synthesize_chancho_maps(mat_id_hw, ao_hw, size=1024)
    vcol_ao_stats = apply_contact_ao_to_vcol_meshes(ao_hw, size=1024)
    eye_alb, eye_emi = create_chancho_eye_textures(size=512)
    rebuild_chancho_materials(norm_img, orm_img, garment_img, eye_alb, eye_emi)
    save_and_export_chancho_glb(arm_ob, all_meshes)

    return {
        "ok": True,
        "meshes": [ob.name for ob in all_meshes],
        "blend_saved": BLEND_OUT,
        "glb_exported": GLB_OUT,
        "glb_bytes": os.path.getsize(GLB_OUT),
        "images_packed": [img.name for img in bpy.data.images],
        "vcol_ao_stats": vcol_ao_stats,
    }


if __name__ == "__main__":
    print("@@JSON@@" + json.dumps(run()))
