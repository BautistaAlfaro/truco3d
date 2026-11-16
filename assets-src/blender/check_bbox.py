import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="apps/web/public/models/seated_player.glb")
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
min_z = min(min([v.co.z for v in o.data.vertices]) for o in objs if o.data.vertices)
max_z = max(max([v.co.z for v in o.data.vertices]) for o in objs if o.data.vertices)
print("SEATED_PLAYER Z RANGE:", min_z, "to", max_z)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="apps/web/public/models/el_zorro_prototype.glb")
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
min_z = min(min([v.co.z for v in o.data.vertices]) for o in objs if o.data.vertices)
max_z = max(max([v.co.z for v in o.data.vertices]) for o in objs if o.data.vertices)
print("EL_ZORRO Z RANGE:", min_z, "to", max_z)
