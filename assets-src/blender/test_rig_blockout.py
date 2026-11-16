"""Technical Rigging Preparation Test on Don Renzo V3 Blockout (PASO 4).

Opens `assets-src/blender/el_zorro_v3_base.blend` (leaving it untouched),
creates `RIG_Zorro_Blockout` with full Truco skeleton proportions:
  - root, pelvis, spine.01/02, chest, neck, head, jaw, eye.L/R, ear.L/R, hat
  - clavicle.L/R, upper_arm.L/R, forearm.L/R, hand.L/R + 4-digit fingers (.L/.R)
  - thigh.L/R, shin.L/R, foot.L/R, toe.L/R (with IK pre-bend)
  - tail.01..05
Binds the blockout meshes (mirror modifiers applied on the test copy), validates
with `rig_check.py`, tests a Truco seated/card-holding pose, saves
`assets-src/blender/el_zorro_v3_rig_blockout.blend`, and renders a verification shot.
"""

import json
import math
import os
import shutil
import sys
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SKILLS_RIG_DIR = os.path.join(ROOT, ".agents", "skills", "blender-character-rigging", "scripts")
sys.path.insert(0, SKILLS_RIG_DIR)

import bind_mesh  # noqa: E402
import rig_check  # noqa: E402

BASE_BLEND = os.path.join(ROOT, "assets-src", "blender", "el_zorro_v3_base.blend")
OUT_BLEND = os.path.join(ROOT, "assets-src", "blender", "el_zorro_v3_rig_blockout.blend")
OUT_PNG = os.path.join(ROOT, "apps", "web", "public", "concepts", "don_renzo_v3_rig_blockout_test.png")


def add_bone(eb, name, head, tail, parent=None, connected=False, deform=True):
    b = eb.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent is not None:
        b.parent = parent
        b.use_connect = connected
    b.use_deform = deform
    return b


def build_skeleton():
    if bpy.context.active_object and bpy.context.active_object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    arm_data = bpy.data.armatures.new("RIG_Zorro_Blockout_Data")
    arm_data.display_type = "OCTAHEDRAL"
    arm_obj = bpy.data.objects.new("RIG_Zorro_Blockout", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)

    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    # Root at world origin (no deform)
    root = add_bone(eb, "root", (0.0, 0.0, 0.0), (0.0, -0.22, 0.0), deform=False)

    # Spine -> Neck -> Head -> Jaw (Z ranges from pelvis 0.88 to head 1.62)
    pelvis = add_bone(eb, "pelvis", (0.0, 0.0, 0.87), (0.0, 0.0, 0.99), parent=root)
    sp1 = add_bone(eb, "spine.01", (0.0, 0.0, 0.99), (0.0, 0.005, 1.13), parent=pelvis, connected=True)
    sp2 = add_bone(eb, "spine.02", (0.0, 0.005, 1.13), (0.0, 0.0, 1.24), parent=sp1, connected=True)
    chest = add_bone(eb, "chest", (0.0, 0.0, 1.24), (0.0, -0.005, 1.34), parent=sp2, connected=True)
    neck = add_bone(eb, "neck", (0.0, -0.005, 1.34), (0.0, -0.01, 1.43), parent=chest, connected=True)
    head = add_bone(eb, "head", (0.0, -0.01, 1.43), (0.0, -0.01, 1.61), parent=neck, connected=True)
    add_bone(eb, "jaw", (0.0, -0.03, 1.43), (0.0, -0.18, 1.425), parent=head)
    add_bone(eb, "hat", (0.0, 0.005, 1.592), (0.0, 0.005, 1.69), parent=head)

    # Left side (.L = +X in Blender facing -Y), then symmetrized to .R
    add_bone(eb, "eye.L", (0.045, -0.088, 1.516), (0.045, -0.115, 1.516), parent=head)
    add_bone(eb, "ear.L", (0.080, 0.005, 1.595), (0.105, 0.005, 1.750), parent=head)

    # Arm chain (+X = .L; A-pose shoulder (0.145, 0, 1.275) -> wrist (0.375, -0.020, 0.905))
    # Slight elbow-back (+Y) bend at t=0.52 for clean IK pole
    p_sh = Vector((0.145, 0.000, 1.275))
    p_wr = Vector((0.375, -0.020, 0.905))
    p_el = p_sh.lerp(p_wr, 0.52) + Vector((0.0, 0.016, 0.0))
    arm_dir = (p_wr - p_sh).normalized()
    p_hand_end = p_wr + arm_dir * 0.075

    clav_l = add_bone(eb, "clavicle.L", (0.035, -0.005, 1.295), p_sh, parent=chest)
    uarm_l = add_bone(eb, "upper_arm.L", p_sh, p_el, parent=clav_l, connected=True)
    farm_l = add_bone(eb, "forearm.L", p_el, p_wr, parent=uarm_l, connected=True)
    hand_l = add_bone(eb, "hand.L", p_wr, p_hand_end, parent=farm_l, connected=True)

    # 4-digit paw bones (.L)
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

    # Leg chain (+X = .L; hip ~ 0.095, ankle ~ 0.095, slight knee-forward -Y bend for IK)
    thigh_l = add_bone(eb, "thigh.L", (0.092, 0.00, 0.855), (0.095, -0.018, 0.49), parent=pelvis)
    shin_l = add_bone(eb, "shin.L", (0.095, -0.018, 0.49), (0.095, 0.005, 0.105), parent=thigh_l, connected=True)
    foot_l = add_bone(eb, "foot.L", (0.095, 0.005, 0.105), (0.095, -0.095, 0.025), parent=shin_l, connected=True)
    add_bone(eb, "toe.L", (0.095, -0.095, 0.025), (0.095, -0.150, 0.020), parent=foot_l, connected=True)

    # Symmetrize .L -> .R
    bpy.ops.armature.select_all(action="DESELECT")
    for b in eb:
        if b.name.endswith(".L"):
            b.select = True
            b.select_head = True
            b.select_tail = True
    bpy.ops.armature.symmetrize()

    # Tail chain (5 bones following S-curve of Zorro_Tail)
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

    # Recalculate bone roll consistently and symmetrize roll
    bpy.ops.armature.select_all(action="SELECT")
    bpy.ops.armature.calculate_roll(type="GLOBAL_POS_Z")
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def prepare_and_bind(arm_obj):
    # Apply Mirror modifiers on blockout meshes for clean L/R weight binding on this test copy
    deform_meshes = []
    rigid_head = {"Zorro_Chambergo", "Zorro_HatBand", "Zorro_Eyes", "Zorro_Eyelids", "Zorro_Ears", "Zorro_Brows"}
    for o in list(bpy.data.objects):
        if not (o.name.startswith("Zorro_") and o.type == "MESH"):
            continue
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            if m.type == "MIRROR":
                bpy.ops.object.modifier_apply(modifier=m.name)
        if o.name in rigid_head:
            # Bind rigidly 100% to a single bone via Armature modifier (glTF-safe)
            bname = "hat" if o.name in {"Zorro_Chambergo", "Zorro_HatBand"} else "head"
            o.vertex_groups.clear()
            vg = o.vertex_groups.new(name=bname)
            vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
            mod = o.modifiers.new("Armature", "ARMATURE")
            mod.object = arm_obj
            o.parent = arm_obj
            o.matrix_parent_inverse = arm_obj.matrix_world.inverted()
        else:
            deform_meshes.append(o.name)

    res = bind_mesh.run(armature=arm_obj.name, meshes=deform_meshes, limit=4)
    print("BIND_RESULT:", json.dumps(res))
    return deform_meshes


def apply_truco_test_pose(arm_obj):
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    pb = arm_obj.pose.bones

    def rot_deg(name, x=0.0, y=0.0, z=0.0):
        b = pb.get(name)
        if b:
            b.rotation_mode = "XYZ"
            b.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))

    # Seated / card-holding Truco test pose (positive X swings thighs forward -Y with GLOBAL_POS_Z roll)
    pb["pelvis"].location = (0.0, 0.0, -0.20)
    rot_deg("thigh.L", 78, 0, 6)
    rot_deg("thigh.R", 78, 0, -6)
    rot_deg("shin.L", -82, 0, 0)
    rot_deg("shin.R", -82, 0, 0)
    rot_deg("spine.01", 6, 0, 0)
    rot_deg("chest", 5, 0, -6)
    rot_deg("head", -6, 0, 10)
    rot_deg("jaw", 8, 0, 0)

    # Right arm raised holding Truco cards near chest
    rot_deg("upper_arm.R", 38, -22, -24)
    rot_deg("forearm.R", 72, 0, -18)
    rot_deg("hand.R", 0, 15, 0)
    # Left arm resting forward on table
    rot_deg("upper_arm.L", 28, 18, 16)
    rot_deg("forearm.L", 48, 0, 10)
    # Tail curl backward
    rot_deg("tail.01", -18, 0, 14)
    rot_deg("tail.02", -12, 0, 12)
    bpy.ops.object.mode_set(mode="OBJECT")


def render_test_shot(arm_obj):
    arm_obj.show_in_front = True
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 24
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "PNG"

    cam_data = bpy.data.cameras.new("RigTestCam")
    cam_data.lens = 50.0
    cam_obj = bpy.data.objects.new("RigTestCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    old_cam = scene.camera
    scene.camera = cam_obj

    cam_obj.location = Vector((-1.95, -2.45, 1.35))
    direction = Vector((0.0, -0.15, 0.90)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    os.makedirs(os.path.dirname(OUT_PNG), exist_ok=True)
    scene.render.filepath = OUT_PNG
    bpy.ops.render.render(write_still=True)

    scene.camera = old_cam
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def main():
    bpy.ops.wm.open_mainfile(filepath=BASE_BLEND)
    arm_obj = build_skeleton()
    deform_meshes = prepare_and_bind(arm_obj)
    qa = rig_check.run(armature=arm_obj.name, meshes=deform_meshes, profile="game", limit=4)
    print("RIG_CHECK:", json.dumps(qa))
    apply_truco_test_pose(arm_obj)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    render_test_shot(arm_obj)
    print("RIG_BLOCKOUT_TEST_DONE:", OUT_BLEND, OUT_PNG)


if __name__ == "__main__":
    main()
