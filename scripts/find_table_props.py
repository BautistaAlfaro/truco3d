import json
import numpy as np
from calc_box28_exact import get_world_mat

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

nodes = data["nodes"]

for i, n in enumerate(nodes):
    name = n.get("name", "")
    if "plane" in name.lower() or "card" in name.lower() or ("object1" in name.lower() and int(name[6:9]) >= 129):
        print(f"Prop on table: node {i} ({name})")
