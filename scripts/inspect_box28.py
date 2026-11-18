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

m = data["meshes"][30] # Box028
print("Mesh 30:", m["name"])
prim = m["primitives"][0]
print("Attributes:", list(prim["attributes"].keys()))
pos_acc = data["accessors"][prim["attributes"]["POSITION"]]
bv = data["bufferViews"][pos_acc["bufferView"]]
offset = bv.get("byteOffset", 0) + pos_acc.get("byteOffset", 0)
count = pos_acc["count"]
raw = bin_data[offset : offset + count * 12]
verts = np.frombuffer(raw, dtype=np.float32).reshape((count, 3))
print("Verts min:", verts.min(axis=0))
print("Verts max:", verts.max(axis=0))

if "COLOR_0" in prim["attributes"]:
    c_acc = data["accessors"][prim["attributes"]["COLOR_0"]]
    cbv = data["bufferViews"][c_acc["bufferView"]]
    c_off = cbv.get("byteOffset", 0) + c_acc.get("byteOffset", 0)
    c_raw = bin_data[c_off : c_off + c_acc["count"] * 12] # float3 or float4
    # print some colors
    print("Has vertex colors!")
