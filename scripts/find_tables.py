import json

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

materials = data.get("materials", [])
print("Materials:")
for i, m in enumerate(materials):
    pbr = m.get("pbrMetallicRoughness", {})
    color = pbr.get("baseColorFactor", [])
    print(f"Mat {i}: {m.get('name')} color={color}")

print("\nMeshes with their materials and parent nodes:")
node_parents = {}
for i, n in enumerate(data["nodes"]):
    for c in n.get("children", []):
        node_parents[c] = i

for i, n in enumerate(data["nodes"]):
    mesh_idx = n.get("mesh")
    if mesh_idx is not None:
        m = data["meshes"][mesh_idx]
        mat_indices = [p.get("material") for p in m.get("primitives", [])]
        mat_names = [materials[idx].get("name") if idx is not None and idx < len(materials) else "None" for idx in mat_indices]
        trans = n.get("translation", [0,0,0])
        # traverse up to find world pos approximation
        cur = i
        world_trans = [0,0,0]
        while cur is not None:
            t = data["nodes"][cur].get("translation", [0,0,0])
            world_trans[0] += t[0]
            world_trans[1] += t[1]
            world_trans[2] += t[2]
            cur = node_parents.get(cur)
        if any(term in n.get("name","").lower() for term in ["table", "box02", "box01", "cylinder00", "cylinder01", "cylinder02", "object091", "box029"]):
            print(f"Node {i} ({n.get('name')}): mesh={m.get('name')}, mats={mat_names}, world_t={world_trans}")
