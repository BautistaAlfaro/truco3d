import json

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

node292 = data["nodes"][292]
print("Node 292:", node292)
node293 = data["nodes"][node292["children"][0]] if node292.get("children") else node292
print("Target node:", node293)
mesh = data["meshes"][node293["mesh"]]
for p in mesh["primitives"]:
    acc = data["accessors"][p["attributes"]["POSITION"]]
    print(f"Mesh bounds: min={acc['min']} max={acc['max']}")
