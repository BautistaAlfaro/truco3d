import json

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

print("Materials count:", len(data.get("materials", [])))
for i, m in enumerate(data.get("materials", [])):
    print(f"{i}: {m.get('name')}")

print("\nMesh list:")
for i, m in enumerate(data.get("meshes", [])):
    name = m.get("name", "")
    for p in m.get("primitives", []):
        acc = data["accessors"][p["attributes"]["POSITION"]]
        dx = acc["max"][0] - acc["min"][0]
        dy = acc["max"][1] - acc["min"][1]
        dz = acc["max"][2] - acc["min"][2]
        if "table" in name.lower() or "cylinder" in name.lower() or max(dx, dy, dz) > 40:
            print(f"Mesh {i} ({name}): size=({dx:.2f}, {dy:.2f}, {dz:.2f}) min={acc['min']} max={acc['max']}")
