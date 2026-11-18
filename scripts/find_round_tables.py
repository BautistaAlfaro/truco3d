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
    # If round in XY or XZ or YZ: two dimensions similar and > 30
    dims = sorted([dx, dy, dz])
    if dims[1] > 30 and abs(dims[1] - dims[2]) < 2.0:
        print(f"Mesh {m_idx} ({m['name']}): dims=({dx:.1f}, {dy:.1f}, {dz:.1f}), min=({verts[:,0].min():.1f},{verts[:,1].min():.1f},{verts[:,2].min():.1f}), max=({verts[:,0].max():.1f},{verts[:,1].max():.1f},{verts[:,2].max():.1f})")
