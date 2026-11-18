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

# Check Bar Stools (Box010..Box019 or Cylinder022..Cylinder049)
print("Bar Stool positions:")
for idx in [11, 14, 17, 20, 23, 26, 29, 32]:
    n = nodes[idx]
    wm = get_world_mat(idx)
    pos = to_table_space(wm[0:3, 3])
    print(f" {n['name']}: {pos.round(2)}")

# Piano position
for i, n in enumerate(nodes):
    if "box025" in n.get("name","").lower():
        wm = get_world_mat(i)
        print("Box025:", to_table_space(wm[0:3,3]).round(2))
