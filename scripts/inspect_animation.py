import json
import numpy as np

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))
    bin_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    bin_data = f.read(bin_len)

anim = data["animations"][0]
print("Animation name:", anim["name"])
print("Channels count:", len(anim["channels"]))
print("Samplers count:", len(anim["samplers"]))

# Read time range for each sampler
for i, s in enumerate(anim["samplers"]):
    in_acc = data["accessors"][s["input"]]
    out_acc = data["accessors"][s["output"]]
    t_min = in_acc["min"][0]
    t_max = in_acc["max"][0]
    print(f"Sampler {i}: time [{t_min:.2f}s, {t_max:.2f}s], count={in_acc['count']}")

# Check what channels are animated
print("\nAnimated channels:")
for i, ch in enumerate(anim["channels"]):
    target = ch["target"]
    node_idx = target["node"]
    node_name = data["nodes"][node_idx]["name"]
    path = target["path"]
    s_idx = ch["sampler"]
    print(f"Ch {i}: node {node_idx} ({node_name}), path={path}, sampler={s_idx}")
