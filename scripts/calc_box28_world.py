import json
import numpy as np

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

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
        R[2,2] = 1 - 2*qx*qx - 2*qz*qz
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

# Check Box028 node
b28_idx = 93
wm = get_world_mat(b28_idx)
print("Box028 World Mat translation:", wm[0:3, 3].round(3))

# Check child 95
b28_child = 95
wm_child = get_world_mat(b28_child)
print("Box028 Mesh World Mat translation:", wm_child[0:3, 3].round(3))

# Let's check vertices in world space
bin_len = int.from_bytes(data.get("bin_len", b"\x00\x00\x00\x00"), "little") # we read from bin directly
