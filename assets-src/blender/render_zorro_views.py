import bpy
import math
import os

blend_file = r"C:\Users\bauti\Desktop\PROYECTOS\truco3d\assets-src\blender\el_zorro_v2.blend"
bpy.ops.wm.open_mainfile(filepath=blend_file)

scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE_NEXT' if hasattr(bpy.types, 'RenderSettings') and 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
scene.render.resolution_x = 1024
scene.render.resolution_y = 1024
scene.render.resolution_percentage = 100
scene.render.film_transparent = False

# Ensure world background is dark pulpería charcoal
if not scene.world:
    scene.world = bpy.data.worlds.new("World")
scene.world.use_nodes = True
bg_node = scene.world.node_tree.nodes.get("Background")
if bg_node:
    bg_node.inputs['Color'].default_value = (0.05, 0.04, 0.04, 1.0)
    bg_node.inputs['Strength'].default_value = 0.4

# Create 3-point lighting
def add_light(name, light_type, energy, color, location):
    ldata = bpy.data.lights.new(name=name, type=light_type)
    ldata.energy = energy
    ldata.color = color
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    lobj.location = location
    scene.collection.objects.link(lobj)
    return lobj

# Warm Key Overhead Light (Pulpería Lamp)
add_light("Key_Overhead", 'SPOT', 180.0, (1.0, 0.95, 0.8), (0, 0.4, 2.2))
# Cool Rim / Back Light
add_light("Rim_Cool", 'POINT', 75.0, (0.4, 0.65, 1.0), (0, -1.2, 1.4))
# Soft Front Warm Fill
add_light("Fill_Front", 'POINT', 45.0, (1.0, 0.88, 0.7), (0.8, 1.2, 0.9))

# Create Camera
cam_data = bpy.data.cameras.new("RenderCam")
cam_obj = bpy.data.objects.new("RenderCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

out_dir = r"C:\Users\bauti\Desktop\PROYECTOS\truco3d\apps\web\public\concepts"
os.makedirs(out_dir, exist_ok=True)

views = [
    {
        "name": "don_renzo_v2_front.png",
        "ortho": False,
        "loc": (0, 1.85, 0.55),
        "rot": (math.radians(88), 0, math.radians(180)),
        "lens": 65
    },
    {
        "name": "don_renzo_v2_side.png",
        "ortho": False,
        "loc": (1.85, 0.15, 0.55),
        "rot": (math.radians(88), 0, math.radians(90)),
        "lens": 65
    },
    {
        "name": "don_renzo_v2_rear.png",
        "ortho": False,
        "loc": (0, -1.85, 0.55),
        "rot": (math.radians(92), 0, 0),
        "lens": 65
    },
    {
        "name": "don_renzo_v2_face_closeup.png",
        "ortho": False,
        "loc": (0, 0.82, 0.96),
        "rot": (math.radians(86), 0, math.radians(180)),
        "lens": 85
    },
    {
        "name": "don_renzo_v2_seated_pose.png",
        "ortho": False,
        "loc": (0.65, 1.45, 0.88),
        "rot": (math.radians(72), 0, math.radians(158)),
        "lens": 50
    }
]

for v in views:
    cam_data.lens = v["lens"]
    cam_obj.location = v["loc"]
    cam_obj.rotation_euler = v["rot"]
    
    out_path = os.path.join(out_dir, v["name"])
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"[RENDERED] {out_path}")

print("[COMPLETE] All 5 studio views rendered successfully!")
