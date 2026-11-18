import json
import numpy as np

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

# Check RootNode
for i, n in enumerate(data["nodes"][:10]):
    print(f"Node {i} ({n.get('name')}): trans={n.get('translation')}, rot={n.get('rotation')}, scale={n.get('scale')}, matrix={n.get('matrix')}")
