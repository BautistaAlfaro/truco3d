import json

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

for i, n in enumerate(data["nodes"]):
    if "object091" in n.get("name", "").lower():
        print(f"Node {i} {n}")
        mesh = data["meshes"][n["mesh"]]
        for p in mesh["primitives"]:
            acc = data["accessors"][p["attributes"]["POSITION"]]
            print(f"  Mesh bounds: min={acc['min']} max={acc['max']}")
