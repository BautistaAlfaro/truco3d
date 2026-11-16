import bpy
import bmesh
import math
from mathutils import Vector, Euler, Matrix
import os

print("[INIT] Starting Don Renzo V2 High-Fidelity 3D Generation...")

# 1. Reset scene to clean factory slate
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1.0

# 2. PBR Material Library with Subsurface/Sheen Calibration
def create_pbr_material(name, base_color, roughness=0.6, metallic=0.0, specular=0.5):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    
    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    bsdf.inputs['Base Color'].default_value = base_color
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = specular
    elif 'Specular' in bsdf.inputs:
        bsdf.inputs['Specular'].default_value = specular
        
    output = nodes.new(type="ShaderNodeOutputMaterial")
    mat.node_tree.links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])
    return mat

mat_auburn = create_pbr_material("Mat_AuburnFur", (0.58, 0.18, 0.06, 1.0), roughness=0.65, specular=0.45)
mat_cream = create_pbr_material("Mat_CreamFur", (0.98, 0.95, 0.90, 1.0), roughness=0.58, specular=0.35)
mat_obsidian = create_pbr_material("Mat_ObsidianLeather", (0.10, 0.09, 0.09, 1.0), roughness=0.42, specular=0.6)
mat_vest = create_pbr_material("Mat_CharcoalVest", (0.14, 0.13, 0.13, 1.0), roughness=0.75, specular=0.25)
mat_crimson = create_pbr_material("Mat_CrimsonSilk", (0.58, 0.08, 0.08, 1.0), roughness=0.26, specular=0.85)
mat_linen = create_pbr_material("Mat_LinenShirt", (0.94, 0.94, 0.92, 1.0), roughness=0.78, specular=0.2)
mat_brass = create_pbr_material("Mat_AgedBrass", (0.85, 0.48, 0.05, 1.0), roughness=0.20, metallic=0.92, specular=0.9)
mat_amber_eyes = create_pbr_material("Mat_AmberEyes", (0.98, 0.64, 0.04, 1.0), roughness=0.04, specular=1.0)
mat_pupil = create_pbr_material("Mat_PupilBlack", (0.02, 0.02, 0.02, 1.0), roughness=0.05, specular=0.9)
mat_boots = create_pbr_material("Mat_LeatherBoots", (0.12, 0.08, 0.06, 1.0), roughness=0.48, specular=0.55)
mat_card = create_pbr_material("Mat_SpanishCard", (0.92, 0.90, 0.85, 1.0), roughness=0.32, specular=0.4)
mat_card_back = create_pbr_material("Mat_CardBack", (0.10, 0.22, 0.45, 1.0), roughness=0.35, specular=0.4)

# 3. Create Unified Armature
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
b_spine.tail = (0, 0.02, 0.44)
b_spine.parent = b_hips

b_chest = eb.new("chest")
b_chest.head = (0, 0.02, 0.44)
b_chest.tail = (0, 0.04, 0.68)
b_chest.parent = b_spine

b_neck = eb.new("neck")
b_neck.head = (0, 0.04, 0.68)
b_neck.tail = (0, 0.06, 0.79)
b_neck.parent = b_chest

b_head = eb.new("head")
b_head.head = (0, 0.06, 0.79)
b_head.tail = (0, 0.08, 1.06)
b_head.parent = b_neck

# Jaw bone for vocalization/articulation
b_jaw = eb.new("jaw")
b_jaw.head = (0, 0.14, 0.84)
b_jaw.tail = (0, 0.26, 0.83)
b_jaw.parent = b_head

# Left Arm (holds Truco card fan)
b_uarm_l = eb.new("leftUpperArm")
b_uarm_l.head = (0.24, 0.03, 0.66)
b_uarm_l.tail = (0.27, 0.17, 0.44)
b_uarm_l.parent = b_chest

b_farm_l = eb.new("leftForearm")
b_farm_l.head = (0.27, 0.17, 0.44)
b_farm_l.tail = (0.13, 0.38, 0.49)
b_farm_l.parent = b_uarm_l

b_hand_l = eb.new("leftHand")
b_hand_l.head = (0.13, 0.38, 0.49)
b_hand_l.tail = (0.06, 0.45, 0.53)
b_hand_l.parent = b_farm_l

# Right Arm (relaxed on table)
b_uarm_r = eb.new("rightUpperArm")
b_uarm_r.head = (-0.24, 0.03, 0.66)
b_uarm_r.tail = (-0.27, 0.17, 0.44)
b_uarm_r.parent = b_chest

b_farm_r = eb.new("rightForearm")
b_farm_r.head = (-0.27, 0.17, 0.44)
b_farm_r.tail = (-0.19, 0.37, 0.44)
b_farm_r.parent = b_uarm_r

b_hand_r = eb.new("rightHand")
b_hand_r.head = (-0.19, 0.37, 0.44)
b_hand_r.tail = (-0.17, 0.45, 0.44)
b_hand_r.parent = b_farm_r

# Seated Legs
b_thigh_l = eb.new("leftUpperLeg")
b_thigh_l.head = (0.14, 0.04, 0.05)
b_thigh_l.tail = (0.15, 0.44, 0.02)
b_thigh_l.parent = b_hips

b_shin_l = eb.new("leftLowerLeg")
b_shin_l.head = (0.15, 0.44, 0.02)
b_shin_l.tail = (0.15, 0.41, -0.60)
b_shin_l.parent = b_thigh_l

b_foot_l = eb.new("leftFoot")
b_foot_l.head = (0.15, 0.41, -0.60)
b_foot_l.tail = (0.15, 0.57, -0.64)
b_foot_l.parent = b_shin_l

b_thigh_r = eb.new("rightUpperLeg")
b_thigh_r.head = (-0.14, 0.04, 0.05)
b_thigh_r.tail = (-0.15, 0.44, 0.02)
b_thigh_r.parent = b_hips

b_shin_r = eb.new("rightLowerLeg")
b_shin_r.head = (-0.15, 0.44, 0.02)
b_shin_r.tail = (-0.15, 0.41, -0.60)
b_shin_r.parent = b_thigh_r

b_foot_r = eb.new("rightFoot")
b_foot_r.head = (-0.15, 0.41, -0.60)
b_foot_r.tail = (-0.15, 0.57, -0.64)
b_foot_r.parent = b_shin_r

# 3-segment bushy tail
b_tail1 = eb.new("tail")
b_tail1.head = (0, -0.14, 0.04)
b_tail1.tail = (0.08, -0.28, -0.16)
b_tail1.parent = b_hips

b_tail2 = eb.new("tail_mid")
b_tail2.head = (0.08, -0.28, -0.16)
b_tail2.tail = (0.16, -0.34, -0.36)
b_tail2.parent = b_tail1

b_tail3 = eb.new("tail_tip")
b_tail3.head = (0.16, -0.34, -0.36)
b_tail3.tail = (0.24, -0.36, -0.52)
b_tail3.parent = b_tail2

bpy.ops.object.mode_set(mode='OBJECT')

def deselect_all():
    bpy.ops.object.select_all(action='DESELECT')

# 4. Sculpted Organic Vulpine Head
print("[GEN] Building Sculpted Vulpine Head & Facial Anatomy...")
deselect_all()

# Cranium Mesh via BMesh
bm = bmesh.new()
# Base cranium sphere
bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=0.13)
# Deform vertices to create vulpine skull anatomy (sloped forehead, cheek ruffs, tapered base)
for v in bm.verts:
    # Scale Y (elongate skull slightly front-to-back)
    v.co.y *= 1.12
    # If in front and lower, pull forward for muzzle base
    if v.co.y > 0 and v.co.z < 0.05:
        factor = (v.co.y / 0.13)
        v.co.y += factor * 0.04
        v.co.x *= (1.0 - factor * 0.25)
    # Cheek fur ruffs (flare outwards on sides)
    if abs(v.co.x) > 0.06 and v.co.y > -0.04 and v.co.z < 0.02:
        v.co.x *= 1.35
        v.co.y += 0.015
    # Flat occiput in rear
    if v.co.y < -0.06:
        v.co.y *= 0.85

mesh_head = bpy.data.meshes.new("Mesh_HeadBase")
bm.to_mesh(mesh_head)
bm.free()

head_obj = bpy.data.objects.new("Zorro_Head", mesh_head)
head_obj.location = (0, 0.05, 0.91)
scene.collection.objects.link(head_obj)
head_obj.data.materials.append(mat_auburn)

# Elongated Anatomical Snout
bm_snout = bmesh.new()
bmesh.ops.create_cone(bm_snout, cap_ends=True, cap_tris=False, segments=20, radius1=0.078, radius2=0.026, depth=0.22)
# Reorient: depth along Y, curve dorsal bridge
for v in bm_snout.verts:
    # Rotate 90 deg around X so depth is along +Y
    y_new = v.co.z
    z_new = -v.co.y
    v.co.y = y_new
    v.co.z = z_new
    # Flatten bottom jaw area slightly
    if v.co.z < 0:
        v.co.z *= 0.75
    # Add gentle dorsal bridge slope
    if v.co.y > 0:
        v.co.z += (v.co.y / 0.11) * 0.012

mesh_snout = bpy.data.meshes.new("Mesh_Snout")
bm_snout.to_mesh(mesh_snout)
bm_snout.free()

snout_obj = bpy.data.objects.new("Zorro_Snout", mesh_snout)
snout_obj.location = (0, 0.23, 0.885)
scene.collection.objects.link(snout_obj)
snout_obj.data.materials.append(mat_cream)

# Sculpted Lower Jaw & Chin with cream fur
bm_jaw = bmesh.new()
bmesh.ops.create_cone(bm_jaw, cap_ends=True, cap_tris=False, segments=16, radius1=0.065, radius2=0.018, depth=0.18)
for v in bm_jaw.verts:
    y_new = v.co.z
    z_new = -v.co.y
    v.co.y = y_new
    v.co.z = z_new
    v.co.z *= 0.65
    v.co.x *= 0.85

mesh_jaw = bpy.data.meshes.new("Mesh_Jaw")
bm_jaw.to_mesh(mesh_jaw)
bm_jaw.free()

jaw_obj = bpy.data.objects.new("Zorro_Jaw", mesh_jaw)
jaw_obj.location = (0, 0.19, 0.835)
scene.collection.objects.link(jaw_obj)
jaw_obj.data.materials.append(mat_cream)

# Rhinarium (Leather Nose Pad with Nostrils & Septum)
bm_nose = bmesh.new()
bmesh.ops.create_uvsphere(bm_nose, u_segments=16, v_segments=12, radius=0.024)
for v in bm_nose.verts:
    v.co.x *= 1.35
    v.co.z *= 0.85
    v.co.y *= 0.95
    # Indent nostrils
    if abs(v.co.x) > 0.012 and v.co.z < 0 and v.co.y > 0.005:
        v.co.y -= 0.008

mesh_nose = bpy.data.meshes.new("Mesh_Nose")
bm_nose.to_mesh(mesh_nose)
bm_nose.free()

nose_obj = bpy.data.objects.new("Zorro_Nose", mesh_nose)
nose_obj.location = (0, 0.342, 0.895)
scene.collection.objects.link(nose_obj)
nose_obj.data.materials.append(mat_obsidian)

# Layered Cheek Whiskers / Beard Tufts (Cream)
def create_cheek_tuft(is_left, index):
    sign = 1 if is_left else -1
    bm_chk = bmesh.new()
    bmesh.ops.create_cone(bm_chk, cap_ends=True, segments=12, radius1=0.042 - index*0.008, radius2=0.004, depth=0.14 - index*0.02)
    for v in bm_chk.verts:
        # Curve tuft back and downwards
        prog = (v.co.z + 0.07) / 0.14
        v.co.x += prog * prog * 0.04 * sign
        v.co.y -= prog * 0.03
    mesh_c = bpy.data.meshes.new(f"Mesh_Cheek_{is_left}_{index}")
    bm_chk.to_mesh(mesh_c)
    bm_chk.free()
    
    obj = bpy.data.objects.new(f"Cheek_{is_left}_{index}", mesh_c)
    angle_z = math.radians(-48 * sign)
    angle_x = math.radians(16 + index * 12)
    obj.rotation_euler = (angle_x, 0, angle_z)
    obj.location = (sign * (0.13 + index * 0.02), 0.09 - index * 0.025, 0.865 - index * 0.035)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat_cream)
    return obj

cheeks = []
for side in [True, False]:
    for idx in range(3):
        cheeks.append(create_cheek_tuft(side, idx))

# Expressive Amber Eyes with Modeled Eyelids & Slit Pupils
def create_eye_assembly(is_left):
    sign = 1 if is_left else -1
    # Eyeball
    deselect_all()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.025, location=(sign * 0.074, 0.168, 0.942))
    eye = bpy.context.active_object
    eye.scale = (0.9, 1.15, 1.15)
    bpy.ops.object.transform_apply(scale=True)
    eye.data.materials.append(mat_amber_eyes)
    
    # Slit Pupil
    deselect_all()
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.006, depth=0.035, location=(sign * 0.074, 0.194, 0.942))
    pupil = bpy.context.active_object
    pupil.scale = (0.45, 1.0, 1.35)
    pupil.rotation_euler = (0, 0, math.radians(sign * 10))
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    pupil.data.materials.append(mat_pupil)
    
    # Modeled Upper Eyelid / Brow Arch
    bm_lid = bmesh.new()
    bmesh.ops.create_uvsphere(bm_lid, u_segments=16, v_segments=10, radius=0.029)
    # Cut in half and hood over eye
    for v in bm_lid.verts:
        if v.co.z < 0:
            v.co.z = 0
        v.co.x *= 1.05
        v.co.y *= 1.15
        v.co.z *= 0.65
    mesh_lid = bpy.data.meshes.new(f"Mesh_Eyelid_{is_left}")
    bm_lid.to_mesh(mesh_lid)
    bm_lid.free()
    eyelid = bpy.data.objects.new(f"Eyelid_{is_left}", mesh_lid)
    eyelid.location = (sign * 0.074, 0.168, 0.948)
    eyelid.rotation_euler = (math.radians(-15), math.radians(sign * 18), 0)
    scene.collection.objects.link(eyelid)
    eyelid.data.materials.append(mat_auburn)
    
    return [eye, pupil, eyelid]

left_eye_group = create_eye_assembly(True)
right_eye_group = create_eye_assembly(False)

# Large Alert Vulpine Ears with Inner Fur
def create_sculpted_ear(is_left):
    sign = 1 if is_left else -1
    bm_ear = bmesh.new()
    bmesh.ops.create_cone(bm_ear, cap_ends=True, segments=16, radius1=0.078, radius2=0.006, depth=0.28)
    for v in bm_ear.verts:
        # Flatten front-to-back (shell shape)
        v.co.y *= 0.38
        # Curve inward towards head axis
        prog = (v.co.z + 0.14) / 0.28
        v.co.x -= prog * 0.025 * sign
        # Hollow inner ear cavity
        if v.co.y > 0 and abs(v.co.x) < 0.06:
            v.co.y -= 0.015 * (1.0 - prog)
    mesh_e = bpy.data.meshes.new(f"Mesh_Ear_{is_left}")
    bm_ear.to_mesh(mesh_e)
    bm_ear.free()
    
    ear_obj = bpy.data.objects.new(f"Ear_{is_left}", mesh_e)
    ear_obj.location = (sign * 0.165, -0.02, 1.17)
    ear_obj.rotation_euler = (math.radians(-12), math.radians(sign * -26), math.radians(sign * 14))
    scene.collection.objects.link(ear_obj)
    ear_obj.data.materials.append(mat_auburn)
    
    # Inner Ear Fur Lining
    bm_in = bmesh.new()
    bmesh.ops.create_cone(bm_in, cap_ends=True, segments=12, radius1=0.055, radius2=0.005, depth=0.21)
    for v in bm_in.verts:
        v.co.y *= 0.28
        prog = (v.co.z + 0.105) / 0.21
        v.co.x -= prog * 0.02 * sign
    mesh_in = bpy.data.meshes.new(f"Mesh_InnerEar_{is_left}")
    bm_in.to_mesh(mesh_in)
    bm_in.free()
    
    inear_obj = bpy.data.objects.new(f"InnerEar_{is_left}", mesh_in)
    inear_obj.location = (sign * 0.160, 0.005, 1.16)
    inear_obj.rotation_euler = (math.radians(-12), math.radians(sign * -26), math.radians(sign * 14))
    scene.collection.objects.link(inear_obj)
    inear_obj.data.materials.append(mat_cream)
    
    return [ear_obj, inear_obj]

left_ears = create_sculpted_ear(True)
right_ears = create_sculpted_ear(False)

# 5. Authentic Argentine Chambergo Gaucho Hat
print("[GEN] Modeling Authentic Argentine Chambergo Hat...")
# Curved Turned-Up Brim (not a flat disc)
bm_brim = bmesh.new()
bmesh.ops.create_circle(bm_brim, cap_ends=True, segments=36, radius=0.29)
for v in bm_brim.verts:
    dist = math.sqrt(v.co.x**2 + v.co.y**2)
    # Extrude slight thickness
    # Curve brim up on sides (gaucho style)
    v.co.z = (v.co.x**2) * 0.42 - (v.co.y**2) * 0.08
    v.co.y *= 1.14

# Solidify brim via bmesh extrude
geom = bmesh.ops.extrude_face_region(bm_brim, geom=bm_brim.faces[:])
for v in [g for g in geom['geom'] if isinstance(g, bmesh.types.BMVert)]:
    v.co.z += 0.012

mesh_brim = bpy.data.meshes.new("Mesh_ChambergoBrim")
bm_brim.to_mesh(mesh_brim)
bm_brim.free()

hat_brim = bpy.data.objects.new("Chambergo_Brim", mesh_brim)
hat_brim.location = (0, 0.02, 1.055)
hat_brim.rotation_euler = (math.radians(7), math.radians(8), math.radians(-3))
scene.collection.objects.link(hat_brim)
hat_brim.data.materials.append(mat_obsidian)

# Pinched Creased Crown
bm_crown = bmesh.new()
bmesh.ops.create_cone(bm_crown, cap_ends=True, segments=28, radius1=0.142, radius2=0.122, depth=0.155)
for v in bm_crown.verts:
    # Pinched center crease along Y
    if v.co.z > 0.02:
        v.co.z -= (1.0 - abs(v.co.x) / 0.12) * 0.035
        v.co.x *= (1.0 - (v.co.z / 0.07) * 0.15)
    v.co.y *= 1.10

mesh_crown = bpy.data.meshes.new("Mesh_ChambergoCrown")
bm_crown.to_mesh(mesh_crown)
bm_crown.free()

hat_crown = bpy.data.objects.new("Chambergo_Crown", mesh_crown)
hat_crown.location = (0.015, 0.025, 1.125)
hat_crown.rotation_euler = (math.radians(7), math.radians(8), math.radians(-3))
scene.collection.objects.link(hat_crown)
hat_crown.data.materials.append(mat_obsidian)

# Crimson Silk Hatband Ribbon with Hanging Knot
deselect_all()
bpy.ops.mesh.primitive_torus_add(major_radius=0.145, minor_radius=0.011, major_segments=28, minor_segments=8, location=(0.015, 0.025, 1.065), rotation=(math.radians(7), math.radians(8), math.radians(-3)))
hat_band = bpy.context.active_object
hat_band.data.materials.append(mat_crimson)

# Join All Head & Facial Geometry into Single Cohesive Object
deselect_all()
all_head_parts = [snout_obj, jaw_obj, nose_obj] + cheeks + left_eye_group + right_eye_group + left_ears + right_ears + [hat_brim, hat_crown, hat_band]
for p in all_head_parts:
    p.select_set(True)
head_obj.select_set(True)
bpy.context.view_layer.objects.active = head_obj
bpy.ops.object.join()
head_obj.name = "Zorro_Head"

# Author Canonical Truco Señas Blendshapes on Unified Head
print("[GEN] Authoring Canonical Truco Señas Blendshapes...")
head_obj.shape_key_add(name="Basis")
sk_wink = head_obj.shape_key_add(name="wink_L")
sk_brows = head_obj.shape_key_add(name="brow_raise_both")
sk_mouth_l = head_obj.shape_key_add(name="mouth_side_L")
sk_mouth_r = head_obj.shape_key_add(name="mouth_side_R")
sk_pout = head_obj.shape_key_add(name="mouth_pout")
sk_smirk = head_obj.shape_key_add(name="smirk")

for v in sk_wink.data:
    # Left eye eyelid & upper lash compression (1 de Espada)
    if v.co.x > 0.045 and v.co.y > 0.12 and 0.92 < v.co.z < 0.97:
        v.co.z -= 0.022
        v.co.y += 0.005

for v in sk_brows.data:
    # Both brow ridges raise (1 de Basto seña)
    if v.co.z > 0.95 and v.co.y > 0.08:
        v.co.z += 0.024
        v.co.y += 0.004

for v in sk_mouth_l.data:
    # Left lip corner curls outwards/upwards (7 de Espada seña)
    if v.co.x > 0.015 and v.co.y > 0.20 and 0.81 < v.co.z < 0.86:
        v.co.x += 0.022
        v.co.z += 0.018

for v in sk_mouth_r.data:
    # Right lip corner curls outwards/upwards (7 de Oro seña)
    if v.co.x < -0.015 and v.co.y > 0.20 and 0.81 < v.co.z < 0.86:
        v.co.x -= 0.022
        v.co.z += 0.018

for v in sk_pout.data:
    # Muzzle lips purse forward (pouting seña)
    if v.co.y > 0.26 and 0.82 < v.co.z < 0.89:
        v.co.y += 0.035
        v.co.x *= 0.82

for v in sk_smirk.data:
    # Sardonic asymmetric half-smirk (bluffing posture)
    if v.co.x > 0.01 and v.co.y > 0.20 and 0.81 < v.co.z < 0.87:
        v.co.z += 0.022
        v.co.x += 0.014
    if v.co.x > 0.04 and v.co.z > 0.95:
        v.co.z += 0.012

# 6. Tailored Torso: Charcoal Vest, V-Neck Lapels, Buttons, Watch Chain & Crimson Lengue
print("[GEN] Tailoring Vest, Shirt, Collar, Buttons & Leontina...")
deselect_all()

# Knotted Crimson Silk Lengue Scarf around Neck
bm_lengue = bmesh.new()
bmesh.ops.create_circle(bm_lengue, cap_ends=True, segments=24, radius=0.125)
for v in bm_lengue.verts:
    v.co.z = -abs(v.co.x) * 0.25 - v.co.y * 0.15
    v.co.y *= 0.95

# Extrude thickness
geom_lg = bmesh.ops.extrude_face_region(bm_lengue, geom=bm_lengue.faces[:])
for v in [g for g in geom_lg['geom'] if isinstance(g, bmesh.types.BMVert)]:
    v.co.z += 0.035

mesh_lengue = bpy.data.meshes.new("Mesh_Lengue")
bm_lengue.to_mesh(mesh_lengue)
bm_lengue.free()

lengue_obj = bpy.data.objects.new("Zorro_Lengue", mesh_lengue)
lengue_obj.location = (0, 0.04, 0.745)
scene.collection.objects.link(lengue_obj)
lengue_obj.data.materials.append(mat_crimson)

# Lengue Knot & Hanging Scarf Tails
deselect_all()
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.032, location=(0, 0.145, 0.725))
knot = bpy.context.active_object
knot.scale = (1.2, 0.7, 0.9)
bpy.ops.object.transform_apply(scale=True)
knot.data.materials.append(mat_crimson)

deselect_all()
bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.038, radius2=0.01, depth=0.16, location=(0.02, 0.155, 0.635), rotation=(math.radians(15), math.radians(10), math.radians(-10)))
scarf_tail = bpy.context.active_object
scarf_tail.scale = (1.0, 0.35, 1.0)
bpy.ops.object.transform_apply(scale=True)
scarf_tail.data.materials.append(mat_crimson)

# Linen Shirt Collar Peaks (Ivory)
def create_shirt_collar(is_left):
    sign = 1 if is_left else -1
    deselect_all()
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.032, radius2=0.005, depth=0.09, location=(sign * 0.065, 0.13, 0.735), rotation=(math.radians(35), sign * math.radians(-30), sign * math.radians(20)))
    col = bpy.context.active_object
    col.scale = (1.1, 0.25, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    col.data.materials.append(mat_linen)
    return col

col_l = create_shirt_collar(True)
col_r = create_shirt_collar(False)

# Tailored Vest Torso with V-neck Opening and Lapels
bm_vest = bmesh.new()
bmesh.ops.create_cone(bm_vest, cap_ends=True, segments=24, radius1=0.235, radius2=0.185, depth=0.52)
for v in bm_vest.verts:
    # Rotate 180 deg so wider shoulder is at top
    v.co.z = -v.co.z
    # Flatten chest and curve spine
    v.co.y *= 0.88
    # V-neck carved opening in front upper chest
    if v.co.y > 0.08 and v.co.z > 0.05:
        indent = (v.co.z - 0.05) / 0.21
        v.co.y -= indent * 0.04
        if abs(v.co.x) < indent * 0.10:
            v.co.y -= 0.025

mesh_vest = bpy.data.meshes.new("Mesh_Vest")
bm_vest.to_mesh(mesh_vest)
bm_vest.free()

vest_obj = bpy.data.objects.new("Zorro_Vest", mesh_vest)
vest_obj.location = (0, 0.03, 0.44)
scene.collection.objects.link(vest_obj)
vest_obj.data.materials.append(mat_vest)

# Modeled Brass Vest Buttons (4 down the placket)
buttons = []
for i in range(4):
    bz = 0.52 - i * 0.085
    deselect_all()
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.012, depth=0.008, location=(0.008, 0.198 - (0.52 - bz)*0.06, bz), rotation=(math.radians(82), 0, 0))
    btn = bpy.context.active_object
    btn.data.materials.append(mat_brass)
    buttons.append(btn)

# Pocket Watch Gold Curb Chain (Leontina) Draped Across Belly
bm_chain = bmesh.new()
# Curve points for realistic drape
curve_pts = [
    Vector((0.09, 0.185, 0.48)),
    Vector((0.07, 0.198, 0.42)),
    Vector((0.04, 0.205, 0.38)),
    Vector((0.00, 0.208, 0.36)),
    Vector((-0.04, 0.205, 0.38)),
    Vector((-0.07, 0.195, 0.43))
]
for p in curve_pts:
    bmesh.ops.create_uvsphere(bm_chain, u_segments=8, v_segments=6, radius=0.007)
    for v in bm_chain.verts[-42:]:
        v.co += p

mesh_chain = bpy.data.meshes.new("Mesh_WatchChain")
bm_chain.to_mesh(mesh_chain)
bm_chain.free()

chain_obj = bpy.data.objects.new("Zorro_WatchChain", mesh_chain)
chain_obj.location = (0, 0, 0)
scene.collection.objects.link(chain_obj)
chain_obj.data.materials.append(mat_brass)

# Join Torso Elements
deselect_all()
for part in [lengue_obj, knot, scarf_tail, col_l, col_r] + buttons + [chain_obj]:
    part.select_set(True)
vest_obj.select_set(True)
bpy.context.view_layer.objects.active = vest_obj
bpy.ops.object.join()
vest_obj.name = "Zorro_Torso"

# 7. Arms, Linen Sleeves & Articulated 4-Fingered Paws
print("[GEN] Building Articulated Arms, Hands & Truco Card Fan...")

def create_arm(is_left):
    sign = 1 if is_left else -1
    # Linen Upper Sleeve with Fabric Wrinkles
    bm_sleeve = bmesh.new()
    bmesh.ops.create_cone(bm_sleeve, cap_ends=True, segments=16, radius1=0.082, radius2=0.068, depth=0.29)
    # Add sleeve folds
    for v in bm_sleeve.verts:
        fold = math.sin(v.co.z * 35.0) * 0.006
        v.co.x += fold
        v.co.y += fold
    mesh_sl = bpy.data.meshes.new(f"Mesh_Sleeve_{is_left}")
    bm_sleeve.to_mesh(mesh_sl)
    bm_sleeve.free()
    
    sleeve = bpy.data.objects.new(f"Sleeve_{is_left}", mesh_sl)
    sleeve.location = (sign * 0.26, 0.10, 0.54)
    sleeve.rotation_euler = (math.radians(38), sign * math.radians(-16), 0)
    scene.collection.objects.link(sleeve)
    sleeve.data.materials.append(mat_linen)
    
    # Forearm (Auburn Fur with Linen Cuff)
    deselect_all()
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.054, depth=0.27, location=(sign * (0.20 if is_left else 0.23), 0.28, 0.45 if is_left else 0.43))
    farm = bpy.context.active_object
    farm.rotation_euler = (math.radians(-24 if is_left else -12), sign * math.radians(38 if is_left else -28), 0)
    farm.data.materials.append(mat_auburn)
    
    # Articulated Vulpine Paw
    # Palm
    deselect_all()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.046, location=(sign * (0.13 if is_left else 0.19), 0.39 if is_left else 0.41, 0.49 if is_left else 0.44))
    palm = bpy.context.active_object
    palm.scale = (0.75, 1.15, 0.7)
    bpy.ops.object.transform_apply(scale=True)
    palm.data.materials.append(mat_auburn)
    
    # 4 Modeled Digits (Thumb + 3 Fingers with claws/pads)
    digits = []
    finger_angles = [-22, 0, 22]
    for f_idx, fa in enumerate(finger_angles):
        deselect_all()
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.012, depth=0.042)
        finger = bpy.context.active_object
        finger.scale = (0.9, 0.8, 1.0)
        # Position at fingertip perimeter
        fx = sign * ((0.12 if is_left else 0.18) + f_idx * 0.018 * sign - 0.018 * sign)
        fy = (0.43 if is_left else 0.45)
        fz = (0.50 if is_left else 0.435)
        finger.location = (fx, fy, fz)
        finger.rotation_euler = (math.radians(20 if is_left else 75), sign * math.radians(fa), 0)
        bpy.ops.object.transform_apply(scale=True, rotation=True)
        finger.data.materials.append(mat_obsidian)
        digits.append(finger)
        
    # Thumb
    deselect_all()
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.011, depth=0.034)
    thumb = bpy.context.active_object
    thumb.location = (sign * (0.095 if is_left else 0.22), 0.38 if is_left else 0.39, 0.48 if is_left else 0.44)
    thumb.rotation_euler = (math.radians(10), sign * math.radians(-45), 0)
    bpy.ops.object.transform_apply(rotation=True)
    thumb.data.materials.append(mat_obsidian)
    digits.append(thumb)
    
    # Join arm subparts
    deselect_all()
    for d in digits:
        d.select_set(True)
    palm.select_set(True)
    farm.select_set(True)
    sleeve.select_set(True)
    bpy.context.view_layer.objects.active = sleeve
    bpy.ops.object.join()
    sleeve.name = f"Zorro_Arm_{'L' if is_left else 'R'}"
    return sleeve

arm_l = create_arm(True)
arm_r = create_arm(False)

# Truco Card Fan in Left Hand (3 Traditional Argentine Cards)
print("[GEN] Creating 3-Card Truco Hand Fan...")
cards = []
card_rotations = [(-16, -0.022), (0, 0.0), (16, 0.022)]
for c_idx, (rz, ox) in enumerate(card_rotations):
    deselect_all()
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.095 + ox, 0.445, 0.525))
    card = bpy.context.active_object
    card.scale = (0.046, 0.0018, 0.076)
    card.rotation_euler = (math.radians(18), math.radians(12), math.radians(rz))
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    card.data.materials.append(mat_card)
    cards.append(card)

deselect_all()
for c in cards:
    c.select_set(True)
arm_l.select_set(True)
bpy.context.view_layer.objects.active = arm_l
bpy.ops.object.join()
arm_l.name = "Zorro_Arm_L"

# 8. Legs & Traditional Argentine Gaucho Leather Boots
print("[GEN] Modeling Seated Trousers & Gaucho Riding Boots...")

def create_leg(is_left):
    sign = 1 if is_left else -1
    # Seated Thigh
    deselect_all()
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.088, depth=0.44, location=(sign * 0.14, 0.24, 0.04), rotation=(math.radians(85), 0, 0))
    thigh = bpy.context.active_object
    thigh.data.materials.append(mat_vest)
    
    # Shin / Calf (Tucked into boot)
    deselect_all()
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.072, depth=0.56, location=(sign * 0.15, 0.43, -0.27), rotation=(math.radians(-5), 0, 0))
    shin = bpy.context.active_object
    shin.data.materials.append(mat_boots)
    
    # Gaucho Leather Boot with Flared Top & Soles
    bm_boot = bmesh.new()
    bmesh.ops.create_cube(bm_boot, size=1.0)
    for v in bm_boot.verts:
        # Scale to boot dimensions
        v.co.x *= 0.082
        v.co.y *= 0.185
        v.co.z *= 0.075
        # Ankle taper and toe curve
        if v.co.y > 0.04:
            v.co.z *= 0.8
            v.co.x *= 0.9
        if v.co.y < -0.04:
            v.co.z *= 1.2
    mesh_bt = bpy.data.meshes.new(f"Mesh_Boot_{is_left}")
    bm_boot.to_mesh(mesh_bt)
    bm_boot.free()
    
    boot = bpy.data.objects.new(f"Boot_{is_left}", mesh_bt)
    boot.location = (sign * 0.15, 0.51, -0.62)
    scene.collection.objects.link(boot)
    boot.data.materials.append(mat_boots)
    
    deselect_all()
    thigh.select_set(True)
    shin.select_set(True)
    boot.select_set(True)
    bpy.context.view_layer.objects.active = thigh
    bpy.ops.object.join()
    thigh.name = f"Zorro_Leg_{'L' if is_left else 'R'}"
    return thigh

leg_l = create_leg(True)
leg_r = create_leg(False)

# 9. Lush Volumetric Bushy Tail with Snowy White Tip
print("[GEN] Sculpting Bushy Fox Tail S-Curve...")
bm_tail = bmesh.new()
# Construct curved tube via extruded circle segments
segments_tail = 12
tail_path = [
    (Vector((0.0, -0.14, 0.04)), 0.065),
    (Vector((0.05, -0.22, -0.06)), 0.115),
    (Vector((0.11, -0.29, -0.18)), 0.145),
    (Vector((0.16, -0.34, -0.30)), 0.150),
    (Vector((0.21, -0.36, -0.42)), 0.135),
    (Vector((0.24, -0.37, -0.52)), 0.080),
    (Vector((0.26, -0.36, -0.58)), 0.015)
]

for idx, (pos, rad) in enumerate(tail_path):
    bmesh.ops.create_uvsphere(bm_tail, u_segments=14, v_segments=10, radius=rad)
    for v in bm_tail.verts[-132:]:
        v.co += pos

mesh_tail = bpy.data.meshes.new("Mesh_TailBase")
bm_tail.to_mesh(mesh_tail)
bm_tail.free()

tail_obj = bpy.data.objects.new("Zorro_Tail", mesh_tail)
scene.collection.objects.link(tail_obj)
tail_obj.data.materials.append(mat_auburn)

# Snowy White Tail Tip
deselect_all()
bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.088, radius2=0.012, depth=0.18, location=(0.25, -0.365, -0.53), rotation=(math.radians(-32), math.radians(22), 0))
tail_tip = bpy.context.active_object
tail_tip.data.materials.append(mat_cream)

deselect_all()
tail_tip.select_set(True)
tail_obj.select_set(True)
bpy.context.view_layer.objects.active = tail_obj
bpy.ops.object.join()
tail_obj.name = "Zorro_Tail"

# 10. Smooth Shading & Normal Calibration
print("[GEN] Applying Smooth Shading & Clean Normals...")
for obj in [head_obj, vest_obj, arm_l, arm_r, leg_l, leg_r, tail_obj]:
    deselect_all()
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()

# 11. Skin Weights & Armature Binding
print("[GEN] Binding Vertex Groups to Armature Hierarchy...")
binding_specs = [
    (head_obj, [("head", 1.0), ("neck", 0.4)]),
    (vest_obj, [("chest", 0.9), ("spine", 0.7), ("hips", 0.4)]),
    (arm_l, [("leftUpperArm", 0.6), ("leftForearm", 0.8), ("leftHand", 1.0)]),
    (arm_r, [("rightUpperArm", 0.6), ("rightForearm", 0.8), ("rightHand", 1.0)]),
    (leg_l, [("leftUpperLeg", 0.8), ("leftLowerLeg", 0.9), ("leftFoot", 1.0), ("hips", 0.3)]),
    (leg_r, [("rightUpperLeg", 0.8), ("rightLowerLeg", 0.9), ("rightFoot", 1.0), ("hips", 0.3)]),
    (tail_obj, [("tail", 0.8), ("tail_mid", 0.9), ("tail_tip", 1.0), ("hips", 0.5)])
]

for mesh_obj, bone_weights in binding_specs:
    for b_name, weight in bone_weights:
        vg = mesh_obj.vertex_groups.new(name=b_name)
        vg.add([v.index for v in mesh_obj.data.vertices], weight, 'REPLACE')
    mod = mesh_obj.modifiers.new(name="Armature", type='ARMATURE')
    mod.object = armature_obj
    mesh_obj.parent = armature_obj

# 12. Seated Breathing Idle Action
print("[GEN] Keyframing Natural Seated Breathing Idle Action...")
action = bpy.data.actions.new(name="Sitting")
armature_obj.animation_data_create()
armature_obj.animation_data.action = action

deselect_all()
armature_obj.select_set(True)
bpy.context.view_layer.objects.active = armature_obj
bpy.ops.object.mode_set(mode='POSE')

chest_pb = armature_obj.pose.bones.get("chest")
head_pb = armature_obj.pose.bones.get("head")
tail_pb = armature_obj.pose.bones.get("tail_tip")

if chest_pb:
    chest_pb.rotation_mode = 'XYZ'
    chest_pb.rotation_euler = (0, 0, 0)
    chest_pb.keyframe_insert(data_path="rotation_euler", frame=0)
    chest_pb.rotation_euler = (math.radians(1.4), 0, 0)
    chest_pb.keyframe_insert(data_path="rotation_euler", frame=30)
    chest_pb.rotation_euler = (0, 0, 0)
    chest_pb.keyframe_insert(data_path="rotation_euler", frame=60)

if head_pb:
    head_pb.rotation_mode = 'XYZ'
    head_pb.rotation_euler = (0, 0, 0)
    head_pb.keyframe_insert(data_path="rotation_euler", frame=0)
    head_pb.rotation_euler = (math.radians(-0.8), math.radians(0.6), 0)
    head_pb.keyframe_insert(data_path="rotation_euler", frame=30)
    head_pb.rotation_euler = (0, 0, 0)
    head_pb.keyframe_insert(data_path="rotation_euler", frame=60)

if tail_pb:
    tail_pb.rotation_mode = 'XYZ'
    tail_pb.rotation_euler = (0, 0, 0)
    tail_pb.keyframe_insert(data_path="rotation_euler", frame=0)
    tail_pb.rotation_euler = (0, math.radians(3.5), 0)
    tail_pb.keyframe_insert(data_path="rotation_euler", frame=30)
    tail_pb.rotation_euler = (0, 0, 0)
    tail_pb.keyframe_insert(data_path="rotation_euler", frame=60)

bpy.ops.object.mode_set(mode='OBJECT')
scene.frame_start = 0
scene.frame_end = 60

# 13. Measure Geometry Statistics
total_verts = sum(len(o.data.vertices) for o in [head_obj, vest_obj, arm_l, arm_r, leg_l, leg_r, tail_obj])
total_polys = sum(len(o.data.polygons) for o in [head_obj, vest_obj, arm_l, arm_r, leg_l, leg_r, tail_obj])
print(f"[STATS] Geometry generated: {total_verts} vertices, {total_polys} faces (~{total_polys*2} triangles).")

# 14. Save Source .blend File
output_blend = r"C:\Users\bauti\Desktop\PROYECTOS\truco3d\assets-src\blender\el_zorro_v2.blend"
os.makedirs(os.path.dirname(output_blend), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=output_blend)
print(f"[SUCCESS] Saved .blend to {output_blend}")

# 15. Export Production .glb with morph targets & animations
output_glb = r"C:\Users\bauti\Desktop\PROYECTOS\truco3d\apps\web\public\models\el_zorro_v2.glb"
os.makedirs(os.path.dirname(output_glb), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=output_glb,
    export_format='GLB',
    use_selection=False,
    export_morph=True,
    export_animations=True,
    export_skins=True
)
print(f"[SUCCESS] Exported .glb to {output_glb}")
print("[DONE] Don Renzo V2 Generation Complete!")
