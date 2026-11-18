import json

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

for i in range(92, 106):
    n = data["nodes"][i]
    print(f"Node {i}: {n.get('name')}, trans={n.get('translation')}, rot={n.get('rotation')}, mesh={n.get('mesh')}, children={n.get('children')}")
