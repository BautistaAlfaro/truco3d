import json

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

nodes = data["nodes"]
for i, n in enumerate(nodes):
    name = n.get("name", "")
    if any(k in name.lower() for k in ["box029", "cylinder070", "object091", "object092", "object093"]):
        print(f"Node {i}: {name}, trans={n.get('translation')}, rot={n.get('rotation')}, scale={n.get('scale')}, children={n.get('children')}")
