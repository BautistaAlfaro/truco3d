import json
import struct
import numpy as np

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))
    bin_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    bin_data = f.read(bin_len)

nodes = data["nodes"]

def get_node_matrix(n):
    if "matrix" in n:
        return np.array(n["matrix"]).reshape((4,4), order="F")
    T = np.identity(4)
    if "translation" in n:
        T[0:3, 3] = n["translation"]
    R = np.identity(4)
    if "rotation" in n:
        qx, qy, qz, qw = n["rotation"]
        R[0,0] = 1 - 2*qy*qy - 2*qz*qz
        R[0,1] = 2*qx*qy - 2*qz*qw
        R[0,2] = 2*qx*qz + 2*qy*qw
        R[1,0] = 2*qx*qy + 2*qz*qw
        R[1,1] = 1 - 2*qx*qx - 2*qz*qz
        R[1,2] = 2*qy*qz - 2*qx*qw
        R[2,0] = 2*qx*qz - 2*qy*qw
        R[2,1] = 2*qy*qz + 2*qx*qw
        R[2,2] = 1 - 2*qx*qx - 2*qy*qy
    S = np.identity(4)
    if "scale" in n:
        S[0,0], S[1,1], S[2,2] = n["scale"]
    return T @ R @ S

parents = {}
for i, n in enumerate(nodes):
    for c in n.get("children", []):
        parents[c] = i

world_mats = {}
def get_world_mat(idx):
    if idx in world_mats:
        return world_mats[idx]
    p = parents.get(idx)
    local = get_node_matrix(nodes[idx])
    if p is None:
        world_mats[idx] = local
    else:
        world_mats[idx] = get_world_mat(p) @ local
    return world_mats[idx]

# Box028 mesh 30
m = data["meshes"][30]
prim = m["primitives"][0]
pos_acc = data["accessors"][prim["attributes"]["POSITION"]]
bv = data["bufferViews"][pos_acc["bufferView"]]
offset = bv.get("byteOffset", 0) + pos_acc.get("byteOffset", 0)
count = pos_acc["count"]
raw = bin_data[offset : offset + count * 12]
verts_local = np.frombuffer(raw, dtype=np.float32).reshape((count, 3))

# transform by node 95 world matrix
wm_95 = get_world_mat(95)
verts_homo = np.hstack([verts_local, np.ones((count, 1))])
verts_world = (wm_95 @ verts_homo.T).T[:, 0:3]

print("=== BOX028 WORLD VERTICES ===")
print("World Min:", verts_world.min(axis=0).round(3))
print("World Max:", verts_world.max(axis=0).round(3))
center = (verts_world.min(axis=0) + verts_world.max(axis=0)) / 2.0
print("Bounding Box Center:", center.round(3))

# Since it's a circle, let's find the radius in the horizontal plane (X and Z or X and Y)
# Let's see which axis is vertical (height)
span = verts_world.max(axis=0) - verts_world.min(axis=0)
print("Span along X, Y, Z:", span.round(3))

# The two large spans are the horizontal table diameter, the small span is height!
