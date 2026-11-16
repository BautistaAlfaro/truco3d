"""ETAPA C — Pulpería Argentina Noir Modular Environment & Card Table (Blender 5.2.1 LTS).

Builds two clean, WebGL-friendly, PBR-textured glTF 2.0 assets and the editable `.blend` source:
  1. `assets-src/blender/pulperia_noir.blend`
  2. `apps/web/public/models/pulperia_table.glb`
  3. `apps/web/public/models/pulperia_noir.glb`

Coordinate contract (Blender Z-up -> glTF Y-up with export_yup=True):
  - Blender (X, Y, Z) maps to Three.js (X, Z, -Y).
  - Tabletop felt surface sits strictly at Z = 0.0m (Three.js Y = 0.0m).
  - Floor surface sits at Z = -0.66m (Three.js Y = -0.66m).
  - 4 chairs at North (0, +1.20, -0.66), South (0, -1.20, -0.66),
    West (-1.10, 0, -0.66), East (+1.10, 0, -0.66), seat height 0.43m (Z = -0.23m).
  - Bar counter & back shelves at Y ~ +3.65..+4.80m (Three.js Z ~ -3.65..-4.80m).
"""

import json
import math
import os
import sys
import bpy
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))

# Resolve qa_check.py from either current worktree or main repo
_QA_CANDIDATES = [
    os.path.join(ROOT, ".agents", "skills", "blender-asset-qa", "scripts"),
    r"C:\Users\bauti\Desktop\PROYECTOS\truco3d\.agents\skills\blender-asset-qa\scripts",
]
for _cand in _QA_CANDIDATES:
    if os.path.isdir(_cand):
        sys.path.insert(0, _cand)
        break

import qa_check  # noqa: E402

TEX_DIR = os.path.join(SCRIPT_DIR, "textures", "pulperia")
OUT_BLEND = os.path.join(SCRIPT_DIR, "pulperia_noir.blend")
OUT_TABLE_GLB = os.path.join(ROOT, "apps", "web", "public", "models", "pulperia_table.glb")
OUT_ROOM_GLB = os.path.join(ROOT, "apps", "web", "public", "models", "pulperia_noir.glb")

FLOOR_Z = -0.66
CEILING_Z = 3.05


# ---------------------------------------------------------------------------
# Deterministic Procedural PBR Texture Generator (NumPy -> packed PNG/JPEG)
# ---------------------------------------------------------------------------

def _hash2d(ix: np.ndarray, iy: np.ndarray, seed: int = 0) -> np.ndarray:
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0x7FFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0x7FFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def _value_noise(u: np.ndarray, v: np.ndarray, freq: int, seed: int = 0) -> np.ndarray:
    x = u * freq
    y = v * freq
    ix = np.floor(x).astype(np.int64)
    iy = np.floor(y).astype(np.int64)
    fx = x - ix
    fy = y - iy
    wx = fx * fx * (3.0 - 2.0 * fx)
    wy = fy * fy * (3.0 - 2.0 * fy)

    ix0 = np.mod(ix, freq)
    iy0 = np.mod(iy, freq)
    ix1 = np.mod(ix + 1, freq)
    iy1 = np.mod(iy + 1, freq)

    n00 = _hash2d(ix0, iy0, seed)
    n10 = _hash2d(ix1, iy0, seed)
    n01 = _hash2d(ix0, iy1, seed)
    n11 = _hash2d(ix1, iy1, seed)

    nx0 = n00 * (1.0 - wx) + n10 * wx
    nx1 = n01 * (1.0 - wx) + n11 * wx
    return nx0 * (1.0 - wy) + nx1 * wy


def _fbm(u: np.ndarray, v: np.ndarray, base_freq: int = 4, octaves: int = 4, seed: int = 0) -> np.ndarray:
    acc = np.zeros_like(u, dtype=np.float32)
    amp = 0.5
    norm = 0.0
    for oct_i in range(octaves):
        acc += amp * _value_noise(u, v, base_freq * (2 ** oct_i), seed + oct_i * 97)
        norm += amp
        amp *= 0.5
    return acc / max(norm, 1e-6)


def _height_to_normal_rgb(height: np.ndarray, strength: float = 2.5) -> np.ndarray:
    """OpenGL Y+ tangent-space normal map from tileable height [0, 1]."""
    dhdx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dhdy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    nx = -dhdx
    ny = -dhdy
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    rgb = np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1)
    return np.clip(rgb, 0.0, 1.0)


def _save_and_pack_image(name: str, rgb: np.ndarray, is_data: bool = False, fmt: str = "PNG") -> bpy.types.Image:
    os.makedirs(TEX_DIR, exist_ok=True)
    h, w = rgb.shape[:2]
    rgba = np.ones((h, w, 4), dtype=np.float32)
    if rgb.ndim == 2:
        rgba[:, :, 0] = rgb
        rgba[:, :, 1] = rgb
        rgba[:, :, 2] = rgb
    else:
        rgba[:, :, :rgb.shape[2]] = rgb

    ext = "jpg" if fmt == "JPEG" else "png"
    path = os.path.join(TEX_DIR, f"{name}.{ext}")

    img = bpy.data.images.new(name=name, width=w, height=h, alpha=False)
    # Set color space BEFORE writing pixels (changing it after clears unsaved buffer in Blender 5.2)
    img.colorspace_settings.name = "Non-Color" if is_data else "sRGB"
    img.pixels.foreach_set(np.ascontiguousarray(rgba.ravel(), dtype=np.float32))
    img.filepath_raw = path
    img.file_format = fmt
    if fmt == "JPEG":
        bpy.context.scene.render.image_settings.quality = 88
    img.save()
    img.pack()
    return img


def generate_pbr_textures():
    """Generate compact, tileable PBR texture sets and vintage signage images."""
    res = 512
    lin = np.linspace(0.0, 1.0, res, endpoint=False, dtype=np.float32)
    u, v = np.meshgrid(lin, lin)

    imgs = {}

    # 1. Dark Mahogany Wood (satin lacquered wood for table, bar, chairs)
    warp = _fbm(u, v, base_freq=3, octaves=4, seed=11) * 0.22
    grain_wave = np.sin((u * 6.0 + warp * 12.0) * math.pi * 2.0) * 0.5 + 0.5
    fine_fiber = _fbm(u * 2.0, v * 0.5, base_freq=6, octaves=4, seed=19)
    mahog_f = np.clip(grain_wave * 0.42 + fine_fiber * 0.58, 0.0, 1.0)
    c_dark = np.array([0.14, 0.065, 0.038], dtype=np.float32)
    c_warm = np.array([0.33, 0.150, 0.085], dtype=np.float32)
    mahog_rgb = c_dark[None, None, :] * (1.0 - mahog_f[:, :, None]) + c_warm[None, None, :] * mahog_f[:, :, None]
    mahog_rough = np.clip(0.36 + (1.0 - mahog_f) * 0.18 + _fbm(u, v, 6, 2, 23) * 0.06, 0.25, 0.65)
    mahog_norm = _height_to_normal_rgb(mahog_f, strength=1.35)
    imgs["mahog_col"] = _save_and_pack_image("pulperia_mahog_col", mahog_rgb, is_data=False, fmt="JPEG")
    imgs["mahog_rgh"] = _save_and_pack_image("pulperia_mahog_rgh", mahog_rough, is_data=True, fmt="JPEG")
    imgs["mahog_nrm"] = _save_and_pack_image("pulperia_mahog_nrm", mahog_norm, is_data=True, fmt="PNG")

    # 2. Aged Wood Planks (floor, beams, bar front, door)
    planks = 6
    plank_idx = np.floor(v * planks).astype(np.int64)
    plank_local_v = (v * planks) - plank_idx
    seam_v = np.minimum(plank_local_v, 1.0 - plank_local_v)
    plank_offset = _hash2d(plank_idx, plank_idx * 0, seed=31)
    u_shifted = np.mod(u + plank_offset, 1.0)
    end_seam = np.minimum(u_shifted, 1.0 - u_shifted)
    groove = np.clip(np.minimum(seam_v * 32.0, end_seam * 55.0), 0.0, 1.0)
    wood_grain = _fbm(u * 0.5, v * 4.0 + plank_offset * 0.3, base_freq=8, octaves=4, seed=41)
    plank_tint = 0.80 + 0.35 * _hash2d(plank_idx, plank_idx + 3, seed=47)
    c_plank_a = np.array([0.15, 0.092, 0.056], dtype=np.float32)
    c_plank_b = np.array([0.30, 0.185, 0.112], dtype=np.float32)
    plank_rgb = (c_plank_a[None, None, :] * (1.0 - wood_grain[:, :, None]) + c_plank_b[None, None, :] * wood_grain[:, :, None])
    plank_rgb *= plank_tint[:, :, None]
    plank_rgb *= (0.38 + 0.62 * groove[:, :, None])
    plank_rgb = np.clip(plank_rgb, 0.05, 0.85)
    plank_rough = np.clip(0.50 + (1.0 - wood_grain) * 0.24 + (1.0 - groove) * 0.22, 0.42, 0.94)
    plank_norm = _height_to_normal_rgb(wood_grain * 0.45 + groove * 0.55, strength=2.6)
    imgs["plank_col"] = _save_and_pack_image("pulperia_plank_col", plank_rgb, is_data=False, fmt="JPEG")
    imgs["plank_rgh"] = _save_and_pack_image("pulperia_plank_rgh", plank_rough, is_data=True, fmt="JPEG")
    imgs["plank_nrm"] = _save_and_pack_image("pulperia_plank_nrm", plank_norm, is_data=True, fmt="PNG")

    # 3. Deep Emerald Baize Felt (#0f3b28 calibrated sRGB)
    weave = (np.sin(u * res * 0.5 * math.pi) * np.sin(v * res * 0.5 * math.pi)) * 0.5 + 0.5
    nap = _fbm(u, v, base_freq=16, octaves=4, seed=53)
    felt_f = np.clip(nap * 0.72 + weave * 0.28, 0.0, 1.0)
    c_felt_lo = np.array([0.042, 0.180, 0.118], dtype=np.float32)
    c_felt_hi = np.array([0.078, 0.268, 0.175], dtype=np.float32)
    felt_rgb = c_felt_lo[None, None, :] * (1.0 - felt_f[:, :, None]) + c_felt_hi[None, None, :] * felt_f[:, :, None]
    felt_rough = np.clip(0.80 + (1.0 - felt_f) * 0.12, 0.78, 0.94)
    felt_norm = _height_to_normal_rgb(felt_f, strength=0.95)
    imgs["felt_col"] = _save_and_pack_image("pulperia_felt_col", felt_rgb, is_data=False, fmt="JPEG")
    imgs["felt_rgh"] = _save_and_pack_image("pulperia_felt_rgh", felt_rough, is_data=True, fmt="JPEG")
    imgs["felt_nrm"] = _save_and_pack_image("pulperia_felt_nrm", felt_norm, is_data=True, fmt="PNG")

    # 4. Aged Pulpería Plaster & Exposed Brick
    stucco = _fbm(u, v, base_freq=6, octaves=4, seed=61)
    brick_rows = 10
    brick_cols = 5
    by = v * brick_rows
    row_id = np.floor(by).astype(np.int64)
    bx = u * brick_cols + (row_id % 2) * 0.5
    col_id = np.floor(bx).astype(np.int64)
    fx = bx - col_id
    fy = by - row_id
    mortar = np.clip(np.minimum(np.minimum(fx, 1.0 - fx) * 18.0, np.minimum(fy, 1.0 - fy) * 14.0), 0.0, 1.0)
    brick_mask = np.clip((_fbm(u, v, base_freq=3, octaves=3, seed=67) - 0.52) * 6.0, 0.0, 1.0)
    c_plaster = np.array([0.34, 0.27, 0.215], dtype=np.float32) * (0.76 + 0.36 * stucco[:, :, None])
    brick_var = 0.78 + 0.36 * _hash2d(col_id, row_id, seed=71)
    c_brick = np.array([0.39, 0.165, 0.110], dtype=np.float32) * brick_var[:, :, None] * mortar[:, :, None]
    c_mortar = np.array([0.27, 0.22, 0.18], dtype=np.float32) * (1.0 - mortar[:, :, None])
    wall_rgb = c_plaster * (1.0 - brick_mask[:, :, None]) + (c_brick + c_mortar) * brick_mask[:, :, None]
    wall_rgb = np.clip(wall_rgb, 0.12, 0.85)
    wall_rough = np.clip(0.78 + (1.0 - stucco) * 0.16, 0.72, 0.96)
    wall_norm = _height_to_normal_rgb(stucco * (1.0 - brick_mask * 0.5) + mortar * brick_mask * 0.5, strength=2.2)
    imgs["wall_col"] = _save_and_pack_image("pulperia_wall_col", wall_rgb, is_data=False, fmt="JPEG")
    imgs["wall_rgh"] = _save_and_pack_image("pulperia_wall_rgh", wall_rough, is_data=True, fmt="JPEG")
    imgs["wall_nrm"] = _save_and_pack_image("pulperia_wall_nrm", wall_norm, is_data=True, fmt="PNG")

    # 5. Aged Bronze / Brass (#c59b4f, metallic = 1.0)
    patina = _fbm(u, v, base_freq=6, octaves=3, seed=79)
    brush = _fbm(u * 12.0, v * 0.5, base_freq=8, octaves=2, seed=83)
    c_br_hi = np.array([0.88, 0.72, 0.38], dtype=np.float32)
    c_br_lo = np.array([0.62, 0.46, 0.22], dtype=np.float32)
    brass_f = np.clip(patina * 0.65 + brush * 0.35, 0.0, 1.0)
    brass_rgb = c_br_lo[None, None, :] * (1.0 - brass_f[:, :, None]) + c_br_hi[None, None, :] * brass_f[:, :, None]
    brass_rough = np.clip(0.22 + (1.0 - brass_f) * 0.24, 0.18, 0.50)
    brass_norm = _height_to_normal_rgb(brass_f, strength=0.6)
    imgs["brass_col"] = _save_and_pack_image("pulperia_brass_col", brass_rgb, is_data=False, fmt="JPEG")
    imgs["brass_rgh"] = _save_and_pack_image("pulperia_brass_rgh", brass_rough, is_data=True, fmt="JPEG")
    imgs["brass_nrm"] = _save_and_pack_image("pulperia_brass_nrm", brass_norm, is_data=True, fmt="PNG")

    # 6. Wrought Iron (hoops, hinges, lantern frames, metallic = 1.0)
    iron_n = _fbm(u, v, base_freq=8, octaves=3, seed=89)
    iron_rgb = np.clip(0.28 + 0.16 * iron_n, 0.22, 0.50)
    iron_rough = np.clip(0.42 + (1.0 - iron_n) * 0.25, 0.35, 0.72)
    iron_norm = _height_to_normal_rgb(iron_n, strength=1.4)
    imgs["iron_col"] = _save_and_pack_image("pulperia_iron_col", np.stack([iron_rgb, iron_rgb * 0.98, iron_rgb * 0.95], axis=-1), is_data=False, fmt="JPEG")
    imgs["iron_rgh"] = _save_and_pack_image("pulperia_iron_rgh", iron_rough, is_data=True, fmt="JPEG")
    imgs["iron_nrm"] = _save_and_pack_image("pulperia_iron_nrm", iron_norm, is_data=True, fmt="PNG")

    # 7. Worn Saddle Leather (chair seat cushions)
    pebble = _fbm(u, v, base_freq=18, octaves=3, seed=97)
    wear = _fbm(u, v, base_freq=4, octaves=3, seed=101)
    c_lea_lo = np.array([0.22, 0.105, 0.065], dtype=np.float32)
    c_lea_hi = np.array([0.38, 0.185, 0.110], dtype=np.float32)
    lea_f = np.clip(pebble * 0.5 + wear * 0.5, 0.0, 1.0)
    lea_rgb = c_lea_lo[None, None, :] * (1.0 - lea_f[:, :, None]) + c_lea_hi[None, None, :] * lea_f[:, :, None]
    lea_rough = np.clip(0.44 + (1.0 - lea_f) * 0.22, 0.38, 0.72)
    lea_norm = _height_to_normal_rgb(pebble, strength=1.5)
    imgs["leather_col"] = _save_and_pack_image("pulperia_leather_col", lea_rgb, is_data=False, fmt="JPEG")
    imgs["leather_rgh"] = _save_and_pack_image("pulperia_leather_rgh", lea_rough, is_data=True, fmt="JPEG")
    imgs["leather_nrm"] = _save_and_pack_image("pulperia_leather_nrm", lea_norm, is_data=True, fmt="PNG")

    # 8. Curtain Fabric (deep burgundy wool)
    folds = np.sin(u * 14.0 * math.pi * 2.0) * 0.5 + 0.5
    curt_f = np.clip(folds * 0.6 + _fbm(u, v, 12, 3, 107) * 0.4, 0.0, 1.0)
    c_cu_lo = np.array([0.24, 0.055, 0.062], dtype=np.float32)
    c_cu_hi = np.array([0.46, 0.115, 0.110], dtype=np.float32)
    curt_rgb = c_cu_lo[None, None, :] * (1.0 - curt_f[:, :, None]) + c_cu_hi[None, None, :] * curt_f[:, :, None]
    curt_rough = np.clip(0.84 + (1.0 - curt_f) * 0.1, 0.78, 0.96)
    curt_norm = _height_to_normal_rgb(curt_f, strength=1.2)
    imgs["curtain_col"] = _save_and_pack_image("pulperia_curtain_col", curt_rgb, is_data=False, fmt="JPEG")
    imgs["curtain_rgh"] = _save_and_pack_image("pulperia_curtain_rgh", curt_rough, is_data=True, fmt="JPEG")
    imgs["curtain_nrm"] = _save_and_pack_image("pulperia_curtain_nrm", curt_norm, is_data=True, fmt="PNG")

    # 9. Vintage Pulpería Poster & Clock Face (256x256 sharp parchment graphics)
    p_res = 256
    pl = np.linspace(0.0, 1.0, p_res, endpoint=False, dtype=np.float32)
    pu, pv = np.meshgrid(pl, pl)
    parch = _fbm(pu, pv, 6, 3, 113)
    parch_rgb = np.stack([
        0.78 + 0.12 * parch,
        0.69 + 0.11 * parch,
        0.52 + 0.09 * parch,
    ], axis=-1)
    # Double decorative border
    border = (
        ((pu > 0.06) & (pu < 0.94) & ((np.abs(pv - 0.06) < 0.014) | (np.abs(pv - 0.94) < 0.014)))
        | ((pv > 0.06) & (pv < 0.94) & ((np.abs(pu - 0.06) < 0.014) | (np.abs(pu - 0.94) < 0.014)))
        | ((pu > 0.10) & (pu < 0.90) & ((np.abs(pv - 0.10) < 0.008) | (np.abs(pv - 0.90) < 0.008)))
        | ((pv > 0.10) & (pv < 0.90) & ((np.abs(pu - 0.10) < 0.008) | (np.abs(pu - 0.90) < 0.008)))
    )
    # Central diamond + Ace of Swords / Sun emblem
    dx = np.abs(pu - 0.5)
    dy = np.abs(pv - 0.52)
    diamond = (dx * 1.4 + dy) < 0.24
    inner_diamond = (dx * 1.4 + dy) < 0.19
    band_top = (pv > 0.78) & (pv < 0.85) & (pu > 0.16) & (pu < 0.84)
    band_bot = (pv > 0.16) & (pv < 0.23) & (pu > 0.18) & (pu < 0.82)
    poster_rgb = parch_rgb.copy()
    poster_rgb[border | band_top | band_bot] = np.array([0.14, 0.07, 0.05], dtype=np.float32)
    poster_rgb[diamond & ~inner_diamond] = np.array([0.52, 0.14, 0.09], dtype=np.float32)
    poster_rgb[inner_diamond] = np.array([0.65, 0.46, 0.19], dtype=np.float32)
    # Sword silhouette inside center
    sword = ((np.abs(pu - 0.5) < 0.012) & (pv > 0.38) & (pv < 0.67)) | ((np.abs(pv - 0.44) < 0.012) & (np.abs(pu - 0.5) < 0.065))
    poster_rgb[sword] = np.array([0.12, 0.06, 0.04], dtype=np.float32)
    imgs["poster_col"] = _save_and_pack_image("pulperia_poster_col", poster_rgb, is_data=False, fmt="PNG")

    # Clock face
    clk_rgb = parch_rgb.copy()
    rr = np.hypot(pu - 0.5, pv - 0.5)
    ang = np.arctan2(pv - 0.5, pu - 0.5)
    ring_outer = (rr > 0.42) & (rr < 0.46)
    ring_inner = (rr > 0.36) & (rr < 0.375)
    ticks = (rr > 0.32) & (rr < 0.41) & (np.abs(np.sin(ang * 6.0)) < 0.09)
    hand_hr = (rr < 0.22) & (np.abs((pu - 0.5) * 0.5 - (pv - 0.5) * 0.866) < 0.015) & ((pu - 0.5) * 0.866 + (pv - 0.5) * 0.5 > -0.02)
    hand_min = (rr < 0.31) & (np.abs((pu - 0.5) * 0.866 + (pv - 0.5) * 0.5) < 0.011) & (-(pu - 0.5) * 0.5 + (pv - 0.5) * 0.866 > -0.02)
    clk_rgb[ring_outer | ring_inner | ticks | hand_hr | hand_min | (rr < 0.03)] = np.array([0.10, 0.06, 0.04], dtype=np.float32)
    imgs["clock_col"] = _save_and_pack_image("pulperia_clock_col", clk_rgb, is_data=False, fmt="PNG")

    return imgs


# ---------------------------------------------------------------------------
# PBR Material Factory
# ---------------------------------------------------------------------------

def _make_tex_pbr_mat(name: str, col_img, rgh_img=None, nrm_img=None, metallic: float = 0.0,
                      roughness_val: float = 0.6, normal_strength: float = 1.0,
                      coat_weight: float = 0.0, coat_roughness: float = 0.25,
                      sheen_weight: float = 0.0) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness_val
    if coat_weight > 0.0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat_weight
        bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    if sheen_weight > 0.0 and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen_weight
        if "Sheen Roughness" in bsdf.inputs:
            bsdf.inputs["Sheen Roughness"].default_value = 0.65
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if col_img is not None:
        tex_c = nt.nodes.new("ShaderNodeTexImage")
        tex_c.image = col_img
        nt.links.new(tex_c.outputs["Color"], bsdf.inputs["Base Color"])

    if rgh_img is not None:
        tex_r = nt.nodes.new("ShaderNodeTexImage")
        tex_r.image = rgh_img
        nt.links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])

    if nrm_img is not None:
        tex_n = nt.nodes.new("ShaderNodeTexImage")
        tex_n.image = nrm_img
        nrm_node = nt.nodes.new("ShaderNodeNormalMap")
        nrm_node.inputs["Strength"].default_value = normal_strength
        nt.links.new(tex_n.outputs["Color"], nrm_node.inputs["Color"])
        nt.links.new(nrm_node.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def _make_glass_mat(name: str, color=(0.75, 0.85, 0.92, 1.0), alpha: float = 0.28,
                    roughness: float = 0.06, transmission: float = 0.0,
                    emission=None, emission_strength: float = 0.0) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.surface_render_method = "BLENDED"
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["IOR"].default_value = 1.5
    bsdf.inputs["Alpha"].default_value = alpha
    if transmission > 0.0 and "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.65
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def _make_liquid_mat(name: str, color=(0.55, 0.24, 0.03, 1.0), roughness: float = 0.14) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["IOR"].default_value = 1.35
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_materials(imgs):
    mats = {}
    mats["mahogany"] = _make_tex_pbr_mat(
        "Mat_Mahogany", imgs["mahog_col"], imgs["mahog_rgh"], imgs["mahog_nrm"],
        metallic=0.0, normal_strength=0.6, coat_weight=0.25, coat_roughness=0.22
    )
    mats["plank"] = _make_tex_pbr_mat(
        "Mat_AgedPlank", imgs["plank_col"], imgs["plank_rgh"], imgs["plank_nrm"], metallic=0.0, normal_strength=0.85
    )
    mats["felt"] = _make_tex_pbr_mat(
        "Mat_EmeraldFelt", imgs["felt_col"], imgs["felt_rgh"], imgs["felt_nrm"],
        metallic=0.0, normal_strength=0.55, sheen_weight=0.45
    )
    mats["wall"] = _make_tex_pbr_mat(
        "Mat_PlasterBrick", imgs["wall_col"], imgs["wall_rgh"], imgs["wall_nrm"], metallic=0.0, normal_strength=0.95
    )
    mats["brass"] = _make_tex_pbr_mat(
        "Mat_AgedBrass", imgs["brass_col"], imgs["brass_rgh"], imgs["brass_nrm"], metallic=1.0, normal_strength=0.4
    )
    mats["iron"] = _make_tex_pbr_mat(
        "Mat_WroughtIron", imgs["iron_col"], imgs["iron_rgh"], imgs["iron_nrm"], metallic=1.0, normal_strength=0.7
    )
    mats["leather"] = _make_tex_pbr_mat(
        "Mat_WornLeather", imgs["leather_col"], imgs["leather_rgh"], imgs["leather_nrm"], metallic=0.0, normal_strength=0.65
    )
    mats["curtain"] = _make_tex_pbr_mat(
        "Mat_Curtain", imgs["curtain_col"], imgs["curtain_rgh"], imgs["curtain_nrm"], metallic=0.0, normal_strength=0.75
    )
    mats["poster"] = _make_tex_pbr_mat(
        "Mat_Poster", imgs["poster_col"], None, None, metallic=0.0, roughness_val=0.78
    )
    mats["clock"] = _make_tex_pbr_mat(
        "Mat_ClockFace", imgs["clock_col"], None, None, metallic=0.0, roughness_val=0.55
    )
    mats["glass_clear"] = _make_glass_mat(
        "Mat_GlassClear", color=(0.88, 0.93, 0.96, 1.0), alpha=0.32, roughness=0.06, transmission=0.65
    )
    mats["glass_green"] = _make_glass_mat(
        "Mat_GlassGreen", color=(0.08, 0.25, 0.11, 1.0), alpha=0.74, roughness=0.08, transmission=0.45
    )
    mats["glass_amber"] = _make_glass_mat(
        "Mat_GlassAmber", color=(0.35, 0.16, 0.04, 1.0), alpha=0.76, roughness=0.09, transmission=0.45
    )
    mats["glass_moon"] = _make_glass_mat(
        "Mat_MoonGlass", color=(0.24, 0.39, 0.62, 1.0), alpha=0.52, roughness=0.18,
        emission=(0.28, 0.44, 0.72), emission_strength=0.85
    )
    mats["lantern_glow"] = _make_glass_mat(
        "Mat_LanternGlow", color=(1.0, 0.84, 0.50, 1.0), alpha=0.88, roughness=0.15,
        emission=(1.0, 0.74, 0.32), emission_strength=3.2
    )
    mats["cana_liquid"] = _make_liquid_mat("Mat_CanaLiquid", color=(0.55, 0.24, 0.04, 1.0), roughness=0.14)
    mats["wine_liquid"] = _make_liquid_mat("Mat_WineLiquid", color=(0.28, 0.03, 0.05, 1.0), roughness=0.16)
    return mats


# ---------------------------------------------------------------------------
# BMesh Construction Helpers (Clean Manifold + Multi-Material + UV)
# ---------------------------------------------------------------------------

class MeshBuilder:
    """Accumulates clean manifold sub-parts into one object with per-part material assignment."""

    def __init__(self, name: str, materials: list[bpy.types.Material]):
        self.name = name
        self.materials = materials
        self.mat_map = {m.name: idx for idx, m in enumerate(materials)}
        self.bm = bmesh.new()

    def _slot(self, mat: bpy.types.Material) -> int:
        if mat.name not in self.mat_map:
            self.mat_map[mat.name] = len(self.materials)
            self.materials.append(mat)
        return self.mat_map[mat.name]

    def _finalize_geom(self, geom_verts, mat: bpy.types.Material, smooth: bool = False):
        slot = self._slot(mat)
        vset = set(geom_verts)
        faces = [f for f in self.bm.faces if all(v in vset for v in f.verts)]
        for f in faces:
            f.material_index = slot
            f.smooth = smooth
        bmesh.ops.recalc_face_normals(self.bm, faces=faces)
        return faces

    def add_box(self, center, size, mat: bpy.types.Material, rot_euler=None, bevel_width: float = 0.0, smooth: bool = False):
        sx, sy, sz = size
        xform = Matrix.Translation(Vector(center))
        if rot_euler is not None:
            xform = xform @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
        xform = xform @ Matrix.Diagonal(Vector((sx, sy, sz, 1.0)))

        ret = bmesh.ops.create_cube(self.bm, size=1.0, matrix=xform)
        verts = ret["verts"]
        if bevel_width > 0.0:
            vset = set(verts)
            edges = [e for e in self.bm.edges if e.verts[0] in vset and e.verts[1] in vset]
            bev = bmesh.ops.bevel(
                self.bm, geom=edges, offset=bevel_width, segments=2, profile=0.5, affect="EDGES"
            )
            verts = list(vset | set(bev.get("verts", [])))
        self._finalize_geom(verts, mat, smooth=smooth)

    def add_cylinder(self, p0, p1, r0: float, r1: float, mat: bpy.types.Material, segs: int = 20, smooth: bool = True):
        v0 = Vector(p0)
        v1 = Vector(p1)
        vec = v1 - v0
        length = vec.length
        if length < 1e-5:
            return
        mid = (v0 + v1) * 0.5
        quat = Vector((0, 0, 1)).rotation_difference(vec.normalized())
        xform = Matrix.Translation(mid) @ quat.to_matrix().to_4x4()
        ret = bmesh.ops.create_cone(
            self.bm,
            cap_ends=True,
            cap_tris=False,
            segments=segs,
            radius1=r0,
            radius2=r1,
            depth=length,
            matrix=xform,
        )
        self._finalize_geom(ret["verts"], mat, smooth=smooth)

    def add_lathe(self, profile_rz: list[tuple[float, float]], mat: bpy.types.Material, center=(0, 0, 0),
                  segs: int = 36, rot_euler=None, smooth: bool = True):
        """Revolve a closed (r >= 0, z) profile around local Z."""
        n = len(profile_rz)
        rings = []
        base_xform = Matrix.Translation(Vector(center))
        if rot_euler is not None:
            base_xform = base_xform @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()

        v_created = []
        # Create rings for r > 1e-4 and cap vertices for r <= 1e-4
        for r, z in profile_rz:
            if r <= 1e-4:
                v = self.bm.verts.new(base_xform @ Vector((0.0, 0.0, z)))
                v_created.append(v)
                rings.append([v])
            else:
                ring = []
                for s in range(segs):
                    ang = (2.0 * math.pi * s) / segs
                    p = Vector((r * math.cos(ang), r * math.sin(ang), z))
                    v = self.bm.verts.new(base_xform @ p)
                    v_created.append(v)
                    ring.append(v)
                rings.append(ring)

        for i in range(n - 1):
            rA = rings[i]
            rB = rings[i + 1]
            if len(rA) == 1 and len(rB) == 1:
                continue
            elif len(rA) == 1:
                c = rA[0]
                for s in range(segs):
                    self.bm.faces.new((c, rB[s], rB[(s + 1) % segs]))
            elif len(rB) == 1:
                c = rB[0]
                for s in range(segs):
                    self.bm.faces.new((rA[s], c, rA[(s + 1) % segs]))
            else:
                for s in range(segs):
                    ns = (s + 1) % segs
                    self.bm.faces.new((rA[s], rB[s], rB[ns], rA[ns]))

        bmesh.ops.remove_doubles(self.bm, verts=v_created, dist=1e-5)
        self._finalize_geom(v_created, mat, smooth=smooth)

    def add_ring_band(self, r_inner: float, r_outer: float, z0: float, z1: float, mat: bpy.types.Material,
                      center=(0, 0, 0), segs: int = 48, smooth: bool = True):
        profile = [
            (r_inner, z0),
            (r_outer, z0),
            (r_outer, z1),
            (r_inner, z1),
            (r_inner, z0),
        ]
        self.add_lathe(profile, center=center, mat=mat, segs=segs, smooth=smooth)

    def build(self, uv_mode: str = "box", uv_scale: float = 1.0, collection=None) -> bpy.types.Object:
        bmesh.ops.dissolve_degenerate(self.bm, dist=1e-5, edges=self.bm.edges[:])
        ngons = [f for f in self.bm.faces if len(f.verts) > 4]
        if ngons:
            bmesh.ops.triangulate(self.bm, faces=ngons)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])

        # Prune unused materials before creating mesh slots
        used_indices = sorted({f.material_index for f in self.bm.faces})
        remap = {old_i: new_i for new_i, old_i in enumerate(used_indices)}
        used_mats = [self.materials[old_i] for old_i in used_indices]
        for f in self.bm.faces:
            f.material_index = remap[f.material_index]

        if uv_mode == "box":
            uv_layer = self.bm.loops.layers.uv.verify()
            for f in self.bm.faces:
                n = f.normal
                ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
                for loop in f.loops:
                    co = loop.vert.co
                    if az >= ax and az >= ay:
                        u, v = co.x * uv_scale, co.y * uv_scale
                    elif ax >= ay and ax >= az:
                        u, v = co.y * uv_scale, co.z * uv_scale
                    else:
                        u, v = co.x * uv_scale, co.z * uv_scale
                    loop[uv_layer].uv = (u, v)
        elif uv_mode == "fit_rect":
            uv_layer = self.bm.loops.layers.uv.verify()
            for f in self.bm.faces:
                n = f.normal
                ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
                pts = []
                for loop in f.loops:
                    co = loop.vert.co
                    if az >= ax and az >= ay:
                        pts.append((co.x, co.y))
                    elif ax >= ay and ax >= az:
                        pts.append((co.y, co.z))
                    else:
                        pts.append((co.x, co.z))
                us = [p[0] for p in pts]
                vs = [p[1] for p in pts]
                u0, u1 = min(us), max(us)
                v0, v1 = min(vs), max(vs)
                du = max(u1 - u0, 1e-4)
                dv = max(v1 - v0, 1e-4)
                for loop, (pu, pv) in zip(f.loops, pts):
                    loop[uv_layer].uv = ((pu - u0) / du, (pv - v0) / dv)

        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()

        for m in used_mats:
            mesh.materials.append(m)

        obj = bpy.data.objects.new(self.name, mesh)
        target_col = collection or bpy.context.scene.collection
        target_col.objects.link(obj)

        if uv_mode == "smart":
            if not obj.data.uv_layers:
                obj.data.uv_layers.new(name="UVMap")
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="SELECT")
            bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.015)
            bpy.ops.object.mode_set(mode="OBJECT")

        return obj


# ---------------------------------------------------------------------------
# 1. Build Pulpería Card Table + 4 Detailed Chairs + Rim Props
# ---------------------------------------------------------------------------

def build_pulperia_table(mats: dict, col) -> list[bpy.types.Object]:
    objs = []

    # --- A. Main Pedestal Card Table (Felt at Z = 0.0m, Base at Z = -0.66m) ---
    tb = MeshBuilder("Pulperia_Table_Main", [])

    # Deep emerald baize felt disc: top strictly at Z = 0.000m, bottom Z = -0.022m, radius 0.684m
    # Wood rim overlaps radially at R = 0.680m..0.810m, wood deck sits below at Z = -0.024m..-0.095m
    tb.add_lathe(
        [(0.0, -0.022), (0.684, -0.022), (0.684, 0.000), (0.0, 0.000)],
        mat=mats["felt"], segs=64, smooth=False
    )

    # Turned mahogany tabletop rim & under-deck (R = 0.680m..0.815m, raised bevel lip to +0.012m)
    rim_profile = [
        (0.0, -0.088),
        (0.755, -0.088),
        (0.775, -0.068),
        (0.798, -0.056),
        (0.815, -0.032),
        (0.815, 0.006),
        (0.802, 0.013),
        (0.695, 0.013),
        (0.678, 0.001),
        (0.678, -0.026),
        (0.0, -0.026),
    ]
    tb.add_lathe(rim_profile, mat=mats["mahogany"], segs=64, smooth=True)

    # Brass inlay molding ring around outer apron (embedded 2mm into wood rim)
    tb.add_ring_band(0.795, 0.806, -0.052, -0.038, mats["brass"], segs=64)

    # 4 subtle brass cardinal inlays embedded into the wooden rim top
    for ang in (0.0, math.pi * 0.5, math.pi, math.pi * 1.5):
        cx = math.cos(ang) * 0.748
        cy = math.sin(ang) * 0.748
        tb.add_cylinder((cx, cy, 0.011), (cx, cy, 0.0145), 0.016, 0.014, mats["brass"], segs=16)

    # Turned heavy central pedestal column (Z = -0.084m down to -0.535m)
    pedestal_profile = [
        (0.0, -0.540),
        (0.165, -0.540),
        (0.165, -0.500),
        (0.115, -0.450),
        (0.135, -0.415),
        (0.095, -0.355),
        (0.145, -0.285),
        (0.115, -0.235),
        (0.088, -0.175),
        (0.135, -0.120),
        (0.190, -0.084),
        (0.0, -0.084),
    ]
    tb.add_lathe(pedestal_profile, mat=mats["mahogany"], segs=32, smooth=True)

    # Brass collar ring around central pedestal
    tb.add_ring_band(0.132, 0.149, -0.295, -0.275, mats["brass"], segs=32)

    # 4 Splayed heavy carved pedestal legs resting at Z = -0.660m
    for k in range(4):
        ang = math.radians(45 + k * 90)
        ca, sa = math.cos(ang), math.sin(ang)
        # Upper diagonal leg strut ending cleanly inside brass claw foot cap
        p_top = (ca * 0.11, sa * 0.11, -0.485)
        p_mid = (ca * 0.34, sa * 0.34, -0.585)
        p_foot = (ca * 0.50, sa * 0.50, FLOOR_Z + 0.036)
        tb.add_cylinder(p_top, p_mid, 0.056, 0.048, mats["mahogany"], segs=16)
        tb.add_cylinder(p_mid, p_foot, 0.048, 0.038, mats["mahogany"], segs=16)
        # Brass claw foot cap resting cleanly on Z = -0.660m
        tb.add_cylinder(
            (ca * 0.50, sa * 0.50, FLOOR_Z),
            (ca * 0.50, sa * 0.50, FLOOR_Z + 0.042),
            0.046, 0.041, mats["brass"], segs=16
        )

    # Small tabletop props on the wooden rim (R ~ 0.74m, leaving felt 0..0.68m 100% clear)
    # 1. Caña/Wine Bottle on NW rim (-0.52, +0.52, Z=0.011)
    bx, by, bz = -0.525, 0.525, 0.011
    bottle_prof = [
        (0.0, bz),
        (0.036, bz),
        (0.037, bz + 0.135),
        (0.032, bz + 0.165),
        (0.014, bz + 0.195),
        (0.013, bz + 0.255),
        (0.016, bz + 0.262),
        (0.012, bz + 0.265),
        (0.0, bz + 0.265),
    ]
    tb.add_lathe(bottle_prof, center=(bx, by, 0.0), mat=mats["glass_green"], segs=24, smooth=True)
    # Cork in bottle
    tb.add_cylinder((bx, by, bz + 0.260), (bx, by, bz + 0.282), 0.010, 0.011, mats["mahogany"], segs=12)
    # Parchment label wrapped on bottle body
    tb.add_ring_band(0.0375, 0.0382, bz + 0.038, bz + 0.105, mats["poster"], center=(bx, by, 0.0), segs=24)

    # 2. Tumbler glasses on NW & SE rim
    for gx, gy, liq_mat in [(-0.445, 0.595, mats["cana_liquid"]), (0.535, -0.510, mats["wine_liquid"])]:
        gz = 0.011
        glass_prof = [
            (0.0, gz),
            (0.028, gz),
            (0.033, gz + 0.088),
            (0.030, gz + 0.088),
            (0.025, gz + 0.012),
            (0.0, gz + 0.012),
        ]
        tb.add_lathe(glass_prof, center=(gx, gy, 0.0), mat=mats["glass_clear"], segs=20, smooth=True)
        tb.add_cylinder((gx, gy, gz + 0.011), (gx, gy, gz + 0.056), 0.024, 0.028, liq_mat, segs=18)

    # 3. Brass coin dish + stacked bronze coins on NE rim (+0.525, +0.520)
    dx, dy, dz = 0.525, 0.520, 0.011
    dish_prof = [(0.0, dz), (0.048, dz), (0.055, dz + 0.012), (0.050, dz + 0.012), (0.042, dz + 0.004), (0.0, dz + 0.004)]
    tb.add_lathe(dish_prof, center=(dx, dy, 0.0), mat=mats["brass"], segs=24, smooth=True)
    for ci in range(4):
        cz = dz + 0.003 + ci * 0.0032
        tb.add_cylinder((dx + 0.008 * (ci % 2), dy - 0.005 * (ci % 2), cz),
                        (dx + 0.008 * (ci % 2), dy - 0.005 * (ci % 2), cz + 0.0035),
                        0.013, 0.013, mats["brass"], segs=16)

    table_obj = tb.build(uv_mode="smart", collection=col)
    objs.append(table_obj)

    # --- B. 4 Detailed Pulpería Chairs (pushed outward +0.08m & backrest reclined ~14° for zero avatar clipping) ---
    chair_specs = [
        ("Chair_North", (0.0, 1.28, FLOOR_Z), math.pi),        # At +Y facing -Y (center)
        ("Chair_South", (0.0, -1.28, FLOOR_Z), 0.0),           # At -Y facing +Y (center)
        ("Chair_West", (-1.18, 0.0, FLOOR_Z), -math.pi * 0.5), # At -X facing +X (center)
        ("Chair_East", (1.18, 0.0, FLOOR_Z), math.pi * 0.5),   # At +X facing -X (center)
    ]

    for cname, cpos, yaw in chair_specs:
        cb = MeshBuilder(cname, [])
        # Local chair coords: floor Z = 0.0, seat top Z = 0.43m, back faces -Y, front faces +Y
        seat_z = 0.43
        seat_w, seat_d, seat_t = 0.43, 0.41, 0.036

        # Wooden saddle seat base (Z = 0.382 .. 0.418)
        cb.add_box((0.0, 0.0, seat_z - 0.030), (seat_w, seat_d, seat_t), mats["mahogany"], bevel_width=0.008, smooth=True)
        # Worn leather cushion pad (top at exact Z = 0.430m -> world Z = -0.230m)
        cb.add_box((0.0, 0.005, seat_z - 0.008), (seat_w - 0.04, seat_d - 0.04, 0.018), mats["leather"], bevel_width=0.006, smooth=True)

        # 4 Tapered turned legs (start at Z = 0.016 inside brass ferrule 0.0..0.024 -> zero z-fighting)
        for sx in (-1, 1):
            for sy in (-1, 1):
                fx = sx * 0.165
                fy = sy * 0.158
                tx = sx * 0.150
                ty = sy * 0.145
                cb.add_cylinder((fx, fy, 0.016), (tx, ty, seat_z - 0.030), 0.0165, 0.023, mats["mahogany"], segs=14)
                # Brass ferrule foot resting cleanly on floor Z = 0.0
                cb.add_cylinder((fx, fy, 0.0), (fx, fy, 0.024), 0.0185, 0.018, mats["brass"], segs=14)

        # Stretcher rungs at Z = 0.16m & 0.19m
        cb.add_cylinder((-0.16, 0.152, 0.16), (0.16, 0.152, 0.16), 0.011, 0.011, mats["mahogany"], segs=10)
        cb.add_cylinder((-0.16, -0.152, 0.16), (0.16, -0.152, 0.16), 0.011, 0.011, mats["mahogany"], segs=10)
        cb.add_cylinder((-0.158, -0.152, 0.19), (-0.158, 0.152, 0.19), 0.011, 0.011, mats["mahogany"], segs=10)
        cb.add_cylinder((0.158, -0.152, 0.19), (0.158, 0.152, 0.19), 0.011, 0.011, mats["mahogany"], segs=10)

        # Backrest stiles (reclined ~14 deg backward at -Y from seat Z = 0.40 up to Z = 0.89 for back clearance)
        for sx in (-1, 1):
            cb.add_cylinder((sx * 0.155, -0.162, seat_z - 0.030), (sx * 0.172, -0.282, 0.892), 0.021, 0.018, mats["mahogany"], segs=14)
            # Brass finial knob
            cb.add_cylinder((sx * 0.172, -0.282, 0.888), (sx * 0.172, -0.288, 0.914), 0.020, 0.008, mats["brass"], segs=14)

        # Curved/beveled crest rail & lower rail aligned to ~14 deg backrest recline
        cb.add_box((0.0, -0.272, 0.848), (0.37, 0.028, 0.078), mats["mahogany"], rot_euler=(math.radians(-14), 0, 0), bevel_width=0.006, smooth=True)
        cb.add_box((0.0, -0.200, 0.556), (0.33, 0.022, 0.034), mats["mahogany"], rot_euler=(math.radians(-14), 0, 0), bevel_width=0.004, smooth=True)

        # 3 Vertical spindle slats
        for vx in (-0.075, 0.0, 0.075):
            cb.add_cylinder((vx, -0.200, 0.550), (vx, -0.270, 0.848), 0.011, 0.011, mats["mahogany"], segs=10)

        chair_obj = cb.build(uv_mode="smart", collection=col)
        chair_obj.location = cpos
        chair_obj.rotation_euler = (0.0, 0.0, yaw)
        # Bake rotation into world/local object transform? Keep clean position & yaw, scale is (1,1,1)
        objs.append(chair_obj)

    return objs


# ---------------------------------------------------------------------------
# 2. Build Modular Pulpería Noir Environment
# ---------------------------------------------------------------------------

def build_pulperia_room(mats: dict, col) -> list[bpy.types.Object]:
    objs = []

    # Room extents (meters, Blender Z-up): X in [-4.3, +4.3], Y in [-3.6, +5.0], Floor -0.66, Ceiling 3.05
    X_MIN, X_MAX = -4.30, 4.30
    Y_MIN, Y_MAX = -3.60, 5.00
    W = X_MAX - X_MIN
    D = Y_MAX - Y_MIN
    H = CEILING_Z - FLOOR_Z

    # --- A. Architecture Shell: Floor, Ceiling, Walls (with real window apertures), Timber Beams & Columns ---
    arch = MeshBuilder("Pulperia_Architecture", [])

    # Plank Floor (top at Z = -0.660m, slab thickness 0.10m)
    arch.add_box((0.0, 0.70, FLOOR_Z - 0.050), (W + 0.38, D + 0.38, 0.10), mats["plank"])
    # Ceiling plank deck (bottom at Z = 3.050m, top at Z = 3.150m)
    arch.add_box((0.0, 0.70, CEILING_Z + 0.050), (W + 0.38, D + 0.38, 0.10), mats["plank"])

    # North Wall (inner face Y = Y_MAX = +5.00m) & South Wall (inner face Y = Y_MIN = -3.60m), non-overlapping with side walls
    arch.add_box((0.0, Y_MAX + 0.09, FLOOR_Z + H * 0.5), (W, 0.18, H + 0.04), mats["wall"])
    arch.add_box((0.0, Y_MIN - 0.09, FLOOR_Z + H * 0.5), (W, 0.18, H + 0.04), mats["wall"])

    # Wainscoting wood dado on North & South walls (Z = -0.663 .. +0.355), dado cap inset 4mm deeper into wall & 1cm from corners
    arch.add_box((0.0, Y_MAX - 0.010, -0.154), (W - 0.01, 0.028, 1.018), mats["plank"])
    arch.add_box((0.0, Y_MAX - 0.016, 0.362), (W - 0.03, 0.048, 0.045), mats["mahogany"], bevel_width=0.005)
    arch.add_box((0.0, Y_MIN + 0.010, -0.154), (W - 0.01, 0.028, 1.018), mats["plank"])
    arch.add_box((0.0, Y_MIN + 0.016, 0.362), (W - 0.03, 0.048, 0.045), mats["mahogany"], bevel_width=0.005)

    # West Wall (inner face X = -4.30) & East Wall (inner face X = +4.30) with non-overlapping Window openings
    win_y0, win_y1 = -0.20, 1.40
    win_z0, win_z1 = 0.65, 2.15
    for sx, x_wall, x_in in [(-1, X_MIN - 0.09, X_MIN + 0.012), (1, X_MAX + 0.09, X_MAX - 0.012)]:
        # South pier (Y_MIN - 0.18 .. win_y0)
        sy_len = win_y0 - (Y_MIN - 0.18)
        arch.add_box((x_wall, (Y_MIN - 0.18) + sy_len * 0.5, FLOOR_Z + H * 0.5), (0.18, sy_len, H + 0.04), mats["wall"])
        # North pier (win_y1 .. Y_MAX + 0.18)
        ny_len = (Y_MAX + 0.18) - win_y1
        arch.add_box((x_wall, win_y1 + ny_len * 0.5, FLOOR_Z + H * 0.5), (0.18, ny_len, H + 0.04), mats["wall"])
        # Below window (exact win_y0 .. win_y1, slightly inset 2mm on X so seams never z-fight)
        bz_len = win_z0 - (FLOOR_Z - 0.02)
        arch.add_box((x_wall, (win_y0 + win_y1) * 0.5, (FLOOR_Z - 0.02) + bz_len * 0.5), (0.176, win_y1 - win_y0, bz_len), mats["wall"])
        # Above window (exact win_y0 .. win_y1)
        az_len = (CEILING_Z + 0.02) - win_z1
        arch.add_box((x_wall, (win_y0 + win_y1) * 0.5, win_z1 + az_len * 0.5), (0.176, win_y1 - win_y0, az_len), mats["wall"])
        # Side wainscoting (stops inside North/South wainscoting; dado cap inset 4mm deeper into wall)
        arch.add_box((x_in - sx * 0.002, 0.70, -0.154), (0.028, D - 0.06, 1.018), mats["plank"])
        arch.add_box((x_in - sx * 0.008, 0.70, 0.362), (0.048, D - 0.08, 0.045), mats["mahogany"], bevel_width=0.005)

        # Window frame, muntin grid, moonlit night glass, curtain rod & draped curtains
        wy = (win_y0 + win_y1) * 0.5
        wz = (win_z0 + win_z1) * 0.5
        ww = win_y1 - win_y0
        wh = win_z1 - win_z0
        wx_frame = X_MIN - 0.02 if sx < 0 else X_MAX + 0.02
        # Outer window casing (top/bottom proud of jambs by 12mm -> zero coplanar overlap)
        arch.add_box((wx_frame - sx * 0.02, wy, win_z0 + 0.02), (0.20, ww + 0.14, 0.055), mats["mahogany"], bevel_width=0.006)
        arch.add_box((wx_frame - sx * 0.02, wy, win_z1 - 0.02), (0.20, ww + 0.14, 0.055), mats["mahogany"], bevel_width=0.006)
        arch.add_box((wx_frame - sx * 0.01, win_y0 + 0.02, wz), (0.17, 0.055, wh - 0.08), mats["mahogany"], bevel_width=0.005)
        arch.add_box((wx_frame - sx * 0.01, win_y1 - 0.02, wz), (0.17, 0.055, wh - 0.08), mats["mahogany"], bevel_width=0.005)
        # Muntin crossbars (distinct X thickness so intersections never z-fight)
        arch.add_box((wx_frame, wy, wz), (0.044, 0.035, wh - 0.08), mats["mahogany"])
        arch.add_box((wx_frame, wy, wz + 0.25), (0.034, ww - 0.08, 0.035), mats["mahogany"])
        arch.add_box((wx_frame, wy, wz - 0.25), (0.034, ww - 0.08, 0.035), mats["mahogany"])
        # Moonlit glass pane (recessed cleanly)
        arch.add_box((wx_frame, wy, wz), (0.010, ww - 0.06, wh - 0.06), mats["glass_moon"])

        # Brass curtain rod & brackets above window
        rod_x = (X_MIN if sx < 0 else X_MAX) - sx * 0.10
        arch.add_cylinder((rod_x, win_y0 - 0.18, win_z1 + 0.14), (rod_x, win_y1 + 0.18, win_z1 + 0.14), 0.012, 0.012, mats["brass"], segs=12)
        arch.add_box(((X_MIN if sx < 0 else X_MAX) - sx * 0.05, win_y0 - 0.12, win_z1 + 0.14), (0.12, 0.025, 0.03), mats["brass"])
        arch.add_box(((X_MIN if sx < 0 else X_MAX) - sx * 0.05, win_y1 + 0.12, win_z1 + 0.14), (0.12, 0.025, 0.03), mats["brass"])
        # Draped side curtains hanging down to sill/wainscoting
        for cy_side in (win_y0 - 0.04, win_y1 + 0.04):
            arch.add_box((rod_x, cy_side, wz + 0.06), (0.075, 0.26, wh + 0.16), mats["curtain"], bevel_width=0.018, smooth=True)

    # Heavy Timber Columns along walls (proud of wainscoting & wall, embedded into floor & ceiling)
    col_coords = [
        (X_MIN + 0.11, Y_MIN + 0.11),
        (X_MAX - 0.11, Y_MIN + 0.11),
        (X_MIN + 0.11, -1.55),
        (X_MAX - 0.11, -1.55),
        (X_MIN + 0.11, 2.55),
        (X_MAX - 0.11, 2.55),
        (X_MIN + 0.11, Y_MAX - 0.11),
        (X_MAX - 0.11, Y_MAX - 0.11),
    ]
    for cx, cy in col_coords:
        arch.add_box((cx, cy, FLOOR_Z + H * 0.5), (0.18, 0.18, H + 0.03), mats["plank"], bevel_width=0.008)

    # Exposed Ceiling Timber Beams spanning X (Z = 2.84 .. 3.06m -> beam bottom at 2.84m, safely above Menu camera Z=2.45)
    for by in (-2.60, -1.25, 0.00, 1.80, 3.65, 4.75):
        arch.add_box((0.0, by, CEILING_Z - 0.10), (W + 0.02, 0.22, 0.22), mats["plank"], bevel_width=0.008)
    # Two longitudinal tie beams (Z = 2.93 .. 3.048, distinct Z top from transverse beams)
    for bx in (-2.40, 2.40):
        arch.add_box((bx, 0.70, CEILING_Z - 0.056), (0.16, D + 0.02, 0.12), mats["plank"], bevel_width=0.006)

    # Wooden Entrance Door on West-South Wall (X = -4.26m, Y = -2.45m, Z = -0.66..1.58m)
    door_x = X_MIN + 0.042
    door_y = -2.45
    arch.add_box((door_x, door_y, 0.46), (0.06, 1.04, 2.24), mats["mahogany"], bevel_width=0.006)
    arch.add_box((door_x + 0.012, door_y - 0.54, 0.455), (0.09, 0.08, 2.24), mats["plank"], bevel_width=0.005)
    arch.add_box((door_x + 0.012, door_y + 0.54, 0.455), (0.09, 0.08, 2.24), mats["plank"], bevel_width=0.005)
    arch.add_box((door_x + 0.016, door_y, 1.62), (0.105, 1.18, 0.09), mats["plank"], bevel_width=0.005)
    # Wrought iron strap hinges & brass doorknob
    for hz in (-0.15, 1.15):
        arch.add_box((door_x + 0.036, door_y - 0.28, hz), (0.016, 0.42, 0.05), mats["iron"])
    arch.add_cylinder((door_x + 0.030, door_y + 0.36, 0.34), (door_x + 0.085, door_y + 0.36, 0.34), 0.022, 0.026, mats["brass"], segs=12)

    objs.append(arch.build(uv_mode="box", uv_scale=0.55, collection=col))

    # --- B. Rustic Bar Counter (Mostrador) & 3 Bar Stools at Y ~ +3.65m ---
    bar = MeshBuilder("Pulperia_BarCounter", [])
    bar_x = 0.85
    bar_y = 3.65
    bar_w = 4.60
    bar_d = 0.62
    bar_h = 1.06

    # Main bar body resting on floor (Z = -0.663 .. +0.360)
    bar.add_box((bar_x, bar_y, FLOOR_Z + 0.51), (bar_w, bar_d, bar_h - 0.04), mats["plank"], bevel_width=0.008)
    # Front decorative recessed vertical moldings
    for mx in np.linspace(bar_x - bar_w * 0.44, bar_x + bar_w * 0.44, 7):
        bar.add_box((float(mx), bar_y - bar_d * 0.5 - 0.012, FLOOR_Z + 0.51), (0.06, 0.035, 0.82), mats["mahogany"], bevel_width=0.004)
    # Overhanging mahogany bar top (Z = +0.355 .. +0.415)
    bar.add_box((bar_x, bar_y - 0.03, FLOOR_Z + bar_h - 0.015), (bar_w + 0.14, bar_d + 0.16, 0.06), mats["mahogany"], bevel_width=0.010, smooth=True)
    # Brass foot rail along the front of the bar
    rail_y = bar_y - bar_d * 0.5 - 0.14
    rail_z = FLOOR_Z + 0.16
    bar.add_cylinder((bar_x - bar_w * 0.46, rail_y, rail_z), (bar_x + bar_w * 0.46, rail_y, rail_z), 0.018, 0.018, mats["brass"], segs=14)
    for bx in np.linspace(bar_x - bar_w * 0.42, bar_x + bar_w * 0.42, 5):
        bar.add_cylinder((float(bx), bar_y - bar_d * 0.5 + 0.01, rail_z), (float(bx), rail_y, rail_z), 0.012, 0.012, mats["brass"], segs=10)
        bar.add_cylinder((float(bx), rail_y, FLOOR_Z - 0.002), (float(bx), rail_y, rail_z), 0.012, 0.012, mats["brass"], segs=10)

    # Bar top props (pitcher, 2 glasses, decanter — resting cleanly on bar top Z = 0.412)
    bar_top_z = FLOOR_Z + bar_h + 0.012
    bar.add_lathe(
        [(0.0, bar_top_z), (0.065, bar_top_z), (0.075, bar_top_z + 0.12), (0.038, bar_top_z + 0.22), (0.044, bar_top_z + 0.26), (0.038, bar_top_z + 0.26), (0.0, bar_top_z + 0.26)],
        center=(bar_x - 0.85, bar_y - 0.02, 0.0), mat=mats["glass_amber"], segs=20
    )
    for gx in (bar_x - 0.62, bar_x - 0.48, bar_x + 1.15):
        bar.add_lathe(
            [(0.0, bar_top_z), (0.028, bar_top_z), (0.034, bar_top_z + 0.095), (0.030, bar_top_z + 0.095), (0.024, bar_top_z + 0.012), (0.0, bar_top_z + 0.012)],
            center=(gx, bar_y - 0.08, 0.0), mat=mats["glass_clear"], segs=16
        )

    # 3 Wooden Bar Stools in front of the counter (resting at FLOOR_Z - 0.002)
    for sx in (-0.40, 0.85, 2.10):
        sy = bar_y - 0.66
        bar.add_cylinder((sx, sy, FLOOR_Z + 0.68), (sx, sy, FLOOR_Z + 0.72), 0.175, 0.180, mats["mahogany"], segs=20)
        bar.add_cylinder((sx, sy, FLOOR_Z + 0.715), (sx, sy, FLOOR_Z + 0.745), 0.165, 0.160, mats["leather"], segs=20)
        for lx, ly in [(-0.10, -0.10), (0.10, -0.10), (-0.10, 0.10), (0.10, 0.10)]:
            bar.add_cylinder((sx + lx * 1.25, sy + ly * 1.25, FLOOR_Z - 0.002), (sx + lx * 0.85, sy + ly * 0.85, FLOOR_Z + 0.69), 0.016, 0.020, mats["mahogany"], segs=10)
        bar.add_ring_band(0.140, 0.162, FLOOR_Z + 0.22, FLOOR_Z + 0.245, mats["brass"], center=(sx, sy, 0.0), segs=20)

    objs.append(bar.build(uv_mode="box", uv_scale=1.1, collection=col))

    # --- C. Back-Bar Shelving Unit & Stocked Bottles at Y ~ +4.75m ---
    back = MeshBuilder("Pulperia_BackBar", [])
    by = Y_MAX - 0.25
    # Lower credenza cabinet resting on floor
    back.add_box((bar_x, by, FLOOR_Z + 0.50), (bar_w - 0.15, 0.42, 1.02), mats["plank"], bevel_width=0.008)
    back.add_box((bar_x, by - 0.02, FLOOR_Z + 1.02), (bar_w, 0.46, 0.045), mats["mahogany"], bevel_width=0.006)

    # Vertical back pilasters + arched crown clear of North wall/wainscoting
    for px in np.linspace(bar_x - 2.15, bar_x + 2.15, 4):
        back.add_box((float(px), by + 0.02, FLOOR_Z + 1.98), (0.11, 0.34, 1.92), mats["mahogany"], bevel_width=0.005)
    back.add_box((bar_x, by + 0.02, FLOOR_Z + 2.94), (bar_w + 0.08, 0.38, 0.14), mats["mahogany"], bevel_width=0.008)

    # 3 Timber Display Shelves
    shelf_zs = [FLOOR_Z + 1.46, FLOOR_Z + 1.92, FLOOR_Z + 2.38]
    for sz in shelf_zs:
        back.add_box((bar_x, by + 0.03, sz), (bar_w - 0.12, 0.28, 0.036), mats["mahogany"], bevel_width=0.005)
        # Stock varied bottles across each shelf (embedded 2mm into shelf top so zero floating!)
        bottle_top_base = sz + 0.015
        for bi in range(13):
            bx_pos = bar_x - 1.95 + bi * 0.325 + ((bi % 3) - 1) * 0.03
            if abs(bx_pos - (bar_x - 0.72)) < 0.08 or abs(bx_pos - (bar_x + 0.72)) < 0.08:
                continue  # Don't intersect center pilasters
            b_h = 0.24 + (bi % 4) * 0.035
            b_r = 0.032 + (bi % 3) * 0.005
            b_mat = [mats["glass_green"], mats["glass_amber"], mats["glass_clear"]][bi % 3]
            prof = [
                (0.0, bottle_top_base),
                (b_r, bottle_top_base),
                (b_r * 1.02, bottle_top_base + b_h * 0.58),
                (b_r * 0.42, bottle_top_base + b_h * 0.76),
                (b_r * 0.38, bottle_top_base + b_h),
                (0.0, bottle_top_base + b_h),
            ]
            back.add_lathe(prof, center=(bx_pos, by + 0.02, 0.0), mat=b_mat, segs=12)
            # Cork / foil cap
            back.add_cylinder(
                (bx_pos, by + 0.02, bottle_top_base + b_h - 0.004),
                (bx_pos, by + 0.02, bottle_top_base + b_h + 0.018),
                b_r * 0.36, b_r * 0.36, mats["brass"] if bi % 2 == 0 else mats["mahogany"], segs=10
            )

    objs.append(back.build(uv_mode="box", uv_scale=1.2, collection=col))

    # --- D. Coopered Oak Wine/Caña Barrels & Side Corner Bistro Barrel ---
    barrels = MeshBuilder("Pulperia_Barrels", [])
    barrel_locs = [
        (-3.35, 4.35, FLOOR_Z - 0.002, 0.36, 0.88),
        (-2.55, 4.42, FLOOR_Z - 0.002, 0.34, 0.84),
        (3.65, 4.35, FLOOR_Z - 0.002, 0.36, 0.88),
        (-3.25, 2.25, FLOOR_Z - 0.002, 0.38, 0.82), # Side barrel-table
    ]
    for bx, by, bz, br, bh in barrel_locs:
        prof = [
            (0.0, bz),
            (br * 0.82, bz),
            (br * 0.96, bz + bh * 0.25),
            (br * 1.00, bz + bh * 0.50),
            (br * 0.96, bz + bh * 0.75),
            (br * 0.82, bz + bh),
            (0.0, bz + bh),
        ]
        barrels.add_lathe(prof, center=(bx, by, 0.0), mat=mats["plank"], segs=22, smooth=True)
        # 4 Iron hoops around barrel
        for hf, hr in [(0.10, 0.88), (0.32, 0.985), (0.68, 0.985), (0.90, 0.88)]:
            hz = bz + bh * hf
            barrels.add_ring_band(br * hr - 0.010, br * hr + 0.010, hz - 0.018, hz + 0.018, mats["iron"], center=(bx, by, 0.0), segs=22)

    objs.append(barrels.build(uv_mode="box", uv_scale=1.3, collection=col))

    # --- E. Two Hanging Brass/Iron Kerosene Lanterns (Table & Bar, anchored to ceiling timber beams at Z=2.84) ---
    lanterns = MeshBuilder("Pulperia_Lanterns", [])
    beam_bottom_z = CEILING_Z - 0.21
    for lx, ly, lz_body in [(0.0, 0.0, 1.85), (bar_x, bar_y, 1.85)]:
        # Iron suspension rod from beam bottom (2.84) down to lantern top
        lanterns.add_cylinder((lx, ly, lz_body + 0.16), (lx, ly, beam_bottom_z + 0.04), 0.014, 0.014, mats["iron"], segs=10)
        # Brass canopy rosette mounted flush against beam bottom
        lanterns.add_cylinder((lx, ly, beam_bottom_z - 0.03), (lx, ly, beam_bottom_z + 0.02), 0.09, 0.06, mats["brass"], segs=16)
        # Wide brass reflector shade & reservoir base
        shade_prof = [
            (0.0, lz_body + 0.18),
            (0.06, lz_body + 0.18),
            (0.11, lz_body + 0.12),
            (0.28, lz_body + 0.05),
            (0.29, lz_body + 0.03),
            (0.09, lz_body + 0.05),
            (0.0, lz_body + 0.05),
        ]
        lanterns.add_lathe(shade_prof, center=(lx, ly, 0.0), mat=mats["brass"], segs=24, smooth=True)
        # Warm glowing glass kerosene chimney
        lanterns.add_lathe(
            [(0.0, lz_body - 0.12), (0.075, lz_body - 0.12), (0.095, lz_body - 0.04), (0.075, lz_body + 0.06), (0.0, lz_body + 0.06)],
            center=(lx, ly, 0.0), mat=mats["lantern_glow"], segs=20, smooth=True
        )
        # Brass fuel font base & 3 guard struts
        lanterns.add_lathe(
            [(0.0, lz_body - 0.21), (0.05, lz_body - 0.21), (0.12, lz_body - 0.16), (0.10, lz_body - 0.11), (0.0, lz_body - 0.11)],
            center=(lx, ly, 0.0), mat=mats["brass"], segs=20, smooth=True
        )
        for sa in (0.0, 2.094, 4.188):
            gx, gy = lx + math.cos(sa) * 0.115, ly + math.sin(sa) * 0.115
            lanterns.add_cylinder((gx, gy, lz_body - 0.16), (lx + math.cos(sa) * 0.15, ly + math.sin(sa) * 0.15, lz_body + 0.05), 0.007, 0.007, mats["iron"], segs=8)

    objs.append(lanterns.build(uv_mode="smart", collection=col))

    # --- F. Framed Vintage Truco Posters & Wall Clock (mounted into walls, zero floating/z-fight) ---
    decor = MeshBuilder("Pulperia_WallDecor", [])

    # Wall Clock centered above Back-Bar on North wall (X = bar_x, Y = Y_MAX - 0.015, Z = 2.46m)
    clk_x, clk_y, clk_z = bar_x, Y_MAX - 0.015, 2.46
    # Brass & mahogany clock bezel rotated to face -Y (North wall inward)
    decor.add_cylinder((clk_x, clk_y + 0.04, clk_z), (clk_x, clk_y - 0.045, clk_z), 0.24, 0.24, mats["mahogany"], segs=32)
    clk_rot = (math.radians(90), 0.0, 0.0) # maps local +Z -> -Y
    decor.add_lathe([(0.0, 0.01), (0.20, 0.01), (0.20, 0.048), (0.0, 0.048)], center=(clk_x, clk_y, clk_z), mat=mats["clock"], segs=32, rot_euler=clk_rot)
    decor.add_lathe([(0.196, 0.040), (0.235, 0.040), (0.235, 0.058), (0.196, 0.058), (0.196, 0.040)], center=(clk_x, clk_y, clk_z), mat=mats["brass"], segs=32, rot_euler=clk_rot)

    # 3 Framed Vintage Truco / Pulpería Posters centered cleanly in wall bays (clear of timber columns)
    posters = [
        # (center_xyz, box_size_frame, canvas_offset, canvas_size)
        ((-2.85, Y_MAX - 0.015, 1.55), (0.68, 0.045, 0.90), (-2.85, Y_MAX - 0.036, 1.55), (0.58, 0.016, 0.80)),
        ((X_MAX - 0.015, -2.55, 1.48), (0.045, 0.68, 0.90), (X_MAX - 0.036, -2.55, 1.48), (0.016, 0.58, 0.80)),
        ((X_MIN + 0.015, 3.65, 1.48), (0.045, 0.68, 0.90), (X_MIN + 0.036, 3.65, 1.48), (0.016, 0.58, 0.80)),
    ]
    for fpos, fsize, cpos, csize in posters:
        decor.add_box(fpos, fsize, mats["mahogany"], bevel_width=0.008)
        decor.add_box(cpos, csize, mats["poster"])

    objs.append(decor.build(uv_mode="fit_rect", collection=col))

    return objs


# ---------------------------------------------------------------------------
# QA Gate + Multi-Angle Review Render + GLB Export
# ---------------------------------------------------------------------------

def run_qa_checks(table_objs: list[bpy.types.Object], room_objs: list[bpy.types.Object]):
    """Run qa_check.py (game profile) on table props, chairs, and full pulperia scene."""
    print("=== RUNNING BLENDER ASSET QA ===")
    failures = []

    # 1. Check each chair individually (self-contained islands)
    for ob in table_objs:
        if ob.name.startswith("Chair_"):
            res = qa_check.run(objects=[ob.name], profile="game", eps=0.001, tol=0.002)
            print(f"QA [{ob.name}]: pass={res['pass']} tris={res['objects'][ob.name]['tris']} errors={res['errors']} warnings={res['warnings']}")
            if not res["pass"]:
                failures.append((ob.name, res["errors"]))

    # 2. Check main table (includes rim bottles, glasses, dish)
    res_tbl = qa_check.run(objects=["Pulperia_Table_Main"], profile="game", eps=0.001, tol=0.002)
    print(f"QA [Pulperia_Table_Main]: pass={res_tbl['pass']} tris={res_tbl['objects']['Pulperia_Table_Main']['tris']} errors={res_tbl['errors']} warnings={res_tbl['warnings']}")
    if not res_tbl["pass"]:
        failures.append(("Pulperia_Table_Main", res_tbl["errors"]))

    # 3. Check all room objects together (all grounded to floor/walls/ceiling)
    room_names = [o.name for o in room_objs]
    res_room = qa_check.run(objects=room_names, profile="game", eps=0.002, tol=0.003)
    total_room_tris = sum(m["tris"] for m in res_room["objects"].values())
    print(f"QA [Pulperia_Room_All]: pass={res_room['pass']} total_tris={total_room_tris} errors={res_room['errors']} warnings={res_room['warnings']}")
    if not res_room["pass"]:
        failures.append(("Pulperia_Room_All", res_room["errors"]))

    # 4. Cross-check z-fighting across table + room together
    all_names = [o.name for o in table_objs] + room_names
    res_all = qa_check.run(objects=all_names, profile="game", eps=0.001, tol=0.003)
    print(f"QA [Full_Scene]: pass={res_all['pass']} errors={res_all['errors']} warnings={res_all['warnings']}")
    if not res_all["pass"]:
        failures.append(("Full_Scene", res_all["errors"]))

    if failures:
        raise RuntimeError(f"QA failures: {failures}")

    return {
        "table_tris": sum(len(o.data.polygons) for o in table_objs),
        "room_tris": total_room_tris,
        "full_pass": res_all["pass"],
    }


def export_glb(objs: list[bpy.types.Object], out_path: str):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_animations=False,
    )
    size_bytes = os.path.getsize(out_path)
    print(f"EXPORTED_GLB: {out_path} ({size_bytes / 1024:.1f} KB)")
    return size_bytes


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.view_settings.view_transform = "Khronos PBR Neutral"

    imgs = generate_pbr_textures()
    mats = build_materials(imgs)

    col_table = bpy.data.collections.new("Pulperia_Table")
    col_room = bpy.data.collections.new("Pulperia_Noir")
    scene.collection.children.link(col_table)
    scene.collection.children.link(col_room)

    table_objs = build_pulperia_table(mats, col_table)
    room_objs = build_pulperia_room(mats, col_room)

    qa_summary = run_qa_checks(table_objs, room_objs)

    bpy.ops.file.pack_all()
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print("SAVED_BLEND:", OUT_BLEND, f"({os.path.getsize(OUT_BLEND) / 1024:.1f} KB)")

    tbl_bytes = export_glb(table_objs, OUT_TABLE_GLB)
    room_bytes = export_glb(room_objs, OUT_ROOM_GLB)

    summary = {
        "blend": OUT_BLEND,
        "table_glb": OUT_TABLE_GLB,
        "table_kb": round(tbl_bytes / 1024, 1),
        "room_glb": OUT_ROOM_GLB,
        "room_kb": round(room_bytes / 1024, 1),
        "total_mb": round((tbl_bytes + room_bytes) / (1024 * 1024), 2),
        "qa": qa_summary,
    }
    print("PULPERIA_SUMMARY:", json.dumps(summary))


if __name__ == "__main__":
    main()
