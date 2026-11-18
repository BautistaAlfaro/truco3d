import json

with open("apps/web/public/models/robot.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

print("Nodes count:", len(data.get("nodes", [])))
for m in data.get("meshes", []):
    acc = data["accessors"][m["primitives"][0]["attributes"]["POSITION"]]
    print(f"Mesh {m.get('name')}: min={acc['min']} max={acc['max']}")
