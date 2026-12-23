#!/bin/sh
# 먼 산 파일 다시 만들기 (node, Pillow 필요): sh tools/build_mountain.sh [python]
set -e
cd "$(dirname "$0")/.."; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir -p web/lib3d/mountain
node tools/build_mountain.js "$T"
cp "$T/mountain.bin" web/lib3d/mountain/mountain.bin
"${1:-python3}" - "$T" <<'P'
import sys
from PIL import Image
for s in ("spring", "summer", "autumn", "winter"):
    Image.open(f"{sys.argv[1]}/{s}.ppm").save(f"web/lib3d/mountain/{s}.webp", quality=88, method=4)
P
ls -l web/lib3d/mountain
