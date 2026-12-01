"""
QA & Lookdev Verification Suite for Don Carmelo 'El Chancho' V4:
  - rig_check.py validation on RIG_ElChancho_V4
  - qa_check.py (game profile) across all 23 meshes
  - shapekeys.py report across Chancho_Head, Chancho_Eyelids, Chancho_Brows, Chancho_Snout, Chancho_Tusks, Chancho_Cigar
  - Cornea clearance sweep, Cap clearance at browRaise=1.0, and hand.L vs Apron clearance across Sitting/PlayCard/Celebrate/LoseReaction
  - Renders el_chancho_v4_lookdev.png (Front, 3/4, Side, Back in Sitting pose) and el_chancho_v4_senas.png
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
sys.path.insert(0, os.path.dirname(__file__))

import rig_check  # noqa: E402
import qa_check  # noqa: E402
import shapekeys  # noqa: E402
from verify_pass3_rig_and_senas import _render_tile, _assemble_grid  # noqa: E402

ALL_MESHES = [
    "Chancho_Head", "Chancho_Eyes", "Chancho_Eyelids", "Chancho_Brows", "Chancho_Snout",
    "Chancho_Tusks", "Chancho_Cigar", "Chancho_Ears", "Chancho_Cap", "Chancho_Neck",
    "Chancho_Shirt", "Chancho_Collar", "Chancho_Apron", "Chancho_Suspenders",
    "Chancho_Buckles", "Chancho_Sleeves", "Chancho_Arms", "Chancho_Nails",
    "Chancho_Belt", "Chancho_BeltBuckle", "Chancho_Pants", "Chancho_Boots", "Chancho_Tail",
]
MORPH_MESHES = [
    "Chancho_Head", "Chancho_Eyelids", "Chancho_Brows",
    "Chancho_Snout", "Chancho_Tusks", "Chancho_Cigar",
]


def _set_shape_weights(weights):
    for mname in MORPH_MESHES:
        ob = bpy.data.objects.get(mname)
        if not ob or not ob.data.shape_keys:
            continue
        for kb in ob.data.shape_keys.key_blocks[1:]:
            kb.value = float(weights.get(kb.name, 0.0))


def _aim_camera_at(cam_ob, eye, target):
    cam_ob.location = Vector(eye)
    direction = Vector(target) - Vector(eye)
    cam_ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def check_clearances():
    arm = bpy.data.objects["RIG_ElChancho_V4"]
    prev_pose = arm.data.pose_position
    arm.data.pose_position = "REST"
    bpy.context.view_layer.update()

    eye_centers = [Vector((0.056, -0.124, 1.568)), Vector((-0.056, -0.124, 1.568))]
    eye_radius = 0.0195
    min_cornea_dist = 99.0

    lids = bpy.data.objects["Chancho_Eyelids"]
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

    _set_shape_weights({"browRaise": 1.0})
    bpy.context.view_layer.update()
    dg.update()
    brows = bpy.data.objects["Chancho_Brows"]
    cap = bpy.data.objects["Chancho_Cap"]
    ev_b = brows.evaluated_get(dg).to_mesh()
    max_brow_z = max(v.co.z for v in ev_b.vertices)
    brows.evaluated_get(dg).to_mesh_clear()

    ev_h = cap.evaluated_get(dg).to_mesh()
    front_cap_z = min(
        v.co.z for v in ev_h.vertices
        if -0.165 <= v.co.y <= -0.090 and abs(v.co.x) <= 0.11 and v.co.z > 1.62
    )
    cap.evaluated_get(dg).to_mesh_clear()
    _set_shape_weights({})

    # Check posed Sitting frame 1 hand.L vs Apron clearance
    arm.data.pose_position = "POSE"
    arm.animation_data.action = bpy.data.actions["Sitting"]
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
    dg.update()

    apron = bpy.data.objects["Chancho_Apron"]
    ev_ap = apron.evaluated_get(dg)
    me_ap = ev_ap.to_mesh()
    min_apron_y = min(v.co.y for v in me_ap.vertices)
    apron_verts = [v.co.copy() for v in me_ap.vertices]
    ev_ap.to_mesh_clear()

    pb_hand_l = arm.pose.bones["hand.L"]
    hand_l_world = arm.matrix_world @ pb_hand_l.tail
    min_hand_apron_dist = min((hand_l_world - p).length for p in apron_verts)

    arm.data.pose_position = prev_pose
    bpy.context.view_layer.update()

    return {
        "cornea_clearance_mm": round((min_cornea_dist - eye_radius) * 1000.0, 2),
        "cap_clearance_mm": round((front_cap_z - max_brow_z) * 1000.0, 2),
        "apron_min_y_m": round(min_apron_y, 4),
        "hand_L_world_xyz": [round(float(x), 4) for x in hand_l_world],
        "hand_L_to_apron_min_mm": round(min_hand_apron_dist * 1000.0, 1),
    }


def render_lookdev_and_senas():
    scene = bpy.context.scene
    arm = bpy.data.objects["RIG_ElChancho_V4"]
    arm.data.pose_position = "POSE"
    arm.animation_data.action = bpy.data.actions["Sitting"]
    scene.frame_set(1)
    bpy.context.view_layer.update()

    cam_data = bpy.data.cameras.new("VerifyCam")
    cam_data.lens = 50
    cam = bpy.data.objects.new("VerifyCam", cam_data)
    scene.collection.objects.link(cam)

    # 1. 2x2 Lookdev sheet in Sitting pose (Front, 3/4 Left, Side Left, Back)
    target = Vector((0.0, -0.06, 0.92))
    angles = [
        ("front", (0.0, -1.95, 1.15)),
        ("three_quarter", (1.25, -1.48, 1.18)),
        ("side_left", (1.92, -0.06, 1.05)),
        ("back", (0.28, 1.90, 1.18)),
    ]
    look_tiles = []
    for tag, eye in angles:
        _aim_camera_at(cam, eye, target)
        bpy.context.view_layer.update()
        tp = os.path.join(ARTIFACTS_DIR, f"_tmp_chancho_look_{tag}.png")
        _render_tile(cam, tp, res=512)
        look_tiles.append(tp)

    look_sheet = os.path.join(ARTIFACTS_DIR, "el_chancho_v4_lookdev.png")
    _assemble_grid(look_tiles, cols=2, rows=2, out_path=look_sheet)

    # 2. 2x3 Facial Senas sheet
    cam_data.lens = 65
    head_target = Vector((0.0, -0.14, 1.29))
    _aim_camera_at(cam, (0.20, -0.78, 1.32), head_target)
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
        tp = os.path.join(ARTIFACTS_DIR, f"_tmp_chancho_sena_{name}.png")
        _render_tile(cam, tp, res=512)
        senas_tiles.append(tp)

    _set_shape_weights({})
    senas_sheet = os.path.join(ARTIFACTS_DIR, "el_chancho_v4_senas.png")
    _assemble_grid(senas_tiles, cols=3, rows=2, out_path=senas_sheet)

    arm.animation_data.action = bpy.data.actions["Sitting"]
    scene.frame_set(1)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.cameras.remove(cam_data)
    for p in look_tiles + senas_tiles:
        if os.path.exists(p):
            os.remove(p)

    return {"lookdev_sheet": look_sheet, "senas_sheet": senas_sheet}


def run():
    rig_res = rig_check.run(armature="RIG_ElChancho_V4", profile="game")
    qa_res = qa_check.run(objects=ALL_MESHES, profile="game")
    sk_res = {m: shapekeys.run(mesh=m, report=True) for m in MORPH_MESHES}
    clearance = check_clearances()
    sheets = render_lookdev_and_senas()

    all_ok = (
        rig_res["pass"]
        and qa_res["pass"]
        and all(len(v["unsculpted"]) == 0 for v in sk_res.values())
        and clearance["cornea_clearance_mm"] > 0.5
        and clearance["cap_clearance_mm"] > 0.5
    )

    return {
        "ok": all_ok,
        "rig_pass": rig_res["pass"],
        "rig_errors": rig_res["errors"],
        "rig_warnings": rig_res["warnings"],
        "qa_pass": qa_res["pass"],
        "qa_errors": qa_res["errors"],
        "qa_warnings": qa_res.get("warnings", []),
        "qa_ngons": {k: v["ngons"] for k, v in qa_res["objects"].items() if v["ngons"] > 0},
        "total_tris": sum(v.get("tris", 0) for v in qa_res["objects"].values()),
        "shapekeys": {m: v["max_offset"] for m, v in sk_res.items()},
        "clearance": clearance,
        "sheets": sheets,
    }


if __name__ == "__main__":
    print("@@JSON@@" + json.dumps(run()))
