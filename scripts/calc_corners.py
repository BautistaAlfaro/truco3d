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
        R[0,0] = 1 - 2*qy*qy - 2*qz*qz
        R[0,1] = 2*qx*qy - 2*qz*qw
        R[0,2] = 2*qx*qz + 2*qy*qw
        R[1,0] = 2*qx*qy + 2*qz*qw
        R[1,1] = 1 - 2*qx*qx - 2*qz*qz
        R[1,2] = 2*qy*qz - 2*qx*qw
        R[2,0] = 2*qx*qz - 2*qy*qw
        R[2,1] = 2*qy*qz + 2*qx*qw
        R[2,2] = 1 - 2*qx*qx - 2*qz*qy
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

for idx in [290, 293, 296]:
    n = nodes[idx]
    wm = get_world_mat(idx)
    mesh = data["meshes"][n["mesh"]]
    acc = data["accessors"][mesh["primitives"][0]["attributes"]["POSITION"]]
    # transform 8 corners of bounding box
    min_b = np.array(acc["min"])
    max_b = np.array(acc["max"])
    corners = []
    for x in [min_b[0], max_b[0]]:
        for y in [min_b[1], max_b[1]]:
            for z in [min_b[2], max_b[2]]:
                w = wm @ np.array([x, y, z, 1.0])
                corners.append(w[0:3])
    corners = np.array(corners)
    c_min = corners.min(axis=0)
    c_max = corners.max(axis=0)
    print(f"Node {idx} ({n['name']}):")
    print(f"   World bounds X: [{c_min[0]:.2f}, {c_max[0]:.2f}], span: {c_max[0]-c_min[0]:.2f}")
    print(f"   World bounds Y: [{c_min[1]:.2f}, {c_max[1]:.2f}], span: {c_max[1]-c_min[1]:.2f}")
    print(f"   World bounds Z: [{c_min[2]:.2f}, {c_max[2]:.2f}], span: {c_max[2]-c_min[2]:.2f}")
    print(f"   Center: [{(c_min[0]+c_max[0])/2:.2f}, {(c_min[1]+c_max[1])/2:.2f}, {(c_min[2]+c_max[2])/2:.2f}]")
