"""Don Renzo ("El Zorro") V3 — Deliverable E1 Base Mesh Validation & Render Script.

Runs inside Blender 5.2.1 LTS (or headless `blender -b assets-src/blender/el_zorro_v3_base.blend -P assets-src/blender/build_zorro_v3_base.py`)
to verify mesh metrics, BVHTree non-intersection invariants, and regenerate the 4 E1 studio evaluation renders.

All base geometry is stored non-destructively with Mirror + Subdivision Surface modifiers in:
  assets-src/blender/el_zorro_v3_base.blend
"""

import os
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BLEND_PATH = os.path.join(ROOT, "assets-src", "blender", "el_zorro_v3_base.blend")
OUT_DIR = os.path.join(ROOT, "apps", "web", "public", "concepts")


def validate_and_render() -> None:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    zorro_objs = [o for o in bpy.data.objects if o.name.startswith("Zorro_") and o.type == "MESH"]

    min_z, max_z = 999.0, -999.0
    total_verts = 0
    total_tris = 0
    for o in zorro_objs:
        eo = o.evaluated_get(depsgraph)
        me = eo.to_mesh()
        me.calc_loop_triangles()
        total_verts += len(me.vertices)
        total_tris += len(me.loop_triangles)
        for v in me.vertices:
            wz = (o.matrix_world @ v.co).z
            min_z = min(min_z, wz)
            max_z = max(max_z, wz)
        eo.to_mesh_clear()

    print(
        f"E1_METRICS: objects={len(zorro_objs)}, eval_verts={total_verts}, "
        f"eval_tris={total_tris}, height={max_z - min_z:.3f}m (Z=[{min_z:.3f}, {max_z:.3f}])"
    )

    def bvh_overlap(name_a: str, name_b: str) -> int:
        oa, ob = bpy.data.objects.get(name_a), bpy.data.objects.get(name_b)
        if not oa or not ob:
            return -1
        ba = BVHTree.FromObject(oa, depsgraph)
        bb = BVHTree.FromObject(ob, depsgraph)
        return len(ba.overlap(bb))

    print("BVH_OVERLAP Chambergo vs Ears:", bvh_overlap("Zorro_Chambergo", "Zorro_Ears"))
    print("BVH_OVERLAP Lengue vs Vest:", bvh_overlap("Zorro_Lengue", "Zorro_Vest"))

    os.makedirs(OUT_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 32
    scene.render.image_settings.file_format = "PNG"

    cam_data = bpy.data.cameras.new("E1_RenderCam")
    cam_obj = bpy.data.objects.new("E1_RenderCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    old_cam = scene.camera
    scene.camera = cam_obj

    views = [
        ((0.0, -3.15, 0.96), (0.0, 0.0, 0.92), "don_renzo_v3_e1_front.png", 50.0, (960, 1200)),
        ((3.15, -0.10, 0.96), (0.0, 0.0, 0.92), "don_renzo_v3_e1_side.png", 50.0, (960, 1200)),
        ((0.0, 3.15, 0.96), (0.0, 0.0, 0.92), "don_renzo_v3_e1_back.png", 50.0, (960, 1200)),
        ((-0.38, -0.82, 1.48), (0.0, -0.02, 1.46), "don_renzo_v3_e1_face.png", 65.0, (1024, 1024)),
    ]
    for loc, target, out_name, lens, res in views:
        cam_data.lens = lens
        scene.render.resolution_x, scene.render.resolution_y = res
        cam_obj.location = Vector(loc)
        direction = Vector(target) - cam_obj.location
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(OUT_DIR, out_name)
        bpy.ops.render.render(write_still=True)

    scene.camera = old_cam
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


if __name__ == "__main__":
    validate_and_render()
