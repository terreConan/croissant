#!/bin/sh
# Compress Tripo GLBs (assets/generated/3d) for the web: meshopt geometry, 512px WebP textures.
for f in assets/generated/3d/*.glb; do
  npx gltf-transform optimize "$f" "public/clay3d/$(basename "$f")" \
    --compress meshopt --texture-compress webp --texture-size 512 \
    --simplify-ratio 0.3 --simplify-error 0.003 >/dev/null || echo "failed: $f"
done
