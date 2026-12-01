"""LT-171 — Gran Salón de la Pulpería Modular 3D Environment (Blender 5.2.1 LTS).

Builds `assets-src/blender/pulperia_grand_hall.blend` and exports
`apps/web/public/models/pulperia_grand_hall.glb` (< 4.5 MB, shared PBR atlases).

Coordinate contract (matches `pulperia_noir.glb` and `pulperia_table.glb` 1:1):
  - Blender (X, Y, Z) -> Three.js (X, Z, -Y) with `export_yup=True`.
  - Floor top strictly at Z = -0.66m (Three.js Y = -0.66m).
  - Ceiling rafters at Z = +3.35m (Three.js Y = +3.35m).
  - Hall nave spans X in [-16.0, +16.0] (32m) and Blender Y in [-6.2, +6.2] (12.4m).
  - Zones:
    * Slot 0 Hero Table clearing at origin (0, 0, 0) + space for 15 additional instanced tables
    * Extended 19m Bar Counter (`El Mostrador`) at Blender Y = +4.20m (Three.js Z = -4.20m) + 10 barstools at Y = +3.35m
    * Tournament Chalkboard (`La Pizarra de Tiza`) on West wall (X = -15.62m, Blender Y = +2.20m)
    * Honor Board (`El Cuadro de Honor`) on West wall (X = -15.62m, Blender Y = -1.80m)
    * `La Mesa del Maestro` lectern at (X = -12.0m, Blender Y = -3.40m -> Three.js Z = +3.40m)
    * VIP Alcove (`El Reservado`) at East bay (X = +12.0..+15.8m)
    * Swinging Saloon Doors (`Puerta Vaivén`) on South entrance (X = 0.0, Blender Y = -5.98m)
"""

import json
import math
import os
import sys
import bpy
import numpy as np
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from build_pulperia_noir import (  # noqa: E402
    qa_check,
    generate_pbr_textures,
    build_materials,
    _make_tex_pbr_mat,
    _save_and_pack_image,
    _fbm,
    MeshBuilder,
    export_glb,
)

ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
ARTIFACTS_DIR = r"C:\Users\bauti\.gemini\antigravity\brain\4108ee2f-97b5-4acc-97b3-929b9afcd978"
OUT_BLEND = os.path.join(SCRIPT_DIR, "pulperia_grand_hall.blend")
OUT_GLB = os.path.join(ROOT, "apps", "web", "public", "models", "pulperia_grand_hall.glb")

FLOOR_Z = -0.66
WALL_TOP_Z = 3.35
X_MIN, X_MAX = -16.0, 16.0
Y_MIN, Y_MAX = -6.2, 6.2


def generate_hall_sign_textures():
    """Generate procedural 256x256 chalkboard and honor ledger textures."""
    res = 256
    lin = np.linspace(0.0, 1.0, res, endpoint=False, dtype=np.float32)
    u, v = np.meshgrid(lin, lin)

    # 1. Slate Chalkboard ("Torneos de Pulpería")
    dust = _fbm(u, v, base_freq=5, octaves=3, seed=211)
    board_rgb = np.stack([
        0.045 + 0.030 * dust,
        0.068 + 0.032 * dust,
        0.056 + 0.028 * dust,
    ], axis=-1)
    # Chalk rules & bracket lines
    header_bar = (v > 0.80) & (v < 0.84) & (u > 0.08) & (u < 0.92)
    rows = ((v > 0.16) & (v < 0.74)) & ((np.abs((v * 7.0) % 1.0 - 0.5) < 0.035)) & (u > 0.10) & (u < 0.90)
    bracket_r = ((np.abs(u - 0.66) < 0.008) & (v > 0.22) & (v < 0.70)) | ((np.abs(u - 0.82) < 0.008) & (v > 0.34) & (v < 0.58))
    chalk_mask = header_bar | rows | bracket_r
    board_rgb[chalk_mask] = np.array([0.82, 0.80, 0.72], dtype=np.float32)
    chalk_img = _save_and_pack_image("pulperia_chalkboard_col", board_rgb, is_data=False, fmt="PNG")

    # 2. Honor Roll ("Cuadro de Honor")
    parch = _fbm(u, v, base_freq=6, octaves=3, seed=223)
    honor_rgb = np.stack([
        0.72 + 0.14 * parch,
        0.60 + 0.12 * parch,
        0.42 + 0.10 * parch,
    ], axis=-1)
    border = (
        ((u > 0.05) & (u < 0.95) & ((np.abs(v - 0.05) < 0.015) | (np.abs(v - 0.95) < 0.015)))
        | ((v > 0.05) & (v < 0.95) & ((np.abs(u - 0.05) < 0.015) | (np.abs(u - 0.95) < 0.015)))
    )
    seal = np.hypot(u - 0.5, v - 0.80) < 0.08
    bars = ((v > 0.16) & (v < 0.64)) & ((np.abs((v * 6.0) % 1.0 - 0.5) < 0.06)) & (u > 0.16) & (u < 0.84)
    honor_rgb[border] = np.array([0.16, 0.08, 0.05], dtype=np.float32)
    honor_rgb[seal] = np.array([0.74, 0.52, 0.16], dtype=np.float32)
    honor_rgb[bars] = np.array([0.24, 0.14, 0.09], dtype=np.float32)
    honor_img = _save_and_pack_image("pulperia_honor_col", honor_rgb, is_data=False, fmt="PNG")

    return chalk_img, honor_img


def build_hall_materials():
    imgs = generate_pbr_textures()
    mats = build_materials(imgs)
    chalk_img, honor_img = generate_hall_sign_textures()
    mats["chalkboard"] = _make_tex_pbr_mat(
        "Mat_Chalkboard", chalk_img, None, None, metallic=0.0, roughness_val=0.88
    )
    mats["honor"] = _make_tex_pbr_mat(
        "Mat_HonorBoard", honor_img, None, None, metallic=0.0, roughness_val=0.72
    )
    return mats


def build_hall_shell(mats, col):
    """Build floor, ceiling rafters, perimeter walls, pilasters, and moonlit windows."""
    objs = []
    wall_h = WALL_TOP_Z - FLOOR_Z
    wall_mid_z = (FLOOR_Z + WALL_TOP_Z) * 0.5
    len_x = X_MAX - X_MIN
    len_y = Y_MAX - Y_MIN

    # 1. Plank Floor (top strictly at FLOOR_Z = -0.66m) & VIP woven runner rug (10mm proud, overlap floor 4mm)
    floor_b = MeshBuilder("Hall_Floor", [mats["plank"], mats["curtain"], mats["brass"]])
    floor_b.add_box((0.0, 0.0, FLOOR_Z - 0.04), (len_x + 0.10, len_y + 0.10, 0.08), mats["plank"])
    # Flush crimson/dark woven carpet runner inside El Reservado (East bay X = 12.1..15.7)
    floor_b.add_box((13.9, 0.0, FLOOR_Z + 0.005), (3.55, 5.2, 0.022), mats["curtain"])
    floor_b.add_box((12.11, 0.0, FLOOR_Z + 0.008), (0.04, 5.24, 0.028), mats["brass"])
    objs.append(floor_b.build(uv_mode="box", uv_scale=0.35, collection=col))

    # 2. Walls (distinct Z heights per wall/column tier so ZERO intersecting coplanar top/bottom faces)
    walls_b = MeshBuilder("Hall_Walls", [mats["wall"], mats["plank"], mats["mahogany"]])
    wall_ns_h = wall_h + 0.036
    wall_ew_h = wall_h + 0.024
    # North wall (behind bar) & East/West end walls (staggered corner overlap -> zero coplanar outer faces)
    walls_b.add_box((0.0, Y_MAX + 0.12, wall_mid_z), (len_x + 0.36, 0.24, wall_ns_h), mats["wall"])
    walls_b.add_box((X_MIN - 0.12, 0.0, wall_mid_z), (0.24, len_y + 0.36, wall_ew_h), mats["wall"])
    walls_b.add_box((X_MAX + 0.12, 0.0, wall_mid_z), (0.24, len_y + 0.36, wall_ew_h), mats["wall"])

    # South wall with centered 2.2m doorway gap
    side_span = (len_x * 0.5) - 1.10
    walls_b.add_box((-(1.10 + side_span * 0.5), Y_MIN - 0.12, wall_mid_z), (side_span + 0.18, 0.24, wall_ns_h), mats["wall"])
    walls_b.add_box((+(1.10 + side_span * 0.5), Y_MIN - 0.12, wall_mid_z), (side_span + 0.18, 0.24, wall_ns_h), mats["wall"])
    hdr_h = WALL_TOP_Z - 1.78 + 0.026
    walls_b.add_box((0.0, Y_MIN - 0.12, 1.78 + hdr_h * 0.5), (2.26, 0.252, hdr_h), mats["wall"])

    # Timber wainscot dado embedded 8mm into floor and 8mm into wall faces (unique heights per wall)
    dado_ns_h = 1.036
    dado_ew_h = 1.024
    walls_b.add_box((0.0, Y_MAX - 0.020, FLOOR_Z + dado_ns_h * 0.5 - 0.008), (len_x - 0.04, 0.056, dado_ns_h), mats["plank"])
    walls_b.add_box((X_MIN + 0.020, 0.0, FLOOR_Z + dado_ew_h * 0.5 - 0.006), (0.056, len_y + 0.02, dado_ew_h), mats["plank"])
    walls_b.add_box((X_MAX - 0.020, 0.0, FLOOR_Z + dado_ew_h * 0.5 - 0.006), (0.056, len_y + 0.02, dado_ew_h), mats["plank"])
    walls_b.add_box((-(1.13 + (side_span - 0.06) * 0.5), Y_MIN + 0.020, FLOOR_Z + dado_ns_h * 0.5 - 0.008), (side_span - 0.06, 0.056, dado_ns_h), mats["plank"])
    walls_b.add_box((+(1.13 + (side_span - 0.06) * 0.5), Y_MIN + 0.020, FLOOR_Z + dado_ns_h * 0.5 - 0.008), (side_span - 0.06, 0.056, dado_ns_h), mats["plank"])

    # Heavy structural columns embedded into walls, floor & ceiling (col_h > dado, distinct from wall heights)
    col_h = wall_h + 0.012
    for px in (-12.0, -6.0, 0.0, 6.0, 12.0):
        walls_b.add_box((px, Y_MAX - 0.095, wall_mid_z), (0.24, 0.22, col_h), mats["mahogany"])
        if abs(px) > 1.5:
            walls_b.add_box((px, Y_MIN + 0.095, wall_mid_z), (0.24, 0.22, col_h), mats["mahogany"])
    # VIP Alcove partition wings at X = +12.0 (stepped in Y inside columns & floor/ceiling -> zero coplanar!)
    for py_sign in (-1.0, 1.0):
        walls_b.add_box((12.0, py_sign * 3.95, wall_mid_z), (0.18, 4.44, wall_h + 0.004), mats["plank"])
    walls_b.add_box((12.0, 0.0, 2.55), (0.26, 3.64, 0.34), mats["mahogany"])

    # Ceiling + Heavy Transverse Roof Beams
    walls_b.add_box((0.0, 0.0, WALL_TOP_Z + 0.06), (len_x + 0.24, len_y + 0.24, 0.12), mats["plank"])
    for bx in (-14.0, -10.0, -6.0, -2.0, 2.0, 6.0, 10.0, 14.0):
        walls_b.add_box((bx, 0.0, WALL_TOP_Z - 0.11), (0.26, len_y + 0.06, 0.24), mats["mahogany"])

    objs.append(walls_b.build(uv_mode="box", uv_scale=0.45, collection=col))

    # 3. Moonlit Window Bays along South wall (distinct bounds so zero coplanar faces)
    win_b = MeshBuilder("Hall_Windows", [mats["mahogany"], mats["glass_moon"]])
    win_xs = (-10.0, -4.5, 4.5, 10.0)
    for wx in win_xs:
        win_b.add_box((wx, Y_MIN + 0.025, 1.48), (1.76, 0.09, 1.46), mats["mahogany"])
        win_b.add_box((wx, Y_MIN + 0.032, 1.48), (1.64, 0.016, 1.34), mats["glass_moon"])
        win_b.add_box((wx, Y_MIN + 0.032, 1.48), (0.048, 0.048, 1.38), mats["mahogany"])
        win_b.add_box((wx, Y_MIN + 0.032, 1.48), (1.68, 0.060, 0.048), mats["mahogany"])
    objs.append(win_b.build(uv_mode="box", uv_scale=1.0, collection=col))

    return objs


def build_extended_bar_and_stools(mats, col):
    """Build 19m El Mostrador main bar counter, back shelving, bottles & 10 barstools."""
    objs = []
    bar_y = 4.20  # Three.js Z = -4.20m
    bar_len = 18.8

    bar_b = MeshBuilder("Hall_BarCounter", [mats["mahogany"], mats["plank"], mats["brass"], mats["leather"]])
    # Main counter body & front panels (embedded 8mm into floor, top embeds 16mm under counter overhang)
    bar_h = 1.06
    bar_b.add_box((0.0, bar_y, FLOOR_Z + bar_h * 0.5 - 0.004), (bar_len, 0.62, bar_h + 0.008), mats["plank"])
    # Counter top overhang embedded cleanly 18mm into body -> zero floating & zero coplanar face!
    bar_b.add_box((0.0, bar_y - 0.04, FLOOR_Z + bar_h + 0.016), (bar_len + 0.24, 0.78, 0.068), mats["mahogany"], bevel_width=0.010)
    # Decorative vertical pilasters embedded 10mm into counter front
    for px in np.linspace(-9.0, 9.0, 10):
        bar_b.add_box((float(px), bar_y - 0.305, FLOOR_Z + bar_h * 0.5 - 0.004), (0.14, 0.05, bar_h - 0.02), mats["mahogany"])
    # Brass footrail along customer side (Blender Y = +3.76m)
    rail_y = bar_y - 0.44
    bar_b.add_cylinder((-9.2, rail_y, FLOOR_Z + 0.16), (9.2, rail_y, FLOOR_Z + 0.16), 0.022, 0.022, mats["brass"], segs=12)
    for bx in (-9.0, -6.0, -3.0, 0.0, 3.0, 6.0, 9.0):
        bar_b.add_cylinder((bx, rail_y, FLOOR_Z - 0.005), (bx, rail_y, FLOOR_Z + 0.165), 0.018, 0.018, mats["brass"], segs=10)
        bar_b.add_cylinder((bx, rail_y, FLOOR_Z + 0.16), (bx, bar_y - 0.29, FLOOR_Z + 0.16), 0.016, 0.016, mats["brass"], segs=10)

    # Back-bar shelving against North wall (shelves & uprights cleanly staggered so zero coplanar overlaps)
    back_y = 5.65
    bar_b.add_box((0.0, back_y, FLOOR_Z + 0.48), (18.4, 0.48, 0.98), mats["plank"])
    bar_b.add_box((0.0, back_y - 0.02, FLOOR_Z + 0.96), (18.5, 0.56, 0.05), mats["mahogany"])
    for sz in (1.02, 1.48, 1.94):
        bar_b.add_box((0.0, back_y + 0.05, sz), (17.8, 0.34, 0.04), mats["mahogany"])
    for px in (-8.8, -4.4, 0.0, 4.4, 8.8):
        bar_b.add_box((px, back_y + 0.05, 1.56), (0.16, 0.40, 2.28), mats["mahogany"])

    # 10 Sturdy Barstools (legs embed 5mm in floor & 15mm in wooden seat; brass ring intersects all 4 legs)
    stool_xs = [-8.1, -6.3, -4.5, -2.7, -0.9, 0.9, 2.7, 4.5, 6.3, 8.1]
    stool_y = 3.35
    seat_z = -0.02
    for sx in stool_xs:
        for lx_s in (-1.0, 1.0):
            for ly_s in (-1.0, 1.0):
                bar_b.add_cylinder(
                    (sx + lx_s * 0.17, stool_y + ly_s * 0.17, FLOOR_Z - 0.005),
                    (sx + lx_s * 0.12, stool_y + ly_s * 0.12, seat_z - 0.020),
                    0.020, 0.018, mats["mahogany"], segs=8, smooth=True
                )
        # At 38% leg height, leg radial distance = 0.151*sqrt(2) = 0.213m -> ring spans 0.192..0.222m
        bar_b.add_ring_band(0.192, 0.222, FLOOR_Z + 0.22, FLOOR_Z + 0.25, mats["brass"], center=(sx, stool_y, 0.0), segs=18)
        bar_b.add_cylinder((sx, stool_y, seat_z - 0.05), (sx, stool_y, seat_z - 0.010), 0.185, 0.185, mats["mahogany"], segs=18)
        bar_b.add_cylinder((sx, stool_y, seat_z - 0.020), (sx, stool_y, seat_z + 0.03), 0.172, 0.162, mats["leather"], segs=18)

    objs.append(bar_b.build(uv_mode="box", uv_scale=0.6, collection=col))

    # Stylized low-poly bar bottles seated firmly 5mm into shelves
    bot_b = MeshBuilder("Hall_BarBottles", [mats["glass_green"], mats["glass_amber"], mats["glass_clear"]])
    b_mats = [mats["glass_green"], mats["glass_amber"], mats["glass_clear"]]
    idx = 0
    for sz in (1.035, 1.495, 1.955):
        for bx in np.linspace(-8.2, 8.2, 24):
            if abs(bx % 4.4) < 0.25:
                continue
            mat_i = b_mats[idx % 3]
            idx += 1
            jitter_y = back_y + 0.04 + ((idx % 3) - 1) * 0.04
            bot_b.add_cylinder((float(bx), jitter_y, sz), (float(bx), jitter_y, sz + 0.20), 0.038, 0.036, mat_i, segs=10)
            bot_b.add_cylinder((float(bx), jitter_y, sz + 0.196), (float(bx), jitter_y, sz + 0.29), 0.036, 0.014, mat_i, segs=10)
    objs.append(bot_b.build(uv_mode="box", uv_scale=1.0, collection=col))

    return objs


def build_stations_and_saloon_doors(mats, col):
    """Build Chalkboard, Honor Board, Maestro Lectern, VIP Velvet Curtains & Stanchions, and Swinging Saloon Doors."""
    objs = []
    st_b = MeshBuilder(
        "Hall_StationsAndDoors",
        [mats["mahogany"], mats["plank"], mats["brass"], mats["iron"], mats["curtain"], mats["chalkboard"], mats["honor"], mats["poster"]],
    )

    # 1. Tournament Chalkboard (`La Pizarra de Tiza`) embedded 12mm into West wall X_MIN=-16.0
    cb_y = 2.20
    st_b.add_box((-15.975, cb_y, 1.25), (0.075, 2.35, 1.50), mats["mahogany"], bevel_width=0.008)
    st_b.add_box((-15.932, cb_y, 1.25), (0.028, 2.12, 1.30), mats["chalkboard"])
    st_b.add_box((-15.915, cb_y, 0.52), (0.12, 2.22, 0.05), mats["mahogany"])

    # 2. Honor Board (`El Cuadro de Honor`) embedded 12mm into West wall X_MIN=-16.0
    hb_y = -1.80
    st_b.add_box((-15.975, hb_y, 1.28), (0.075, 1.80, 1.38), mats["mahogany"], bevel_width=0.008)
    st_b.add_box((-15.932, hb_y, 1.28), (0.028, 1.56, 1.16), mats["honor"])
    st_b.add_box((-15.930, hb_y, 1.98), (0.06, 0.65, 0.12), mats["brass"])

    # 3. Mesa del Maestro Lectern (`X = -12.0m, Blender Y = -3.40m -> Three.js Z = +3.40m`)
    lec_x, lec_y = -12.0, -3.40
    st_b.add_box((lec_x, lec_y, FLOOR_Z + 0.036), (0.64, 0.54, 0.08), mats["mahogany"])
    st_b.add_cylinder((lec_x, lec_y, FLOOR_Z + 0.06), (lec_x, lec_y, 0.28), 0.055, 0.042, mats["mahogany"], segs=12)
    st_b.add_box((lec_x, lec_y, 0.28), (0.68, 0.52, 0.05), mats["mahogany"], rot_euler=(0.0, math.radians(-18), 0.0))
    st_b.add_box((lec_x + 0.012, lec_y, 0.31), (0.48, 0.36, 0.025), mats["poster"], rot_euler=(0.0, math.radians(-18), 0.0))

    # 4. VIP Alcove Parted Crimson Curtains & Brass Stanchions at X = +11.82m (overlap arch & floor)
    for side in (-1.0, 1.0):
        st_b.add_box((11.90, side * 1.44, 0.90), (0.16, 0.62, 3.12), mats["curtain"], bevel_width=0.012)
        st_b.add_cylinder((11.55, side * 1.65, FLOOR_Z - 0.005), (11.55, side * 1.65, FLOOR_Z + 0.045), 0.14, 0.13, mats["brass"], segs=16)
        st_b.add_cylinder((11.55, side * 1.65, FLOOR_Z + 0.035), (11.55, side * 1.65, 0.23), 0.026, 0.026, mats["brass"], segs=12)
        st_b.add_cylinder((11.55, side * 1.65, 0.21), (11.55, side * 1.65, 0.29), 0.045, 0.020, mats["brass"], segs=12)

    # 5. Swinging Saloon Doors (`Puerta Vaivén`) with deep wrought-iron hinges bridging jamb -> door leaves
    door_y = Y_MIN + 0.16
    for sx in (-1.0, 1.0):
        st_b.add_box((sx * 1.06, door_y, 0.56), (0.14, 0.18, 2.48), mats["mahogany"])
        ang = sx * math.radians(10.0)
        cx = sx * 0.54
        cy = door_y + 0.08
        st_b.add_box((cx, cy, 0.42), (0.94, 0.045, 1.38), mats["plank"], rot_euler=(0.0, 0.0, ang), bevel_width=0.006)
        st_b.add_box((sx * 0.94, door_y + 0.07, 0.85), (0.20, 0.24, 0.10), mats["iron"])
        st_b.add_box((sx * 0.94, door_y + 0.07, 0.05), (0.20, 0.24, 0.10), mats["iron"])
    st_b.add_box((0.0, door_y, 1.82), (2.28, 0.19, 0.14), mats["mahogany"])

    objs.append(st_b.build(uv_mode="fit_rect", collection=col))
    return objs


def build_lanterns_and_barrels(mats, col):
    """Build hanging warm kerosene lanterns, corner wine barrels, and wall posters."""
    objs = []
    prop_b = MeshBuilder("Hall_LanternsAndBarrels", [mats["iron"], mats["brass"], mats["lantern_glow"], mats["mahogany"], mats["plank"], mats["poster"]])

    # Hanging lanterns along center aisle, bar, and VIP alcove
    lantern_coords = [
        (0.0, 0.0), (-7.0, 0.0), (7.0, 0.0), (13.8, 0.0),
        (-6.0, 4.10), (0.0, 4.10), (6.0, 4.10),
    ]
    for lx, ly in lantern_coords:
        prop_b.add_cylinder((lx, ly, 2.38), (lx, ly, WALL_TOP_Z + 0.02), 0.012, 0.012, mats["iron"], segs=8)
        prop_b.add_cylinder((lx, ly, 2.15), (lx, ly, 2.40), 0.24, 0.07, mats["iron"], segs=16)
        prop_b.add_cylinder((lx, ly, 2.01), (lx, ly, 2.17), 0.09, 0.11, mats["lantern_glow"], segs=14)
        prop_b.add_cylinder((lx, ly, 1.98), (lx, ly, 2.02), 0.11, 0.10, mats["brass"], segs=14)

    # Oak casks / barrels in West & South corners grounded on FLOOR_Z (iron hoops hug r=0.315 barrel staves)
    barrel_coords = [
        (-14.9, 5.25), (-13.9, 5.35),
        (-14.9, -5.25), (-13.9, -5.35),
        (14.9, 5.25), (14.9, -5.25),
    ]
    for bx, by in barrel_coords:
        profile = [
            (0.0, FLOOR_Z - 0.005), (0.28, FLOOR_Z - 0.005), (0.35, FLOOR_Z + 0.44),
            (0.28, FLOOR_Z + 0.88), (0.0, FLOOR_Z + 0.88),
        ]
        prop_b.add_lathe(profile, center=(bx, by, 0.0), mat=mats["plank"], segs=16)
        prop_b.add_ring_band(0.305, 0.335, FLOOR_Z + 0.18, FLOOR_Z + 0.23, mats["iron"], center=(bx, by, 0.0), segs=16)
        prop_b.add_ring_band(0.305, 0.335, FLOOR_Z + 0.65, FLOOR_Z + 0.70, mats["iron"], center=(bx, by, 0.0), segs=16)

    # Framed Ace of Swords posters embedded into North wall
    for px in (-12.5, -3.5, 3.5, 10.5):
        prop_b.add_box((px, Y_MAX - 0.015, 1.55), (0.72, 0.05, 0.94), mats["mahogany"])
        prop_b.add_box((px, Y_MAX - 0.036, 1.55), (0.60, 0.025, 0.82), mats["poster"])

    objs.append(prop_b.build(uv_mode="fit_rect", collection=col))
    return objs


def render_hall_lookdev(objs):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.view_settings.view_transform = "Khronos PBR Neutral"

    lights_col = bpy.data.collections.new("LookdevLights")
    scene.collection.children.link(lights_col)
    for lname, loc, energy in [
        ("HallKey", (0.0, 0.0, 2.2), 2600.0),
        ("HallBar", (0.0, 3.6, 2.0), 1800.0),
        ("HallWest", (-11.0, 0.0, 2.0), 1800.0),
        ("HallEast", (12.0, 0.0, 2.0), 1800.0),
    ]:
        ld = bpy.data.lights.new(lname, type="POINT")
        ld.energy = energy
        ld.color = (1.0, 0.84, 0.62)
        lo = bpy.data.objects.new(lname, ld)
        lo.location = loc
        lights_col.objects.link(lo)

    cam_data = bpy.data.cameras.new("HallCam")
    cam_data.lens = 24
    cam = bpy.data.objects.new("HallCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512

    shots = [
        ("wide_nave", (-12.5, -3.8, 1.5), (4.0, 1.2, 0.2)),
        ("bar_mostrador", (-6.0, 0.5, 1.2), (1.0, 4.5, 0.4)),
        ("vip_reservado", (7.5, -1.2, 1.1), (13.6, 0.0, 0.3)),
        ("west_stations_doors", (-8.5, 1.0, 1.2), (-15.5, -0.4, 0.9)),
    ]
    tiles = []
    for tag, eye, target in shots:
        cam.location = Vector(eye)
        cam.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.view_layer.update()
        tp = os.path.join(ARTIFACTS_DIR, f"_tmp_hall_{tag}.png")
        scene.render.filepath = tp
        bpy.ops.render.render(write_still=True)
        tiles.append(tp)

    canvas = np.zeros((1024, 1024, 4), dtype=np.float32)
    for idx, p in enumerate(tiles):
        img = bpy.data.images.load(p, check_existing=False)
        buf = np.empty(512 * 512 * 4, dtype=np.float32)
        img.pixels.foreach_get(buf)
        arr = buf.reshape(512, 512, 4)
        r = idx // 2
        c = idx % 2
        y0 = (1 - r) * 512
        x0 = c * 512
        canvas[y0:y0 + 512, x0:x0 + 512, :] = arr
        bpy.data.images.remove(img)
        if os.path.exists(p):
            os.remove(p)

    out_sheet = os.path.join(ARTIFACTS_DIR, "pulperia_grand_hall_lookdev.png")
    grid = bpy.data.images.new("HallGrid", width=1024, height=1024, alpha=True)
    grid.pixels.foreach_set(canvas.ravel())
    grid.filepath_raw = out_sheet
    grid.file_format = "PNG"
    grid.save()
    bpy.data.images.remove(grid)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.cameras.remove(cam_data)
    bpy.data.collections.remove(lights_col)
    return out_sheet


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.view_settings.view_transform = "Khronos PBR Neutral"

    mats = build_hall_materials()
    col = bpy.data.collections.new("Pulperia_Grand_Hall")
    scene.collection.children.link(col)

    objs = []
    objs.extend(build_hall_shell(mats, col))
    objs.extend(build_extended_bar_and_stools(mats, col))
    objs.extend(build_stations_and_saloon_doors(mats, col))
    objs.extend(build_lanterns_and_barrels(mats, col))

    names = [o.name for o in objs]
    qa_res = qa_check.run(objects=names, profile="game", eps=0.001, tol=0.003)
    if not qa_res["pass"]:
        raise RuntimeError(f"Grand Hall QA failed: {qa_res['errors']}")

    bpy.ops.file.pack_all()
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    glb_bytes = export_glb(objs, OUT_GLB)
    sheet_path = render_hall_lookdev(objs)

    summary = {
        "ok": True,
        "objects": names,
        "total_tris": sum(v.get("tris", 0) for v in qa_res["objects"].values()),
        "qa_pass": qa_res["pass"],
        "qa_errors": qa_res["errors"],
        "qa_warnings": qa_res.get("warnings", []),
        "blend": OUT_BLEND,
        "glb": OUT_GLB,
        "glb_mb": round(glb_bytes / (1024 * 1024), 2),
        "lookdev_sheet": sheet_path,
    }
    print("@@JSON@@" + json.dumps(summary))


if __name__ == "__main__":
    main()
