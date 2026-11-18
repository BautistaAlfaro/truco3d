import json

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

node_parents = {}
for i, n in enumerate(data["nodes"]):
    for c in n.get("children", []):
        node_parents[c] = i

for i, n in enumerate(data["nodes"]):
    mesh_idx = n.get("mesh")
    if mesh_idx is not None:
        m = data["meshes"][mesh_idx]
        cur = i
        world_trans = [0,0,0]
        while cur is not None:
            t = data["nodes"][cur].get("translation", [0,0,0])
            world_trans[0] += t[0]
            world_trans[1] += t[1]
            world_trans[2] += t[2]
            cur = node_parents.get(cur)
        dist = ((world_trans[0] - 90.5)**2 + (world_trans[2] - 9.15)**2)**0.5
        if dist < 45:
            print(f"Node {i} ({n.get('name')}): mesh={m.get('name')}, world_t={world_trans}, dist={dist:.2f}")
