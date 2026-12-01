"""
Don Renzo V4 — Pass 1 PBR Materials, Micro-Normal/Roughness & Baked Contact AO (LT-227).

Upgrades material realism without modifying vertex positions, silhouette, skeleton,
skin weights, facial shape keys, or embedded animation clips:
  1. Preserves spherical eye UVs and bakes Vest/Neckerchief patterns onto a shared
     non-overlapping 0..1 character UV atlas (zero overlap warnings).
  2. Bakes real Cycles Ambient Occlusion (1024x1024, Non-Color) in rest pose so
     chambergo-head, neck-scarf, collar-vest, and belt junctions ground cleanly.
  3. Synthesizes deterministic OpenGL tangent-space normal relief and varied
     ORM (R=AO, G=Roughness, B=Metallic) maps per material type:
       - Fur (head/body/ears/tail): directional hair-strand micro-relief, rough ~0.80
       - Chambergo felt: wool felt grain, matte rough ~0.90
       - Hat band: ribbed silk weave, satin rough ~0.35
       - Rastra / buttons / chain: brushed metal, metalness 0.90, rough ~0.20-0.22
       - Nose: pebbled canine leather, moist rough ~0.45
       - Eyes: 512x512 amber iris + crisp specular rough 0.06 + subtle 0.14 iris glow
  4. Saves el_zorro_v4_final.blend and exports apps/web/public/models/el_zorro_v4.glb.
"""

import json
import math
import os
import sys
import bpy
import numpy as np


REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEX_OUT_DIR = os.path.join(REPO_ROOT, "assets-src", "blender", "textures", "v4_pbr")
BLEND_OUT = os.path.join(REPO_ROOT, "assets-src", "blender", "el_zorro_v4_final.blend")
GLB_OUT = os.path.join(REPO_ROOT, "apps", "web", "public", "models", "el_zorro_v4.glb")

ARMATURE_NAME = "RIG_DonRenzo_V4"
EYE_MESH_NAME = "Zorro_Eyes"
FUR_VERTEX_COLOR_MESHES = {
    "Zorro_Head",
    "Zorro_Neck",
    "Zorro_Ears",
    "Zorro_Arms",
    "Zorro_Tail",
}
PATTERN_MESHES = {"Zorro_Vest", "Zorro_Neckerchief"}
HERO_UV_SCALE = {
    "Zorro_Head": 1.65,
    "Zorro_Nose": 2.20,
    "Zorro_Eyelids": 1.35,
    "Zorro_Brows": 1.35,
    "Zorro_Toothpick": 1.60,
    "Zorro_Ears": 1.35,
    "Zorro_Chambergo": 1.35,
    "Zorro_HatBand": 1.85,
    "Zorro_Neck": 1.30,
    "Zorro_Collar": 1.50,
    "Zorro_ShirtFront": 1.70,
    "Zorro_Neckerchief": 1.85,
    "Zorro_ScarfTails": 1.60,
    "Zorro_Rastra": 2.40,
    "Zorro_Buttons": 2.00,
    "Zorro_WatchChain": 1.70,
    "Zorro_Vest": 1.90,
    "Zorro_Sleeves": 1.35,
    "Zorro_Arms": 1.40,
    "Zorro_Claws": 1.50,
    "Zorro_Tail": 1.15,
    "Zorro_Belt": 1.05,
    "Zorro_Pants": 0.60,
    "Zorro_Boots": 0.60,
}

# Material ID encoding in baked ID mask (1..N)
MAT_SPECS = {
    # name: (id, srgb_albedo_or_None, rough_mean, rough_var, metal, normal_style, normal_strength, ao_floor)
    "Fur_Head_V4":       (1,  None,                 0.79, 0.08, 0.0,  "fur_fine",   0.52, 0.56),
    "Fur_Body_V4":       (2,  None,                 0.81, 0.08, 0.0,  "fur_fine",   0.48, 0.56),
    "Fur_Ears_V4":       (3,  None,                 0.82, 0.08, 0.0,  "fur_fine",   0.48, 0.58),
    "Fur_Tail_V4":       (4,  None,                 0.84, 0.09, 0.0,  "fur_coarse", 0.58, 0.60),
    "Fur_Dark_V4":       (5,  (0.16, 0.095, 0.065), 0.76, 0.07, 0.0,  "fur_fine",   0.38, 0.58),
    "Claw_Dark_V4":      (6,  (0.11, 0.09, 0.09),   0.28, 0.05, 0.0,  "keratin",    0.22, 0.65),
    "Nose_Black_V4":     (7,  (0.14, 0.125, 0.125), 0.45, 0.06, 0.0,  "pebble",     0.38, 0.60),
    "Hat_Felt_V4":       (8,  (0.20, 0.19, 0.20),   0.90, 0.05, 0.0,  "felt",       0.38, 0.52),
    "Hat_Band_V4":       (9,  (0.62, 0.15, 0.19),   0.35, 0.04, 0.0,  "silk",       0.18, 0.58),
    "Shirt_Linen_V4":    (10, (0.87, 0.82, 0.73),   0.82, 0.06, 0.0,  "linen",      0.24, 0.60),
    "Vest_Pinstripe_V4": (11, None,                 0.72, 0.06, 0.0,  "linen",      0.20, 0.56),
    "Scarf_Crimson_V4":  (12, None,                 0.55, 0.06, 0.0,  "silk",       0.20, 0.56),
    "Pants_Charcoal_V4": (13, (0.22, 0.23, 0.25),   0.82, 0.06, 0.0,  "twill",      0.24, 0.58),
    "Belt_Leather_V4":   (14, (0.28, 0.18, 0.11),   0.46, 0.08, 0.0,  "leather",    0.38, 0.56),
    "Boots_Leather_V4":  (15, (0.36, 0.23, 0.14),   0.42, 0.08, 0.0,  "leather",    0.38, 0.58),
    "Boots_Sole_V4":     (16, (0.16, 0.13, 0.11),   0.80, 0.06, 0.0,  "felt",       0.28, 0.60),
    "Metal_Gold_V4":     (17, (0.97, 0.85, 0.56),   0.22, 0.05, 0.90, "brushed",    0.22, 0.74),
    "Metal_Silver_V4":   (18, (0.84, 0.85, 0.88),   0.20, 0.05, 0.90, "brushed",    0.34, 0.58),
    "Wood_Toothpick_V4": (19, (0.83, 0.72, 0.52),   0.65, 0.06, 0.0,  "wood",       0.26, 0.65),
}


def _srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else (hi if v > hi else v)


def _smoothstep(e0, e1, x):
    t = _clamp((x - e0) / (e1 - e0) if e1 != e0 else 0.0, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def get_character_meshes():
    col = bpy.data.collections.get("DonRenzo_V4")
    if col is None:
        raise RuntimeError("Missing collection DonRenzo_V4")
    meshes = [ob for ob in col.objects if ob.type == "MESH"]
    meshes.sort(key=lambda o: o.name)
    return col, meshes


def _select_only(objects, active=None):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = active or (objects[0] if objects else None)


def _copy_uv_layer(mesh, src_name, dst_name):
    src = mesh.uv_layers[src_name]
    dst = mesh.uv_layers.get(dst_name) or mesh.uv_layers.new(name=dst_name)
    buf = np.empty(len(mesh.loops) * 2, dtype=np.float32)
    src.uv.foreach_get("vector", buf)
    dst.uv.foreach_set("vector", buf)
    mesh.update()
    return dst


def prepare_non_overlapping_atlas_uvs(non_eye_meshes):
    """
    Preserves custom pattern coordinates in 'UV_Pattern' for Vest & Neckerchief,
    then packs all 24 non-eye meshes into a single clean non-overlapping 'UVMap' (TEXCOORD_0).
    """
    for ob in non_eye_meshes:
        ob.hide_viewport = False
        ob.hide_render = False
        if ob.data.shape_keys:
            ob.active_shape_key_index = 0
        uvs = ob.data.uv_layers
        if len(uvs) == 0:
            uvs.new(name="UVMap")
        uvs[0].name = "UVMap"
        if ob.name in PATTERN_MESHES:
            _copy_uv_layer(ob.data, "UVMap", "UV_Pattern")
        # Remove any stale extra UV layers other than UVMap / UV_Pattern
        for layer in list(uvs):
            if layer.name not in ("UVMap", "UV_Pattern"):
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

    # Apply per-object texel-density weights in UV space, then pack tightly once
    for ob in non_eye_meshes:
        factor = HERO_UV_SCALE.get(ob.name, 1.0)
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

    # Guarantee strict [0.002..0.998] bounds on every non-eye mesh (zero OOB sampling)
    for ob in non_eye_meshes:
        uv_layer = ob.data.uv_layers["UVMap"]
        buf = np.empty(len(ob.data.loops) * 2, dtype=np.float32)
        uv_layer.uv.foreach_get("vector", buf)
        uv = np.clip(buf.reshape(-1, 2), 0.002, 0.998)
        uv_layer.uv.foreach_set("vector", uv.ravel())
        ob.data.update()


def _new_image(name, size, colorspace="Non-Color", fill=(0.0, 0.0, 0.0, 1.0)):
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    img = bpy.data.images.new(name, width=size, height=size, alpha=False, float_buffer=False)
    img.colorspace_settings.name = colorspace
    arr = np.empty((size * size, 4), dtype=np.float32)
    arr[:] = fill
    img.pixels.foreach_set(arr.ravel())
    return img


def _dilate_masked(data_hwc, valid_mask_hw, passes=8):
    """Extend foreground pixel values outward into transparent/empty bake margins."""
    out = data_hwc.copy()
    mask = valid_mask_hw.copy()
    h, w = mask.shape
    for _ in range(passes):
        if mask.all():
            break
        acc = np.zeros_like(out)
        cnt = np.zeros((h, w), dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
            sy0 = max(0, -dy)
            sy1 = h - max(0, dy)
            ty0 = max(0, dy)
            ty1 = h - max(0, -dy)
            sx0 = max(0, -dx)
            sx1 = w - max(0, dx)
            tx0 = max(0, dx)
            tx1 = w - max(0, -dx)
            m_src = mask[sy0:sy1, sx0:sx1]
            acc[ty0:ty1, tx0:tx1][m_src] += out[sy0:sy1, sx0:sx1][m_src]
            cnt[ty0:ty1, tx0:tx1][m_src] += 1.0
        fill = (~mask) & (cnt > 0)
        if not fill.any():
            break
        out[fill] = acc[fill] / cnt[fill, None]
        mask[fill] = True
    return out


def _configure_cycles_for_bake(samples=48):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 2
    scene.cycles.bake_type = "AO"

    if scene.world is None:
        scene.world = bpy.data.worlds.new("BakeWorld")
    scene.world.use_nodes = True
    bg = next((n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
        bg.inputs["Strength"].default_value = 1.0
    scene.world.light_settings.ao_factor = 1.0
    scene.world.light_settings.distance = 0.14


def _attach_temp_bake_target(materials, image):
    temp_nodes = []
    for mat in materials:
        nt = mat.node_tree
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = image
        node.location = (-600, -400)
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node
        temp_nodes.append((nt, node))
    return temp_nodes


def _remove_temp_nodes(temp_nodes):
    for nt, node in temp_nodes:
        if node.name in nt.nodes:
            nt.nodes.remove(node)


def bake_cycles_ao(non_eye_meshes, size=1024):
    """Bake 1024x1024 rest-pose Cycles Ambient Occlusion across all 24 non-eye meshes."""
    _configure_cycles_for_bake(samples=48)
    ao_img = _new_image("Tex_DonRenzo_AO_1024", size, colorspace="Non-Color", fill=(1.0, 1.0, 1.0, 1.0))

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
    # Light 3x3 smoothing pass to eliminate Monte Carlo AO noise while preserving junction shadows
    ao = img_hwc[:, :, 0]
    pad = np.pad(ao, 1, mode="edge")
    smooth = (
        4.0 * pad[1:-1, 1:-1]
        + 2.0 * (pad[:-2, 1:-1] + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:])
        + 1.0 * (pad[:-2, :-2] + pad[:-2, 2:] + pad[2:, :-2] + pad[2:, 2:])
    ) / 16.0
    smooth = np.clip(smooth, 0.0, 1.0)
    img_hwc[:, :, 0] = smooth
    img_hwc[:, :, 1] = smooth
    img_hwc[:, :, 2] = smooth
    img_hwc[:, :, 3] = 1.0
    ao_img.pixels.foreach_set(img_hwc.ravel())

    out_path = os.path.join(TEX_OUT_DIR, "don_renzo_ao_1024.png")
    ao_img.filepath_raw = out_path
    ao_img.file_format = "PNG"
    ao_img.save()
    return ao_img, smooth


def bake_material_id_and_garment_albedo(non_eye_meshes, size=1024):
    """
    Bakes two helper maps onto UVMap:
      1. Material ID mask (every pixel labeled 1..19 via solid emission)
      2. Raw garment/prop base color (preserving Vest pinstripe & Neckerchief paisley from UV_Pattern)
    """
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False

    # Preserve original Color Management during emit bake so linear/sRGB match cleanly
    prev_view = scene.view_settings.view_transform
    scene.view_settings.view_transform = "Standard"

    mats = sorted({m for ob in non_eye_meshes for m in ob.data.materials if m is not None}, key=lambda m: m.name)
    saved_links = {}
    for mat in mats:
        nt = mat.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        surf_in = out.inputs["Surface"]
        orig_from = surf_in.links[0].from_socket if surf_in.links else None
        saved_links[mat.name] = orig_from

    # 1. Bake Material ID map
    id_img = _new_image("Tmp_MatID", size, colorspace="Non-Color", fill=(0.0, 0.0, 0.0, 1.0))
    id_nodes = []
    try:
        for mat in mats:
            nt = mat.node_tree
            out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
            emit = nt.nodes.new("ShaderNodeEmission")
            mid = MAT_SPECS[mat.name][0]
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

    id_buf = np.empty(size * size * 4, dtype=np.float32)
    id_img.pixels.foreach_get(id_buf)
    mat_id_raw = np.rint(id_buf.reshape(size, size, 4)[:, :, 0] * 255.0).astype(np.int32)
    bpy.data.images.remove(id_img)

    # 2. Bake base garment/prop albedo (pattern images read UV_Pattern; solid materials use calibrated sRGB -> linear)
    garment_meshes = [ob for ob in non_eye_meshes if ob.name not in FUR_VERTEX_COLOR_MESHES]
    albedo_img = _new_image("Tex_DonRenzo_Garments_1024", size, colorspace="sRGB", fill=(0.0, 0.0, 0.0, 1.0))
    albedo_nodes = []
    try:
        for mat in mats:
            spec = MAT_SPECS[mat.name]
            nt = mat.node_tree
            out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
            emit = nt.nodes.new("ShaderNodeEmission")
            emit.inputs["Strength"].default_value = 1.0
            cleanup = [emit]

            if mat.name in ("Vest_Pinstripe_V4", "Scarf_Crimson_V4"):
                # Read existing texture via preserved UV_Pattern
                orig_tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE"), None)
                uv_node = nt.nodes.new("ShaderNodeUVMap")
                uv_node.uv_map = "UV_Pattern"
                cleanup.append(uv_node)
                if orig_tex is not None:
                    nt.links.new(uv_node.outputs["UV"], orig_tex.inputs["Vector"])
                    nt.links.new(orig_tex.outputs["Color"], emit.inputs["Color"])
            elif spec[1] is not None:
                lin = tuple(_srgb_to_lin(c) for c in spec[1])
                emit.inputs["Color"].default_value = (*lin, 1.0)
            else:
                emit.inputs["Color"].default_value = (0.5, 0.5, 0.5, 1.0)

            nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = albedo_img
            for n in nt.nodes:
                n.select = False
            tex.select = True
            nt.nodes.active = tex
            cleanup.append(tex)
            albedo_nodes.append((nt, cleanup))

        _select_only(garment_meshes, active=garment_meshes[0])
        bpy.ops.object.bake(
            type="EMIT",
            margin=8,
            margin_type="EXTEND",
            use_clear=True,
            uv_layer="UVMap",
        )
    finally:
        for nt, cleanup in albedo_nodes:
            for n in cleanup:
                if n.name in nt.nodes:
                    nt.nodes.remove(n)
        for mat in mats:
            nt = mat.node_tree
            out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
            orig = saved_links.get(mat.name)
            if orig is not None:
                nt.links.new(orig, out.inputs["Surface"])

    scene.view_settings.view_transform = prev_view

    # Remove temporary UV_Pattern now that Vest & Neckerchief patterns are cleanly baked onto UVMap
    for ob in non_eye_meshes:
        if "UV_Pattern" in ob.data.uv_layers:
            ob.data.uv_layers.remove(ob.data.uv_layers["UV_Pattern"])
        ob.data.uv_layers["UVMap"].active = True
        ob.data.uv_layers["UVMap"].active_render = True
        ob.data.uv_layers.active_index = 0

    return mat_id_raw, albedo_img


def _value_noise_2d(h, w, freq_y, freq_x, seed):
    """Tileable deterministic bilinear value noise in [0..1]."""
    rng = np.random.default_rng(seed)
    grid = rng.random((freq_y, freq_x), dtype=np.float32)
    ys = (np.arange(h, dtype=np.float32) / h) * freq_y
    xs = (np.arange(w, dtype=np.float32) / w) * freq_x
    y0 = np.floor(ys).astype(np.int32) % freq_y
    x0 = np.floor(xs).astype(np.int32) % freq_x
    y1 = (y0 + 1) % freq_y
    x1 = (x0 + 1) % freq_x
    fy = (ys - np.floor(ys))[:, None]
    fx = (xs - np.floor(xs))[None, :]
    fy = fy * fy * (3.0 - 2.0 * fy)
    fx = fx * fx * (3.0 - 2.0 * fx)

    v00 = grid[y0[:, None], x0[None, :]]
    v10 = grid[y0[:, None], x1[None, :]]
    v01 = grid[y1[:, None], x0[None, :]]
    v11 = grid[y1[:, None], x1[None, :]]
    return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy


def _fbm_aniso(h, w, base_y, base_x, octaves=4, seed=101):
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    for o in range(octaves):
        acc += amp * _value_noise_2d(h, w, base_y * (2 ** o), base_x * (2 ** o), seed + o * 37)
        norm += amp
        amp *= 0.5
    return acc / norm


def _pebble_height(h, w, scale=48, seed=77):
    """Smooth cellular Voronoi-like pebbled relief for canine nose pad & leather."""
    rng = np.random.default_rng(seed)
    pts_y = rng.random((scale, scale), dtype=np.float32)
    pts_x = rng.random((scale, scale), dtype=np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    gy = (yy / h) * scale
    gx = (xx / w) * scale
    iy = np.floor(gy).astype(np.int32)
    ix = np.floor(gx).astype(np.int32)
    min_d2 = np.full((h, w), 99.0, dtype=np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cy = (iy + dy) % scale
            cx = (ix + dx) % scale
            py = iy + dy + pts_y[cy, cx]
            px = ix + dx + pts_x[cy, cx]
            d2 = (gy - py) ** 2 + (gx - px) ** 2
            min_d2 = np.minimum(min_d2, d2)
    dist = np.sqrt(min_d2)
    return np.clip(1.0 - dist * 1.45, 0.0, 1.0)


def synthesize_atlas_maps(mat_id_hw, ao_hw, albedo_img, size=1024):
    """
    Synthesizes:
      1. Tex_DonRenzo_Garments_1024 (sRGB): garment/prop albedo * shaped contact AO
      2. Tex_DonRenzo_ORM_1024 (Non-Color): R=AO, G=Roughness (per-material + grunge), B=Metallic
      3. Tex_DonRenzo_Normal_1024 (Non-Color, OpenGL Y+): tangent-space micro-normals per material
    """
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)

    # Procedural height fields in [0..1] for each tactile material family
    fur_fine_h = 0.60 * _fbm_aniso(size, size, 128, 48, octaves=4, seed=11) + 0.40 * _fbm_aniso(size, size, 256, 84, octaves=2, seed=19)
    fur_coarse_h = 0.65 * _fbm_aniso(size, size, 88, 32, octaves=4, seed=23) + 0.35 * _fbm_aniso(size, size, 192, 64, octaves=2, seed=29)
    felt_h = _fbm_aniso(size, size, 220, 220, octaves=4, seed=31)
    silk_h = 0.45 * (0.5 + 0.5 * np.sin((xx + yy * 0.25) * (2.0 * math.pi / 2.6))) + 0.55 * _fbm_aniso(size, size, 180, 180, octaves=2, seed=41)
    linen_h = (
        0.42 * (0.5 + 0.5 * np.sin(xx * (2.0 * math.pi / 2.8)))
        + 0.42 * (0.5 + 0.5 * np.sin(yy * (2.0 * math.pi / 2.8)))
        + 0.16 * _fbm_aniso(size, size, 140, 140, octaves=2, seed=53)
    )
    twill_h = (
        0.55 * (0.5 + 0.5 * np.sin((xx + yy) * (2.0 * math.pi / 3.0)))
        + 0.45 * _fbm_aniso(size, size, 150, 150, octaves=2, seed=61)
    )
    leather_h = 0.68 * _pebble_height(size, size, scale=112, seed=71) + 0.32 * _fbm_aniso(size, size, 84, 84, octaves=3, seed=79)
    pebble_h = _pebble_height(size, size, scale=160, seed=83)
    brushed_h = 0.72 * _fbm_aniso(size, size, 32, 220, octaves=3, seed=89) + 0.28 * _fbm_aniso(size, size, 120, 120, octaves=2, seed=97)
    wood_h = _fbm_aniso(size, size, 24, 180, octaves=3, seed=103)
    keratin_h = _fbm_aniso(size, size, 48, 160, octaves=2, seed=107)

    style_heights = {
        "fur_fine": fur_fine_h,
        "fur_coarse": fur_coarse_h,
        "felt": felt_h,
        "silk": silk_h,
        "linen": linen_h,
        "twill": twill_h,
        "leather": leather_h,
        "pebble": pebble_h,
        "brushed": brushed_h,
        "wood": wood_h,
        "keratin": keratin_h,
    }

    rough_noise = _fbm_aniso(size, size, 36, 36, octaves=4, seed=211) - 0.5  # [-0.5..0.5]
    micro_rough_noise = _fbm_aniso(size, size, 128, 128, octaves=2, seed=223) - 0.5

    rough_map = np.full((size, size), 0.75, dtype=np.float32)
    metal_map = np.zeros((size, size), dtype=np.float32)
    height_map = np.zeros((size, size), dtype=np.float32)
    nstr_map = np.zeros((size, size), dtype=np.float32)
    contact_ao_map = np.ones((size, size), dtype=np.float32)

    valid_mask = mat_id_hw > 0
    for _name, (mid, _col, r_mean, r_var, metal, n_style, n_str, ao_floor) in MAT_SPECS.items():
        m = mat_id_hw == mid
        if not m.any():
            continue
        r_vals = np.clip(
            r_mean + (rough_noise[m] * 1.4 + micro_rough_noise[m] * 0.6) * r_var,
            0.05,
            0.98,
        )
        rough_map[m] = r_vals
        metal_map[m] = metal
        height_map[m] = style_heights[n_style][m]
        nstr_map[m] = n_str
        # Localized contact AO curve (strong in tight seams, ~1.0 on open surfaces)
        ao_vals = ao_hw[m]
        contact_ao_map[m] = np.clip(1.0 - ((1.0 - ao_vals) ** 1.28) * (1.0 - ao_floor), ao_floor, 1.0)

    # Dilate height, roughness, metal, normal strength into margins so UV seam mipmaps stay artifact-free
    orm_raw = np.stack([np.clip(ao_hw, 0.0, 1.0), rough_map, metal_map], axis=-1)
    orm_dilated = _dilate_masked(orm_raw, valid_mask, passes=10)

    meta_raw = np.stack([height_map, nstr_map, contact_ao_map], axis=-1)
    meta_dilated = _dilate_masked(meta_raw, valid_mask, passes=10)
    h_field = meta_dilated[:, :, 0]
    n_strength = meta_dilated[:, :, 1]
    contact_ao_dilated = meta_dilated[:, :, 2]

    # Compute OpenGL tangent-space normal map (Y+ up) via central differences
    # Note: zero out gradient across different material IDs to prevent false ridge spikes on island borders
    same_x = (np.roll(mat_id_hw, -1, axis=1) == np.roll(mat_id_hw, 1, axis=1)) & valid_mask
    same_y = (np.roll(mat_id_hw, -1, axis=0) == np.roll(mat_id_hw, 1, axis=0)) & valid_mask
    dh_dx = np.where(same_x, (np.roll(h_field, -1, axis=1) - np.roll(h_field, 1, axis=1)) * 0.5, 0.0)
    dh_dy = np.where(same_y, (np.roll(h_field, -1, axis=0) - np.roll(h_field, 1, axis=0)) * 0.5, 0.0)

    # Scale gradient to crisp tangent normal strength (~mean (0.5, 0.5, 1.0))
    scale = n_strength * 3.8
    nx = -dh_dx * scale
    ny = -dh_dy * scale  # Image row 0 = bottom in Blender pixels, so +Y is up (OpenGL Y+)
    nz = np.ones_like(nx)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_rgb = np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1)
    normal_rgb = np.clip(normal_rgb, 0.0, 1.0)
    normal_dilated = _dilate_masked(normal_rgb, valid_mask, passes=10)

    # Save Normal image (Non-Color)
    norm_img = _new_image("Tex_DonRenzo_Normal_1024", size, colorspace="Non-Color")
    norm_rgba = np.concatenate([normal_dilated, np.ones((size, size, 1), dtype=np.float32)], axis=-1)
    norm_img.pixels.foreach_set(norm_rgba.ravel())
    norm_path = os.path.join(TEX_OUT_DIR, "don_renzo_normal_1024.png")
    norm_img.filepath_raw = norm_path
    norm_img.file_format = "PNG"
    norm_img.save()
    norm_img.pack()

    # Save ORM image (Non-Color: R=AO, G=Roughness, B=Metallic)
    orm_img = _new_image("Tex_DonRenzo_ORM_1024", size, colorspace="Non-Color")
    orm_rgba = np.concatenate([orm_dilated, np.ones((size, size, 1), dtype=np.float32)], axis=-1)
    orm_img.pixels.foreach_set(orm_rgba.ravel())
    orm_path = os.path.join(TEX_OUT_DIR, "don_renzo_orm_1024.png")
    orm_img.filepath_raw = orm_path
    orm_img.file_format = "PNG"
    orm_img.save()
    orm_img.pack()

    # Multiply shaped contact AO into Garments Albedo (sRGB) and dilate out of black margins
    garment_buf = np.empty(size * size * 4, dtype=np.float32)
    albedo_img.pixels.foreach_get(garment_buf)
    garment_hwc = garment_buf.reshape(size, size, 4)
    garment_mask = np.zeros((size, size), dtype=bool)
    for m_name in (
        "Fur_Dark_V4", "Claw_Dark_V4", "Nose_Black_V4", "Hat_Felt_V4", "Hat_Band_V4",
        "Shirt_Linen_V4", "Vest_Pinstripe_V4", "Scarf_Crimson_V4", "Pants_Charcoal_V4",
        "Belt_Leather_V4", "Boots_Leather_V4", "Boots_Sole_V4", "Metal_Gold_V4",
        "Metal_Silver_V4", "Wood_Toothpick_V4",
    ):
        garment_mask |= mat_id_hw == MAT_SPECS[m_name][0]
    garment_rgb = _dilate_masked(garment_hwc[:, :, :3], garment_mask, passes=48)
    rgb_srgb = np.clip(garment_rgb, 0.0, 1.0)
    rgb_lin = np.power(rgb_srgb, 2.2)
    rgb_lin = rgb_lin * contact_ao_dilated[:, :, None]
    garment_hwc[:, :, :3] = np.clip(np.power(rgb_lin, 1.0 / 2.2), 0.0, 1.0)
    garment_hwc[:, :, 3] = 1.0
    albedo_img.pixels.foreach_set(garment_hwc.ravel())
    garment_path = os.path.join(TEX_OUT_DIR, "don_renzo_garments_1024.png")
    albedo_img.filepath_raw = garment_path
    albedo_img.file_format = "PNG"
    albedo_img.save()
    albedo_img.pack()

    return norm_img, orm_img, albedo_img, contact_ao_dilated


def apply_contact_ao_to_fur_vertex_colors(ao_hw, size=1024):
    """Samples baked Cycles AO along UVMap and multiplies contact AO into 'Col' vertex colors."""
    updated = {}
    for mesh_name in sorted(FUR_VERTEX_COLOR_MESHES):
        ob = bpy.data.objects[mesh_name]
        mesh = ob.data
        uv_layer = mesh.uv_layers["UVMap"]
        ca = mesh.color_attributes.get("Col")
        if ca is None:
            continue

        # Ensure crisp backup of original un-occluded vertex colors so script is idempotent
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

        # Bilinear sample from ao_hw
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

        # Remove backup attribute before glTF export so only COLOR_0 ('Col') remains clean
        mesh.color_attributes.remove(src_ca)
        mesh.update()
        updated[mesh_name] = {
            "min_ao_factor": round(float(contact.min()), 3),
            "mean_ao_factor": round(float(contact.mean()), 3),
        }
    return updated


def create_eye_textures(size=512):
    """Generates crisp 512x512 amber iris albedo and iris-only emissive texture."""
    for img_name in ("Tex_Eye_Amber_512", "Tex_Eye_Emissive_512"):
        if img_name in bpy.data.images:
            bpy.data.images.remove(bpy.data.images[img_name])

    alb = bpy.data.images.new("Tex_Eye_Amber_512", width=size, height=size, alpha=False)
    alb.colorspace_settings.name = "sRGB"
    emi = bpy.data.images.new("Tex_Eye_Emissive_512", width=size, height=size, alpha=False)
    emi.colorspace_settings.name = "sRGB"

    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    dx = (xx - size * 0.5) / (size * 0.5)
    dy = (yy - size * 0.5) / (size * 0.5)
    dist = np.hypot(dx, dy)
    pdist = np.hypot(dx * 1.48, dy * 1.0)
    angle = np.arctan2(dy, dx)

    rays = (
        0.10 * np.sin(angle * 30.0)
        + 0.05 * np.cos(angle * 17.0)
        + 0.03 * np.sin(angle * 53.0 + dist * 8.0)
    )

    is_pupil = pdist < 0.165
    is_iris = (~is_pupil) & (dist < 0.445)
    is_sclera = dist >= 0.445

    t = np.clip((dist - 0.15) / 0.295, 0.0, 1.0)
    rim = np.clip((dist - 0.355) / (0.445 - 0.355), 0.0, 1.0)
    rim = rim * rim * (3.0 - 2.0 * rim)

    # Rich golden amber iris
    iris_r = np.clip((0.97 * (1 - t) + 0.60 * t + rays) * (1.0 - rim * 0.72), 0.0, 1.0)
    iris_g = np.clip((0.64 * (1 - t) + 0.25 * t + rays * 0.65) * (1.0 - rim * 0.72), 0.0, 1.0)
    iris_b = np.clip((0.10 * (1 - t) + 0.03 * t + rays * 0.2) * (1.0 - rim * 0.72), 0.0, 1.0)

    # Warm off-white sclera with subtle edge falloff
    shade = np.clip(1.0 - (dist - 0.445) * 0.36, 0.62, 1.0)
    scl_r = 0.92 * shade
    scl_g = 0.89 * shade
    scl_b = 0.82 * shade

    alb_rgba = np.ones((size, size, 4), dtype=np.float32)
    alb_rgba[:, :, 0] = np.where(is_pupil, 0.02, np.where(is_iris, iris_r, scl_r))
    alb_rgba[:, :, 1] = np.where(is_pupil, 0.015, np.where(is_iris, iris_g, scl_g))
    alb_rgba[:, :, 2] = np.where(is_pupil, 0.015, np.where(is_iris, iris_b, scl_b))

    # Emissive strictly on the amber iris ring (pupil and sclera stay 0.0 black)
    emi_mask = is_iris.astype(np.float32) * (1.0 - rim * 0.5)
    emi_rgba = np.ones((size, size, 4), dtype=np.float32)
    emi_rgba[:, :, 0] = iris_r * emi_mask
    emi_rgba[:, :, 1] = iris_g * emi_mask
    emi_rgba[:, :, 2] = iris_b * emi_mask

    alb.pixels.foreach_set(alb_rgba.ravel())
    emi.pixels.foreach_set(emi_rgba.ravel())

    alb_path = os.path.join(TEX_OUT_DIR, "don_renzo_eye_amber_512.png")
    emi_path = os.path.join(TEX_OUT_DIR, "don_renzo_eye_emissive_512.png")
    alb.filepath_raw = alb_path
    alb.file_format = "PNG"
    alb.save()
    alb.pack()

    emi.filepath_raw = emi_path
    emi.file_format = "PNG"
    emi.save()
    emi.pack()
    return alb, emi


def _gltf_output_group():
    name = "glTF Material Output"
    g = bpy.data.node_groups.get(name)
    if g is None:
        g = bpy.data.node_groups.new(name, "ShaderNodeTree")
        g.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
        g.nodes.new("NodeGroupOutput")
        g.nodes.new("NodeGroupInput").location = (-200, 0)
    return g


def rebuild_all_materials(norm_img, orm_img, garment_img, eye_alb, eye_emi):
    """Wires glTF-compliant Principled BSDF + ORM + OpenGL Normal + Eye Emissive nodes."""
    gltf_group = _gltf_output_group()

    # 1. Atlas-backed character materials
    for mat_name in MAT_SPECS:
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

        # Fur materials drive Base Color from Vertex Color 'Col'; garments/props use Garments Atlas
        is_fur_vcol = mat_name in ("Fur_Head_V4", "Fur_Body_V4", "Fur_Ears_V4", "Fur_Tail_V4")
        if is_fur_vcol:
            vcol = nt.nodes.new("ShaderNodeVertexColor")
            vcol.layer_name = "Col"
            vcol.location = (-400, 320)
            nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            tex_alb = nt.nodes.new("ShaderNodeTexImage")
            tex_alb.image = garment_img
            tex_alb.location = (-450, 320)
            nt.links.new(tex_alb.outputs["Color"], bsdf.inputs["Base Color"])

        # Shared ORM (Non-Color): R=AO -> glTF Material Output.Occlusion, G=Roughness, B=Metallic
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

        # Shared OpenGL Normal Map (Non-Color)
        tex_norm = nt.nodes.new("ShaderNodeTexImage")
        tex_norm.image = norm_img
        tex_norm.location = (-520, -320)
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.space = "TANGENT"
        nmap.inputs["Strength"].default_value = 1.0
        nmap.location = (-200, -320)
        nt.links.new(tex_norm.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    # 2. Eye_Amber_V4 (512x512 sRGB albedo + crisp wet specular roughness 0.06 + subtle iris glow 0.14)
    eye_mat = bpy.data.materials.get("Eye_Amber_V4")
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
        bsdf.inputs["Emission Strength"].default_value = 0.14
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        tex_eye = nt.nodes.new("ShaderNodeTexImage")
        tex_eye.image = eye_alb
        tex_eye.location = (-360, 220)
        nt.links.new(tex_eye.outputs["Color"], bsdf.inputs["Base Color"])

        tex_emi = nt.nodes.new("ShaderNodeTexImage")
        tex_emi.image = eye_emi
        tex_emi.location = (-360, -140)
        nt.links.new(tex_emi.outputs["Color"], bsdf.inputs["Emission Color"])

    # Purge orphaned old textures so GLB packs only the new crisp maps
    for img in list(bpy.data.images):
        if img.users == 0:
            bpy.data.images.remove(img)


def save_and_export_glb(arm_ob, all_meshes):
    arm_ob.data.pose_position = "POSE"
    sit_act = bpy.data.actions.get("Sitting")
    if sit_act and arm_ob.animation_data:
        arm_ob.animation_data.action = sit_act
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()

    # Keep EEVEE active for interactive/viewport lookdev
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

    _, all_meshes = get_character_meshes()
    non_eye_meshes = [ob for ob in all_meshes if ob.name != EYE_MESH_NAME]

    # Bake in clean REST pose with Basis shape key active
    arm_ob.data.pose_position = "REST"
    bpy.context.view_layer.update()

    prepare_non_overlapping_atlas_uvs(non_eye_meshes)
    _ao_img, ao_hw = bake_cycles_ao(non_eye_meshes, size=1024)
    mat_id_hw, albedo_img = bake_material_id_and_garment_albedo(non_eye_meshes, size=1024)
    norm_img, orm_img, garment_img, _contact_ao = synthesize_atlas_maps(
        mat_id_hw, ao_hw, albedo_img, size=1024
    )
    fur_ao_stats = apply_contact_ao_to_fur_vertex_colors(ao_hw, size=1024)
    eye_alb, eye_emi = create_eye_textures(size=512)
    rebuild_all_materials(norm_img, orm_img, garment_img, eye_alb, eye_emi)

    # Sanity stats on generated Non-Color maps
    orm_buf = np.empty(1024 * 1024 * 4, dtype=np.float32)
    orm_img.pixels.foreach_get(orm_buf)
    orm_arr = orm_buf.reshape(-1, 4)
    norm_buf = np.empty(1024 * 1024 * 4, dtype=np.float32)
    norm_img.pixels.foreach_get(norm_buf)
    norm_arr = norm_buf.reshape(-1, 4)

    save_and_export_glb(arm_ob, all_meshes)

    return {
        "ok": True,
        "blend_saved": BLEND_OUT,
        "glb_exported": GLB_OUT,
        "glb_bytes": os.path.getsize(GLB_OUT),
        "images_packed": [img.name for img in bpy.data.images],
        "orm_rough_std": round(float(orm_arr[:, 1].std()), 4),
        "normal_mean_rgb": [round(float(x * 255.0), 1) for x in norm_arr[:, :3].mean(axis=0)],
        "fur_ao_stats": fur_ao_stats,
    }


if __name__ == "__main__":
    print("@@JSON@@" + json.dumps(run()))
