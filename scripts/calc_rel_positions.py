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

print("=== OBJECTS RELATIVE TO TABLE CENTER (METERS) ===")
# Check chairs: Cylinder016 to Cylinder021
for c_idx in [96, 99, 102, 105, 108, 111]:
    n = nodes[c_idx]
    wm = get_world_mat(c_idx)
    pos = wm[0:3, 3]
    rel = to_table_space(pos)
    print(f"Chair {n['name']} (node {c_idx}): rel_pos={rel.round(3)}, dist_from_center={np.linalg.norm([rel[0], rel[2]]):.2f}m")

# Check Bar Counter (Box010 to Box019)
wm_bar = get_world_mat(9) # Box010
rel_bar = to_table_space(wm_bar[0:3, 3])
print(f"Bar Counter Box010: rel_pos={rel_bar.round(3)}")

# Check Piano (Cylinder003)
wm_piano = get_world_mat(42) if 42 < len(nodes) else None
for i, n in enumerate(nodes):
    if "piano" in n.get("name","").lower():
        wm_p = get_world_mat(i)
        print(f"Piano {n['name']}: rel_pos={to_table_space(wm_p[0:3,3]).round(3)}")
