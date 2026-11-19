# Preflight: public 3D models, video, poster and audio references

Run before building the Vercel frontend:

    node --test scripts/check-public-assets.test.mjs
    node scripts/check-public-assets.mjs --json

After installing all intended source assets, run strict mode:

    node scripts/check-public-assets.mjs --strict

This offline scanner finds **literal** references to /models/, /launch/, /cards/, /audio/, /sounds/ and /concepts/ inside web source files, then checks whether the matching file exists under apps/web/public. It also lists files larger than 8 MiB for manual optimization.

There are intentionally ignored .glb files and locally generated video assets in Liar's Truco. The initial audit may therefore report missing models: this is a signal to fix the asset pipeline, not a reason to suppress errors or silently remove those references.

Static scanning does not discover dynamic URLs built at runtime, and cannot validate 3D rig compatibility, GLTF rendering, copyright licenses, video codecs or HTTP accessibility. Run real device QA and the separate public beta smoke CLI as well.

This tool is read-only. It never deletes assets, purchases storage or changes the deployed website.
