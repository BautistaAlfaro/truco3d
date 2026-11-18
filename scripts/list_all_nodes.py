import json
import numpy as np

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

nodes = data["nodes"]

# Let's inspect the names of all objects in saloon.glb
names = [f"{i}: {n.get('name')}" for i, n in enumerate(nodes) if 'mesh' in n or 'camera' in n.get('name','').lower()]
print("Total mesh/cam nodes:", len(names))
for name in names[:40]:
    print(" ", name)
