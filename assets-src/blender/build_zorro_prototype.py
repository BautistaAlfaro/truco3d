import bpy
import math
import os

# 1. Reset Blender scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1.0

# 2. Material Creation Helper
def create_pbr_material(name, base_color, roughness=0.6, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    
    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    bsdf.inputs['Base Color'].default_value = base_color
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    
    output = nodes.new(type="ShaderNodeOutputMaterial")
    mat.node_tree.links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])
    return mat

mat_auburn = create_pbr_material("Mat_AuburnFur", (0.604, 0.204, 0.071, 1.0), roughness=0.72)
mat_cream = create_pbr_material("Mat_CreamFur", (1.0, 0.969, 0.929, 1.0), roughness=0.65)
mat_obsidian = create_pbr_material("Mat_Obsidian", (0.11, 0.098, 0.09, 1.0), roughness=0.50)
mat_vest = create_pbr_material("Mat_CharcoalVest", (0.16, 0.145, 0.141, 1.0), roughness=0.65)
mat_lengue = create_pbr_material("Mat_CrimsonSilk", (0.60, 0.106, 0.106, 1.0), roughness=0.30)
mat_linen = create_pbr_material("Mat_LinenShirt", (0.96, 0.96, 0.957, 1.0), roughness=0.80)
mat_brass = create_pbr_material("Mat_AgedBrass", (0.851, 0.467, 0.024, 1.0), roughness=0.22, metallic=0.92)
mat_eyes = create_pbr_material("Mat_AmberEyes", (0.96, 0.62, 0.04, 1.0), roughness=0.08)
mat_boots = create_pbr_material("Mat_LeatherBoots", (0.15, 0.10, 0.08, 1.0), roughness=0.55)
mat_card = create_pbr_material("Mat_PlayingCard", (0.94, 0.92, 0.88, 1.0), roughness=0.35)

# 3. Create Armature
armature_data = bpy.data.armatures.new("Armature_Zorro")
armature_obj = bpy.data.objects.new("Armature_Zorro", armature_data)
scene.collection.objects.link(armature_obj)
bpy.context.view_layer.objects.active = armature_obj
bpy.ops.object.mode_set(mode='EDIT')

eb = armature_data.edit_bones

b_hips = eb.new("hips")
b_hips.head = (0, 0, 0)
b_hips.tail = (0, 0, 0.18)

b_spine = eb.new("spine")
b_spine.head = (0, 0, 0.18)
b_spine.tail = (0, 0, 0.42)
b_spine.parent = b_hips

b_chest = eb.new("chest")
b_chest.head = (0, 0, 0.42)
b_chest.tail = (0, 0, 0.68)
b_chest.parent = b_spine

b_neck = eb.new("neck")
b_neck.head = (0, 0, 0.68)
b_neck.tail = (0, 0, 0.78)
b_neck.parent = b_chest

b_head = eb.new("head")
b_head.head = (0, 0, 0.78)
b_head.tail = (0, 0, 1.05)
b_head.parent = b_neck

# Left Arm (holding cards)
b_uarm_l = eb.new("leftUpperArm")
b_uarm_l.head = (0.24, 0.02, 0.65)
b_uarm_l.tail = (0.28, 0.18, 0.42)
b_uarm_l.parent = b_chest

b_farm_l = eb.new("leftForearm")
b_farm_l.head = (0.28, 0.18, 0.42)
b_farm_l.tail = (0.12, 0.40, 0.48)
b_farm_l.parent = b_uarm_l

b_hand_l = eb.new("leftHand")
b_hand_l.head = (0.12, 0.40, 0.48)
b_hand_l.tail = (0.04, 0.46, 0.52)
b_hand_l.parent = b_farm_l

# Right Arm (table rest)
b_uarm_r = eb.new("rightUpperArm")
b_uarm_r.head = (-0.24, 0.02, 0.65)
b_uarm_r.tail = (-0.28, 0.18, 0.42)
b_uarm_r.parent = b_chest

b_farm_r = eb.new("rightForearm")
b_farm_r.head = (-0.28, 0.18, 0.42)
b_farm_r.tail = (-0.20, 0.38, 0.44)
b_farm_r.parent = b_uarm_r

b_hand_r = eb.new("rightHand")
b_hand_r.head = (-0.20, 0.38, 0.44)
b_hand_r.tail = (-0.18, 0.46, 0.44)
b_hand_r.parent = b_farm_r

# Seated Thighs & Shins
b_thigh_l = eb.new("leftUpperLeg")
b_thigh_l.head = (0.14, 0.05, 0.05)
b_thigh_l.tail = (0.15, 0.45, 0.02)
b_thigh_l.parent = b_hips

b_shin_l = eb.new("leftLowerLeg")
b_shin_l.head = (0.15, 0.45, 0.02)
b_shin_l.tail = (0.15, 0.42, -0.60)
b_shin_l.parent = b_thigh_l

b_foot_l = eb.new("leftFoot")
b_foot_l.head = (0.15, 0.42, -0.60)
b_foot_l.tail = (0.15, 0.58, -0.64)
b_foot_l.parent = b_shin_l

b_thigh_r = eb.new("rightUpperLeg")
b_thigh_r.head = (-0.14, 0.05, 0.05)
b_thigh_r.tail = (-0.15, 0.45, 0.02)
b_thigh_r.parent = b_hips

b_shin_r = eb.new("rightLowerLeg")
b_shin_r.head = (-0.15, 0.45, 0.02)
b_shin_r.tail = (-0.15, 0.42, -0.60)
b_shin_r.parent = b_thigh_r

b_foot_r = eb.new("rightFoot")
b_foot_r.head = (-0.15, 0.42, -0.60)
b_foot_r.tail = (-0.15, 0.58, -0.64)
b_foot_r.parent = b_thigh_r

b_tail = eb.new("tail")
b_tail.head = (0, -0.15, 0.02)
b_tail.tail = (0.18, -0.35, -0.45)
b_tail.parent = b_hips

bpy.ops.object.mode_set(mode='OBJECT')

def deselect_all():
    bpy.ops.object.select_all(action='DESELECT')

# 4. Create Head Group
deselect_all()
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.14, location=(0, 0.04, 0.90))
head_obj = bpy.context.active_object
head_obj.scale = (1.0, 1.15, 1.05)
bpy.ops.object.transform_apply(scale=True)
head_obj.data.materials.append(mat_auburn)

# Snout & Muzzle
deselect_all()
bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.08, radius2=0.02, depth=0.22, location=(0, 0.22, 0.88), rotation=(math.radians(85), 0, 0))
snout_obj = bpy.context.active_object
snout_obj.scale = (1.0, 0.9, 1.3)
bpy.ops.object.transform_apply(scale=True)
snout_obj.data.materials.append(mat_cream)

# Jaw Under-fur (cream)
deselect_all()
bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.065, radius2=0.015, depth=0.16, location=(0, 0.18, 0.83), rotation=(math.radians(88), 0, 0))
jaw_obj = bpy.context.active_object
jaw_obj.data.materials.append(mat_cream)

# Nose Tip (black leather)
deselect_all()
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.025, location=(0, 0.33, 0.89))
nose_obj = bpy.context.active_object
nose_obj.scale = (1.2, 1.0, 0.85)
bpy.ops.object.transform_apply(scale=True)
nose_obj.data.materials.append(mat_obsidian)

# Cheek Whiskers Tufts (Cream)
def make_cheek(is_left):
    sign = 1 if is_left else -1
    deselect_all()
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.05, radius2=0.005, depth=0.12, location=(sign * 0.14, 0.08, 0.86), rotation=(math.radians(20), sign * math.radians(-50), 0))
    cheek = bpy.context.active_object
    cheek.data.materials.append(mat_cream)
    return cheek

cheek_l = make_cheek(True)
cheek_r = make_cheek(False)

# Ears (Large alert fox ears piercing above and beside the chambergo brim)
def make_ear(is_left):
    sign = 1 if is_left else -1
    deselect_all()
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.075, radius2=0.008, depth=0.26, location=(sign * 0.16, -0.01, 1.18), rotation=(math.radians(-10), sign * math.radians(-28), sign * math.radians(15)))
    ear = bpy.context.active_object
    ear.scale = (0.75, 0.45, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    ear.data.materials.append(mat_auburn)
    return ear

ear_l = make_ear(True)
ear_r = make_ear(False)

# Inner Ears (Cream lining)
def make_inner_ear(is_left):
    sign = 1 if is_left else -1
    deselect_all()
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.055, radius2=0.005, depth=0.20, location=(sign * 0.155, 0.01, 1.17), rotation=(math.radians(-10), sign * math.radians(-28), sign * math.radians(15)))
    inner = bpy.context.active_object
    inner.scale = (0.65, 0.35, 0.95)
    bpy.ops.object.transform_apply(scale=True)
    inner.data.materials.append(mat_cream)
    return inner

inear_l = make_inner_ear(True)
inear_r = make_inner_ear(False)

# Eyes & Pupils (Sharp Amber Predator Eyes)
def make_eye(is_left):
    sign = 1 if is_left else -1
    deselect_all()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.026, location=(sign * 0.072, 0.16, 0.94))
    eye = bpy.context.active_object
    eye.scale = (0.85, 1.1, 1.2)
    bpy.ops.object.transform_apply(scale=True)
    eye.data.materials.append(mat_eyes)
    return eye

eye_l = make_eye(True)
eye_r = make_eye(False)

def make_pupil(is_left):
    sign = 1 if is_left else -1
    deselect_all()
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.007, depth=0.03, location=(sign * 0.072, 0.185, 0.94), rotation=(0, 0, 0))
    pupil = bpy.context.active_object
    pupil.data.materials.append(mat_obsidian)
    return pupil

pupil_l = make_pupil(True)
pupil_r = make_pupil(False)

# Chambergo Hat
deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.27, depth=0.012, location=(0, 0.02, 1.05), rotation=(math.radians(8), math.radians(10), 0))
brim = bpy.context.active_object
brim.scale = (1.0, 1.15, 1.0)
bpy.ops.object.transform_apply(scale=True)
brim.data.materials.append(mat_obsidian)

deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.14, depth=0.14, location=(0.02, 0.02, 1.11), rotation=(math.radians(8), math.radians(10), 0))
crown = bpy.context.active_object
crown.scale = (0.92, 1.05, 1.0)
bpy.ops.object.transform_apply(scale=True)
crown.data.materials.append(mat_obsidian)

deselect_all()
bpy.ops.mesh.primitive_torus_add(major_radius=0.142, minor_radius=0.012, major_segments=24, minor_segments=8, location=(0.02, 0.02, 1.05), rotation=(math.radians(8), math.radians(10), 0))
band = bpy.context.active_object
band.data.materials.append(mat_lengue)

# Join Head Elements
deselect_all()
for obj in [snout_obj, jaw_obj, nose_obj, cheek_l, cheek_r, ear_l, ear_r, inear_l, inear_r, eye_l, eye_r, pupil_l, pupil_r, brim, crown, band]:
    obj.select_set(True)
head_obj.select_set(True)
bpy.context.view_layer.objects.active = head_obj
bpy.ops.object.join()
head_obj.name = "Zorro_Head"

# Add Shape Keys to Head
head_obj.shape_key_add(name="Basis")
sk_wink = head_obj.shape_key_add(name="wink_L")
sk_brows = head_obj.shape_key_add(name="brow_raise_both")
sk_mouth_l = head_obj.shape_key_add(name="mouth_side_L")
sk_mouth_r = head_obj.shape_key_add(name="mouth_side_R")
sk_pout = head_obj.shape_key_add(name="mouth_pout")
sk_smirk = head_obj.shape_key_add(name="smirk")

for v in sk_wink.data:
    if v.co.x > 0.04 and v.co.y > 0.10 and v.co.z > 0.90:
        v.co.z -= 0.015

for v in sk_brows.data:
    if v.co.z > 0.95 and v.co.y > 0.05:
        v.co.z += 0.018

# 5. Create Torso & Lengue
deselect_all()
bpy.ops.mesh.primitive_torus_add(major_radius=0.11, minor_radius=0.028, major_segments=16, minor_segments=8, location=(0, 0.02, 0.72))
lengue = bpy.context.active_object
lengue.data.materials.append(mat_lengue)

deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.22, depth=0.48, location=(0, 0.02, 0.44))
torso = bpy.context.active_object
torso.scale = (1.0, 0.85, 1.0)
bpy.ops.object.transform_apply(scale=True)
torso.data.materials.append(mat_vest)

deselect_all()
bpy.ops.mesh.primitive_torus_add(major_radius=0.08, minor_radius=0.006, major_segments=16, minor_segments=6, location=(0.08, 0.18, 0.38), rotation=(math.radians(45), 0, 0))
chain = bpy.context.active_object
chain.data.materials.append(mat_brass)

deselect_all()
lengue.select_set(True)
chain.select_set(True)
torso.select_set(True)
bpy.context.view_layer.objects.active = torso
bpy.ops.object.join()
torso.name = "Zorro_Torso"

# 6. Arms & Hands
# Left Arm
deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.075, depth=0.28, location=(0.26, 0.10, 0.54), rotation=(math.radians(40), math.radians(-15), 0))
uarm_l = bpy.context.active_object
uarm_l.data.materials.append(mat_linen)

deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.055, depth=0.26, location=(0.20, 0.28, 0.45), rotation=(math.radians(-25), math.radians(40), 0))
farm_l = bpy.context.active_object
farm_l.data.materials.append(mat_auburn)

deselect_all()
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.048, location=(0.12, 0.40, 0.48))
hand_l = bpy.context.active_object
hand_l.scale = (0.7, 1.1, 0.8)
bpy.ops.object.transform_apply(scale=True)
hand_l.data.materials.append(mat_auburn)

# Cards in Left Hand
cards = []
for idx, (ox, rz) in enumerate([(-0.02, -15), (0.00, 0), (0.02, 15)]):
    deselect_all()
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.08 + ox, 0.44, 0.52), rotation=(math.radians(15), math.radians(10), math.radians(rz)))
    c = bpy.context.active_object
    c.scale = (0.045, 0.002, 0.072)
    bpy.ops.object.transform_apply(scale=True)
    c.data.materials.append(mat_card)
    cards.append(c)

deselect_all()
for c in cards:
    c.select_set(True)
hand_l.select_set(True)
bpy.context.view_layer.objects.active = hand_l
bpy.ops.object.join()
hand_l.name = "Zorro_Hand_L"

# Right Arm
deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.075, depth=0.28, location=(-0.26, 0.10, 0.54), rotation=(math.radians(40), math.radians(15), 0))
uarm_r = bpy.context.active_object
uarm_r.data.materials.append(mat_linen)

deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.055, depth=0.26, location=(-0.24, 0.28, 0.43), rotation=(math.radians(-15), math.radians(-30), 0))
farm_r = bpy.context.active_object
farm_r.data.materials.append(mat_auburn)

deselect_all()
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.048, location=(-0.20, 0.42, 0.44))
hand_r = bpy.context.active_object
hand_r.scale = (0.8, 1.1, 0.6)
bpy.ops.object.transform_apply(scale=True)
hand_r.data.materials.append(mat_auburn)

# 7. Legs & Boots
deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.085, depth=0.42, location=(0.14, 0.25, 0.04), rotation=(math.radians(85), 0, 0))
thigh_l = bpy.context.active_object
thigh_l.data.materials.append(mat_vest)

deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.07, depth=0.58, location=(0.15, 0.44, -0.28), rotation=(math.radians(-5), 0, 0))
shin_l = bpy.context.active_object
shin_l.data.materials.append(mat_vest)

deselect_all()
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.15, 0.50, -0.62))
boot_l = bpy.context.active_object
boot_l.scale = (0.075, 0.16, 0.065)
bpy.ops.object.transform_apply(scale=True)
boot_l.data.materials.append(mat_boots)

deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.085, depth=0.42, location=(-0.14, 0.25, 0.04), rotation=(math.radians(85), 0, 0))
thigh_r = bpy.context.active_object
thigh_r.data.materials.append(mat_vest)

deselect_all()
bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.07, depth=0.58, location=(-0.15, 0.44, -0.28), rotation=(math.radians(-5), 0, 0))
shin_r = bpy.context.active_object
shin_r.data.materials.append(mat_vest)

deselect_all()
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.15, 0.50, -0.62))
boot_r = bpy.context.active_object
boot_r.scale = (0.075, 0.16, 0.065)
bpy.ops.object.transform_apply(scale=True)
boot_r.data.materials.append(mat_boots)

# 8. Bushy Fox Tail
deselect_all()
bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.11, radius2=0.02, depth=0.62, location=(0.12, -0.25, -0.22), rotation=(math.radians(-35), math.radians(25), 0))
tail = bpy.context.active_object
tail.data.materials.append(mat_auburn)

deselect_all()
bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.06, radius2=0.008, depth=0.18, location=(0.20, -0.38, -0.42), rotation=(math.radians(-35), math.radians(25), 0))
tail_tip = bpy.context.active_object
tail_tip.data.materials.append(mat_cream)

deselect_all()
tail_tip.select_set(True)
tail.select_set(True)
bpy.context.view_layer.objects.active = tail
bpy.ops.object.join()
tail.name = "Zorro_Tail"

# 9. Bind all parts to Armature
body_parts = [
    (head_obj, "head"),
    (torso, "chest"),
    (uarm_l, "leftUpperArm"),
    (farm_l, "leftForearm"),
    (hand_l, "leftHand"),
    (uarm_r, "rightUpperArm"),
    (farm_r, "rightForearm"),
    (hand_r, "rightHand"),
    (thigh_l, "leftUpperLeg"),
    (shin_l, "leftLowerLeg"),
    (boot_l, "leftFoot"),
    (thigh_r, "rightUpperLeg"),
    (shin_r, "rightLowerLeg"),
    (boot_r, "rightFoot"),
    (tail, "tail")
]

for mesh, bone_name in body_parts:
    vg = mesh.vertex_groups.new(name=bone_name)
    vg.add([v.index for v in mesh.data.vertices], 1.0, 'REPLACE')
    
    # Also add hips group to torso and thighs for smooth skinning
    if bone_name in ["chest", "leftUpperLeg", "rightUpperLeg"]:
        vg_hips = mesh.vertex_groups.new(name="hips")
        vg_hips.add([v.index for v in mesh.data.vertices], 0.3, 'REPLACE')
        
    mod = mesh.modifiers.new(name="Armature", type='ARMATURE')
    mod.object = armature_obj
    mesh.parent = armature_obj

# 10. Embedded Sitting Action for GLBCharacterLoader
action = bpy.data.actions.new(name="Sitting")
armature_obj.animation_data_create()
armature_obj.animation_data.action = action

deselect_all()
armature_obj.select_set(True)
bpy.context.view_layer.objects.active = armature_obj
bpy.ops.object.mode_set(mode='POSE')
chest_pb = armature_obj.pose.bones.get("chest")
head_pb = armature_obj.pose.bones.get("head")

if chest_pb:
    chest_pb.rotation_mode = 'XYZ'
    chest_pb.rotation_euler = (0, 0, 0)
    chest_pb.keyframe_insert(data_path="rotation_euler", frame=0)
    chest_pb.rotation_euler = (math.radians(1.2), 0, 0)
    chest_pb.keyframe_insert(data_path="rotation_euler", frame=30)
    chest_pb.rotation_euler = (0, 0, 0)
    chest_pb.keyframe_insert(data_path="rotation_euler", frame=60)

if head_pb:
    head_pb.rotation_mode = 'XYZ'
    head_pb.rotation_euler = (0, 0, 0)
    head_pb.keyframe_insert(data_path="rotation_euler", frame=0)
    head_pb.rotation_euler = (math.radians(-0.6), math.radians(0.8), 0)
    head_pb.keyframe_insert(data_path="rotation_euler", frame=30)
    head_pb.rotation_euler = (0, 0, 0)
    head_pb.keyframe_insert(data_path="rotation_euler", frame=60)

bpy.ops.object.mode_set(mode='OBJECT')
scene.frame_start = 0
scene.frame_end = 60

# 11. Save editable source .blend
output_blend = r"C:\Users\bauti\Desktop\PROYECTOS\truco3d\assets-src\blender\el_zorro_prototype.blend"
bpy.ops.wm.save_as_mainfile(filepath=output_blend)
print(f"[SUCCESS] Saved .blend to {output_blend}")

# 12. Export .glb
output_glb = r"C:\Users\bauti\Desktop\PROYECTOS\truco3d\apps\web\public\models\el_zorro_prototype.glb"
bpy.ops.export_scene.gltf(
    filepath=output_glb,
    export_format='GLB',
    use_selection=False,
    export_morph=True,
    export_animations=True,
    export_skins=True
)
print(f"[SUCCESS] Exported .glb to {output_glb}")
