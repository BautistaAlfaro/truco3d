import json
import numpy as np

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))
    bin_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    bin_data = f.read(bin_len)

# Function to get world matrix
from calc_box28_exact import get_world_mat

# Floor is node 6 (Box004_Colours_0)
wm_floor = get_world_mat(6)
m = data["meshes"][data["nodes"][6]["mesh"]]
prim = m["primitives"][0]
pos_acc = data["accessors"][prim["attributes"]["POSITION"]]
bv = data["bufferViews"][pos_acc["bufferView"]]
offset = bv.get("byteOffset", 0) + pos_acc.get("byteOffset", 0)
count = pos_acc["count"]
raw = bin_data[offset : offset + count * 12]
verts = np.frombuffer(raw, dtype=np.float32).reshape((count, 3))
verts_homo = np.hstack([verts, np.ones((count, 1))])
verts_world = (wm_floor @ verts_homo.T).T[:, 0:3]

print("=== SALOON FLOOR (Box004) ===")
print("Floor Min:", verts_world.min(axis=0).round(3))
print("Floor Max:", verts_world.max(axis=0).round(3))
