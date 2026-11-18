import json
import struct
import numpy as np

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))
    bin_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    bin_data = f.read(bin_len)

for m_idx, m in enumerate(data["meshes"]):
    prim = m["primitives"][0]
    pos_acc = data["accessors"][prim["attributes"]["POSITION"]]
    bv = data["bufferViews"][pos_acc["bufferView"]]
    offset = bv.get("byteOffset", 0) + pos_acc.get("byteOffset", 0)
    count = pos_acc["count"]
    raw = bin_data[offset : offset + count * 12]
    verts = np.frombuffer(raw, dtype=np.float32).reshape((count, 3))
    dx = verts[:,0].max() - verts[:,0].min()
    dy = verts[:,1].max() - verts[:,1].min()
    dz = verts[:,2].max() - verts[:,2].min()
    if max(dx, dy, dz) > 20:
        print(f"Mesh {m_idx} ({m['name']}): count={count}, dx={dx:.1f}, dy={dy:.1f}, dz={dz:.1f}")
