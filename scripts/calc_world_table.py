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
        return np.array(n["matrix"]).reshape((4,4)).T
    T = np.identity(4)
    if "translation" in n:
        T[0:3, 3] = n["translation"]
    R = np.identity(4)
    if "rotation" in n:
        qx, qy, qz, qw = n["rotation"]
        # quaternion to matrix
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

# build parent map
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

print("=== TABLE CANDIDATES ===")
for i, n in enumerate(nodes):
    if "mesh" in n:
        wm = get_world_mat(i)
        pos = wm[0:3, 3]
        mesh = data["meshes"][n["mesh"]]
        acc = data["accessors"][mesh["primitives"][0]["attributes"]["POSITION"]]
        min_b = np.array(acc["min"])
        max_b = np.array(acc["max"])
        center_local = (min_b + max_b) / 2.0
        center_world = (wm @ np.array([center_local[0], center_local[1], center_local[2], 1.0]))[0:3]
        diag = np.linalg.norm(max_b - min_b)
        # Check if near poker table (pos x around 70-110, z around -20-30)
        if 50 < pos[0] < 120 and -30 < pos[2] < 30 and diag > 20:
            print(f"Node {i} ({n.get('name')}): mesh={mesh.get('name')}, diag={diag:.1f}, world_pos={pos.round(2)}, world_center={center_world.round(2)}")
