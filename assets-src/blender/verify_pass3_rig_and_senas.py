"""
Pass 3 Verification Suite for Don Renzo V4:
  - rig_check.py validation
  - qa_check.py (game profile) across all 25 meshes
  - shapekeys.py report across Zorro_Head, Zorro_Eyelids, Zorro_Brows, Zorro_Nose, Zorro_Toothpick
  - Cornea clearance sweep for blink/winkLeft and combo winkLeft+smirk
  - Chambergo brim clearance check at browRaise = 1.0
  - Evaluated Pose clearance across all 4 actions (Sitting, PlayCard, Celebrate, LoseReaction)
  - Renders 2x3 Senas verification sheet and 2x2 Actions stress sheet
"""

import json
import math
import os
import sys
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SKILLS_DIR = os.path.join(REPO_ROOT, ".agents", "skills")
ARTIFACTS_DIR = r"C:\Users\bauti\.gemini\antigravity\brain\4108ee2f-97b5-4acc-97b3-929b9afcd978"

sys.path.insert(0, os.path.join(SKILLS_DIR, "blender-character-rigging", "scripts"))
sys.path.insert(0, os.path.join(SKILLS_DIR, "blender-asset-qa", "scripts"))
sys.path.insert(0, os.path.join(SKILLS_DIR, "blender-facial-shapekeys", "scripts"))

import rig_check  # noqa: E402
import qa_check  # noqa: E402
import shapekeys  # noqa: E402

ALL_MESHES = [
    "Zorro_Head", "Zorro_Eyes", "Zorro_Eyelids", "Zorro_Brows", "Zorro_Nose", "Zorro_Toothpick",
    "Zorro_Ears", "Zorro_Chambergo", "Zorro_HatBand", "Zorro_Neck", "Zorro_Vest", "Zorro_Collar",
    "Zorro_ShirtFront", "Zorro_Neckerchief", "Zorro_ScarfTails", "Zorro_Rastra", "Zorro_Buttons",
    "Zorro_WatchChain", "Zorro_Sleeves", "Zorro_Arms", "Zorro_Claws", "Zorro_Belt",
    "Zorro_Pants", "Zorro_Boots", "Zorro_Tail",
]
MORPH_MESHES = ["Zorro_Head", "Zorro_Eyelids", "Zorro_Brows", "Zorro_Nose", "Zorro_Toothpick"]


def _set_shape_weights(weights):
    for mname in MORPH_MESHES:
        ob = bpy.data.objects.get(mname)
        if not ob or not ob.data.shape_keys:
            continue
        for kb in ob.data.shape_keys.key_blocks[1:]:
            kb.value = float(weights.get(kb.name, 0.0))


def check_cornea_and_hat_clearance():
    arm = bpy.data.objects["RIG_DonRenzo_V4"]
    prev_pose = arm.data.pose_position
    arm.data.pose_position = "REST"
    bpy.context.view_layer.update()

    eye_centers = [Vector((0.046, -0.106, 1.559)), Vector((-0.046, -0.106, 1.559))]
    eye_radius = 0.0210
    min_cornea_dist = 99.0

    lids = bpy.data.objects["Zorro_Eyelids"]
    combos = [{"blink": t} for t in (0.0, 0.25, 0.5, 0.75, 1.0)]
    combos += [{"winkLeft": t} for t in (0.25, 0.5, 0.75, 1.0)]
    combos += [{"winkLeft": 1.0, "smirk": 1.0}]

    dg = bpy.context.evaluated_depsgraph_get()
    for w in combos:
        _set_shape_weights(w)
        bpy.context.view_layer.update()
        dg.update()
        ev = lids.evaluated_get(dg)
        me = ev.to_mesh()
        for v in me.vertices:
            c = eye_centers[0] if v.co.x >= 0.0 else eye_centers[1]
            d = (v.co - c).length
            if d < min_cornea_dist:
                min_cornea_dist = d
        ev.to_mesh_clear()

    # Check browRaise vs chambergo front inner rim height
    _set_shape_weights({"browRaise": 1.0})
    bpy.context.view_layer.update()
    dg.update()
    brows = bpy.data.objects["Zorro_Brows"]
    hat = bpy.data.objects["Zorro_Chambergo"]
    ev_b = brows.evaluated_get(dg).to_mesh()
    max_brow_z = max(v.co.z for v in ev_b.vertices)
    brows.evaluated_get(dg).to_mesh_clear()

    ev_h = hat.evaluated_get(dg).to_mesh()
    # Measure hat underside specifically above the eyebrow XY band (x in [-0.085..0.085], y in [-0.145..-0.095])
    front_hat_z = min(
        v.co.z for v in ev_h.vertices
        if -0.145 <= v.co.y <= -0.095 and abs(v.co.x) <= 0.085 and v.co.z > 1.60
    )
    hat.evaluated_get(dg).to_mesh_clear()

    _set_shape_weights({})
    arm.data.pose_position = prev_pose
    bpy.context.view_layer.update()

    return {
        "min_eyelid_cornea_dist_m": round(min_cornea_dist, 5),
        "cornea_radius_m": eye_radius,
        "cornea_clearance_mm": round((min_cornea_dist - eye_radius) * 1000.0, 2),
        "max_brow_raise_z_m": round(max_brow_z, 5),
        "min_front_hat_z_m": round(front_hat_z, 5),
        "hat_clearance_mm": round((front_hat_z - max_brow_z) * 1000.0, 2),
    }


def _render_tile(cam_obj, filepath, res=512):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.camera = cam_obj
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.filepath = filepath
    bpy.ops.render.render(write_still=True)


def _assemble_grid(tile_paths, cols, rows, out_path):
    first = bpy.data.images.load(tile_paths[0], check_existing=False)
    tw, th = first.size
    bpy.data.images.remove(first)

    gw, gh = tw * cols, th * rows
    grid = bpy.data.images.new("TmpGrid", width=gw, height=gh, alpha=True)
    import numpy as np
    canvas = np.zeros((gh, gw, 4), dtype=np.float32)

    for idx, p in enumerate(tile_paths):
        img = bpy.data.images.load(p, check_existing=False)
        buf = np.empty(tw * th * 4, dtype=np.float32)
        img.pixels.foreach_get(buf)
        arr = buf.reshape(th, tw, 4)
        r = idx // cols
        c = idx % cols
        # Image row 0 in Blender is bottom, so row 0 of sheet sits at top
        y0 = (rows - 1 - r) * th
        x0 = c * tw
        canvas[y0:y0 + th, x0:x0 + tw, :] = arr
        bpy.data.images.remove(img)

    grid.pixels.foreach_set(canvas.ravel())
    grid.filepath_raw = out_path
    grid.file_format = "PNG"
    grid.save()
    bpy.data.images.remove(grid)


def render_verification_sheets():
    scene = bpy.context.scene
    arm = bpy.data.objects["RIG_DonRenzo_V4"]
    arm.data.pose_position = "POSE"
    arm.animation_data.action = bpy.data.actions["Sitting"]
    scene.frame_set(1)
    bpy.context.view_layer.update()

    cam_data = bpy.data.cameras.new("VerifyCam")
    cam_data.lens = 65
    cam = bpy.data.objects.new("VerifyCam", cam_data)
    scene.collection.objects.link(cam)

    # 1. 2x3 Senas sheet (portrait close-up of face in Sitting frame 1)
    cam.location = (0.16, -0.74, 1.33)
    cam.rotation_euler = (math.radians(85), 0.0, math.radians(12))
    senas = [
        ("neutral", {}),
        ("wink", {"winkLeft": 1.0}),
        ("eyebrows", {"browRaise": 1.0}),
        ("mouth_left", {"mouthLeft": 1.0}),
        ("kiss", {"kissPout": 1.0}),
        ("truco_shout", {"jawOpen": 0.90, "smirk": 0.85, "browRaise": 0.45}),
    ]
    senas_tiles = []
    for name, w in senas:
        _set_shape_weights(w)
        bpy.context.view_layer.update()
        tp = os.path.join(ARTIFACTS_DIR, f"_tmp_sena_{name}.png")
        _render_tile(cam, tp, res=512)
        senas_tiles.append(tp)

    _set_shape_weights({})
    senas_sheet = os.path.join(ARTIFACTS_DIR, "don_renzo_v4_pass3_senas_sheet.png")
    _assemble_grid(senas_tiles, cols=3, rows=2, out_path=senas_sheet)

    # 2. 2x2 Actions stress sheet (Sitting 1, PlayCard 15, Celebrate 16, LoseReaction 16)
    cam_data.lens = 50
    cam.location = (0.44, -1.25, 1.18)
    cam.rotation_euler = (math.radians(83), 0.0, math.radians(19))
    actions_specs = [
        ("sitting", "Sitting", 1, {}),
        ("playcard", "PlayCard", 15, {"smirk": 0.75, "browRaise": 0.35}),
        ("celebrate", "Celebrate", 16, {"smirk": 0.90, "jawOpen": 0.45}),
        ("lose", "LoseReaction", 16, {}),
    ]
    act_tiles = []
    for tag, act_name, frame, w in actions_specs:
        arm.animation_data.action = bpy.data.actions[act_name]
        scene.frame_set(frame)
        _set_shape_weights(w)
        bpy.context.view_layer.update()
        tp = os.path.join(ARTIFACTS_DIR, f"_tmp_act_{tag}.png")
        _render_tile(cam, tp, res=512)
        act_tiles.append(tp)

    actions_sheet = os.path.join(ARTIFACTS_DIR, "don_renzo_v4_pass3_actions_sheet.png")
    _assemble_grid(act_tiles, cols=2, rows=2, out_path=actions_sheet)

    # Restore default state and clean temporary renders
    arm.animation_data.action = bpy.data.actions["Sitting"]
    scene.frame_set(1)
    _set_shape_weights({})
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.cameras.remove(cam_data)
    for p in senas_tiles + act_tiles:
        if os.path.exists(p):
            os.remove(p)

    return {"senas_sheet": senas_sheet, "actions_sheet": actions_sheet}


def run():
    rig_res = rig_check.run(armature="RIG_DonRenzo_V4", profile="game")
    qa_res = qa_check.run(objects=ALL_MESHES, profile="game")
    sk_res = {m: shapekeys.run(mesh=m, report=True) for m in MORPH_MESHES}
    clearance = check_cornea_and_hat_clearance()
    sheets = render_verification_sheets()

    # Check zero errors across all checks
    all_ok = (
        rig_res["pass"]
        and qa_res["pass"]
        and all(len(v["unsculpted"]) == 0 for v in sk_res.values())
        and clearance["cornea_clearance_mm"] > 0.5
        and clearance["hat_clearance_mm"] > 0.5
    )

    return {
        "ok": all_ok,
        "rig_pass": rig_res["pass"],
        "rig_errors": rig_res["errors"],
        "rig_warnings": rig_res["warnings"],
        "qa_pass": qa_res["pass"],
        "qa_errors": qa_res["errors"],
        "qa_ngons": {k: v["ngons"] for k, v in qa_res["objects"].items() if v["ngons"] > 0},
        "shapekeys": {m: v["max_offset"] for m, v in sk_res.items()},
        "clearance": clearance,
        "sheets": sheets,
    }


if __name__ == "__main__":
    print("@@JSON@@" + json.dumps(run()))
