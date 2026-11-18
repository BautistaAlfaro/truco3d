import json

with open("apps/web/public/models/saloon.glb", "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

m = data["meshes"][30]
prim = m["primitives"][0]
mat_idx = prim["material"]
mat = data["materials"][mat_idx]
print("Material for Box028:", mat)
if "pbrMetallicRoughness" in mat:
    pbr = mat["pbrMetallicRoughness"]
    if "baseColorTexture" in pbr:
        tex_idx = pbr["baseColorTexture"]["index"]
        tex = data["textures"][tex_idx]
        img_idx = tex["source"]
        img = data["images"][img_idx]
        print("Image:", img.get("name"), img.get("mimeType"))
