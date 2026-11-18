import json
import numpy as np
from calc_box28_exact import get_world_mat

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

nodes = data["nodes"]

s = 0.035
table_center_gltf = np.array([-19.685, 19.825, 64.691])

def to_table_space(pos_gltf):
    return (pos_gltf - table_center_gltf) * s

# Check Camera001
wm_cam = get_world_mat(582)
pos_cam = to_table_space(wm_cam[0:3, 3])
wm_tar = get_world_mat(584)
pos_tar = to_table_space(wm_tar[0:3, 3])
print(f"Camera001 in Table Space: pos={pos_cam.round(3)}, target={pos_tar.round(3)}")

# Saloon room extents
wm_floor = get_world_mat(6)
floor_min = to_table_space(np.array([-106.835, -1.053, -100.537]))
floor_max = to_table_space(np.array([113.887, 1.097, 100.396]))
print(f"Saloon floor X bounds: [{floor_min[0]:.2f}, {floor_max[0]:.2f}]")
print(f"Saloon floor Z bounds: [{floor_min[2]:.2f}, {floor_max[2]:.2f}]")
print(f"Saloon floor Y: {floor_max[1]:.2f}")
