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

for b_name, m_idx in [("Box021", 10), ("Box026", 24), ("Box028", 30)]:
    m = data["meshes"][m_idx]
    prim = m["primitives"][0]
    pos_acc = data["accessors"][prim["attributes"]["POSITION"]]
    bv = data["bufferViews"][pos_acc["bufferView"]]
    offset = bv.get("byteOffset", 0) + pos_acc.get("byteOffset", 0)
    count = pos_acc["count"]
    raw = bin_data[offset : offset + count * 12]
    verts = np.frombuffer(raw, dtype=np.float32).reshape((count, 3))
    print(f"--- {b_name} (mesh {m_idx}) ---")
    print("  Verts count:", count)
    print(f"  X: [{verts[:,0].min():.2f}, {verts[:,0].max():.2f}] span: {verts[:,0].max() - verts[:,0].min():.2f}")
    print(f"  Y: [{verts[:,1].min():.2f}, {verts[:,1].max():.2f}] span: {verts[:,1].max() - verts[:,1].min():.2f}")
    print(f"  Z: [{verts[:,2].min():.2f}, {verts[:,2].max():.2f}] span: {verts[:,2].max() - verts[:,2].min():.2f}")
